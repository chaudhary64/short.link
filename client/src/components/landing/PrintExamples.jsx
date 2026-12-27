import QRCode from "react-qr-code";
import { LuCoffee } from "react-icons/lu";
import { Link } from "react-router";

export function TableCard({ link }) {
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

export function Receipt() {
  return (
    <div className="l-slip">
      <div className="l-slip-paper">
        <LuCoffee size={26} strokeWidth={1.6} />
        <strong>Café Linden</strong>
        <div className="l-slip-order">
          <span>2 × Oat latte</span><span>9.00</span>
          <b>Total</b><b>9.00</b>
        </div>
        <QRCode value="https://short.link/2204" size={60} fgColor="currentColor" />
        short.link/2204
      </div>
    </div>
  );
}

export function Poster() {
  return (
    <div className="l-flyer">
      <div className="l-flyer-date">FRI 12 <span>19:00</span></div>
      <strong>Listen in<br />the Park</strong>
      <svg viewBox="0 0 160 90" fill="none">
        <circle cx="107" cy="35" r="31" fill="currentColor" />
        {Array.from({ length: 16 }, (_, i) => (
          <path
            key={i}
            transform={`translate(0 ${i * 4})`}
            d="M-15 24C47 -10 82 92 175 27"
            stroke="currentColor" strokeWidth="1.5"
          />
        ))}
      </svg>
      <div className="l-flyer-url">short.link/park</div>
    </div>
  );
}

export default function PrintExamples() {
  const demoPath = "/#gap";

  return (
    <div className="l-samples">
      <img
        className="l-sample-coffee"
        src="/examples/linden-coffee.webp"
        width="480" height="720"
        alt="Linden coffee bag printed with short.link/brew"
      />
      <Link className="l-sample-ticket" to={demoPath} aria-label="Try changing a printed link’s destination">
        <img src="/examples/alpine-ticket.webp" width="480" height="792" alt="Alpine Sessions festival ticket" />
        <span className="l-ticket-stub" aria-hidden="true">
          <QRCode
            value={`${window.location.origin}${demoPath}`}
            fgColor="currentColor"
            bgColor="transparent"
          />
          <span>Day pass<small>Admit one</small></span>
        </span>
      </Link>
    </div>
  );
}
