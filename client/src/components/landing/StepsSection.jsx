import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useTransform } from "motion/react";
import Reveal from "./Reveal";
import { scrollToY } from "../marketing/scroll";
import { ConvertDemo, CreateDemo, ShareDemo } from "./Demos";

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

const DEMOS = [CreateDemo, ShareDemo, ConvertDemo];

/**
 * The pinned "try, then keep" section.
 *
 * Its own component for the same reason as the gap: the step only changes three
 * times on the way down, and when it does this is the tree that re-renders - one
 * panel and three tabs, not the twelve thousand pixels below it. The ring's fill
 * is a transform off stepsProgress, so it tracks the scrollbar without state.
 */
export default function StepsSection({ code }) {
  const ref = useRef(null);
  const [step, setStep] = useState(0);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });

  const ringOffset = useTransform(scrollYProgress, (p) => {
    const fill = Math.min(1, (p * 3) % 1);
    return 50.265 - fill * 50.265;
  });

  const apply = useCallback((p) => {
    const nextStep = Math.min(2, Math.floor(p * 3 + 0.0001));
    setStep((prev) => (prev === nextStep ? prev : nextStep));
  }, []);

  useMotionValueEvent(scrollYProgress, "change", apply);

  useEffect(() => {
    const read = () => apply(scrollYProgress.get());
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, [apply, scrollYProgress]);

  const StepDemo = DEMOS[step];

  return (
    <section className="l-steps" id="steps" ref={ref} aria-labelledby="steps-title">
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
                {STEPS.map((item, i) => (
                  <button
                    key={item.title}
                    type="button"
                    role="tab"
                    aria-selected={i === step}
                    className="l-tab"
                    onClick={() => {
                      const el = ref.current;
                      if (!el) return;
                      const total = el.offsetHeight - window.innerHeight;
                      scrollToY(el.offsetTop + (total * (i * 3 + 1)) / 9);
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
                ))}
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
  );
}
