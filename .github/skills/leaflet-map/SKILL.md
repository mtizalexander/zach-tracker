---
name: leaflet-map
description: 'Use when implementing or adjusting Leaflet maps, OpenStreetMap tiles and attribution, the cartoon Z marker, geographic SVG overlays, illustrated landmarks, map resizing, pan/zoom behavior, or map performance in Zach Tracker.'
---

# Leaflet Map

## Goal

Make the map whimsical and readable while keeping real geographic features aligned. The giant Z must be easy to find without disrupting navigation or overloading a Raspberry Pi/mobile browser.

## Workflow

1. Inspect the installed Leaflet version, loading method, map setup, styles, marker code, and location-update flow. Use version-matched APIs; do not switch major versions or mix module/global examples as an incidental change.
2. Create one map instance after its container has a definite size. Preserve its lifecycle; update layers and markers instead of recreating the map on every poll. Notify Leaflet when a genuine container-size change requires recalculation, using `invalidateSize()` where supported.
3. Keep coordinate systems explicit:
   - Leaflet latitude/longitude pairs use `[latitude, longitude]`.
   - GeoJSON positions use `[longitude, latitude]`.
   - Use Leaflet projection/layer APIs instead of hand-written screen-coordinate math.
   - The configured Arkansas center is a viewport default, not a fabricated active location.
4. Use a distinct developer-authored Z icon, such as a `divIcon` containing trusted SVG. Set its size and anchor deliberately, keep it above decorative layers, and provide an accessible name. Do not enable dragging or editing on the public location marker.
5. On a valid update, create the marker if needed or move the existing marker with the version-appropriate `setLatLng` API. Preserve zoom. Recenter only when appropriate to the existing follow behavior; do not repeatedly fight a user who is exploring the map. Avoid animation when unchanged and respect reduced motion.
6. Anchor illustrations to actual map data:
   - Use markers for point landmarks, vector layers for geographic lines/polygons, and bounded SVG overlays for artwork authored against geographic bounds.
   - Set an SVG `viewBox` and suitable bounds; ensure aspect-ratio behavior matches the intended alignment.
   - Use panes/layer ordering intentionally. Decorative layers should normally be non-interactive and must not block pan, zoom, attribution, or the Z marker.
   - Reuse a small set of original lightweight illustrations. Do not invent geographic landmarks or scatter random trees/houses and present them as real features.
7. Understand raster limitations: a tile image cannot be restyled feature by feature. Use permitted tiles and geographic overlays for the requested look; do not accidentally introduce a vector-tile renderer, tile server, or bulk geographic-data pipeline.
8. Respect the tile provider:
   - Keep visible OpenStreetMap and any provider-required attribution.
   - Check the current provider usage policy before changing tile access. Public OSM tiles have no availability guarantee; do not add bulk download, offline prefetch, cache-busting, or cache-policy bypasses.
   - Use HTTPS endpoints and configured supported zoom limits. Do not expose private provider credentials.
   - Handle tile-load failures visibly without inventing a map or location.
9. Keep work bounded: reuse layers, avoid per-frame reconstruction, and limit decorative detail at low zoom. Favor CSS/SVG over many large assets or an extra animation library. Remove obsolete listeners/layers on teardown.

## Verification

- Pan and zoom repeatedly at several zoom levels; verify geographic illustrations stay anchored, marker alignment holds, and decorations do not intercept controls.
- Resize the window and check a narrow/mobile viewport for blank strips, clipped attribution, and an invisible map.
- Submit two different valid locations, then the same coordinates with a newer timestamp. Verify one Z marker, correct position/time, preserved zoom, and no needless animation.
- Verify empty location, tile failures, keyboard controls, and reduced-motion behavior.
- Run applicable existing build/lint checks. Do not add or run unit tests or browser-test infrastructure.

## References

- [Leaflet API reference](https://leafletjs.com/reference.html)
- [Leaflet image, video, and SVG overlays](https://leafletjs.com/examples/overlays/)
- [OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/)
- [OpenStreetMap attribution](https://www.openstreetmap.org/copyright)
