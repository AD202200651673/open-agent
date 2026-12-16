---
title: "Add an IP country lookup tool"
labels:
  - "area: tools"
  - "good first issue"
  - "type: feature"
---

## Why

An IP-country lookup can give the assistant a quick geographic hint when a user asks about a public IP address.

## What to build

Add a tool that accepts an IPv4 or IPv6 address and returns only the country and country code from a public geolocation response.

## Acceptance criteria

- [ ] The tool follows the tool instructions and has a unique snake_case name.
- [ ] It validates the supplied IP and uses a no-key HTTPS JSON endpoint.
- [ ] It returns a small country-only result and handles invalid addresses, provider errors, and a 10-second timeout clearly.
- [ ] Its colocated tests mock fetch for a valid address and failure; tests make no real network call.
- [ ] Add exactly one alphabetized registry export and run the server checks.

## Files you'll probably touch

- `server/src/tools/ipCountry.ts`
- `server/src/tools/ipCountry.test.ts`
- `server/src/tools/index.tools.ts`

## Out of scope

- Looking up the server caller's IP, precise location, or identity.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- Use `https://ipwho.is/{ip}`. Its public endpoint returns JSON without an API key and is reachable from India; check the response's success flag before using fields.
- Avoid returning city, coordinates, ISP, or the full provider response.
- **Shared-file collision:** all 15 tool issues add a line to `server/src/tools/index.tools.ts`. Keep every contributor's export and sort the registry alphabetically when resolving a merge conflict.
