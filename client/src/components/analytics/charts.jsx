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
import { LuChevronDown, LuSearch, LuX } from "react-icons/lu";
import {
  Area,
  Line,
  ComposedChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart as RechartsPieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const tick = { fontSize: 12, fill: "var(--ink-3)", fontFamily: "var(--font-sans)" };
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const measures = [
  { key: "clicks", label: "Clicks" },
  { key: "visitors", label: "Unique visitors" },
];

function TrafficTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="g-chart-tip" role="status">
      <div className="g-tip-head">{point.period}</div>
      {point.days > 1 && <div>Daily averages</div>}
      {measures.filter(({ key }) => payload.some(item => item.dataKey === key)).map(({ key, label }) => (
        <div className="traffic-reading" key={key}>
          <span className="traffic-key" data-series={key} />
          {label}
          <strong>{point[key].toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong>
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
  return (
    <section className="panel traffic" aria-label="Traffic">
      <div className="panel-head">
        <div>
          <h2 className="panel-title">Traffic</h2>
          <p className="panel-sub">
            {span === 1 ? "Daily counts" : "Daily averages in " + span + "-day groups"}
          </p>
        </div>
        <div className="traffic-legend" role="group" aria-label="Visible series">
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
      </div>
      <div className="traffic-plot">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 12, right: 20, bottom: 8, left: 0 }}
            accessibilityLayer title="Daily clicks and unique visitors">
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.23} />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
            <XAxis dataKey="label" tick={tick} axisLine={false} tickLine={false}
              minTickGap={32} tickMargin={10} interval="preserveStartEnd" />
            <YAxis tick={tick} axisLine={false} tickLine={false} width={50}
              tickFormatter={compact.format} allowDecimals={span > 1} />
            <Tooltip content={<TrafficTooltip />} isAnimationActive={false}
              cursor={{ stroke: "var(--ink-4)", strokeDasharray: "3 4" }} />
            <Area dataKey="clicks" name="Clicks" hide={hidden === "clicks"}
              stroke="var(--chart-1)" strokeWidth={2.5} fill={"url(#" + gradient + ")"}
              dot={single ? { r: 5, fill: "var(--chart-1)" } : false}
              activeDot={{ r: 5, fill: "var(--chart-1)", stroke: "var(--surface)" }}
              isAnimationActive={false} />
            <Line dataKey="visitors" name="Unique visitors" hide={hidden === "visitors"}
              stroke="var(--chart-2)" strokeDasharray="6 4" strokeWidth={2}
              dot={single ? { r: 3, fill: "var(--chart-2)" } : false}
              activeDot={{ r: 4, stroke: "var(--surface)" }} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

const BreakdownRow = ({
  it,
  pct,
  isActive,
  onEnter,
  onLeave,
  iconFor,
  max,
}) => (
  <div
    onMouseEnter={onEnter}
    onMouseLeave={onLeave}
    className={`g-break-row flex items-center gap-3 px-3.5 py-2.5 ${isActive ? "active" : ""}`}
  >
    <span className="w-6 h-6 rounded-md bg-[var(--surface-2)] flex items-center justify-center shrink-0">
      {iconFor ? (
        iconFor(it.label)
      ) : (
        <span className="w-2 h-2" style={{ backgroundColor: it.color }} />
      )}
    </span>
    <div className="flex-1 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs g-muted truncate capitalize">{it.label}</span>
        <span className="text-[11px] g-muted tabular-nums shrink-0">
          <span className="font-medium">{it.value.toLocaleString()}</span>
          <span className="ml-1">· {pct}%</span>
        </span>
      </div>
      <div className="h-1 bg-current/10 mt-1">
        <div className="g-bar h-full" style={{ backgroundColor: it.color, width: `${(it.value / max) * 100}%` }}
        />
      </div>
    </div>
  </div>
);

const BreakdownDonut = ({ items, sum, hovered, setHovered }) => {
  const selected = items[hovered];
  return (
    <div
      className="relative w-32 h-32 shrink-0"
      onMouseLeave={() => setHovered(null)}
    >
      {items.length > 0 ? (
        <ResponsiveContainer width="100%" height="100%">
          <RechartsPieChart margin={{ top: 0, bottom: 0, left: 0, right: 0 }}>
            <Pie
              data={items}
              dataKey="value"
              nameKey="label"
              onMouseEnter={(_, index) => setHovered(index)}
              onMouseLeave={() => setHovered(null)}
              innerRadius="64%"
              outerRadius="86%"
              cornerRadius={0}
              paddingAngle={1.5}
              stroke="none"
              isAnimationActive={false}
            >
              {items.map((it) => (
                <Cell
                  key={it.id}
                  fill={it.color}
                  fillOpacity={hovered === null || hovered === it.id ? 1 : 0.4}
                  style={{ transition: "fill-opacity 0.15s ease" }}
                />
              ))}
            </Pie>
          </RechartsPieChart>
        </ResponsiveContainer>
      ) : (
        <div className="w-full h-full rounded-full border-[9px] border-[var(--line-2)]" />
      )}
      {items.length > 0 && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-1 text-center">
          <span className="text-xs text-[var(--ink-3)] truncate max-w-20">
            {selected ? selected.label : "Total"}
          </span>
          <span className="text-base font-semibold text-[var(--ink)] tabular-nums">
            {compact.format(selected?.value ?? sum)}
          </span>
        </div>
      )}
    </div>
  );
};

function BreakdownModal({
  open,
  onClose,
  title,
  icon,
  items,
  sum,
  max,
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
      if (e.shiftKey && document.activeElement === first) {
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
      .map((it, i) => ({ ...it, _idx: i }))
      .filter((it) => !q || it.label.toLowerCase().includes(q))
      .sort((a, b) =>
        sort === "clicks" ? b.value - a.value : a.label.localeCompare(b.label),
      );
  }, [items, query, sort]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-end justify-center sm:items-center sm:p-4">
      <div
        className="absolute inset-0 bg-[rgba(20,20,20,0.55)]"
        onClick={close}
      />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={`${title} breakdown`}
        tabIndex={-1}
        className="relative w-full sm:max-w-xl bg-[var(--surface)] border border-[var(--line-2)] overflow-hidden flex flex-col max-h-[88dvh] sm:max-h-[85vh] outline-none"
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
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <span className="w-10 h-1 rounded-full bg-[var(--line-2)]" />
        </div>

        <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 bg-[var(--surface-2)] text-[var(--ink)] border border-[var(--line-2)] flex items-center justify-center shrink-0">
              {icon}
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-bold uppercase tracking-[0.08em] text-[var(--ink)] truncate">
                {title}
              </h3>
              <p className="text-xs text-[var(--ink-3)] mt-0.5 truncate">
                {items.length} {items.length === 1 ? "category" : "categories"}{" "}
                · {sum.toLocaleString()} total clicks
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={close}
            className="g-modal-close static shrink-0"
            aria-label="Close"
          >
            <LuX className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-[var(--line)] flex flex-wrap items-center gap-2 shrink-0">
          <div className="relative flex-1 min-w-[160px]">
            <LuSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--ink-3)] pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${title.toLowerCase()}…`}
              className="w-full h-8 pl-8 pr-3 g-input"
            />
          </div>
          <div
            className="g-tabs shrink-0"
            role="group"
            aria-label="Sort breakdown"
          >
            <button
              type="button"
              onClick={() => setSort("clicks")}
              aria-pressed={sort === "clicks"}
              className={`g-tab g-tab-sm ${sort === "clicks" ? "on" : ""}`}
            >
              Clicks
            </button>
            <button
              type="button"
              onClick={() => setSort("alpha")}
              aria-pressed={sort === "alpha"}
              className={`g-tab g-tab-sm ${sort === "alpha" ? "on" : ""}`}
            >
              A–Z
            </button>
          </div>
        </div>

        <div
          className="flex-1 overflow-y-auto overscroll-contain p-5"
          data-sheet-scroll
        >
          <div className="flex flex-col items-center gap-5">
            <BreakdownDonut
              items={items}
              sum={sum}
              hovered={hovered}
              setHovered={setHovered}
            />

            <div className="w-full border border-[var(--line-2)] overflow-hidden">
              <div className="grid grid-cols-[28px_1fr_64px_110px] sm:grid-cols-[32px_1fr_72px_150px] gap-1.5 sm:gap-2 items-center px-4 py-2 bg-[var(--surface-2)] border-b border-[var(--line)] text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
                <span>#</span>
                <span>Category</span>
                <span className="text-right">Clicks</span>
                <span>Share</span>
              </div>
              <div className="divide-y divide-[var(--line)]">
                {rows.map((row, i) => {
                  const pct = sum > 0 ? Math.round((row.value / sum) * 100) : 0;
                  const isActive = hovered === row._idx;
                  return (
                    <div
                      key={row.id}
                      onMouseEnter={() => setHovered(row._idx)}
                      onMouseLeave={() => setHovered(null)}
                      className={`g-break-row grid grid-cols-[28px_1fr_64px_110px] sm:grid-cols-[32px_1fr_72px_150px] gap-1.5 sm:gap-2 items-center px-4 py-2 cursor-pointer ${isActive ? "active" : ""}`}
                    >
                      <span className="text-[11px] g-muted tabular-nums">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 h-6 rounded-md bg-[var(--surface-2)] flex items-center justify-center shrink-0">
                          {iconFor ? (
                            iconFor(row.label)
                          ) : (
                            <span
                              className="w-2 h-2"
                              style={{ backgroundColor: row.color }}
                            />
                          )}
                        </span>
                        <span className="text-xs truncate capitalize">
                          {row.label}
                        </span>
                      </span>
                      <span className="text-right text-xs font-medium tabular-nums">
                        {row.value.toLocaleString()}
                      </span>
                      <span className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-current/10 overflow-hidden">
                          <div className="g-bar h-full" style={{ backgroundColor: row.color, width: `${(row.value / max) * 100}%` }}
                          />
                        </div>
                        <span className="text-[11px] g-muted tabular-nums w-9 text-right shrink-0">
                          {pct}%
                        </span>
                      </span>
                    </div>
                  );
                })}
                {rows.length === 0 && (
                  <p className="text-xs text-[var(--ink-3)] text-center py-6">
                    {items.length === 0
                      ? "No data yet"
                      : "No categories match your search"}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function DonutBreakdown({
  data,
  iconFor,
  title = "Breakdown",
  icon,
  collapseAfter = 3,
}) {
  const [hovered, setHovered] = useState(null);
  const [open, setOpen] = useState(false);

  const val = (d) => d.value ?? d.clicks ?? 0;
  const sum = data.reduce((acc, d) => acc + val(d), 0);

  if (!sum) return <p className="empty-sub">No breakdown available for this period.</p>;

  const colors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"];

  const items = data.map((d, i) => ({
    id: i,
    label: d.label,
    value: val(d),
    color: colors[i % colors.length],
  }));
  const max = Math.max(...items.map((it) => it.value), 1);
  const visible = items.slice(0, collapseAfter);

  return (
    <>
      <div className="flex flex-col breakdown-layout items-center gap-4 xl:gap-5 overflow-hidden">
        <BreakdownDonut
          items={items}
          sum={sum}
          hovered={hovered}
          setHovered={setHovered}
        />

        <div className="w-full breakdown-list min-w-0 flex flex-col gap-1.5">
          {visible.map((it, i) => {
            const pct = sum > 0 ? Math.round((it.value / sum) * 100) : 0;
            const isActive = hovered === i;
            return (
              <BreakdownRow
                key={it.id}
                it={it}
                pct={pct}
                isActive={isActive}
                onEnter={() => setHovered(i)}
                onLeave={() => setHovered(null)}
                iconFor={iconFor}
                max={max}
              />
            );
          })}
          {items.length === 0 && (
            <p className="text-xs text-[var(--ink-3)] text-center py-2">
              No data yet
            </p>
          )}
        </div>
      </div>
      {items.length > collapseAfter && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="g-btn g-btn-line g-btn-sm w-full mt-4"
        >
          Full breakdown · +{items.length - collapseAfter}
          <LuChevronDown className="w-3 h-3" />
        </button>
      )}

      {open && (
        <BreakdownModal
          open={open}
          onClose={() => setOpen(false)}
          title={title}
          icon={icon}
          items={items}
          sum={sum}
          max={max}
          iconFor={iconFor}
        />
      )}
    </>
  );
}
