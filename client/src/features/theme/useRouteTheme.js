import { isAppPath } from "./routes";
import { useLayoutEffect } from "react";
import { applyTheme, readPreference, resolvePreference } from "./theme";

/* Keeps <html> in step with the route without needing the provider.

   Layout is mounted for the whole session and never leaves the tree during
   navigation, so this is the one place that can set the palette before the next
   route paints — including the frames spent suspending while a chunk or the
   session resolves. Public routes get light, the app gets the saved choice. */
export const useRouteTheme = (pathname) => {
  const inApp = isAppPath(pathname);
  // Within the app, keep the provider's live choice even if storage failed.
  useLayoutEffect(() => {
    applyTheme(inApp ? resolvePreference(readPreference()) : "light", inApp);
  }, [inApp]);
};
