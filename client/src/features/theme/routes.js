/* Which routes are "the app" — the only ones that keep the visitor's
   light/dark choice. Everything else (landing, 404, auth screens, the error
   surface) is light-only.

   Keep this in sync with the pre-paint script in index.html.
   Match the app's leaf routes only so unknown subpaths stay light. */
const APP_ROUTE = /^\/(dashboard|links|analytics|mcp-guide|settings)\/*$/i;

export const isAppPath = (pathname) => APP_ROUTE.test(pathname || "/");
