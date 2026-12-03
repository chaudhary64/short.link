import { useSuspenseQuery } from "@tanstack/react-query";
import { Outlet } from "react-router";
import refreshToken from "../../api/refresh";
import { useLayoutEffect } from "react";
import { useAuthActions } from "../../features/auth/useAuthActions";
import { store } from "../../store/store";
import { useUserActions } from "../../features/user/useUserActions";

/* Every outcome resolves. A 401 is a normal answer here ("no session"), not an
   error: letting it throw would send the guest to the error boundary instead of
   the sign-in form. */
const readSession = async () => {
  try {
    return await refreshToken();
  } catch (error) {
    return { status: error?.response?.status ?? 0, data: null };
  }
};

/* Resolves the cookie session before any route that depends on knowing whether
   you are signed in renders.

   It SUSPENDS — it does not render nothing. The router runs navigations in a
   transition, so a suspended read keeps the previous screen on screen until the
   answer arrives. Returning null here is what made landing -> /login blink to an
   empty page for the length of the round-trip (~350ms measured): the old tree
   was already unmounted and the new one had nothing to paint.

   Only the app and the auth screens sit behind this gate. Marketing routes
   deliberately sit outside it: a public visitor has no session to restore. */
const AuthGate = () => {
  const { setAccessToken, logout } = useAuthActions();
  const { setUserInfo, removeUserInfo } = useUserActions();

  const { data } = useSuspenseQuery({
    queryKey: ["REFRESH_TOKEN"],
    queryFn: readSession,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 14 * 60 * 1000,
  });

  useLayoutEffect(() => {
    if (data?.status === 200 && data.data) {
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
      return;
    }

    if (!store.getState().auth.accessToken) {
      logout();
      removeUserInfo();
    }
  }, [data, setAccessToken, setUserInfo, logout, removeUserInfo]);

  return <Outlet />;
};

export default AuthGate;
