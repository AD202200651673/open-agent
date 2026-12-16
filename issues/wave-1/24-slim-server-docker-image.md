---
title: "Build a slim multi-stage server image"
labels:
  - "area: devops"
  - "level: hard"
  - "type: feature"
---

## Why

The server image currently installs development dependencies and keeps build tooling in the final runtime image, making deployments larger than needed.

## What to build

Convert `server/Dockerfile` to a multi-stage build that compiles the TypeScript app and copies only production runtime files into a small, non-root final image.

## Acceptance criteria

- [ ] The builder stage installs the lockfile dependencies and compiles the server.
- [ ] The runtime stage contains production dependencies and compiled output, not TypeScript or build-only dependencies.
- [ ] The server runs as a non-root user and retains the current start command and port.
- [ ] A clean Docker build succeeds, and the final image starts with the documented runtime configuration.
- [ ] Do not commit generated output, credentials, or `.env` files.

## Files you'll probably touch

- `server/Dockerfile`
- `server/.dockerignore`

## Out of scope

- Changing server application behavior, Compose services, or publishing an image.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- Use the existing `node:24-alpine` baseline and lockfile-based `npm ci`; copy only `dist/`, production `node_modules`, and required package metadata to the final stage.
- Check file ownership and run the container as an unprivileged user.
- No other wave issue should need to edit `server/Dockerfile`; keep this change isolated to the server image.
