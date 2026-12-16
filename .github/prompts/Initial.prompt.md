# Project Specification: Zach Tracker

## 1. Project Overview

Create a whimsical website called **Zach Tracker** that displays Zach's active location during his work trip to Arkansas.

The website should look like a bizarre, colorful, Dr. Seuss-esque illustrated world. Its primary purpose is to let someone open the website and see where Zach currently is on a cartoon-styled map.

This is a deliberately simple application. Do not introduce unnecessary features, databases, background processing, analytics, or complicated infrastructure.

### Core Requirements
- A whimsical, illustrated map centered on Arkansas.
- A prominent marker representing Zach's current location, using the letter **Z**.
- An admin page where location data can be submitted.
- A NestJS backend.
- Server-side in-memory storage of the current location.
- Hosting directly on a Raspberry Pi.
- No database or persistent server-side storage.

## 2. Visual Design

The entire site should embrace a wacky, whimsical, Dr. Seuss-esque aesthetic.

Think:
- Exaggerated, crooked architecture.
- Winding, twisting roads.
- Oversized trees and peculiar vegetation.
- Colorful, irregular buildings.
- Whimsical cartoon illustrations.
- Playful typography.
- Unusual proportions and imaginative details.
- A storybook atmosphere.

Avoid generic dashboard designs, conventional Google Maps styling, corporate UI elements, or overly polished SaaS aesthetics.

### Typography

Use playful cartoon-style fonts for:
- The website title.
- Street names.
- Geographic labels.
- Map annotations.

Consider fonts such as Bangers, Lilita One, Fredoka, or other suitable display fonts.

Typography should remain readable despite the exaggerated aesthetic.

### Color Palette

Use a vibrant, storybook-inspired palette:
- Warm cream backgrounds.
- Bright greens.
- Turquoise and sky blue.
- Mustard yellow.
- Coral and orange.
- Purple accents.

Use irregular borders, hand-drawn outlines, and subtle paper-like textures where appropriate.

## 3. Main Page Layout

The homepage should be extremely simple.

### Header
- A centered H1 displaying "Zach Tracker".
- Use an oversized, whimsical display font.
- Keep the header relatively short.

### Map
- Occupies 100% of the available width.
- Occupies 100% of the remaining viewport height.
- Is the primary and essentially only content on the homepage.

The map should resize with the browser window.

Do not include:
- A Travel Log.
- Location history.
- Activity summaries.
- A timeline.
- Historical routes.
- Visit duration information.
- Statistics or analytics.

The homepage exists to show one thing: where Zach is right now.

## 4. Illustrated Map

The centerpiece of the application is a custom illustrated map.

The map must be:
- Read-only.
- Interactive for panning and zooming.
- Styled as a cartoon illustration rather than a conventional geographic map.
- Centered on the Arkansas work trip region.
- Based on actual geographic coordinates so the location marker remains accurate.

### Map Appearance

Transform the geographic map into a whimsical illustrated world.

Include:
- Curvy, hand-drawn-looking roads.
- Cartoon trees and forests.
- Peculiar houses and buildings.
- Caves and mountains.
- Rivers and lakes.
- Small decorative landmarks.
- Unusual street signs.
- Playful labels for popular streets and geographic features.

Street names should use cartoon typography and should follow the underlying roads where practical.

Use cartoon icons to represent geographic features:
- Trees for wooded areas.
- Caves for cave locations.
- Houses for residential areas.
- Mountains for elevated terrain.
- Water-themed illustrations for lakes and rivers.

Use actual geographic data for road and feature placement rather than randomly positioning decorative elements.

### Map Technology

Use Leaflet or another suitable lightweight mapping library.

Consider:
- OpenStreetMap geographic data.
- Custom illustrated tile layers.
- SVG overlays for cartoon illustrations and labels.
- Custom map markers.

The map must retain accurate geographic positioning despite its cartoon appearance.

### Zach's Location Marker

Zach's location must be represented by a large, distinctive **Z**.

Requirements:
- Use a stylized cartoon letter Z as the map marker.
- Make it visually prominent.
- Give it a playful outline and contrasting colors.
- Make it easy to distinguish from other map features.
- Update its position whenever the server receives new location information.

Do not use the conventional Google Maps blue location dot.

## 5. Location Data

The application will receive Google Maps tracking information through the admin interface.

For this application, only the latest active location matters.

### Location Processing

The backend should:
1. Accept location data submitted through the admin interface.
2. Parse the submitted data.
3. Extract valid geographic coordinates and timestamps.
4. Identify the most recent valid location.
5. Store that location in server memory.
6. Make the current location available through an API endpoint.

The application should not analyze historical activity or identify stationary periods.

When importing a Google Maps Timeline export, select the most recent valid location point. Do not display the other points or create a route from them.

Support a simple, clearly defined input format and handle malformed or missing coordinates gracefully.

Provide a useful confirmation after an import, including the selected location and timestamp.

## 6. NestJS Backend

Use NestJS as the application's backend and HTTP server.

NestJS should:
- Serve the static frontend.
- Provide the location API.
- Provide the admin authentication endpoints.
- Accept location updates.
- Maintain the current location in memory.

### In-Memory Storage

This application does not require a database.

Create a simple server-side location store, preferably a small injectable NestJS service.

It should contain the current active location:

```typescript
interface ActiveLocation {
    latitude: number;
    longitude: number;
    timestamp: string;
}
```

Requirements:
- Store only the latest active location.
- Replace the existing location whenever a newer valid update arrives.
- Expose the current location through a read-only API endpoint.
- Initialize with a configurable default map center or an empty location.
- Do not persist location information to disk.
- When the NestJS process restarts, the location may reset.

Keep the implementation simple. No Redis, database, message queue, or external storage service is necessary.

### Suggested API

`GET /api/location`

Returns the current active location.

Example:

```json
{
  "latitude": 34.7465,
  "longitude": -92.2896,
  "timestamp": "2026-12-15T18:30:00Z"
}
```

`POST /api/admin/location/import`

Accepts Google Maps tracking data and updates the active location.

The endpoint must require admin authentication.

Optionally support:

`POST /api/admin/location`

Accepts an individual location coordinate for manually updating Zach's position.

## 7. Admin Page

Create a separate admin page accessible at `/admin`.

The admin page exists solely to update Zach's active location.

### Authentication

Require a secret to log in.

The secret should be configured server-side through application configuration.

Use NestJS to validate the secret. Never expose the actual secret to the frontend.

Use a simple authenticated session or equivalent server-validated authentication mechanism.

Provide:
- Password input.
- Login action.
- Logout action.
- Protected location import interface.

### Location Import Interface

After authentication, provide:
- A file picker for Google Maps tracking JSON.
- An option to paste tracking JSON.
- An option to manually enter latitude and longitude.
- An import/update button.
- A preview of the selected coordinates.
- The timestamp associated with the active location.
- A confirmation when the active location is updated.
- A way to see the currently active coordinates.

Keep this page functional and straightforward. It does not need the elaborate styling of the homepage, although it should retain the overall visual theme.

## 8. Configuration

Provide a server-side configuration file.

Use NestJS ConfigModule or a similarly straightforward configuration mechanism.

Configuration should include:

```json
{
  "Map": {
    "Center": {
      "Latitude": 34.7465,
      "Longitude": -92.2896
    },
    "InitialZoom": 12
  },
  "Tracking": {
    "MinimumUpdateTimestamp": null
  },
  "Authentication": {
    "AdminSecret": "CHANGE_ME"
  },
  "Trip": {
    "Name": "Arkansas Work Trip"
  }
}
```

The configuration should be loaded by the NestJS backend and should not expose authentication secrets to the frontend.

Keep the actual configuration file out of source control when it contains private values. Provide an example configuration file instead.

Google Maps credentials should only be introduced if actually needed by the chosen integration. Prefer open geographic data wherever practical.

## 9. Frontend and Location Updates

The frontend should retrieve the active location from the NestJS API.

Use a simple polling mechanism to periodically request the latest location.

Suggested polling interval: 10 seconds.

When a new location is returned:
- Update Zach's Z marker.
- Pan or smoothly animate the map to the new location when appropriate.
- Avoid unnecessarily resetting the zoom level.
- Avoid excessive animation when the location has not changed.

The homepage should work without requiring a page refresh.

The map itself should remain read-only, with no ability for visitors to modify the location.

## 10. Deployment

The application will run on a Raspberry Pi.

Requirements:
- NestJS serves the compiled frontend and API from the same application.
- The production build should be self-contained.
- The application should listen on a configurable port.
- It should be accessible to other devices on the network or through the configured public access method.
- Provide instructions for running the application as a systemd service.
- Keep configuration and secrets outside the public static directory.
- Do not require GitHub Pages or any external hosting service.

Include a README explaining:
- Installation.
- Configuration.
- Development.
- Production build.
- Starting the NestJS server.
- Raspberry Pi deployment.
- Admin access.

## 11. Suggested Architecture

Keep the project modular without overengineering it.

Suggested backend structure:

```text
src/
  app.module.ts
  main.ts

  location/
    location.module.ts
    location.controller.ts
    location.service.ts
    models/
      active-location.interface.ts

  admin/
    admin.module.ts
    admin.controller.ts
    admin.service.ts
    guards/
      admin-auth.guard.ts

  config/
    configuration.ts
```

Suggested frontend components:

```text
frontend/
  components/
    Header
    IllustratedMap
    ZachMarker
    AdminLogin
    LocationImporter

  services/
    LocationApiService

  styles/
    theme
    typography
    map
```

The tracking parser should be a small, isolated service. It should only extract the latest valid location.

## 12. Acceptance Criteria

The project is complete when:

1. The homepage displays a centered "Zach Tracker" heading.
2. The map occupies the entire remaining viewport.
3. The map has a whimsical cartoon appearance.
4. Roads and geographic features align with actual coordinates.
5. Zach is represented by a distinctive Z marker.
6. An admin page is available at `/admin`.
7. Admin authentication is validated by the NestJS backend.
8. Google Maps tracking JSON can be submitted through the admin page.
9. The latest valid location is extracted and stored in memory.
10. The map automatically updates when the active location changes.
11. Visitors cannot modify location information.
12. No database or persistent tracking storage is required.
13. The application runs on a Raspberry Pi using NestJS.

## 13. Development Priorities

Implement in this order:

1. Establish the NestJS project and static frontend serving.
2. Build the homepage layout and whimsical design system.
3. Implement the geographic map with cartoon styling.
4. Implement the active location service and API.
5. Implement the Z marker and automatic location updates.
6. Build the admin authentication and import interface.
7. Implement Google Maps tracking data parsing.
8. Configure and test Raspberry Pi deployment.
9. Polish the visual design.

Prioritize simplicity and visual quality.

The finished result should look like someone turned a geographic map of Arkansas into a bizarre, colorful children's storybook, with one big cartoon Z showing exactly where Zach is.