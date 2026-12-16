---
title: "Audit request validation across all API routes"
labels:
  - "area: backend"
  - "level: hard"
  - "type: feature"
---

## Why

Every user-controlled path, body, and query value should be validated before it reaches controller or persistence code.

## What to build

Audit every registered auth and chat route, add any missing express-validator checks, and add regression tests proving invalid input is rejected before controller/DAO work.

## Acceptance criteria

- [ ] Review each route in `auth.routes.ts` and `chat.routes.ts`, documenting which params, body fields, and query fields it accepts.
- [ ] Validate every user-controlled input with express-validator and read sanitized values through `matchedData(req)`.
- [ ] Preserve the shared validation error envelope and existing valid request behavior.
- [ ] Add focused tests for invalid body/params/query inputs and verify protected/owner-scoped behavior still works.
- [ ] Run typecheck, lint, tests, and build in `server/`.

## Files you'll probably touch

- `server/src/routes/auth.routes.ts`
- `server/src/routes/chat.routes.ts`
- `server/src/validators/auth.validators.ts`
- `server/src/validators/chat.validators.ts`
- `server/src/controller/auth.controller.ts`
- `server/src/controller/chat.controller.ts`
- `server/src/auth.test.ts`
- `server/src/chat.test.ts`

## Out of scope

- Rewriting controller/DAO architecture, changing authentication policy, or adding unrelated endpoints.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- Routes without request input (for example, list endpoints) do not need artificial validators; record that they accept no body, params, or query values.
- **Shared-file collision:** chat rename/delete/regenerate issues add routes and validators and change `chat.test.ts`; coordinate those additions so the audit covers them without overwriting their tests. Keep auth work separate from chat changes.
