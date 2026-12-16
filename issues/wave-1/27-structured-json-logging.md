---
title: "Add structured JSON logs with request IDs"
labels:
  - "area: backend"
  - "level: hard"
  - "type: feature"
---

## Why

Plain request logs are difficult to search and correlate, especially when an error occurs during an API request.

## What to build

Add structured JSON request/error logs that include a request ID, method, path, status, and elapsed time, and return the ID in a response header.

## Acceptance criteria

- [ ] Each request gets a bounded, safe request ID (or a validated incoming ID) that is returned in `X-Request-ID`.
- [ ] Request completion and error logs are valid one-line JSON with request ID, method, path, status, and duration.
- [ ] Logs do not include passwords, cookies, authorization headers, message bodies, or API keys.
- [ ] Add tests for response headers, log structure, and errors without leaking test secrets.
- [ ] Run typecheck, lint, tests, and build in `server/`; no new logging dependency is required.

## Files you'll probably touch

- `server/src/middleware/requestId.middleware.ts`
- `server/src/app.ts`
- `server/src/middleware/error.middleware.ts`
- `server/src/app.test.ts`

## Out of scope

- External log shipping, dashboards, traces, or changing API response envelopes.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- The app currently conditionally uses Morgan. Replace or adapt request logging without logging secrets; use JSON serialization rather than hand-built JSON strings.
- **Shared-file collision:** Mongo health and Redis limiter work also touch `server/src/app.ts` and HTTP tests. Keep middleware order and existing error-envelope tests intact.
