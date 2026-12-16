---
name: raspberry-pi-deployment
description: 'Use when preparing Node.js and NestJS production builds, static asset packaging, server-side configuration and secrets, Raspberry Pi or Linux ARM deployment, a systemd service, startup troubleshooting, or lightweight production smoke checks for Zach Tracker.'
---

# Raspberry Pi Deployment

## Goal

Run one Node.js process serving both the API and static frontend on a Raspberry Pi. Keep deployment reproducible and understandable without containers, orchestration, or persistent location storage.

## Workflow

1. Inspect the actual package scripts, lockfile, Node requirements, compiler output, static asset paths, configuration loader, and any existing deployment documentation. Do not assume a CLI, build script, output filename, service, or device connection already exists.
2. Choose a supported Node LTS version compatible with the app's NestJS version and the Pi's OS/CPU architecture. Check native dependencies for ARM support. Do not copy Windows `node_modules` to Linux or change the app's module system during deployment work.
3. Use the repository's package manager and lockfile for reproducible installs. Build with the required development dependencies, then prepare runtime dependencies using that manager's supported production workflow. Do not remove build tools before compilation or add a second lockfile.
4. Verify the deployment artifact contains the compiled backend and intended public assets:
   - Resolve static assets and configuration predictably from the deployed layout, not an accidental development working directory.
   - Serve the public map and `/admin` from NestJS; do not require a separate frontend hosting service.
   - Keep source exports, secrets, private configuration, and location uploads outside the static directory.
   - Document any required network access for map tiles; a self-contained app build does not mean offline tile access.
5. Configure host, port, map defaults, and authentication server-side. Use a private configuration file or environment variables with restrictive permissions and a harmless example in source control. Fail clearly on missing required secrets. Expose only explicitly public settings.
6. If creating a systemd unit, keep it minimal and use the real production entry point:
   - Run as a dedicated non-root user with a correct `WorkingDirectory` and an absolute `ExecStart`; do not depend on an interactive shell or version-manager initialization.
   - Load private configuration from a deliberate location and keep secret values out of the unit file and command-line arguments.
   - Use a sensible restart-on-failure policy and the journal for logs. Avoid restart loops caused by silently ignored configuration errors.
   - Use the app/framework shutdown lifecycle to stop accepting work and release resources on termination. Do not install a signal handler that prevents the process from exiting.
   - Keep exactly one application instance. Clustering, multiple replicas, or overlapping old/new processes would each have a different in-memory location.
7. Treat network exposure intentionally. Bind only where required. For public access, use HTTPS through the existing proxy/access method, restrict exposed ports, and configure proxy trust only for the actual proxy. Do not open router ports, change host services, or deploy to a device unless authorized.
8. Document install, build, start, configuration, service management, log inspection, and a simple rollback to the previous build. Explicitly state that restarts/redeployments lose the active location and require a new update. Do not add persistence to hide that intentional behavior.

## Verification

- Run the actual production build and start its compiled output, not just a development watcher.
- Confirm `/`, `/admin`, public location reads, static assets, authenticated updates, and unauthorized rejection using the production process.
- Confirm private configuration is not publicly served and that logs omit credentials and raw location data.
- When device access is available and authorized, check the service state, journal, network reachability, and one controlled restart. Do not perform system changes just to validate documentation.
- Stop any local helper started only for verification. Report local checks and Pi checks separately; if no device was available, say so.
- Do not add or run unit tests, test dependencies, load-testing infrastructure, or a deployment platform.

## References

- [Node.js releases](https://nodejs.org/en/about/previous-releases)
- [Nest deployment](https://docs.nestjs.com/deployment)
- [Nest application lifecycle](https://docs.nestjs.com/fundamentals/lifecycle-events)
- [systemd service reference](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html)
