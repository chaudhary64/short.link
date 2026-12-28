import refreshToken from "../../api/refresh";
import { useLayoutEffect } from "react";
import { useAuthActions } from "./useAuthActions";
import { store } from "../../store/store";
import { useUserActions } from "../user/useUserActions";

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

export const sessionQuery = {
  queryKey: ["REFRESH_TOKEN"],
  queryFn: readSession,
  retry: false,
  refetchOnWindowFocus: false,
  staleTime: 14 * 60 * 1000,
};

export function useRestoreSession(data) {
  const { setAccessToken, logout } = useAuthActions();
  const { setUserInfo, removeUserInfo } = useUserActions();

  useLayoutEffect(() => {
    // A login or token rotation may have superseded the cached session.
    if (!data || store.getState().auth.accessToken) return;

    if (data.status === 200 && data.data) {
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

    logout();
    removeUserInfo();
  }, [data, setAccessToken, setUserInfo, logout, removeUserInfo]);
}
