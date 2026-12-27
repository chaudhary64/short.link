import { useEffect, useState } from "react";
import { NavLink, Outlet, Link, useLocation } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  LuChartLine,
  LuLayoutGrid,
  LuLink2,
  LuMenu,
  LuMoon,
  LuSettings,
  LuSun,
  LuX,
} from "react-icons/lu";
import { SiModelcontextprotocol } from "react-icons/si";
import Logo from "../ui/Logo";
import AccountMenu from "./AccountMenu";
import { getAllLinks } from "../../api/links";
import { useAuthToken } from "../../features/auth/useAuthActions";
import { useTheme } from "../../features/theme/ThemeProvider";
import { POLL_INTERVAL_MS, REFETCH_ON_WINDOW_FOCUS } from "../../config/polling";

const NAV = [
  { to: "/dashboard", label: "Overview", icon: LuLayoutGrid, end: true },
  { to: "/links", label: "Links", icon: LuLink2, count: true },
  { to: "/analytics", label: "Analytics", icon: LuChartLine },
  { to: "/mcp-guide", label: "MCP Guide", icon: SiModelcontextprotocol },
];

const CRUMBS = {
  "/dashboard": "Overview",
  "/links": "Links",
  "/analytics": "Analytics",
  "/mcp-guide": "MCP Guide",
  "/settings": "Settings",
};

const AppShell = () => {
  const location = useLocation();
  const accessToken = useAuthToken();
  const [navOpen, setNavOpen] = useState(false);

  const { resolved: theme, setTheme } = useTheme();

  const { data } = useQuery({
    queryKey: ["LINKS_INFO"],
    queryFn: getAllLinks,
    enabled: !!accessToken,
    staleTime: POLL_INTERVAL_MS,
    refetchInterval: POLL_INTERVAL_MS,
    refetchOnWindowFocus: REFETCH_ON_WINDOW_FOCUS,
  });

  const linkCount = data?.data?.links?.length ?? null;
  const pageLabel = CRUMBS[location.pathname] ?? "Workspace";

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setNavOpen(false);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [location.pathname]);

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (event) => {
      if (event.key === "Escape") setNavOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [navOpen]);

  return (
    <div className="app-shell min-h-dvh" data-nav={navOpen ? "open" : "closed"}>
      <div className="shell">
        <aside className="shell-side" aria-label="Workspace">
          <div className="side-head">
            <Link to="/dashboard" className="side-brand" onClick={() => setNavOpen(false)}>
              <span className="side-brand-mark"><Logo /></span>
              short.link
            </Link>
            <button type="button" className="side-close" aria-label="Close navigation"
              onClick={() => setNavOpen(false)}>
              <LuX />
            </button>
          </div>

          <nav className="side-nav" aria-label="Workspace">
            <span className="side-group">Workspace</span>
            {NAV.map(({ to, label, icon: Icon, end, count }) => (
              <NavLink key={to} to={to} end={end} className="side-link"
                title={label} aria-label={label} onClick={() => setNavOpen(false)}>
                <Icon className="icon" aria-hidden />
                <span>{label}</span>
                {count && linkCount != null && (
                  <span className="side-count">{linkCount}</span>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="side-foot">
            <NavLink to="/settings" className="side-link" aria-label="Settings"
              title="Settings" onClick={() => setNavOpen(false)}>
              <LuSettings className="icon" aria-hidden />
              <span>Settings</span>
            </NavLink>
            <button type="button" className="side-link side-theme"
              role="switch" aria-checked={theme === "dark"} aria-label="Dark mode"
              title="Dark mode" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
              {theme === "dark" ? <LuMoon className="icon" /> : <LuSun className="icon" />}
              <span>Dark mode</span>
              <span className="side-switch" aria-hidden />
            </button>
            <AccountMenu />
          </div>
        </aside>

        {navOpen && (
          <div
            className="side-scrim"
            aria-hidden="true"
            onClick={() => setNavOpen(false)}
          />
        )}

        <div className="shell-body">
          <header className="topbar">
            <Link to="/dashboard" className="topbar-logo side-brand-mark" aria-label="short.link overview">
              <Logo />
            </Link>
            <nav className="topbar-crumb" aria-label="Breadcrumb">
              <span>Workspace</span>
              <span aria-hidden>/</span>
              <strong aria-current="page">{pageLabel}</strong>
            </nav>

            <div className="topbar-spacer" />

            <button
              type="button"
              className="topbar-burger"
              onClick={() => setNavOpen((open) => !open)}
              aria-label={navOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={navOpen}
            >
              {navOpen ? (
                <LuX className="w-4 h-4" />
              ) : (
                <LuMenu className="w-4 h-4" />
              )}
            </button>

          </header>

          <main className="min-w-0">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};

export default AppShell;
