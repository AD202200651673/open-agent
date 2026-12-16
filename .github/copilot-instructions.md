# Copilot instructions

## Project

QuietChat is a TypeScript/Express 5 and MongoDB chat app. React 19/Vite is the client. A LangChain agent streams replies and tool events over SSE. Students contribute through claimed issues and reviewed PRs. Keep examples small, readable, and beginner-friendly.

## Engineering rules

- Use strict TypeScript, ESM, and `.js` suffixes on relative server imports. Do not use `any`.
- Preserve the server flow: routes → validators → controller → DAO → model. Controllers and DAOs are classes; controllers use arrow-function handlers and inject dependencies. Only DAOs query Mongoose models.
- Validate body, params, and query input with express-validator. Read sanitized values with `matchedData(req)`.
- Keep API JSON responses in the shared success/error envelope and write responses through the shared helpers. Return 404 for another user's resources.
- Read required environment variables only in `server/src/config/env.ts`; never add real secrets. Optional tool keys are read inside their tool and must not prevent startup.
- Tests must not call a real LLM, external API, or database. Mock `fetch`; use the fake chat model and mongodb-memory-server helpers.
- Do not add dependencies unless the issue allows them. Do not commit `.env`, keys, `dist/`, `build/`, or `node_modules/`.
- Keep tools to one file plus one alphabetized registry line and follow `tools.instructions.md`.
- Follow UI tokens in `client/src/styles/theme.css`: solid colors, generous spacing, accessible controls, and light/dark themes. Do not add raw palette classes or hex values to components.
- Run typecheck, lint, tests, and build for every changed package.

## Docker

- `compose.yaml` is shared; `compose.override.yaml` is development-only and auto-loaded by plain `docker compose up`; `compose.prod.yaml` is production-only and is selected explicitly with `-f`.
- Keep ports, bind mounts, commands, build targets, and restart policies out of `compose.yaml`; Compose merges lists across files.
- Every bind-mounted Node service must also mount an anonymous `/app/node_modules` volume.
- Dockerfiles use a `deps` stage and copy package manifests and lockfiles before application source.

## Reviewing pull requests

Check these items in order:

1. Scope: the diff contains only what the linked issue asks for.
2. The PR contains `Closes #N`, and the issue is assigned to the PR author.
3. No secrets, `.env`, build output, or dependencies are committed.
4. Tool PRs follow all tool rules.
5. Backend PRs follow the route → validator → controller → DAO → model flow, use classes for DAOs/controllers, and follow validation, response, and security rules.
6. UI PRs follow the B12 theme-token and accessibility rules above.
7. Tests cover the change and make no real network or LLM calls.

Write short, specific, kind comments that explain why a change is needed. Contributors are learning; ask questions when a concern is uncertain.
