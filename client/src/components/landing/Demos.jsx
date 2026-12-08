import { useState } from "react";
import QRCode from "react-qr-code";
import Avatar from "../ui/Avatar";
import {
  LuArrowRight,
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
  const rows = [
    { k: "Request", v: "GET short.link/x7k2", tag: "HTTPS" },
    { k: "Response", v: "302 Found · Location: example.com/spring", tag: "12 ms" },
    { k: "Cache", v: "link:x7k2 · Redis hit", tag: "TTL 86400s" },
    { k: "Analytics", v: "click queued · off the request path", tag: "no wait" },
  ];
  return (
    <div className="l-panel">
      <Chrome url="short.link/x7k2 → example.com/spring" tag="One hop" />
      <div className="l-trace">
        {rows.map((row) => (
          <div className="l-trace-row" key={row.k}>
            <span className="l-mono">{row.k}</span>
            <span style={{ minWidth: 0 }}>
              <b className="l-mono" style={{ fontSize: 11.5 }}>
                {row.v}
              </b>
            </span>
            <span className="l-tag l-tag--soft">{row.tag}</span>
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
          <span className="l-tag l-tag--soft" style={{ marginLeft: "auto" }}>
            short.link/spring-drop
          </span>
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
        <p className="l-sample-note">Analytics preview · sample link</p>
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

export function RepointDemo() {
  const [updated, setUpdated] = useState(false);
  return (
    <div>
      <div className="l-repoint">
        <div className="l-repoint-card">
          <header>
            <LuLink size={12} aria-hidden /> Before
          </header>
          <div className="l-code-line">
            <span>short.link/</span>
            <b>launch</b>
            <LuCopy size={12} style={{ marginLeft: "auto", opacity: 0.6 }} aria-hidden />
          </div>
          <div className="l-dest" style={{ marginTop: 10 }}>
            example.com/spring-launch
          </div>
          <p className="l-small" style={{ marginTop: 8 }}>
            Printed on 500 cards in March.
          </p>
        </div>

        <div className="l-repoint-card">
          <header>
            <LuRefreshCw size={12} aria-hidden /> After
          </header>
          <div className="l-code-line">
            <span>short.link/</span>
            <b>launch</b>
            <LuCopy size={12} style={{ marginLeft: "auto", opacity: 0.6 }} aria-hidden />
          </div>
          <div className={updated ? "l-dest l-dest--changed" : "l-dest"} style={{ marginTop: 10 }}>
            example.com/summer-launch
          </div>
          <button
            type="button"
            className="l-btn l-btn--ghost l-btn--sm"
            style={{ marginTop: 10 }}
            onClick={() => setUpdated((value) => !value)}
          >
            {updated ? "Reset the demo" : "Change the destination"}
            <LuArrowRight size={13} aria-hidden />
          </button>
          <p className="l-small" style={{ marginTop: 8 }}>
            Same code. Nothing already shared or printed needs to change.
          </p>
        </div>
      </div>

      <div
        className="l-step-result"
        style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 10 }}
        role="status"
      >
        <LuCheck size={13} style={{ color: "var(--success)" }} aria-hidden />
        <span style={{ fontSize: 12.5, color: "var(--ink-2)" }}>
          {updated ? "Destination updated · 0 reprints · click history kept" : "The demo is a preview, not a real link."}
        </span>
        <span className="l-tag l-tag--soft" style={{ marginLeft: "auto" }}>
          editable any time
        </span>
      </div>
    </div>
  );
}

/* ── QR and print ──────────────────────────────────────────────────────── */

export function QrPrintDemo() {
  return (
    <div className="l-bento">
      <div className="l-bento-card">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <LuQrCode size={14} aria-hidden />
          <span className="l-kicker">Every link, downloadable</span>
        </div>
        <div className="l-qr" style={{ margin: "6px auto 0" }}>
          <QRCode value="https://short.link/spring-drop" size={148} fgColor="#191810" bgColor="#ffffff" />
        </div>
        <div style={{ textAlign: "center" }}>
          <p className="l-mono" style={{ fontSize: 13, margin: 0, color: "var(--ink)" }}>
            short.link/spring-drop
          </p>
          <p className="l-small" style={{ marginTop: 4 }}>
            PNG, generated in your browser. No third-party QR service.
          </p>
        </div>
      </div>

      <div className="l-bento-card">
        <span className="l-kicker">Print</span>
        <h3>Menus, posters, packaging</h3>
        <p>One code per surface, or one code for all of them — the destination is the only thing you change later.</p>
        <div className="l-print-sheet" style={{ marginTop: "auto" }}>
          <b>Table card</b>
          <span className="l-mono">short.link/menu</span>
        </div>
      </div>

      <div className="l-bento-card">
        <span className="l-kicker">Screen</span>
        <h3>Bios, emails, cold outreach</h3>
        <p>Short links stay readable when a platform truncates them, and you can see which channel produced the click.</p>
        <div className="l-field-row" style={{ marginTop: "auto", height: 34 }}>
          <LuSmartphone size={12} aria-hidden />
          <span className="l-mono" style={{ fontSize: 11 }}>
            short.link/issue-42
          </span>
        </div>
      </div>
    </div>
  );
}

/* ── Developers ────────────────────────────────────────────────────────── */

export function DevDemo() {
  return (
    <div className="l-panel">
      <Chrome url="api.short.link/v1/links" tag="Scoped key" />
      <pre className="l-code" data-lenis-prevent style={{ borderRadius: 0 }}>
        <span className="c"># create a link with a scoped key</span>
        {"\n"}
        <span className="k">curl</span> -X POST https://api.short.link/v1/links \{"\n"}
        {"  "}-H <span className="s">&quot;Authorization: Bearer sk_write_…&quot;</span> \{"\n"}
        {"  "}-d <span className="s">&apos;{"{"}&quot;url&quot;:&quot;example.com/spring&quot;{"}"}&apos;</span>
        {"\n\n"}
        <span className="c"># the MCP endpoint exposes the same tools</span>
        {"\n"}
        create_short_link · list_links · get_analytics · update_destination
      </pre>
      <div className="l-devs" style={{ padding: "0 14px 14px", marginTop: 0 }}>
        <div>
          <b>read / write keys</b>
          Scoped per key, revocable from settings.
        </div>
        <div>
          <b>/mcp</b>
          Works with an assistant or a script.
        </div>
        <div>
          <b>same limits</b>
          One link per destination, no cap per account.
        </div>
      </div>
    </div>
  );
}

