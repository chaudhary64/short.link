import { useSuspenseQuery } from "@tanstack/react-query";
import { Outlet } from "react-router";
import { sessionQuery, useRestoreSession } from "../../features/auth/useRestoreSession";

// Wait for the cookie check before protected and guest routes decide to redirect.
const AuthGate = () => {
  const { data } = useSuspenseQuery(sessionQuery);
  useRestoreSession(data);

  return <Outlet />;
};

export default AuthGate;
