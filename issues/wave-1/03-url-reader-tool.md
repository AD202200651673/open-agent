---
title: "Add a safe URL reader tool"
labels:
  - "area: tools"
  - "level: medium"
  - "type: feature"
---

## Why

The assistant should be able to read a public web page the user provides instead of relying only on a URL's appearance.

## What to build

Add a tool that fetches one public HTTP(S) page and returns its document title and readable text, with the text capped at 4,000 characters.

## Acceptance criteria

- [ ] The tool follows the tool instructions and has a unique snake_case name.
- [ ] It accepts only HTTP(S), rejects loopback/private/local destinations, and rechecks redirect destinations.
- [ ] It uses a 10-second timeout, checks `res.ok`, extracts title and readable text, and caps returned text at 4,000 characters.
- [ ] Its colocated test mocks fetch and covers HTML extraction, unsafe URLs, redirects/errors, and the length cap without network access.
- [ ] Add exactly one alphabetized registry export and run the server checks.

## Files you'll probably touch

- `server/src/tools/readUrl.ts`
- `server/src/tools/readUrl.test.ts`
- `server/src/tools/index.tools.ts`

## Out of scope

- JavaScript rendering, login-protected pages, PDFs, or crawling linked pages.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- This tool fetches the user's page directly; no third-party reader API or key is needed. Use the built-in `fetch` and a small, dependency-free HTML text extraction approach.
- Treat user-supplied URLs and redirects as untrusted. Do not fetch localhost, private-network IPs, or non-HTTP protocols.
- **Shared-file collision:** all 15 tool issues add a line to `server/src/tools/index.tools.ts`. Keep every contributor's export and sort the registry alphabetically when resolving a merge conflict.
