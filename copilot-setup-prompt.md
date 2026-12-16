# Build the whole project: open-source AI chat assistant + student PR system

You are building a complete repository from an empty folder: a TypeScript backend, a React client designed in Google Stitch, CI, and a GitHub-issues "claim" system that lets a cohort of students contribute through pull requests. You write all the code. Follow this document exactly.

---

## How to work

1. **Work through the phases in Part C in order.** Each phase ends with checks. Run them, fix every failure, and only then move on.
2. **Commit after each phase** (local commits only) with the message `phase N: <phase title>`.
3. **Part B applies to every phase.** Re-read it whenever you start a new area of the code.
4. **Don't stop to ask me questions**, with two exceptions:
   - If the Google Stitch MCP tools aren't available, follow Phase 0 and stop.
   - If something truly blocks you, stop and say exactly what you need.
   For anything else only I can provide (a real `COHERE_API_KEY`, `gh` login, a Discord URL) or any check you can't run here (Docker not running, a check that needs a browser), skip that one step, note it, and continue.
5. **Never** push, never run `scripts/setup-repo.sh` or `scripts/create-issues.sh`, never create issues, labels or settings on GitHub, and never write a real secret into any file.
6. **Keep a log** in `docs/setup-notes.md`: for each phase, what you built, the output of its checks, what you skipped and why, and anything you did differently from this document and why. End it with a **"What Ankur needs to do"** checklist.
7. **Verify library APIs before using them.** The versions below are newer than much of your training data. When unsure about an API, read the installed package's type definitions in `node_modules` or the official docs instead of guessing. The "Known pitfalls" notes in this document come from testing these exact versions; trust them.
8. My **backend boilerplate setup skill** follows the same conventions as Part B. If it's available in this session, you may use it for the initial server scaffold, then make everything match Part B. Where they differ, **Part B wins**, including the Classes rule.

---

## Part A: What we're building

An open-source AI chat assistant, like a small ChatGPT, whose abilities come from **tools** (plugins). It starts with two tools (a calculator and current time). Students then add tools and features through GitHub issues: each student claims one issue, builds it, and opens a pull request. The maintainer is `ankurdotio`; the repo is public on that personal account.

- Users sign up, log in, create chats, and send messages.
- A LangChain agent answers. It decides by itself when to call a tool, and the reply **streams** to the browser over Server-Sent Events, including which tools were used.
- Most student contributions are new tools: **one file** in `server/src/tools/` plus **one line** in `server/src/tools/index.tools.ts`.
- Many contributors are beginners. Write simple, readable code. Every pattern should have exactly one clean example that students can copy.

**Stack**
- Node.js 24, TypeScript, ESM. Pin `typescript@~6.0`: `typescript-eslint` doesn't support TypeScript 7 yet.
- Server: Express 5, Mongoose (MongoDB), express-validator v7, bcryptjs, jsonwebtoken, cookie-parser, morgan, helmet.
- AI: LangChain JS v1 (`langchain`, `@langchain/core`, `@langchain/openai`), `zod` v4 (only for tool schemas), `mathjs`.
- LLM: Cohere `command-a-plus-05-2026` through Cohere's OpenAI-compatible API, using `ChatOpenAI` from `@langchain/openai`. DeepSeek will be added later as a second provider, so keep the provider in one place.
- Client: React 19, Vite, TypeScript, Tailwind CSS v4, react-router.
- Tests: Vitest, Supertest, mongodb-memory-server. Lint/format: ESLint flat config + typescript-eslint + Prettier.
- Local dev: Docker Compose (MongoDB + server + client).

---

## Part B: Engineering rules (apply everywhere)

### B1. TypeScript

- `strict: true`, `"module": "NodeNext"`, `"moduleResolution": "NodeNext"`, `"type": "module"` in package.json.
- Relative imports end in `.js` even though the source file is `.ts`. This is required by NodeNext ESM.
- No `any`. Use `unknown` and narrow it. ESLint rule `@typescript-eslint/no-explicit-any` set to `error`.
- Derive document types from schemas: `InferSchemaType<typeof schema> & { _id: Types.ObjectId }`. Put shared types in `src/types/` (e.g. `types/user.ts` is the single source of user types; `types/api.ts` holds the response envelope types).
- Dev runs with `tsx watch`; production builds with `tsc` using a `tsconfig.build.json` that excludes `**/*.test.ts`, so `dist/` contains only the app.
- Never use `ts-node`.

### B2. Backend architecture

Folders in `server/src/`:

```
app.ts          createApp(deps): builds the Express app (no DB connection, no listen) so tests can import it
index.ts        connects to MongoDB, calls createApp(), listens, shuts down cleanly
config/         env.ts: the only file that reads process.env
routes/         <feature>.routes.ts: URL → validators → controller method
validators/     <feature>.validators.ts: express-validator chains
controller/     <feature>.controller.ts: business logic lives here
DAO/            <model>.dao.ts: all database queries
models/         <model>.model.ts: Mongoose schemas
middleware/     auth, validate, error handler, not-found, rate limit
services/       third-party integrations only (e.g. the LLM provider), never business logic
agent/          the LangChain agent, tool registry, stream helper
tools/          one LangChain tool per file + index.tools.ts
types/          shared TypeScript types
utils/          small helpers: AppError, apiResponse, sse
test/           test helpers (e.g. the fake chat model)
```

- **Layer flow:** routes → validators → controller → DAO → model. Controllers never call Mongoose models directly; only DAOs do.
- **File names:** `user.model.ts`, `user.dao.ts`, `auth.controller.ts`, `auth.routes.ts`, `auth.validators.ts`, `llm.service.ts`.
- **No CORS on the server.** The client reaches the API through the Vite dev proxy.

### B3. Classes

Use classes where classes are the normal choice:

| Kind of file | Shape |
|---|---|
| DAO | One class per model (`UserDAO`, `ChatDAO`, `MessageDAO`) with focused methods (`findByEmail`, `create`, `findByIdForUser`…). Export one shared instance. |
| Controller | A class (`AuthController`, `ChatController`). Handlers are **arrow-function properties**, so they keep `this` when passed to a router. Dependencies (DAOs, services) come in through the constructor. Export one instance, except when tests must inject a dependency (like the agent): then construct it inside `createApp` and pass it to a router factory. |
| Service (third-party) | A class wrapping the external client (`LlmService`). |
| Errors | `AppError extends Error`. |
| Test fakes | A class where natural (the fake chat model extends `BaseChatModel`). |

**Not** classes: routes, validators, middleware, config, utility helpers, Mongoose models, LangChain tools, React components and hooks.

### B4. One response envelope for everything

Every JSON response, success or error, has the same shape. The client parses one format.

Success:
```json
{ "success": true, "message": "Chat created", "data": { "chat": { } } }
```

Error (including validation errors):
```json
{ "success": false, "message": "Email is already registered", "error": { "code": "EMAIL_TAKEN", "details": [] } }
```

- `error.details` is an array; for validation errors each item is `{ "field": "email", "message": "Enter a valid email" }`.
- Build responses only through helpers in `utils/apiResponse.ts` (one for success, one for errors). Controllers never hand-write `res.json({...})`.
- Error codes are `UPPER_SNAKE_CASE` and stable, so the client and tests can rely on them: `VALIDATION_ERROR`, `UNAUTHORIZED`, `INVALID_CREDENTIALS`, `INVALID_TOKEN`, `EMAIL_TAKEN`, `CHAT_NOT_FOUND`, `NOT_FOUND`, `TOO_MANY_REQUESTS`, `INTERNAL_ERROR`.
- The one exception is the SSE streaming endpoint in Phase 3, which streams events instead of returning JSON (but its errors *before* the stream starts use the envelope).

### B5. Error handling

- Throw `AppError(statusCode, code, message, details?)` for every expected failure. Don't send error responses from controllers directly.
- Express 5 forwards rejected promises from async handlers to the error middleware, so don't wrap handlers in try/catch just to call `next(err)`, and don't add an async-handler package.
- One error middleware, registered last, converts everything to the envelope:
  - `AppError` → its status, code, message and details
  - Mongoose `CastError` → 400 `VALIDATION_ERROR`
  - Mongo duplicate key (code `11000`) → 409 with a readable message
  - `jsonwebtoken` errors (expired / invalid) → 401 `INVALID_TOKEN`
  - malformed JSON body → 400 `VALIDATION_ERROR`
  - anything else → 500 `INTERNAL_ERROR` with the message "Something went wrong"
- Log unexpected errors with their stack on the server. Never send stack traces or internal messages to the client.
- A not-found middleware before the error handler returns 404 `NOT_FOUND`.
- `index.ts` logs and exits on `unhandledRejection` / `uncaughtException`, and closes the HTTP server and MongoDB connection on `SIGINT` / `SIGTERM`.

### B6. Validation

- Validate **every** request input (body, params, query) with express-validator chains in `validators/`. Trim and normalize (e.g. `normalizeEmail`, `trim`, `escape` is not needed for JSON APIs).
- One `validate` middleware runs the chains' result: if there are errors, it throws `AppError(400, "VALIDATION_ERROR", "Please fix the highlighted fields", details)` with one detail per field.
- **Known pitfall (express-validator v7):** the field name on an error object is `err.path`, not `err.param`.
- **Known pitfall (Express 5):** `req.query` is a getter and can't be reassigned, so sanitizers can't write back to it. Read validated and sanitized input with `matchedData(req)` in controllers.
- Route params that are MongoDB ids are validated with `isMongoId()`.

### B7. Config and secrets

- `config/env.ts` reads `process.env` once at startup, checks every required variable, and exits with a clear list of anything missing or invalid. It exports a typed, frozen config object. No other file reads `process.env` (the only exception: a tool's own optional API key, see the tool rules).
- Variables: `NODE_ENV`, `PORT` (default 3000), `MONGO_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (each at least 32 characters, different from each other), `COHERE_API_KEY` (required except when `NODE_ENV=test`).
- Load `.env` with Node's built-in env-file support (`tsx --env-file=.env` / `node --env-file=.env`) or `dotenv`; pick one.
- `server/.env.example` lists every variable with a placeholder and a one-line comment. `.env` is gitignored.

### B8. Security basics

- `helmet()`, `express.json({ limit: "100kb" })`, cookie-parser.
- Passwords: bcryptjs, cost 12. Never return password hashes or token hashes in any response (`select: false` on those fields, plus a `toJSON` transform that also maps `_id` → `id` and removes `__v`).
- Refresh tokens are stored **hashed with SHA-256** (Node's `crypto`), never with bcrypt. **Known pitfall:** bcrypt only uses the first 72 bytes, and JWTs that share a header and payload prefix would collide.
- Rate-limit `register` and `login`: 10 requests per minute per IP, 429 `TOO_MANY_REQUESTS`. Write a small in-memory middleware; no new dependency (a Redis-backed limiter will be a student issue).
- A user can only read or change their own chats and messages. Return 404 (not 403) for another user's resources, so their existence isn't revealed.

### B9. Logging

`morgan("dev")` in development, `morgan("combined")` in production, off in tests. No stray `console.log` in committed code, except startup and error logs.

### B10. Documentation in code

JSDoc on every exported function, class, public method, route and middleware: one line on what it does, plus `@param` / `@returns` / `@throws` where useful. Explain *why* in comments where the code isn't obvious, because students learn from this codebase.

### B11. Tests

- Vitest + Supertest against `createApp()`, with mongodb-memory-server (start in `beforeAll`, clear collections in `afterEach`, stop in `afterAll`). Set `testTimeout: 30000`: the first run downloads a MongoDB binary.
- Test env values (dummy secrets, `NODE_ENV=test`) are set in `vitest.config.ts`. No real keys anywhere.
- **Never** call a real LLM, a real external API, or a real database in tests. Use the fake chat model (Phase 3) for the agent, and `vi.spyOn(globalThis, "fetch")` for external APIs.
- `vitest.config.ts` excludes `dist/**`.

### B12. UI rules

The client is deliberately plain: **solid colors, lots of space, light and dark themes.**

- **Solid colors only.** No gradients, glassmorphism, blur or glow. Separate areas with 1px borders; at most a very subtle shadow on menus and popovers.
- **Plenty of space.** Generous padding and gaps. Messages sit in a centered column about 720px wide. Nothing cramped on a phone either.
- **Theme tokens only.** All colors are CSS variables in `client/src/styles/theme.css` (background, surface, border, text, muted text, accent, accent text, danger, success), defined once for light and once for dark and exposed to Tailwind v4 with `@theme`. No hex values or raw Tailwind palette classes (like `bg-blue-500`) in components.
- **One accent color**, used only for primary buttons, links and focus rings.
- **Light and dark:** follow the system setting by default; a toggle in the header overrides it; the choice is saved in `localStorage` under `theme` (a UI preference, not a secret). Apply it as `data-theme` on `<html>`, set by a tiny inline script in `index.html` **before** React loads, so there's no flash of the wrong theme.
- **Accessible:** WCAG AA contrast in both themes, visible focus rings on every control, `aria-label` on icon-only buttons.
- React components and hooks are functions, not classes.

---

## Part C: Phases

### Phase 0: Preflight

1. Check that the **Google Stitch MCP tools** (server name `stitch`) are available in this session.
2. If they aren't: create `.vscode/mcp.json` with an HTTP MCP server named `stitch` at `https://stitch.googleapis.com/mcp`, sending the header `X-Goog-Api-Key` with its value taken from a VS Code `promptString` input marked as a password (never write a key into the file). Then **stop** and tell me: "Start the `stitch` server from `.vscode/mcp.json`, enter your Stitch API key (Stitch → Settings → API keys), and run this prompt again."
3. If they are available: create the repo root files: `.gitignore` (`node_modules/`, `dist/`, `build/`, `.env`, `*.log`, `coverage/`, `.DS_Store`), `.editorconfig` (2 spaces, LF, final newline), `.nvmrc` (`24`), `README.md` (name "TBD (students will vote)", a one-paragraph description from Part A, and a "Run locally" section you complete as you go), and `docs/setup-notes.md`.

**Checks:** the Stitch tools respond (e.g. list projects). Commit.

---

### Phase 1: Server foundation

Create `server/` following Part B:

- `package.json` with scripts named exactly: `dev`, `build`, `start`, `typecheck` (`tsc --noEmit`), `lint`, `format`, `test` (`vitest run`). CI calls these names.
- `tsconfig.json`, `tsconfig.build.json`, ESLint flat config, Prettier config (`printWidth` 110), `vitest.config.ts`.
- `config/env.ts`, `utils/AppError.ts`, `utils/apiResponse.ts`, `types/api.ts`, the error, not-found and validate middleware, `app.ts` (`createApp(deps = {})`: helmet, JSON limit, cookie-parser, morgan, routes, not-found, error handler), `index.ts`.
- `GET /api/health` → success envelope with `{ status: "ok" }`.
- Install now everything later phases need: `langchain@1`, `@langchain/core@1`, `@langchain/openai@1`, `zod@4`, `mathjs`.
- **Docker:** `server/Dockerfile` (`node:24-alpine`, `npm ci`, build, `npm prune --omit=dev`, expose 3000, run the built server; single-stage on purpose, since a slim multi-stage image will be a student issue), `server/.dockerignore`, and `docker-compose.yml` at the root with `mongo` (`mongo:8`, named volume, healthcheck using `mongosh` to ping), `server` (build `./server`, `env_file: ./server/.env`, `MONGO_URI` pointing at the `mongo` service, port 3000, depends on healthy `mongo`), and a commented-out `client` service for Phase 4.
- `server/.env.example`.
- Tests: health returns 200 with the envelope; an unknown route returns 404 `NOT_FOUND` in the envelope; malformed JSON returns 400 `VALIDATION_ERROR`.

**Checks:** `npm run typecheck && npm run lint && npm test && npm run build` pass in `server/`; `docker compose up --build mongo server` starts and `/api/health` answers. Commit.

---

### Phase 2: Authentication

`models/user.model.ts`, `DAO/user.dao.ts` (`UserDAO` class), `validators/auth.validators.ts`, `controller/auth.controller.ts` (`AuthController` class), `routes/auth.routes.ts`, `middleware/auth.middleware.ts`, token helpers in `utils/`.

**User model:** `name` (1–60 chars), `email` (unique, lowercase), `passwordHash` (`select: false`), `refreshTokenHash` (`select: false`, nullable), timestamps.

**Tokens:**
- Access token: JWT `{ sub: userId }`, signed with `JWT_ACCESS_SECRET`, expires in 15 minutes, returned in the response `data` and sent by the client as `Authorization: Bearer <token>`.
- Refresh token: JWT `{ sub: userId, jti: <random id> }`, signed with `JWT_REFRESH_SECRET`, expires in 7 days, set as cookie `refresh_token`: `httpOnly`, `sameSite: "lax"`, `secure` in production, `path: "/api/auth"`. Its SHA-256 hash is stored on the user.

**Routes** (`/api/auth`):

| Route | Behavior |
|---|---|
| `POST /register` | `name`, `email`, `password` (8–72 chars). Duplicate email → 409 `EMAIL_TAKEN`. Returns 201 with `user` and `accessToken`; sets the refresh cookie. |
| `POST /login` | Wrong email **or** wrong password → the same 401 `INVALID_CREDENTIALS`. Returns `user` and `accessToken`; sets the refresh cookie. |
| `POST /refresh` | Verifies the cookie's token **and** that its hash matches the stored hash. Issues a new access token **and** a new refresh token (rotation), replacing the stored hash. Any mismatch → 401 `INVALID_TOKEN` and the stored hash is cleared (a reused old token means it may have been stolen). |
| `POST /logout` | Clears the stored hash and the cookie. Always succeeds. |
| `GET /me` | Requires the access token. Returns `user`. |

`auth.middleware.ts` verifies the Bearer token, sets `req.userId` (declared on Express's `Request` type in `types/`), and doesn't touch the database. Rate-limit `register` and `login` (B8).

**Tests:** register (201, no hash in the response, httpOnly cookie set), duplicate email 409, short password 400 with a `password` detail, login success, wrong password and unknown email both 401 `INVALID_CREDENTIALS`, `/me` with and without a token, refresh returns a new access token and a different cookie, reusing an old refresh token after rotation → 401, logout then refresh → 401, the 11th login in a minute → 429.

**Checks:** typecheck, lint and tests pass. Commit.

---

### Phase 3: Agent, tools, chats and streaming

#### 3.1 The LLM provider

`services/llm.service.ts`: an `LlmService` class with one method that returns a configured `ChatOpenAI` for Cohere:
- model `command-a-plus-05-2026`, API key from config, `configuration.baseURL` = `https://api.cohere.ai/compatibility/v1`, `temperature: 0`
- `useResponsesApi: false`, because Cohere's compatibility API only offers chat completions
- **Known pitfall:** Cohere's compatibility API doesn't support the `parallel_tool_calls` parameter. Don't set it.
- A clear error if the key is missing. Keeping the provider here means DeepSeek can be added later without touching the agent.

#### 3.2 The agent

`agent/agent.ts` exports `buildAgent(model?)`, a **factory** (importing the file must not need an API key):
- Uses `createAgent` from `langchain`. **Known pitfall:** `createReactAgent` from `@langchain/langgraph/prebuilt` is deprecated in LangChain v1; don't use it.
- `model` defaults to the one from `LlmService`; tests pass a fake.
- `tools` from the tool registry; a short `systemPrompt` telling the assistant to use a tool whenever it gives a more accurate answer than guessing.
- An empty `middleware: []` array with a comment: tool selection / tool search goes here later. Keep it.
- **Known behavior:** when a tool throws, LangChain v1's agent catches it and sends the error message back to the model, which then explains it to the user. Tools should just throw clear errors; don't wrap tools in try/catch.

#### 3.3 Tools and the registry

- Each tool is a file in `tools/` that **default-exports** `tool(fn, { name, description, schema })` from `langchain`, with a `zod` object schema where every field has `.describe("... e.g. ...")`. The function returns a **string** (`JSON.stringify` for objects).
- Two example tools:
  - `calculator.ts`, name `calculator`: evaluates a math expression with `mathjs` and returns the expression and result.
  - `currentTime.ts`, name `current_time`: takes an IANA time zone and returns the current date and time there.
  - Each description says what the tool does **and when to use it**.
- `tools/index.tools.ts` registers tools with **one line per tool**, in alphabetical order, re-exporting each file's default export under a name equal to the file name (e.g. `currentTime`). Put a comment at the top explaining the rule.
- `agent/toolRegistry.ts` imports everything from `index.tools.ts` as a namespace and collects the values into an array **typed as `StructuredToolInterface[]`** (from `@langchain/core/tools`), so exporting anything that isn't a tool fails the type check. A `validateTools` function runs once at startup and throws a clear error if a name isn't `snake_case` (max 64 chars), a description is shorter than 20 characters, or two tools share a name. Export the validated list.
- **No folder scanning, no generated files, no `import.meta.glob`.** Registration is the hand-written `index.tools.ts` only.
- Tests (no LLM): each example tool via `.invoke(...)`; the validation rules (bad name, short description, duplicate name); and a test that reads the `tools/` folder (test-only) and fails with a clear message if any tool file (other than `index.tools.ts` and `*.test.ts`) isn't exported from `index.tools.ts` under its file name.

#### 3.4 The stream helper

`agent/streamAgentReply.ts`: an async generator that takes the agent, the chat history (`{ role, content }[]`) and an optional `AbortSignal`, and yields simple events:

- `{ type: "token", text }` as answer text is generated
- `{ type: "tool", name, status: "started" | "finished" }`
- `{ type: "done", text, toolsUsed }` at the end, where `text` is the final answer only

Implementation notes (tested behavior of these versions):
- Call `agent.stream({ messages: history }, { streamMode: "messages", signal })`. Each item is a `[message, metadata]` tuple.
- A `ToolMessage` means a tool **finished**; its `name` is the tool's name.
- An `AIMessageChunk` (streaming models) or `AIMessage` (non-streaming) with tool-call entries means a tool **started**. With streaming, the tool name only appears on the **first** chunk of each tool call, so emit "started" only when a name is present.
- Text that arrives before a tool call ("Let me check…") isn't part of the final answer: reset the collected final text whenever a tool starts.
- Message content can be a string or an array of content blocks; take the text parts.
- When the signal is aborted, the stream throws an abort error; let it propagate.

#### 3.5 The fake model for tests

`test/scriptedModel.ts`: a `ScriptedModel` class extending `BaseChatModel` that returns a fixed list of `AIMessage`s in order (one per call), returns itself from `bindTools`, and needs no key or network. **Known pitfall:** `FakeStreamingChatModel` from `@langchain/core/utils/testing` always returns its first response, so it can't script a tool call followed by an answer. Don't use it.

Tests for the stream helper: a plain answer yields `token` then `done`; a scripted `calculator` tool call followed by an answer yields `tool` started → `tool` finished → `token` → `done` with `toolsUsed: ["calculator"]`; an already-aborted signal makes the first read throw.

#### 3.6 Chats and messages

- Models: `chat` (`userId` ref, indexed; `title` default `"New chat"`, max 80; timestamps) and `message` (`chatId` ref; `userId`; `role` `"user"` | `"assistant"`; `content`; `toolsUsed` string array; timestamps; compound index `{ chatId: 1, createdAt: 1 }`).
- `ChatDAO` and `MessageDAO` classes.
- `createApp` gets an optional `buildAgent` dependency. Build the agent **lazily, once** (on the first chat request, then reuse it). Construct `ChatController` in `createApp` with the DAOs and the agent getter, and pass it to the chat router factory.

Routes at `/api/chats`, all behind the auth middleware, all inputs validated:

| Route | Behavior |
|---|---|
| `POST /` | `{ title? }`. 201 with `chat`. |
| `GET /` | The user's chats, most recently updated first, max 50. |
| `GET /:chatId` | One chat; 404 `CHAT_NOT_FOUND` if missing or not the user's. |
| `GET /:chatId/messages` | Messages oldest first; same 404 rule. |
| `POST /:chatId/messages` | `{ content }` (1–4000 chars, trimmed). Streams the reply over SSE. |

Deleting and renaming chats are left out on purpose: they'll be student issues.

**The streaming endpoint:**
1. Check ownership and validate **before** any SSE headers; failures use the normal JSON envelope.
2. Save the user's message. If the title is still `"New chat"`, set it to the first 40 characters of the message.
3. Load the last 20 messages (oldest first) as history.
4. Send headers `Content-Type: text/event-stream`, `Cache-Control: no-cache`, `Connection: keep-alive`, `X-Accel-Buffering: no`, and flush them.
5. Create an `AbortController`, abort it when the request closes, run the stream helper, and write each event in SSE format: a line `event: <type>`, a line `data: <JSON of the event without "type">`, then a blank line. Send a `: ping` comment line every 15 seconds; clear the timer at the end.
6. On `done`: save the assistant message (`content`, `toolsUsed`), update the chat's `updatedAt`, send `event: done` with `{ messageId, text, toolsUsed }`, and end the response.
7. On an error: log it, send `event: error` with `{ message: "The assistant couldn't reply. Please try again." }`, and end. Don't save an assistant message. If the client disconnected, just stop.

Keep the SSE writing (write an event, the ping timer) in `utils/sse.ts` so the controller stays readable.

**Tests** (fake model injected through `createApp`): create/list/get a chat; another user gets 404; a plain answer streams `token` then `done`, saves both messages and sets the title; a scripted calculator call streams the tool events and `done` with `toolsUsed: ["calculator"]`; an empty message → 400 `VALIDATION_ERROR`.

**Checks:** typecheck, lint, tests, build. If `server/.env` has a real `COHERE_API_KEY`, register with curl and stream "What is 18% of 2499, and what time is it in Tokyo?": you should see `tool` events for `calculator` and `current_time`, then the answer. Otherwise add this check to my list. Commit.

---

### Phase 4: Design in Google Stitch, then build the client

#### 4.1 Design every screen in Stitch first

Use the `stitch` MCP tools. Create a Stitch project named after this repo plus " UI".

**Design brief** (send with every screen):
> A simple, calm chat app. Solid colors only: no gradients, no glassmorphism, no blur, no illustrations. Lots of whitespace and generous padding. One accent color, used only for primary buttons, links and focus. A clean sans-serif font. Thin 1px borders instead of shadows. Small-to-medium rounded corners. Every screen has a light version and a dark version.

**Screens**, each in light **and** dark:
1. Login
2. Register
3. Chat, empty: sidebar with the chat list and a "New chat" button, a short centered welcome, the message input at the bottom, and a theme toggle in the header
4. Chat, conversation: user and assistant messages, a small "Used calculator" badge on an assistant message, a reply still streaming, and the input disabled while it streams
5. Chat at phone width, with the sidebar closed behind a menu button

Review each result against the brief. If Stitch adds gradients, heavy shadows, decorative images or cramped spacing, ask it to fix them until the screens match.

**Save the design:** the Stitch project ID and every screen's name and ID in `docs/setup-notes.md`; each screen's exported code and screenshot (whatever the tools return) in `docs/design/`, named like `chat-conversation-dark.png`. Then write the theme tokens you see in the designs (all the colors in B12 for light and dark, plus radius and font) into `client/src/styles/theme.css`.

#### 4.2 Build the client to match

Build the screens in React to match the Stitch designs closely (layout, spacing, colors, type), following B12. Write your own components with Tailwind and the theme tokens; don't paste Stitch's HTML or CSS in wholesale.

- **Setup:** Vite `react-ts` in `client/`, `typescript@~6.0`, Tailwind v4 via `@tailwindcss/vite`, `react-router`, Vitest with `jsdom`. Scripts: `dev`, `build`, `preview`, `typecheck`, `lint`, `test`. The Vite dev server uses `host: true`, port 5173, and proxies `/api` to `VITE_API_PROXY` (default `http://localhost:3000`).
- **Structure:** `styles/theme.css`; `theme/` (provider + `useTheme`); `api/` (fetch client, SSE parser, chat calls); `auth/` (context + route guard); `pages/` (Login, Register, Chat); `components/` (header, theme toggle, chat sidebar, message list, message input, tool badge).
- **Auth:** the access token lives **in memory only** (a module variable in the API client, never localStorage or sessionStorage). Every request uses `credentials: "include"`. The client reads the server's envelope. On a 401 from a non-auth route, call `/api/auth/refresh` **once**, store the new token and retry; parallel 401s share **one** refresh call; if refresh fails, sign out and go to `/login`. On app load, try a refresh to restore the session and show a small loading state meanwhile.
- **Streaming:** `fetch` with `POST` (EventSource can't POST or send headers). An SSE parser (async generator over the response body) that handles chunks splitting a line or an event, ignores `:` comment lines, and parses `data` as JSON. Show the user's message immediately, grow the reply token by token, show a tool badge ("Using calculator…" → "Used calculator"), replace the streamed text with `done.text`, and on `error` show the message with a "Try again" button. Disable the input while streaming (a "Stop generating" button will be a student issue).
- **Pages:** Login and Register with client-side validation matching the server (password 8–72 chars) and the server's field errors shown under each field. The Chat page as designed, URL `/chats/:chatId` so a refresh keeps the open chat. Messages render as plain text with line breaks (markdown rendering will be a student issue).
- **Theme:** as in B12, with the toggle in the header.
- **Tests:** the SSE parser (whole events, an event split across chunks, a line split mid-way, pings ignored, two events in one chunk); the API client (a 401 triggers one refresh and a retry, parallel 401s share one refresh, a failed refresh signs out); the theme (defaults to the system setting, the toggle switches and saves, a saved choice wins).
- **Docker:** a development `client/Dockerfile` (`node:24-alpine`, `npm ci`, run the dev server with `--host`), `client/.dockerignore`, and the `client` service in `docker-compose.yml` (port 5173, `VITE_API_PROXY=http://server:3000`, depends on `server`).

**Checks:** typecheck, lint, tests and build pass in `client/`; a search of `client/src` finds no hex colors or raw Tailwind palette classes outside `theme.css`; `docs/design/` has every screen in both themes. Add to my list: open `http://localhost:5173` with `docker compose up --build`, register, chat, see the calculator badge, switch themes, refresh (still signed in, same chat, same theme), and compare each screen with its Stitch design. Commit.

---

### Phase 5: CI

`.github/workflows/ci.yml`, named `ci`, running on `pull_request` and on pushes to `main`, with `permissions: contents: read` and concurrency per PR (cancel in progress). One job whose **name is exactly `ci`** (it becomes the required status check), `ubuntu-latest`, 15-minute timeout:

1. `actions/checkout@v6`
2. `actions/setup-node@v6` with `node-version-file: .nvmrc` and npm caching for both lockfiles
3. **Forbidden files:** fail with a clear message if `git ls-files` shows anything under `dist/`, `build/` or `node_modules/`, or any `.env` other than `.env.example`
4. **Server:** `npm ci`, typecheck, lint, test, build
5. **Client:** `npm ci`, typecheck, lint, test, build

Every step has a clear name so students can see which check failed. Use `pull_request`, **never** `pull_request_target`, because CI runs untrusted student code. No secrets anywhere in CI.

**Checks:** the workflow is valid YAML (run `actionlint` if installed); every command it runs passes locally. Commit.

---

### Phase 6: The claim bot

A GitHub Actions bot that manages who works on which issue. A student comments `/claim`; the issue is locked to them for 48 hours; if they haven't opened a PR by then, it's released. All state lives in GitHub (assignees, labels, hidden marker comments). No database, no external service, no secrets.

#### Settings

Put every setting in one file, `.github/scripts/claim-bot/config.cjs`, so I can change them without touching logic:

| Setting | Value |
|---|---|
| maintainers | `["ankurdotio"]`: exempt from all rules, can use maintainer commands |
| claim hours | 48: time to open a PR after claiming |
| warn after hours | 36: one reminder before the lock expires |
| stale review hours | 48: time to respond after "changes requested" |
| reclaim cooldown hours | 48: a student can't re-claim an issue they released within this time |
| max active claims | 1: claimed + in-review issues per student |
| levels | `good first issue` needs 0 merged PRs, `level: medium` needs 1, `level: hard` needs 2 |
| time zone | `Asia/Kolkata`, for deadlines shown in comments |
| labels | `status: available`, `status: claimed`, `status: in review`, `needs-claim`, `peer-approved` |

An issue without a level label counts as level 0. A student's level is the number of **merged** PRs they authored in this repo, counted with GraphQL search (`repo:OWNER/REPO is:pr is:merged author:LOGIN`, read `issueCount`).

#### Lifecycle

`status: available` → `/claim` → `status: claimed` (48-hour timer) → PR opened with `Closes #N` → `status: in review` (timer paused) → merged (issue closes).
From `claimed`: no PR in 48 hours, or `/unclaim` → back to `available`.
From `in review`: PR closed without merging, or no new commits 48 hours after "changes requested" → PR closed, issue back to `available`.

#### Hidden markers (the bot's memory)

Each state-changing bot comment includes one HTML comment the bot reads back later: `claimed` (login, time), `warned` (login, claim time), `released` (login, time, reason: expired / unclaimed / pr-closed / stale-review / maintainer), `pr-linked` (PR number, on the issue, so "timer paused" is posted once per PR), `no-link` and `stale-warned` (review id, on PRs, so warnings aren't repeated). Trust only markers in comments by `github-actions[bot]`. The current claim is the newest `claimed` marker for the current assignee.

#### Commands (issue comments only)

A command is the trimmed first word of the comment. Ignore bot comments and anything else.

- **`/claim`:** check in order, replying with a short friendly message for the first failure: (1) the issue is open, `available` and unassigned (if claimed, say by whom and until when); (2) the student has fewer than the max active claims (link their current one); (3) no `released` marker for them on this issue within the cooldown (say when they can claim again); (4) their merged PR count meets the issue's level (say how many are needed and suggest `good first issue`). If all pass: assign, swap `available` for `claimed`, and post the `claimed` marker with the deadline in IST (like "Thu 18 Dec, 4:30 pm IST") and next steps (fork, branch `issue-<number>-<short-name>`, put `Closes #<number>` in the PR description).
- **`/unclaim`:** the assignee releases their own claim, or a maintainer releases anyone's. Unassign, set `available`, post a `released` marker. Others get "only the assignee or a maintainer can do this".
- **`/assign @login`:** maintainers only; assigns directly, skipping the checks (for approved proposals).

#### Pull requests

Handle `opened`, `edited` (only when the body changed), `reopened` and `closed`; skip maintainers' PRs. Linked issues come from the PR body's closing keywords (`close/closes/closed/fix/fixes/fixed/resolve/resolves/resolved #N`, case-insensitive).

- No linked issue → add `needs-claim`, comment once asking for `Closes #<issue>`.
- More than one → `needs-claim`, ask for one issue per PR.
- One issue claimed by the PR author → set it to `in review`, remove `needs-claim`, comment once on the issue: "⏸ Timer paused: PR #x is in review."
- Claimed by someone else → comment who has it and close the PR.
- Not claimed → `needs-claim`; ask them to `/claim` it first, then edit the PR description to re-run the check.
- Merged → remove the status labels from the issue.
- Closed unmerged → if the issue is `in review` and assigned to the author, release it (`pr-closed`).

#### Hourly sweep (also repairs missed events)

1. Each `claimed` issue: if the assignee has an open linked PR, move it to `in review`; else after 36 hours (once per claim) post a reminder with the exact time left; after 48 hours, unassign, set `available`, post a `released` (expired) marker. A `claimed` issue with no assignee or no marker goes back to `available`.
2. Each `in review` issue with no open PR from the assignee linked to it: release it.
3. Each open PR (not a maintainer's):
   - **Peer review:** add `peer-approved` if there's an `APPROVED` review **on the PR's current head commit** by someone who is neither the author nor a maintainer; otherwise remove it. This must run in the sweep, not on review events, because review events from forks get a read-only token and can't add labels.
   - **Stale review:** if the newest review is `CHANGES_REQUESTED` with no commit since, remind once 12 hours before the limit; after the limit, comment, close the PR and release the issue (`stale-review`).

Use pagination for every list call.

#### Files and structure

Under `.github/scripts/claim-bot/`: the config, a `lib.cjs` of **pure functions** (no API calls) holding every decision, a `lib.test.cjs` using Node's built-in `node:test` (no dependencies), a small API-helper module, and three entry modules (comment, pull request, sweep), each exporting an async function that receives `{ github, context, core }`. Use CommonJS (`.cjs`) because `actions/github-script` loads files with `require`. Every pure function takes the current time as a parameter instead of reading the clock, so tests control time.

Tests must cover at least: each `/claim` failure and the success path, the cooldown boundary, the level check, closing-keyword parsing (`Fixes #12`, `closes #3 and #4`, and `#5` without a keyword not counting), markers from non-bot users being ignored, reminder vs release at 36 and 48 hours, an approval on an old commit not counting, and the author's own approval not counting.

Three workflows, each using `actions/checkout@v6` with sparse checkout of `.github/scripts` only, and `actions/github-script@v8` to load the matching entry module:
- **comment:** `issue_comment` created, only for issues (not PRs) and comments starting with `/`; permissions `contents: read`, `issues: write`; concurrency per issue number **without** cancelling, so two students claiming at once are handled one after the other.
- **pull request:** `pull_request_target` for opened, edited, reopened, closed; permissions `contents: read`, `issues: write`, `pull-requests: write`; concurrency per PR.
- **sweep:** cron at minute 23 of every hour, plus manual dispatch; same permissions; one concurrency group, no cancelling.

**Security (required):**
- `pull_request_target` runs with a write token, so **never** check out, install or run the PR's code in it. Check out only the base branch, which holds the trusted bot scripts.
- Never put comment bodies, PR titles or PR bodies into a `run:` shell step. Read them inside the script from the event payload.
- No secrets; `GITHUB_TOKEN` is enough.

Add a step named "Claim bot tests" to the `ci` job: `node --test .github/scripts/claim-bot/`.

**Checks:** the bot tests pass; `docs/claim-bot-test-plan.md` gives me a manual test plan with a second GitHub account (claim, double claim, second student blocked, unclaim, cooldown, a PR without `Closes`, a PR on someone else's issue, the timer pausing, and expiry tested by temporarily setting claim hours to 0.05 and running the sweep manually). Commit.

---

### Phase 7: Contribution files and Copilot instructions

Everything must match the bot config exactly (labels, hours, commands). The readers are students, many contributing for the first time: simple English, short sentences, numbered steps, and one line of "why" for each rule.

- **`CONTRIBUTING.md`:** how the project works (claim → build → PR → review → merge); the rules (one active issue, 48 hours to open a PR, one issue per PR, stay in scope, no new dependencies unless the issue allows, never commit `.env` or build output); step by step (find a `status: available` issue, starting with `good first issue` → `/claim` → fork → clone → add `upstream` → branch → run locally → change → typecheck/lint/test → commit → push → PR with `Closes #N` → respond to review); levels; bot commands and what each bot message means; **adding a tool** (a walkthrough with a small complete example following the tool rules below); keeping a fork up to date; resolving a merge conflict in `index.tools.ts` (it will happen; the fix is always "keep both lines, alphabetical", shown both in GitHub's web editor and on the command line); reviewing others' PRs (two a week, with a checklist; approving the latest commit gets the PR the `peer-approved` label, which puts it in the maintainer's queue); using AI (allowed, but you must be able to explain every line; you may be asked to defend your PR on Discord); getting help.
- **`.github/CODEOWNERS`:** `* @ankurdotio`
- **`.github/pull_request_template.md`:** `Closes #` (with a hint), what the PR does, how it was tested, screenshots for UI changes, and a checklist (claimed and assigned to me; only what the issue asks; typecheck/lint/test pass; no `.env`, keys, `dist/` or `node_modules/`; for a tool: one file, one test, one alphabetical line; I can explain every line).
- **Issue forms** in `.github/ISSUE_TEMPLATE/`: `config.yml` (blank issues off, a Discord contact link with a placeholder URL), `feature.yml` (problem, what to build, acceptance criteria, files likely to change, out of scope; label `type: feature`), `bug.yml` (label `type: bug`), `tool-proposal.yml` (tool name, what it does and when to use it, the API and whether it needs a key, example input/output; labels `proposal`, `area: tools`; a note that an approved proposer gets first claim). New issues don't get `status: available`; I add it when an issue is ready.
- **`.github/copilot-instructions.md`** (Copilot reads this on every request, including **Copilot code review** on PRs): a concise version of Part A, Part B and the tool rules, plus a "Reviewing pull requests" section telling the reviewer to check, in order: scope (only what the linked issue asks), a `Closes #N` link to an issue assigned to the author, no secrets, no build output, tool PRs following the tool rules, backend PRs following B2–B6 (including classes for DAOs and controllers), UI PRs following B12, and tests that make no real network or LLM calls. It should ask for short, specific, kind comments that explain *why*, because contributors are learning. Keep it well under 1,000 lines.
- **`.github/instructions/tools.instructions.md`** with front matter `applyTo: "server/src/tools/**"`: the **tool rules**:
  1. One file in `server/src/tools/`, camelCase name, default-exporting `tool()` from `langchain`.
  2. One line in `index.tools.ts`, alphabetical, export name = file name.
  3. `name` is snake_case, unique, max 64 characters.
  4. `description` says what it does **and when to use it**, at least 20 characters.
  5. `schema` is a `z.object` with `.describe()` and an example on every field.
  6. Returns a small string: only the fields the model needs, never a whole raw API response.
  7. Throws `Error` with a clear message on failure; no try/catch that hides errors.
  8. Network calls use `fetch` with `AbortSignal.timeout(10_000)` and check `res.ok`.
  9. Prefer APIs with no key. If a key is needed, read it inside the tool from `process.env`, throw a clear error if it's missing, and add it empty to `.env.example`. The server must still start without it.
  10. A `<fileName>.test.ts` next to it that calls `.invoke()`, with `fetch` mocked.
  11. Not allowed: editing other files, new dependencies unless the issue allows, writing to disk, running shell commands, or calling an LLM from inside a tool.

**Checks:** every label, hour and command matches `config.cjs`. Commit.

---

### Phase 8: Repo setup script

Write `scripts/setup-repo.sh` for me to run **myself** once, with `gh` logged in as the repo owner. **Don't run it.** The repo is public on a **personal** account (`ankurdotio`), so no organization-only features.

Requirements: `set -euo pipefail`; check that `gh` is installed and logged in; detect the repo with `gh repo view`; print what each step does; **safe to run again** (update if something already exists).

1. **Labels** (create or update with `--force`), names matching `config.cjs`:
   `status: available` (0E8A16, "Ready to claim: comment /claim"), `status: claimed` (FBCA04, "Locked to the assignee for 48 hours"), `status: in review` (1D76DB, "PR open, timer paused"), `good first issue` (7057FF, "Level 0: start here"), `level: medium` (D93F0B, "Needs 1 merged PR"), `level: hard` (B60205, "Needs 2 merged PRs"), `area: tools` / `area: backend` / `area: frontend` / `area: devops` (C5DEF5), `type: feature` (A2EEEF), `type: bug` (D73A4A), `proposal` (BFD4F2, "Student proposal, waiting for approval"), `needs-claim` (E99695, "PR isn't linked to an issue claimed by its author"), `peer-approved` (0E8A16, "Approved by a peer on the latest commit").
2. **Repo settings:** issues on, squash merge only, delete branch on merge, auto-merge off.
3. **Ruleset `main-protection`** on the default branch (create or update through the rulesets REST API; check the current docs for the exact JSON): block deletion and force pushes; require a pull request with 1 approval, code owner review and dismissal of stale approvals on push; require the `ci` status check; bypass for the repository admin role so I can still push core code.
4. **Actions:** default `GITHUB_TOKEN` read-only and not allowed to approve PRs. Try to set the fork PR contributor approval policy to `first_time_contributors_new_to_github` (by default GitHub makes me click "Approve and run" for every first-time contributor's PR, which is 100 clicks for 100 students). If that endpoint isn't available for a personal repo, print the manual step: Settings → Actions → General → "Approval for running fork pull request workflows from contributors" → "Require approval for first-time contributors who are new to GitHub".
5. **Print a manual checklist:** set Watch → Custom (issues and PRs) and an email filter before students join; run the claim bot test plan with a second account **before** releasing issues; request Copilot code review by hand on `peer-approved`, green PRs instead of enabling automatic review (automatic reviews are charged to the PR author's Copilot allowance, which most students don't have, and reviews I request are charged to mine); keep the repo public so Actions minutes are free and contributions show on students' profiles.

**Checks:** `bash -n` passes (plus `shellcheck` if installed); list every `gh api` call and what it changes in `docs/setup-notes.md`. Commit.

---

### Phase 9: First wave of issues

Re-read the code as it is now. Draft about **30 issues** as Markdown files in `issues/wave-1/`, one per file (`NN-short-title.md`), each with front matter (`title`, `labels`) and sections: **Why**, **What to build**, **Acceptance criteria** (3–6 checkboxes), **Files you'll probably touch**, **Out of scope**, **Hints**. **Don't create anything on GitHub.**

Rules: each issue is doable in 48 hours at its level, including setup and tests (split it otherwise); issues released together don't edit the same lines (say so where a shared file like `index.tools.ts` is unavoidable); no issue depends on another unmerged one; tools follow the tool rules and prefer keyless APIs (check each API is free, works from India and has a stable JSON endpoint, and name it in Hints; a tool needing a key is `level: medium`).

The mix:
- **~15 tools**, mostly `good first issue`: weather (Open-Meteo), Wikipedia summary, URL reader (title + main text, capped at 4,000 characters), GitHub repo summary (public API, no token), dictionary, currency converter (a keyless rates API), unit converter (pure code), joke or quote, public holidays by country, time zone converter, IP/country info, text stats (pure code), npm package info, Hacker News top stories, YouTube transcript (`level: medium`).
- **~8 product features** (`level: medium`): rename chat, delete chat with its messages, search chats by title, stop-generation button (client abort + server cleanup), markdown rendering with code highlighting and a copy button, regenerate the last answer, AI-generated chat title after the first reply, per-message token/tool usage.
- **~7 platform tasks** (`level: hard`): slim multi-stage Docker images, production client build served by nginx in Compose, a Redis-backed rate limiter, structured JSON logging with request IDs, an audit that every route validates its input (with tests), a health endpoint that checks MongoDB, and a CI job that builds the Docker images.

Also write `scripts/create-issues.sh <folder>`: for each file, read the title and labels from the front matter, skip it if an open issue with the same title exists, otherwise create it with `gh issue create` (body without front matter) plus the `status: available` label, and print each URL. **Don't run it.**

**Checks:** a table of all drafted issues (number, title, labels, files touched) in `docs/setup-notes.md`, flagging any two that touch the same file. Commit.

---

## Finish

1. Run every check one last time: typecheck, lint, test and build in `server/` and `client/`, plus `node --test .github/scripts/claim-bot/`.
2. Complete `docs/setup-notes.md` with the final results and the **"What Ankur needs to do"** list: the Cohere curl check (if skipped), the browser check in both themes against the Stitch designs, `gh auth login`, reviewing and running `scripts/setup-repo.sh`, running the claim bot test plan with a second account, editing and creating the issues, and pushing.
3. Give me a short summary: what you built, which checks pass, and anything you couldn't finish.
