import { useEffect } from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";

const EASE = [0.22, 1, 0.36, 1];
const FOLD = { duration: 0.9, ease: EASE };
const LINES = ["0%", "-50%"];

/**
 * The fold — the landing page's one signature moment.
 *
 * NAME:     the fold
 * TRIGGER:  a link the visitor just created, a click on the line, or the one
 *           demonstration pass a second after the hero settles
 * PHASES:   The long address sits in a one-line mask. It travels up and out of
 *           the mask while the short code arrives from below, in the same
 *           0.9s move. Nothing else on the page moves at that speed.
 * DURATION: 0.9s, expo-out — the site's slowest beat, reserved for this.
 * INPUT:    click the line to fold it again.
 * FALLBACK: without JS the mask shows the short code, which is the frame that
 *           matters; the long address is the part that travels.
 * MOBILE:   the same mask at a smaller size; no hover is needed.
 * REDUCED:  no travel and no control — the short code is simply the frame.
 *
 * It rests folded, so the first thing a visitor reads is a short link rather
 * than a demonstration waiting to happen: the gesture is the reward for making
 * one, not an overture before they do.
 *
 * It does not loop. Auto-starting motion shown beside other content for more
 * than five seconds needs a pause control of its own (WCAG 2.2.2), and a
 * control here would cost more than the movement is worth — so the page plays
 * one pass, ends on the frame it started on, and stays still.
 *
 * Two stacked lines inside an overflow-hidden window keep the move in one
 * composited transform, and the travel is half the track — exactly one line —
 * so the swap is exact at every type size and survives a resize.
 */
const AddressFold = ({ code }) => {
  const reduce = useReducedMotion();
  const y = useMotionValue("-50%");
  const short = code ? `short.link/${code}` : "short.link/x7k2";

  /* A new link plays the fold. Keyframes, not a reset plus an animation: the
     long line is the first frame of the move, so no frame can leave the mask
     holding it. If the move is cut short — another link, reduced motion
     turning on, unmount — the line still rests on the short code. */
  useEffect(() => {
    if (!code || reduce) return undefined;

    const controls = animate(y, LINES, FOLD);
    return () => {
      controls.stop();
      y.set("-50%");
    };
  }, [code, reduce, y]);

  /* One demonstration pass per visit, after the hero has settled. It ends where
     it began, so nothing is left moving and there is nothing to pause. */
  useEffect(() => {
    if (reduce || code) return undefined;

    const id = window.setTimeout(() => {
      animate(y, LINES, { ...FOLD, delay: 0.1 });
    }, 1200);
    return () => window.clearTimeout(id);
  }, [code, reduce, y]);

  const lines = (
    <span className="m-fold-window">
      <motion.span className="m-fold-track" style={{ y }}>
        <span className="m-fold-line m-fold-long" aria-hidden="true">
          https://example.com/page?utm=spring
        </span>
        <span className="m-fold-line m-fold-short">{short}</span>
      </motion.span>
    </span>
  );

  /* Reduced motion: the short code is the whole frame, so there is nothing to
     play and no control is offered — a button that cannot fold would promise
     an action it never performs. */
  if (reduce) {
    return (
      <div className="m-fold">
        <span className="m-fold-btn m-fold-static">{lines}</span>
      </div>
    );
  }

  return (
    <div className="m-fold">
      <button
        type="button"
        className="m-fold-btn"
        onClick={() => animate(y, LINES, { ...FOLD, delay: 0.05 })}
        aria-label="Fold the long address into a short link"
      >
        {lines}
      </button>
    </div>
  );
};

export default AddressFold;
