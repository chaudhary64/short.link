import { useEffect, useRef, useState } from "react";
import {
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { EASE, ENTER, ENTER_BLUR, ENTER_Y, MARQUEE_SPEED, RISE, STAGGER } from "./motion";

/**
 * Scroll reveal for the landing page.
 *
 * Pass `text` for a headline: every word sits in an overflow mask and rises
 * into place, and the delay is per visual line — measured after fonts load,
 * so a wrapped headline cascades line by line instead of word by word. Pass
 * `children` instead and the block itself fades up as one.
 *
 * `mount` reveals on load rather than on scroll, for content above the fold.
 *
 * Every entrance is opacity, 12px of travel and 4px of blur over 300ms; the
 * blur is the one part the reduced-motion preference drops, because Motion's
 * reducedMotion setting only reaches transforms, never a filter.
 */
const useLineIndex = (ref, enabled, content) => {
  const [lineOf, setLineOf] = useState([]);
  const [measured, setMeasured] = useState(false);

  useEffect(() => {
    if (!enabled) return undefined;
    const el = ref.current;
    if (!el) return undefined;

    let frame = 0;
    const measure = () => {
      frame = 0;
      const words = Array.from(el.querySelectorAll("[data-rv]"));
      let line = -1;
      let top = -Infinity;
      const next = words.map((word) => {
        const nextTop = word.getBoundingClientRect().top;
        if (nextTop > top + 4) {
          line += 1;
          top = nextTop;
        }
        return line;
      });
      setMeasured(true);
      setLineOf((prev) =>
        prev.length === next.length && prev.every((v, i) => v === next[i]) ? prev : next,
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    measure();
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    document.fonts?.ready.then(schedule).catch(() => undefined);
    window.addEventListener("resize", schedule);

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [ref, enabled, content]);

  return { lineOf, measured };
};

export default function Reveal({
  as: Tag = "h2",
  text,
  children,
  className = "",
  delay = 0,
  stagger = STAGGER * 1000,
  mount = false,
  id,
  ...rest
}) {
  const reduceMotion = useReducedMotion();
  const ref = useRef(null);
  const hasWords = text !== undefined;

  const inView = useInView(ref, {
    once: true,
    amount: 0.15,
    margin: "0px 0px -8% 0px",
  });

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    if (!mount) return undefined;
    const timer = window.setTimeout(() => setMounted(true), 60);
    return () => window.clearTimeout(timer);
  }, [mount]);

  const { lineOf, measured } = useLineIndex(ref, hasWords, text);

  const shown = mount ? mounted : inView;
  /* Words wait for the line measurement so the stagger is right from frame one. */
  const ready = shown && (!hasWords || measured);

  let word = 0;
  const rows = hasWords
    ? String(text)
        .split("\n")
        .map((line, li, all) => (
          <span key={`l${li}`}>
            {line.split(/(\s+)/).map((chunk, ci) => {
              if (chunk === "") return null;
              if (/^\s+$/.test(chunk)) return " ";
              const index = word;
              word += 1;
              return (
                <span className="l-word" data-rv key={`w${li}-${ci}`}>
                  <motion.span
                    initial={reduceMotion ? false : { y: "112%" }}
                    animate={reduceMotion ? undefined : { y: ready ? "0%" : "112%" }}
                    transition={{
                      duration: RISE,
                      ease: EASE,
                      delay: (delay + (lineOf[index] ?? 0) * stagger) / 1000,
                    }}
                  >
                    {chunk}
                  </motion.span>
                </span>
              );
            })}
            {li < all.length - 1 ? <br /> : null}
          </span>
        ))
    : null;

  const MotionTag = motion[Tag] ?? motion.div;

  /* The filter is inline only while the entrance runs. Left behind, blur(0px)
     keeps a backdrop root alive and the hero pill's own backdrop-filter would
     sample nothing for the rest of the session. */
  const clearFilter = () => {
    if (ref.current) ref.current.style.filter = "";
  };

  return (
    <MotionTag
      ref={ref}
      id={id}
      className={className}
      initial={
        hasWords ? false : reduceMotion ? { opacity: 0 } : { opacity: 0, y: ENTER_Y, filter: `blur(${ENTER_BLUR}px)` }
      }
      animate={
        hasWords
          ? undefined
          : reduceMotion
            ? { opacity: ready ? 1 : 0 }
            : {
                opacity: ready ? 1 : 0,
                y: ready ? 0 : ENTER_Y,
                filter: ready ? "blur(0px)" : `blur(${ENTER_BLUR}px)`,
              }
      }
      transition={{ duration: ENTER, ease: EASE, delay: delay / 1000 }}
      onAnimationComplete={hasWords || reduceMotion ? undefined : clearFilter}
      {...rest}
    >
      {hasWords ? rows : children}
    </MotionTag>
  );
}

/**
 * Infinite marquee.
 *
 * One track holds two identical groups of sets. The track travels exactly one
 * group width and then wraps by the same amount, so the seam is invisible at
 * every viewport size. Travel is clocked at a constant px/s, so the pace is
 * the same whether the strip holds six items or sixteen, and it survives a
 * resize. The second group is hidden from assistive tech.
 */
export function Marquee({ items, label, renderItem }) {
  const reduceMotion = useReducedMotion();
  const trackRef = useRef(null);
  const x = useMotionValue(0);
  const [copies, setCopies] = useState(1);
  const [groupWidth, setGroupWidth] = useState(0);
  const [paused, setPaused] = useState(false);

  /* Each group repeats the set enough times to be wider than the window, so
     no gap can appear at the seam. */
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;

    let frame = 0;
    const measure = () => {
      frame = 0;
      const set = track.querySelector(".l-marquee-set");
      const container = track.parentElement;
      if (!set || !container) return;
      const setWidth = set.getBoundingClientRect().width;
      if (setWidth <= 0) return;
      const containerWidth = container.getBoundingClientRect().width;
      setCopies(Math.max(1, Math.ceil(containerWidth / setWidth) + 1));
      const group = track.querySelector(".l-marquee-group");
      if (group) setGroupWidth(group.getBoundingClientRect().width);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    measure();
    const ro = new ResizeObserver(schedule);
    ro.observe(track);
    document.fonts?.ready.then(schedule).catch(() => undefined);

    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [items, copies]);

  useAnimationFrame((_, delta) => {
    if (reduceMotion || paused || groupWidth <= 0) return;
    /* A backgrounded tab hands back a huge delta; cap it so the strip does
       not jump a whole loop on the first frame after focus returns. */
    let next = x.get() - (Math.min(delta, 64) / 1000) * MARQUEE_SPEED;
    if (next <= -groupWidth) next += groupWidth;
    x.set(next);
  });

  const sets = Array.from({ length: copies }, (_, i) => i);

  return (
    <div
      className="l-marquee"
      role="group"
      aria-label={label}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <motion.div className="l-marquee-track" ref={trackRef} style={{ x }}>
        {[0, 1].map((copy) => (
          <div className="l-marquee-group" key={copy} aria-hidden={copy === 1 ? "true" : undefined}>
            {sets.map((setIndex) => (
              <div className="l-marquee-set" key={setIndex} aria-hidden={setIndex > 0 ? "true" : undefined}>
                {items.map((item, index) => (
                  <span className="l-strip-item" key={`${setIndex}-${item}-${index}`}>
                    {renderItem ? renderItem(item, index) : item}
                  </span>
                ))}
              </div>
            ))}
          </div>
        ))}
      </motion.div>
    </div>
  );
}
