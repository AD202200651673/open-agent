---
title: "Add a Wikipedia summary tool"
labels:
  - "area: tools"
  - "good first issue"
  - "type: feature"
---

## Why

A concise encyclopedia summary helps the assistant answer factual questions without inventing a description.

## What to build

Add a tool that accepts a topic, requests the matching Wikipedia REST summary, and returns a short extract and canonical article URL.

## Acceptance criteria

- [ ] The tool follows the tool instructions and has a unique snake_case name.
- [ ] It calls the public Wikipedia REST summary JSON endpoint without a key.
- [ ] It reports missing pages and non-success responses with clear errors and a 10-second timeout.
- [ ] Its colocated test mocks fetch for a valid page and a missing page; tests make no network calls.
- [ ] Add exactly one alphabetized registry export and run the server checks.

## Files you'll probably touch

- `server/src/tools/wikipediaSummary.ts`
- `server/src/tools/wikipediaSummary.test.ts`
- `server/src/tools/index.tools.ts`

## Out of scope

- Full article retrieval, editing Wikipedia, or summarizing arbitrary websites.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- Use `https://en.wikipedia.org/api/rest_v1/page/summary/{title}`. This free public JSON endpoint is reachable from India; encode the title as a URL path segment.
- Keep the returned extract concise and include the canonical page URL.
- **Shared-file collision:** all 15 tool issues add a line to `server/src/tools/index.tools.ts`. Keep every contributor's export and sort the registry alphabetically when resolving a merge conflict.
