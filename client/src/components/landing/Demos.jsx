import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView, useMotionValue, useMotionValueEvent, useReducedMotion } from "motion/react";
import { EASE } from "./motion";
import QRCode from "react-qr-code";
import Avatar from "../ui/Avatar";
import {
  LuCheck,
  LuCopy,
  LuGlobe,
  LuLink,
  LuMonitor,
  LuQrCode,
  LuRefreshCw,
  LuServer,
  LuSmartphone,
  LuTablet,
} from "react-icons/lu";
/* Chart values for the analytics preview. Sample data, labelled as such. */
const BARS = [32, 44, 38, 52, 47, 58, 51, 64, 60, 72, 66, 79, 74, 86, 80, 92];

/* ── Shared shells ─────────────────────────────────────────────────────── */

function Chrome({ url, tag }) {
  return (
    <div className="l-chrome">
      <span className="l-chrome-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="l-chrome-url">{url}</span>
      {tag ? <span className="l-chrome-tag">{tag}</span> : null}
    </div>
  );
}

/* ── Pinned "gap" vignettes ────────────────────────────────────────────── */

export function MenuVignette() {
  return (
    <div className="l-vig l-vig--menu">
      <div className="l-vig-head">
        <LuQrCode aria-hidden /> Printed menu · spring
      </div>
      <div className="l-vig-body">
        <p className="l-vig-kicker">Carta</p>
        <div className="l-menu">
          <div className="l-menu-row">
            <span>Beef short rib</span>
            <b>28</b>
          </div>
          <div className="l-menu-row">
            <span>Spring pea risotto</span>
            <b>19</b>
          </div>
          <div className="l-menu-row">
            <span>Rhubarb tart</span>
            <b>11</b>
          </div>
        </div>
        <p className="l-change-note">
          <LuRefreshCw size={11} aria-hidden />
          <span>
            Prices moved to <b>the summer menu</b> · code unchanged
          </span>
        </p>
        <p className="l-vig-code">short.link/menu</p>
      </div>
    </div>
  );
}

export function PosterVignette() {
  return (
    <div className="l-vig l-vig--poster">
      <div className="l-vig-head l-vig-head--dark">
        <LuQrCode aria-hidden /> Poster · 500 copies
      </div>
      <div className="l-vig-body">
        <p className="l-vig-kicker l-vig-kicker--dark">Summer sessions</p>
        <p className="l-poster-title">
          LISTEN
          <br />
          IN THE PARK
        </p>
        <p className="l-poster-when">Fri 12 · 19:00</p>
        <div className="l-poster-foot">
          <span className="l-poster-qr">
            <QRCode value="https://short.link/park" size={30} fgColor="#17170f" bgColor="#f6f5f1" />
          </span>
          <span className="l-vig-code l-vig-code--dark">short.link/park</span>
        </div>
        <p className="l-vig-caption l-vig-caption--dark">Venue changed once. The poster still works.</p>
      </div>
    </div>
  );
}

export function ReceiptVignette() {
  return (
    <div className="l-vig l-vig--receipt">
      <div className="l-vig-head">
        <LuQrCode aria-hidden /> Receipt · every order
      </div>
      <div className="l-vig-body l-vig-body--receipt">
        <div className="l-receipt-top">
          <span>Café Linden</span>
          <span>ORDER 2204</span>
        </div>
        <div className="l-receipt-line">
          <span>2 × oat latte</span>
          <span>9.00</span>
        </div>
        <div className="l-receipt-line l-receipt-line--muted">
          <span>2 items · card</span>
          <span />
        </div>
        <div className="l-receipt-line l-receipt-line--total">
          <span>Total</span>
          <span>9.00</span>
        </div>
        <div className="l-receipt-foot">
          <span>Survey</span>
          <span>short.link/2204</span>
        </div>
      </div>
      {/* The card's line about the change stays outside the slip, so it reads as
          the note beside the artifact rather than as something printed on it. */}
      <p className="l-vig-caption l-receipt-caption">Survey vendor replaced; the printed line still resolves.</p>
    </div>
  );
}

export function BioVignette() {
  return (
    <div className="l-vig">
      <div className="l-vig-head">
        <LuLink aria-hidden /> Bio · 12k followers
      </div>
      <div className="l-vig-body l-vig-body--bio">
        <div className="l-bio-id">
          <Avatar seed="mara.studio" className="l-bio-avatar" />
          <div>
            <p className="l-bio-name">mara.studio</p>
            <p className="l-bio-sub">Design notes, weekly</p>
          </div>
        </div>
        <p className="l-vig-code">short.link/design-notes</p>
        <div className="l-bio-links">
          {["Latest issue", "Work", "Shop"].map((label, i) => (
            <div className="l-bio-link" key={label}>
              <span>{label}</span>
              <span className="l-bio-slug">short.link/{["issue", "work", "shop"][i]}</span>
            </div>
          ))}
        </div>
        <p className="l-vig-caption">Issue pages rotate every week. The code doesn't.</p>
      </div>
    </div>
  );
}

/* ── One-hop trace ─────────────────────────────────────────────────────── */

export function TraceDemo() {
  /* A trace is a timeline, so the panel is one: what happened, what it cost,
     and a bar you can read at a glance. The last stage is off the path, which
     is why its bar is empty. */
  const stages = [
    { k: "Request", main: "GET /x7k2", aside: "TLS 1.3", ms: 2 },
    { k: "Cache", main: "link:x7k2", aside: "hit at the edge", ms: 1 },
    { k: "Redirect", main: "302", aside: "example.com", ms: 9 },
    { k: "Analytics", main: "click queued", aside: "after the response", ms: 0, async: true },
  ];
  const total = stages.reduce((sum, stage) => sum + stage.ms, 0);

  return (
    <div className="l-panel">
      <Chrome url="short.link/x7k2 → example.com" tag="302 · single hop" />
      <div className="l-trace">
        {stages.map((stage) => (
          <div className={stage.async ? "l-trace-row l-trace-row--async" : "l-trace-row"} key={stage.k}>
            <span className="l-trace-stage">{stage.k}</span>
            <span className="l-trace-value">
              <b>{stage.main}</b>
              <span>{stage.aside}</span>
            </span>
            <span className="l-trace-time">
              <span className="l-trace-ms">{stage.async ? "async" : `${stage.ms} ms`}</span>
              <span className="l-trace-bar" aria-hidden="true">
                <i style={{ width: `${total ? (stage.ms / total) * 100 : 0}%` }} />
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TraceSpecs() {
  const specs = [
    { big: "302", label: "one redirect, no interstitial" },
    { big: "86,400 s", label: "cached at the edge of the redirect" },
    { big: "0", label: "database writes the visitor waits on" },
  ];
  return (
    <div className="l-spec-grid">
      {specs.map((spec) => (
        <div className="l-spec" key={spec.big}>
          <b>{spec.big}</b>
          <span>{spec.label}</span>
        </div>
      ))}
    </div>
  );
}

/* ── Analytics preview (sample data, labelled) ─────────────────────────── */

export function AnalyticsDemo() {
  /* Top four plus the remainder, so the column adds up to a hundred and the
     reader is not left doing the arithmetic on what is missing. */
  const countries = [
    { code: "US", name: "United States", value: 38 },
    { code: "DE", name: "Germany", value: 14 },
    { code: "IN", name: "India", value: 9 },
    { code: "GB", name: "United Kingdom", value: 7 },
  ];
  const countriesRest = 100 - countries.reduce((sum, row) => sum + row.value, 0);
  const devices = [
    { icon: LuSmartphone, label: "Mobile", value: 68 },
    { icon: LuMonitor, label: "Desktop", value: 27 },
    { icon: LuTablet, label: "Tablet", value: 5 },
  ];

  return (
    <div className="l-analytics-grid">
      <div className="l-panel">
        <div className="l-analytics-head">
          <div>
            <span className="l-kicker">Clicks · last 6 months</span>
            <p className="l-analytics-num" style={{ margin: "6px 0 0" }}>
              1,284 <small>+18.4%</small>
            </p>
          </div>
          <div className="l-analytics-meta">
            <span className="l-sample-chip">Sample data</span>
            <span className="l-tag l-tag--soft">short.link/spring-drop</span>
          </div>
        </div>
        <div className="l-chart" aria-hidden="true">
          {BARS.map((height, i) => (
            <span key={i} style={{ height: `${height}%` }} />
          ))}
        </div>
        <div className="l-chart-axis" aria-hidden="true">
          <span>Sep</span>
          <span>Oct</span>
          <span>Nov</span>
          <span>Dec</span>
          <span>Jan</span>
          <span>Feb</span>
        </div>
        <div className="l-metric-row">
          <div className="l-metric">
            <span className="l-kicker">Visitors</span>
            <b>892</b>
          </div>
          <div className="l-metric">
            <span className="l-kicker">Countries</span>
            <b>24</b>
          </div>
          <div className="l-metric">
            <span className="l-kicker">Top device</span>
            <b>Mobile</b>
          </div>
        </div>
      </div>

      <div className="l-panel l-breakdown">
        <div className="l-demo-head">
          <LuGlobe size={12} aria-hidden /> Countries
        </div>
        <div className="l-list">
          {countries.map(({ code, name, value }) => (
            <div className="l-list-row" key={name}>
              <span className="l-list-mark">{code}</span>
              <span className="l-list-name">{name}</span>
              <span className="l-bar">
                <i style={{ width: `${value}%` }} />
              </span>
              <b>{value}%</b>
            </div>
          ))}
          <div className="l-list-row l-list-row--rest">
            <span className="l-list-mark" aria-hidden="true" />
            <span className="l-list-name">Other</span>
            <span className="l-bar">
              <i style={{ width: `${countriesRest}%` }} />
            </span>
            <b>{countriesRest}%</b>
          </div>
        </div>
        <div className="l-demo-head l-demo-head--sub">
          <LuServer size={12} aria-hidden /> Devices
        </div>
        <div className="l-list">
          {devices.map(({ icon: Icon, label, value }) => (
            <div className="l-list-row" key={label}>
              <span className="l-list-mark">
                <Icon size={12} aria-hidden />
              </span>
              <span className="l-list-name">{label}</span>
              <span className="l-bar">
                <i style={{ width: `${value}%` }} />
              </span>
              <b>{value}%</b>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Repoint ───────────────────────────────────────────────────────────── */

/* The campaign the same code has been through. The rail is the whole
   interaction: drag the peg, or click a stop, or use the arrow keys. */
const REPOINTS = [
  { name: "spring", when: "Mar" },
  { name: "summer", when: "Jun" },
  { name: "autumn", when: "Sep" },
];

export function RepointDemo() {
  const [index, setIndex] = useState(1);
  const [preview, setPreview] = useState(1);
  const [touched, setTouched] = useState(false);
  const [copied, setCopied] = useState(null);
  const railRef = useRef(null);
  const x = useMotionValue(0);
  const reduce = useReducedMotion();
  const copyTimer = useRef(null);

  const inView = useInView(railRef, { once: true, amount: 0.6 });
  const nudged = useRef(false);

  const last = REPOINTS.length - 1;
  const applied = touched && index > 0;
  const shown = touched ? preview : index;

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  /* One nudge, the first time the rail is on screen: a peg that moves once reads
     as a control, where a peg that never moves reads as an indicator. */
  useEffect(() => {
    if (!inView || nudged.current || reduce) return;
    nudged.current = true;
    animate(x, [0, 7, 0], { duration: 0.85, ease: "easeInOut", delay: 0.35 });
  }, [inView, reduce, x]);

  /* Which stop the pointer is nearest, from any x inside the rail. */
  const stopAt = (clientX) => {
    const rail = railRef.current?.getBoundingClientRect();
    if (!rail) return index;
    const ratio = (clientX - rail.left) / rail.width;
    return Math.max(0, Math.min(last, Math.round(ratio * last)));
  };

  /* The peg follows the pointer; what the card says follows the peg. State only
     changes when it would cross a stop, so a drag does not re-render per frame. */
  useMotionValueEvent(x, "change", (offset) => {
    const rail = railRef.current?.getBoundingClientRect();
    if (!rail) return;
    const base = rail.left + (index / last) * rail.width;
    setPreview(stopAt(base + offset));
  });

  const settle = (next) => {
    setTouched(true);
    setIndex(next);
    setPreview(next);
    /* Move the peg's own offset so the jump to the new stop is invisible, then
       let it spring back: the peg lands under the pointer, not beside it. */
    const rail = railRef.current?.getBoundingClientRect();
    if (rail && next !== index) {
      const delta = ((index - next) / last) * rail.width;
      x.set(x.get() + delta);
    }
    animate(x, 0, reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 });
  };

  const onKeyDown = (event) => {
    const keys = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 };
    let next = null;
    if (event.key in keys) next = Math.max(0, Math.min(last, index + keys[event.key]));
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = last;
    if (next === null) return;
    event.preventDefault();
    settle(next);
  };

  const copyCode = async (which) => {
    try {
      await navigator.clipboard.writeText("https://short.link/launch");
      setCopied(which);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(null), 1600);
    } catch {
      /* No confirmation if the clipboard refused - a fake tick is worse. */
    }
  };

  const codeBar = (which) => (
    <div className="l-code-line">
      <span>short.link/</span>
      <b>launch</b>
      <button
        type="button"
        className="l-copy-btn"
        onClick={() => copyCode(which)}
        aria-label="Copy short.link/launch"
      >
        {copied === which ? <LuCheck size={12} aria-hidden /> : <LuCopy size={12} aria-hidden />}
      </button>
    </div>
  );

  return (
    <div>
      <div className="l-repoint">
        <div className="l-repoint-card">
          <header>
            <LuLink size={12} aria-hidden /> Before
          </header>
          {codeBar("before")}
          <div className="l-dest">
            example.com/<span className="l-diff">spring</span>-launch
          </div>
          <p className="l-small l-repoint-note">Printed on 500 cards in March.</p>
        </div>

        <div className={applied ? "l-repoint-card l-repoint-card--live" : "l-repoint-card"}>
          <header>
            <LuRefreshCw size={12} aria-hidden /> After
          </header>
          {codeBar("after")}
          <div className={applied ? "l-dest l-dest--changed" : "l-dest"}>
            example.com/
            <motion.span
              key={REPOINTS[shown].name}
              className={applied ? "l-diff l-diff--applied" : "l-diff l-diff--new"}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduce ? 0 : 0.22, ease: EASE }}
            >
              {REPOINTS[shown].name}
            </motion.span>
            -launch
          </div>

          <div className="l-rail-wrap">
            <div className="l-rail-head">
              <span className="l-rail-caption">Change the destination</span>
              <span className="l-rail-fact">500 cards printed · 0 reprints</span>
            </div>
            <div
              className="l-rail"
              ref={railRef}
              onPointerDown={(event) => {
                /* The whole track is a target: the peg is small and the stops
                   are 150px apart, so pointing at a month should just work. */
                if (event.target.closest(".l-rail-peg, .l-rail-label")) return;
                settle(stopAt(event.clientX));
              }}
            >
              <div className="l-rail-track" aria-hidden="true">
                <span
                  className="l-rail-fill"
                  style={{ width: `${(shown / last) * 100}%` }}
                />
              </div>
              {REPOINTS.map((stop, i) => (
                <span
                  key={stop.name}
                  className={i <= shown ? "l-rail-tick l-rail-tick--on" : "l-rail-tick"}
                  style={{ left: `${(i / last) * 100}%` }}
                  aria-hidden="true"
                />
              ))}
              <div className="l-rail-seat" style={{ left: `${(index / last) * 100}%` }}>
                <motion.div
                  className="l-rail-peg"
                  style={{ x }}
                  drag="x"
                  dragConstraints={railRef}
                  dragElastic={0.1}
                  dragMomentum={false}
                  onDragStart={() => setTouched(true)}
                  onDragEnd={() => settle(preview)}
                  onKeyDown={onKeyDown}
                  role="slider"
                  tabIndex={0}
                  aria-label="Destination the code points at"
                  aria-orientation="horizontal"
                  aria-valuemin={0}
                  aria-valuemax={last}
                  aria-valuenow={index}
                  aria-valuetext={`${REPOINTS[index].when}, example.com/${REPOINTS[index].name}-launch`}
                >
                  <span className="l-rail-grip" aria-hidden="true" />
                </motion.div>
              </div>
              <div className="l-rail-labels">
                {REPOINTS.map((stop, i) => (
                  <button
                    key={stop.name}
                    type="button"
                    className={i === index ? "l-rail-label l-rail-label--on" : "l-rail-label"}
                    style={{ left: `${(i / last) * 100}%` }}
                    onClick={() => settle(i)}
                    aria-pressed={i === index}
                  >
                    <b>{stop.name}</b>
                    {i === 0 ? `${stop.when} · printed` : stop.when}
                  </button>
                ))}
              </div>
            </div>
            {/* The hint fades rather than unmounting: collapsing it would shift
                the card, and everything below it, under the pointer mid-drag. */}
            <motion.p
              className="l-rail-hint"
              animate={{ opacity: touched ? 0 : 1 }}
              aria-hidden={touched}
              transition={{ duration: reduce ? 0 : 0.25 }}
            >
              Drag the peg to another month.
            </motion.p>
          </div>

          <p className="l-small l-repoint-note">Same code. Nothing already shared or printed needs to change.</p>
        </div>
      </div>

      <div className="l-step-result" role="status">
        <LuCheck size={13} className="l-step-icon" aria-hidden />
        <span className="l-step-text">
          {applied ? "Destination updated · 0 reprints · click history kept" : "The demo is a preview, not a real link."}
        </span>
        <span className="l-tag l-tag--soft l-push">editable any time</span>
      </div>
    </div>
  );
}

export function QrPrintDemo() {
  return (
    <div className="l-bento">
      {/* The hero of the set: the file itself, at a size you could scan. */}
      <div className="l-bento-card l-qr-card">
        <span className="l-kicker">Every link, downloadable</span>
        <div className="l-qr-tile">
          <QRCode value="https://short.link/spring-drop" size={186} fgColor="#191810" bgColor="#ffffff" />
        </div>
        <div className="l-qr-foot">
          <p className="l-qr-code">short.link/spring-drop</p>
          <p className="l-qr-note">PNG, generated in your browser. No third-party QR service.</p>
        </div>
      </div>

      <div className="l-bento-card">
        <span className="l-kicker">Print</span>
        <h3>Menus, posters, packaging</h3>
        <p>One code per surface, or one code for all of them — the destination is the only thing you change later.</p>
        <div className="l-example">
          <span className="l-example-label">Table card</span>
          <span className="l-example-code">short.link/menu</span>
        </div>
      </div>

      <div className="l-bento-card">
        <span className="l-kicker">Screen</span>
        <h3>Bios, emails, cold outreach</h3>
        <p>Short links stay readable when a platform truncates them, and you can see which channel produced the click.</p>
        <div className="l-example">
          <span className="l-example-label">Bio link</span>
          <span className="l-example-code">short.link/issue-42</span>
        </div>
      </div>
    </div>
  );
}

/* ── Developers ────────────────────────────────────────────────────────── */

export function DevDemo() {
  return (
    <div className="l-panel l-dev-panel">
      <Chrome url="api.short.link/v1/links" tag="Scoped key" />
      <pre className="l-code l-code--flush">
        <span className="c"># create a link with a scoped key</span>
        {"\n"}
        <span className="k">curl</span> -X POST https://api.short.link/v1/links<span className="l-code-bs"> \</span>{"\n"}
        {"  "}-H <span className="s">&quot;Authorization: Bearer sk_write_…&quot;</span><span className="l-code-bs"> \</span>{"\n"}
        {"  "}-d <span className="s">&apos;{"{"}&quot;url&quot;:&quot;example.com/spring&quot;{"}"}&apos;</span>
        {"\n\n"}
        <span className="c"># the MCP endpoint exposes the same tools</span>
        {"\n"}
        <span className="s">create_short_link</span> · <span className="s">list_links</span> ·{" "}
        <span className="s">get_analytics</span> · <span className="s">update_destination</span>
      </pre>
      {/* What comes back, which is the half of the call a developer reads second. */}
      <div className="l-code-res">
        <span className="l-code-status">201</span>
        <code>
          <span className="q">&quot;code&quot;</span>:<span className="v">&quot;kR7mQ2&quot;</span>,{" "}
          <span className="q">&quot;short&quot;</span>:<span className="v">&quot;short.link/kR7mQ2&quot;</span>
        </code>
      </div>
    </div>
  );
}


