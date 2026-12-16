---
title: "Add a dictionary lookup tool"
labels:
  - "area: tools"
  - "good first issue"
  - "type: feature"
---

## Why

Definitions and pronunciation details give the assistant a dependable source for word-meaning questions.

## What to build

Add a tool that looks up an English word and returns a compact definition, part of speech, and pronunciation when available.

## Acceptance criteria

- [ ] The tool follows the tool instructions and has a unique snake_case name.
- [ ] It calls the Free Dictionary API's public JSON endpoint without a key.
- [ ] It handles unknown words, malformed responses, HTTP errors, and a 10-second timeout clearly.
- [ ] Its colocated test mocks fetch for a successful lookup and an unknown word; no live API call is made.
- [ ] Add exactly one alphabetized registry export and run the server checks.

## Files you'll probably touch

- `server/src/tools/dictionary.ts`
- `server/src/tools/dictionary.test.ts`
- `server/src/tools/index.tools.ts`

## Out of scope

- Translation, audio playback, or user-generated dictionary entries.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- Use `https://api.dictionaryapi.dev/api/v2/entries/en/{word}`. The Free Dictionary API is keyless, returns JSON, and its public endpoint is reachable from India.
- Choose one or two concise definitions; do not return the full response payload.
- **Shared-file collision:** all 15 tool issues add a line to `server/src/tools/index.tools.ts`. Keep every contributor's export and sort the registry alphabetically when resolving a merge conflict.
