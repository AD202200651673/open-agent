---
title: "Add a time-zone converter tool"
labels:
  - "area: tools"
  - "good first issue"
  - "type: feature"
---

## Why

The assistant can answer time-zone questions precisely without relying on fixed UTC offsets that ignore daylight saving time.

## What to build

Add a pure-code tool that takes an ISO-8601 instant and an IANA time-zone identifier and returns the local date and time in that zone.

## Acceptance criteria

- [ ] The tool follows the tool instructions and has a unique snake_case name.
- [ ] It validates the ISO instant and time-zone identifier and handles invalid values clearly.
- [ ] It uses `Intl.DateTimeFormat` with the requested IANA zone rather than a hard-coded offset.
- [ ] Its colocated tests cover UTC, a non-UTC zone, and invalid input without network calls.
- [ ] Add exactly one alphabetized registry export and run the server checks.

## Files you'll probably touch

- `server/src/tools/convertTimeZone.ts`
- `server/src/tools/convertTimeZone.test.ts`
- `server/src/tools/index.tools.ts`

## Out of scope

- Scheduling, calendar integration, or converting ambiguous wall-clock times without an offset.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- Use the runtime's built-in `Intl.DateTimeFormat`; no API or dependency is needed.
- Include a field example for the ISO timestamp and the IANA time zone (for example `Asia/Kolkata`).
- **Shared-file collision:** all 15 tool issues add a line to `server/src/tools/index.tools.ts`. Keep every contributor's export and sort the registry alphabetically when resolving a merge conflict.
