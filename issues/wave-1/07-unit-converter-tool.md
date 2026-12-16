---
title: "Add a pure-code unit converter tool"
labels:
  - "area: tools"
  - "good first issue"
  - "type: feature"
---

## Why

Simple unit conversions are deterministic and should not require the assistant to guess or call an external service.

## What to build

Add a pure-code tool for a small, clearly documented set of common length, mass, and temperature conversions.

## Acceptance criteria

- [ ] The tool follows the tool instructions and has a unique snake_case name.
- [ ] It supports a focused, documented set of units and rejects unsupported or incompatible pairs.
- [ ] It validates finite numeric input and returns a concise result with the target unit.
- [ ] Its colocated tests cover representative length, mass, and temperature conversions plus invalid input.
- [ ] Add exactly one alphabetized registry export and run the server checks.

## Files you'll probably touch

- `server/src/tools/unitConverter.ts`
- `server/src/tools/unitConverter.test.ts`
- `server/src/tools/index.tools.ts`

## Out of scope

- An exhaustive scientific unit catalog or external conversion API.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- Keep conversion constants and supported units in the tool; there is no external API or dependency.
- Include examples for every schema field and keep the result easy for the model to quote.
- **Shared-file collision:** all 15 tool issues add a line to `server/src/tools/index.tools.ts`. Keep every contributor's export and sort the registry alphabetically when resolving a merge conflict.
