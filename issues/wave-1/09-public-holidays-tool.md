---
title: "Add a public holiday lookup tool"
labels:
  - "area: tools"
  - "level: medium"
  - "type: feature"
---

## Why

Country-specific holiday lookups help the assistant give useful calendar answers without inventing dates.

## What to build

Add a tool that returns a concise list of public holidays for a requested country and year using Calendarific's JSON API.

## Acceptance criteria

- [ ] The tool follows the tool instructions and has a unique snake_case name.
- [ ] It validates the ISO country code and year, and calls the documented Calendarific holidays endpoint.
- [ ] It reads its optional API key inside the tool, uses a 10-second timeout, reports missing keys clearly, and does not prevent server startup.
- [ ] Add an empty `CALENDARIFIC_API_KEY` entry to `server/.env.example`; tests mock fetch and cover success, missing key, and API error.
- [ ] Add exactly one alphabetized registry export and run the server checks.

## Files you'll probably touch

- `server/src/tools/publicHolidays.ts`
- `server/src/tools/publicHolidays.test.ts`
- `server/src/tools/index.tools.ts`
- `server/.env.example`

## Out of scope

- Local events, reminders, or adding holidays to a calendar.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- Calendarific's free plan requires an API key; its documented endpoint is `https://calendarific.com/api/v2/holidays` with `api_key`, `country`, and `year` query parameters. The JSON service supports India and is reachable from India.
- Keep the key inside this tool (never in shared config or a committed secret), and return only date and holiday names.
- **Shared-file collision:** all 15 tool issues add a line to `server/src/tools/index.tools.ts`. Keep every contributor's export and sort the registry alphabetically when resolving a merge conflict.
- **Shared-file collision:** the YouTube transcript issue also adds a key placeholder to `server/.env.example`; preserve both empty entries.
