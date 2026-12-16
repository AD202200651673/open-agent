---
title: "Add a Hacker News top stories tool"
labels:
  - "area: tools"
  - "good first issue"
  - "type: feature"
---

## Why

The assistant can answer questions about current developer-community stories with a short, sourced list.

## What to build

Add a tool that fetches a small number of Hacker News top stories and returns their titles, scores, and URLs.

## Acceptance criteria

- [ ] The tool follows the tool instructions and has a unique snake_case name.
- [ ] It uses the public Hacker News Firebase JSON API without a key and caps the number of item requests.
- [ ] It skips deleted or missing items and handles HTTP errors and a 10-second timeout clearly.
- [ ] Its colocated tests mock fetch for story IDs, item records, and failures; no live calls are made.
- [ ] Add exactly one alphabetized registry export and run the server checks.

## Files you'll probably touch

- `server/src/tools/hackerNewsTopStories.ts`
- `server/src/tools/hackerNewsTopStories.test.ts`
- `server/src/tools/index.tools.ts`

## Out of scope

- Posting, voting, comments, or retrieving the full story discussion.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- Use `https://hacker-news.firebaseio.com/v0/topstories.json` and `https://hacker-news.firebaseio.com/v0/item/{id}.json`. These free, keyless public JSON endpoints are reachable from India.
- Limit the requested story count (for example, five) and return a small summary with each story URL.
- **Shared-file collision:** all 15 tool issues add a line to `server/src/tools/index.tools.ts`. Keep every contributor's export and sort the registry alphabetically when resolving a merge conflict.
