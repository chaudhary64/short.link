import { useState } from "react";
import QRCode from "react-qr-code";
import { Link } from "react-router";
import {
  LuArrowRight, LuCheck, LuFrame, LuLink2, LuReceipt, LuUserRound, LuUtensils,
} from "react-icons/lu";
import Avatar from "../ui/Avatar";
import { Poster, Receipt } from "./PrintExamples";
import Reveal from "./Reveal";

function TableCard({ link }) {
  return (
    <div className="l-table-card">
      <strong>Carta</strong>
      <span>Trattoria</span>
      <svg viewBox="0 0 120 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M6 33Q56 46 114 33Q107 53 75 54L73 58H47L45 54Q15 51 6 33ZM8 33Q9 29 27 28M93 28Q109 28 113 33M23 35Q41 11 58 26T94 33M35 35Q51 16 67 35M45 36Q53 24 61 36M29 29Q42 11 65 21T91 35M51 19Q76 7 100 34M57 25Q78 16 86 35M64 31Q75 24 79 36" />
        <path d="M48 19Q35 20 34 7Q46 7 48 19ZM48 19Q49 4 62 4Q60 17 48 19Z" fill="currentColor" />
      </svg>
      <i>Scan for the menu</i>
      <QRCode value={`https://${link}`} size={105} fgColor="#642719" bgColor="transparent" />
      <small>{link}</small>
    </div>
  );
}

function Profile({ link }) {
  return (
    <div className="l-profile-phone">
      <Avatar seed="mara.studio" className="l-profile-photo" />
      <strong>@mara.studio</strong>
      <span>Design notes, weekly</span>
      <b>Latest issue ↗</b>
      <small>{link}</small>
      <b>Work ↗</b>
      <b>Shop ↗</b>
    </div>
  );
}

const examples = [
  {
    id: "menu", label: "Menu", icon: LuUtensils, artwork: TableCard,
    link: "short.link/menu", before: "carta.it/spring", after: "carta.it/summer",
    copy: "Swap the spring menu for the summer menu in your dashboard. Guests scan the same QR code at every table.",
  },
  {
    id: "poster", label: "Poster", icon: LuFrame, artwork: Poster,
    link: "short.link/park", before: "sessions.fm/park", after: "sessions.fm/hall",
    copy: "The concert moved indoors. Point the link on all 500 posters to the new venue’s map.",
  },
  {
    id: "receipt", label: "Receipt", icon: LuReceipt, artwork: Receipt,
    link: "short.link/2204", before: "linden.cafe/survey", after: "linden.cafe/feedback",
    copy: "Switch survey providers and send customers to the new form, even from last week’s receipts.",
  },
  {
    id: "bio", label: "Bio", icon: LuUserRound, artwork: Profile,
    link: "short.link/issue", before: "mara.studio/issue-41", after: "mara.studio/issue-42",
    copy: "Publish a new issue every week. Point your profile link to the latest edition of your newsletter.",
  },
];

export default function GapSection() {
  const [example, setExample] = useState(examples[0]);
  const { id, artwork: Artwork, link, before, after } = example;

  return (
    <section className="l-section l-gap" id="gap" aria-labelledby="gap-title">
      <div className="l-wrap l-gap-grid">
        <div className="l-gap-copy">
          <Reveal id="gap-title" className="l-h2" text={"Print once.\nUpdate anytime."} />
          <fieldset className="l-gap-picker" aria-label="Link examples">
            {examples.map((item) => (
              <label key={item.id}>
                <input
                  type="radio"
                  name="link-example"
                  value={item.id}
                  checked={id === item.id}
                  onChange={() => setExample(item)}
                />
                <item.icon size={17} aria-hidden />
                {item.label}
              </label>
            ))}
          </fieldset>
          <div className="l-gap-description" aria-live="polite" aria-atomic="true">
            {examples.map((item) => (
              <p key={item.id} className="l-lead" aria-hidden={item.id !== id}>{item.copy}</p>
            ))}
          </div>
        </div>
        <div className="l-scene">
          <img src={`/examples/${id}.webp`} loading="lazy" alt="" />
          <div className="l-scene-art" key={id} aria-hidden="true">
            <Artwork link={link} />
          </div>
          <div className="l-route" role="group" aria-label="Example destination change">
            <strong><LuLink2 aria-hidden />{link}</strong>
            <del><span className="sr-only">Previous destination </span>{before}</del>
            <ins><span className="sr-only">New destination </span>{after}</ins>
            <span><LuCheck size={16} aria-hidden /> Destination updated</span>
          </div>
        </div>
        <Link className="l-text-link" to="/#repoint">
          Try changing a destination <LuArrowRight size={16} aria-hidden />
        </Link>
      </div>
    </section>
  );
}
