---
title: "Add a safe joke tool"
labels:
  - "area: tools"
  - "good first issue"
  - "type: feature"
---

## Why

A small, safe joke gives the assistant a reliable answer when a user explicitly asks for a joke.

## What to build

Add a LangChain tool that requests one safe joke and formats either a one-part joke or a setup and delivery.

## Acceptance criteria

- [ ] The tool follows the tool instructions and has a unique snake_case name.
- [ ] It uses JokeAPI's safe-mode public JSON endpoint without a key.
- [ ] It handles both response shapes, non-success responses, and a 10-second timeout with clear errors.
- [ ] Its colocated tests mock fetch for both joke shapes and an error; no live request is made.
- [ ] Add exactly one alphabetized registry export and run the server checks.

## Files you'll probably touch

- `server/src/tools/safeJoke.ts`
- `server/src/tools/safeJoke.test.ts`
- `server/src/tools/index.tools.ts`

## Out of scope

- User-selected categories, ratings, or jokes from an LLM.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- Use `https://v2.jokeapi.dev/joke/Any?safe-mode`. JokeAPI provides a free public JSON endpoint without a key; it is reachable from India.
- Request safe-mode and format the two documented response variants. Don't return the complete API object.
- **Shared-file collision:** all 15 tool issues add a line to `server/src/tools/index.tools.ts`. Keep every contributor's export and sort the registry alphabetically when resolving a merge conflict.
