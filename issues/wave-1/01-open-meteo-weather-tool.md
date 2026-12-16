---
title: "Add an Open-Meteo weather tool"
labels:
  - "area: tools"
  - "good first issue"
  - "type: feature"
---

## Why

QuietChat can answer questions more reliably when it can look up current local weather instead of guessing.

## What to build

Add a LangChain tool that accepts a place, geocodes it, fetches current weather from Open-Meteo, and returns a short summary with the place, temperature, and conditions.

## Acceptance criteria

- [ ] The tool follows the tool instructions and has a unique snake_case name.
- [ ] It uses Open-Meteo's public geocoding and forecast JSON endpoints with no API key.
- [ ] It validates input, handles unknown places and failed responses clearly, and uses a 10-second fetch timeout.
- [ ] A colocated `.test.ts` mocks fetch and covers successful data and an error; no test makes a network call.
- [ ] Add exactly one alphabetized export to the shared registry and run the server checks.

## Files you'll probably touch

- `server/src/tools/weather.ts`
- `server/src/tools/weather.test.ts`
- `server/src/tools/index.tools.ts`

## Out of scope

- Forecasts beyond current conditions, maps, and weather alerts.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- Use Open-Meteo's free, keyless Geocoding API (`geocoding-api.open-meteo.com/v1/search`) and Forecast API (`api.open-meteo.com/v1/forecast`); both return JSON and the public endpoints are reachable from India.
- Return only a few useful fields. Keep fetch mocked in tests.
- **Shared-file collision:** all 15 tool issues add a line to `server/src/tools/index.tools.ts`. Keep every contributor's export and sort the registry alphabetically when resolving a merge conflict.
