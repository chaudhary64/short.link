import { Link } from "react-router";
import { useAuthToken } from "../features/auth/useAuthActions";
import "../styles/errors.css";

const NotFound = () => {
  const isAuthenticated = Boolean(useAuthToken());

  return (
    <div className="err-wrap">
      <div className="err-postcard" aria-hidden="true">
        <img
          src="/examples/alpine-stamp.webp"
          alt=""
          width="420"
          height="280"
        />
        <span>404</span>
      </div>
      <p className="m-eyebrow">Error 404</p>
      <h1 className="err-title">Page not found</h1>
      <p className="err-body">
        Check the spelling of the address. If you followed a shared link, ask
        the sender for a new one.
      </p>
      <div className="err-actions">
        <Link to="/" className="m-btn">
          Go home
        </Link>
        {isAuthenticated ? (
          <Link to="/dashboard" className="m-btn m-btn-ghost">
            Open dashboard
          </Link>
        ) : (
          <Link to="/login" className="m-btn m-btn-ghost">
            Sign in
          </Link>
        )}
      </div>
    </div>
  );
};

export default NotFound;
