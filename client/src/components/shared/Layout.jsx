import { Outlet, useLocation } from "react-router";
import KeyboardShortcuts from "./KeyboardShortcuts";
import ScrollToTop from "./ScrollToTop";
import { useRouteTheme } from "../../features/theme/useRouteTheme";

/* The one place every route is mounted. It holds no gate of its own: the
   session check lives in AuthGate, which only wraps the routes that need it,
   so the marketing page paints without waiting on an auth round-trip.

   It also owns the document theme for the whole session. The app adds a
   provider inside itself (see AppTheme) for the switch, but the palette on
   <html> is set here — one owner, before paint, on every route change. */
const Layout = () => {
  const { pathname } = useLocation();
  useRouteTheme(pathname);

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)]">
      <ScrollToTop />
      <KeyboardShortcuts />
      <Outlet />
    </div>
  );
};

export default Layout;
