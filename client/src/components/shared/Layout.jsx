import { Outlet } from "react-router";
import KeyboardShortcuts from "./KeyboardShortcuts";
import ScrollToTop from "./ScrollToTop";

/* The one place every route is mounted. It holds no gate of its own: the
   session check lives in AuthGate, which only wraps the routes that need it,
   so the marketing page paints without waiting on an auth round-trip. */
const Layout = () => {
  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)]">
      <ScrollToTop />
      <KeyboardShortcuts />
      <Outlet />
    </div>
  );
};

export default Layout;
