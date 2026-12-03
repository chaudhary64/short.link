import { useLayoutEffect } from "react";
import { useTheme } from "./ThemeProvider";

/* Public routes are always light; the app keeps the visitor's choice.

   This deliberately has NO cleanup. It used to run `setForceLight(false)` on
   unmount, which fired the moment the marketing or auth layout left the tree —
   before the next route's chunk had loaded. The provider then fell back to the
   stored/system theme, so a dark OS got a dark empty frame for the length of a
   chunk download (~350ms measured) on every move from a public page to another
   public page.

   The owner is now Layout, which is mounted for the whole session and never
   leaves the tree during navigation, so the value is set once per route change
   and nothing has to be handed back. */
export const useForceLightTheme = (force = true) => {
  const { setForceLight } = useTheme();

  useLayoutEffect(() => {
    setForceLight(force);
  }, [force, setForceLight]);
};
