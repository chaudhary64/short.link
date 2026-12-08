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

### Prerequisites

- Node.js
- pnpm (recommended) or npm
- PostgreSQL database

### Installation

1. Clone the repository
2. Install dependencies for the server:
   ```bash
   cd server
   pnpm install
   ```
3. Install dependencies for the client:
   ```bash
   cd ../client
   pnpm install
   ```

### Database Schema

There are no migration files in this repository. The schema is applied directly from the Drizzle models:

```bash
cd server
pnpm db-push
```

Run it against the database in `DATABASE_URL`, and again after changing anything in `server/models/`.

### Running Locally

**Start the Server:**

```bash
cd server
pnpm run dev
```

**Start the Client:**

```bash
cd client
pnpm run dev
```

## Features

- Create, manage, and track shortened URLs
- User authentication and authorization
- Secure API with data validation
- Fast and responsive user interface
- **Guest links** — shorten a URL without an account: one active link per visitor fingerprint, held in Redis for 24 hours, then migrated into a real account link with its click history on sign-up
- **API keys** — scoped `read` and `write` keys issued and revoked from the account session; a key cannot mint or revoke other keys
- **MCP server** — `/mcp` speaks the Model Context Protocol over Streamable HTTP with `create_short_link`, `list_links`, `get_analytics` and `update_destination`, authenticated by API key and capped at 120 requests a minute
