import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Avatar from "../ui/Avatar";
import { LogoutUser } from "../../api/auth";
import {
  useAuthActions,
  useAuthToken,
} from "../../features/auth/useAuthActions";
import {
  useUserActions,
  useUserInfo,
} from "../../features/user/useUserActions";
import { useToast } from "../../features/toast/useToast.jsx";
import {
  LuArrowRight, LuChartNoAxesCombined, LuChevronDown, LuCircleHelp,
  LuClock3, LuCode, LuLink2, LuLogOut, LuMenu, LuSend, LuSettings, LuX,
} from "react-icons/lu";
import { TableCard } from "../landing/PrintExamples";
import Logo from "../ui/Logo";

const tools = [
  [LuLink2, "Short links", "Shorten a URL in seconds.", "/#shorten"],
  [LuClock3, "Guest links", "Try it without an account.", "/#steps"],
  [LuSend, "Redirects", "Follow a click to its destination.", "/#hop"],
];

const sections = [
  [LuChartNoAxesCombined, "Analytics", "/#analytics"],
  [LuCode, "Developers", "/#developers"],
  [LuCircleHelp, "FAQ", "/#faq"],
];

function ProductLinks() {
  return (
    <div className="l-nav-product">
      <div className="l-nav-tools">
        {tools.map(([Icon, title, description, to]) => (
          <Link key={to} to={to}>
            <Icon size={20} aria-hidden />
            <span>{title}<small>{description}</small></span>
          </Link>
        ))}
      </div>
      <Link className="l-nav-example" to="/#gap">
        <div className="l-nav-photo" aria-hidden="true">
          <TableCard link="short.link/menu" />
        </div>
        <span>QR codes <LuArrowRight size={16} aria-hidden /></span>
        <small>Print once. Update anytime.</small>
      </Link>
    </div>
  );
}

function SectionLinks() {
  return sections.map(([Icon, title, to]) => (
    <Link key={to} to={to} className="l-nav-item">
      <Icon size={20} aria-hidden />{title}
    </Link>
  ));
}

// Keep ordinary link and button tab order inside each disclosure.
function Disclosure({ className, buttonClass, label, trigger, children }) {
  const [open, setOpen] = useState(false);
  const button = useRef(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const control = button.current;
    const wrapper = control.parentElement;
    const outside = (event) => {
      if (!wrapper.contains(event.target)) setOpen(false);
    };
    const escape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        control.focus({ preventScroll: true });
      }
    };
    const resize = () => {
      if (!control.offsetWidth) setOpen(false);
    };
    window.addEventListener("resize", resize);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("resize", resize);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div className={className}>
      <button
        ref={button}
        type="button"
        className={buttonClass}
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}
      >
        {trigger}
      </button>
      {open && (
        <div
          id={id}
          className="m-nav-panel"
          data-lenis-prevent
          onClick={(event) => {
            if (event.target.closest("a, button")) setOpen(false);
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

const Nav = () => {
  const { pathname } = useLocation();
  const home = pathname === "/";
  const isAuthenticated = useAuthToken();
  const user = useUserInfo();
  const { logout } = useAuthActions();
  const { removeUserInfo } = useUserActions();
  const queryClient = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();

  const header = useRef(null);
  useEffect(() => {
    if (!home) return;
    const nav = header.current;
    const onScroll = () => nav.toggleAttribute("data-scrolled", window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      nav.removeAttribute("data-scrolled");
    };
  }, [home]);

  const clearSession = () => {
    logout();
    removeUserInfo();
    queryClient.removeQueries({ queryKey: ["REFRESH_TOKEN"] });
  };

  const mutation = useMutation({
    mutationFn: LogoutUser,
    onSuccess: () => {
      clearSession();
      toast.info("Logged out", "You have been successfully logged out.");
      navigate("/login");
    },
    onError: () => {
      clearSession();
      toast.warning(
        "Logged out locally",
        "Could not reach the server to invalidate this session.",
      );
      navigate("/login");
    },
  });

  return (
    <header ref={header} className="m-nav">
      <div className="m-wrap m-nav-row">
        <Link to={home ? "/#shorten" : "/"} className="m-brand" aria-label="short.link home">
          <Logo className="m-brand-logo" />
          <span className="m-brand-word">short.link</span>
        </Link>

        {home && (
          <nav className="l-nav-links" aria-label="Main">
            <Disclosure
              className="l-nav-dropdown"
              buttonClass="l-nav-item"
              trigger={<>Product <LuChevronDown size={15} aria-hidden /></>}
            >
              <ProductLinks />
            </Disclosure>
            <SectionLinks />
          </nav>
        )}

        <div className="m-nav-actions">
          {isAuthenticated ? (
            <>
              <Link to="/dashboard" className="m-btn m-btn-sm">
                Open app <LuArrowRight size={15} aria-hidden />
              </Link>
              <Disclosure
                className="m-account"
                buttonClass="m-avatar-btn"
                label={`${user.name} — account menu`}
                trigger={<Avatar seed={user.name} className="w-8 h-8" />}
              >
                <div className="m-popover-head">
                  <Avatar seed={user.name} className="w-9 h-9 shrink-0" />
                  <div className="m-popover-id">
                    <p className="m-popover-name">{user.name}</p>
                    <p className="m-popover-mail">{user.email}</p>
                  </div>
                </div>
                <Link to="/settings" className="m-popover-item">
                  <LuSettings size={16} aria-hidden />
                  Settings
                </Link>
                <button
                  type="button"
                  className="m-popover-item m-danger"
                  onClick={() => mutation.mutate()}
                  disabled={mutation.isPending}
                >
                  <LuLogOut size={16} aria-hidden />
                  {mutation.isPending ? "Signing out…" : "Sign out"}
                </button>
              </Disclosure>
            </>
          ) : (
            <>
              <Link to="/login" className="m-nav-link">Sign in</Link>
              <Link to="/signup" className="m-btn m-btn-sm">
                <span>Sign up<span className="m-nav-free"> free</span></span>
                <LuArrowRight size={16} aria-hidden />
              </Link>
            </>
          )}
        </div>

        {home && (
          <nav className="l-nav-mobile" aria-label="Main">
            <Disclosure
              buttonClass="l-nav-toggle"
              label="Navigation menu"
              trigger={<><LuMenu size={22} aria-hidden /><LuX size={22} aria-hidden /></>}
            >
              <ProductLinks />
              <SectionLinks />
            </Disclosure>
          </nav>
        )}
      </div>
    </header>
  );
};

export default Nav;
