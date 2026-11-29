import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router";
import Button from "../components/ui/Button";
import Collapse from "../components/ui/Collapse";
import { useAuthToken } from "../features/auth/useAuthActions";
import { useMutation } from "@tanstack/react-query";
import { createGuestLink } from "../api/links";
import { useToast } from "../features/toast/useToast.jsx";
import { shortLinkUrl } from "../config/urls";
import { motion } from "motion/react";
import AddressFold from "../components/marketing/AddressFold";
import HowItWorks from "../components/marketing/HowItWorks";
import useLenis from "../components/marketing/useLenis";
import { group, lift, rise, useReveal } from "../components/marketing/reveal";
import {
  LuArrowRight,
  LuCheck,
  LuCopy,
  LuLink,
  LuLoaderCircle,
  LuPlus,
  LuQrCode,
  LuShieldCheck,
  LuZap,
} from "react-icons/lu";

// Seven questions, in the order the objections arrive: what it is, what it
// costs, whether the tracking is real, whether links survive, whether a link
// can be changed, QR codes, and what happens to a guest link.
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

const BARS = [32, 44, 38, 52, 47, 58, 51, 64, 60, 72, 66, 79, 74, 86, 80, 92];

const capabilities = [
  {
    icon: LuZap,
    title: "One hop, not a chain",
    body: "A live link resolves in a single 302 over HTTPS, with no interstitial. Repeat clicks are served straight from a fast cache.",
    proof: "302 · HTTPS · cached",
  },
  {
    icon: LuLink,
    title: "A code you keep",
    body: "Pick a readable code like /spring-drop, then change where it points later. Anything already printed keeps working.",
    proof: "custom code · editable",
  },
  {
    icon: LuQrCode,
    title: "QR codes, included",
    body: "Every link in your account gets a QR code you can download as a PNG and put on print, packaging or a shop window.",
    proof: "PNG · scannable",
  },
];

const reasons = [
  {
    title: "You keep the code",
    body: "The short code is not tied to its destination. Repoint a link after the poster, menu or packaging is printed, and scan again.",
  },
  {
    title: "Analytics that answer questions",
    body: "Clicks, unique visitors, countries, devices, browsers and operating systems — per link, over any date range, never sampled.",
  },
  {
    title: "Automation without another tool",
    body: "Scoped API keys and an MCP endpoint let a script or an AI assistant create links and read analytics from where the work happens.",
  },
];


const USE_CASES = [
  "Newsletter issues",
  "Printed menus",
  "Launch campaigns",
  "Portfolio bios",
  "Shared docs",
  "Event invites",
];

/**
 * Passes of the use-case marquee.
 *
 * The loop travels half the track, so each half must be at least as wide as
 * the strip or its tail runs out before the loop restarts. One pass is about
 * 1090px and the strip can reach about 1070px, so four passes cover it with
 * margin to spare. Passes after the first repeat the same six phrases, so they
 * are hidden from assistive tech.
 */
const MARQUEE_PASSES = 4;

/**
 * In-page navigation for the landing page.
 *
 * Native scrolling only: the previous Lenis instance never moved the page when
 * asked to scroll (anchor links and the logo-to-`/` reset both did nothing),
 * and native `scrollIntoView` is both smaller and correct.
 */
const scrollToSection = (target, { immediate = false, lenis = null } = {}) => {
  if (typeof target === "number") {
    if (lenis) {
      lenis.scrollTo(target, { immediate });
      return;
    }
    window.scrollTo({ top: target, behavior: immediate ? "auto" : "smooth" });
    return;
  }
  const el = typeof target === "string" ? document.querySelector(target) : target;
  if (!el) return;

  // Honour the section's scroll-margin (it clears the sticky nav) and scroll the
  // window directly, so the target is a number we can verify afterwards.
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;

  const top = Math.max(
    0,
    el.getBoundingClientRect().top + window.scrollY - margin,
  );

  // While Lenis runs it owns the scroll position, so it does the travelling.
  // A computed number, not the element: offsets and scroll margins are this
  // helper's job, and Lenis would apply its own on top.
  if (lenis) {
    lenis.scrollTo(top, { immediate });
    return;
  }

  const from = window.scrollY;
  if (immediate) {
    window.scrollTo({ top, behavior: "auto" });
    return;
  }
  window.scrollTo({ top, behavior: "smooth" });

  // Browsers drop smooth scrolling in background tabs and when the animation is
  // otherwise unavailable, which silently left the page where it was. If the
  // position never moved, land immediately instead of doing nothing.
  if (Math.abs(from - top) < 2) return;
  window.setTimeout(() => {
    if (Math.abs(window.scrollY - from) < 2) {
      window.scrollTo({ top, behavior: "auto" });
    }
  }, 200);
};

/**
 * Accept a bare host ("example.com/spring") as well as a full URL, and return
 * null when the result isn't a usable web address. Anything with another
 * scheme fails the host check or the parse, so no protocol case is needed.
 */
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

const GUEST_LINK_KEY = "guest_link";
const GUEST_LINK_TTL_MS = 24 * 60 * 60 * 1000;

/** A stored guest link is only worth mentioning while it is still alive. */
const readLiveGuestLink = () => {
  try {
    const { expires_at: expiresAt } =
      JSON.parse(localStorage.getItem(GUEST_LINK_KEY)) ?? {};
    return expiresAt > Date.now();
  } catch {
    return false;
  }
};

const Home = () => {
  const isAuthenticated = Boolean(useAuthToken());
  const toast = useToast();
  const [createdLink, setCreatedLink] = useState(null);
  const [createdLinkIsGuest, setCreatedLinkIsGuest] = useState(false);
  const [alreadyHadLink, setAlreadyHadLink] = useState(false);
  const [copied, setCopied] = useState(false);
  const [formError, setFormError] = useState("");
  const [hasGuestLink, setHasGuestLink] = useState(readLiveGuestLink);
  const [openFaq, setOpenFaq] = useState(null);
  const urlRef = useRef(null);
  const lenis = useLenis();
  const reveal = useReveal();

  const location = useLocation();

  useEffect(() => {
    const id = location.hash.slice(1);
    const el = id ? document.getElementById(id) : null;

    if (!el) {
      // Landing on the home page without a (valid) hash — including clicking a
      // link to "/" while already here at /#faq — must return to the top.
      // ScrollToTop only watches pathname, which does not change in that case.
      scrollToSection(0, { immediate: true, lenis: lenis.current });
      return;
    }

    scrollToSection(el, { lenis: lenis.current });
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
          toast.success(
            "Link shortened!",
            "Your link is ready — it expires in 24 hours.",
          );
        }
      } else {
        toast.success("Link shortened!", "Your short link is ready to use.");
      }
    },
    // The field carries the failure: an inline message next to the input the
    // visitor just typed in, rather than a toast in the corner while the input
    // keeps looking valid. Focus is returned in the effect below, because the
    // input is still disabled while the mutation settles.
    onError: (err) => {
      setFormError(
        err.response
          ? err.response.data?.message ||
            "That link couldn't be shortened. Check the address and try again."
          : "We couldn't reach the server. Check your connection and try again.",
      );
    },
  });

  const handleSubmit = (formData) => {
    const raw = String(formData.get("url") ?? "").trim();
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
      await navigator.clipboard.writeText(
        shortLinkUrl(createdLink.short_code),
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copy failed", "Could not copy to clipboard.");
    }
  };

  return (
    <div>
      <section className="m-hero">
        <div className="m-wrap m-hero-center">
          <div className="m-hero-copy">
            <h1 className="m-h1">
              Make every link short, trackable and <em>yours</em>.
            </h1>
            <p className="m-lede">
              {isAuthenticated
                ? "Create, manage and track your links from your dashboard."
                : "short.link gives you one place for short links, per-click analytics, QR codes and an API — without stitching five tools together."}
            </p>

            {!isAuthenticated ? (
              <>
                <div className="m-form-wrap" id="shorten">
                  <form action={handleSubmit} className="m-form">
                    {/* The placeholder and the button already name the action,
                        so the label is for screen readers only — the field
                        still needs an accessible name. */}
                    <label className="sr-only" htmlFor="land-url">
                      Long URL to shorten
                    </label>
                    <div className="m-form-card">
                      <input
                        id="land-url"
                        ref={urlRef}
                        className="m-input"
                        placeholder="Paste a link — example.com/spring"
                        disabled={mutation.isPending}
                        name="url"
                        autoComplete="url"
                        type="text"
                        inputMode="url"
                        autoCapitalize="off"
                        spellCheck={false}
                        maxLength={2048}
                        aria-invalid={formError ? "true" : undefined}
                        aria-describedby={
                          formError ? "land-url-error" : undefined
                        }
                        onChange={() => formError && setFormError("")}
                      />
                      <Button
                        size="large"
                        type="submit"
                        disabled={mutation.isPending}
                      >
                        {mutation.isPending ? (
                          <span className="m-inline">
                            <LuLoaderCircle className="w-4 h-4 animate-spin" />
                            Shortening…
                          </span>
                        ) : (
                          <span className="m-inline">
                            Shorten link
                            <LuArrowRight className="w-4 h-4" />
                          </span>
                        )}
                      </Button>
                    </div>
                    {formError && (
                      <p
                        className="m-form-error"
                        id="land-url-error"
                        role="alert"
                      >
                        {formError}
                      </p>
                    )}
                    <p className="m-muted m-form-note">
                      No account needed. Guest links last 24 hours; account
                      links don't expire.
                    </p>
                  </form>
                </div>

                <div className="m-trust">
                  <span>Free, not a trial</span>
                  <span>No monthly cap</span>
                  <span>No card</span>
                </div>

                <Link to="/#how" className="m-hero-link">
                  See how it works
                  <LuArrowRight className="w-3.5 h-3.5" aria-hidden />
                </Link>

                {hasGuestLink && !createdLink && (
                  <p className="m-muted m-form-note">
                    You already have a guest link in this browser.{" "}
                    <Link to="/signup" className="m-note">
                      Create an account
                    </Link>{" "}
                    to keep it and add more.
                  </p>
                )}

                {createdLink && (
                  <div className="m-result" role="status">
                    <div className="m-result-head">
                      <span className="m-result-title">
                        <span className="m-pip" aria-hidden />
                        Link ready
                      </span>
                      {createdLinkIsGuest && (
                        <span className="m-tag m-tag--soft">
                          Expires in 24 hours
                        </span>
                      )}
                    </div>

                    <div className="m-result-code">
                      <code>{shortLinkUrl(createdLink.short_code)}</code>
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="m-icon-btn"
                        aria-label="Copy short link"
                      >
                        {copied ? (
                          <LuCheck className="w-4 h-4" />
                        ) : (
                          <LuCopy className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    <div className="m-result-foot">
                      {createdLinkIsGuest && (
                        <Link to="/signup" className="m-btn m-btn-sm">
                          {alreadyHadLink
                            ? "Create an account for more links"
                            : "Create a free account to keep it"}
                          <LuArrowRight className="w-3.5 h-3.5" aria-hidden />
                        </Link>
                      )}
                      {alreadyHadLink && (
                        <span className="m-muted">
                          One guest link at a time.
                        </span>
                      )}
                      <button
                        type="button"
                        className="m-text-btn"
                        onClick={() => {
                          setCreatedLink(null);
                          setCreatedLinkIsGuest(false);
                          setAlreadyHadLink(false);
                        }}
                      >
                        Shorten another URL
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="m-actions">
                <Button as={Link} to="/dashboard" size="large">
                  <span className="m-inline">
                    Open dashboard
                    <LuArrowRight className="w-4 h-4" />
                  </span>
                </Button>
                <Button
                  as={Link}
                  to="/analytics"
                  variant="secondary"
                  size="large"
                >
                  View analytics
                </Button>
              </div>
            )}
          </div>
        </div>

        <div className="m-wrap m-strip">
          <span className="m-strip-label">Made for</span>
          <div className="m-strip-marquee">
            <div className="m-strip-track">
              {Array.from({ length: MARQUEE_PASSES }, (_, pass) => (
                <ul
                  className="m-strip-group"
                  key={pass}
                  aria-hidden={pass === 0 ? undefined : true}
                >
                  {USE_CASES.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="m-section" id="product">
        <div className="m-wrap">
          <motion.div className="m-section-head" variants={group} {...reveal}>
            <div>
              <motion.p className="m-eyebrow" variants={rise}>
                What's included
              </motion.p>
              <motion.h2 className="m-h2" variants={rise}>
                A link stack that grows with your reach.
              </motion.h2>
            </div>
            <motion.p className="m-sub" variants={rise}>
              One place for redirects, measurement and QR codes — without
              collecting another login, another bill or another dashboard.
            </motion.p>
          </motion.div>

          <motion.ul className="m-feat-grid" variants={group} {...reveal}>
            {capabilities.map((item) => {
              const Icon = item.icon;
              return (
                <motion.li className="m-feat" key={item.title} variants={lift}>
                  <span className="m-feat-ico" aria-hidden>
                    <Icon className="w-5 h-5" />
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                  <span className="m-feat-proof">{item.proof}</span>
                </motion.li>
              );
            })}
          </motion.ul>
        </div>
      </section>

      <section className="m-section m-section--tight" aria-labelledby="data-title">
        <div className="m-wrap">
          <div className="m-show">
            <div>
              <p className="m-eyebrow">Analytics</p>
              <h2 className="m-h2" id="data-title">
                See the click, not just the count.
              </h2>
              <p className="m-sub">
                Clicks, unique visitors, countries, devices, browsers and
                operating systems — for every link in your account, over any
                date range. Every click is logged in the background, so the
                redirect is never waiting on a database write.
              </p>
              <ul className="m-mini-list">
                <li>
                  <LuShieldCheck className="w-4 h-4" aria-hidden />
                  No sampling and no cookie wall
                </li>
                <li>
                  <LuZap className="w-4 h-4" aria-hidden />
                  Clicks are recorded off the redirect path
                </li>
                <li>
                  <LuLink className="w-4 h-4" aria-hidden />
                  Every link has its own history
                </li>
              </ul>
            </div>

            <div className="m-dash">
              <div className="m-dash-head">
                <div>
                  <span className="m-k">Clicks · last 6 months</span>
                  <p className="m-dash-num">
                    1,284 <span>+18.4%</span>
                  </p>
                </div>
                <span className="m-tag">spring-drop</span>
              </div>

              <div className="m-dash-cells">
                <div>
                  <span className="m-k">Visitors</span>
                  <b>892</b>
                </div>
                <div>
                  <span className="m-k">Countries</span>
                  <b>24</b>
                </div>
                <div>
                  <span className="m-k">Top device</span>
                  <b>Mobile</b>
                </div>
              </div>

              <div className="m-dash-chart" aria-hidden="true">
                {BARS.map((height, i) => (
                  <span key={i} style={{ height: `${height}%` }} />
                ))}
              </div>
              <div className="m-dash-axis" aria-hidden="true">
                <span>Sep</span>
                <span>Oct</span>
                <span>Nov</span>
                <span>Dec</span>
                <span>Jan</span>
                <span>Feb</span>
              </div>
              <p className="m-dash-note">Analytics preview · sample link</p>
            </div>
          </div>
        </div>
      </section>

      <HowItWorks />

      <section className="m-section" id="why" aria-labelledby="why-title">
        <div className="m-wrap">
          <div className="m-section-head">
            <div>
              <p className="m-eyebrow">Why short.link</p>
              <h2 className="m-h2" id="why-title">
                Why the code is the part worth keeping.
              </h2>
            </div>
            <p className="m-sub">
              Shortening is the easy part. Keeping a link useful after it is
              printed, scanned and reposted is the part that matters.
            </p>
          </div>

          <div className="m-why">
            <ol className="m-why-list">
              {reasons.map((reason, i) => (
                <motion.li
                  className="m-why-item"
                  key={reason.title}
                  variants={lift}
                  initial="rest"
                  whileInView="play"
                  viewport={{ once: true, amount: 0.3 }}
                >
                  <span className="m-why-num" aria-hidden>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3>{reason.title}</h3>
                    <p>{reason.body}</p>
                  </div>
                </motion.li>
              ))}
            </ol>

            <aside className="m-quote">
              <p className="m-quote-label">The short link</p>
              <AddressFold />
              <h3 className="m-quote-title">One code. Any destination.</h3>
              <p className="m-quote-body">
                Share it, print it, then point it somewhere else tomorrow.
                Repointing never changes the code, so the thing you already
                shared keeps working.
              </p>
              <dl className="m-quote-spec">
                <div>
                  <dt>Code</dt>
                  <dd>short.link/launch</dd>
                </div>
                <div>
                  <dt>Destination</dt>
                  <dd>editable, any time</dd>
                </div>
              </dl>
            </aside>
          </div>
        </div>
      </section>

      <section className="m-section m-section--mist" id="faq">
        <div className="m-wrap m-faq">
          <div className="m-faq-aside">
            <p className="m-eyebrow">FAQ</p>
            <h2 className="m-h2">Questions, answered.</h2>
            <p className="m-sub">
              Everything you need to know about short.link and how links,
              analytics and accounts work.
            </p>
          </div>

          <div className="m-faq-list">
            {faqData.map((item, index) => {
              const isOpen = openFaq === index;
              const faqId = `faq-${index}`;
              const contentId = `faq-content-${index}`;

              return (
                <div
                  key={item.question}
                  className={`m-faq-item ${isOpen ? "open" : ""}`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    id={faqId}
                    aria-expanded={isOpen}
                    aria-controls={contentId}
                    className="m-faq-q"
                  >
                    <span className="m-faq-num">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span>{item.question}</span>
                    <span className="m-faq-toggle" aria-hidden>
                      <LuPlus className="w-4 h-4" />
                    </span>
                  </button>
                  <Collapse
                    open={isOpen}
                    id={contentId}
                    role="region"
                    aria-labelledby={faqId}
                  >
                    <div className="m-faq-a">
                      <p>{item.answer}</p>
                    </div>
                  </Collapse>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {!isAuthenticated && (
        <section className="m-cta">
          <div className="m-wrap m-cta-inner">
            <div>
              <p className="m-eyebrow">Ready when you are</p>
              <h2>
                Start making every link <br />
                count.
              </h2>
            </div>
            <div>
              <p className="m-cta-sub">
                Keep your links, drop the 24-hour expiry, and get the
                dashboard: no link cap, analytics, QR downloads, custom codes,
                API keys and MCP. No card.
              </p>
              <div className="m-cta-actions">
                <Link to="/signup" className="m-btn m-btn--cta">
                  Create free account
                  <LuArrowRight className="w-4 h-4" aria-hidden />
                </Link>
                <Link to="/#shorten" className="m-btn m-btn--cta-ghost">
                  Try a link
                </Link>
              </div>
              <ul className="m-cta-points">
                <li>Free, not a trial</li>
                <li>No card</li>
                <li>No monthly cap</li>
              </ul>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default Home;
