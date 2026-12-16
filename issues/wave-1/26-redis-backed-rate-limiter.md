---
title: "Add a Redis-backed API rate limiter"
labels:
  - "area: backend"
  - "level: hard"
  - "type: feature"
---

## Why

The existing in-memory limiter protects only authentication routes and does not share state across server processes.

## What to build

Add a Redis-backed rate limiter for API requests with a clear 429 error envelope and an injectable store for isolated tests.

## Acceptance criteria

- [ ] Requests are limited by client IP using a documented window and return the shared 429 error envelope with a retry hint.
- [ ] The production limiter uses Redis with atomic, expiring counters and handles Redis connection errors deliberately.
- [ ] Add Redis URL configuration and a Redis Compose service; no real Redis/database is used in unit tests.
- [ ] Add tests for allowed requests, limit exceeded, expiry, and store failure using a fake store.
- [ ] The issue explicitly allows adding the `redis` npm client dependency; update both package manifests/lockfile and run server checks.

## Files you'll probably touch

- `server/src/middleware/apiRateLimit.middleware.ts`
- `server/src/app.ts`
- `server/src/config/env.ts`
- `server/src/app.test.ts`
- `server/.env.example`
- `server/package.json`
- `server/package-lock.json`
- `compose.yaml`
- `compose.override.yaml`

## Out of scope

- Replacing the focused auth limiter, distributed quotas by account, or an admin dashboard.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- Prefer a small store interface so tests can inject a deterministic fake and never connect to Redis.
- Add `REDIS_URL` to validated configuration and `.env.example`; do not commit real credentials. Make Compose provide the service URL to the server.
- **Shared-file collision:** the Production Docker setup issue edits `compose.yaml` and `compose.prod.yaml`; preserve the shared MongoDB, server, and client configuration and put Redis-specific settings in the appropriate Compose files.
- **Shared-file collision:** the holiday and YouTube tool issues also add optional-key placeholders to `server/.env.example`; preserve those lines when adding `REDIS_URL`.
