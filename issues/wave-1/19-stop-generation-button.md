---
title: "Let users stop a streaming assistant reply"
labels:
  - "area: backend"
  - "area: frontend"
  - "level: medium"
  - "type: feature"
---

## Why

Users should be able to stop a long or unwanted response instead of waiting for the stream to finish.

## What to build

Add a Stop button that aborts the client request and verify that the server cancels its LangChain stream and cleans up the SSE connection.

## Acceptance criteria

- [ ] While a reply is streaming, the send control is replaced or accompanied by an accessible Stop button.
- [ ] Stopping aborts the browser request, clears the busy state, and leaves the chat usable for another message.
- [ ] Verify the existing server `close` handler aborts the agent signal and does not save a partial assistant reply; fix it if the test exposes a gap.
- [ ] Add client and server tests for stopping/aborting without real LLM or network calls.
- [ ] Run typecheck, lint, tests, and build in each changed package.

## Files you'll probably touch

- `client/src/pages/ChatPage.tsx`
- `client/src/components/MessageInput.tsx`
- `client/src/api/chats.ts`
- `client/src/api/client.ts`
- `client/src/api/client.test.ts`
- `client/src/pages/ChatPage.test.tsx`
- `server/src/controller/chat.controller.ts`
- `server/src/chat.test.ts`

## Out of scope

- Pausing/resuming generations, retrying failed requests, or adding a second generation endpoint.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- `streamMessage` can accept an `AbortSignal`; keep the active `AbortController` in a ref and clear it in `finally`.
- The server already listens for the response `close` event and passes an `AbortSignal` to `streamAgentReply`; test that behavior rather than adding a separate cancellation protocol.
- **Shared-file collision:** the server controller/chat tests and `client/src/api/chats.ts` are also touched by chat API/streaming issues; `ChatPage.tsx` is changed by several sidebar and reply features. Coordinate those hunks and keep the abort lifecycle intact.
