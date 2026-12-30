# short.link server

The Express 5 API serves the web client, short-link redirects and a stateless MCP endpoint. Run commands from the repository root unless a step changes directories.

## Local setup

1. Install Node.js 24 and pnpm 11. Run `pnpm install --frozen-lockfile` at the workspace root.
2. Use a local PostgreSQL database and Redis with JSON support. PostgreSQL 17 and Redis 8 were used for verification. Guest conversion uses `pg_current_xact_id()` and `pg_xact_status()` on the same cluster. Redis must support JSON commands, Lua scripts and millisecond expiry.
3. Copy [the example](.env.example) to `server/.env` if you don't already have one. Set the connection details and secrets below. Use a local SMTP capture service or a development mailbox for email flows.
4. For a **new, empty development database only**, verify the target in `DATABASE_URL`, then run `pnpm --filter server db-push` once. Drizzle reads [the schema](models/schema.js) directly.
5. Start the server from its own directory so dotenv and the password reset view resolve correctly.

```sh
cd server
pnpm run dev
```

For a single run use `node index.js`. The listener starts after Redis connects. Open [the health endpoint](http://localhost:3000/health) and expect HTTP 200 with `{"message":"Server is healthy"}`. This checks the HTTP process. Exercise a link route to check database access.

### Configuration

| Variable | Usage |
| --- | --- |
| `PORT` | Defaults to 3000. |
| `CLIENT_URL` | Comma-separated CORS origins. The first is also used in emails and after password reset. Use origins without trailing slashes. |
| `SERVER_URL` | Public API origin for reset links, MCP short URLs and self-link checks. |
| `DATABASE_URL` | PostgreSQL connection string for the server and Drizzle Kit. |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_USERNAME`, `REDIS_PASSWORD` | Redis connection details. Credentials depend on your Redis configuration. |
| `REDIS_TTL` | Permanent redirect cache lifetime in seconds. Defaults to 86400. Guest expiry is always 24 hours. |
| `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, `RESET_PASSWORD_TOKEN_SECRET` | Use distinct random secrets. Access and reset JWTs expire after 15 minutes, refresh tokens after 7 days. The Redis reset record lasts 10 minutes. |
| `NANOID_SIZE` | Positive values set both generated code lengths, capped at 21. When unset, permanent codes use 21 characters and guest codes use 8. |
| `VISITOR_HASH_SALT` | Set a private, stable value for visitor hashes. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | Required at startup, even when no email is sent. |
| `SMTP_SECURE`, `SMTP_FROM_EMAIL` | Set secure to `true` for TLS on connection. Supply a sender address. |

The example retains `NODE_ENV`, `CLIENT_ID` and `VERIFICATION_TOKEN_SECRET` for compatibility. Cookie flags are unconditional. Google sign-in uses the supplied access token and email verification uses a six-digit code stored in Redis for 10 minutes.

## HTTP contracts

Requests use JSON unless noted. Tables show success fields and omit informational messages. Validation failures return 400 with `message` and `errors`. Rate limits return 429 with `Retry-After` in seconds.

### Authentication and accounts

Paths below start with `/api/auth`. A session uses `Authorization: Bearer <accessToken>`. Session issuance sets the seven-day `refresh_token` cookie with `HttpOnly`, `Secure` and `SameSite=None`. Send credentials on browser requests. Use HTTPS for cross-site deployments.

| Public or cookie route | Input | Success |
| --- | --- | --- |
| POST /register | name, email, password, optional gender | 201 for a new account or 200 for a pending account. Sends a verification code. |
| POST /resend-code | email | 200 |
| POST /verify-email | email, otp | 200 with user, accessToken and cookie |
| POST /login | email, password | 200 with user, accessToken, refreshToken and cookie |
| POST /google | token | 200 with user, accessToken, refreshToken and cookie |
| GET /refresh | refresh cookie | 200 with user, accessToken, refreshToken and rotated cookie |
| POST /logout | refresh cookie | 200 and clears cookie |
| POST /forgot-password | email | 200 with the same message for unknown accounts |
| GET /reset-password/:token | URL token | HTML form or 400 expiry page |
| POST /reset-password/:token | password, confirmPassword (form or JSON) | 302 to the client with a new cookie. Expired HTML submissions return 303 to the expiry page. |

| Session-only route | Input | Success (200) |
| --- | --- | --- |
| PUT /me | name | user |
| DELETE /me | — | deleted user |
| PUT /change-password | currentPassword, newPassword | accessToken, refreshToken and cookie |
| PUT /set-password | newPassword | accessToken, refreshToken and cookie |
| POST /link-google | token | user |
| PUT /request-email-change | newEmail | Sends a verification code |
| PUT /verify-email-change | otp | user |
| GET /sessions | refresh cookie identifies the current session | sessions |
| DELETE /sessions/:id | session ID | ended_current |
| DELETE /sessions | — | Ends all sessions |

Concurrent refreshes within the 60-second grace period extend one replacement chain. Logout, individual session revocation and reuse after grace revoke that chain together. Other sign-ins remain independent.

### API keys

Only a session can manage keys. `GET /api/keys` returns `apiKeys`. `POST /api/keys` takes `name` and a nonempty `scopes` array drawn from `read` and `write`. Its 201 response contains `apiKey` and the only plaintext copy of `token`. `DELETE /api/keys/:id` returns the revoked `apiKey` or 404.

Use `Authorization: Bearer <token>` for scoped access. Read and write are independent. Sessions can perform both actions on HTTP link and analytics routes.

### Links and redirects

Paths in this table start with `/api/links`. Destinations must be external HTTP(S) URLs. Custom codes allow 1–21 letters (ASCII), digits, underscores or dashes. The routes `health` and `mcp` take precedence over redirects, so all case variants are reserved. Availability can change before a write. Handle 409 for conflicts.

| Route | Access | Input | Success |
| --- | --- | --- | --- |
| POST /guest | Public | originalUrl | 201 with link, fingerprint, expiresAt (epoch ms) and expiresIn. Reuse returns 200 with alreadyExists and the original deadline. |
| POST /convert-guest | write | short_code, fingerprint | 200 with permanent link and preserved click history |
| GET / | read | — | 200 with links, including views and last_click_at |
| GET /check-alias | read | alias query parameter | 200 with available |
| POST / | write | originalUrl, optional shortCode | 201 with link |
| PUT /:id | write | originalUrl, optional shortCode | 200 with link |
| PATCH /:id/status | write | status (`active` or `disabled`) | 200 with link |
| DELETE /:id | write | — | 204 with empty body |

Public `GET /:short_code` returns 302 for active links, 410 for disabled links and 404 for missing or expired codes.

#### Click deduplication

Click recording runs after the redirect and skips HEAD, prefetch and preview requests. The [click guard](modules/analytics/clickGuard.js) groups requests by link, visitor hash and user-agent hash.

The first matching request creates a Redis key with `SET key 1 NX EX 3`. For the next three seconds, matching requests still redirect but don't count as additional clicks or extend the window. The window comes from [`ttlSeconds.clickDedupe`](config/settings.js).

If the visitor hash is missing, Redis is unavailable or the command fails, the guard lets recording proceed without deduplication. Permanent links can still record clicks in PostgreSQL. Guest links depend on Redis until conversion.

### Analytics

`GET /api/analytics` requires read access. Query parameters include `view`, `linkId`, `from`, `to`, `day`, `tz`, `country`, `device`, `q` and `limit` (default 25, maximum 500). Dates use YYYY-MM-DD. Time zones default to UTC. Omitting both bounds selects 30 days ago through today. A single bound leaves the other end open.

Every view returns `view`, `day`, `summary`, `clicksOverTime` and `filters`. The default is `overview`. Other views add `topCountries` for geography, `devices`, `browsers` and `os` for technology, `topLinks` for links, or `timeline` for timeline. A failed section falls back to empty data while successful sections remain available.

### MCP

Send JSON-RPC to `POST /mcp` with a bearer API key, `Content-Type: application/json` and `Accept: application/json, text/event-stream`. Each request gets a new Streamable HTTP transport. The limit is 120 requests per minute per key. Browser sessions return 401. Authenticated GET and DELETE return 405.

| Tool | Scope | Parameters |
| --- | --- | --- |
| create_short_link | write | originalUrl, optional shortCode |
| list_links | read | optional limit (1–100), status, query |
| get_analytics | read | optional from, to, linkId. Each missing date gets its own default. |
| update_destination | write | linkId, originalUrl |

Tool successes contain JSON encoded in a text content block. Check `isError` for tool failures, including missing scopes.

## Code and operations

- `index.js` connects Redis and starts the listener. `app.js` mounts API routers, MCP and health before the redirect route, then handles unknown routes and errors.
- `modules/` groups auth, apiKeys, links, redirect, analytics and mcp. HTTP and MCP share link operations and reporting queries. `middlewares/` and `validations/` hold reusable request checks.
- `config/` holds settings, mail transport and rate policies. `db/` opens connections. `services/email.service.js` renders `emails/` and Express renders `views/`.
- [`models/schema.js`](models/schema.js) exports the five Drizzle tables. Drizzle infers column names from object keys. [`models/columns.js`](models/columns.js) provides `identity()` for integer primary keys and `createdAt()` and `updatedAt()` for timestamps with time zones. Session timestamps use local definitions because they omit the time zone.
- Code allocation needs both stores. Redis holds guest links and their history until conversion or expiry. Conversion saves the link and visits in one PostgreSQL transaction. Keep the same database cluster available for recovery after interrupted cleanup.
- Permanent redirects can fall back to PostgreSQL after Redis disconnects. Each process accepts only redirect cache entries it wrote. Restarts start cold. Cache invalidation retries and rate counters are process-local. Avoid overlapping old and new writers during rollout because old writers cannot invalidate the new redirect cache.
- Permanent records take precedence over guest records on legacy collisions. Cache misses check PostgreSQL before serving a guest. At most four transactions per process can hold database connections while waiting for Redis.
- A committed conversion succeeds even if Redis cleanup is deferred. A five-minute Redis receipt maps late visits to the converted link ID. Unmatched visits are dropped to prevent attribution to a new owner.
