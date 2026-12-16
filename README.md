# QuietChat

An open-source AI chat assistant whose abilities come from tools (plugins), starting with a calculator and current time. Users can sign up, log in, create chats, and send messages; a LangChain agent chooses tools when useful and streams its replies to the browser. Students contribute tools and features through claimed GitHub issues and pull requests.

## Run locally

1. Install Node.js 24 and Docker Compose.
2. Copy `server/.env.example` to `server/.env`; set two distinct random JWT secrets of at least 32 characters and a Cohere API key. To enable Google sign-in, set `GOOGLE_CLIENT_ID` to your Google OAuth 2.0 Web client ID.
3. Run `docker compose up --build`.
4. Open `http://localhost:5173`. Edits to `server/` and `client/` reload automatically.

### Compose files

- `compose.yaml` contains shared services and settings only.
- `compose.override.yaml` is loaded automatically for development and contains dev commands, published ports, and bind mounts.
- `compose.prod.yaml` will hold production-only settings; it is being added by the Production Docker setup issue.

Compose merges lists such as `ports` and `volumes`, so keep environment-specific settings out of the shared base.

Inspect the merged development config with `docker compose config`, or inspect only the base with `docker compose -f compose.yaml config`.

**Windows:** keep the repository inside WSL. File changes made on the Windows file system often do not reach bind-mounted containers, which stops hot reload.

If port `27017` is already in use on your machine, use another localhost port, for example `MONGO_PORT=27018 docker compose up --build`.

**Reset:** `docker compose down` stops the services but preserves the database volume. `docker compose down -v` also **deletes the database volume and its data**.

After changing dependencies, run `docker compose up --build` again. Each container keeps its own `node_modules` volume; if a new package still is not found, recreate it with `docker compose up --build --renew-anon-volumes`.

## Google sign-in setup

1. In Google Cloud Console, create an OAuth 2.0 Client ID with application type **Web application**.
2. Add the client app's origin to **Authorized JavaScript origins** (for local development, `http://localhost:5173`).
3. Set the same client ID as `GOOGLE_CLIENT_ID` in `server/.env` and `VITE_GOOGLE_CLIENT_ID` in `client/.env` for local Vite development.
4. For Docker Compose, also set `VITE_GOOGLE_CLIENT_ID` in the shell or the root `.env` file before starting Compose. The ID is public; do not put a client secret in the client.

The client sends Google's ID token to `POST /api/auth/google`. The server validates its signature, audience, issuer, expiration, and verified email before creating an account or logging in. A verified Google email matching an existing account links that account without removing its password login. Google sign-in stays hidden in the client and returns a clear unavailable error from the API until a client ID is configured.

Client checks: `cd client && npm run typecheck && npm run lint && npm test && npm run build`.
