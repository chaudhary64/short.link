const clean = (value = "") => value.trim().replace(/\/+$/, "");

/**
 * Base URL for API requests.
 *
 * Left empty in development so requests stay same-origin and the Vite dev
 * server proxies them to the real backend (see `server.proxy` in
 * vite.config.js). The deployed API only advertises CORS for its own app
 * origins, so calling it directly from a different localhost port is blocked.
 *
 * In a production build this must be the absolute API origin. Short links
 * resolve on that same origin, so they are built from it too.
 */
export const API_BASE_URL = clean(import.meta.env.VITE_API_BASE_URL);

// Vite proxies /api only. A copied link needs the redirect server's origin
// even when the development client makes same-origin API requests.
const shortLinkBase = API_BASE_URL || (import.meta.env.DEV
  ? clean(import.meta.env.VITE_PROXY_TARGET || "http://localhost:3000")
  : "");

/** Hostname shown in front of a code, e.g. `short.link` in `short.link/abc`. */
export const SHORTLINK_HOST = shortLinkBase.replace(/^https?:\/\//, "");

/** Full shareable URL for a short code. */
export const shortLinkUrl = (code = "") =>
  `${shortLinkBase}/${String(code).replace(/^\/+/, "")}`;
