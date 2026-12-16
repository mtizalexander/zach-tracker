---
name: nestjs-api
description: 'Use when creating or changing NestJS and TypeScript backend code, REST controllers, DTO validation, admin authentication guards, server configuration, static asset serving, or the in-memory active-location service in Zach Tracker.'
---

# NestJS API

## Goal

Deliver a small, typed backend that serves the static frontend and one active location. Use Nest conventions without enterprise layers or unit tests.

## Workflow

1. Inspect the package manifest, bootstrap, modules, controllers, configuration, and affected callers that exist. If scaffolding is needed, add only the files and dependencies the requested feature needs; omit generated test files and test tooling.
2. Trace the request and response contract before editing. Preserve these routes:
   - `GET /api/location`: public read of the active location.
   - `POST /api/admin/location`: authenticated manual update.
   - `POST /api/admin/location/import`: authenticated tracking-data import.
   Keep the frontend and backend aligned on empty state, error shape, timestamps, and success status.
3. Keep HTTP concerns in controllers and location state in one injectable singleton service. Isolate import parsing from state mutation. Register the state service once and export/import its module where needed; duplicate provider registrations can create separate stores.
4. Validate untrusted input at the boundary:
   - Use DTO classes and Nest's `ValidationPipe` for structured request bodies when using decorator-based validation. TypeScript interfaces alone do not validate JSON.
   - Reject unexpected fields on fixed DTOs using an explicit whitelist policy. Do not accidentally strip the contents of a raw Timeline export before its parser sees it.
   - Require finite coordinates in their legal ranges. Treat blank strings, `null`, booleans, and malformed numeric text as invalid rather than coercing them to zero.
   - Accept external JSON as `unknown`, narrow its shape, and reuse the same coordinate/timestamp normalization for manual and imported updates.
   - Set a documented request-size limit in the active HTTP adapter; oversized input must fail before expensive parsing.
5. Protect every mutation with server-side authentication:
   - Use a reusable guard, not duplicated controller checks or a hidden admin page.
   - Load the admin secret from private server configuration. Reject missing or placeholder configuration rather than allowing unauthenticated writes.
   - Never put secrets in URLs, public configuration responses, static assets, logs, or source control.
   - Preserve the existing authentication mechanism. For cookie sessions, use HttpOnly, appropriate SameSite and production Secure settings, and protect mutations against CSRF. For header credentials, do not persist the secret in browser storage.
   - Use HTTPS for any non-local deployment carrying credentials. Do not add a custom identity platform.
6. Validate a complete candidate before replacing state. Keep one `{ latitude, longitude, timestamp }` value or an explicit empty state; never keep a route/history array or mutate state during preview. Preserve any documented freshness rule and distinguish it from selecting the newest point inside an import.
7. Return appropriate Nest HTTP exceptions for bad input and unauthorized access. Catch only errors that can be handled meaningfully. Log unexpected server failures without credentials or raw location exports.
8. Serve only the intended public asset directory. Ensure `/admin` loads directly and that static fallback routing cannot turn unknown `/api` paths into successful HTML responses. Prevent stale location responses with an appropriate cache policy. Expose only explicitly public configuration fields.

## Verification

- Run the affected build/type-check and lint scripts if present. Do not add or run unit tests or install a test framework.
- With a local server, check public reads, valid authenticated updates, and both mutation routes without valid credentials.
- Check invalid coordinates, malformed JSON, and oversized requests return explicit errors and leave the previous location unchanged.
- Check `/`, `/admin`, and an unknown API route; restart only a disposable local instance to verify the documented in-memory reset.
- Report the commands and manual checks actually performed; do not claim a production or device check from a local build.

## References

- [Nest validation](https://docs.nestjs.com/techniques/validation)
- [Nest providers and dependency injection](https://docs.nestjs.com/providers)
- [Nest guards](https://docs.nestjs.com/guards)
- [Nest static serving](https://docs.nestjs.com/recipes/serve-static)
