---
title: "Add an npm package information tool"
labels:
  - "area: tools"
  - "good first issue"
  - "type: feature"
---

## Why

Package metadata helps the assistant answer basic questions about current npm packages with sourced information.

## What to build

Add a tool that accepts an npm package name and returns its latest version, description, and package page URL.

## Acceptance criteria

- [ ] The tool follows the tool instructions and has a unique snake_case name.
- [ ] It uses the public npm registry JSON endpoint without a key.
- [ ] It validates package names and handles not-found, malformed response, HTTP errors, and a 10-second timeout clearly.
- [ ] Its colocated tests mock fetch for a package and a missing package; no network calls are made.
- [ ] Add exactly one alphabetized registry export and run the server checks.

## Files you'll probably touch

- `server/src/tools/npmPackageInfo.ts`
- `server/src/tools/npmPackageInfo.test.ts`
- `server/src/tools/index.tools.ts`

## Out of scope

- Installing packages, running package scripts, or recommending dependencies.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- Use `https://registry.npmjs.org/{package}`. The public registry endpoint is free, keyless JSON and reachable from India; URL-encode scoped names correctly.
- Return only metadata the model needs; never install or execute package code.
- **Shared-file collision:** all 15 tool issues add a line to `server/src/tools/index.tools.ts`. Keep every contributor's export and sort the registry alphabetically when resolving a merge conflict.
