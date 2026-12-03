import { Link } from "react-router";
import { LuArrowUp } from "react-icons/lu";
import { currentYear } from "../../utils/format";
import { scrollToTop } from "../marketing/scroll";
import Logo from "../ui/Logo";

/* Five, four and three links: grouped by what the reader is trying to do,
   not by which route happens to exist. */
const columns = [
  {
    heading: "Product",
    links: [
      // These mirror the landing page order: hero, pinned steps, analytics,
      // print, FAQ.
      { label: "Try it", to: "/#shorten" },
      { label: "How it works", to: "/#steps" },
      { label: "Analytics preview", to: "/#analytics" },
      { label: "Print & QR", to: "/#print" },
      { label: "FAQ", to: "/#faq" },
    ],
  },
  {
    heading: "Account",
    links: [
      { label: "Sign up", to: "/signup" },
      { label: "Sign in", to: "/login" },
      { label: "Forgot password", to: "/forgot-password" },
      { label: "Settings", to: "/settings" },
    ],
  },
  {
    heading: "App",
    links: [
      { label: "Home", to: "/" },
      { label: "Dashboard", to: "/dashboard" },
      { label: "Analytics", to: "/analytics" },
    ],
  },
];

const Footer = () => {
  return (
    <footer className="g-foot">
      {/* The page's own 1240px column, so the wordmark starts on the same x as
          every heading above it. */}
      <div className="l-wrap">
        <div className="g-foot-main">
          <div className="g-foot-brand">
            <Link
              to="/"
              className="g-foot-wordmark"
              aria-label="short.link — home"
            >
              <Logo className="g-foot-logo" />
              <span>short.link</span>
            </Link>
            <p className="g-foot-tag">
              <span>Fast, trackable, free.</span>
              <span>Every link keeps its own numbers.</span>
            </p>
          </div>

          <nav className="g-foot-cols" aria-label="Footer">
            {columns.map((col) => (
              <div key={col.heading} className="g-foot-col">
                <p className="g-foot-col-head">{col.heading.toUpperCase()}</p>
                {col.links.map((link) => (
                  <Link key={link.to} to={link.to} className="g-foot-link">
                    {link.label}
                  </Link>
                ))}
              </div>
            ))}
          </nav>
        </div>

        <div className="g-foot-bar">
          <p className="g-foot-copy">
            © {currentYear()} short.link · All rights reserved
          </p>
          <button type="button" onClick={scrollToTop} className="g-foot-top">
            Back to top
            <LuArrowUp className="w-3.5 h-3.5" aria-hidden />
          </button>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
