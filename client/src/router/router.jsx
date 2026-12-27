import { createBrowserRouter } from "react-router";
import Layout from "../components/shared/Layout";
import AuthLayout from "../components/shared/AuthLayout";
import AppShell from "../components/app/AppShell";
import AppTheme from "../components/app/AppTheme";
import AuthGate from "../components/shared/AuthGate";
import ProtectedRoute from "../components/shared/ProtectedRoute";
import GuestRoute from "../components/shared/GuestRoute";
import ErrorPage from "../pages/ErrorPage";
import {
  Dashboard,
  Links,
  Analytics,
  McpGuide,
  Settings,
  Login,
  Signup,
  Verify,
  ForgotPassword,
  NotFound,
  MarketingLayout,
  Home,
} from "./lazyPages";

const router = createBrowserRouter([
  {
    path: "/",
    Component: Layout,
    errorElement: <ErrorPage />,
    children: [
      {
        // Marketing routes are lazy so marketing.css ships in its own chunk
        // instead of the entry stylesheet. They also sit outside AuthGate: a
        // public visitor has no session to restore, so the landing page paints
        // without waiting on an auth round-trip.
        Component: MarketingLayout,
        children: [
          {
            index: true,
            Component: Home,
          },
          {
            path: "*",
            Component: NotFound,
          },
        ],
      },
      {
        // Everything below needs to know whether a session already exists:
        // auth screens to redirect signed-in visitors away, the app to decide
        // between rendering and the sign-in redirect.
        Component: AuthGate,
        children: [
          {
            Component: AuthLayout,
            children: [
              {
                Component: GuestRoute,
                children: [
                  {
                    path: "login",
                    Component: Login,
                  },
                  {
                    path: "signup",
                    Component: Signup,
                  },
                  {
                    path: "verify",
                    Component: Verify,
                  },
                ],
              },
              {
                path: "forgot-password",
                Component: ForgotPassword,
              },
            ],
          },
          {
            Component: ProtectedRoute,
            children: [
              {
                // ThemeProvider lives here, not at the root: the switch exists
                // only in the app, and a guest never pays for it.
                Component: AppTheme,
                children: [
                  {
                    Component: AppShell,
                    children: [
                      {
                        path: "dashboard",
                        Component: Dashboard,
                      },
                      {
                        path: "links",
                        Component: Links,
                      },
                      {
                        path: "analytics",
                        Component: Analytics,
                      },
                      {
                        path: "mcp-guide",
                        Component: McpGuide,
                      },
                      {
                        path: "settings",
                        Component: Settings,
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
]);

export default router;
