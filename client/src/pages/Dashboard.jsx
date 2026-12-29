import Hint from "../components/ui/Hint";
import { StatePanel, LoadError } from "../components/ui/StatePanel";
import Skeleton from "../components/ui/Skeleton.jsx";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  usePlotArea,
  XAxis,
  YAxis,
} from "recharts";
import {
  LuArrowUpRight,
  LuPlus,
  LuMousePointerClick,
  LuUsers,
  LuActivity,
  LuLink2,
} from "react-icons/lu";
import { getAnalytics } from "../api/analytics";
import { getAllLinks } from "../api/links";
import { useAuthToken } from "../features/auth/useAuthActions";
import { countryNameFromCode } from "../utils/countryCodes";
import { POLL_INTERVAL_MS, REFETCH_ON_WINDOW_FOCUS } from "../config/polling";

const daysBefore = (date, days) => {
  const result = new Date(date);
  result.setDate(result.getDate() - days);
  return result;
};
const dateLabel = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});
const RANGES = [
  { key: "7d", label: "7d", days: 7 },
  { key: "30d", label: "30d", days: 30 },
  { key: "90d", label: "90d", days: 90 },
];

const pad = (n) => String(n).padStart(2, "0");
const iso = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const fromIso = (value) => {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
};

const fillSeries = (rows, from, to) => {
  const map = new Map((rows ?? []).map((row) => [row.date, row]));
  const out = [];
  const end = fromIso(to);
  for (const t = fromIso(from); t <= end; t.setDate(t.getDate() + 1)) {
    const key = iso(t);
    out.push({
      date: key,
      label: dateLabel.format(t),
      clicks: map.get(key)?.clicks ?? 0,
      visitors: map.get(key)?.visitors ?? 0,
    });
  }
  return out;
};

const pctChange = (current, previous) => {
  if (!previous) return null;
  return ((current - previous) / previous) * 100;
};

const fmt = (value) => Number(value ?? 0).toLocaleString("en-US");
const tz = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

function Delta({ value }) {
  if (value == null) {
    return (
      <Hint text="No comparable period">
        <span tabIndex={0} className="delta" data-tone="flat">
          —
        </span>
      </Hint>
    );
  }
  const tone = Math.abs(value) < 0.05 ? "flat" : value > 0 ? "up" : "down";
  return (
    <Hint text="Versus the previous period">
      <span tabIndex={0} className="delta" data-tone={tone}>
        {value > 0 ? "▲" : value < 0 ? "▼" : "·"} {Math.abs(value).toFixed(1)}%
      </span>
    </Hint>
  );
}

function TrafficTooltip({ active, payload, metric }) {
  const plot = usePlotArea();
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="g-chart-tip" role="status" style={{ maxWidth: plot?.width }}>
      <strong>
        {point.label} · {fmt(point[metric])} {metric}
      </strong>
      {point.prior != null && (
        <div>
          {point.priorLabel} · {fmt(point.prior)} {metric}
        </div>
      )}
    </div>
  );
}

const OverviewSkeleton = () => (
  <div className="page overview" aria-busy="true">
    <div className="page-head">
      <div style={{ display: "grid", gap: 8 }}>
        <Skeleton width={90} height={10} />
        <Skeleton width={190} height={26} />
      </div>
      <Skeleton width={160} height={30} />
    </div>
    <div className="metric-grid">
      {[0, 1, 2, 3].map((i) => (
        <div className="metric" key={i}>
          <Skeleton width={72} height={10} />
          <Skeleton width={110} height={26} />
          <Skeleton width={130} height={10} />
        </div>
      ))}
    </div>
    <div className="panel">
      <div className="panel-head">
        <Skeleton width={120} height={12} />
      </div>
      <div className="panel-body">
        <Skeleton width={"100%"} height={220} />
      </div>
    </div>
  </div>
);

const Dashboard = () => {
  const accessToken = useAuthToken();
  const navigate = useNavigate();
  const [metric, setMetric] = useState("clicks");
  const [rangeKey, setRangeKey] = useState("30d");
  const range = RANGES.find((r) => r.key === rangeKey) ?? RANGES[1];

  const { from, to, prevFrom, prevTo } = useMemo(() => {
    const end = new Date();
    const start = daysBefore(end, range.days - 1);
    const previousEnd = daysBefore(start, 1);
    const previousStart = daysBefore(start, range.days);
    return {
      from: iso(start),
      to: iso(end),
      prevFrom: iso(previousStart),
      prevTo: iso(previousEnd),
    };
  }, [range.days]);

  const linksQuery = useQuery({
    queryKey: ["LINKS_INFO"],
    queryFn: getAllLinks,
    enabled: !!accessToken,
    staleTime: POLL_INTERVAL_MS,
    refetchInterval: POLL_INTERVAL_MS,
    refetchOnWindowFocus: REFETCH_ON_WINDOW_FOCUS,
  });

  const currentQuery = useQuery({
    queryKey: ["OVERVIEW", from, to],
    queryFn: () => getAnalytics({ from, to, tz: tz(), view: "geography" }),
    enabled: !!accessToken,
    staleTime: POLL_INTERVAL_MS,
    refetchInterval: POLL_INTERVAL_MS,
    refetchOnWindowFocus: REFETCH_ON_WINDOW_FOCUS,
  });

  const topLinksQuery = useQuery({
    queryKey: ["OVERVIEW_TOP_LINKS", from, to],
    queryFn: () => getAnalytics({ from, to, tz: tz(), view: "links" }),
    enabled: !!accessToken,
    staleTime: POLL_INTERVAL_MS,
    refetchOnWindowFocus: REFETCH_ON_WINDOW_FOCUS,
  });

  const previousQuery = useQuery({
    queryKey: ["OVERVIEW_PREV", prevFrom, prevTo],
    queryFn: () =>
      getAnalytics({ from: prevFrom, to: prevTo, tz: tz(), view: "overview" }),
    enabled: !!accessToken,
    staleTime: POLL_INTERVAL_MS,
    refetchOnWindowFocus: REFETCH_ON_WINDOW_FOCUS,
  });

  const links = linksQuery.data?.data?.links ?? [];
  const analytics = currentQuery.data?.data;
  const summary = analytics?.summary ?? { clicks: 0, uniqueClicks: 0 };
  const previous = previousQuery.data?.data?.summary;
  const topLinks = topLinksQuery.data?.data?.topLinks ?? [];
  const countries = analytics?.topCountries ?? [];

  const priorRows = previousQuery.data?.data?.clicksOverTime;
  const series = useMemo(() => {
    const prior = fillSeries(priorRows, prevFrom, prevTo);
    return fillSeries(analytics?.clicksOverTime, from, to).map((point, i) => ({
      ...point,
      prior: priorRows ? prior[i]?.[metric] : undefined,
      priorLabel: prior[i]?.label,
    }));
  }, [analytics, priorRows, from, to, prevFrom, prevTo, metric]);

  const totalCountryClicks = countries.reduce(
    (sum, country) => sum + (country.clicks ?? 0),
    0,
  );
  const activeCount = links.filter((link) => link.status === "active").length;
  const pausedCount = links.length - activeCount;
  const peak = series.reduce(
    (best, point) => (point.clicks > (best?.clicks ?? -1) ? point : best),
    null,
  );
  const clicksPerDay = summary.clicks / range.days;

  const isInitialLoading =
    linksQuery.isLoading || (currentQuery.isLoading && !analytics);
  const linksFailed = linksQuery.isError && !linksQuery.data;
  const hasError =
    linksFailed || (links.length > 0 && currentQuery.isError && !analytics);

  if (isInitialLoading) return <OverviewSkeleton />;

  const isEmpty = !linksFailed && !linksQuery.isLoading && links.length === 0;

  return (
    <div className="page overview">
      <header className="page-head">
        <div>
          <h1 className="page-title">Overview</h1>
          <p className="page-desc">
            {linksFailed
              ? "Link data unavailable"
              : isEmpty
                ? "Create your first short link to start collecting traffic."
                : `Traffic across ${links.length} ${
                    links.length === 1 ? "link" : "links"
                  } · last ${range.days} days`}
          </p>
        </div>
        {!isEmpty && (
          <div className="page-actions">
            <div className="segmented" role="group" aria-label="Date range">
              {RANGES.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  aria-pressed={rangeKey === option.key}
                  onClick={() => setRangeKey(option.key)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="ui-btn ui-btn--sm"
              onClick={() => navigate("/links?create=1")}
            >
              <LuPlus className="w-3.5 h-3.5" aria-hidden />
              New link
            </button>
          </div>
        )}
      </header>

      {hasError && (
        <LoadError
          title={
            linksFailed ? "Could not load your links" : "Could not load traffic"
          }
          busy={linksQuery.isFetching || currentQuery.isFetching}
          onRetry={() => {
            if (linksFailed) linksQuery.refetch();
            if (currentQuery.isError) currentQuery.refetch();
            if (topLinksQuery.isError) topLinksQuery.refetch();
            if (previousQuery.isError) previousQuery.refetch();
          }}
        />
      )}

      {!hasError && isEmpty && (
        <StatePanel
          title="No links yet"
          body="Share your first short link or print its QR code. Once someone opens it, you’ll see clicks and visitors here."
          action={
            <Link className="ui-btn" to="/links?create=1">
              <LuPlus size={16} aria-hidden /> Create your first link
            </Link>
          }
        />
      )}

      {!hasError && !isEmpty && (
        <>
          <section className="panel traffic" aria-label="Traffic overview">
            <div className="metric-grid">
              {["clicks", "visitors"].map((key) => {
                const clicks = key === "clicks";
                const field = clicks ? "clicks" : "uniqueClicks";
                const Icon = clicks ? LuMousePointerClick : LuUsers;
                return (
                  <button
                    key={key}
                    type="button"
                    className="metric"
                    aria-pressed={metric === key}
                    onClick={() => setMetric(key)}
                  >
                    <span className="metric-label">
                      <Icon size={16} aria-hidden />
                      {clicks ? "Clicks" : "Unique visitors"}
                    </span>
                    <span className="metric-row">
                      <span className="metric-value">
                        {fmt(summary[field])}
                      </span>
                      <Delta
                        value={pctChange(summary[field], previous?.[field])}
                      />
                    </span>
                    <span className="metric-meta">
                      {clicks
                        ? `vs previous ${range.days} days`
                        : summary.clicks
                          ? `${Math.round((summary.uniqueClicks / summary.clicks) * 100)}% of clicks`
                          : "No clicks in this period"}
                    </span>
                  </button>
                );
              })}
              <div className="metric">
                <span className="metric-label">
                  <LuActivity size={16} aria-hidden />
                  Clicks per day
                </span>
                <div className="metric-row">
                  <span className="metric-value">
                    {clicksPerDay.toFixed(1)}
                  </span>
                </div>
                <span className="metric-meta">
                  {peak && peak.clicks > 0
                    ? `Peak ${fmt(peak.clicks)} on ${peak.label}`
                    : "No traffic yet"}
                </span>
              </div>

              <div className="metric">
                <span className="metric-label">
                  <LuLink2 size={16} aria-hidden />
                  Active links
                </span>
                <div className="metric-row">
                  <span className="metric-value">
                    {activeCount}
                    <span
                      style={{
                        fontSize: "var(--text-md)",
                        color: "var(--ink-4)",
                        fontWeight: 500,
                      }}
                    >
                      /{links.length}
                    </span>
                  </span>
                </div>
                <span className="metric-meta">
                  {pausedCount === 0
                    ? "All links live"
                    : `${pausedCount} paused`}
                </span>
              </div>
            </div>
            <div className="panel-head">
              <h2 className="overview-legend">Daily {metric}</h2>
              {priorRows && (
                <span className="overview-legend prior">
                  Previous {range.days} days
                </span>
              )}
              <Link className="panel-link" to="/analytics">
                Full analytics
                <LuArrowUpRight className="w-3.5 h-3.5" aria-hidden />
              </Link>
            </div>
            <div className="panel-body" style={{ paddingTop: 12 }}>
              <div className="traffic-plot">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={series}
                    margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      vertical={false}
                      stroke="var(--chart-grid)"
                      strokeDasharray="2 3"
                    />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      minTickGap={28}
                      tick={{ fill: "var(--ink-4)", fontSize: 11 }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      width="auto"
                      allowDecimals={false}
                      tick={{ fill: "var(--ink-4)", fontSize: 11 }}
                    />
                    <Tooltip
                      content={<TrafficTooltip metric={metric} />}
                      isAnimationActive={false}
                      cursor={{ stroke: "var(--line-strong)" }}
                    />
                    <defs>
                      <linearGradient
                        id="traffic-fill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="var(--chart-1)"
                          stopOpacity={0.28}
                        />
                        <stop
                          offset="100%"
                          stopColor="var(--chart-1)"
                          stopOpacity={0.01}
                        />
                      </linearGradient>
                    </defs>
                    {priorRows && (
                      <Area
                        dataKey="prior"
                        type="linear"
                        stroke="var(--chart-2)"
                        strokeDasharray="5 5"
                        strokeWidth={1.6}
                        fill="none"
                        dot={false}
                        isAnimationActive={false}
                      />
                    )}
                    <Area
                      dataKey={metric}
                      type="linear"
                      stroke="var(--chart-1)"
                      strokeWidth={2.4}
                      fill="url(#traffic-fill)"
                      fillOpacity={1}
                      activeDot={{ r: 4, strokeWidth: 2 }}
                      dot={false}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          <div className="split">
            <section className="panel" aria-label="Top links">
              <div className="panel-head">
                <h2 className="panel-title">Top links</h2>

                <Link className="panel-link" to="/links">
                  All links
                  <LuArrowUpRight className="w-3.5 h-3.5" aria-hidden />
                </Link>
              </div>
              <div className="panel-body" style={{ padding: 0 }}>
                {topLinksQuery.isLoading ? (
                  <p className="p-4" role="status">
                    Loading top links…
                  </p>
                ) : topLinksQuery.isError && !topLinksQuery.data ? (
                  <LoadError
                    compact
                    title="Could not load top links"
                    onRetry={topLinksQuery.refetch}
                    busy={topLinksQuery.isFetching}
                  />
                ) : topLinks.length === 0 ? (
                  <p
                    className="empty-sub"
                    style={{ padding: "var(--space-5)" }}
                  >
                    No link received clicks in this period.
                  </p>
                ) : (
                  topLinks.slice(0, 5).map((link) => {
                    const share =
                      summary.clicks > 0
                        ? (link.clicks / summary.clicks) * 100
                        : 0;
                    return (
                      <div
                        key={link.id}
                        className="rank-row"
                        style={{ "--share": `${share}%` }}
                      >
                        <div className="rank-name">
                          <Link
                            className="ui-code overview-link"
                            title={link.short_code}
                            to={`/links?q=${encodeURIComponent(link.short_code)}`}
                          >
                            {link.short_code}
                          </Link>
                          {link.status === "disabled" && (
                            <span className="badge" data-tone="paused">
                              Paused
                            </span>
                          )}
                        </div>
                        <strong>{fmt(link.clicks)}</strong>
                        <span className="metric-meta">{share.toFixed(0)}%</span>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            <section className="panel" aria-label="Top countries">
              <div className="panel-head">
                <h2 className="panel-title">Top countries</h2>
                <Link className="panel-link" to="/analytics?view=geography">
                  Map
                  <LuArrowUpRight className="w-3.5 h-3.5" aria-hidden />
                </Link>
              </div>
              <div className="panel-body" style={{ padding: 0 }}>
                {countries.length === 0 ? (
                  <p
                    className="empty-sub"
                    style={{ padding: "var(--space-5)" }}
                  >
                    No location data yet.
                  </p>
                ) : (
                  countries.slice(0, 5).map((country) => {
                    const pct =
                      totalCountryClicks > 0
                        ? (country.clicks / totalCountryClicks) * 100
                        : 0;
                    return (
                      <div
                        key={country.country}
                        className="rank-row"
                        style={{ "--share": `${pct}%` }}
                      >
                        <span className="rank-name">
                          <span className="badge badge--plain">
                            {country.country}
                          </span>
                          <span
                            style={{
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {countryNameFromCode(country.country) ||
                              country.country}
                          </span>
                        </span>
                        <strong>{fmt(country.clicks)}</strong>
                        <span className="metric-meta">{pct.toFixed(0)}%</span>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </div>

          {summary.clicks === 0 && (
            <div className="panel">
              <StatePanel
                compact
                title="No clicks in this period"
                body="Copy a link or download its QR code to share it."
                action={
                  <Link to="/links" className="ui-btn ui-btn--secondary">
                    View links
                  </Link>
                }
              />
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Dashboard;
