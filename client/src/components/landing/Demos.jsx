import { useState } from "react";
import QRCode from "react-qr-code";
import {
  LuArrowRight,
  LuCheck,
  LuCircleCheck,
  LuClock,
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
import { shortLinkUrl } from "../../config/urls";

const SAMPLE = "https://example.com/spring-campaign?utm=newsletter";

/* Chart values for the analytics preview. Sample data, labelled as such. */
const BARS = [32, 44, 38, 52, 47, 58, 51, 64, 60, 72, 66, 79, 74, 86, 80, 92];

/* ── Shared shells ─────────────────────────────────────────────────────── */

export function Chrome({ url, tag }) {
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
        <p style={{ margin: 0, fontSize: 10, letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--ink-4)" }}>
          Carta
        </p>
        <div className="l-menu-row" style={{ marginTop: 6 }}>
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
        <div className="l-change-note">
          <LuRefreshCw size={11} aria-hidden />
          <span>
            Prices moved to <b>the summer menu</b> · code unchanged
          </span>
        </div>
        <div style={{ marginTop: 8 }}>
          <span className="l-code-chip">
            <LuLink size={9} aria-hidden /> short.link/menu
          </span>
        </div>
      </div>
    </div>
  );
}

export function PosterVignette() {
  return (
    <div className="l-vig l-vig--poster">
      <div className="l-vig-head" style={{ background: "#211f17", borderColor: "#302e24", color: "#8b8677" }}>
        <LuQrCode aria-hidden /> Poster · 500 copies
      </div>
      <div className="l-vig-body">
        <p
          style={{
            margin: 0,
            fontSize: 21,
            fontWeight: 500,
            letterSpacing: "-0.03em",
            lineHeight: 1.05,
          }}
        >
          LISTEN
          <br />
          IN THE PARK
        </p>
        <p style={{ margin: "6px 0 0", fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase", opacity: 0.6 }}>
          Fri 12 · 19:00
        </p>
        <div style={{ marginTop: 10, display: "flex", alignItems: "flex-end", gap: 10 }}>
          <span
            aria-hidden="true"
            style={{
              width: 34,
              height: 34,
              background:
                "repeating-conic-gradient(#f6f5f1 0% 25%, #17170f 0% 50%) 50% / 8px 8px",
              borderRadius: 4,
            }}
          />
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "#f6f5f1" }}>short.link/park</span>
        </div>
        <p style={{ margin: "8px 0 0", fontSize: 10, lineHeight: 1.4, color: "#a8a392" }}>
          Venue changed once. The poster still works.
        </p>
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
      <div className="l-vig-body">
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, color: "var(--ink-3)", lineHeight: 1.75 }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>ORDER 2204</span>
            <span>2 items</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>2 × oat latte</span>
            <span>9.00</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", color: "var(--ink)" }}>
            <span>survey →</span>
            <span>short.link/2204</span>
          </div>
        </div>
        <p style={{ margin: "8px 0 0", fontSize: 10.5, color: "var(--ink-3)" }}>
          Survey vendor replaced; the printed line still resolves.
        </p>
      </div>
    </div>
  );
}

export function BioVignette() {
  return (
    <div className="l-vig">
      <div className="l-vig-head">
        <LuLink aria-hidden /> Bio · 12k followers
      </div>
      <div className="l-vig-body">
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span
            aria-hidden="true"
            style={{ width: 24, height: 24, borderRadius: 999, background: "var(--surface-3)" }}
          />
          <div>
            <p style={{ margin: 0, fontSize: 11.5, fontWeight: 500, color: "var(--ink)" }}>mara.studio</p>
            <p style={{ margin: 0, fontSize: 10, color: "var(--ink-4)" }}>Design notes, weekly</p>
          </div>
        </div>
        <div style={{ marginTop: 8, display: "grid", gap: 4 }}>
          {["Latest issue", "Work", "Shop"].map((label, i) => (
            <div
              key={label}
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "5px 7px",
                border: "1px solid var(--line)",
                borderRadius: 6,
                fontSize: 10.5,
                color: "var(--ink-2)",
              }}
            >
              <span>{label}</span>
              <span style={{ fontFamily: "var(--font-mono)", color: "var(--ink-4)" }}>
                short.link/{["issue", "work", "shop"][i]}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Pinned three-step demos ───────────────────────────────────────────── */

export function CreateDemo({ code = "x7k2" }) {
  return (
    <div className="l-step-pane">
      <Chrome url="short.link — guest" tag="No account" />
      <div className="l-demo-body">
        <p className="l-kicker">Paste a long address</p>
        <div className="l-field-row" style={{ marginTop: 7 }}>
          <LuLink size={13} aria-hidden />
          <span className="l-mono" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {SAMPLE}
          </span>
        </div>
        <div style={{ marginTop: 8, display: "flex", gap: 8, alignItems: "center" }}>
          <span className="l-btn l-btn--sm" style={{ pointerEvents: "none" }}>
            Shorten link
            <LuArrowRight size={13} aria-hidden />
          </span>
          <span className="l-small" style={{ fontSize: 11.5 }}>
            One guest link per browser
          </span>
        </div>

        <div className="l-step-result">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="l-kicker">Live now</span>
            <span className="l-tag l-tag--warn" style={{ marginLeft: "auto" }}>
              <LuClock size={10} aria-hidden /> 24 h
            </span>
          </div>
          <div className="l-step-result-code" style={{ marginTop: 6 }}>
            {shortLinkUrl(code)}
            <LuCopy size={13} style={{ color: "var(--ink-4)" }} aria-hidden />
          </div>
          <div className="l-step-result-foot">
            <span>
              <LuCheck size={11} aria-hidden /> created without an account
            </span>
            <span style={{ marginLeft: "auto", color: "var(--ink-4)" }}>302 · single hop</span>
          </div>
        </div>

        <div className="l-step-facts">
          <div>
            <b>24 h</b>
            <span>guest lifetime</span>
          </div>
          <div>
            <b>1</b>
            <span>guest link per browser</span>
          </div>
          <div>
            <b>0</b>
            <span>cards or confirmations</span>
          </div>
        </div>
        <p className="l-small" style={{ marginTop: 10 }}>
          Expires in 24 hours unless you keep it. Signing up in this browser converts the same code.
        </p>
      </div>
    </div>
  );
}

export function ShareDemo() {
  return (
    <div className="l-step-pane">
      <Chrome url="short.link/x7k2 — share" tag="Print & post" />
      <div className="l-demo-body">
        <div style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr)", gap: 12, alignItems: "start" }}>
          <div className="l-qr">
            <QRCode value="https://short.link/x7k2" size={92} fgColor="#191810" bgColor="#ffffff" />
          </div>
          <div style={{ display: "grid", gap: 8 }}>
            <p className="l-kicker">Same code, every surface</p>
            {[
              ["Printed menu", "short.link/menu"],
              ["Poster", "short.link/park"],
              ["Email footer", "short.link/x7k2"],
            ].map(([where, code]) => (
              <div key={where} className="l-field-row" style={{ height: 34 }}>
                <span style={{ fontSize: 12 }}>{where}</span>
                <span className="l-mono" style={{ marginLeft: "auto", fontSize: 11 }}>
                  {code}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="l-print-sheet" style={{ marginTop: 12 }}>
          <b>Scans land on the same link</b>
          <span className="l-mono">PNG · any size · no expiry on account links</span>
        </div>

        <div className="l-step-facts">
          <div>
            <b>PNG</b>
            <span>downloaded QR</span>
          </div>
          <div>
            <b>302</b>
            <span>per scan</span>
          </div>
          <div>
            <b id="share-yes">Yes</b>
            <span>one code, all surfaces</span>
          </div>
        </div>
        <div className="l-step-result-foot">
          <span>
            <LuQrCode size={11} aria-hidden /> QR generated in the browser
          </span>
          <span style={{ marginLeft: "auto", color: "var(--ink-4)" }}>same destination, same history</span>
        </div>
      </div>
    </div>
  );
}

export function ConvertDemo() {
  return (
    <div className="l-step-pane">
      <Chrome url="short.link — account" tag="Kept" />
      <div className="l-demo-body">
        <p className="l-kicker">Guest link → account link</p>
        <div className="l-convert" style={{ marginTop: 8 }}>
          <div className="l-convert-row">
            <LuClock size={13} aria-hidden />
            Guest link <span className="l-mono">x7k2</span>
            <span className="l-tag l-tag--warn">24 h</span>
          </div>
          <div className="l-convert-row">
            <LuCircleCheck size={13} aria-hidden style={{ color: "var(--success)" }} />
            Account link <span className="l-mono">x7k2</span>
            <span className="l-tag l-tag--ok">No expiry</span>
          </div>
          <div className="l-convert-row">
            <LuRefreshCw size={13} aria-hidden />
            Clicks migrated <span className="l-mono">41</span>
            <span className="l-tag l-tag--soft">Same history</span>
          </div>
        </div>

        <div className="l-step-result" style={{ marginTop: 12 }}>
          <div className="l-kicker">What changes</div>
          <div className="l-step-result-foot" style={{ borderTop: 0, paddingTop: 6, marginTop: 4 }}>
            <span>same short code</span>
            <span>same destination</span>
            <span>links no longer expire</span>
          </div>
        </div>

        <div className="l-step-facts">
          <div>
            <b>0</b>
            <span>codes to reprint</span>
          </div>
          <div>
            <b>&infin;</b>
            <span>account link life</span>
          </div>
          <div>
            <b>Same</b>
            <span>click history</span>
          </div>
        </div>
        <p className="l-small" style={{ marginTop: 10 }}>
          Conversion happens on signup, verify or login in the same browser. If the guest link has already expired,
          there is nothing to keep.
        </p>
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
  const countries = [
    ["United States", 38],
    ["Germany", 14],
    ["India", 9],
    ["United Kingdom", 7],
  ];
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

      <div className="l-panel">
        <div className="l-demo-head">
          <LuGlobe size={12} aria-hidden /> Countries
        </div>
        <div className="l-list">
          {countries.map(([name, value]) => (
            <div className="l-list-row" key={name}>
              <span style={{ flex: "none", width: 108 }}>{name}</span>
              <span className="l-bar">
                <i style={{ width: `${value * 2.4}%` }} />
              </span>
              <b>{value}%</b>
            </div>
          ))}
        </div>
        <div className="l-demo-head" style={{ borderTop: "1px solid var(--line)", borderBottom: 0 }}>
          <LuServer size={12} aria-hidden /> Devices
        </div>
        <div className="l-list">
          {devices.map(({ icon: Icon, label, value }) => (
            <div className="l-list-row" key={label}>
              <Icon size={12} aria-hidden />
              <span>{label}</span>
              <span className="l-bar" style={{ maxWidth: 120, marginLeft: "auto" }}>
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

