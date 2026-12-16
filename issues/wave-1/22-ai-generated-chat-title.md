---
title: "Generate a chat title after the first reply"
labels:
  - "area: backend"
  - "area: frontend"
  - "level: medium"
  - "type: feature"
---

## Why

The current first-message snippet is often not a useful title; a short summary of the first exchange makes chats easier to recognize.

## What to build

After the first assistant reply, generate a concise title from the first user message and reply, persist it, and update the sidebar.

## Acceptance criteria

- [ ] Generate a title only for a new/default-titled chat after its first completed assistant reply.
- [ ] Trim and cap the title to the existing 80-character model limit; fall back safely if generation fails.
- [ ] Keep title generation injectable so tests use a deterministic fake and never call a real LLM.
- [ ] Update the client list with the saved title and add tests for success, title limits, and fallback.
- [ ] Run typecheck, lint, tests, and build in each changed package.

## Files you'll probably touch

- `server/src/controller/chat.controller.ts`
- `server/src/DAO/chat.dao.ts`
- `server/src/services/chatTitle.service.ts`
- `server/src/chat.test.ts`
- `client/src/pages/ChatPage.tsx`

## Out of scope

- Renaming existing titled chats, background title generation, or title editing controls.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- The controller currently sets a default title from the user's first prompt before streaming; adjust this flow so only the first completed exchange is considered.
- Reuse the configured model through a small injectable service and make failure a non-fatal fallback. Tests must use a fake and never call Cohere.
- **Shared-file collision:** `ChatController`, `ChatDAO`, chat tests, and `ChatPage.tsx` are also likely touched by rename, delete, and other chat features. Coordinate overlapping changes; don't replace the existing send/stream flow wholesale.
