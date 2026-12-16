---
title: "Serve the production client with nginx in Compose"
labels:
  - "area: devops"
  - "level: hard"
  - "type: feature"
---

## Why

The Compose client currently runs the Vite development server; deployments need the compiled client served by a production web server.

## What to build

Build the client assets in a Docker build stage, serve them with nginx, and update Compose to run that production image with SPA routing and API proxying.

## Acceptance criteria

- [ ] The client Dockerfile builds the Vite app and copies only static output and nginx configuration into the runtime image.
- [ ] Nginx serves the client on port 80, falls back to `index.html` for client routes, and proxies `/api` to the Compose server service.
- [ ] Compose exposes the production client and retains healthy MongoDB/server startup ordering.
- [ ] A clean Compose build starts the app; the root client route and an `/api` request reach the expected services.
- [ ] Do not commit `client/dist/`, build output, or secrets.

## Files you'll probably touch

- `client/Dockerfile`
- `client/nginx.conf`
- `client/.dockerignore`
- `docker-compose.yml`

## Out of scope

- TLS termination, a public-domain deployment, or changing the server API.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- The existing client container runs Vite on port 5173. Replace that production command with nginx, but keep the Vite development workflow available through npm.
- **Shared-file collision:** the Redis rate-limiter issue also adds a service and environment wiring to `docker-compose.yml`. Coordinate that file carefully and preserve both the Redis and production-client services.
