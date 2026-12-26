import Spinner from "../components/ui/Spinner.jsx";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { useMutation } from "@tanstack/react-query";
import { animate, useReducedMotion } from "motion/react";
import {
  LuArrowRight, LuCheck, LuClock3, LuCopy, LuFrame, LuLink2, LuMail,
  LuMegaphone, LuPackage, LuPlus, LuReceipt, LuTicket, LuUserRound, LuUtensils,
} from "react-icons/lu";
import PrintExamples from "../components/landing/PrintExamples";
import Collapse from "../components/ui/Collapse";
import { createGuestLink } from "../api/links";
import { useAuthToken } from "../features/auth/useAuthActions";
import { useToast } from "../features/toast/useToast.jsx";
import useLenis from "../components/marketing/useLenis";
import { scrollToY } from "../components/marketing/scroll";
import { shortLinkUrl } from "../config/urls";
import Reveal, { Marquee } from "../components/landing/Reveal";
import { EASE, STAGGER } from "../components/landing/motion";
import {
  AnalyticsDemo,
  DevDemo,
  QrPrintDemo,
  RepointDemo,
  TraceDemo,
  TraceSpecs,
} from "../components/landing/Demos";
import GapSection from "../components/landing/GapSection";
import StepsSection from "../components/landing/StepsSection";

const USE_CASES = [
  [LuUtensils, "Printed menus"],
  [LuFrame, "Posters & flyers"],
  [LuMail, "Newsletters"],
  [LuUserRound, "Bio links"],
  [LuPackage, "Product packaging"],
  [LuTicket, "Event invites"],
  [LuReceipt, "Receipts"],
  [LuMegaphone, "Launch campaigns"],
];

const faqData = [
  {
    question: "What is a URL shortener and how does it work?",
    answer:
      "A URL shortener takes a long web address and creates a compact, shareable link. Clicking your short link sends the visitor straight to the original page in a single redirect over a secure, encrypted connection — never a chain of them. The destination is also kept in a fast cache, so repeat clicks resolve almost instantly.",
  },
  {
    question: "Is short\u200b.link free to use?",
    answer:
      "Yes! short\u200b.link is free, not a trial: no card and no monthly link cap. An account can hold any number of links, with one link per destination.",
  },
  {
    question: "Can I track clicks and analytics on my links?",
    answer:
      "Absolutely. Every link you create comes with built-in analytics. Each click is logged with country, city, device, browser, and operating system — and the logging happens quietly in the background, without holding up the redirect.",
  },
  {
    question: "How long do my links stay active?",
    answer:
      "Links on an account stay active indefinitely. There are no expiration dates or inactivity timeouts, and you can enable, disable or delete any link at any time. Without an account you can keep one guest link at a time, and it expires after exactly 24 hours.",
  },
  {
    question: "Can I change, pause or delete a link?",
    answer:
      "Yes. Open any link in your dashboard to edit its destination — the short code stays the same, so anything you have already shared keeps working. Every link also has an on/off toggle, so you can pause one for a season without losing its click history, and links you no longer need can be deleted permanently.",
  },
  {
    question: "Do my links come with QR codes?",
    answer:
      "Yes. Every link in your dashboard has an instant QR code you can download as a PNG — print it on posters, menus, or product packaging and scan it anywhere.",
  },
  {
    question: "What happens to my guest link when I sign up?",
    answer:
      "Your guest link follows you. When you create a free account in the same browser — as long as the link hasn't already expired — it's converted into a permanent account link automatically: same short code, same click history, and it no longer expires.",
  },
];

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
    return typeof link?.short_code === "string" && link.short_code && link.expires_at > Date.now() ? link : null;
  } catch {
    return null;
  }
};

/** Shared section header: headline and one sentence. */
const SectionHead = ({ title, lead, id, wide = false }) => (
  <div className="l-head">
    <div className="l-head-main">
      <Reveal as="h2" id={id} className={`l-h2 ${wide ? "l-h2--wide" : ""}`} text={title} />
    </div>
    {lead ? (
      /* 100ms behind the headline, so the section reads title then description. */
      <Reveal as="div" className="l-head-side" delay={STAGGER * 1000}>
        <p>{lead}</p>
      </Reveal>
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
  /* Creates the Lenis instance; scrolling goes through scrollToY below, which
     is the one place that knows about it. */
  useLenis();
  const [guestLink, setGuestLink] = useState(readLiveGuestLink);
  const [openFaq, setOpenFaq] = useState(null);
  const urlRef = useRef(null);
  const copyTimer = useRef(null);

  useEffect(() => {
    if (!guestLink) return;
    const timeout = setTimeout(() => {
      setGuestLink(null);
      setCreatedLink((link) => link?.short_code === guestLink.short_code ? null : link);
    }, guestLink.expires_at - Date.now());
    return () => clearTimeout(timeout);
  }, [guestLink]);

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  /* The landing page owns its own nav behaviour: the fixed-bar class comes from
     MarketingLayout, this effect hides the bar on scroll-down and slides it
     back on scroll-up. The slide is a Motion tween on the element itself - the
     nav is rendered by MarketingLayout, out of reach of a wrapper - so the
     movement is retargetable and the reduced-motion branch is a duration, not
     a stylesheet rule that only knows how to switch motion off wholesale. */
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    const nav = document.querySelector(".m-nav");
    let last = window.scrollY;
    let hidden = false;
    let scrolled = null;

    const slide = (next) => {
      if (!nav || next === hidden) return;
      hidden = next;
      animate(nav, { y: hidden ? "-100%" : "0%" }, {
        duration: reduceMotion ? 0 : 0.5,
        ease: EASE,
      });
    };

    const onScroll = () => {
      const y = window.scrollY;
      /* Written only when it flips: the attribute drives a backdrop-filter, and
         rewriting it on every scroll event invalidates style for the bar. */
      const nextScrolled = y > 12;
      if (nav && nextScrolled !== scrolled) {
        scrolled = nextScrolled;
        nav.dataset.scrolled = String(nextScrolled);
      }
      slide(y > 160 && y > last && !nav?.matches(":focus-within"));
      last = y;
    };
    const showOnFocus = () => slide(false);
    nav?.addEventListener("focusin", showOnFocus);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (nav) {
        nav.removeEventListener("focusin", showOnFocus);
        delete nav.dataset.scrolled;
        if (hidden) animate(nav, { y: "0%" }, { duration: 0 });
      }
    };
  }, [reduceMotion]);

  /* Anchor links from the nav and the footer. */
  useEffect(() => {
    const id = location.hash.slice(1);
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 24);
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
        const next = {
          short_code: link.short_code,
          fingerprint: res.data?.fingerprint,
          expires_at: stored?.short_code === link.short_code
            ? stored.expires_at
            : Date.now() + GUEST_LINK_TTL_MS,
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
    <div className="l-page">

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="l-hero" id="shorten">
        <div className="l-hero-grid" aria-hidden="true" />
        <div className="l-wrap l-hero-center">
          <Reveal
            as="h1"
            mount
            id="hero-title"
            className="l-h1"
            highlight="outlives"
            text="A short link that outlives what it’s printed on."
          />

          <Reveal as="p" mount delay={STAGGER * 1000} className="l-lead">
            {isAuthenticated
              ? "Create, manage and track your links from your dashboard."
              : "Change the destination after you’ve printed, posted or shared your link. The short URL and QR code stay the same."}
          </Reveal>

          {!isAuthenticated ? (
            <Reveal as="div" mount delay={STAGGER * 2000} className="l-shorten">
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
                    placeholder="Paste your long URL"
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
                        <Link to="/signup">Sign up to keep it and add more</Link>
                      </>
                    ) : !createdLink ? (
                      <>
                        <span><LuCheck size={15} aria-hidden />No account needed</span>
                        <Link to="/#steps"><LuClock3 size={14} aria-hidden />Guest links last 24 hours</Link>
                      </>
                    ) : null}
                  </div>
                )}
              </form>

              {createdLink ? (
                <Reveal as="div" mount className="l-result" role="status">
                  <div className="l-result-head">
                    <span className="l-result-title">{alreadyHadLink ? "Existing guest link" : "Link ready"}</span>
                    {createdLinkIsGuest && !alreadyHadLink ? <span className="l-tag l-tag--warn">Expires in 24 hours</span> : null}
                  </div>
                  {alreadyHadLink && (
                    <p className="l-small">Your link still points to {createdLink.original_url}</p>
                  )}
                  <div className="l-result-code">
                    <code>{shortLinkUrl(createdLink.short_code)}</code>
                    <button
                      type="button"
                      onClick={() => handleCopy(createdLink.short_code)}
                      className="l-icon-btn"
                      aria-label={copied ? "Copied" : "Copy short link"}
                    >
                      {copied ? <LuCheck size={15} /> : <LuCopy size={15} />}
                    </button>
                  </div>
                  <div className="l-result-foot">
                    {createdLinkIsGuest ? (
                      <Link to="/signup" className="l-text-link">
                        {alreadyHadLink ? "Create an account for more links" : "Create a free account to keep it"}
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
                </Reveal>
              ) : null}
            </Reveal>
          ) : (
            <Reveal as="div" mount delay={STAGGER * 2000} className="l-hero-actions">
              <Link to="/dashboard" className="l-btn">
                Open dashboard
                <LuArrowRight size={15} aria-hidden />
              </Link>
              <Link to="/analytics" className="l-btn l-btn--ghost">
                View analytics
              </Link>
            </Reveal>
          )}

          <PrintExamples />
          <Marquee items={USE_CASES} label="Where short links are used" />
        </div>
      </section>

      <GapSection />

      <StepsSection isAuthenticated={isAuthenticated} />

      {/* ── One hop ──────────────────────────────────────────────────── */}
      <section className="l-section l-section--hair l-section--mist" id="hop" aria-labelledby="hop-title">
        <div className="l-wrap">
          <SectionHead
            id="hop-title"
            title="One redirect to your page."
            lead="Visitors go straight to the destination in one HTTPS redirect. Repeat clicks use the cache, and analytics run in the background."
          />
          <div className="l-preview">
            <TraceDemo />
            <TraceSpecs />
          </div>
        </div>
      </section>

      {/* ── Analytics ────────────────────────────────────────────────── */}
      <section className="l-section l-section--hair" id="analytics" aria-labelledby="data-title">
        <div className="l-wrap">
          <SectionHead
            id="data-title"
            title="See where clicks come from."
            lead="Explore clicks and unique visitors by country, city, device, browser and operating system. Filter by link and date range."
          />
          <div className="l-preview">
            <AnalyticsDemo />
          </div>
          <div className="l-spec-grid">
            {[
              ["No sampling", "Every click is counted, not a percentage of them."],
              ["Off the request path", "Logging never holds up the redirect."],
              ["Any date range", "From and to, per link, down to the day."],
            ].map(([title, body]) => (
              <div className="l-spec" key={title}>
                <b style={{ fontFamily: "var(--font-sans)", fontSize: 13.5, letterSpacing: "-0.01em" }}>{title}</b>
                <span>{body}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Repoint ──────────────────────────────────────────────────── */}
      <section className="l-section l-section--hair l-section--mist" id="repoint" aria-labelledby="repoint-title">
        <div className="l-wrap">
          <SectionHead
            id="repoint-title"
            title="The code is the part worth keeping."
            lead="Move the slider to see how one short link can point to a different page each season. The code and click history stay with you."
            wide
          />
          <div className="l-preview">
            <RepointDemo />
          </div>
        </div>
      </section>

      {/* ── Print / QR ───────────────────────────────────────────────── */}
      <section className="l-section l-section--hair" id="print" aria-labelledby="print-title">
        <div className="l-wrap">
          <SectionHead
            id="print-title"
            title="One QR code, even when the page changes."
            lead="Download a QR code for any link in your dashboard. Print it on a table card or share it on screen and update the destination anytime."
          />
          <div className="l-preview">
            <QrPrintDemo />
          </div>
        </div>
      </section>

      {/* ── Developers ───────────────────────────────────────────────── */}
      <section className="l-section l-section--hair l-section--mist" id="developers" aria-labelledby="dev-title">
        <div className="l-wrap">
          <div className="l-grid12">
            <div className="l-dev-cols">
              <div>
                <Reveal as="h2" id="dev-title" className="l-h2" text={"Create links from a script\nor an assistant."} />
                <p className="l-lead l-dev-lead">
                  Scoped read and write keys, plus an MCP endpoint that exposes the same four commands an assistant
                  needs. The redirect doesn&apos;t care where the link came from.
                </p>
                <ul className="l-dev-points">
                  <li>Create, scope and revoke keys from settings.</li>
                  <li>One MCP endpoint with four tools.</li>
                  <li>One link per destination, no cap per account.</li>
                </ul>
              </div>
              <DevDemo />
            </div>
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────────── */}
      <section className="l-section l-section--hair" id="faq" aria-labelledby="faq-title">
        <div className="l-wrap l-faq">
          <div className="l-faq-aside">
            <Reveal as="h2" id="faq-title" className="l-h2" text="Questions, answered." />
            <p className="l-lead" style={{ fontSize: 16, marginTop: 16 }}>
              How guest links, free accounts and click tracking work.
            </p>
            <Link to={isAuthenticated ? "/dashboard" : "/signup"} className="l-text-link" style={{ marginTop: 20 }}>
              {isAuthenticated ? "Open dashboard" : "Create a free account"}
              <LuArrowRight size={13} aria-hidden />
            </Link>
          </div>

          <div className="l-faq-list">
            {faqData.map((item, index) => {
              const isOpen = openFaq === index;
              const faqId = `faq-${index}`;
              const contentId = `faq-content-${index}`;
              return (
                <div key={item.question} className={`l-faq-item ${isOpen ? "open" : ""}`}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    id={faqId}
                    aria-expanded={isOpen}
                    aria-controls={isOpen ? contentId : undefined}
                    className="l-faq-q"
                  >
                    <span>{item.question}</span>
                    <span className="l-faq-toggle" aria-hidden>
                      <LuPlus size={15} />
                    </span>
                  </button>
                  <Collapse open={isOpen} id={contentId} role="region" aria-labelledby={faqId}>
                    <div className="l-faq-a">
                      <p style={{ margin: 0 }}>{item.answer}</p>
                    </div>
                  </Collapse>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Closing ──────────────────────────────────────────────────── */}
      {!isAuthenticated ? (
        <section className="l-close" id="start" aria-labelledby="close-title">
          <div className="l-close-grid" aria-hidden="true" />
          <div className="l-wrap l-close-inner">
            <div className="l-close-copy">
              <Reveal
                as="h2"
                id="close-title"
                text={"Keep the code.\nChange everything else."}
                className="l-close-title"
              />
            </div>

            {/* The reasons sit beside the headline, bottom-aligned, so the
                heading row reaches the right edge the way the rule below it
                does instead of trailing off at 935px. */}
            <ul className="l-close-points">
              <li>Free to use</li>
              <li>No card</li>
              <li>No monthly cap</li>
              <li>Keep your guest link</li>
            </ul>

            <div className="l-close-foot">
              <div className="l-close-actions">
                <Link to="/signup" className="l-btn l-btn--light">
                  Create free account
                  <LuArrowRight size={15} aria-hidden />
                </Link>
              </div>
              <p className="l-close-note">
                Sign up in this browser within 24 hours to keep your guest link and its click history.
              </p>
            </div>
          </div>
        </section>
      ) : null}

    </div>
  );
};

export default Home;
