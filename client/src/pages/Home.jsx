import UseCaseLogo from "../components/landing/UseCaseLogo";
import Spinner from "../components/ui/Spinner.jsx";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { useMutation } from "@tanstack/react-query";
import { useReducedMotion } from "motion/react";
import {
  LuArrowRight, LuCheck, LuClock3, LuCopy, LuLink2,
} from "react-icons/lu";
import PrintExamples from "../components/landing/PrintExamples";
import FaqSection from "../components/landing/FaqSection";
import { createGuestLink } from "../api/links";
import { useAuthToken } from "../features/auth/useAuthActions";
import { useToast } from "../features/toast/useToast.jsx";
import useLandingMotion from "../components/landing/useLandingMotion";
import { scrollToY } from "../components/marketing/scroll";
import { SHORTLINK_HOST, shortLinkUrl } from "../config/urls";
import {
  SELF_DOMAIN_MESSAGE,
  isSelfReferencingUrl,
} from "../utils/linkDestination";
import Reveal from "../components/landing/Reveal";
import DeveloperSection from "../components/landing/DeveloperSection";
import GapSection from "../components/landing/GapSection";
import AnalyticsDemo from "../components/landing/AnalyticsDemo";
import TraceDemo from "../components/landing/TraceDemo";
import StepsSection from "../components/landing/StepsSection";

const USE_CASES = [
  ["menu", "Printed menus"],
  ["poster", "Posters & flyers"],
  ["newsletter", "Newsletters"],
  ["bio", "Bio links"],
  ["packaging", "Product packaging"],
  ["ticket", "Event invites"],
  ["receipt", "Receipts"],
  ["campaign", "Launch campaigns"],
];

function UseCaseMarquee() {
  return (
    <div className="l-strip" role="group" aria-label="Where short links are used">
      <div className="l-strip-window">
        <div className="l-strip-track">
          {[0, 1].map((copy) => (
            <div className="l-strip-group" key={copy} aria-hidden={copy > 0 || undefined}>
              {USE_CASES.map(([id, item]) => (
                <span className="l-strip-item" key={item}>
                  <UseCaseLogo id={id} />
                  {item}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const GUEST_LINK_KEY = "guest_link";
const GUEST_LINK_TTL_MS = 24 * 60 * 60 * 1000;

const normalizeUrl = (value) => {
  const raw = String(value ?? "").trim();
  if (!raw || /^(?!https?:)[a-z][a-z\d+.-]*:\/\//i.test(raw)) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return url.hostname.includes(".") ? url.toString() : null;
  } catch {
    return null;
  }
};

const readLiveGuestLink = () => {
  try {
    const link = JSON.parse(localStorage.getItem(GUEST_LINK_KEY));
    return typeof link?.short_code === "string" && link.short_code && link.knownStart === true && link.expires_at > Date.now() ? link : null;
  } catch {
    return null;
  }
};

/** Shared section header: headline and one sentence. */
const SectionHead = ({ title, lead, id, emphasis }) => (
  <div className="l-head">
    <div className="l-head-main">
      <Reveal as="h2" id={id} className="l-h2" emphasis={emphasis} text={title} />
    </div>
    {lead ? (
      <div className="l-head-side">
        <p>{lead}</p>
      </div>
    ) : null}
  </div>
);

const Home = () => {
  const isAuthenticated = Boolean(useAuthToken());
  const toast = useToast();
  const location = useLocation();

  const [createdLink, setCreatedLink] = useState(null);
  const createdLinkIsGuest = createdLink?.guest === true;
  const [alreadyHadLink, setAlreadyHadLink] = useState(false);
  const [copied, setCopied] = useState(false);
  const [formError, setFormError] = useState("");
  const page = useRef(null);
  useLandingMotion(page);
  const [guestLink, setGuestLink] = useState(readLiveGuestLink);
  const urlRef = useRef(null);
  const expiryLabel = guestLink?.knownStart
    ? `Expires around ${new Date(guestLink.expires_at).toLocaleString(undefined, {
        month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
      })}`
    : "Expires 24 hours after creation";
  const copyTimer = useRef(null);

  useEffect(() => {
    if (!guestLink?.expires_at) return;
    const timeout = setTimeout(() => {
      setGuestLink(null);
      setCreatedLink((link) => link?.short_code === guestLink.short_code ? null : link);
    }, guestLink.expires_at - Date.now());
    return () => clearTimeout(timeout);
  }, [guestLink]);

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const reduceMotion = useReducedMotion();

  /* Anchor links from the nav and the footer. */
  useEffect(() => {
    const hash = location.hash.slice(1);
    const id = hash === "print" || hash === "repoint" ? "gap" : hash;
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    // Router links scroll without moving the keyboard's starting point for Tab.
    if (el.matches("section")) {
      el.tabIndex = -1;
      el.focus({ preventScroll: true });
    }
    const header = document.querySelector(".m-nav");
    const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - (header?.offsetHeight ?? 0));
    scrollToY(top, { immediate: reduceMotion });
  }, [location.key, location.hash, reduceMotion]);

  useEffect(() => {
    if (formError) urlRef.current?.focus({ preventScroll: true });
  }, [formError]);

  const mutation = useMutation({
    mutationFn: createGuestLink,
    onSuccess: (res) => {
      const link = res.data?.link;
      if (!link?.short_code) {
        setFormError("No short link was returned. Please try again.");
        return;
      }
      setCreatedLink(link);
      setAlreadyHadLink(res.data?.alreadyExists === true);

      if (link.guest) {
        // Returning the existing code doesn't restart the guest period.
        const stored = readLiveGuestLink();
        const serverDeadline = res.data.expiresAt;
        const fallback = res.data.alreadyExists
          ? (stored?.short_code === link.short_code ? stored.expires_at : null)
          : Date.now() + GUEST_LINK_TTL_MS;
        const deadline = Number.isFinite(serverDeadline) ? serverDeadline : fallback;
        if (deadline !== null && deadline <= Date.now()) {
          setCreatedLink(null);
          setGuestLink(null);
          setFormError("This guest link has expired. Shorten the URL again.");
          return;
        }
        const next = {
          short_code: link.short_code,
          fingerprint: res.data.fingerprint,
          knownStart: deadline !== null,
          expires_at: deadline,
        };
        try {
          localStorage.setItem(GUEST_LINK_KEY, JSON.stringify(next));
        } catch {
          toast.warning("Storage unavailable", "Copy your link before leaving this page.");
        }
        setGuestLink(next);
        if (res.data?.alreadyExists) {
          toast.info(
            "Already have a guest link",
            "You can only create one. Create a free account to keep it and add more.",
          );
        } else {
          toast.success("Link shortened!", "Your link is ready — it expires in 24 hours.");
        }
      } else {
        toast.success("Link shortened!", "Your short link is ready to use.");
      }
    },
    onError: (err) => {
      setFormError(
        err.response
          ? err.response.data?.message ||
              "That link couldn't be shortened. Check the address and try again."
          : "We couldn't reach the server. Check your connection and try again.",
      );
    },
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const raw = String(data.get("url") ?? "").trim();
    const url = normalizeUrl(raw);

    if (!url) {
      setFormError(
        raw
          ? "That doesn't look like a web address. Try something like example.com/spring."
          : "Paste a link to shorten.",
      );
      return;
    }
    if (isSelfReferencingUrl(url, SHORTLINK_HOST)) {
      setFormError(SELF_DOMAIN_MESSAGE);
      return;
    }
    setFormError("");
    setCreatedLink(null);
    setAlreadyHadLink(false);
    setCopied(false);
    mutation.mutate({ url });
  };

  const handleCopy = async (code) => {
    try {
      await navigator.clipboard.writeText(shortLinkUrl(code));
      setCopied(true);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copy failed", "Could not copy to clipboard.");
    }
  };

  return (
    <div ref={page} className="l-page">

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="l-hero" id="shorten">
        <div className="l-hero-sky" aria-hidden="true">
          <svg viewBox="0 0 1440 700" preserveAspectRatio="none" fill="none">
            {Array.from({ length: 18 }, (_, i) => (
              <path
                key={i}
                d={`M-120 ${165 + i * 17} C220 ${190 + i * 25} 270 ${680 - i * 9} 740 ${570 + i * 5} S1210 ${125 + i * 24} 1560 ${220 + i * 9}`}
              />
            ))}
          </svg>
        </div>
        <div className="l-wrap l-hero-center">
          <Reveal as="h1" id="hero-title" className="l-h1" emphasis="anytime."
            text={"Shorten once.\nUpdate anytime."} />

          <p className="l-lead">
            {isAuthenticated
              ? "Create, manage and track your links from your dashboard."
              : "Change where your short link sends people, even after you’ve printed the QR code or shared the URL."}
          </p>

          {!isAuthenticated ? (
            <div className="l-shorten">
              <form onSubmit={handleSubmit} aria-busy={mutation.isPending}>
                <label className="sr-only" htmlFor="land-url">
                  Long URL to shorten
                </label>
                <div className="l-shorten-card">
                  <LuLink2 className="l-shorten-icon" size={22} aria-hidden />
                  <input
                    id="land-url"
                    ref={urlRef}
                    name="url"
                    type="text"
                    inputMode="url"
                    autoComplete="url"
                    autoCapitalize="off"
                    spellCheck={false}
                    maxLength={2048}
                    placeholder="Paste a long URL here"
                    disabled={mutation.isPending}
                    aria-invalid={formError ? "true" : undefined}
                    aria-describedby={formError ? "land-url-error" : "land-url-note"}
                    onChange={() => {
                      if (formError) setFormError("");
                      if (createdLink) setCreatedLink(null);
                    }}
                  />
                  <button type="submit" className="l-btn" disabled={mutation.isPending}>
                    {mutation.isPending ? (
                      <>
                        <Spinner size={15} />
                        Shortening…
                      </>
                    ) : (
                      <>
                        <span>Shorten<span className="l-btn-detail"> link</span></span>
                        <LuArrowRight size={15} aria-hidden />
                      </>
                    )}
                  </button>
                </div>

                {formError ? (
                  <p className="l-shorten-error" id="land-url-error" role="alert">
                    {formError}
                  </p>
                ) : (
                  <div className="l-shorten-note" id="land-url-note">
                    {guestLink && !createdLink && !mutation.isPending ? (
                      <>
                        <button type="button" className="l-text-btn" onClick={() => handleCopy(guestLink.short_code)}>
                          {copied ? "Copied!" : "Copy your guest link"}
                        </button>
                        <span>{expiryLabel}</span>
                        <Link to="/signup">Sign up in this browser to keep it</Link>
                      </>
                    ) : !createdLink ? (
                      <>
                        <span><LuClock3 size={14} aria-hidden />Guest links last 24 hours.</span>
                        <Link to="/signup">Sign up free to keep yours.</Link>
                      </>
                    ) : null}
                  </div>
                )}
              </form>

              {createdLink ? (
                <div className="l-result" role="status">
                  <div className="l-result-head">
                    <span className="l-result-title">{alreadyHadLink ? "Existing guest link" : "Link ready"}</span>
                    {createdLinkIsGuest ? <span className="l-tag l-tag--warn">{expiryLabel}</span> : null}
                  </div>
                  {alreadyHadLink && (
                    <p className="l-small">Your link still points to {createdLink.original_url}</p>
                  )}
                  <div className="l-result-code">
                    <code>{shortLinkUrl(createdLink.short_code)}</code>
                    <button
                      type="button"
                      onClick={() => handleCopy(createdLink.short_code)}
                      className="l-icon-btn l-copy-btn"
                      aria-label={copied ? "Copied" : "Copy short link"}
                    >
                      {copied ? <LuCheck size={15} /> : <LuCopy size={15} />}
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <div className="l-result-foot">
                    {createdLinkIsGuest ? (
                      <Link to="/signup" className="l-text-link">
                        Sign up in this browser to keep it
                        <LuArrowRight size={13} aria-hidden />
                      </Link>
                    ) : null}
                    {alreadyHadLink ? <span>One guest link at a time.</span> : null}
                    <button
                      type="button"
                      className="l-text-btn"
                      onClick={() => {
                        setCopied(false);
                        urlRef.current.value = "";
                        urlRef.current.focus();
                        setCreatedLink(null);
                        setAlreadyHadLink(false);
                      }}
                    >
                      {createdLinkIsGuest ? "Dismiss" : "Shorten another URL"}
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="l-hero-actions">
              <Link to="/dashboard" className="l-btn">
                Open dashboard
                <LuArrowRight size={15} aria-hidden />
              </Link>
              <Link to="/analytics" className="l-btn l-btn--ghost">
                View analytics
              </Link>
            </div>
          )}

          <PrintExamples />
          <UseCaseMarquee />
        </div>
      </section>

      <GapSection />

      <StepsSection isAuthenticated={isAuthenticated} />

      {/* ── One hop ──────────────────────────────────────────────────── */}
      <section className="l-section l-section--hair l-section--mist" id="hop" aria-labelledby="hop-title">
        <div className="l-wrap">
          <SectionHead
            id="hop-title"
            emphasis="hop."
            title="Your page in one hop."
            lead="One HTTPS redirect takes visitors straight to your site. We cache the destination for repeat visits and record clicks in the background."
          />
          <TraceDemo />
        </div>
      </section>

      {/* ── Analytics ────────────────────────────────────────────────── */}
      <section className="l-section l-section--hair" id="analytics" aria-labelledby="data-title">
        <div className="l-wrap">
          <SectionHead
            id="data-title"
            emphasis="audience."
            title="Get to know your audience."
            lead="See clicks by country, device and browser. When you change a link's destination, you keep its full click history."
          />
          <AnalyticsDemo />
        </div>
      </section>

      <DeveloperSection isAuthenticated={isAuthenticated} />

      <FaqSection isAuthenticated={isAuthenticated} />

      {/* ── Closing ──────────────────────────────────────────────────── */}
      {!isAuthenticated ? (
        <section className="l-close" id="start" aria-labelledby="close-title">
          <div className="l-wrap l-close-copy">
            <Reveal
              as="h2"
              id="close-title"
              emphasis="else."
              text={"Keep the code.\nChange everything else."}
              className="l-close-title"
            />
            <p className="l-close-note">
              {guestLink
                ? "Your guest link expires after 24 hours. Finish signing up in this browser to keep it and its click history."
                : "Links in your account never expire. To keep a guest link and its click history, sign up in the same browser within 24 hours."}
            </p>
            <Link to="/signup" className="l-btn l-btn--light">
              Create a free account
              <LuArrowRight size={18} aria-hidden />
            </Link>
            <ul className="l-close-points">
              <li><LuCheck aria-hidden />No credit card</li>
              <li><LuCheck aria-hidden />No monthly link limit</li>
            </ul>
          </div>

          <div className="l-close-scene" aria-hidden={!guestLink}>
            <img src="/examples/alpine-dusk.webp" alt="" width="2172" height="724" loading="lazy" />
            <div className="l-close-pin">
              <span>
                <LuLink2 size={20} aria-hidden />
                {guestLink ? `${SHORTLINK_HOST || "short.link"}/${guestLink.short_code}` : "short.link/x7k2"}
              </span>
            </div>
          </div>
        </section>
      ) : null}

    </div>
  );
};

export default Home;
