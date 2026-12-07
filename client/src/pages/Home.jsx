import Spinner from "../components/ui/Spinner.jsx";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { useMutation } from "@tanstack/react-query";
import { animate, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import { LuArrowRight, LuCheck, LuCopy, LuPlus } from "react-icons/lu";
import Collapse from "../components/ui/Collapse";
import { createGuestLink } from "../api/links";
import { useAuthToken } from "../features/auth/useAuthActions";
import { useToast } from "../features/toast/useToast.jsx";
import useLenis from "../components/marketing/useLenis";
import { shortLinkUrl } from "../config/urls";
import Reveal, { Marquee } from "../components/landing/Reveal";
import { EASE, ENTER_Y, PANEL, STAGGER } from "../components/landing/motion";
import {
  AnalyticsDemo,
  BioVignette,
  ConvertDemo,
  CreateDemo,
  DevDemo,
  MenuVignette,
  PosterVignette,
  QrPrintDemo,
  ReceiptVignette,
  RepointDemo,
  ShareDemo,
  TraceDemo,
  TraceSpecs,
} from "../components/landing/Demos";

const USE_CASES = [
  "Printed menus",
  "Posters & flyers",
  "Newsletter issues",
  "Bio links",
  "Product packaging",
  "Event invites",
  "Receipts",
  "Launch campaigns",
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

const STEPS = [
  {
    title: "Create without an account",
    copy: "Paste a long address and get a live short link in one interaction. One guest link per browser, kept for 24 hours.",
  },
  {
    title: "Share it anywhere",
    copy: "Put the code in a bio, an email, a menu or on a poster. The QR code downloads as a PNG from your dashboard.",
  },
  {
    title: "Sign up and keep it",
    copy: "Make an account in the same browser and the guest link becomes permanent: same code, same clicks, no expiry.",
  },
];

const GUEST_LINK_KEY = "guest_link";
const GUEST_LINK_TTL_MS = 24 * 60 * 60 * 1000;

const normalizeUrl = (value) => {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return url.hostname.includes(".") ? url.toString() : null;
  } catch {
    return null;
  }
};

const readLiveGuestLink = () => {
  try {
    const { expires_at: expiresAt } = JSON.parse(localStorage.getItem(GUEST_LINK_KEY)) ?? {};
    return expiresAt > Date.now();
  } catch {
    return false;
  }
};

/** Shared section header: mono label, headline, one sentence. */
const SectionHead = ({ label, title, lead, id, wide = false }) => (
  <div className="l-head">
    <div className="l-head-main">
      <p className="l-eyebrow">{label}</p>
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
  const [createdLinkIsGuest, setCreatedLinkIsGuest] = useState(false);
  const [alreadyHadLink, setAlreadyHadLink] = useState(false);
  const [copied, setCopied] = useState(false);
  const [formError, setFormError] = useState("");
  const lenis = useLenis();
  const [hasGuestLink, setHasGuestLink] = useState(readLiveGuestLink);
  const [openFaq, setOpenFaq] = useState(null);
  /* Only the crossings are state. The continuous progress stays a motion value,
     so a scroll frame writes a transform and never re-renders this tree. */
  const [gapStage, setGapStage] = useState(0);
  const [gapCount, setGapCount] = useState(0);
  const [step, setStep] = useState(0);
  const urlRef = useRef(null);
  const gapRef = useRef(null);
  const stepsRef = useRef(null);

  /* Both pinned sections report their own progress. useScroll measures them on
     the browser's ScrollTimeline where it can, so this costs no scroll listener
     and no per-frame React work. */
  const { scrollYProgress: gapProgress } = useScroll({
    target: gapRef,
    offset: ["start start", "end end"],
  });
  const { scrollYProgress: stepsProgress } = useScroll({
    target: stepsRef,
    offset: ["start start", "end end"],
  });

  /* The ring fills across the step that is running, straight from scroll. */
  const ringOffset = useTransform(stepsProgress, (p) => {
    const fill = Math.min(1, (p * 3) % 1);
    return 50.265 - fill * 50.265;
  });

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
      slide(y > 160 && y > last);
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (nav) {
        delete nav.dataset.scrolled;
        if (hidden) animate(nav, { y: "0%" }, { duration: 0 });
      }
    };
  }, [reduceMotion]);

  /* Pinned sections drive four vignettes, a counter and a step index. Each of
     those is an integer, so it becomes state only when it crosses: nine renders
     across the whole page instead of one per scroll frame. A motion value only
     reports a change, so the first read is applied by hand - a reload partway
     down the page, or a narrow window where the gap section is not pinned at
     all, must not sit at the value it was born with. */
  const applyGapProgress = useCallback((p) => {
    const g = window.innerWidth < 1024 ? 1 : p;
    const nextStage = [0.02, 0.08, 0.14, 0.2].filter((t) => g >= t).length;
    const nextCount = Math.min(3, Math.floor(g * 4.2));
    setGapStage((prev) => (prev === nextStage ? prev : nextStage));
    setGapCount((prev) => (prev === nextCount ? prev : nextCount));
  }, []);

  const applyStepsProgress = useCallback((p) => {
    const nextStep = Math.min(2, Math.floor(p * 3 + 0.0001));
    setStep((prev) => (prev === nextStep ? prev : nextStep));
  }, []);

  useMotionValueEvent(gapProgress, "change", applyGapProgress);
  useMotionValueEvent(stepsProgress, "change", applyStepsProgress);

  useEffect(() => {
    const read = () => {
      applyGapProgress(gapProgress.get());
      applyStepsProgress(stepsProgress.get());
    };
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, [applyGapProgress, applyStepsProgress, gapProgress, stepsProgress]);

  /* Anchor links from the nav and the footer. */
  useEffect(() => {
    const id = location.hash.slice(1);
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 72);
    if (lenis.current) lenis.current.scrollTo(top);
    else window.scrollTo({ top, behavior: "smooth" });
  }, [location.key, location.hash, lenis]);

  useEffect(() => {
    if (formError) urlRef.current?.focus({ preventScroll: true });
  }, [formError]);

  const mutation = useMutation({
    mutationFn: createGuestLink,
    onSuccess: (res) => {
      const link = res.data?.link;
      const isGuest = res.data?.link?.guest === true;
      setCreatedLink(link);
      setCreatedLinkIsGuest(isGuest);
      setAlreadyHadLink(res.data?.alreadyExists === true);

      if (isGuest) {
        try {
          localStorage.setItem(
            GUEST_LINK_KEY,
            JSON.stringify({
              short_code: link.short_code,
              fingerprint: res.data?.fingerprint,
              expires_at: Date.now() + GUEST_LINK_TTL_MS,
            }),
          );
          setHasGuestLink(true);
        } catch {
          void 0;
        }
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
    setCreatedLinkIsGuest(false);
    setAlreadyHadLink(false);
    mutation.mutate({ url });
  };

  const handleCopy = async () => {
    if (!createdLink?.short_code) return;
    try {
      await navigator.clipboard.writeText(shortLinkUrl(createdLink.short_code));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copy failed", "Could not copy to clipboard.");
    }
  };

  const code = createdLink?.short_code || "x7k2";
  const Demos = [CreateDemo, ShareDemo, ConvertDemo];
  const StepDemo = Demos[step];

  return (
    <div className="l-page">

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="l-hero" id="shorten">
        <div className="l-hero-grid" aria-hidden="true" />
        <div className="l-wrap l-hero-center">
          <Reveal as="div" mount>
            <a className="l-pill" href="#steps">
              <b>Guest</b>
              Shorten a link before you have an account
              <LuArrowRight size={13} aria-hidden />
            </a>
          </Reveal>

          <Reveal
            as="h1"
            mount
            id="hero-title"
            delay={STAGGER * 1000}
            className="l-h1"
            text={"A short link that\noutlives what it's printed on."}
          />

          <Reveal as="p" mount delay={STAGGER * 2000} className="l-lead">
            {isAuthenticated
                ? "Create, manage and track your links from your dashboard."
                : "Change where a link points after it has been printed, posted or scanned. The code stays the same, so everything already out there keeps working."}
          </Reveal>

          {!isAuthenticated ? (
            <Reveal as="div" mount delay={STAGGER * 3000} className="l-shorten">
              <form onSubmit={handleSubmit}>
                <label className="sr-only" htmlFor="land-url">
                  Long URL to shorten
                </label>
                <div className="l-shorten-card">
                  <span className="l-shorten-prefix">short.link</span>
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
                    placeholder="Paste a link — example.com/spring"
                    disabled={mutation.isPending}
                    aria-invalid={formError ? "true" : undefined}
                    aria-describedby={formError ? "land-url-error" : undefined}
                    onChange={() => formError && setFormError("")}
                  />
                  <button type="submit" className="l-btn" disabled={mutation.isPending}>
                    {mutation.isPending ? (
                      <>
                        <Spinner size={15} />
                        Shortening…
                      </>
                    ) : (
                      <>
                        Shorten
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
                  <p className="l-shorten-note">
                    <span>No account needed</span>
                    <span>Guest links last 24 hours</span>
                    <span>Account links don&apos;t expire</span>
                  </p>
                )}
              </form>

              {hasGuestLink && !createdLink ? (
                <p className="l-shorten-note">
                  You already have a guest link in this browser.{" "}
                  <Link to="/signup" style={{ color: "var(--ink)" }}>
                    Create an account
                  </Link>{" "}
                  to keep it and add more.
                </p>
              ) : null}

              {createdLink ? (
                /* A success state is one of the few places expressive motion is
                   earned, so the card fades up rather than popping in. It
                   leaves instantly; a dismissal carries no information. */
                <Reveal as="div" mount className="l-result" role="status">
                  <div className="l-result-head">
                    <span className="l-result-title">Link ready</span>
                    {createdLinkIsGuest ? <span className="l-tag l-tag--warn">Expires in 24 hours</span> : null}
                  </div>
                  <div className="l-result-code">
                    <code>{shortLinkUrl(createdLink.short_code)}</code>
                    <button type="button" onClick={handleCopy} className="l-icon-btn" aria-label="Copy short link">
                      {copied ? <LuCheck size={15} /> : <LuCopy size={15} />}
                    </button>
                  </div>
                  <div className="l-result-foot">
                    {createdLinkIsGuest ? (
                      <Link to="/signup" className="l-text-link" style={{ borderBottom: 0 }}>
                        {alreadyHadLink ? "Create an account for more links" : "Create a free account to keep it"}
                        <LuArrowRight size={13} aria-hidden />
                      </Link>
                    ) : null}
                    {alreadyHadLink ? <span>One guest link at a time.</span> : null}
                    <button
                      type="button"
                      className="l-text-btn"
                      onClick={() => {
                        setCreatedLink(null);
                        setCreatedLinkIsGuest(false);
                        setAlreadyHadLink(false);
                      }}
                    >
                      Shorten another URL
                    </button>
                  </div>
                </Reveal>
              ) : null}
            </Reveal>
          ) : (
            <Reveal as="div" mount delay={STAGGER * 3000} className="l-hero-actions">
              <Link to="/dashboard" className="l-btn">
                Open dashboard
                <LuArrowRight size={15} aria-hidden />
              </Link>
              <Link to="/analytics" className="l-btn l-btn--ghost">
                View analytics
              </Link>
            </Reveal>
          )}

          <ul className="l-trust" aria-label="What the free account includes">
            <li>Free, not a trial</li>
            <li>No card</li>
            <li>No monthly cap</li>
          </ul>

          <div className="l-strip">
            <p className="l-strip-label">Codes that end up on</p>
            <Marquee items={USE_CASES} label="Where short links are used" />
          </div>
        </div>
      </section>

      {/* ── Pinned: the gap ──────────────────────────────────────────── */}
      <section className="l-gap" id="gap" ref={gapRef} aria-labelledby="gap-title">
        <div className="l-gap-stage">
          <div className="l-wrap">
            <div className="l-gap-grid">
              <div className="l-gap-copy">
                <p className="l-eyebrow">The gap</p>
                <Reveal
                  as="h2"
                  id="gap-title"
                  className="l-h2"
                  text={"You print it once.\nThen the page moves."}
                />
                <p className="l-lead" style={{ marginTop: 18, fontSize: 17 }}>
                  A reprint costs more than the fix. A short code costs nothing to keep.
                </p>
                <div className="l-gap-counter">
                  <span>Code</span>
                  <b>short.link/launch</b>
                  <span>·</span>
                  <span>destinations</span>
                  <b>{["1", "2", "3", "4"][gapCount]}</b>
                </div>
                <p className="l-small" style={{ marginTop: 14, maxWidth: "30ch" }}>
                  Four places the same code has lived. The destination changed each time; nothing was reprinted.
                </p>
              </div>

              <div className="l-gap-cards">
                {[<MenuVignette key="menu" />, <PosterVignette key="poster" />, <ReceiptVignette key="receipt" />, <BioVignette key="bio" />].map(
                  (node, i) => {
                    const shown = i < gapStage;
                    return (
                      <motion.div
                        className="l-gap-vignette"
                        key={i}
                        initial={false}
                        animate={{
                          opacity: shown ? 1 : 0,
                          y: shown ? 0 : ENTER_Y,
                          scale: shown ? 1 : 0.98,
                        }}
                        transition={{
                          duration: PANEL,
                          ease: EASE,
                          delay: shown ? (i % 2) * STAGGER : 0,
                        }}
                      >
                        {node}
                      </motion.div>
                    );
                  },
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Pinned: try, then keep ───────────────────────────────────── */}
      <section className="l-steps" id="steps" ref={stepsRef} aria-labelledby="steps-title">
        <div className="l-steps-stage">
          <div className="l-wrap">
            <div className="l-steps-grid">
              <div className="l-steps-rail">
                <p className="l-eyebrow">Try, then keep</p>
                <Reveal
                  as="h2"
                  id="steps-title"
                  className="l-h2"
                  text={"Try it as a guest.\nKeep it as yours."}
                />
                <div className="l-tablist" role="tablist" aria-label="Three steps" aria-orientation="vertical">
                  {STEPS.map((item, i) => {
                    return (
                      <button
                        key={item.title}
                        type="button"
                        role="tab"
                        aria-selected={i === step}
                        className="l-tab"
                        onClick={() => {
                          const el = stepsRef.current;
                          if (!el) return;
                          const total = el.offsetHeight - window.innerHeight;
                          const top = el.offsetTop + (total * (i * 3 + 1)) / 9;
                          if (lenis.current) lenis.current.scrollTo(top);
                          else window.scrollTo({ top, behavior: "smooth" });
                        }}
                      >
                        <span className="l-tab-row">
                          <span className="l-tab-num" aria-hidden="true">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <span className="l-tab-ring" aria-hidden="true">
                            {i !== step ? <i /> : null}
                            <svg viewBox="0 0 20 20">
                              <circle className="track" cx="10" cy="10" r="8" />
                              <motion.circle
                                className="arc"
                                cx="10"
                                cy="10"
                                r="8"
                                strokeDasharray="50.265"
                                style={{
                                  strokeDashoffset: i < step ? 0 : i === step ? ringOffset : 50.265,
                                }}
                              />
                            </svg>
                          </span>
                          <span className="l-tab-title">{item.title}</span>
                        </span>
                        {i === step ? <span className="l-tab-copy">{item.copy}</span> : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="l-steps-demo">
                <div className="l-panel l-step-panel" key={step}>
                  <StepDemo code={code} />
                </div>
                <p className="l-small" style={{ marginTop: 12 }}>
                  Guest links live in this browser for 24 hours. Everything else needs an account — free, with no
                  monthly cap.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── One hop ──────────────────────────────────────────────────── */}
      <section className="l-section l-section--hair" id="hop" aria-labelledby="hop-title">
        <div className="l-wrap">
          <SectionHead
            id="hop-title"
            label="One hop"
            title="A redirect, not a detour."
            lead="A live link answers with a single 302 over HTTPS and nothing in between. Repeat clicks come from cache; the click is recorded after the visitor has already moved on."
          />
          <div className="l-grid12" style={{ marginTop: 40 }}>
            <div className="l-span-7" style={{ gridColumn: "span 12" }}>
              <div style={{ display: "grid", gap: 14 }}>
                <TraceDemo />
                <TraceSpecs />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Analytics ────────────────────────────────────────────────── */}
      <section className="l-section l-section--hair" id="analytics" aria-labelledby="data-title">
        <div className="l-wrap">
          <SectionHead
            id="data-title"
            label="Analytics"
            title="See the click, not just the count."
            lead="Clicks, unique visitors, countries, cities, devices, browsers and operating systems — per link, over any date range, never sampled."
          />
          <div style={{ marginTop: 40 }}>
            <AnalyticsDemo />
          </div>
          <div className="l-spec-grid" style={{ marginTop: 14 }}>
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
      <section className="l-section l-section--hair" id="repoint" aria-labelledby="repoint-title">
        <div className="l-wrap">
          <SectionHead
            id="repoint-title"
            label="Editable destination"
            title="The code is the part worth keeping."
            lead="Shortening is the easy part. Keeping a link useful after it is printed, scanned and reposted is the part that matters — so the destination is editable and the code never changes."
            wide
          />
          <div style={{ marginTop: 40 }}>
            <RepointDemo />
          </div>
        </div>
      </section>

      {/* ── Print / QR ───────────────────────────────────────────────── */}
      <section className="l-section l-section--hair" id="print" aria-labelledby="print-title">
        <div className="l-wrap">
          <SectionHead
            id="print-title"
            label="Print & screen"
            title="Short enough to print. Durable enough to keep."
            lead="A code you can read aloud, set in 10-point type or scan from a table card — and repoint later without touching the artwork."
          />
          <div style={{ marginTop: 40 }}>
            <QrPrintDemo />
          </div>
        </div>
      </section>

      {/* ── Developers ───────────────────────────────────────────────── */}
      <section className="l-section l-section--hair" id="developers" aria-labelledby="dev-title">
        <div className="l-wrap">
          <div className="l-grid12">
            <div style={{ gridColumn: "span 12", display: "grid", gap: 28, alignItems: "center" }} className="l-dev-cols">
              <div>
                <p className="l-eyebrow">For scripts</p>
                <Reveal as="h2" id="dev-title" className="l-h2" text={"Create links from a script\nor an assistant."} />
                <p className="l-lead" style={{ marginTop: 18 }}>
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
            <p className="l-eyebrow">FAQ</p>
            <Reveal as="h2" id="faq-title" className="l-h2" text="Questions, answered." />
            <p className="l-lead" style={{ fontSize: 16, marginTop: 16 }}>
              Everything about links, analytics and accounts. If something is missing, the product is the answer sheet.
            </p>
            <Link to="/signup" className="l-text-link" style={{ marginTop: 20 }}>
              Create a free account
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
                    aria-controls={contentId}
                    className="l-faq-q"
                  >
                    <span className="l-faq-num">{String(index + 1).padStart(2, "0")}</span>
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
              <p className="l-eyebrow l-eyebrow--dark">Ready when you are</p>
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
              <li>Free, not a trial</li>
              <li>No card</li>
              <li>No monthly cap</li>
              <li>Guest work carries over</li>
            </ul>

            <div className="l-close-foot">
              <div className="l-close-actions">
                <Link to="/signup" className="l-btn l-btn--light">
                  Create free account
                  <LuArrowRight size={15} aria-hidden />
                </Link>
              </div>
              <p className="l-close-note">
                Keep your links, drop the 24-hour expiry, and get the dashboard.
              </p>
            </div>
          </div>
        </section>
      ) : null}

    </div>
  );
};

export default Home;
