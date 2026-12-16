---
title: "Let users delete a chat and its messages"
labels:
  - "area: backend"
  - "area: frontend"
  - "level: medium"
  - "type: feature"
---

## Why

Users need a clear way to remove conversations they no longer want to keep.

## What to build

Add an owner-scoped delete endpoint that removes a chat and all of its messages, plus a confirmed delete action in the sidebar.

## Acceptance criteria

- [ ] Add a validated delete route using the existing route → validator → controller → DAO flow.
- [ ] Verify ownership before deleting; a missing or other user's chat returns the existing 404 envelope.
- [ ] Delete all messages for the chat and the chat itself, with no orphaned messages after success.
- [ ] The sidebar asks for confirmation, removes the deleted chat from the list, and navigates away if it was active.
- [ ] Add API and client tests for success, ownership protection, and UI behavior; tests make no real network calls.

## Files you'll probably touch

- `server/src/routes/chat.routes.ts`
- `server/src/controller/chat.controller.ts`
- `server/src/DAO/chat.dao.ts`
- `server/src/DAO/message.dao.ts`
- `server/src/chat.test.ts`
- `client/src/api/chats.ts`
- `client/src/pages/ChatPage.tsx`
- `client/src/components/ChatSidebar.tsx`

## Out of scope

- Account deletion, restore/undo, or deleting a single message.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- Follow existing owner-scoped lookup behavior before any delete. Keep Mongoose queries inside DAOs.
- **Shared-file collision:** rename-chat and search-chat issues also change `ChatSidebar.tsx`/`ChatPage.tsx`; chat API, streaming, and title issues also touch route/controller/DAO/tests and `client/src/api/chats.ts`. Regeneration also changes `server/src/DAO/message.dao.ts`. Coordinate shared hunks and preserve every feature.
