---
title: "Add a keyless currency converter tool"
labels:
  - "area: tools"
  - "good first issue"
  - "type: feature"
---

## Why

Currency questions are easier to answer correctly when the assistant can calculate using a published exchange rate.

## What to build

Add a tool that converts an amount between supported currency codes using Frankfurter reference rates and returns the amount, currencies, rate date, and result.

## Acceptance criteria

- [ ] The tool follows the tool instructions and has a unique snake_case name.
- [ ] It uses Frankfurter's free, keyless JSON rates endpoint and validates currency codes and a finite positive amount.
- [ ] It handles unsupported pairs, failed responses, and a 10-second timeout with clear errors.
- [ ] Its colocated tests mock fetch and cover a conversion and an error; no tests make network calls.
- [ ] Add exactly one alphabetized registry export and run the server checks.

## Files you'll probably touch
 
- `server/src/tools/currencyConverter.ts`
- `server/src/tools/currencyConverter.test.ts`
- `server/src/tools/index.tools.ts`

## Out of scope

- Real-time trading, financial advice, or a persistent exchange-rate cache.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- Use Frankfurter's public JSON API, for example `https://api.frankfurter.dev/v2/rate/USD/INR`. It requires no key, is reachable from India, and publishes reference rates rather than live trading prices.
- Make the rate date clear in the returned string.
- **Shared-file collision:** all 15 tool issues add a line to `server/src/tools/index.tools.ts`. Keep every contributor's export and sort the registry alphabetically when resolving a merge conflict.
