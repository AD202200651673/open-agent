---
title: "Make the health endpoint check MongoDB"
labels:
  - "area: backend"
  - "level: hard"
  - "type: feature"
---

## Why

The current `/api/health` response is always successful, even when MongoDB is disconnected and the service cannot handle chat requests.

## What to build

Make the health response report whether MongoDB is connected, using a clear success response when ready and a safe 503 error envelope when it is not.

## Acceptance criteria

- [ ] `/api/health` returns the existing success envelope only when Mongoose reports a ready connection.
- [ ] A disconnected database returns HTTP 503 with the shared error envelope and no connection string or internal details.
- [ ] The health check can be tested without connecting to a real MongoDB server.
- [ ] Add tests for connected and disconnected states while preserving the not-found and malformed-JSON behavior.
- [ ] Run typecheck, lint, tests, and build in `server/`.

## Files you'll probably touch

- `server/src/app.ts`
- `server/src/app.test.ts`
- `server/src/utils/apiResponse.ts`
- `server/src/utils/AppError.ts`

## Out of scope

- A new monitoring vendor, database write checks, or a full readiness/liveness dashboard.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- `createApp` currently returns a static success response. Inject a small health-check dependency or otherwise make connection state deterministic in tests; do not start a database in unit tests.
- **Shared-file collision:** structured logging and Redis rate limiting also edit `server/src/app.ts` and may add app tests. Preserve their middleware and health-check behavior when resolving changes.
