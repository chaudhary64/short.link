import Reveal from "./Reveal";
import GuestBento from "./GuestBento";

/**
 * "Try, then keep".
 *
 * A plain section: the rail on the left, the bento on the right, no pin and no
 * extra scroll. The three-stage focus that used to travel through the grid went
 * with the pin, so the tiles simply rise as the section comes into view.
 */
export default function StepsSection() {
  return (
    <section className="l-steps" id="steps" aria-labelledby="steps-title">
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
            <GuestBento />
          </div>
        </div>
      </div>
    </section>
  );
}
