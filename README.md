# QuietChat

An open-source AI chat assistant whose abilities come from tools (plugins), starting with a calculator and current time. Users can sign up, log in, create chats, and send messages; a LangChain agent chooses tools when useful and streams its replies to the browser. Students contribute tools and features through claimed GitHub issues and pull requests.

## Run locally

1. Install Node.js 24 and Docker Compose.
2. Copy `server/.env.example` to `server/.env`; set two distinct random JWT secrets of at least 32 characters and a Cohere API key. To enable Google sign-in, set `GOOGLE_CLIENT_ID` to your Google OAuth 2.0 Web client ID.
3. Run `docker compose up --build`.
4. Open `http://localhost:5173`; the API is available at `http://localhost:3000`.

For client-only development, run `docker compose up mongo server`, then run `cd client && npm ci && npm run dev`. Vite proxies `/api` to `http://localhost:3000`; set `VITE_API_PROXY` to override the target. The Compose client service runs the Vite development server.

## Google sign-in setup

1. In Google Cloud Console, create an OAuth 2.0 Client ID with application type **Web application**.
2. Add the client app's origin to **Authorized JavaScript origins** (for local development, `http://localhost:5173`).
3. Set the same client ID as `GOOGLE_CLIENT_ID` in `server/.env` and `VITE_GOOGLE_CLIENT_ID` in `client/.env` for local Vite development.
4. For Docker Compose, also set `VITE_GOOGLE_CLIENT_ID` in the shell or the root `.env` file before starting Compose. The ID is public; do not put a client secret in the client.

The client sends Google's ID token to `POST /api/auth/google`. The server validates its signature, audience, issuer, expiration, and verified email before creating an account or logging in. A verified Google email matching an existing account links that account without removing its password login. Google sign-in stays hidden in the client and returns a clear unavailable error from the API until a client ID is configured.

Client checks: `cd client && npm run typecheck && npm run lint && npm test && npm run build`.
