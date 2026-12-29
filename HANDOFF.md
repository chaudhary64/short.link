# short.link backend refactor · Option 2

**Status** — Phases 1–9 complete.

**Next action** — Review the commit against `2786b61` before deployment. Keep a single active writer during rollout and verify PostgreSQL transaction status support and Redis JSON.

## Scope

Make each feature easier to follow and give each business rule one owner. Keep JavaScript ESM, Express 5, Drizzle, PostgreSQL, Redis with JSON support, Zod, JWT sessions, API keys and MCP.

- Keep the frontend, database schema, environment variable names and deployment workflow unchanged. No migrations or `db-push`.
- Guest links stay in Redis for 24 hours. Keep existing guest links usable, including legacy keys, and preserve click history on conversion.
- Preserve paths, methods, status codes, payloads, cookies, redirects and MCP tool contracts. Record intentional bug fixes below. Compare against the running code and `client/src/api/` when the README differs.
- Move one feature at a time. Update imports and route mounts in the same phase. Keep the server runnable between phases.

## Verification policy

**The user wants no permanent backend tests.** Use inline checks, disposable scripts or manual requests. Remove temporary files, fixtures and generated output before finishing each phase. Leave no test folder, test scripts, test dependencies or test configuration in the backend.

Use isolated data or mocks for checks that write to PostgreSQL or Redis, send mail or call Google. Record what ran, what was mocked and any unverified behavior. Never include secrets in this file.

The three original test files were removed at the user's request after all 16 checks passed. Recheck their behavior during the relevant phases.

| Former file | Behavior to verify temporarily |
| --- | --- |
| `selfUrl.test.js` | Reject self-links on create, edit and guest creation using configured, forwarded and request hosts. Allow external HTTP(S) URLs. |
| `clickGuard.test.js` | Skip HEAD, prefetch and previews. Deduplicate matching clicks for three seconds. Keep recording permanent clicks if deduplication is unavailable. |
| `guestExpiry.test.js` | Reuse and concurrent creation return the original deadline. Legacy migration preserves subsecond expiry and never revives expired links. |

## Target structure

Keep `server/app.js` for Express setup and `server/index.js` for startup. Under `server/`, group code by the feature that owns it.

| Location | Responsibility |
| --- | --- |
| `modules/auth/` | Sign-in, refresh, passwords, Google, verification, account and session management |
| `modules/apiKeys/` | Create, list and revoke scoped keys |
| `modules/links/` | Permanent and guest links, alias rules, conversion and cache operations |
| `modules/redirect/` | Resolve codes and return redirects or errors |
| `modules/analytics/` | Click recording, filters, queries and reports |
| `modules/mcp/` | MCP transport, tool definitions and response formatting |
| `config/`, `db/`, `middlewares/`, `shared/` | Configuration, connections and schemas, HTTP middleware and reusable helpers |

Routes compose middleware. Controllers translate requests and responses. Services own shared rules. Keep complex queries together and remove wrappers that add no behavior. Aim for roughly 11 controllers across features, with readability guiding the split. Keep `emails/` and `views/` working from the server directory.

## Implementation phases

### Phase 1 — Shared configuration, errors and rate limits

- [x] Centralize environment parsing, origins, expiry settings and rate limits. Preserve existing defaults, including different guest and permanent code lengths when unset.
- [x] Add an application error type and final Express error middleware. Preserve explicit HTML, redirect and MCP error handling. Retain local catches for recovery and cleanup.
- [x] Isolate rate counters by policy and review keys for email and account actions.

**Check** — Load the app, check `/health`, unknown routes and unexpected failures. Five login attempts from the same IP must leave the first registration available. Confirm each limiter still returns 429 and `Retry-After` at its own threshold.

### Phase 2 — Reusable request validation

- [x] Replace repeated Zod parsing with shared body, parameter and query validation. Preserve the field error format and keep parsed queries separate from Express's read-only query property.
- [x] Reuse common schemas. Audit parsed values before switching handlers over. Preserve optional signup `gender` and password whitespace. Reject malformed numeric link IDs before database access.

**Check** — Compare valid and invalid requests across auth, keys and links. Repeat the self-link checks above and verify the client receives the expected field names.

### Phase 3 — Authentication and API keys

- [x] Group auth handlers into sign-in, password, Google, verification, account and session controllers. Bring refresh into auth and consolidate key management.
- [x] Share user serialization, Google profile lookup, OTP handling, session issuance and cookie helpers. Preserve endpoint-specific fields, refresh rotation, reuse grace and revocation.

**Check** — Exercise registration through verification, login, refresh, logout, revoked sessions, Google linking, email changes and password recovery including expired HTML forms. Verify session-only routes refuse API keys and read/write scopes remain distinct.

### Phase 4 — Shared link operations for HTTP and MCP

- [x] Consolidate permanent link controllers. Share URL checks, code generation, alias availability, ownership, creation and edits with MCP. Keep authorization and response formatting appropriate to each interface.
- [x] Check active guest codes as well as permanent codes during allocation and rename. Distinguish a taken code from the same user's duplicate destination using the database constraint. Handle concurrent claims.

**Check** — Compare create, list and update results across interfaces, including conflicts and cross-account access. Check HTTP create 201 and delete 204. Verify all four MCP tools and their scopes.

### Phase 5 — Redirects and caching

- [x] Give one cache module responsibility for key names, TTLs, reads, writes and invalidation. Store permanent destinations and IDs together. Handle existing two-key entries safely during rollout.
- [x] Unify cache-hit and database redirect behavior. Invalidate old and current codes on rename, edit, disable, link deletion and account deletion. Keep click recording independent of redirect success.

**Check** — Exercise cold and warm redirects, status changes, deleted accounts, Redis failure and guest expiry. Verify 302, 404 and 410 responses and repeat the click guard checks above.

### Phase 6 — Guest creation and conversion

- [x] Move fingerprint lookup, creation, reuse, deadlines and conversion into the guest service. Share retry and cleanup paths. Preserve one active link per fingerprint.
- [x] Replace the assumption that any existing click proves migration finished. Make conversion retry-safe for zero clicks, concurrent visits and partial failures. Release only owned locks and clean up guest data after successful persistence.

**Check** — Repeat guest expiry checks. Convert a guest link with two historical clicks and one new permanent click. Confirm all three survive exactly once after retry. Verify `client/src/features/auth/saveGuestLink.js` still handles success, 404 and 409.

### Phase 7 — Analytics

- [x] Separate click recording from reporting queries. Share ownership filters, date ranges and device, browser and OS breakdown logic. Retain timezone handling, zero-click links and partial results.

**Check** — Compare overview, geography, technology, links, timeline and MCP analytics on the same sample data. Include empty results, date boundaries, filters and another account's data.

### Phase 8 — Cleanup and compatibility review

- [x] Remove obsolete files and imports. If moving Drizzle model files, update `server/drizzle.config.js` and verify the exported schema is unchanged. Update backend documentation and setup instructions.
- [x] Check startup from `server/` with the Docker target Node 24, route ordering, templates, frontend contracts and MCP. Review `git diff --check`, `git status --short` and untracked files. Remove all temporary checks.

**Done when** — All phases have recorded results, the backend contains no tests, and the client, database schema and deployment configuration are unchanged. Document any remaining limitations.

### Phase 9 — Pre-commit review fixes

- [x] Prefer the permanent row on legacy collisions, including disabled rows. Ignore cache entries written by a previous process and cap Redis-dependent transactions at four per process.
- [x] Give guest visits a stable identity and use a five-minute conversion receipt to route late clicks by link ID after code reuse. Report success after commit even if cleanup needs recovery.
- [x] Match reset form length checks to untrimmed credentials. Recognize wrapped duplicate errors at signup and Google creation.
- [x] Serialize rotation and revocation per account. Extend the active replacement chain during grace and revoke the whole chain together. This supersedes the Phase 3 grace behavior.
- [x] Repeat compatibility and targeted failure checks on Node 24 with isolated data. Remove all disposable fixtures.

## Progress log

After each phase, tick completed items, update **Status** and **Next action** above, and append a row. If interrupted, record the exact unfinished step.

| Phase | Changes | Verification | Remaining work |
| --- | --- | --- | --- |
| Planning | Added handoff and removed three tracked test files | 16 checks passed before removal. Earlier isolated checks reproduced rate-limit overlap and skipped guest history. | Phase 1 onward. No live database or Redis verification yet. |
| 1 | Centralized settings and rate policies. Added AppError and final Express handling. Fixed shared counters, normalized email keys with IP fallback, and keyed each email-change action separately by account. | Node 26.13.1 loaded app and Drizzle config. Local HTTP checks passed for health, CORS, 404, simulated JSON and HTML failures, five logins followed by registration validation, all ten 429 thresholds, Retry-After and reset. Checked code lengths, JWT and cookie expiry, and all 16 former checks in memory. git diff --check passed. | Auth and storage mocked for HTTP checks. No live PostgreSQL, Redis, mail or Google calls. Counters remain per process. Node 24 review in Phase 8. |
| 2 | Shared body, params and query validation. Preserved signup name, optional gender, field errors and password whitespace. Login now counts spaces toward password length and reset confirmation matches exactly. Link routes, analytics linkId and API key revocation reject malformed or out-of-range positive integer IDs with 400 before resource queries. | Node 26.13.1 passed 216 baseline validator comparisons and 98 local HTTP checks with authentication and final handlers stubbed, including configured, forwarded and request self-hosts, external HTTP(S), parsed fields and invalid IDs. Real signup, login and reset handlers also passed form checks with repositories, Redis, hashing, verification and session issuance mocked. git diff --check passed. | No live PostgreSQL, Redis, mail or Google calls. Phase 3 covers full session flows. |
| 3 | Moved auth and API keys into feature modules with six auth controllers and one key controller. Shared session issuance, cookies, user fields, Google lookup and OTP handling. Codes now use crypto.randomInt. Missing Google request bodies now return the same 400 as missing tokens. | Node 26.13.1 loaded the app and passed 63 local HTTP requests covering signup, verification, login, rotation, grace, late reuse, logout, session revocation, Google sign-in and linking, account edits and deletion, email changes, passwords, expired HTML forms, key management and scope guards. Used real JWTs, bcrypt, cookies and EJS. git diff --check passed. | Mocked repositories, Redis, Google and mail. No live storage or concurrent rotation checks. Preserved existing behavior where a refresh during grace issues a separate session outside the original replacement chain. |
| 4 | Consolidated permanent HTTP controllers and shared destination validation, ownership, writes and alias allocation with MCP. PostgreSQL advisory locks serialize code claims across permanent and guest creation and rename. Checked current and legacy guest keys, published guest documents and fingerprints atomically, retried generated collisions and distinguished duplicate destinations from taken aliases by constraint. | Node 26.13.1 passed 78 HTTP requests against isolated PostgreSQL 17 fixture tables and Redis 8 with JSON. Covered real API keys, all four MCP tools and scopes, HTTP 201/204, cross-account access, self-hosts, conflicts, concurrent claims, guest reuse and conversion. Forced generated collisions with an in-memory Nano ID override. Two additional database checks passed for writers bypassing the lock. Syntax and git diff --check passed. | Allocation now needs both stores. No outage or mixed-version rollout checks. Phase 5 covers cache consistency and Phase 6 covers guest migration and recovery. Disposable containers removed. |
| 5 | Unified redirects in modules/redirect and centralized permanent caching in links.cache.js. Read through PostgreSQL for legacy pairs, store URL and ID together, lock rows during fills, invalidate both formats after writes and account deletion, and retry failed invalidations locally. Click recording runs independently. | Node 26.13.1 passed 54 HTTP checks using isolated PostgreSQL 17 fixtures and Redis 8 JSON, including cold/warm 302, 404, 410, edits, concurrent renames, deletion, guest expiry, dedupe, disconnect/reconnect, injected Redis errors and a delayed fill racing a disable. All three former click guard checks passed inline. Syntax and git diff --check passed. | Retry state is process-local. Old writers cannot invalidate new entries, so avoid overlapping versions during writes. No mixed-version or multi-instance outage checks. Phase 6 covers guest conversion races. Disposable containers removed. |
| 6 | Consolidated guest creation, reuse and conversion. Freeze Redis visits atomically and save the permanent link and history in one transaction under the existing code lock. A PostgreSQL transaction ID in the guest document distinguishes commit from rollback after interrupted cleanup. In-flight visits follow the outcome. Legacy migration now checks the original key and deadline before publishing. | Node 26.13.1 with disposable PostgreSQL 17 fixture tables and Redis 8 JSON passed HTTP creation, concurrent reuse, deadlines, self-link rejection, API-key conversion, delayed visit, 404 and 409 checks. Inline checks covered subsecond legacy expiry, concurrent conversion, zero clicks, two historical clicks plus one permanent click exactly once after retry, a partial legacy batch, second-batch rollback, cleanup failure and ownership. Exercised saveGuestLink success, 404 and 409 with mocked storage, responses and toasts. Syntax and git diff --check passed. | Requires pg_current_xact_id and pg_xact_status on the same PostgreSQL cluster. Old partial imports can only be matched by timestamp and absent visitor metadata, so reconstructed timestamps may be ambiguous. No mixed-version or failover checks. Disposable containers removed. |
| 7 | Moved analytics routes, dashboard filters, reporting queries and click recording into modules/analytics. Shared ownership, date boundaries, default range and breakdowns with the applicable reports. Kept conversion history in links. | Node 26.13.1 with disposable PostgreSQL 17 fixtures and Redis 8 JSON matched 71 dashboard and 7 MCP HTTP responses against the pre-phase code. Covered all views, empty and zero-click results, another owner, filters, open ranges, DST boundaries, previous clicks and a forced browser query failure. Verified guest and permanent redirects, skipped HEAD/prefetch/preview, three-second dedupe, a simulated late guest visit and permanent recording with Redis disconnected. Syntax and git diff --check passed. | No live data or production load checks. Dashboard dates can remain open-ended while MCP defaults each missing date. Disposable scripts, output and containers removed. Node 24 review in Phase 8. |
| 7 review | Fixed MCP get_analytics treating an explicit linkId of 0 as an omitted filter. It now returns empty results. Dashboard validation still returns 400 for zero. | Reproduced before the fix. Node 26.13.1 and isolated PostgreSQL 17 passed HTTP checks with a read key for all five views, a 25-hour DST day, previous clicks, filters, ownership, zero-click links, partial results after a forced browser query failure and MCP parity in UTC. Verified omitted, zero, owned and foreign MCP IDs. | Reporting only. No live data or Redis calls. Removed the disposable container. Phase 8 remains open. |
| 8 | Removed obsolete directories, the unused authentication factory, redundant key hashing and unused exports. Updated both READMEs. Reproduced unreachable Health and mcp links. Alias checks and new claims now reserve health and mcp case-insensitively across HTTP, guest generation and MCP. Existing records are unchanged. | Node 24.24.0 started index.js from server/ with disposable PostgreSQL 17 fixture tables and Redis 8 JSON. Passed 77 HTTP requests including auth, refresh cookies, reset HTML, scopes, aliases, conversion with a click, redirects, all dashboard views and four MCP tools. Rendered three HTML/text email pairs with inline logo. Matched 30 client API calls to mounted routes. Verified five Drizzle exports, all 66 JS files reachable, unused-variable lint, git diff --check, status and untracked files. No backend tests or temporary artifacts remain. Client, models and deployment files unchanged. | Mocked SMTP delivery and Google profile lookup. Used Windows Node 24, no Docker image build or live rollout. Existing shadowed aliases still require a rename. Earlier operational limitations still apply. Removed both containers. |
| 9 | Fixed all six review findings and the inherited signup and refresh races. No schema, client, environment variable or deployment changes. | Node 24.24.0, PostgreSQL 17 fixtures and Redis 8 JSON passed 77 HTTP checks and three email template pairs. Matched 30 client calls and 66 reachable JS files. Confirmed legacy permanent priority, ten creations during a three-second Redis pause (four connections held, no pool queue), 410 on a fresh process after offline disable, a delayed click after cross-account code reuse, legacy deadline preservation, cleanup failure with 200 and recovery, whitespace reset, concurrent registration 201/409, parallel refresh, logout, revocation, late reuse and independent sessions. | SMTP and Google mocked. No production, multi-instance or Docker image rollout checks. Cache starts cold after restart. Guest redirects check PostgreSQL on cache misses. Redis-dependent writes can still wait. Late visits without a matching receipt are discarded. No permanent test files. |
