import { useState } from "react";
import { Link } from "react-router";
import { LuArrowRight, LuLink2, LuMinus, LuPlus } from "react-icons/lu";
import Collapse from "../ui/Collapse";
import Reveal from "./Reveal";

function LinkPreview() {
  return (
    <div className="l-faq-preview" role="img" aria-label="Example redirect from short.link/x7k2 to example.com/trail">
      <span><LuLink2 size={18} aria-hidden />short.link/x7k2</span>
      <LuArrowRight size={18} aria-hidden />
      <span><img src="/examples/trail.webp" alt="" width="26" height="26" loading="lazy" />example.com/trail</span>
    </div>
  );
}

const questions = [
  {
    question: "How does a short link work?",
    answer: "Paste a long URL and you’ll get a short link to share. When someone clicks it, we send them straight to your page in one HTTPS redirect. We cache the destination to speed up repeat visits.",
    example: <LinkPreview />,
  },
  {
    question: "Is short.link free to use?",
    answer: "Yes. You don’t need a credit card, and there’s no trial period or monthly limit. With a free account, you can create one short link for each destination.",
  },
  {
    question: "Do short links expire?",
    answer: "Links in your account never expire, even if no one clicks them. As a guest, you can have one active link at a time. It expires after 24 hours.",
  },
  {
    question: "How do I keep my guest link?",
    answer: "Finish signing up in the same browser within 24 hours of creating the link. It moves to your dashboard automatically, keeps its short code and click history, and no longer expires.",
  },
  {
    question: "Can I edit, pause or delete a link?",
    answer: "Yes. In your dashboard, change the destination without changing the short link you shared. You can also pause a link and turn it back on with its click history intact. Deleting a link is permanent.",
  },
  {
    question: "What can I learn from my clicks?",
    answer: "Open a link’s analytics to see clicks over time and breakdowns by country, device and browser. We also record the city and operating system when available. Click tracking runs in the background.",
  },
  {
    question: "Can I download a QR code for my link?",
    answer: "Yes. Open the QR code for any link in your dashboard and select Download PNG. You can print it on a menu, poster or package. If you change the destination later, the same QR code still works.",
  },
];

export default function FaqSection({ isAuthenticated }) {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section className="l-section l-section--hair" id="faq" aria-labelledby="faq-title">
      <div className="l-wrap l-faq">
        <div className="l-faq-aside">
          <img src="/examples/faq.webp" alt="" width="600" height="400" loading="lazy" />
          <Reveal emphasis="answered." as="h2" id="faq-title" className="l-h2" text="Questions, answered." />
          <p className="l-lead">How guest links, free accounts and click tracking work.</p>
          <Link to={isAuthenticated ? "/dashboard" : "/signup"} className="l-text-link">
            {isAuthenticated ? "Open dashboard" : "Create a free account"}
            <LuArrowRight size={17} aria-hidden />
          </Link>
        </div>

        <div className="l-faq-list">
          {questions.map(({ question, answer, example }, index) => {
            const isOpen = openIndex === index;
            const Toggle = isOpen ? LuMinus : LuPlus;
            const questionId = `faq-${index}`;
            const answerId = `faq-content-${index}`;
            return (
              <div key={question} className="l-faq-item">
                <h3>
                  <button
                    type="button"
                    className="l-faq-q"
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    id={questionId}
                    aria-expanded={isOpen}
                    aria-controls={answerId}
                  >
                    {question}
                    <span className="l-faq-toggle"><Toggle size={18} aria-hidden /></span>
                  </button>
                </h3>
                <div id={answerId} role="region" aria-labelledby={questionId} aria-hidden={!isOpen}>
                  <Collapse open={isOpen}>
                    <div className="l-faq-a">
                      <p>{answer}</p>
                      {example}
                    </div>
                  </Collapse>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
