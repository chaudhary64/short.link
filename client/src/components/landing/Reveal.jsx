import { useEffect, useRef, useState } from "react";

/**
 * Word-level reveal used across the landing page.
 *
 * Each word sits in an overflow mask and rises into place; the delay is
 * per visual line, measured after fonts load, so a wrapped headline cascades
 * line by line instead of word by word.
 */
const renderWords = (text, keyPrefix) =>
  String(text)
    .split("\n")
    .map((line, li, all) => (
      <span key={`${keyPrefix}-l${li}`}>
        {line.split(/(\s+)/).map((chunk, ci) => {
          if (chunk === "") return null;
          if (/^\s+$/.test(chunk)) return " ";
          return (
            <span className="l-word" data-rv key={`${keyPrefix}-${li}-${ci}`}>
              <span>{chunk}</span>
            </span>
          );
        })}
        {li < all.length - 1 ? <br /> : null}
      </span>
    ));

export default function Reveal({
  as: Tag = "h2",
  text,
  children,
  className = "",
  delay = 0,
  stagger = 80,
  mount = false,
  id,
}) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const measure = () => {
      const words = Array.from(el.querySelectorAll("[data-rv]"));
      let line = -1;
      let top = -Infinity;
      for (const word of words) {
        const next = word.getBoundingClientRect().top;
        if (next > top + 4) {
          line += 1;
          top = next;
        }
        word.style.setProperty("--l-line", String(line));
      }
    };

    measure();
    let frame = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    ro.observe(el);
    document.fonts?.ready.then(measure).catch(() => undefined);
    const onResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    window.addEventListener("resize", onResize);

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(frame);
    };
  }, [text, children]);

  useEffect(() => {
    if (mount) {
      const id2 = window.setTimeout(() => setShown(true), 60);
      return () => window.clearTimeout(id2);
    }
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [mount]);

  return (
    <Tag
      ref={ref}
      id={id}
      className={className}
      data-revealed={shown ? "true" : "false"}
      style={{ "--l-delay": `${delay}ms`, "--l-stagger": `${stagger}ms` }}
    >
      {text !== undefined ? renderWords(text, id || "rv") : children}
    </Tag>
  );
}

/** Turns on .l-fade children once the wrapper is on screen. */
export function AutoReveal({ children, className = "", mount = false, as: Tag = "div", ...rest }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (mount) {
      const id = window.setTimeout(() => setShown(true), 80);
      return () => window.clearTimeout(id);
    }
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [mount]);

  return (
    <Tag ref={ref} className={className} data-revealed={shown ? "true" : "false"} {...rest}>
      {children}
    </Tag>
  );
}

/**
 * Infinite marquee.
 *
 * One track holds two identical groups. The track travels exactly one group
 * width (−50% of itself), so the seam is invisible at every viewport size.
 * Duration is derived from the measured group width at 60px/s, so the pace is
 * constant whether the strip holds six items or sixteen, and it survives a
 * resize. The second group is hidden from assistive tech.
 */
export function Marquee({ items, label, renderItem }) {
  const ref = useRef(null);
  const [copies, setCopies] = useState(1);
  const [duration, setDuration] = useState(46);

  /* One "set" is the item list once. Each group repeats the set enough times
     to be at least as wide as the window, so no gap can appear at the seam. */
  useEffect(() => {
    const track = ref.current;
    if (!track) return undefined;

    const measureCopies = () => {
      const set = track.querySelector(".l-marquee-set");
      const container = track.parentElement;
      if (!set || !container) return;
      const setWidth = set.getBoundingClientRect().width;
      const containerWidth = container.getBoundingClientRect().width;
      if (setWidth <= 0) return;
      setCopies(Math.max(1, Math.ceil(containerWidth / setWidth) + 1));
    };

    measureCopies();
    let frame = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measureCopies);
    });
    ro.observe(track);
    document.fonts?.ready.then(measureCopies).catch(() => undefined);

    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [items]);

  /* Speed is constant: 60px per second, whatever the group ends up measuring. */
  useEffect(() => {
    const track = ref.current;
    if (!track) return undefined;
    let frame = 0;
    const measureSpeed = () => {
      const group = track.querySelector(".l-marquee-group");
      if (!group) return;
      const width = group.getBoundingClientRect().width;
      if (width > 0) setDuration(Math.max(8, Math.round(width / 60)));
    };
    frame = requestAnimationFrame(measureSpeed);
    const ro = new ResizeObserver(measureSpeed);
    ro.observe(track);
    document.fonts?.ready.then(measureSpeed).catch(() => undefined);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [copies]);

  const sets = Array.from({ length: copies }, (_, i) => i);

  return (
    <div className="l-marquee" role="group" aria-label={label} style={{ "--dur": `${duration}s` }}>
      <div className="l-marquee-track" ref={ref}>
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
      </div>
    </div>
  );
}
