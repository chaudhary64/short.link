import { useState } from "react";
import { LuCalendarDays, LuChevronDown, LuGlobe } from "react-icons/lu";
import CountryFlag from "../analytics/CountryFlag";
import { BrowserIcon, DeviceIcon } from "../analytics/DeviceIcons";

// One sample campaign, April 2 – June 30. Shorter windows use the same days.
const DAILY = [
  23, 38, 35, 26, 29, 42, 31, 38, 26, 45, 32, 27, 29, 46, 30,
  39, 27, 28, 45, 35, 31, 39, 42, 28, 29, 32, 40, 44, 38, 46,
  30, 34, 43, 35, 26, 33, 37, 27, 45, 49, 41, 46, 49, 41, 28,
  33, 30, 46, 50, 35, 27, 40, 50, 31, 34, 40, 53, 50, 44, 32,
  28, 34, 32, 42, 31, 29, 36, 49, 46, 32, 33, 38, 42, 55, 45,
  43, 31, 34, 39, 40, 51, 51, 44, 38, 52, 44, 63, 49, 57, 76,
];
const REPORTS = {
  7: { visitors: 285, countryCount: 16, Countries: [128, 64, 43, 32], Devices: [268, 93, 18], Browsers: [202, 109, 38, 30] },
  30: { visitors: 892, countryCount: 24, Countries: [488, 180, 116, 90], Devices: [873, 347, 64], Browsers: [688, 354, 138, 104] },
  90: { visitors: 2310, countryCount: 39, Countries: [1264, 462, 377, 264], Devices: [2213, 1090, 180], Browsers: [1786, 940, 414, 343] },
};

// Marker coordinates use the viewBox of world-dots.svg.
const COUNTRIES = [
  { name: "United States", code: "US", x: 249, y: 165 },
  { name: "Germany", code: "DE", x: 520, y: 127 },
  { name: "India", code: "IN", x: 704, y: 219 },
  { name: "United Kingdom", code: "GB", x: 491, y: 121 },
];
const MARKERS = [
  [361, 335], [847, 370], [847, 171], [225, 219], [569, 376], [515, 260],
  [768, 241], [215, 118], [310, 402], [581, 113], [620, 209], [795, 310],
];
const GROUPS = {
  Countries: [...COUNTRIES.map(country => country.name), "Other countries"],
  Devices: ["Mobile", "Desktop", "Tablet"],
  Browsers: ["Chrome", "Safari", "Firefox", "Edge"],
};
const format = new Intl.NumberFormat("en-US").format;
const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const dayLabel = daysAgo => date.format(new Date(2026, 5, 30 - daysAgo));

function ClickMap({ active, report }) {
  const country = COUNTRIES[active];
  return (
    <div className="l-geo" aria-hidden="true">
      <img width="992" height="480" loading="lazy" src="/examples/world-dots.svg" alt="" />
      <svg viewBox="0 0 992 480" fill="#80f0d3">
        {MARKERS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="6" />)}
        {COUNTRIES.map(({ x, y, code }, i) => (
          <g key={code} fill={active === i ? "#ffc85a" : undefined}>
            <circle cx={x} cy={y} r={active === i ? 28 : 16} opacity=".25" />
            <circle cx={x} cy={y} r={active === i ? 12 : 8} stroke="#092f40" strokeWidth="3" />
          </g>
        ))}
      </svg>
      {country && (
        <div className="l-geo-pin" style={{ left: `${country.x / 992 * 100}%`, top: `${country.y / 480 * 100}%` }}>
          <CountryFlag code={country.code} className="l-report-icon" />
          <span>{country.name}<strong>{format(report.Countries[active])} clicks</strong></span>
        </div>
      )}
    </div>
  );
}

function ClickTrend({ days }) {
  const [index, setIndex] = useState(days.length - 1);
  const last = days.length - 1;
  const x = i => 400 * i / last;
  const y = i => 96 - days[i];
  const line = days.map((_, i) => `${x(i)},${y(i)}`).join(" ");
  const label = `${dayLabel(last - index)} · ${days[index]} clicks`;

  return (
    <div className="l-trend">
      <div className="l-trend-title">Daily clicks <span>{label}</span></div>
      <div className="l-trend-plot">
        <svg viewBox="0 0 400 96" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="click-fill" x2="0" y2="1">
              <stop stopColor="#42c7ad" stopOpacity=".44" />
              <stop offset="1" stopColor="#42c7ad" stopOpacity=".02" />
            </linearGradient>
          </defs>
          <path d="M0 20H400 M0 58H400" stroke="var(--line)" strokeDasharray="3 4" />
          <polygon points={`0,96 ${line} 400,96`} fill="url(#click-fill)" />
          <polyline points={line} stroke="#108578" strokeWidth="2.4" strokeLinejoin="round" fill="none" vectorEffect="non-scaling-stroke" />
        </svg>
        <i style={{ left: `${index / last * 100}%`, top: `${y(index) / 96 * 100}%` }} />
        <input
          type="range" min={0} max={last} value={index}
          aria-label="Explore daily clicks" aria-valuetext={label}
          onChange={event => setIndex(event.target.valueAsNumber)}
          onPointerMove={event => {
            if (event.pointerType !== "mouse") return;
            const { left, width } = event.currentTarget.getBoundingClientRect();
            setIndex(Math.round(Math.max(0, Math.min(1, (event.clientX - left) / width)) * last));
          }}
        />
      </div>
      <div className="l-trend-axis"><span>{dayLabel(last)}</span><span>{dayLabel(0)}</span></div>
    </div>
  );
}

export default function AnalyticsDemo() {
  const [range, setRange] = useState(30);
  const [group, setGroup] = useState("Countries");
  const [active, setActive] = useState(0);
  const days = DAILY.slice(-range);
  const clicks = days.reduce((sum, count) => sum + count, 0);
  const report = REPORTS[range];
  const geography = group === "Countries";
  const otherClicks = clicks - report.Countries.reduce((sum, count) => sum + count, 0);

  return (
    <div className="l-preview l-report">
      <div className="l-report-overview">
        <div className="l-report-header">
          <img src="/examples/trail.webp" width="48" height="48" loading="lazy" alt="" />
          <div>short.link/x7k2 <span>Sample data</span></div>
          <label>
            <LuCalendarDays aria-hidden />
            <select value={range} aria-label="Sample date range" onChange={event => setRange(Number(event.target.value))}>
              {[7, 30, 90].map(n => <option key={n} value={n}>Last {n} days</option>)}
            </select>
            <LuChevronDown aria-hidden />
          </label>
        </div>
        <dl className="l-report-stats" aria-live="polite" aria-atomic="true">
          <div><dt>Clicks</dt><dd>{format(clicks)}</dd></div>
          <div><dt>Unique visitors</dt><dd>{format(report.visitors)}</dd></div>
          <div><dt>Countries</dt><dd>{report.countryCount}</dd></div>
        </dl>
        <ClickMap active={geography ? active : null} report={report} />
      </div>
      <div className="l-report-sheet">
        <ClickTrend key={range} days={days} />
        <fieldset className="l-report-switch">
          <legend className="sr-only">Break down clicks by</legend>
          {Object.keys(GROUPS).map(name => (
            <label key={name}>
              <input type="radio" name="click-group" checked={name === group} onChange={() => setGroup(name)} />
              {name}
            </label>
          ))}
        </fieldset>
        <div className="l-report-rows" data-group={group}>
          {GROUPS[group].map((name, i) => {
            const country = geography && COUNTRIES[i];
            const count = report[group][i] ?? otherClicks;
            const percent = Math.round(count / clicks * 100);
            const content = (
              <>
                {country && <CountryFlag code={country.code} className="l-report-icon" />}
                {geography && !country && <LuGlobe className="l-report-icon" aria-hidden />}
                {group === "Devices" && <DeviceIcon type={name.toLowerCase()} className="l-report-icon" />}
                {group === "Browsers" && <BrowserIcon name={name} className="l-report-icon" />}
                <span>{name}</span>
                <b>{format(count)}</b>
                <small>{percent}%</small>
              </>
            );
            const style = { "--share": `${percent}%` };
            return country ? (
              <button key={name} type="button" style={style} aria-pressed={active === i}
                aria-label={`Show ${name} on map, ${format(count)} clicks, ${percent}%`}
                onClick={() => setActive(i)}>
                {content}
              </button>
            ) : <div key={name} style={style}>{content}</div>;
          })}
        </div>
      </div>
    </div>
  );
}
