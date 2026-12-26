import { Link } from "react-router";
import { LuArrowRight, LuCheck, LuClock3, LuLayoutDashboard, LuUserRound } from "react-icons/lu";
import Reveal from "./Reveal";
import { STAGGER } from "./motion";

function GuestIllustration() {
  return (
    <div
      className="l-guest"
      role="img"
      aria-label="Example of short.link/x7k2 moving from a 24-hour guest link to a saved dashboard link with the same address."
    >
      <img src="/examples/guest-link.webp" alt="" width="1536" height="1024" loading="lazy" />
      <Reveal as="div" className="l-guest-card">
        <span><LuUserRound />Guest link</span>
        <strong>short.link/x7k2</strong>
        <span><LuClock3 />Expires in 24 hours</span>
      </Reveal>
      <svg className="l-guest-arrow" viewBox="0 0 600 400" fill="none" aria-hidden="true">
        <path d="M211 177C217 213 295 229 307 198C319 166 259 174 292 206Q311 218 350 226" />
        <path d="M340 214L352 226L337 233" />
      </svg>
      <Reveal as="div" className="l-guest-card l-guest-saved" delay={STAGGER * 2000}>
        <span><LuLayoutDashboard />Dashboard</span>
        <strong>short.link/x7k2</strong>
        <span><LuCheck />Saved to your account</span>
      </Reveal>
    </div>
  );
}

export default function StepsSection({ isAuthenticated }) {
  return (
    <section className="l-section l-section--hair" id="steps" aria-labelledby="steps-title">
      <div className="l-wrap l-steps-grid">
        <div className="l-steps-copy">
          <Reveal
            id="steps-title"
            className="l-h2"
            text={"Try it as a guest.\nKeep your link."}
          />
          <p className="l-lead">
            Create one guest link per browser and share it without signing up.
          </p>
          <p className="l-lead">
            Sign up or sign in from the same browser within 24&nbsp;hours to keep your link and its click history.
          </p>
        </div>
        <GuestIllustration />
        <div className="l-steps-actions">
          {isAuthenticated ? (
            <Link className="l-btn" to="/dashboard">
              Open dashboard <LuArrowRight size={16} aria-hidden />
            </Link>
          ) : (
            <>
              <Link className="l-btn" to="/signup">
                Create a free account <LuArrowRight size={16} aria-hidden />
              </Link>
              <Link className="l-text-link" to="/login">Sign in</Link>
              <p>No credit card or monthly link limit.</p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
