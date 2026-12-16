# QuietChat client

The React/Vite client uses the server through Vite's `/api` proxy. Start MongoDB and the server with `docker compose up mongo server`, then run:

```sh
npm ci
npm run dev
```

Set `VITE_API_PROXY` to change the proxy target; it defaults to `http://localhost:3000`. Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` before submitting client changes.

To enable Google sign-in, copy `.env.example` to `.env` and set `VITE_GOOGLE_CLIENT_ID` to the Google OAuth 2.0 Web client ID also configured in `server/.env`.
