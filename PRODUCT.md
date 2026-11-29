# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: creators and small teams who share links in bios, newsletters, menus, campaigns, printed posters and packaging. They need a link that still works after it has been printed or posted elsewhere, and they want to know whether anyone clicked it.

Secondary: developers and automation users who create links and read analytics through scoped API keys or the MCP endpoint. They are a bonus audience, not the page's headline.

## Product Purpose

short.link shortens a URL, redirects it in a single hop, and records who clicked — without an account being required to try it. It exists so a link can be printed, posted and reposted once and stay useful afterwards: the short code is decoupled from where it points, so the destination can change without the shared link changing.

The landing page's success action is **creating an account**. The anonymous shortener exists to prove the product in one interaction, not to be the end state.

## Positioning

The code outlives the destination. A link that has been printed on a menu or a poster can be repointed later without reprinting, because the short code is stored separately from its target. A guest link also converts into an account link with the same code and the same click history, so trying the product first costs nothing.

## Operating Context

- Links are shared in bios, emails, newsletters, menus, posters, packaging and campaigns; QR codes are scanned from print.
- Per-link analytics are read in a dashboard over an arbitrary date range.
- A first-time visitor can shorten one URL with no account; that guest link lives in the browser for 24 hours.
- Signing up in the same browser converts the live guest link into a permanent account link.
- Automation runs through scoped API keys (`read` / `write`) or the `/mcp` endpoint, exposing `create_short_link`, `list_links`, `get_analytics` and `update_destination`.

## Capabilities and Constraints

- Redirect: a single **302** over HTTPS, no interstitial. Live links are cached in Redis (`link:{code}`, TTL 86400s) on create, update and first hit, so repeat clicks resolve from cache.
- Guest links: exactly one per browser, TTL `60*60*24` seconds. Identity is a 16-character hash of `IP:UA`; a guest link is converted on signup, verify or login, migrating its clicks.
- Accounts: links do not expire; enable/disable/delete per link; destination is editable without changing the code. The database enforces one link per destination per user (`unique(user_id, url_hash)`) — an account can hold any number of links, but not two pointing at the same URL.
- Custom codes: 1–21 characters, `[a-zA-Z0-9_-]`.
- QR: PNG rendered client-side from canvas (`toDataURL`) for every link in the account.
- Analytics: clicks, unique visitors (`count(distinct visitor_hash)`, salted IP hash), country, city, device, browser and OS; arbitrary `from`/`to` dates; no sampling. Logging happens off the redirect path.
- No billing exists in the codebase: no Stripe, no plans, no subscription or paid tier. "Free" is the current product, not a trial.
- Deployment is split: React SPA on Vercel, Express + PostgreSQL + Redis on a VPS; production auth cookies require TLS.

## Brand Commitments

- Name: **short.link** (wordmark plus a mark).
- Voice: plain and factual. Claims are verifiable in the product; marketing may not imply adoption, pricing or performance that does not exist.

## Evidence on Hand

None. There are no testimonials, customer logos, press mentions or usage metrics. The analytics and link numbers shown on the landing page are explicitly labelled sample data ("Analytics preview · sample link") and must stay labelled.

Future work must not fabricate social proof, customer names, benchmarks or pricing.

## Product Principles

1. **The link outlives what it was printed on.** Repointing never changes the code; anything already shared keeps working.
2. **Try before an account.** One guest link, no card, 24 hours — and the work carries into the account instead of being thrown away.
3. **Every claim is checkable in the product.** No invented customers, numbers or performance figures, on the page or in the copy.
4. **Measurement never slows the redirect.** Analytics are recorded off the request path and are complete, not sampled.
5. **Free means free.** No card, no monthly cap; the page must not imply a tier that does not exist.
