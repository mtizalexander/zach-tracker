# Zach Tracker 🗺️

A whimsical, cartoon-styled live location map that shows Zach's whereabouts during his Arkansas work trip.

Inspired by the bizarre, colorful worlds of Dr. Seuss, Zach Tracker turns an ordinary geographic map into an illustrated storybook.

## Features

### 🗺️ Whimsical Illustrated Map
- Full-screen interactive map with pan and zoom support.
- Dr. Seuss-inspired cartoon aesthetic.
- Illustrated roads, streets, rivers, forests, and landmarks.
- Cartoon trees, houses, caves, mountains, and other geographic features.
- Playful typography for street names and map labels.
- Geographic features remain aligned with their actual coordinates.
- Centered around the Arkansas work trip region.

### Z Zach's Location
- Zach's position is represented by a distinctive cartoon **Z** map marker.
- The marker updates automatically when new location data is received.
- Smooth map transitions when Zach moves.
- Automatically refreshes location information without requiring a page reload.
- Displays the timestamp of the latest reported location.

### 🔐 Admin Interface
- Dedicated admin page at `/admin`.
- Secret-based authentication.
- Server-side authentication validation.
- Import Google Maps Timeline tracking JSON.
- Paste tracking JSON directly into the interface.
- Manually enter latitude and longitude.
- Preview location information before updating.
- View the currently active location.
- Replace the active location whenever new data is submitted.

### 📍 Location Processing
- Extracts the most recent valid location from imported Google Maps tracking data.
- Normalizes coordinates and timestamps.
- Validates geographic coordinates.
- Rejects malformed location data.
- Stores only the latest active location.
- No historical activity tracking or route generation.

## Application Layout

The homepage consists of two primary elements:

| Element | Layout |
|---|---|
| Header | Centered Zach Tracker title |
| Map | Full width and all remaining viewport height |

The map is the primary focus of the application.

The admin interface is separate from the public-facing map.

## Technology

| Component | Technology |
|---|---|
| Backend | NestJS |
| Frontend | Static frontend served by NestJS |
| Mapping | Leaflet |
| Geographic Data | OpenStreetMap |
| Map Illustrations | Custom SVG overlays and cartoon markers |
| Data Storage | Server-side in-memory storage |
| Configuration | Server-side application configuration |
| Hosting | Raspberry Pi |

## Architecture

Zach Tracker intentionally avoids unnecessary infrastructure.

- No database.
- No Redis.
- No external storage service.
- No persistent location history.
- No background job processing.

The NestJS backend maintains one active location in memory.

When the application restarts, the active location resets unless initialized through another update.

## Location API

`GET /api/location`

Returns the currently active location.

`POST /api/admin/location/import`

Imports Google Maps tracking data and extracts the latest valid location.

`POST /api/admin/location`

Manually updates Zach's location using geographic coordinates.

Administrative endpoints require authentication.

## Design Philosophy

Zach Tracker should feel less like a tracking dashboard and more like a page from an extremely strange children's adventure book.

Visual priorities:
- Whimsical illustrations over conventional map styling.
- Playful typography.
- Exaggerated shapes and proportions.
- Bright, cheerful colors.
- A distinctive cartoon identity.
- Geographic accuracy beneath the illustrations.

**The entire purpose of Zach Tracker is simple: open the map, find the giant Z, and see where Zach is.**

## Development Workflow

This is a small, disposable app. Favor clean, understandable code and a working feature over production-platform infrastructure.

- Use the simplest implementation that meets the current requirement. Keep controllers, business logic, parsing, and presentation separate without adding layers for hypothetical reuse.
- Do not add, generate, or run unit tests. Do not introduce test frameworks, test dependencies, coverage targets, or test scaffolding. Prefer existing build, type-check, lint, and focused manual smoke checks.
- Before running commands, inspect the package scripts and installed tooling. Do not assume build or lint scripts exist, and do not install tooling just to validate documentation changes.
- Keep dependencies few and purposeful. Reuse platform APIs and existing helpers; preserve the package manager, module format, and lockfile conventions.
- Use TypeScript types and runtime boundary validation together. Do not hide errors with unsafe casts, broad catches, fabricated data, or success-shaped fallbacks.
- Keep basic safety even for a throwaway app: server-side authorization, bounded inputs, private secrets, safe DOM updates, and useful error messages.
- Preserve the single-process, single-active-location design. Do not add a database, persistent tracking history, queues, distributed caches, frontend framework, or generic repository layer without an explicit need.
- Make scoped changes, update directly affected documentation, and report what was actually verified. Documentation-only changes need metadata/link checks, not an application build.

### Technology Skills

Use these project-local skills for their matching workflows:

| Skill | Use for |
|---|---|
| [nestjs-api](./skills/nestjs-api/SKILL.md) | NestJS, TypeScript, REST endpoints, validation, authentication, and the in-memory location service |
| [location-import](./skills/location-import/SKILL.md) | Google Maps Timeline JSON, coordinate/timestamp normalization, preview, and latest-point selection |
| [static-frontend](./skills/static-frontend/SKILL.md) | Plain HTML/CSS/JavaScript, accessible admin forms, fetch, and location polling |
| [leaflet-map](./skills/leaflet-map/SKILL.md) | Leaflet, OpenStreetMap, the Z marker, SVG illustrations, and geographic alignment |
| [raspberry-pi-deployment](./skills/raspberry-pi-deployment/SKILL.md) | Node.js production builds, static assets, configuration, and a single systemd service |