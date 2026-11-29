import { motion } from "motion/react";
import { group, lift, rise, useReveal } from "./reveal";

/**
 * "How it works" — three steps, matching the landing page's paid-template
 * rhythm: one mist band, three cards, a number big enough to read at a glance.
 * No cycling and nothing playing on loop; the cards rise once as the band
 * arrives and stay put.
 */

const STEPS = [
  {
    title: "Paste the long address",
    body: "Drop any URL into the field at the top of the page. No account, no card, no confirmation email.",
    note: "https · 2048 characters",
  },
  {
    title: "Share the short one",
    body: "You get a short code and a copy button. Its QR code is in the dashboard — put either in a bio, an email, a menu or on a poster.",
    note: "short.link/x7k2 · QR in dashboard",
  },
  {
    title: "Read what happened",
    body: "Clicks, visitors, countries and devices appear in your dashboard within seconds of a visit.",
    note: "clicks · visitors · countries",
  },
];

const HowItWorks = () => {
  const reveal = useReveal();

  return (
    <section
      className="m-section m-section--mist"
      id="how"
      aria-labelledby="how-title"
    >
      <div className="m-wrap">
        <motion.div className="m-section-head" variants={group} {...reveal}>
          <div>
            <motion.p className="m-eyebrow" variants={rise}>
              How it works
            </motion.p>
            <motion.h2 className="m-h2" id="how-title" variants={rise}>
              From a long address to a live link.
            </motion.h2>
          </div>
          <motion.p className="m-sub" variants={rise}>
            Three steps, and no account needed for the first one. The link is
            live the moment it appears.
          </motion.p>
        </motion.div>

        <motion.ol className="m-steps" variants={group} {...reveal}>
          {STEPS.map((step, i) => (
            <motion.li className="m-step" key={step.title} variants={lift}>
              <span className="m-step-num" aria-hidden>
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="m-step-title">{step.title}</h3>
              <p className="m-step-body">{step.body}</p>
              <span className="m-step-note">{step.note}</span>
            </motion.li>
          ))}
        </motion.ol>
      </div>
    </section>
  );
};

export default HowItWorks;
