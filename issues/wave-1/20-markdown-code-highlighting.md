---
title: "Render assistant Markdown with code highlighting and copy"
labels:
  - "area: frontend"
  - "level: medium"
  - "type: feature"
---

## Why

Assistant replies often include Markdown and code; displaying them as plain text makes explanations harder to read and code harder to reuse.

## What to build

Render assistant messages as safe Markdown, highlight fenced code blocks, and provide a copy button for each code block.

## Acceptance criteria

- [ ] Assistant messages render common Markdown and fenced code; user messages keep their current plain-text behavior.
- [ ] Raw HTML from message content is not enabled.
- [ ] Code highlighting works for fenced blocks and each block has a keyboard-accessible copy control with feedback.
- [ ] Add focused client tests for Markdown, code, copy behavior, and untrusted HTML.
- [ ] Run typecheck, lint, tests, and build in `client/`.

## Files you'll probably touch

- `client/src/components/MessageList.tsx`
- `client/src/components/MessageList.test.tsx`
- `client/src/styles/theme.css`
- `client/package.json`
- `client/package-lock.json`

## Out of scope

- Editing messages, rendering arbitrary HTML, or adding Markdown to user messages.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- The client currently has no Markdown renderer. The issue allows adding `react-markdown` and `rehype-highlight` (and their lockfile updates); do not enable raw HTML.
- **Shared-file collision:** regenerate-reply and usage-display issues also add assistant-message UI in `MessageList.tsx`. Keep rendering changes isolated from their action/metadata controls.
