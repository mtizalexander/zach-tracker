---
name: static-frontend
description: 'Use when building or changing the static HTML, CSS, and browser JavaScript frontend served by NestJS, including the homepage layout, accessible admin forms, upload or paste preview, fetch error handling, and live location polling in Zach Tracker.'
---

# Static Frontend

## Goal

Keep the browser UI small, accessible, and resilient using plain HTML, CSS, and JavaScript. Preserve the playful map-first experience without adding a frontend framework.

## Workflow

1. Inspect existing pages, styles, scripts, static-serving configuration, and API shapes. Use existing asset and module conventions; do not add a bundler, component system, or state library without a concrete need.
2. Preserve the layout: a centered title above a map filling the remaining viewport, with a separate `/admin` page. Use a flexible layout with a definite map height, a `100vh` fallback where using `100dvh`, and no fixed pixel assumptions about screen size.
3. Use semantic HTML, visible form labels, associated error text, keyboard-operable controls, and visible focus. Announce meaningful success/error status accessibly without making every polling tick a screen-reader announcement. Respect reduced-motion preferences.
4. Render imported text and server messages with `textContent` or safe DOM construction, not interpolated `innerHTML`. Keep decorative SVG/HTML templates developer-controlled. Avoid embedding credentials or private configuration in page source.
5. Handle requests explicitly:
   - Check HTTP status before treating a `fetch` response as success; handle no-content responses according to the API contract.
   - Distinguish an empty location from a network error, unauthorized response, or invalid response body.
   - Check the response shape before passing coordinates/timestamps to the map.
   - Show useful errors and always restore pending controls in `finally`; do not log a secret or raw uploaded export.
6. Implement one polling loop for the public location, using the existing interval or roughly ten seconds if none is defined:
   - Fetch immediately, then schedule the next request after the current one settles. Avoid overlapping `setInterval` requests and duplicate loops.
   - Bound request duration, cancel obsolete work, and prevent stale responses from overwriting newer UI state.
   - Pause when the page is hidden where practical, resume with one fresh request, and clean up timers/listeners when the page is disposed.
   - On failure, retain the last good position with a visible stale/error state. Never present cached data as a successful fresh update.
   - Update the observation timestamp even when coordinates are unchanged; only animate actual movement.
7. Keep admin forms straightforward:
   - Support the requested file upload, pasted JSON, and manual coordinate flows with explicit labels.
   - Check file size before reading it; client validation improves UX but never replaces server validation.
   - Validate the entire numeric input; empty fields must not become zero. Display normalized coordinates and time for preview.
   - Invalidate a preview when its inputs change, require an explicit update action, and disable duplicate submissions while pending.
   - On success, display the server-confirmed active location. On failure, preserve useful input for correction.
   - Keep credentials out of URLs and browser persistent storage. Handle expired authentication clearly; every mutation must still be authorized by the backend.
8. Update directly affected user-facing instructions. Use shared helpers only when there is actual repeated logic; avoid a general-purpose frontend framework in miniature.

## Verification

- Use the running page at desktop and narrow mobile widths. Check keyboard navigation, focus, labels, contrast, overflow, and reduced motion.
- Check empty, loading, success, stale/offline, malformed-response, and unauthorized states relevant to the change.
- Submit a valid update, reject an invalid one, edit after preview, and verify repeated clicks do not create duplicate requests.
- Observe several polling cycles in browser network tools, including hiding/resuming the page; ensure one loop and no overlapping requests.
- Run existing build/type-check/lint scripts if applicable. Do not add or run unit tests, browser-test scaffolding, or new validation dependencies.

## References

- [MDN: Using Fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch)
- [MDN: Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API)
- [W3C: Forms accessibility](https://www.w3.org/WAI/tutorials/forms/)
