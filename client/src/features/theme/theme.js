/* Theme primitives — no React in here.

   The theme is a property of the document, not of a component tree: the pre-paint
   script in index.html resolves it before React runs, and the app's toggle writes
   the same two values to <html>. Keeping the logic (read, resolve, apply) in one
   plain module is what lets the providers stay out of pages that never switch
   theme, and lets the error surface claim the light palette with no provider at
   all — an errorElement may render after the app tree has already unmounted. */
import { isAppPath } from "./routes";

export const STORAGE_KEY = "shortlink-theme";

const systemPrefersDark = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-color-scheme: dark)").matches;

export const readPreference = () => {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" || value === "system"
      ? value
      : "system";
  } catch {
    return "system";
  }
};

export const resolvePreference = (preference) =>
  preference === "system"
    ? systemPrefersDark()
      ? "dark"
      : "light"
    : preference;

/* What <html> should say for a given route: the saved choice inside the app,
   always light everywhere else (landing, 404, auth screens, error surface). */
export const themeForPath = (pathname) =>
  isAppPath(pathname) ? resolvePreference(readPreference()) : "light";

export const applyTheme = (resolved, inApp = true) => {
  const root = document.documentElement;
  root.toggleAttribute("data-app", inApp);
  root.setAttribute("data-theme", resolved);
  root.style.colorScheme = resolved;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = getComputedStyle(root).backgroundColor;
};
