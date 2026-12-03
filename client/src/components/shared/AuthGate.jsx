import { useQuery } from "@tanstack/react-query";
import { Outlet } from "react-router";
import refreshToken from "../../api/refresh";
import { useLayoutEffect, useState } from "react";
import { useAuthActions } from "../../features/auth/useAuthActions";
import { store } from "../../store/store";
import { useUserActions } from "../../features/user/useUserActions";

/* Resolves the cookie session before any route that depends on knowing
   whether you are signed in renders.

   It renders nothing while the check is in flight — no splash, no spinner.
   The wait is a short round-trip and the page background is already painted,
   so an empty frame reads as the page settling rather than as an app booting.

   Only the app and the auth screens sit behind this gate. Marketing routes
   deliberately sit outside it: a public visitor has no session to restore. */
const AuthGate = () => {
  const { setAccessToken, logout } = useAuthActions();
  const { setUserInfo, removeUserInfo } = useUserActions();
  const [authReady, setAuthReady] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["REFRESH_TOKEN"],
    queryFn: refreshToken,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 14 * 60 * 1000,
  });

  useLayoutEffect(() => {
    if (data?.status === 200) {
      setAccessToken(data.data.accessToken);

      const userInfo = {
        name: data.data.user.name,
        email: data.data.user.email,
        created_at: data.data.user.created_at,
        gender: data.data.user.gender,
        password_changed_at: data.data.user.password_changed_at,
        has_password: data.data.user.has_password,
        has_google: data.data.user.has_google ?? false,
      };

      setUserInfo(userInfo);
      /* eslint-disable react-hooks/set-state-in-effect */
      setAuthReady(true);
      /* eslint-enable react-hooks/set-state-in-effect */
      return;
    }

    if (isError) {
      if (!store.getState().auth.accessToken) {
        logout();
        removeUserInfo();
      }
      setAuthReady(true);
    }
  }, [data, isError, setAccessToken, setUserInfo, logout, removeUserInfo]);

  if (isLoading || !authReady) {
    return null;
  }

  return <Outlet />;
};

export default AuthGate;
