---
title: "Let users regenerate the last assistant answer"
labels:
  - "area: backend"
  - "area: frontend"
  - "level: medium"
  - "type: feature"
---

## Why

When an answer is incomplete or unhelpful, users should be able to ask for a fresh response without retyping the prompt.

## What to build

Add an owner-scoped server operation and an assistant-message action that re-runs the most recent user prompt in the chat.

## Acceptance criteria

- [ ] Regeneration is available only for the latest completed assistant answer when it follows a user message.
- [ ] The server checks chat ownership, avoids duplicating the user message, and streams/saves the replacement answer consistently.
- [ ] The client shows a clear regenerate action, busy/error states, and replaces the previous answer on completion.
- [ ] Add server/client tests for regeneration, ownership, and invalid history; use the fake model and make no real LLM or network calls.
- [ ] Run typecheck, lint, tests, and build in each changed package.

## Files you'll probably touch

- `server/src/routes/chat.routes.ts`
- `server/src/validators/chat.validators.ts`
- `server/src/controller/chat.controller.ts`
- `server/src/DAO/chat.dao.ts`
- `server/src/DAO/message.dao.ts`
- `server/src/chat.test.ts`
- `client/src/api/chats.ts`
- `client/src/pages/ChatPage.tsx`
- `client/src/components/MessageList.tsx`

## Out of scope

- Editing or regenerating arbitrary earlier messages, changing model settings, or adding conversation branching.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- Keep Mongoose operations in DAOs, validate route input, and return the shared API envelope before opening the SSE stream.
- **Shared-file collision:** the route/controller/DAO/chat test files and `client/src/api/chats.ts` overlap with rename, delete, stop-generation, and title/usage work; `server/src/DAO/message.dao.ts`, `ChatPage.tsx`, and `MessageList.tsx` overlap with other features too. Keep the route addition and regenerate action in small, non-destructive hunks.
