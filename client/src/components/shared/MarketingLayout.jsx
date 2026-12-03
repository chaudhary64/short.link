import { Outlet, useLocation } from "react-router";
import Nav from "../layout/Nav";
import Footer from "../layout/Footer";
import { useForceLightTheme } from "../../features/theme/useForceLightTheme";
import "../../styles/marketing.css";
import "../../styles/landing.css";

const MarketingLayout = () => {
  useForceLightTheme();
  const { pathname } = useLocation();
  /* The landing page restyles the shared nav (fixed, glass, hide-on-scroll).
     The class is rendered here rather than added to <body> from an effect:
     an effect lands after the first paint, and the nav flipping from sticky to
     fixed mid-frame moved the hero up by its own 73px height (measured CLS
     0.069). */
  const isHome = pathname === "/";

  return (
    <div className={`m-shell${isHome ? " l-home" : ""}`}>
      {/* The bar plus several sections sit between the top of the tab order and
          the page content; this lets keyboard users skip both. */}
      <a href="#main" className="m-skip">
        Skip to content
      </a>
      <Nav />
      <main id="main" tabIndex={-1} className="m-main">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default MarketingLayout;
