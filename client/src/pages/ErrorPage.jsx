import { Link } from "react-router";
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
    applyTheme("light", false);
  }, []);

  return (
    <div className="err-shell">
      <Link to="/" className="m-brand err-brand" aria-label="short.link — home">
        <Logo className="m-brand-logo" />
        short.link
      </Link>

      <div className="err-wrap">
        <div role="alert">
          <p className="m-eyebrow">Unexpected error</p>
          <h1 className="err-title">We couldn’t open this page</h1>
          <p className="err-body">
            Reload the page to try again. If it still won’t open, go back to the home page.
          </p>
        </div>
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
