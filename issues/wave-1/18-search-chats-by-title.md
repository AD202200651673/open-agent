---
title: "Search chats by title"
labels:
  - "area: frontend"
  - "level: medium"
  - "type: feature"
---

## Why

As the recent-chat list grows, users need a quick way to find an existing conversation.

## What to build

Add an accessible search field to the sidebar that filters the already-loaded chat list by title.

## Acceptance criteria

- [ ] Search filters titles case-insensitively as the user types.
- [ ] An empty query shows the existing recent-chat list and a no-results state is clear.
- [ ] The search field has an accessible label and remains usable on mobile and desktop.
- [ ] Add focused client tests for matching, case-insensitivity, clearing, and no results.
- [ ] Run typecheck, lint, tests, and build in `client/`.

## Files you'll probably touch

- `client/src/components/ChatSidebar.tsx`
- `client/src/components/ChatSidebar.test.tsx`
- `client/src/pages/ChatPage.tsx`

## Out of scope

- Searching message contents, server-side indexing, or changing the API.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- The sidebar already receives the chat titles from `ChatPage`; keep this focused on filtering that list.
- **Shared-file collision:** rename-chat and delete-chat issues also change `ChatSidebar.tsx` and `ChatPage.tsx`. Keep the search state and rendering changes separate from their actions, and resolve overlapping JSX without dropping another feature.
