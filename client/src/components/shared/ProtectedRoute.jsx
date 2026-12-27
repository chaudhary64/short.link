import { useEffect } from "react";
import { useStore } from "react-redux";
import { Outlet, useLocation, useNavigate } from "react-router";
import { useAuthToken } from "../../features/auth/useAuthActions";

const ProtectedRoute = () => {
  const isAuthenticated = useAuthToken();
  const location = useLocation();

  const navigate = useNavigate();
  const store = useStore();

  useEffect(() => {
    // AuthGate restores a valid cookie in a layout effect. Recheck the store
    // after that effect before redirecting a direct visit to a protected URL.
    if (!isAuthenticated && !store.getState().auth.accessToken) {
      navigate("/login", { state: { from: location }, replace: true });
    }
  }, [isAuthenticated, location, navigate, store]);

  return isAuthenticated ? <Outlet /> : null;
};

export default ProtectedRoute;
