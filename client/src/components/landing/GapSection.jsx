import { Link } from "react-router";
import { LuArrowRight } from "react-icons/lu";
import Reveal from "./Reveal";
import { STAGGER } from "./motion";
import { BioVignette, MenuVignette, PosterVignette, ReceiptVignette } from "./Demos";

const examples = [MenuVignette, PosterVignette, ReceiptVignette, BioVignette];

export default function GapSection() {
  return (
    <section className="l-section l-gap" id="gap" aria-labelledby="gap-title">
      <div className="l-wrap l-gap-grid">
        <div className="l-gap-copy">
          <Reveal
            as="h2"
            id="gap-title"
            className="l-h2"
            text={"You print it once.\nThen the page moves."}
          />
          <p className="l-lead">
            A new menu, a change of venue, a fresh newsletter. Update the destination
            in your dashboard and keep the link you already shared.
          </p>
          <Link className="l-text-link" to="/#repoint">
            Try changing a destination <LuArrowRight size={15} aria-hidden />
          </Link>
        </div>
        <div className="l-gap-cards">
          {examples.map((Example, index) => (
            <Reveal as="div" key={index} delay={index * STAGGER * 1000}>
              <Example />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
