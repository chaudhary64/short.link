# URL Shortener

A modern full-stack URL shortener application built with a React frontend and a Node.js/Express backend.

## Architecture

This project is organized as a monorepo with two main directories:

- `/client` - The frontend web application
- `/server` - The backend REST API

### Tech Stack

#### Frontend (`/client`)

- **Framework:** React 19 with Vite
- **Styling:** Tailwind CSS v4
- **State Management:** Redux Toolkit & TanStack Query
- **Routing:** React Router v8
- **HTTP Client:** Axios

#### Backend (`/server`)

- **Runtime:** Node.js
- **Framework:** Express
- **Database:** PostgreSQL
- **ORM:** Drizzle ORM
- **Redis:** Guest links, redirect caching, and click deduplication
- **Authentication:** JWT (JSON Web Tokens) & bcrypt
- **Validation:** Zod
- **ID Generation:** nanoid

## Deployment

The frontend and backend are hosted separately and talk over the public internet:

| Piece     | Host   | Role                                                                   |
| --------- | ------ | ---------------------------------------------------------------------- |
| `/client` | Vercel | Static React build (SPA). Serves the UI and calls the API.             |
| `/server` | VPS    | Express + PostgreSQL + Redis. Handles `/api/*`, auth cookies, and the `/:short_code` redirects. |

### Frontend (Vercel)

- Build command: `pnpm build` (outputs to `client/dist`; see `client/vercel.json` for the SPA rewrite).
- Set in the Vercel project's env vars (not just local `.env`):
  - `VITE_API_BASE_URL=https://your-api-domain.com` — the VPS backend. Short links are built as `{base}/<code>`, so this must be the domain that serves the redirects.

### Backend (VPS)

- Set `CLIENT_URL=https://your-vercel-domain.com` in the server's `.env` so CORS accepts requests from the frontend. A comma-separated list is supported if you also run staging.
- Run behind Traefik with HTTPS: `docker-compose.yml` joins the API to the external `web_proxy` network and publishes it with Traefik labels (`websecure` entrypoint, `myresolver` certificate resolver). Production auth uses a `SameSite=None; Secure` refresh cookie, so **TLS is required** or logins will fail.

## Getting Started

Use Node.js 24, pnpm 11, PostgreSQL and Redis with JSON support. The [server setup guide](server/README.md#local-setup) covers environment variables, SMTP, database initialization and the health check.

1. From the repository root, run `pnpm install --frozen-lockfile` once for both workspaces.
2. Configure `server/.env` and your local database as described in the server guide.
3. Create `client/.env` from [the client example](client/.env.example) if needed. For local development, leave `VITE_API_BASE_URL` empty and **set `VITE_PROXY_TARGET=http://localhost:3000`** so Vite sends API requests to your local backend. Set `VITE_GOOGLE_CLIENT_ID` for Google sign-in.
4. From the root, run `pnpm --filter server dev` and `pnpm --filter client dev` in separate terminals.

## Features

- Create and manage shortened URLs
- Track clicks with [three-second deduplication](server/README.md#click-deduplication) to avoid counting rapid repeat visits to the same link
- User authentication and authorization
- Secure API with data validation
- Fast and responsive user interface
- **Guest links** — shorten a URL without an account: one active link per visitor fingerprint, held in Redis for 24 hours, then migrated into a real account link with its click history on sign-up
- **API keys** — scoped `read` and `write` keys issued and revoked from the account session; a key cannot mint or revoke other keys
- **MCP server** — `/mcp` speaks the Model Context Protocol over Streamable HTTP with `create_short_link`, `list_links`, `get_analytics` and `update_destination`, authenticated by API key and capped at 120 requests a minute
