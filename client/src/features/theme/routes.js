/* Which routes are "the app" — the only ones that keep the visitor's
   light/dark choice. Everything else (landing, 404, auth screens, the error
   surface) is light-only.

   One rule, three consumers: the pre-paint script in index.html (which cannot
   import it, so it mirrors the regex), ThemeProvider's initial guess, and
   Layout's per-navigation sync. Change it here, change index.html too. */
export const APP_ROUTE = /^\/(dashboard|links|analytics|settings)(\/|$)/;

export const isAppPath = (pathname) => APP_ROUTE.test(pathname || "/");
