import QRCode from "react-qr-code";
import { LuCoffee } from "react-icons/lu";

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
  return (
    <div className="l-samples" aria-hidden="true">
      <Receipt />
      <Poster />
    </div>
  );
}
