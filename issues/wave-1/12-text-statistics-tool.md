---
title: "Add a pure-code text statistics tool"
labels:
  - "area: tools"
  - "good first issue"
  - "type: feature"
---

## Why

Word, character, and sentence counts are simple deterministic facts that the assistant should calculate rather than estimate.

## What to build

Add a pure-code tool that accepts text and returns useful basic counts such as words, characters, and lines.

## Acceptance criteria

- [ ] The tool follows the tool instructions and has a unique snake_case name.
- [ ] It defines and consistently applies whether whitespace counts toward characters and how empty text is treated.
- [ ] It returns compact counts and safely handles empty and multiline text.
- [ ] Its colocated tests cover empty, whitespace, and representative multiline input without network calls.
- [ ] Add exactly one alphabetized registry export and run the server checks.

## Files you'll probably touch

- `server/src/tools/textStats.ts`
- `server/src/tools/textStats.test.ts`
- `server/src/tools/index.tools.ts`

## Out of scope

- Sentiment, grammar analysis, or sending text to an external service.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- Keep the implementation dependency-free and document the character-count convention in the result.
- Include a meaningful example in the schema description.
- **Shared-file collision:** all 15 tool issues add a line to `server/src/tools/index.tools.ts`. Keep every contributor's export and sort the registry alphabetically when resolving a merge conflict.
