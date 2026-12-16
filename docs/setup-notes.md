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

## Phase 4: Stitch design and client

- Stitch project: `open-agent UI` (`4784004970210217059`); design system: Quietude (`assets/16e70d377b3d44d6a9b50e874c689886`).
- Screens generated and reviewed:

| Screen | Stitch screen ID | HTML resource ID | Local screenshot |
| --- | --- | --- | --- |
| Login light | `511b693b015a4af19f7d2b46edd3a388` | `955b3a58457c4cd39054c6f4052809fc` | `docs/design/login-light.png` |
| Login dark | `ddbaf2e081764741a87a2162bdbf15b0` | `432375eeec454d8f8db026cd1a51d398` | `docs/design/login-dark.png` |
| Register light | `e6d07eb6e852483bbf2e88cc7b4daaeb` | `58474c5b6da840ca8f8a933e33f800ed` | `docs/design/register-light.png` |
| Register dark | `6c8e9fcacf4244b694c4802ce90502c9` | `02c4479c402c4821b8e516ee6073f53b` | `docs/design/register-dark.png` |
| Chat empty light | `910e331860fb4094b62b646f69998b7e` | `f5a75781b218437c80dfa8afe4a6aeae` | `docs/design/chat-empty-light.png` |
| Chat empty dark | `0e99f678d5a94b81a75976ec9ce56b23` | `8adc85e3097e4116bff07015fefc839d` | `docs/design/chat-empty-dark.png` |
| Chat active light | `e5c01a9fc54b45aa8b65968911b8649a` | `41120a5946064ff3982f0d4a806df8de` | `docs/design/chat-active-light.png` |
| Chat active dark | `ef715b74781742779c1ab9bc0b10a263` | `0a0f5fecf274493e8e841e75c9c57e25` | `docs/design/chat-active-dark.png` |
| Chat mobile light | `095a38f673244097990bbf306d5f3cab` | `ca314b0c74564653b43cc417f7b6cef4` | `docs/design/chat-mobile-light.png` |
| Chat mobile dark | `e08b7b49e4a2474b9d1d7068116270db` | `e250d26a0b0246fea275fcf6a3b19116` | `docs/design/chat-mobile-dark.png` |

- Theme tokens recorded in `client/src/styles/theme.css`: light `#f9f9ff` background, `#ffffff` surface, `#c3c6d7` border, `#141b2b` text, `#434655` muted text, `#2563eb` accent, `#ffffff` accent text, `#ba1a1a` danger, `#0e8a16` success; dark `#0b0f19` background, `#111827` surface, `#334155` border, `#f8fafc` text, `#94a3b8` muted text, `#2563eb` accent, `#ffffff` accent text, `#f87171` danger, `#4ade80` success. Radius 8px; Inter.
- Implemented the React 19/Vite client, Tailwind v4 tokens, in-memory access token, shared refresh handling, SSE parsing, auth/chat routes, theme toggle, focused tests, development Docker service, and README run instructions.
- Checks: `npm run typecheck`, `npm run lint`, `npm test` (7 tests), and `npm run build` all pass in `client/`; the theme/palette scan found no hex values or raw palette classes outside `theme.css`. The Vite page loaded in the integrated browser, including the sign-in form and theme toggle.
- Skipped: end-to-end account/chat flow because the API and database were not running for the browser smoke check; no real Cohere key is configured.
- Deviation: Stitch screenshots and screen metadata are saved. The Stitch HTML exports were returned inline by the integration but are not yet saved as local files; their resource IDs are recorded above for follow-up download.

## Phase 5: CI

- Added `.github/workflows/ci.yml` for pull requests and pushes to `main`, with read-only permissions, per-PR concurrency, a forbidden-file check, and named server/client install, typecheck, lint, test, and build steps.
- Checks: both server and client `npm ci`, typecheck, lint, tests, and builds pass locally. Ruby's YAML parser accepted the workflow.
- Skipped: `actionlint` validation because `actionlint` is not installed.
- Deviations: none.

## What Ankur needs to do

- [ ] Complete the live Cohere API check if a real `COHERE_API_KEY` is configured.
- [ ] Open the app in a browser in both themes and compare it with the Stitch designs.
- [ ] Run `gh auth login`, review and run `scripts/setup-repo.sh`.
- [ ] Run the claim-bot test plan with a second GitHub account.
- [ ] Review and create the drafted issues.
- [ ] Push the repository when ready.
