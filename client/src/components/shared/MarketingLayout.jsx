import { Outlet } from "react-router";
import Nav from "../layout/Nav";
import Footer from "../layout/Footer";
import { useForceLightTheme } from "../../features/theme/useForceLightTheme";
import "../../styles/marketing.css";
import "../../styles/landing.css";

const MarketingLayout = () => {
  useForceLightTheme();

  return (
    <div className="m-shell">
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
