import Hint from "../ui/Hint";
import {
  useState,
  useId,
  useEffect,
  useMemo,
  useRef,
  useCallback,
} from "react";
import { createPortal } from "react-dom";
import useDragToDismiss from "../../hooks/useDragToDismiss";
import {
  LuChartColumn,
  LuChartLine,
  LuMaximize2,
  LuSearch,
  LuX,
} from "react-icons/lu";
import {
  Area,
  Bar,
  Line,
  ComposedChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  usePlotArea,
  XAxis,
  YAxis,
} from "recharts";

const tick = {
  fontSize: 12,
  fill: "var(--ink-3)",
  fontFamily: "var(--font-sans)",
};
const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const measures = [
  { key: "clicks", label: "Clicks" },
  { key: "visitors", label: "Unique visitors" },
];

function TrafficTooltip({ active, payload }) {
  const plot = usePlotArea();
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="g-chart-tip" role="status" style={{ maxWidth: plot?.width }}>
      <div className="g-tip-head">{point.period}</div>
      {point.days > 1 && <div>Daily averages</div>}
      {measures
        .filter(({ key }) => payload.some((item) => item.dataKey === key))
        .map(({ key, label }) => (
          <div className="traffic-reading" key={key}>
            <span className="traffic-key" data-series={key} />
            {label}
            <strong>
              {point[key].toLocaleString(undefined, {
                maximumFractionDigits: 2,
              })}
            </strong>
          </div>
        ))}
    </div>
  );
}

export function TrafficChart({ data }) {
  const gradient = useId();
  const [hidden, setHidden] = useState(null);
  const span = data[0]?.days ?? 1;
  const single = data.length === 1;
  const [bars, setBars] = useState(false);
  const peak = data.reduce(
    (best, point) => (!best || point.clicks > best.clicks ? point : best),
    null,
  );
  const busy = data.reduce((sum, point) => sum + Number(point.clicks > 0), 0);
  return (
    <section className="panel traffic" aria-label="Traffic">
      <div className="panel-head">
        <div>
          <h2 className="panel-title">Traffic trends</h2>
          <p className="panel-sub">
            {span === 1
              ? "Daily counts"
              : "Daily averages in " + span + "-day groups"}
          </p>
        </div>
        <div
          className="traffic-legend"
          role="group"
          aria-label="Visible series"
        >
          {measures.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={hidden !== key}
              onClick={() => setHidden(hidden === key ? null : key)}
            >
              <span className="traffic-key" data-series={key} />
              {label}
            </button>
          ))}
        </div>
        <div
          className="segmented chart-style"
          role="group"
          aria-label="Chart style"
        >
          <Hint text="Line chart">
            <button
              type="button"
              aria-label="Line chart"
              aria-pressed={!bars}
              onClick={() => setBars(false)}
            >
              <LuChartLine size={17} />
            </button>
          </Hint>
          <Hint text="Bar chart">
            <button
              type="button"
              aria-label="Bar chart"
              aria-pressed={bars}
              onClick={() => setBars(true)}
            >
              <LuChartColumn size={17} />
            </button>
          </Hint>
        </div>
      </div>
      <div className="traffic-plot">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 12, right: 20, bottom: 8, left: 0 }}
            accessibilityLayer
            title="Daily clicks and unique visitors"
          >
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="var(--chart-1)"
                  stopOpacity={0.35}
                />
                <stop
                  offset="100%"
                  stopColor="var(--chart-1)"
                  stopOpacity={0.02}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 5"
              stroke="var(--chart-grid)"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              tick={tick}
              axisLine={false}
              tickLine={false}
              minTickGap={32}
              tickMargin={10}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={tick}
              axisLine={false}
              tickLine={false}
              width="auto"
              tickFormatter={compact.format}
              allowDecimals={span > 1}
            />
            <Tooltip
              content={<TrafficTooltip />}
              isAnimationActive={false}
              cursor={
                bars
                  ? { fill: "var(--surface-3)" }
                  : { stroke: "var(--ink-4)", strokeDasharray: "3 4" }
              }
            />
            {bars ? (
              measures.map(({ key, label }, index) => (
                <Bar
                  key={key}
                  dataKey={key}
                  name={label}
                  hide={hidden === key}
                  fill={index ? "var(--chart-2)" : "var(--chart-1)"}
                  radius={[3, 3, 0, 0]}
                  maxBarSize={42}
                  isAnimationActive={false}
                />
              ))
            ) : (
              <>
                <Area
                  fillOpacity={1}
                  dataKey="clicks"
                  name="Clicks"
                  hide={hidden === "clicks"}
                  stroke="var(--chart-1)"
                  strokeWidth={2.5}
                  fill={"url(#" + gradient + ")"}
                  dot={single ? { r: 5, fill: "var(--chart-1)" } : false}
                  activeDot={{
                    r: 5,
                    fill: "var(--chart-1)",
                    stroke: "var(--surface)",
                  }}
                  isAnimationActive={false}
                />
                <Line
                  dataKey="visitors"
                  name="Unique visitors"
                  hide={hidden === "visitors"}
                  stroke="var(--chart-2)"
                  strokeDasharray="6 4"
                  strokeWidth={2}
                  dot={single ? { r: 3, fill: "var(--chart-2)" } : false}
                  activeDot={{ r: 4, stroke: "var(--surface)" }}
                  isAnimationActive={false}
                />
              </>
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      {peak && (
        <footer className="report-insights">
          <span>
            {span === 1 ? "Peak day" : "Highest daily average"}{" "}
            <strong>{peak.period}</strong> ·{" "}
            {peak.clicks.toLocaleString(undefined, {
              maximumFractionDigits: 2,
            })}{" "}
            clicks
          </span>
          <span>
            {span === 1 ? "Days with clicks" : "Groups with clicks"}{" "}
            <strong>
              {busy} / {data.length}
            </strong>
          </span>
        </footer>
      )}
    </section>
  );
}

function BreakdownModal({
  open,
  onClose,
  title,
  icon,
  items,
  sum,
  iconFor,
}) {
  const [hovered, setHovered] = useState(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("clicks");
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const closeTimerRef = useRef(null);
  const { ref: sheetRef, style: sheetDragStyle } = useDragToDismiss({
    open,
    onClose,
  });

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const close = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    closeTimerRef.current = setTimeout(() => {
      onCloseRef.current();
      closingRef.current = false;
      setClosing(false);
    }, 200);
  }, []);

  useEffect(() => () => clearTimeout(closeTimerRef.current), []);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, close]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.overscrollBehavior = prevOverscroll;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const dialog = sheetRef.current;
    if (!dialog) return;
    const previouslyFocused = document.activeElement;
    dialog.focus({ preventScroll: true });

    const FOCUSABLE =
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const getFocusable = () =>
      Array.from(dialog.querySelectorAll(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      );

    const handleTab = (e) => {
      if (e.key !== "Tab") return;
      const els = getFocusable();
      if (!els.length) return;
      const first = els[0];
      const last = els[els.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleTab);
    return () => {
      document.removeEventListener("keydown", handleTab);
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [open, sheetRef]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((it) => !q || it.label.toLowerCase().includes(q))
      .sort((a, b) =>
        sort === "clicks" ? b.value - a.value : a.label.localeCompare(b.label),
      );
  }, [items, query, sort]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-end justify-center sm:items-center sm:p-4">
      <div
        className="breakdown-backdrop"
        onClick={close}
      />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={`${title} breakdown`}
        tabIndex={-1}
        className="breakdown-dialog"
        style={{
          animation: closing
            ? "none"
            : "sheet-in 0.25s cubic-bezier(0.32, 0.72, 0, 1)",
          ...sheetDragStyle,
          ...(closing
            ? {
                transform: "translateY(110%)",
                transition: "transform 0.25s cubic-bezier(0.32, 0.72, 0, 1)",
              }
            : {}),
        }}
      >
        <header className="breakdown-head">
          <span aria-hidden="true">{icon}</span>
          <h2>{title}</h2>
          <button type="button" onClick={close} aria-label="Close">
            <LuX size={19} />
          </button>
        </header>

        <div className="breakdown-body" data-sheet-scroll>
          <div className="breakdown-summary">
            <div>
              <strong>{sum.toLocaleString()}</strong>
              <span>{sum === 1 ? "click" : "clicks"}</span>
              <span>{items.length} {items.length === 1 ? "category" : "categories"}</span>
            </div>
            <div className="breakdown-strip" aria-hidden="true" onMouseLeave={() => setHovered(null)}>
              {items.map((item) => (
                <span
                  key={item.id}
                  style={{ flexGrow: item.value, backgroundColor: item.color }}
                  data-muted={hovered !== null && hovered !== item.id}
                  onMouseEnter={() => setHovered(item.id)}
                  title={`${item.label}: ${item.value.toLocaleString()} ${item.value === 1 ? "click" : "clicks"}`}
                />
              ))}
            </div>
          </div>

          <div className="breakdown-tools">
            <label>
              <LuSearch size={16} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label={`Search ${title.toLowerCase()}`}
                placeholder={`Search ${title.toLowerCase()}`}
              />
            </label>
            <div role="group" aria-label="Sort breakdown">
              <button type="button" onClick={() => setSort("clicks")} aria-pressed={sort === "clicks"}>
                Clicks
              </button>
              <button type="button" onClick={() => setSort("alpha")} aria-pressed={sort === "alpha"}>
                A&ndash;Z
              </button>
            </div>
          </div>

          {rows.length ? (
            <table className="breakdown-table">
              <thead>
                <tr>
                  <th scope="col">Category</th>
                  <th scope="col">Clicks</th>
                  <th scope="col">Share</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    data-active={hovered === row.id}
                    onMouseEnter={() => setHovered(row.id)}
                    onMouseLeave={() => setHovered(null)}
                  >
                    <th scope="row">
                      <span className="breakdown-category">
                        {iconFor?.(row.label)}
                        {row.label}
                      </span>
                    </th>
                    <td>{row.value.toLocaleString()}</td>
                    <td>
                      {(sum ? row.value / sum : 0).toLocaleString("en-US", {
                        style: "percent", maximumFractionDigits: 1,
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="breakdown-empty" role="status">
              <p>{items.length ? "No categories match your search" : "No data yet"}</p>
              {query && <button type="button" onClick={() => setQuery("")}>Clear search</button>}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function DeviceArc({ items, total, selected }) {
  return (
    <div className="device-arc" aria-hidden="true">
      <svg viewBox="0 0 240 134">
        {items.map((item) => {
          const length = (item.value / total) * 100;
          const start =
            (items
              .slice(0, item.id)
              .reduce((acc, entry) => acc + entry.value, 0) /
              total) *
            100;
          return (
            <path
              key={item.id}
              d="M 15 120 A 105 105 0 0 1 225 120"
              fill="none"
              pathLength="100"
              stroke={item.color}
              strokeWidth="22"
              strokeDasharray={Math.max(length - 0.8, length * 0.85) + " 100"}
              strokeDashoffset={-start - Math.min(0.4, length * 0.075)}
              opacity={selected && selected.id !== item.id ? 0.25 : 1}
            />
          );
        })}
        {Array.from({ length: 41 }, (_, i) => (
          <path
            key={i}
            d={i % 5 ? "M 32 120 h 4" : "M 32 120 h 9"}
            transform={"rotate(" + i * 4.5 + " 120 120)"}
            stroke="var(--ink-4)"
            opacity={i % 5 ? 0.4 : 0.8}
          />
        ))}
      </svg>
      <div>
        <strong>{compact.format(selected?.value ?? total)}</strong>
        <span>{selected?.label ?? "Total clicks"}</span>
      </div>
    </div>
  );
}

export function TechnologyCard({
  data,
  iconFor,
  title = "Breakdown",
  icon,
  radial = false,
  collapseAfter = 3,
}) {
  const [highlight, setHighlight] = useState(null);
  const [open, setOpen] = useState(false);

  const val = (d) => d.value ?? d.clicks ?? 0;
  const sum = data.reduce((acc, d) => acc + val(d), 0);

  const colors = [
    "var(--chart-1)",
    "#849bf2",
    "var(--chart-3)",
    "var(--chart-4)",
  ];

  const items = [...data]
    .sort((a, b) => val(b) - val(a))
    .map((d, i) => ({
      id: i,
      label: d.label,
      value: val(d),
      color: colors[i % colors.length],
    }));
  const visible = items.slice(0, collapseAfter);
  const remaining = items.slice(collapseAfter);
  if (remaining.length) {
    visible.push({
      id: collapseAfter,
      label: "Other (" + remaining.length + ")",
      value: remaining.reduce((total, item) => total + item.value, 0),
      color: "var(--chart-4)",
    });
  }

  return (
    <section
      className={
        radial ? "panel technology-card device-card" : "panel technology-card"
      }
      aria-label={title}
    >
      <header>
        <h2 className="panel-title">{title}</h2>
        {!radial && (
          <span>
            {sum.toLocaleString()} {sum === 1 ? "click" : "clicks"}
          </span>
        )}
        {sum > 0 && (
          <Hint text="Full breakdown">
            <button
              type="button"
              aria-label={title + " full breakdown"}
              aria-haspopup="dialog"
              onClick={() => setOpen(true)}
            >
              <LuMaximize2 size={16} aria-hidden />
            </button>
          </Hint>
        )}
      </header>
      {!sum ? (
        <p className="empty-sub">No breakdown available for this period.</p>
      ) : (
        <div className="tech-body">
          {radial && (
            <DeviceArc
              items={visible}
              total={sum}
              selected={visible[highlight]}
            />
          )}
          <ul onMouseLeave={() => setHighlight(null)}>
            {visible.map((item) => (
              <li
                key={item.id}
                onMouseEnter={() => radial && setHighlight(item.id)}
              >
                <span
                  className="tech-icon"
                  style={radial ? { color: item.color } : undefined}
                  aria-hidden="true"
                >
                  {item.id === collapseAfter ? "+" : iconFor(item.label)}
                </span>
                <span className="tech-label">{item.label}</span>
                <span className="tech-count">
                  {item.value.toLocaleString()}{" "}
                  {item.value === 1 ? "click" : "clicks"}
                </span>
                <strong>
                  {(item.value / sum).toLocaleString(undefined, {
                    style: "percent",
                    maximumFractionDigits: 1,
                  })}
                </strong>
                {!radial && (
                  <svg
                    className="share-ring"
                    viewBox="0 0 32 32"
                    aria-hidden="true"
                  >
                    <circle cx="16" cy="16" r="13" stroke="var(--line-2)" />
                    <circle
                      cx="16"
                      cy="16"
                      r="13"
                      stroke="var(--chart-1)"
                      pathLength="100"
                      strokeDasharray={(item.value / sum) * 100 + " 100"}
                      transform="rotate(-90 16 16)"
                    />
                  </svg>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {open && (
        <BreakdownModal
          open={open}
          onClose={() => setOpen(false)}
          title={title}
          icon={icon}
          items={items}
          sum={sum}
          iconFor={iconFor}
        />
      )}
    </section>
  );
}
