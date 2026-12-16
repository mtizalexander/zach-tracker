---
name: location-import
description: 'Use when implementing or fixing Google Maps Timeline JSON import, pasted tracking data, manual latitude/longitude input, coordinate and timestamp normalization, latest-valid-location selection, or location preview in Zach Tracker.'
---

# Location Import

## Goal

Extract one trustworthy location from the supported input and replace the active value only after validation. Do not build an activity-analysis engine or retain location history.

## Workflow

1. Read the current API contract and parser, if present. Identify the exact export shape from a local, sanitized example or documented schema. Google exports vary; support a clearly documented format rather than claiming to support every Timeline export.
2. Keep raw data private. Do not upload user exports to external tools, commit real coordinates/timestamps, log entire payloads, or create permanent fixture/history files. Use synthetic examples for manual checks.
3. Parse JSON at the input boundary and distinguish malformed JSON, unsupported structure, oversized input, and a supported export with no valid points. Return a useful error instead of an empty success.
4. Walk only supported structures using explicit guards over `unknown`. Avoid a generic recursive search for any keys named latitude or longitude; it can pair unrelated places and times. Use a single pass over candidates rather than sorting or copying the whole export.
5. Normalize coordinates through one shared helper:
   - Decimal latitude must be finite and within `[-90, 90]`; longitude within `[-180, 180]`.
   - Convert documented E7 fields by dividing by `10,000,000`; do not guess the scale from magnitude.
   - Accept numeric strings only where the input format explicitly permits them, and validate the entire value before conversion. Reject blanks, partial numbers, booleans, `null`, and non-finite results.
   - Treat zero as valid; do not use truthiness to detect missing coordinates. Reject out-of-range values instead of silently clamping or swapping them.
6. Normalize time from documented fields and units. Convert epoch seconds/milliseconds only according to the schema; require an explicit offset for date-time strings, reject invalid dates, compare numeric instants, and emit a UTC ISO timestamp.
   - Associate coordinates with their actual observation time, not an unrelated segment end time.
   - Do not turn an undated import point into the newest point by assigning the current time.
   - Manual input without a timestamp may use server receipt time only if that is the documented API contract.
7. Select the greatest valid observation timestamp, regardless of array order. Skip invalid individual points only inside an otherwise supported export; fail if none remain. Keep ties deterministic, preserving the existing rule or using first encountered for equal timestamps.
8. Apply any existing minimum-timestamp or overwrite policy separately from candidate selection. Validate fully before updating the singleton store. A failed import must leave the old location intact.
9. Preview the normalized candidate without mutation and clearly display coordinates and observation time. Keep preview and submission rules aligned; the server remains authoritative and must revalidate submission. Do not add an endpoint or duplicate a large parser solely for preview if existing flow can serve it.
10. Document supported shapes, timestamp/coordinate units, input-size limits, and failure behavior with small synthetic examples. Do not introduce Google credentials for offline JSON import.

## Verification

Use temporary synthetic payloads in the running app or existing developer workflow, not a unit-test suite:

- Unsorted valid points choose the greatest timestamp, not the final array element.
- A newer invalid point does not defeat an older valid point; an all-invalid export fails.
- Zero coordinates and legal boundaries work; out-of-range, blank, and malformed values fail.
- Supported E7 and timestamp representations normalize exactly to the expected decimal coordinates and UTC instant.
- Equivalent time zones compare equally; missing/invalid observation times do not become "now."
- Preview leaves state unchanged; a valid authenticated commit updates it; a rejected import preserves it.

Run existing build/type-check/lint scripts when parser code changes. Do not add or run unit tests, test dependencies, or persistent sample data.
