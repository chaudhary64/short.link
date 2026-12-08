import { useCallback, useEffect, useRef, useState } from "react";
import { useMotionValueEvent, useScroll } from "motion/react";
import Reveal from "./Reveal";
import GuestBento from "./GuestBento";

/**
 * The pinned "try, then keep" section.
 *
 * Its own component so that the step crossing - the only state here - re-renders
 * this tree and not the twelve thousand pixels below it. The step is what lights
 * the matching tile in the bento: the grid holds still while the focus moves
 * through it as the section scrolls.
 */
export default function StepsSection() {
  const ref = useRef(null);
  const [step, setStep] = useState(0);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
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
              <p className="l-lead l-steps-note">
                One guest link per browser, live for 24 hours. Everything else needs an account — free, with no
                monthly cap.
              </p>
            </div>

            <div className="l-steps-demo">
              <GuestBento step={step} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
