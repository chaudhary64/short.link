import { useRef } from "react";
import { useInView } from "motion/react";
import {
  LuArrowRight, LuChartNoAxesColumn, LuChevronDown, LuDatabase, LuLink2,
  LuLockKeyhole, LuMousePointer2,
} from "react-icons/lu";

function FlightPath({ compact = false }) {
  const id = compact ? "flight-mobile" : "flight-wide";
  return (
    <svg className={id} viewBox={compact ? "0 0 360 400" : "0 0 1200 400"} fill="none">
      <path
        id={id}
        d={compact ? "M99 64 C90 237 307 66 293 198" : "M330 167 C460 17 638 63 792 190"}
        stroke="#125772"
        strokeWidth="2.5"
        strokeDasharray="6 10"
        strokeLinecap="round"
      />
      <g className="l-flight-plane" style={{ offsetPath: `url(#${id})` }}>
        <g transform={compact ? "scale(0.56)" : undefined}>
          <path fill="#a53817" d="M-28 0L58 -17L-8 40Z" />
          <path fill="#ffbc62" d="M-65 -22L58 -17L-28 1Z" />
          <path fill="#e5500a" d="M-8 40L-11 7L58 -17Z" />
          <path fill="#ff8024" d="M-11 7L58 -17L-50 34Z" />
        </g>
      </g>
    </svg>
  );
}

function RedirectIllustration() {
  const scene = useRef(null);
  const visible = useInView(scene, { once: true, amount: 0.4 });
  return (
    <div
      ref={scene}
      className="l-flight"
      data-visible={visible}
      role="img"
      aria-label="A click on short.link/x7k2 opens a Dolomites travel guide at example.com without a stop in between."
    >
      <img src="/examples/alpine-sky.webp" width="2172" height="724" loading="lazy" alt="" />
      <FlightPath />
      <FlightPath compact />
      <div className="l-flight-link">
        <LuLink2 />short.link/x7k2
        <LuMousePointer2 className="l-flight-pointer" />
      </div>
      <div className="l-flight-page">
        <div className="l-flight-url">
          <LuLockKeyhole />example.com
        </div>
        <div className="l-flight-photo">
          <img src="/examples/dolomites-guide.webp" width="900" height="506" loading="lazy" alt="" />
          <span>The Dolomites</span>
        </div>
      </div>
    </div>
  );
}

const stages = [
  ["Request", "GET /x7k2", "TLS 1.3", "2 ms"],
  ["Cache", "link:x7k2", "Redis hit", "1 ms"],
  ["Redirect", "302 Found", "example.com", "9 ms"],
  ["Analytics", "Click logged", "In the background", "Async"],
];

export default function TraceDemo() {
  return (
    <div className="l-preview l-hop">
      <RedirectIllustration />
      <details className="l-trace">
        <summary>
          <span className="l-trace-facts">
            <span><LuArrowRight />302 redirect</span>
            <span><LuDatabase />24-hour default cache</span>
            <span><LuChartNoAxesColumn />Background analytics</span>
          </span>
          <span className="l-trace-toggle">Sample trace <LuChevronDown /></span>
        </summary>
        <div className="l-trace-body">
          <p>Example timings for a cached link saved to an account. The redirect goes out without waiting for the click to be written to the database.</p>
          <dl>
            {stages.map(([name, value, note, time]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd><strong>{value}</strong> {note}</dd>
                <dd>{time}</dd>
              </div>
            ))}
          </dl>
        </div>
      </details>
    </div>
  );
}
