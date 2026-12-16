#!/usr/bin/env bash
set -Eeuo pipefail
umask 027
export PATH=/usr/sbin:/usr/bin:/sbin:/bin

usage() {
  printf '%s\n' \
    'Usage: sudo bash install-pi.sh ARCHIVE [127.0.0.1|0.0.0.0] [PORT] [--backup-existing]' \
    'Requires 64-bit Linux, systemd, system-wide Node.js 24+, npm and curl.' \
    'Host/port apply only when creating the first private configuration.' \
    'Updates preserve configuration. A restart clears the active check-in.' \
    '--backup-existing archives a nonempty, unrecognized target without deleting its contents.'
}

fail() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }

if [[ ${1:-} == --help ]]; then usage; exit 0; fi
[[ $# -ge 1 && $# -le 4 ]] || { usage >&2; exit 1; }
listen_address=${2:-127.0.0.1}
port=${3:-3000}
backup_existing=false
if [[ ${4:-} == --backup-existing ]]; then
  backup_existing=true
elif [[ $# -eq 4 ]]; then
  fail 'Unknown installer option. Use --backup-existing to preserve and replace an unrecognized target.'
fi
[[ $listen_address == 127.0.0.1 || $listen_address == 0.0.0.0 ]] || fail 'Unsupported listen address.'
[[ $port =~ ^[0-9]{1,5}$ ]] || fail 'Port must be an integer from 1024 to 65535.'
port=$((10#$port))
(( port >= 1024 && port <= 65535 )) || fail 'Port must be from 1024 to 65535.'
(( EUID == 0 )) || fail 'Run this installer through sudo.'
[[ $(uname -s) == Linux ]] || fail 'This installer runs on the Pi, not Windows.'
[[ $(uname -m) == aarch64 || $(uname -m) == x86_64 ]] || fail 'Use a 64-bit OS and a supported Node.js installation.'

for command in tar curl systemctl runuser getent useradd install flock readlink find; do
  command -v "$command" >/dev/null || fail "Missing required command: $command"
done
[[ -x /usr/bin/node && -x /usr/bin/npm ]] || fail 'Install system-wide Node.js 24 LTS and npm at /usr/bin/node and /usr/bin/npm first. nvm installations are not used.'
/usr/bin/node -e 'if (Number(process.versions.node.split(".")[0]) < 24) process.exit(1)' ||
  fail 'Node.js 24 or newer is required; Node.js 24 LTS is recommended.'
[[ -f $1 ]] || fail 'The deployment archive does not exist.'
archive=$(readlink -f -- "$1")

exec 9>/run/lock/zach-tracker-deploy.lock
flock -n 9 || fail 'Another Zach Tracker deployment is already running.'

readonly app=/srv/zach-track
readonly previous=/srv/zach-track.previous
readonly config=/etc/zach-tracker/config.json
readonly unit=/etc/systemd/system/zach-tracker.service
readonly service=zach-tracker.service
for target in "$app" "$previous" /etc/zach-tracker "$config" "$unit"; do
  [[ ! -L $target ]] || fail "Refusing to replace a symbolic link: $target"
done
app_kind=missing
if [[ -e $app ]]; then
  [[ -d $app ]] || fail "$app exists but is not a directory."
  first_entry=$(find "$app" -mindepth 1 -maxdepth 1 -print -quit)
  if [[ -f $app/dist/main.js && -f $app/package.json ]]; then
    app_kind=managed
  elif [[ -z $first_entry ]]; then
    app_kind=empty
  elif [[ $backup_existing == true ]]; then
    app_kind=unmanaged
  else
    fail "$app contains files but is not a recognizable deployment. Rerun Deploy-Pi.ps1 with -BackupExisting (or this installer with --backup-existing) to archive those files safely."
  fi
fi
if [[ -e $previous ]]; then
  [[ -d $previous && -f $previous/dist/main.js && -f $previous/package.json ]] ||
    fail "$previous is not a recognizable deployment backup. It has been left untouched; move it aside manually."
fi
[[ -d $app || ! -e $previous ]] || fail 'Only the previous deployment exists. Restore it before deploying again.'

if [[ ! -d /srv ]]; then install -d -m 755 /srv; fi
stage=$(mktemp -d /srv/.zach-track-stage.XXXXXXXXXX)
cleanup() {
  if [[ $stage == /srv/.zach-track-stage.* && -d $stage ]]; then
    rm -rf -- "$stage"
  fi
}
trap cleanup EXIT
tar -xzf "$archive" --no-same-owner --no-same-permissions -C "$stage"
for file in dist/main.js dist/public/index.html dist/public/admin.html dist/public/assets/vendor/leaflet.js package.json package-lock.json config.example.json deploy/zach-tracker.service; do
  [[ -f $stage/$file ]] || fail "Archive is incomplete: missing $file"
done

if ! getent passwd zachtracker >/dev/null; then
  useradd --system --user-group --home-dir "$app" --no-create-home --shell /usr/sbin/nologin zachtracker
fi
getent group zachtracker >/dev/null || fail 'The zachtracker user exists without its expected group.'
chown -R zachtracker:zachtracker "$stage"
chmod 755 "$stage"
printf '%s\n' 'Installing production dependencies on the target architecture (the current service is still running)...'
(
  cd "$stage"
  runuser -u zachtracker -- /usr/bin/npm ci --omit=dev --ignore-scripts --no-audit --no-fund --cache "$stage/.npm-cache"
)
rm -rf -- "$stage/.npm-cache"
chown -R root:root "$stage"
chmod -R a+rX,go-w "$stage"

install -d -m 750 -o root -g zachtracker /etc/zach-tracker
if [[ ! -e $config ]]; then
  /usr/bin/node - "$stage/config.example.json" "$config" "$listen_address" "$port" <<'NODE'
const fs = require('node:fs');
const { randomBytes } = require('node:crypto');
const [example, destination, host, port] = process.argv.slice(2);
const config = JSON.parse(fs.readFileSync(example, 'utf8'));
config.Authentication.AdminSecret = randomBytes(32).toString('hex');
config.Server = { Host: host, Port: Number(port) };
fs.writeFileSync(destination, JSON.stringify(config, null, 2) + '\n', { flag: 'wx', mode: 0o640 });
NODE
  printf '%s\n' 'Created a private configuration with a random admin secret. The secret is not printed.'
else
  printf '%s\n' 'Preserving existing private configuration; requested host/port are not applied to it.'
fi
chown root:zachtracker "$config"
chmod 640 "$config"

health_url=$(
  cd "$stage"
  env -u ADMIN_SECRET -u HOST -u PORT CONFIG_PATH="$config" /usr/bin/node - <<'NODE'
require('reflect-metadata');
const { Configuration } = require('./dist/config/configuration');
const config = new Configuration();
let host = config.host === '0.0.0.0' ? '127.0.0.1' : config.host;
if (host === '::') host = '::1';
if (host.includes(':')) host = `[${host}]`;
console.log(new URL(`http://${host}:${config.port}`).origin);
NODE
)
printf 'Using configured application address: %s\n' "$health_url"

had_unit=false
was_active=false
moved_old=false
original_app=''
installed_new=false
stopped=false
if [[ -f $unit ]]; then
  cp -p "$unit" "$stage/.previous-service"
  had_unit=true
fi
if systemctl is-active --quiet "$service"; then was_active=true; fi
activate() {
  if [[ $had_unit == true || $was_active == true ]]; then
    systemctl stop "$service" || return 1
  fi
  stopped=true
  if [[ $app_kind == managed ]]; then
    if [[ -d $previous ]]; then rm -rf -- "$previous" || return 1; fi
    original_app=$previous
    mv -T "$app" "$original_app" || return 1
    moved_old=true
  elif [[ $app_kind == empty || $app_kind == unmanaged ]]; then
    original_app=$(mktemp -d /srv/zach-track.pre-existing.XXXXXXXXXX) || return 1
    if ! mv -T "$app" "$original_app"; then
      rmdir "$original_app" || printf 'Could not remove empty backup placeholder: %s\n' "$original_app" >&2
      return 1
    fi
    moved_old=true
  elif [[ -e $app ]]; then
    printf 'The target appeared during deployment; refusing to replace it: %s\n' "$app" >&2
    return 1
  fi
  mv -T "$stage" "$app" || return 1
  installed_new=true
  install -m 644 "$app/deploy/zach-tracker.service" "$unit" || return 1
  systemctl daemon-reload || return 1
  if systemctl is-failed --quiet "$service"; then
    systemctl reset-failed "$service" || return 1
  fi
  systemctl start "$service" || return 1
  for ((attempt = 0; attempt < 20; attempt++)); do
    if systemctl is-active --quiet "$service" &&
       [[ $(curl --noproxy '*' --fail --silent --max-time 2 "$health_url/api/location") == null ]] &&
       curl --noproxy '*' --fail --silent --max-time 2 "$health_url/" >/dev/null &&
       curl --noproxy '*' --fail --silent --max-time 2 "$health_url/admin" >/dev/null &&
       curl --noproxy '*' --fail --silent --max-time 2 "$health_url/assets/vendor/leaflet.js" >/dev/null; then
      sleep 1
      systemctl is-active --quiet "$service" || return 1
      systemctl enable "$service" || return 1
      return 0
    fi
    sleep 1
  done
  printf 'Service did not pass startup checks at %s (expected an empty location and working pages/assets).\n' "$health_url" >&2
  return 1
}

if ! activate; then
  printf '%s\n' 'Deployment failed. Recent service logs:' >&2
  journalctl -u "$service" -n 30 --no-pager >&2 || printf '%s\n' 'Could not read service logs.' >&2
  if [[ $stopped == true ]]; then
    if [[ $installed_new == true ]]; then
      systemctl stop "$service" || fail "Cannot stop the failed service. Saved directory: ${original_app:-none}. Manual recovery is required."
      if [[ $had_unit == true ]]; then
        cp -p "$app/.previous-service" "$unit"
      else
        rm -f -- "$unit"
      fi
      mv -T "$app" "$stage"
    fi
    if [[ $moved_old == true ]]; then mv -T "$original_app" "$app"; fi
    systemctl daemon-reload
    if [[ $was_active == true ]]; then
      if systemctl is-failed --quiet "$service"; then
        systemctl reset-failed "$service"
      fi
      systemctl start "$service" || fail 'Previous files restored, but the previous service could not restart. Check the journal.'
      printf '%s\n' 'Previous application restored and restarted; its in-memory check-in was cleared.' >&2
    fi
  fi
  fail 'Deployment was not successful. Fix the reported error before trying again.'
fi

if [[ $app_kind == empty && $moved_old == true ]]; then
  if ! rmdir "$original_app"; then
    printf 'The formerly empty directory now contains files; it was preserved at %s\n' "$original_app" >&2
  fi
elif [[ $app_kind == unmanaged && $moved_old == true ]]; then
  printf 'Pre-existing contents preserved at %s (not automatically deleted or rotated).\n' "$original_app"
fi

printf '%s\n' \
  "Deployment verified at $health_url (from the Pi)." \
  "Private configuration: $config" \
  'Read the generated secret privately with: sudo cat /etc/zach-tracker/config.json' \
  'Check logs with: sudo journalctl -u zach-tracker -n 50 --no-pager' \
  'One previous application is retained at /srv/zach-track.previous when updating.' \
  'The active location and admin session have reset. Log in and send a new check-in.'
