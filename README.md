# Zach Tracker

A little Arkansas adventure. One very big **Z**.

An original storybook map built with NestJS, Leaflet, OpenStreetMap, and plain
HTML/CSS/JavaScript. One process serves everything. One check-in lives in memory.
No database, location history, analytics, Google credentials, or background jobs.

## Quick start

Use **Node.js 24 LTS** and npm (a current 64-bit Raspberry Pi OS is recommended).

```sh
npm ci
```

Copy `config.example.json` to `config.json`. On PowerShell:

```powershell
Copy-Item config.example.json config.json
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

On Linux, use `cp config.example.json config.json` and `chmod 600 config.json`.
Set `Authentication.AdminSecret` in that private file to the generated secret.
Do not leave `CHANGE_ME` in place. The app rejects missing, invalid, or placeholder
configuration at startup. Keep the secret in a password manager, not in source
control or public assets.

```sh
npm run build
npm start
```

Open <http://127.0.0.1:3000> for the map and
<http://127.0.0.1:3000/admin> to log in and send a check-in.
The initial map center is **not** an active location: the Z appears only after an
admin update. No real location is seeded or saved to disk.

## Configuration

The JSON file defaults to `config.json` alongside `dist/`, independent of the
process working directory. `CONFIG_PATH` can point to a different private file.

| Setting | Default / behavior |
| --- | --- |
| `Server.Host` | `127.0.0.1`. Use `0.0.0.0` only for intentional LAN exposure. |
| `Server.Port` | `3000` |
| `Server.EmbedOrigin` | `null` blocks framing. Set one exact HTTPS origin to allow that site to embed only the public homepage. |
| `Map.Center.Latitude`, `Longitude` | Little Rock: `34.7465`, `-92.2896` |
| `Map.InitialZoom` | `12`; integer from 3 to 19 |
| `Tracking.MinimumUpdateTimestamp` | `null`, or ISO date-time with timezone; observations before this instant are rejected |
| `Tracking.ShareLink` | `null`, or a Google Maps location-sharing link (`https://maps.app.goo.gl/...`). When set, the server polls it every 60 seconds and updates the active location automatically. |
| `Authentication.AdminSecret` | Required secret, 8 to 1024 characters with at least 8 non-padding characters; use a long randomly generated value for Internet-facing access |
| `Trip.Name` | `Arkansas Work Trip`, at most 100 characters; returned by the API but no longer displayed on the map |

Environment variables `HOST`, `PORT`, and `ADMIN_SECRET` override corresponding
JSON values. Only map center, zoom, trip name, polling interval, and upload limit
are returned by `GET /api/config`. Secrets and configuration files are never served.

To use a fixed admin secret, set `Authentication.AdminSecret` in the private
configuration file, never in TypeScript or browser assets. Short, memorable
secrets are easily guessed; reserve them for trusted/private access. Restart the
service after changing the private file; this also clears the active check-in
and existing admin session.

**Privacy:** the location endpoint is public. Anyone with site access can see the
exact coordinates and time. Share the site only with the intended audience.
Use HTTPS through your existing reverse proxy or secure access method before
sending credentials across a network; local HTTP is for loopback development.
The app does not configure a proxy, TLS, firewall, or router on your behalf.

## Admin check-ins

1. Open `/admin` and enter the server-configured secret.
2. Choose manual coordinates, a JSON file, or pasted JSON.
3. **Preview check-in** asks the server to normalize and validate the candidate.
   Preview does not change the current location.
4. **Send Zach here** publishes it. The server revalidates before replacing state.
5. The public map refreshes within approximately 10 seconds while visible.

Editing any input invalidates its preview. Duplicate submissions are disabled
while a request is pending. Manual preview without a timestamp uses server receipt
time; that exact timestamp is retained for publication. Failed updates preserve
the existing location and the form inputs.

Login creates one random eight-hour bearer session held only in browser memory.
Refreshing or closing the admin page loses that browser session; log in again.
A new login replaces the previous session. Logout revokes it server-side. There
are no authentication cookies, browser storage, or secrets in URLs. Authorization
headers protect every preview, update, and logout. Login attempts are capped at
10 per minute across this small single-admin app.

### Supported JSON

The limit is **5 MiB (5,242,880 bytes)** per JSON request, enforced by both the UI
and server. Larger Google exports must be reduced locally to relevant points.
Files are parsed in memory; their contents are not written to disk or logs.

**Simple decimal format** (synthetic example):

```json
{
  "locations": [
    { "latitude": 34.7465, "longitude": -92.2896, "timestamp": "2026-12-15T18:30:00Z" },
    { "latitude": 34.7500, "longitude": -92.2800, "timestamp": "2026-12-15T13:00:00-06:00" }
  ]
}
```

**Google Takeout Location History `Records.json` format**:

```json
{
  "locations": [
    { "latitudeE7": 347465000, "longitudeE7": -922896000, "timestampMs": "1797359400000" },
    { "latitudeE7": 347500000, "longitudeE7": -922800000, "timestamp": "2026-12-15T19:00:00Z" }
  ]
}
```

- Decimal coordinates must be JSON numbers, not strings. Latitude is -90 to 90;
  longitude is -180 to 180. Zero and inclusive boundaries are valid.
- E7 coordinates must be integers; they are divided by 10,000,000.
- `timestampMs` is integer Unix epoch **milliseconds**, as a number or integer
  string. No unit guessing is performed. `timestamp`, when present, takes
  precedence over `timestampMs` and must be valid.
- ISO timestamps require seconds and an explicit `Z` or `+/-HH:MM` offset;
  1-3 fractional second digits are accepted. Impossible calendar dates are rejected.
  All outputs use UTC ISO timestamps.
- Input order does not matter. The greatest valid observation time wins.
  Invalid individual points are skipped. Equal times retain the first valid point.
  Missing times never become "now" during import.
- Malformed JSON, unsupported structure, or no valid dated points produces an
  explicit error. The selected point must meet the configured minimum and must be
  **strictly newer** than the active check-in, even for manual updates. Conflicts
  return 409 without changing state. Check your device clock before submitting.
- Phone-only `semanticSegments`, Semantic Location History `timelineObjects`,
  arbitrary nested exports, and Google APIs are **not supported**. Export
  `Records.json` where available or use the simple format/manual coordinates.

### HTTP API

All API responses use `Cache-Control: no-store`. Errors use Nest's JSON
`statusCode`/`message`/`error` shape where applicable.

| Method / route | Contract |
| --- | --- |
| `GET /api/config` | Public display settings only |
| `GET /api/location` | `{ latitude, longitude, timestamp }`, or JSON `null` |
| `POST /api/admin/login` | `{ "secret": "..." }` -> `{ token, expiresAt }` |
| `POST /api/admin/logout` | Bearer token required; returns 204 |
| `POST /api/admin/location` | Bearer token; numeric `latitude`, `longitude`, optional ISO `timestamp` |
| `POST /api/admin/location/import` | Bearer token; raw supported JSON object |

Add `?preview=true` to either location POST to validate without mutation.
Success returns the normalized candidate (200). Omit the query, or use
`preview=false`, to commit. Fixed request DTOs reject unexpected fields.
Invalid credentials return 401, malformed inputs 400, oversized requests 413.
Unknown `/api` paths return 404, never HTML.

## Map and artwork

The header sits above a map filling the rest of the viewport. A large original
SVG Z marks the actual check-in. **Find Zach** recenters without resetting zoom.
Dragging or using arrow keys to pan disables **Follow the Z** so polling does not fight exploration.
Unchanged coordinates update the time without panning. Reduced-motion preferences
are respected. A failed poll keeps the last good position with a visible warning;
an empty server response removes the Z (including after a restart).

The map combines lightly paper-tinted OSM raster tiles with original illustrated
landmark markers and real downtown Little Rock road, park, and river-bank vectors. The illustrated
detail is deliberately curated, not a replacement world-wide tile renderer.
Raster street labels cannot be individually restyled; selected downtown roads
have playful overlay labels at detailed zooms. Illustrations stay geographically
anchored and appear at appropriate zooms rather than filling the world with
invented geography. Pan or zoom out to find the Arkansas mountains and caverns.

- [Leaflet](https://leafletjs.com/) 1.9.4, BSD-2-Clause.
- Map tiles and the 71-feature downtown vector extract:
  [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
  [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
  The extract's source URLs and OSM element IDs are in
  [little-rock.geojson](public/assets/little-rock.geojson). The extract is
  distributed under ODbL; artwork and application code are not OSM data.
- Point illustrations represent named features, not exact footprints. Their
  rounded coordinates are in [illustrations.js](public/assets/illustrations.js).
  Geographic references include the [Arkansas State Capitol](https://www.openstreetmap.org/?mlat=34.7466&mlon=-92.2896#map=16/34.7466/-92.2896),
  [Pinnacle Mountain](https://www.openstreetmap.org/?mlat=34.8364&mlon=-92.4828#map=14/34.8364/-92.4828),
  and [Blanchard Springs Caverns](https://www.openstreetmap.org/?mlat=35.9623&mlon=-92.1781#map=14/35.9623/-92.1781).
- Bangers and Fredoka fonts, SIL Open Font License, packaged locally via
  Fontsource. Font and Leaflet license notices accompany production assets.
- All cartoon SVG artwork is original. No third-party cartoon characters or
  illustrations are used.

Only tiles require external network access at runtime. Attribution remains visible.
The browser sends its normal Referer and honors tile caching. There is no tile
prefetching, offline download, or cache bypass. Public OSM tiles have no SLA;
follow the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/).

## Development

```sh
npm run typecheck
npm run build
npm start
```

`npm run start:dev` builds once and watches compiled output with Node. In another
terminal, `npm run watch` recompiles backend edits. Re-run `npm run build` after
editing static assets, then reload the browser. No frontend bundler or framework
is needed. Browser modules live under `public/assets/`.

`npm run build` compiles the backend to `dist/` and copies HTML, JavaScript, CSS,
GeoJSON, Leaflet, fonts, and licenses into `dist/public/`. The production process
serves **only** that packaged public directory through explicit page/asset routes.
You do not need source files or a development asset server at runtime.

Packaging also checks the two app pages' asset references and local navigation.
Use `/assets/...`, `/admin`, and `/` in those pages, not `/public/...` or a
GitHub repository prefix. The separate Pages wrapper does not change the Pi's URLs.

There is intentionally no unit-test framework. Use type-check/build and focused
manual checks: empty map, login, preview without mutation, newest import selection,
unauthorized mutations, invalid/oversized input, pan/zoom/mobile sizing, offline
polling, and restart reset.

## GitHub Pages iframe wrapper

[pages/index.html](pages/index.html) is a separate, minimal static site pointing
to **http://162.248.236.191:8085/**. It does not host the NestJS app, proxy API
requests, or copy location data. The Pi still serves the complete application.

**The supplied HTTP address cannot appear inside an HTTPS GitHub Pages iframe.**
Browsers block that mixed content. With this address, the Pages site deliberately
shows an explanation and an **Open live map** link instead of a broken frame.
Do not disable browser security or send admin credentials over public HTTP.

### Publish the wrapper

1. Push the repository to your GitHub repository on `main` or `master`.
2. In the repository's **Settings > Pages**, select **GitHub Actions** as the
   build/deployment source.
3. Run **Deploy GitHub Pages wrapper** from the Actions tab, or push a change to
   `pages/`. The workflow publishes **only `pages/`**, not the backend, secrets,
   build artifacts, or deployment scripts.
4. Use the Pages URL reported by the workflow, typically
   `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`.

If this checkout has no GitHub remote, connect it to your repository first.
Adding these files does not create a repository or publish the site by itself.

### Enable the actual iframe

1. Serve the Pi application through a publicly trusted **HTTPS** endpoint using
   your existing reverse proxy/TLS setup. Merely changing `http` to `https` in a
   URL does not enable TLS.
2. Change the `href` of `#live-link` in `pages/index.html` to that HTTPS app URL.
   The iframe reads this same link, so there is only one destination to change.
3. In the Pi's private `/etc/zach-tracker/config.json`, add the exact **origin**
   of the Pages site to the existing `Server` section, for example:

   ```json
   "EmbedOrigin": "https://YOUR-USERNAME.github.io"
   ```

   Use no repository path, wildcard, credentials, or query string. For a custom
   Pages domain, use that exact HTTPS origin instead. Missing or `null` keeps
   framing disabled, preserving existing installations' behavior.
4. Deploy the updated app and restart it. If a reverse proxy adds
   `X-Frame-Options: DENY`/`SAMEORIGIN` or its own restrictive `frame-ancestors`,
   adjust that policy for the public homepage as well; do not loosen admin-page
   protection.
5. Republish the Pages wrapper and verify it from the real HTTPS Pages URL.

Only `/` allows the configured origin to frame it. `/admin`, API responses, and
all other paths retain `frame-ancestors 'none'`. The public **Check in** link
opens at the top level so the protected admin page is not loaded inside an iframe.
Cross-origin frame failures cannot be detected reliably from the wrapper, so the
direct link stays visible if the Pi is offline or a framing policy blocks it.

## Raspberry Pi deployment

Use a current **64-bit Raspberry Pi OS** with a supported **Node.js 24 LTS ARM64**
installation. Verify `node --version`, `npm --version`, and `command -v node`.
The supplied service expects `/usr/bin/node`; change `ExecStart` to the actual
absolute path if necessary. Do not rely on interactive `nvm` setup in systemd.

### Deploy from Windows to 192.168.1.3

[Deploy-Pi.ps1](deploy/Deploy-Pi.ps1) builds and uploads the app over SSH, then runs
[install-pi.sh](deploy/install-pi.sh) on the Pi. **Creating these scripts does not
deploy anything; run the command below when you are ready.**

Prerequisites:

- Windows: Node.js 24+, npm, `tar`, and Windows OpenSSH Client (`ssh` and `scp`).
  Run `npm ci` once in this repository if dependencies have not been installed.
- Pi: 64-bit Raspberry Pi OS, enabled SSH, `sudo` access, systemd, curl, and
  system-wide Node.js 24 LTS/npm at `/usr/bin/node` and `/usr/bin/npm`. The installer
  fails with a useful error if prerequisites are missing; it does not install an
  OS runtime, alter the firewall, or configure TLS.
- The Pi needs npm registry access for its production dependencies. Only the
  compiled application is transferred, **never Windows `node_modules` or your
  local private configuration**.

From the repository root in an interactive PowerShell terminal:

```powershell
.\deploy\Deploy-Pi.ps1
```

The defaults are **jellyfin@192.168.1.3**, SSH port **22**, and application directory
**`/srv/zach-track`**. SSH/SCP explicitly prompt for `jellyfin`'s password instead
of silently using an agent/key. Enter it directly in the terminal; input is hidden.
There may be multiple prompts for separate connections, plus a sudo prompt.
No password is collected by PowerShell, embedded in a command, saved, or logged.
Normal SSH host-key verification stays enabled: verify the fingerprint on first
connection. Do not paste the password into chat.

The build archive and installer are transferred together by SCP to a temporary
upload directory; the installer stages and activates the compiled app at
`/srv/zach-track` (including `dist/main.js` and `dist/public/`). `jellyfin` is the
SSH account; the application still runs as the dedicated non-root `zachtracker`
service user.

To explicitly opt into key authentication instead:

```powershell
.\deploy\Deploy-Pi.ps1 -IdentityFile "$HOME\.ssh\id_ed25519"
```

Optional parameters: `-UserName`, `-PiHost`, `-SshPort`, `-IdentityFile`,
`-ListenAddress`, `-Port`, and `-BackupExisting`. Listen address and application port apply **only to the first setup**;
existing private configuration is preserved on every subsequent deployment.

The safe default binds the application to `127.0.0.1:3000` on the Pi. Open an
encrypted SSH tunnel in another terminal, keep it open, and browse
<http://127.0.0.1:3000> (including `/admin`):

```powershell
ssh -L 3000:127.0.0.1:3000 jellyfin@192.168.1.3
```

For direct LAN map access on a **first deployment**, explicitly opt in:

```powershell
.\deploy\Deploy-Pi.ps1 -ListenAddress 0.0.0.0 -Port 3000
```

The map is then at <http://192.168.1.3:3000>. Use the SSH tunnel or your HTTPS
proxy for admin access; do not send the admin secret over plain LAN HTTP.
To change the address/port after initial setup, edit the private file on the Pi
with `sudoedit /etc/zach-tracker/config.json`, then restart the service.

#### What the scripts do

1. Type-check and build locally; archive the packaged `dist/`, manifests/lockfile,
   harmless example configuration, installer, and systemd unit.
2. Upload into a unique temporary directory using SSH/SCP.
3. Serialize deployments with a lock and ensure the dedicated `zachtracker`
   service user exists. Stage files on the Pi and run
   `npm ci --omit=dev --ignore-scripts` as the non-root service user while the old
   app remains running. Current dependencies need no install hooks or native
   compilation; revisit this option if such dependencies are added.
4. On first setup, create private `/etc/zach-tracker/config.json` with a
   cryptographically random admin secret.
   It is owned by root, readable only by root/the service group, and is not
   printed to deployment logs. Read it privately in your SSH session with
   `sudo cat /etc/zach-tracker/config.json`; do not paste it into chat or commit it.
5. Validate configuration, stop the old instance, retain it at
   `/srv/zach-track.previous`, and activate the staged app at `/srv/zach-track`.
   The managed systemd unit is installed; an existing unit is saved as
   `.previous-service` inside the new application directory. Custom unit changes
   are **replaced**, not merged; put deliberate customizations into the supplied
   unit before deploying.
6. Reload the unit and reset its state only if it is failed (a newly installed
   unit has no failed state to clear). Start and check the service, an empty `/api/location`, `/`, `/admin`, and the
   packaged Leaflet asset, then enable startup at boot. On activation/health-check failure, stop the failed instance,
   restore the previous files/unit, and restart the previous app if it was running.
   Failure still exits nonzero; check its diagnostic output.
7. Remove staging and upload files. Keep only one previous application; secrets
   remain outside both application directories. A failed first deployment can
   leave its new private configuration in place for the next attempt.

Run the same deployment command for updates. **Every restart, including automatic
rollback, clears the active location and admin session.**

#### Existing or manually uploaded target directory

An empty `/srv/zach-track` is accepted automatically. A nonempty directory without
both `dist/main.js` and `package.json` is not assumed safe to replace. To deploy
over a manual upload while preserving all of its files:

```powershell
.\deploy\Deploy-Pi.ps1 -BackupExisting -ListenAddress 0.0.0.0 -Port 8085
```

The old directory is moved intact to a unique
`/srv/zach-track.pre-existing.XXXXXXXXXX` directory only after the new build and
configuration have passed preparation. If activation fails, it is moved back.
On success, the script prints the saved path. These pre-existing-content backups
are never automatically deleted or included in the managed `.previous` rotation.
Review and remove them manually only when you no longer need their contents.
The switch does not permit replacing symlinks, regular files, or an unrecognized
`.previous` backup. Existing private server configuration is still preserved.

To build and inspect a package without connecting to any machine:

```powershell
.\deploy\Deploy-Pi.ps1 -PackageOnly
tar -tzf .\artifacts\zach-tracker.tgz
```

Use `-OutputPath C:\somewhere\zach-tracker.tgz` to choose another package location.
Build/transfer/install failures stop deployment and return a failure exit code.
If remote temporary-upload cleanup fails, the script warns with the exact path
to clean up; it does not hide the deployment error.

Check an installed service from your PC:

```powershell
ssh jellyfin@192.168.1.3 "systemctl status zach-tracker --no-pager"
ssh jellyfin@192.168.1.3 "sudo journalctl -u zach-tracker -n 50 --no-pager"
```

### Manual installation instead

Use these steps if you prefer not to use the deployment scripts. The scripts
require `/usr/bin/node` as supplied; only this manual approach supports editing
the service to use a different system-wide Node path.

1. Copy/clone this project into `/srv/zach-track` on the Pi. Do not copy Windows
   `node_modules`; install on the target architecture. As your deployment user:

   ```sh
   cd /srv/zach-track
   npm ci
   npm run typecheck
   npm run build
   npm prune --omit=dev
   ```

   Retain `dist/`, `node_modules/`, package manifests/lockfile, and the deployment
   unit. One production instance is required: clustering or multiple workers
   would each have a different in-memory location.

2. Create a dedicated non-root user and private configuration:

   ```sh
   sudo useradd --system --user-group --home-dir /srv/zach-track --no-create-home --shell /usr/sbin/nologin zachtracker
   sudo install -d -m 750 -o root -g zachtracker /etc/zach-tracker
   sudo install -m 640 -o root -g zachtracker config.example.json /etc/zach-tracker/config.json
   sudoedit /etc/zach-tracker/config.json
   ```

   Set a unique secret and the desired host/port. Keep loopback binding behind an
   HTTPS reverse proxy. For LAN listening, explicitly set `Server.Host` to
   `0.0.0.0`, restrict access appropriately, and still use HTTPS for admin access.
   Ensure the service user can read/traverse the application and dependency
   directories, but keep the code deployment-owned and non-writable by the service.

3. Install and start the provided service:

   ```sh
   sudo install -m 644 deploy/zach-tracker.service /etc/systemd/system/zach-tracker.service
   sudo systemctl daemon-reload
   sudo systemctl enable --now zach-tracker
   sudo systemctl status zach-tracker --no-pager
   sudo journalctl -u zach-tracker -n 50 --no-pager
   curl --fail http://127.0.0.1:3000/api/location
   ```

4. Verify `/`, `/admin`, locally served assets, an authenticated check-in, and an
   unauthorized rejection. Confirm the public HTTPS address works from an intended
   client. If startup fails, check the journal, private file permissions, Node
   path/version, bind address, port conflicts, and placeholder secret. After fixing
   repeated startup failures: `sudo systemctl reset-failed zach-tracker`, then start.

### Updates, rollback, and intentional reset

The deployment scripts automatically restore the preceding application if
activation fails. For a later intentional rollback of a successful scripted
deployment, run this **on the Pi** (it keeps the replaced build for inspection):

```sh
sudo bash -eu <<'SH'
test -f /srv/zach-track.previous/dist/main.js
failed=$(mktemp -d /srv/zach-track.rolled-back.XXXXXXXXXX)
rmdir "$failed"
systemctl stop zach-tracker
if test -f /srv/zach-track/.previous-service; then
  cp -p /srv/zach-track/.previous-service /etc/systemd/system/zach-tracker.service
fi
mv -T /srv/zach-track "$failed"
mv -T /srv/zach-track.previous /srv/zach-track
systemctl daemon-reload
if systemctl is-failed --quiet zach-tracker; then
  systemctl reset-failed zach-tracker
fi
systemctl start zach-tracker
systemctl status zach-tracker --no-pager
SH
```

For **manual installations**:

Keep a copy of the previous `dist/`, manifests/lockfile, and production dependencies
outside the served directory before an update. Stop the service before replacing
the deployed build; run `npm ci` (including development dependencies), build, then
prune and start. Do not run overlapping old and new instances.

To roll back, stop the service, restore the previous build and matching production
dependencies/manifests, and start it again. Private configuration stays in `/etc`.

**Every restart, redeploy, or rollback clears both the active location and the
admin session.** Log in again and submit a fresh check-in. This is intentional;
there is no persistent tracking storage.

Local production and browser checks do not certify a physical Pi installation.
Run the device and network checks above on your actual Pi.
