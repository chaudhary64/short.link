import { lazy } from "react";

export const Dashboard = lazy(() => import("../pages/Dashboard"));
export const Links = lazy(() => import("../pages/Links"));
export const Analytics = lazy(() => import("../pages/Analytics"));
export const McpGuide = lazy(() => import("../pages/McpGuide"));
export const Settings = lazy(() => import("../pages/Settings"));
export const Login = lazy(() => import("../pages/Login"));
export const Signup = lazy(() => import("../pages/Signup"));
export const Verify = lazy(() => import("../pages/Verify"));
export const ForgotPassword = lazy(() => import("../pages/ForgotPassword"));
export const NotFound = lazy(() => import("../pages/NotFound"));

// Marketing surface. Keeping these lazy is what stops marketing.css (the
// ~1900-line landing stylesheet) from being pulled into the main CSS bundle.
// Do not convert them back to static imports: marketing.css would be hoisted
// into the entry stylesheet and the dashboard would download it for nothing.
export const MarketingLayout = lazy(
  () => import("../components/shared/MarketingLayout"),
);
export const Home = lazy(() => import("../pages/Home"));
