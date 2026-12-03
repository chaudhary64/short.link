import { Outlet, useLocation } from "react-router";
import KeyboardShortcuts from "./KeyboardShortcuts";
import ScrollToTop from "./ScrollToTop";
import { useForceLightTheme } from "../../features/theme/useForceLightTheme";
import { isAppPath } from "../../features/theme/routes";

/* The one place every route is mounted. It holds no gate of its own: the
   session check lives in AuthGate, which only wraps the routes that need it,
   so the marketing page paints without waiting on an auth round-trip. */
const Layout = () => {
  const { pathname } = useLocation();
  /* Public routes are light-only; the app keeps the saved theme. Layout is the
     one component that stays mounted across navigations, so it is the only
     place that can set this before the next route paints — a per-layout effect
     left the empty frame between chunks on the wrong theme. */
  useForceLightTheme(!isAppPath(pathname));

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)]">
      <ScrollToTop />
      <KeyboardShortcuts />
      <Outlet />
    </div>
  );
};

export default Layout;
