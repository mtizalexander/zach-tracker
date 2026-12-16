#Requires -Version 5.1
<#
.SYNOPSIS
Builds and deploys Zach Tracker to jellyfin@192.168.1.3:/srv/zach-track.
.EXAMPLE
.\deploy\Deploy-Pi.ps1
.EXAMPLE
.\deploy\Deploy-Pi.ps1 -ListenAddress 0.0.0.0 -Port 3000
.EXAMPLE
.\deploy\Deploy-Pi.ps1 -BackupExisting
.EXAMPLE
.\deploy\Deploy-Pi.ps1 -PackageOnly
#>
[CmdletBinding(DefaultParameterSetName = 'Deploy')]
param(
    [Parameter(ParameterSetName = 'Deploy')]
    [ValidatePattern('^[A-Za-z_][A-Za-z0-9_-]*$')]
    [string]$UserName = 'jellyfin',

    [Parameter(ParameterSetName = 'Deploy')]
    [ValidatePattern('^[A-Za-z0-9][A-Za-z0-9.-]*$')]
    [string]$PiHost = '192.168.1.3',

    [Parameter(ParameterSetName = 'Deploy')]
    [ValidateRange(1, 65535)]
    [int]$SshPort = 22,

    [Parameter(ParameterSetName = 'Deploy')]
    [string]$IdentityFile,

    [Parameter(ParameterSetName = 'Deploy')]
    [ValidateSet('127.0.0.1', '0.0.0.0')]
    [string]$ListenAddress = '127.0.0.1',

    [Parameter(ParameterSetName = 'Deploy')]
    [ValidateRange(1024, 65535)]
    [int]$Port = 3000,

    [Parameter(ParameterSetName = 'Deploy')]
    [switch]$BackupExisting,

    [Parameter(Mandatory = $true, ParameterSetName = 'Package')]
    [switch]$PackageOnly,

    [Parameter(ParameterSetName = 'Package')]
    [string]$OutputPath = (Join-Path $PSScriptRoot '..\artifacts\zach-tracker.tgz')
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Invoke-Checked {
    param([string]$Command, [string[]]$Arguments)
    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "'$Command' failed with exit code $LASTEXITCODE."
    }
}

$root = Split-Path $PSScriptRoot -Parent
$required = @('node', 'npm', 'tar')
if (-not $PackageOnly) { $required += @('ssh', 'scp') }
foreach ($command in $required) {
    if (-not (Get-Command $command -ErrorAction SilentlyContinue)) {
        throw "Required command '$command' is missing. Install Node.js 24 LTS and Windows OpenSSH Client."
    }
}

$connectionOptions = @('-o', 'ConnectTimeout=15', '-o', 'BatchMode=no')
if ($IdentityFile) {
    $key = (Resolve-Path -LiteralPath $IdentityFile).Path
    $connectionOptions += @('-i', $key, '-o', 'IdentitiesOnly=yes')
} else {
    $connectionOptions += @(
        '-o', 'PreferredAuthentications=password,keyboard-interactive',
        '-o', 'PubkeyAuthentication=no',
        '-o', 'PasswordAuthentication=yes',
        '-o', 'KbdInteractiveAuthentication=yes'
    )
}
$sshArguments = @('-p', "$SshPort") + $connectionOptions
$scpArguments = @('-P', "$SshPort") + $connectionOptions

$id = [Guid]::NewGuid().ToString('N')
$work = Join-Path ([IO.Path]::GetTempPath()) "zach-tracker-deploy-$id"
$archive = Join-Path $work 'release.tgz'
$linuxFiles = Join-Path $work 'deploy'
$remoteDirectory = "/tmp/zach-tracker-deploy-$id"
$remoteCreated = $false
$destination = "${UserName}@${PiHost}"
$output = [IO.Path]::GetFullPath($OutputPath)

New-Item -ItemType Directory -Path $work | Out-Null
Push-Location $root
try {
    Invoke-Checked 'node' @('-e', "if (Number(process.versions.node.split('.')[0]) < 24) { console.error('Node.js 24 or newer is required.'); process.exit(1); }")
    Invoke-Checked 'npm' @('run', 'typecheck')
    Invoke-Checked 'npm' @('run', 'build')
    New-Item -ItemType Directory -Path $linuxFiles | Out-Null
    foreach ($file in @('install-pi.sh', 'zach-tracker.service')) {
        $content = [IO.File]::ReadAllText((Join-Path $PSScriptRoot $file))
        [IO.File]::WriteAllText((Join-Path $linuxFiles $file), $content.Replace("`r`n", "`n"), [Text.UTF8Encoding]::new($false))
    }
    Invoke-Checked 'tar' @(
        '-czf', $archive, '-C', $root,
        'dist', 'package.json', 'package-lock.json', 'config.example.json',
        '-C', $work, 'deploy'
    )

    if ($PackageOnly) {
        New-Item -ItemType Directory -Path (Split-Path $output -Parent) -Force | Out-Null
        Copy-Item -LiteralPath $archive -Destination $output
        Write-Host "Deployment archive: $output"
        Write-Host 'No connection to the Pi was made. Private configuration and local node_modules are excluded.'
    } else {
        Write-Host "Deploying the compiled app to ${destination}:/srv/zach-track."
        if (-not $IdentityFile) {
            Write-Host "Enter $UserName's password at the SSH/SCP prompts. Passwords are not displayed, saved, or passed as arguments."
        }
        Write-Host 'The installer also needs sudo; enter your password in that terminal prompt if requested.'
        Write-Host 'Verify the SSH host fingerprint when prompted. Existing Pi configuration will be preserved.'
        Invoke-Checked 'ssh' ($sshArguments + @($destination, "umask 077; mkdir -- '$remoteDirectory'"))
        $remoteCreated = $true
        Invoke-Checked 'scp' ($scpArguments + @(
            $archive, (Join-Path $linuxFiles 'install-pi.sh'), "${destination}:$remoteDirectory/"
        ))
        $backupArgument = if ($BackupExisting) { ' --backup-existing' } else { '' }
        Invoke-Checked 'ssh' ($sshArguments + @(
            '-t', $destination,
            "sudo bash '$remoteDirectory/install-pi.sh' '$remoteDirectory/release.tgz' '$ListenAddress' '$Port'$backupArgument"
        ))
        Write-Host 'Deployment verified on the Pi. Restarting has cleared the active check-in and admin session.'
        Write-Host "For private browser access (assuming application port $Port): ssh -p $SshPort -L 3000:127.0.0.1:$Port $destination"
        Write-Host 'Then open http://127.0.0.1:3000 (adjust the tunnel port if your existing Pi configuration uses another port).'
    }
} finally {
    Pop-Location
    if ($remoteCreated) {
        & ssh @sshArguments $destination "rm -f -- '$remoteDirectory/release.tgz' '$remoteDirectory/install-pi.sh' && rmdir -- '$remoteDirectory'"
        if ($LASTEXITCODE -ne 0) {
            Write-Warning "Could not remove temporary upload directory $remoteDirectory on $PiHost. Remove its two uploaded files and the directory manually."
        }
    }
    if (Test-Path -LiteralPath $archive) { Remove-Item -LiteralPath $archive }
    foreach ($file in @('install-pi.sh', 'zach-tracker.service')) {
        $path = Join-Path $linuxFiles $file
        if (Test-Path -LiteralPath $path) { Remove-Item -LiteralPath $path }
    }
    if (Test-Path -LiteralPath $linuxFiles) { Remove-Item -LiteralPath $linuxFiles }
    Remove-Item -LiteralPath $work
}
