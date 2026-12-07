import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import Reveal from "./Reveal";
import { EASE, ENTER_Y, PANEL, STAGGER } from "./motion";
import { BioVignette, MenuVignette, PosterVignette, ReceiptVignette } from "./Demos";

/* Which of the four cards has earned its place, as scroll thresholds. */
const STAGES = [0.02, 0.08, 0.14, 0.2];

/**
 * The pinned "gap" section.
 *
 * It is its own component so that scrolling it re-renders four cards and one
 * counter instead of the whole landing page. Progress arrives as a motion value
 * from useScroll, and only the crossings become state, so a scroll frame does
 * no React work at all.
 */
export default function GapSection() {
  const ref = useRef(null);
  const [stage, setStage] = useState(0);
  const [count, setCount] = useState(0);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });

  /* A motion value only reports a change, so the first read is applied by hand:
     a reload partway down the page, or a narrow window where this section is not
     pinned at all, must not sit at the value it was born with. */
  const apply = useCallback((p) => {
    const g = window.innerWidth < 1024 ? 1 : p;
    const nextStage = STAGES.filter((t) => g >= t).length;
    const nextCount = Math.min(3, Math.floor(g * 4.2));
    setStage((prev) => (prev === nextStage ? prev : nextStage));
    setCount((prev) => (prev === nextCount ? prev : nextCount));
  }, []);

  useMotionValueEvent(scrollYProgress, "change", apply);

  useEffect(() => {
    const read = () => apply(scrollYProgress.get());
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, [apply, scrollYProgress]);

  return (
    <section className="l-gap" id="gap" ref={ref} aria-labelledby="gap-title">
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
                <b>{["1", "2", "3", "4"][count]}</b>
              </div>
              <p className="l-small" style={{ marginTop: 14, maxWidth: "30ch" }}>
                Four places the same code has lived. The destination changed each time; nothing was reprinted.
              </p>
            </div>

            <div className="l-gap-cards">
              {[<MenuVignette key="menu" />, <PosterVignette key="poster" />, <ReceiptVignette key="receipt" />, <BioVignette key="bio" />].map(
                (node, i) => {
                  const shown = i < stage;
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
  );
}
