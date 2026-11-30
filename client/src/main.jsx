import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Suspense } from "react";
import "./index.css";
import "./styles/tokens.css";
import "./design.css";
import "./styles/app.css";
import "./styles/auth.css";
import { RouterProvider } from "react-router";
import { MotionConfig } from "motion/react";
import router from "./router/router.jsx";
import DelayedLoading from "./components/ui/DelayedLoading.jsx";
import { Provider } from "react-redux";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { store } from "./store/store.js";
import { ToastProvider } from "./features/toast/useToast.jsx";
import { ThemeProvider } from "./features/theme/ThemeProvider.jsx";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { Analytics } from "@vercel/analytics/react";

const queryClient = new QueryClient();

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const root = createRoot(document.getElementById("root"));

try {
  flushSync(() => {
    root.render(
      <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
        <Provider store={store}>
          <QueryClientProvider client={queryClient}>
            <ThemeProvider>
              <ToastProvider>
                <MotionConfig reducedMotion="user">
                  <Suspense fallback={<DelayedLoading />}>
                    <RouterProvider router={router} />
                  </Suspense>
                  <Analytics />
                </MotionConfig>
              </ToastProvider>
            </ThemeProvider>
          </QueryClientProvider>
        </Provider>
      </GoogleOAuthProvider>,
    );
  });
} finally {
  document.getElementById("boot-loader")?.remove();
}
