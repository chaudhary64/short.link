import { Link, useLocation } from "react-router";
import { LuArrowUp, LuSend } from "react-icons/lu";
import { useAuthToken } from "../../features/auth/useAuthActions";
import { currentYear } from "../../utils/format";
import { scrollToTop } from "../marketing/scroll";
import Logo from "../ui/Logo";

const product = [
  ["Short links", "/#shorten"],
  ["QR codes", "/#gap"],
  ["Guest links", "/#steps"],
  ["Click analytics", "/#analytics"],
];

const resources = [
  ["How redirects work", "/#hop"],
  ["API & MCP", "/#developers"],
  ["FAQ", "/#faq"],
];

const account = [
  ["Sign up", "/signup"],
  ["Sign in", "/login"],
  ["Forgot password", "/forgot-password"],
];

const workspace = [
  ["Dashboard", "/dashboard"],
  ["My links", "/links"],
  ["Analytics", "/analytics"],
  ["Settings", "/settings"],
];

function FooterColumn({ heading, links }) {
  return (
    <div className="g-foot-col">
      <h2>{heading}</h2>
      <ul>
        {links.map(([label, to]) => (
          <li key={to}><Link to={to}>{label}</Link></li>
        ))}
      </ul>
    </div>
  );
}

function Postmark() {
  return (
    <div className="g-foot-post" aria-hidden="true">
      <div className="g-foot-stamp">
        <img src="/examples/alpine-stamp.webp" width="420" height="280" loading="lazy" alt="" />
      </div>
      <svg viewBox="0 0 146 72" stroke="currentColor" strokeWidth="1.5" fill="none">
        {[19, 29, 39, 49].map(y => (
          <path key={y} d={`M1 ${y} q10 -6 20 0 t20 0 t20 0 t20 0`} />
        ))}
        <circle cx="110" cy="36" r="34" />
        <circle cx="110" cy="36" r="29" strokeDasharray="2 3" />
        <LuSend x="94" y="20" size={32} strokeWidth="1.5" />
      </svg>
    </div>
  );
}

function backToTop() {
  document.getElementById("main")?.focus({ preventScroll: true });
  scrollToTop();
}

export default function Footer() {
  const { pathname } = useLocation();
  const signedIn = Boolean(useAuthToken());

  return (
    <footer className="g-foot">
      <svg className="g-foot-waves" viewBox="0 0 1440 180" preserveAspectRatio="none" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d={`M0 ${16 + i * 11} C380 ${215 - i * 6} 980 ${215 + i * 7} 1440 ${8 + i * 12}`} />
        ))}
      </svg>
      <div className={pathname === "/" ? "l-wrap" : "m-wrap"}>
        <div className="g-foot-main">
          <div className="g-foot-brand">
            <Link to="/#shorten" className="g-foot-wordmark" aria-label="short.link home">
              <Logo className="g-foot-logo" />
              short.link
            </Link>
            <p>Free short links and QR codes you can update after sharing.</p>
            <Postmark />
          </div>

          <nav className="g-foot-cols" aria-label="Footer">
            <FooterColumn heading="Product" links={product} />
            <FooterColumn heading="Resources" links={resources} />
            <FooterColumn heading={signedIn ? "Workspace" : "Account"} links={signedIn ? workspace : account} />
          </nav>
        </div>

        <div className="g-foot-bar">
          <p>© {currentYear()} short.link. All rights reserved.</p>
          <button type="button" onClick={backToTop} className="g-foot-top">
            Back to top
            <LuArrowUp aria-hidden />
          </button>
        </div>
      </div>
    </footer>
  );
}
