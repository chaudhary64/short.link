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
 * The tile matching the step the reader has scrolled to takes the accent border,
 * so the grid holds still while the focus moves through it.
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

export default function GuestBento({ step = 0 }) {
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
        data-active={step === 0 ? "true" : undefined}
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
              <span className="l-guest-code">/x7k2</span>
              <span className="l-guest-live">
                <i aria-hidden="true" />
                Live now
              </span>
              <span className="l-guest-note">created without an account</span>
            </div>
            {/* The two things a result row actually offers, so the window's
                lower half is a console rather than padding. */}
            <div className="l-guest-actions">
              <span className="l-guest-act">Copy</span>
              <span className="l-guest-act">QR code</span>
            </div>
          </div>
          {/* The window's own status line, so the hero has no dead interior
              under it and reads as a screen rather than a card with a caption. */}
          <div className="l-guest-status">
            <span className="l-guest-label">One guest link per browser</span>
            <span className="l-guest-expiry">expires in 24 h</span>
          </div>
        </div>
      </motion.div>

      {/* Number: the lifetime. */}
      <motion.div className="l-guest-tile" data-active={step === 0 ? "true" : undefined} {...rise(1)}>
        <Stat value="24" unit="h" label="guest lifetime" />
      </motion.div>

      {/* Diagram: what happens on a click, drawn rather than described. */}
      <motion.div
        className="l-guest-tile l-guest-diagram"
        data-active={step === 1 ? "true" : undefined}
        {...rise(2)}
      >
        <div className="l-guest-hop" aria-hidden="true">
          <span className="l-guest-node">short.link/x7k2</span>
          <svg viewBox="0 0 14 18" fill="none">
            <path d="M7 0v11" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
            <path d="M3.5 10l3.5 4 3.5-4" stroke="currentColor" strokeWidth="1" />
          </svg>
          <span className="l-guest-node l-guest-node--dest">example.com</span>
        </div>
        <p className="l-guest-label">302 · single hop</p>
      </motion.div>

      {/* Statement: the one sentence the grid is making. */}
      <motion.div
        className="l-guest-tile l-guest-statement"
        data-active={step === 2 ? "true" : undefined}
        {...rise(3)}
      >
        <p className="l-guest-claim">Expires in 24 hours unless you keep it.</p>
        <p className="l-guest-sub">Signing up in this browser converts the same code.</p>
        <p className="l-guest-label">Keeping it</p>
      </motion.div>

      {/* Number: what it does not ask for. */}
      <motion.div className="l-guest-tile" data-active={step === 2 ? "true" : undefined} {...rise(4)}>
        <Stat value="0" label="cards or confirmations" />
      </motion.div>
    </div>
  );
}
