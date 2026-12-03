import { Link, useRouteError } from "react-router";
import { useLayoutEffect } from "react";
import { applyTheme } from "../features/theme/theme";
import "../styles/errors.css";
import Logo from "../components/ui/Logo";

const ErrorPage = () => {
  /* An errorElement replaces the route subtree, so Layout — the usual owner of
     the theme — is gone, and the crashing route may have been the app (dark).
     The error surface is public and light-only, so it claims the palette
     itself, with the plain module and no provider to mount. */
  useLayoutEffect(() => {
    applyTheme("light");
  }, []);

  const error = useRouteError();
  const message =
    error instanceof Error
      ? error.message
      : "Something went wrong on this page.";

  return (
    <div className="err-shell">
      <Link to="/" className="m-brand err-brand" aria-label="short.link — home">
        <Logo className="m-brand-logo" />
        short.link
      </Link>

      <div className="err-wrap">
        <p className="m-eyebrow">Unexpected error</p>
        <p className="err-code" aria-hidden>
          !
        </p>
        <h1 className="err-title">This page hit a problem.</h1>
        <p className="err-body">
          {message} Reloading usually clears it; if it keeps happening, the
          dashboard and your links are still available.
        </p>
        <div className="err-actions">
          <button
            type="button"
            className="m-btn"
            onClick={() => window.location.reload()}
          >
            Reload page
          </button>
          <Link to="/" className="m-btn m-btn-ghost">
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ErrorPage;
