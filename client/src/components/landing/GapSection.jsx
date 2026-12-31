import { useState } from "react";
import {
  LuUndo2, LuArrowRight, LuQrCode, LuFrame, LuLink2, LuReceipt, LuUserRound, LuUtensils,
} from "react-icons/lu";
import Avatar from "../ui/Avatar";
import { Poster, Receipt, TableCard } from "./PrintExamples";
import Reveal from "./Reveal";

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
  const [updated, setUpdated] = useState(false);
  const { id, artwork: Artwork, link, before, after } = example;

  return (
    <section className="l-section l-gap" id="gap" aria-labelledby="gap-title">
      <div className="l-wrap l-gap-grid">
        <div className="l-gap-copy">
          <Reveal emphasis="reprinting." id="gap-title" className="l-h2" text={"Change the page.\nSkip reprinting."} />
          <fieldset className="l-gap-picker" aria-label="Link examples">
            {examples.map((item) => (
              <label key={item.id}>
                <input
                  type="radio"
                  name="link-example"
                  value={item.id}
                  checked={id === item.id}
                  onChange={() => {
                    setExample(item);
                    setUpdated(false);
                  }}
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
            <div aria-live="polite" aria-atomic="true">
              <p className={updated ? "" : "is-current"}>
                <span>{updated ? "Previous" : "Current"}</span>{before}
              </p>
              <p className={updated ? "is-current" : ""}>
                <span>{updated ? "Current" : "New"}</span>{after}
              </p>
            </div>
            <button type="button" onClick={() => setUpdated(!updated)}>
              {updated ? (
                <><LuUndo2 aria-hidden /> Reset example</>
              ) : (
                <>{id === "menu" ? "Switch to summer" : "Update destination"} <LuArrowRight aria-hidden /></>
              )}
            </button>
          </div>
        </div>
        <p className="l-gap-qr">
          <LuQrCode size={21} aria-hidden />
          Download a QR code as a PNG for any link in your dashboard.
        </p>
      </div>
    </section>
  );
}
