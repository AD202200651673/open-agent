---
title: "Production Docker setup: prod stages, nginx and compose.prod.yaml"
labels:
  - "level: hard"
  - "area: devops"
  - "type: feature"
---

## Why

Development runs dev servers with bind mounts, which is not suitable for production. We need small, secure images and a single command to run the built app.

## What to build

- **Server Dockerfile:** add a `build` stage that compiles TypeScript, and a `prod` stage on `node:24-alpine` containing only compiled output and production dependencies. Run as the non-root `node` user, set `NODE_ENV=production`, and start the compiled server.
- **Client Dockerfile:** add a `build` stage that produces the static build, and a `prod` stage on an nginx Alpine image that serves it.
- **Nginx config** (`client/nginx.conf`):
  - Serve the single-page app and fall back to `index.html` for unknown paths so client-side routes work on refresh.
  - Proxy `/api` to `http://server:3000`, so production needs no CORS.
  - Disable response buffering for the SSE chat endpoint and use a sufficiently long read timeout.
  - Cache hashed static assets, but never cache `index.html`.
- **`compose.prod.yaml`:** build both app services with `target: prod`; publish only the client on port 80; do not bind-mount source or publish MongoDB; set `restart: unless-stopped` on every service; add a server healthcheck using `/api/health`.

## Acceptance criteria

- [ ] `docker compose -f compose.yaml -f compose.prod.yaml up -d --build` starts the production services.
- [ ] Opening `http://localhost` allows a user to register, chat, and see an assistant reply stream through nginx.
- [ ] Refreshing `/chats/<id>` still loads the client-side app.
- [ ] The server image has no dev dependencies or TypeScript source and runs as a non-root user.
- [ ] The PR description lists both final image sizes.
- [ ] Plain `docker compose up` still runs development as before.

## Files you'll probably touch

- `server/Dockerfile`
- `client/Dockerfile`
- `client/nginx.conf`
- `compose.prod.yaml`
- `README.md`

## Out of scope

- Cloud deployment, HTTPS/TLS certificates, or CI changes.

## Hints

- Compose lists such as `ports` and `volumes` merge, so production cannot remove entries added by the base. Keep environment-specific settings out of `compose.yaml`.
- Supplying `-f` disables automatic loading of `compose.override.yaml`.
- Inspect the final configuration with `docker compose -f compose.yaml -f compose.prod.yaml config`.
- Look up how nginx `proxy_buffering` affects Server-Sent Events.
