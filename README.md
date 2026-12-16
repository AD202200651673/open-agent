# QuietChat

An open-source AI chat assistant whose abilities come from tools (plugins), starting with a calculator and current time. Users can sign up, log in, create chats, and send messages; a LangChain agent chooses tools when useful and streams its replies to the browser. Students contribute tools and features through claimed GitHub issues and pull requests.

## Run locally

1. Install Node.js 24 and Docker Compose.
2. Copy `server/.env.example` to `server/.env`; set two distinct random JWT secrets of at least 32 characters and a Cohere API key.
3. Run `docker compose up --build`.
4. Open `http://localhost:5173`; the API is available at `http://localhost:3000`.

For client-only development, run `docker compose up mongo server`, then run `cd client && npm ci && npm run dev`. Vite proxies `/api` to `http://localhost:3000`; set `VITE_API_PROXY` to override the target. The Compose client service runs the Vite development server.

Client checks: `cd client && npm run typecheck && npm run lint && npm test && npm run build`.
