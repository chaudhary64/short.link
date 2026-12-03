import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import {
  applyTheme,
  readPreference,
  resolvePreference,
  STORAGE_KEY,
} from "./theme";

const ThemeContext = createContext(null);

/* Scoped to the app (see components/app/AppTheme.jsx), because the app is the
   only surface that offers a theme switch — the account menu and Settings. The
   public pages never mount this: they are light-only, and the pre-paint script
   in index.html has already set the palette before React runs.

   There is no forceLight here any more. It existed to fight this provider on
   public routes, and the fight produced a dark frame on every navigation. */
export const ThemeProvider = ({ children }) => {
  const [preference, setPreference] = useState(readPreference);
  const [resolved, setResolved] = useState(() =>
    resolvePreference(readPreference()),
  );

  useLayoutEffect(() => {
    applyTheme(resolved);
  }, [resolved]);

  useEffect(() => {
    if (preference !== "system") return;
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setResolved(query.matches ? "dark" : "light");
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [preference]);

  const setTheme = useCallback((next) => {
    const value =
      next === "light" || next === "dark" || next === "system"
        ? next
        : "system";
    setPreference(value);
    setResolved(resolvePreference(value));
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
      /* storage can be unavailable; the session still switches */
    }
  }, []);

  const toggle = useCallback(() => {
    setTheme(resolved === "dark" ? "light" : "dark");
  }, [resolved, setTheme]);

  const value = useMemo(
    () => ({ preference, resolved, setTheme, toggle }),
    [preference, resolved, setTheme, toggle],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within <ThemeProvider>.");
  return ctx;
};
