import { TooltipProvider } from "@radix-ui/react-tooltip";
import { createRoot } from "react-dom/client";
import { Suspense } from "react";
import "./index.css";
import { RouterProvider } from "react-router";
import { MotionConfig } from "motion/react";
import router from "./router/router.jsx";
import { Provider } from "react-redux";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { store } from "./store/store.js";
import { ToastProvider } from "./features/toast/useToast.jsx";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { Analytics } from "@vercel/analytics/react";

const queryClient = new QueryClient();

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const root = createRoot(document.getElementById("root"));

root.render(
  <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <MotionConfig reducedMotion="user">
            {/* Route chunks are small; an empty frame for the frame or two it
                  takes to resolve is quieter than a boot screen. */}
            <Suspense fallback={null}>
              <TooltipProvider delayDuration={300}>
                <RouterProvider router={router} />
              </TooltipProvider>
            </Suspense>
            <Analytics />
          </MotionConfig>
        </ToastProvider>
      </QueryClientProvider>
    </Provider>
  </GoogleOAuthProvider>,
);
