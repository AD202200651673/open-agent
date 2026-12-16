---
title: "Let users rename a chat"
labels:
  - "area: backend"
  - "area: frontend"
  - "level: medium"
  - "type: feature"
---

## Why

Automatically generated or default chat names are not always useful; users need to give conversations a title they can recognize.

## What to build

Add an owner-scoped chat-title update endpoint and a small rename interaction in the chat sidebar.

## Acceptance criteria

- [ ] Add a validated title update route using the existing route → validator → controller → DAO flow.
- [ ] Only the chat owner can rename a chat; another user's chat returns the existing 404 error envelope.
- [ ] The sidebar lets a user edit and save a title, displays the updated title without a reload, and handles errors accessibly.
- [ ] Add server and client tests for a successful rename, invalid title, and ownership protection; do not make real network calls.
- [ ] Run typecheck, lint, tests, and build in each changed package.

## Files you'll probably touch

- `server/src/routes/chat.routes.ts`
- `server/src/validators/chat.validators.ts`
- `server/src/controller/chat.controller.ts`
- `server/src/DAO/chat.dao.ts`
- `server/src/chat.test.ts`
- `client/src/api/chats.ts`
- `client/src/pages/ChatPage.tsx`
- `client/src/components/ChatSidebar.tsx`

## Out of scope

- Changing title-generation behavior or adding bulk chat management.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- Follow the existing `matchedData(req)` and shared response helpers. Keep all reads and writes owner-scoped.
- **Shared-file collision:** chat-management and streaming issues also touch the chat route/controller/DAO/tests and `client/src/api/chats.ts`; search-chat and delete-chat issues also change the sidebar and page. Coordinate overlapping hunks and preserve each feature's tests rather than replacing whole files.
