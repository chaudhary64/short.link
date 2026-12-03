import { Outlet } from "react-router";
import { ThemeProvider } from "../../features/theme/ThemeProvider";

/* The app is the only surface that switches theme: the account menu and the
   Settings screen expose it, and UserPrefs writes it to localStorage. The
   marketing pages, the auth screens and the error surface are light-only and
   render outside this provider — no context, no force-light hack, no dark frame
   when the provider is not there.

   Mounted below ProtectedRoute, so a guest never pays for it. */
const AppTheme = () => (
  <ThemeProvider>
    <Outlet />
  </ThemeProvider>
);

export default AppTheme;
