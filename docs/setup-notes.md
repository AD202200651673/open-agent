# Setup notes

## Phase 0: Preflight

- Built the root ignore, editor, Node-version, README, and setup-notes files.
- Check: Google Stitch MCP tools are available; `list_projects` returned accessible projects successfully.
- Skipped: none.
- Deviations: initialized local Git because this workspace did not contain Git metadata and the setup prompt requires a local commit after every phase.

## Phase 1: Server foundation

- Built the TypeScript/Express 5 server foundation, validated env config, common API/error handling, `/api/health`, unit tests, Dockerfile, and Compose MongoDB/server services.
- Checks: `npm run typecheck`, `npm run lint`, `npm test` (3 tests passed), and `npm run build` all pass in `server/`; Docker Compose built and started MongoDB/server, and `GET /api/health` returned the expected success envelope.
- Skipped: none. Docker smoke test used the non-secret placeholder Cohere key from a temporary ignored `server/.env`; no real key was used.
- Deviations: `jsonwebtoken` error constructors use its default ESM import because Node 24 does not expose them as named exports.

## Phase 2: Authentication

- Built the user model/DAO, registration and login validation, bcrypt password hashing, access JWT middleware, hashed rotating refresh tokens, refresh-cookie lifecycle, auth rate limit, and auth routes.
- Checks: `npm run typecheck`, `npm run lint`, `npm test` (8 tests passed, including MongoDB-memory-server auth flows), and `npm run build` all pass in `server/`.
- Skipped: none.
- Deviations: none.

## Phase 3: Agent, tools, chats, and streaming

- Built the Cohere provider, LangChain agent factory, explicitly registered calculator/current-time tools, validated registry, test model, async token/tool stream helper, chat/message models and DAOs, owner-scoped routes, and SSE helper/controller.
- Checks: `npm run typecheck`, `npm run lint`, `npm test` (21 tests passed), and `npm run build` all pass in `server/`.
- Skipped: live Cohere registration/streaming check because no real `COHERE_API_KEY` is configured; it remains on the final checklist.
- Deviations: none.

## What Ankur needs to do

- [ ] Complete the live Cohere API check if a real `COHERE_API_KEY` is configured.
- [ ] Open the app in a browser in both themes and compare it with the Stitch designs.
- [ ] Run `gh auth login`, review and run `scripts/setup-repo.sh`.
- [ ] Run the claim-bot test plan with a second GitHub account.
- [ ] Review and create the drafted issues.
- [ ] Push the repository when ready.
