---
title: "Show token and tool usage per assistant message"
labels:
  - "area: backend"
  - "area: frontend"
  - "level: medium"
  - "type: feature"
---

## Why

Showing the usage associated with an answer helps users understand when tools ran and how much model output was produced.

## What to build

Persist and display per-assistant-message token usage and the tools already reported by the stream.

## Acceptance criteria

- [ ] Completed assistant messages store input/output token usage when the provider supplies it, with a clearly identified estimate only if a fallback is needed.
- [ ] Usage fields are returned in the existing message API shape and rendered unobtrusively with the existing tool badges.
- [ ] User messages and older records without usage continue to display correctly.
- [ ] Add model/API/client tests for usage present and absent; tests use the fake model and make no real LLM or network calls.
- [ ] Run typecheck, lint, tests, and build in each changed package.

## Files you'll probably touch

- `server/src/models/message.model.ts`
- `server/src/agent/streamAgentReply.ts`
- `server/src/controller/chat.controller.ts`
- `server/src/chat.test.ts`
- `client/src/api/chats.ts`
- `client/src/components/MessageList.tsx`

## Out of scope

- Billing calculations, per-user quotas, or usage dashboards.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- Check LangChain's message usage metadata before calculating estimates; do not infer exact provider billing from character counts.
- **Shared-file collision:** `MessageList.tsx` is also touched by Markdown and regenerate issues; `client/src/api/chats.ts`, the controller, and chat tests overlap with chat route/streaming features. Preserve existing `toolsUsed` behavior and make the new fields optional for stored messages.
