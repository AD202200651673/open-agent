---
title: "Build both Docker images in CI"
labels:
  - "area: devops"
  - "level: hard"
  - "type: feature"
---

## Why

The existing CI checks TypeScript packages but can still pass when either Dockerfile is broken.

## What to build

Add a CI step that builds the server and client Docker images for pull requests and pushes to `main`, without publishing them.

## Acceptance criteria

- [ ] CI builds the server and client images using their checked-in Dockerfiles.
- [ ] Builds use the repository's existing Node/container setup and do not require secrets or registry login.
- [ ] A failure in either image build fails the `ci` job; successful builds do not push images.
- [ ] Keep existing permissions and typecheck/lint/test/build steps unchanged.
- [ ] Validate the workflow syntax and run both Docker builds locally if Docker is available.

## Files you'll probably touch

- `.github/workflows/ci.yml`

## Out of scope

- Publishing images, tagging releases, deployment, or changing application code.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- The workflow already has read-only `contents` permissions and runs on pull requests and `main`. Plain `docker build` commands are sufficient; no registry credentials are needed.
- The [Production Docker setup issue](31-production-docker-setup.md) updates the Dockerfiles; this issue does not need to edit them. Build whatever Dockerfile is present at the checked-out commit.
