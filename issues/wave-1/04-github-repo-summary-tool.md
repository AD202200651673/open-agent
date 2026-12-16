---
title: "Add a public GitHub repository summary tool"
labels:
  - "area: tools"
  - "good first issue"
  - "type: feature"
---

## Why

The assistant can give more accurate repository overviews when it can inspect public repository metadata directly.

## What to build

Add a tool that accepts an owner and repository name and returns a compact summary of a public GitHub repository.

## Acceptance criteria

- [ ] The tool follows the tool instructions and has a unique snake_case name.
- [ ] It uses GitHub's public repository REST JSON endpoint without a token.
- [ ] It returns only useful fields such as description, stars, language, and URL, with a 10-second fetch timeout.
- [ ] It handles invalid names, missing/private repositories, API errors, and timeouts with clear errors.
- [ ] Its colocated test mocks fetch and makes no live GitHub request; add one alphabetized registry export.

## Files you'll probably touch

- `server/src/tools/githubRepo.ts`
- `server/src/tools/githubRepo.test.ts`
- `server/src/tools/index.tools.ts`

## Out of scope

- Private repositories, writes to GitHub, authentication, and issue or pull-request management.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- Use `https://api.github.com/repos/{owner}/{repo}`. Public repository reads are free, keyless JSON requests and the endpoint is reachable from India; send an appropriate `Accept` header.
- Respect API errors and return a small summary rather than the raw response.
- **Shared-file collision:** all 15 tool issues add a line to `server/src/tools/index.tools.ts`. Keep every contributor's export and sort the registry alphabetically when resolving a merge conflict.
