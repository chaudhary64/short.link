import { isAppPath } from "./routes";
import { useLayoutEffect } from "react";
import { applyTheme, themeForPath } from "./theme";

/* Keeps <html> in step with the route without needing the provider.

   Layout is mounted for the whole session and never leaves the tree during
   navigation, so this is the one place that can set the palette before the next
   route paints — including the frames spent suspending while a chunk or the
   session resolves. Public routes get light, the app gets the saved choice. */
export const useRouteTheme = (pathname) => {
  useLayoutEffect(() => {
    applyTheme(themeForPath(pathname), isAppPath(pathname));
  }, [pathname]);
};
