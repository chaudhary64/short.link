import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { EASE, ENTER, ENTER_Y, STAGGER } from "./motion";

/**
 * The guest flow as a bento grid.
 *
 * One set, not five demos side by side: a hero window, two numbers, one diagram
 * and one statement, alternating so no two neighbours are the same kind. The
 * hero is the only tile with window chrome, each tile says its thing once, and
 * the page-level copy stays in the rail beside the grid.
 *
 */

const Stat = ({ value, unit, label }) => (
  <>
    <p className="l-guest-value">
      {value}
      {unit ? <span>{unit}</span> : null}
    </p>
    <p className="l-guest-label">{label}</p>
  </>
);

export default function GuestBento() {
  const reduceMotion = useReducedMotion();
  const ref = useRef(null);
  const shown = useInView(ref, { once: true, amount: 0.25 });

  /* One beat for the whole grid, then the hero's result lands after it - the
     only motion in the set, so the eye has somewhere to land. */
  const [resultShown, setResultShown] = useState(false);
  useEffect(() => {
    if (!shown) return undefined;
    const timer = window.setTimeout(() => setResultShown(true), 420);
    return () => window.clearTimeout(timer);
  }, [shown]);

  const rise = (i) => ({
    initial: reduceMotion ? { opacity: 0 } : { opacity: 0, y: ENTER_Y },
    animate: shown
      ? reduceMotion
        ? { opacity: 1 }
        : { opacity: 1, y: 0 }
      : reduceMotion
        ? { opacity: 0 }
        : { opacity: 0, y: ENTER_Y },
    transition: { duration: ENTER, ease: EASE, delay: (i * STAGGER * 1000) / 1000 },
  });

  return (
    <div className="l-guest" ref={ref} aria-label="A guest link, in numbers">
      {/* Hero: the only tile with a window in it. */}
      <motion.div
        className="l-guest-tile l-guest-hero"
        {...rise(0)}
      >
        <div className="l-guest-window">
          <div className="l-guest-chrome">
            <span className="l-guest-title">short.link — guest</span>
            <span className="l-guest-chip">No account</span>
          </div>
          <div className="l-guest-body">
            <p className="l-guest-field-label">Paste a long address</p>
            <div className="l-guest-field">
              <span className="l-guest-url">https://example.com/spring-campaign?utm=newsletter</span>
              <span className="l-guest-submit">Shorten link</span>
            </div>
            <div className="l-guest-result" data-shown={resultShown ? "true" : "false"}>
              <div className="l-guest-result-line">
                <span className="l-guest-code">/x7k2</span>
                <span className="l-guest-live">
                  <i aria-hidden="true" />
                  Live now
                </span>
                <span className="l-guest-note">created without an account</span>
              </div>
              {/* Where it points, which is the one thing the console can say
                  that the diagram beside it cannot. */}
              <p className="l-guest-dest">→ example.com/spring-campaign</p>
              {/* What a result actually offers, on the floor of the same pane. */}
              <div className="l-guest-actions">
                <span className="l-guest-act">Copy</span>
                <span className="l-guest-act">QR code</span>
              </div>
            </div>
          </div>
          {/* The window's own status line, so the hero has no dead interior
              under it and reads as a screen rather than a card with a caption. */}
          <div className="l-guest-status">
            <span className="l-guest-label">One guest link per browser</span>
            <span className="l-guest-expiry">auto-deleted</span>
          </div>
        </div>
      </motion.div>

      {/* Number: the lifetime. */}
      <motion.div className="l-guest-tile" {...rise(1)}>
        <Stat value="24" unit="h" label="guest lifetime" />
      </motion.div>

      {/* Diagram: what happens on a click, drawn rather than described. */}
      <motion.div
        className="l-guest-tile l-guest-diagram"
        {...rise(2)}
      >
        <div className="l-guest-hop" aria-hidden="true">
          <span className="l-guest-node">short.link/x7k2</span>
          <svg className="l-guest-arrow" viewBox="0 0 14 34" fill="none">
            <path d="M7 1v22" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.5 3" strokeLinecap="round" />
            <path d="M2.2 22.6 7 28.4l4.8-5.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="l-guest-node l-guest-node--dest">example.com</span>
        </div>
        <p className="l-guest-label">302 · single hop</p>
      </motion.div>

      {/* Statement: the one sentence the grid is making. */}
      <motion.div
        className="l-guest-tile l-guest-statement"
        {...rise(3)}
      >
        <p className="l-guest-claim">Expires in 24 hours unless you keep it.</p>
        <p className="l-guest-sub">Signing up in this browser converts the same code.</p>
        <p className="l-guest-label">Keeping it</p>
      </motion.div>

      {/* Number: what it does not ask for. */}
      <motion.div className="l-guest-tile" {...rise(4)}>
        <Stat value="0" label="cards or confirmations" />
      </motion.div>
    </div>
  );
}
