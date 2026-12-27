import { StatePanel, LoadError } from "../components/ui/StatePanel";
import Skeleton from "../components/ui/Skeleton.jsx";
import LoadingLabel from "../components/ui/LoadingLabel.jsx";
import { useEffect, useMemo, useState, lazy, Suspense } from "react";
import { Link, useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  LuChevronDown,
  LuClock,
  LuCpu,
  LuDownload,
  LuGlobe,
  LuGauge,
  LuLink,
  LuMonitor,
  LuSlidersHorizontal,
  LuX,
} from "react-icons/lu";
import { getAnalytics } from "../api/analytics";
import { getAllLinks } from "../api/links";
import { trafficSeries, clickChange } from "../utils/analyticsSeries";
import { TrafficChart, DonutBreakdown } from "../components/analytics/charts";
import CountryFlag from "../components/analytics/CountryFlag";
import ClickTimeline from "../components/analytics/ClickTimeline";
import {
  BrowserIcon,
  DeviceIcon,
  OsIcon,
} from "../components/analytics/DeviceIcons";
import SearchableSelect from "../components/ui/SearchableSelect";
import { countryNameFromCode } from "../utils/countryCodes";
import { formatDateTime } from "../utils/format";
import { DEVICE_OPTIONS } from "../utils/timeline";
import { useAnalyticsFilters } from "../hooks/useAnalyticsFilters";
import {
  exportTopLinksCsv,
  exportCountriesCsv,
  exportTimelineCsv,
} from "../utils/exportCsv";
import { POLL_INTERVAL_MS, REFETCH_ON_WINDOW_FOCUS } from "../config/polling";

const WorldMapChart = lazy(() => import("../components/analytics/WorldMap"));

const SECTIONS = [
  { id: "overview", label: "Overview", icon: LuGauge },
  { id: "geography", label: "Geography", icon: LuGlobe },
  { id: "technology", label: "Technology", icon: LuCpu },
  { id: "links", label: "Links", icon: LuLink },
  { id: "timeline", label: "Click feed", icon: LuClock },
];

const RANGES = [
  { key: "7d", label: "7d" },
  { key: "30d", label: "30d" },
  { key: "90d", label: "90d" },
  { key: "custom", label: "Custom" },
];

const sorters = {
  clicks: (a, b) => (a.clicks ?? 0) - (b.clicks ?? 0),
  unique: (a, b) => (a.unique ?? 0) - (b.unique ?? 0),
  countries: (a, b) => (a.countries ?? 0) - (b.countries ?? 0),
  ctr: (a, b) => (a.ctr ?? 0) - (b.ctr ?? 0),
  status: (a, b) => (a.status ?? "").localeCompare(b.status ?? ""),
  last: (a, b) =>
    new Date(a.last_click_at || 0) - new Date(b.last_click_at || 0),
};

const fmt = (value) => Number(value ?? 0).toLocaleString("en-US");

const Delta = ({ value, days }) => {
  if (value == null) return null;
  const tone = Math.abs(value) < 0.05 ? "flat" : value > 0 ? "up" : "down";
  return (
    <span className="delta" data-tone={tone} title={`Last ${days} days vs. the preceding ${days} days`}>
      {value > 0 ? "▲" : value < 0 ? "▼" : "·"} {Math.abs(value).toFixed(1)}%
    </span>
  );
};

const AnalyticsSkeleton = () => (
  <div style={{ display: "flex", flexDirection: "column", gap: 16 }} aria-busy="true">
    <div className="metric-grid">
      {[0, 1, 2, 3].map((i) => (
        <div className="metric" key={i}>
          <Skeleton width={70} height={10} />
          <Skeleton width={100} height={24} />
          <Skeleton width={120} height={10} />
        </div>
      ))}
    </div>
    <div className="panel">
      <div className="panel-head">
        <Skeleton width={130} height={12} />
      </div>
      <div className="panel-body">
        <Skeleton width={"100%"} height={240} />
      </div>
    </div>
  </div>
);

const SortHeader = ({ label, field, sortField, sortDir, onSort, align }) => {
  const active = sortField === field;
  return (
    <th
      className={align === "right" ? "num" : undefined}
      aria-sort={
        active ? (sortDir === "desc" ? "descending" : "ascending") : "none"
      }
    >
      <button
        type="button"
        onClick={() => onSort(field)}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          border: 0,
          background: "transparent",
          color: active ? "var(--ink-2)" : "inherit",
          font: "inherit",
          textTransform: "inherit",
          letterSpacing: "inherit",
          cursor: "pointer",
          padding: 0,
        }}
      >
        {label}
        <span className="g-tri" aria-hidden>
          {active ? (sortDir === "desc" ? "▼" : "▲") : ""}
        </span>
      </button>
    </th>
  );
};

const Analytics = () => {
  const [filtersOpen, setFiltersOpen] = useState(
    () => !window.matchMedia("(max-width: 720px)").matches,
  );
  const [sortField, setSortField] = useState("clicks");
  const [sortDir, setSortDir] = useState("desc");
  const [selectedDay, setSelectedDay] = useState(null);
  const [timelineLimit, setTimelineLimit] = useState(25);
  const [timelineSearch, setTimelineSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [searchParams, setSearchParams] = useSearchParams();
  const viewParam = searchParams.get("view");
  const [activeSection, setActiveSection] = useState(
    SECTIONS.some((section) => section.id === viewParam) ? viewParam : "overview",
  );

  const changeSection = (id) => {
    setActiveSection(id);
    const next = new URLSearchParams(searchParams);
    if (id === "overview") next.delete("view");
    else next.set("view", id);
    setSearchParams(next, { replace: true });
  };

  const linksQuery = useQuery({
    queryKey: ["LINKS_INFO"],
    queryFn: getAllLinks,
    refetchInterval: POLL_INTERVAL_MS,
    refetchOnWindowFocus: REFETCH_ON_WINDOW_FOCUS,
  });
  const links = linksQuery.data?.data?.links ?? [];
  const hasNoLinks = linksQuery.isSuccess && links.length === 0;

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(timelineSearch), 350);
    return () => clearTimeout(timer);
  }, [timelineSearch]);

  const {
    range,
    setRange,
    customFrom,
    setCustomFrom,
    customTo,
    setCustomTo,
    linkId,
    setLinkId,
    country,
    setCountry,
    device,
    setDevice,
    from,
    to,
    params,
    hasFilters,
    activeFilterCount,
    clearFilters,
    activeChips,
    daysInRange,
  } = useAnalyticsFilters(
    links,
    null,
    activeSection,
    selectedDay,
    timelineLimit,
  );

  const paramsWithSearch = useMemo(() => {
    if (activeSection !== "timeline" || !debouncedSearch.trim()) return params;
    return { ...params, q: debouncedSearch.trim() };
  }, [params, activeSection, debouncedSearch]);

  const { data: analytics, isLoading, isError, isFetching, isPlaceholderData, refetch } = useQuery({
    queryKey: ["ANALYTICS", JSON.stringify(paramsWithSearch)],
    queryFn: () => getAnalytics(paramsWithSearch),
    placeholderData: (prev) => prev,
    staleTime: POLL_INTERVAL_MS,
    refetchInterval: POLL_INTERVAL_MS,
    refetchOnWindowFocus: REFETCH_ON_WINDOW_FOCUS,
  });

  const a = analytics?.data;
  const summary = a?.summary ?? { clicks: 0, uniqueClicks: 0 };
  const series = useMemo(
    () => trafficSeries(a?.clicksOverTime, from, to),
    [a, from, to],
  );
  const deltaWindow = Math.min(7, Math.floor(daysInRange / 2));
  const clicksDelta = clickChange(a?.clicksOverTime, to, deltaWindow);

  const toggleSort = (field) => {
    if (sortField === field) {
      setSortDir((dir) => (dir === "desc" ? "asc" : "desc"));
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  };

  const topLinks = useMemo(() => {
    const rows = [...(a?.topLinks ?? [])];
    const sorter = sorters[sortField] ?? sorters.clicks;
    rows.sort((x, y) => (sortDir === "desc" ? sorter(y, x) : sorter(x, y)));
    return rows;
  }, [a, sortField, sortDir]);

  const topCountries = a?.topCountries ?? [];
  const totalClicks = summary.clicks;
  const maxCountryClicks = Math.max(
    1,
    ...topCountries.map((item) => item.clicks ?? 0),
  );
  const countryCodes = country ? [country] : (a?.filters?.countries ?? []);
  const topCountry = countryCodes[0];

  const loading = isLoading || (isPlaceholderData && (activeSection !== "timeline" || a?.view !== "timeline"));
  const sectionReady = a?.view === activeSection;
  const timelineReady =
    a?.view === "timeline" && a?.day === (selectedDay ?? null);
  const isEmpty = !loading && !isError && summary.clicks === 0 && !hasFilters;
  const noResults = !loading && !isError && summary.clicks === 0 && hasFilters;

  const resetKey = [range, customFrom, customTo, linkId, country, device].join("|");
  const [filterKey, setFilterKey] = useState(resetKey);
  if (filterKey !== resetKey) {
    setFilterKey(resetKey);
    if (selectedDay !== null) setSelectedDay(null);
    if (timelineLimit !== 25) setTimelineLimit(25);
  }

  const focusLink = (id) => {
    setLinkId(String(id));
    changeSection("overview");
  };

  const rangeLabel = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: from.slice(0, 4) === to.slice(0, 4) ? undefined : "numeric",
    timeZone: "UTC",
  }).formatRange(new Date(from), new Date(to)) + (daysInRange > 1 ? " · " + daysInRange + " days" : "");

  const exportCurrent = () => {
    if (activeSection === "links") exportTopLinksCsv(topLinks);
    else if (activeSection === "geography")
      exportCountriesCsv(topCountries, totalClicks);
    else if (activeSection === "timeline") exportTimelineCsv(a?.timeline ?? []);
  };

  const showExport = ["links", "geography", "timeline"].includes(activeSection);

  return (
    <div className="page analytics-page">
      <header className="page-head">
        <div>
          <h1 className="page-title">Analytics</h1>
          <p className="page-desc">
            {rangeLabel} ·{" "}
            {fLinkIdLabel(linkId, links) || "all links"}
            {activeFilterCount > 0
              ? ` · ${activeFilterCount} filter${activeFilterCount > 1 ? "s" : ""}`
              : ""}
          </p>
        </div>

        <div className="page-actions">
          <div className="segmented" role="group" aria-label="Date range">
            {RANGES.map((option) => (
              <button
                key={option.key}
                type="button"
                aria-pressed={range === option.key}
                onClick={() => {
                  setRange(option.key);
                  if (option.key === "custom") setFiltersOpen(true);
                }}
              >
                {option.label}
              </button>
            ))}
          </div>
          {showExport && (
            <button
              type="button"
              className="ui-btn ui-btn--secondary ui-btn--sm"
              onClick={exportCurrent}
              disabled={!sectionReady || isPlaceholderData || isError || !summary.clicks}
            >
              <LuDownload className="w-3.5 h-3.5" aria-hidden />
              Export CSV
            </button>
          )}
        </div>
      </header>

      <section className="panel" aria-label="Filters">
        <div className="panel-head">
          <h2 className="panel-title">
            <button
              className="analytics-filter-toggle"
              aria-expanded={filtersOpen}
              aria-controls="analytics-filters"
              onClick={() => setFiltersOpen(!filtersOpen)}
            >
              <LuSlidersHorizontal size={15} aria-hidden />
              Filters
              {activeFilterCount > 0 && <span className="badge">{activeFilterCount}</span>}
              <LuChevronDown size={16} aria-hidden />
            </button>
          </h2>
          {hasFilters && (
            <button
              type="button"
              className="g-tab-clear"
              style={{ marginLeft: "auto" }}
              onClick={clearFilters}
            >
              Clear all
            </button>
          )}
        </div>
        <div className="panel-body" id="analytics-filters" hidden={!filtersOpen}>
          {range === "custom" && (
            <div
              className="toolbar"
              style={{ marginBottom: "var(--space-3)" }}
            >
              <label className="ui-field" style={{ maxWidth: 180 }}>
                <span className="ui-label">From</span>
                <input
                  type="date"
                  value={customFrom}
                  onChange={(event) => setCustomFrom(event.target.value)}
                  className="ui-input"
                />
              </label>
              <label className="ui-field" style={{ maxWidth: 180 }}>
                <span className="ui-label">To</span>
                <input
                  type="date"
                  value={customTo}
                  onChange={(event) => setCustomTo(event.target.value)}
                  className="ui-input"
                />
              </label>
            </div>
          )}

          <div className="g-filter-grid">
            <SearchableSelect
              label="Link"
              icon={<LuLink className="w-4 h-4" />}
              value={linkId}
              onChange={setLinkId}
              options={links.map((link) => ({
                value: String(link.id),
                label: link.short_code,
                hint: link.original_url || "Untitled link",
              }))}
              placeholder="All links"
              searchPlaceholder="Search links…"
              emptyText="No links match"
            />
            <SearchableSelect
              label="Country"
              icon={<LuGlobe className="w-4 h-4" />}
              value={country}
              onChange={setCountry}
              options={(a?.filters?.countries ?? []).map((code) => ({
                value: code,
                label: countryNameFromCode(code) || code,
              }))}
              placeholder="All countries"
              searchPlaceholder="Search countries…"
              emptyText="No countries match"
              renderLeading={(option) => (
                <CountryFlag code={option.value} className="w-4 h-3 shrink-0" />
              )}
            />
            <SearchableSelect
              label="Device"
              icon={<LuMonitor className="w-4 h-4" />}
              value={device}
              onChange={setDevice}
              options={DEVICE_OPTIONS.map((option) => ({
                value: option.value,
                label: option.label,
              }))}
              placeholder="All devices"
              searchPlaceholder="Search devices…"
              emptyText="No devices match"
            />
          </div>

          {activeChips.length > 0 && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 6,
                marginTop: "var(--space-3)",
              }}
            >
              {activeChips.map((chip) => (
                <span key={chip.key} className="chip">
                  {chip.label}
                  <button
                    type="button"
                    onClick={chip.clear}
                    aria-label={`Remove ${chip.label}`}
                    style={{
                      border: 0,
                      background: "transparent",
                      color: "var(--ink-4)",
                      cursor: "pointer",
                      display: "grid",
                      placeItems: "center",
                      padding: 0,
                    }}
                  >
                    <LuX className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="tabs" role="tablist" aria-label="Analytics sections">
        {SECTIONS.map((section) => {
          const Icon = section.icon;
          return (
            <button
              key={section.id}
              type="button"
              role="tab"
              id={`analytics-${section.id}`}
              aria-controls="analytics-content"
              aria-selected={activeSection === section.id}
              aria-current={activeSection === section.id ? "page" : undefined}
              className="tab"
              onClick={() => changeSection(section.id)}
              tabIndex={activeSection === section.id ? 0 : -1}
              onKeyDown={event => {
                const tabs = Array.from(event.currentTarget.parentElement.children);
                const index = tabs.indexOf(event.currentTarget);
                const next = {
                  ArrowLeft: (index + tabs.length - 1) % tabs.length,
                  ArrowRight: (index + 1) % tabs.length,
                  Home: 0,
                  End: tabs.length - 1,
                }[event.key];
                if (next == null) return;
                event.preventDefault();
                tabs[next].focus();
                changeSection(SECTIONS[next].id);
              }}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden />
              {section.label}
            </button>
          );
        })}
      </div>

      {linksQuery.isError && !isError && !linksQuery.data && (
        <LoadError compact title="Could not load link filters" busy={linksQuery.isFetching} onRetry={linksQuery.refetch} />
      )}

      <div
        role="tabpanel"
        id="analytics-content"
        aria-labelledby={`analytics-${activeSection}`}
        aria-busy={loading}
        tabIndex={0}
      >
        {loading && <AnalyticsSkeleton />}

        {!loading && isError && (
          <LoadError
            title="Could not load analytics"
            busy={isFetching}
            onRetry={() => {
              refetch();
              if (linksQuery.isError) linksQuery.refetch();
            }}
          />
        )}

        {isEmpty && (
          <StatePanel
            title={hasNoLinks ? "No links yet" : "No clicks in this period"}
            body={hasNoLinks
              ? "Create a short link and share it to start tracking clicks."
              : "Try a longer date range or share a link to start collecting clicks."}
            action={hasNoLinks ? (
              <Link className="ui-btn" to="/links?create=1">Create your first link</Link>
            ) : (
              <Link className="ui-btn" to="/links">View links</Link>
            )}
          />
        )}

        {noResults && (
          <StatePanel kind="search"
            title="No results for these filters"
            body="Try a different date range, link, country or device."
            action={
              <button
                type="button"
                className="ui-btn ui-btn--secondary ui-btn--sm"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            }
          />
        )}

        {!loading && !isError && !isEmpty && !noResults && sectionReady && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {activeSection === "overview" && (
              <>
                <div className="metric-grid">
                  <div className="metric">
                    <span className="metric-label">Clicks</span>
                    <div className="metric-row">
                      <span className="metric-value">{fmt(summary.clicks)}</span>
                      <Delta value={clicksDelta} days={deltaWindow} />
                    </div>
                    <span className="metric-meta">
                      {clicksDelta == null ? rangeLabel : `Last ${deltaWindow}d vs. previous ${deltaWindow}d`}
                    </span>
                  </div>
                  <div className="metric">
                    <span className="metric-label">Unique visitors</span>
                    <div className="metric-row">
                      <span className="metric-value">
                        {fmt(summary.uniqueClicks)}
                      </span>
                    </div>
                    <span className="metric-meta">
                      {summary.clicks > 0
                        ? `${((summary.uniqueClicks / summary.clicks) * 100).toFixed(1)}% of clicks`
                        : "No clicks in this period"}
                    </span>
                  </div>
                  <div className="metric">
                    <span className="metric-label">Clicks per day</span>
                    <div className="metric-row">
                      <span className="metric-value">
                        {(summary.clicks / daysInRange).toFixed(1)}
                      </span>
                    </div>
                    <span className="metric-meta">Across {daysInRange} {daysInRange === 1 ? "day" : "days"}</span>
                  </div>
                  <div className="metric">
                    <span className="metric-label">Countries</span>
                    <div className="metric-row">
                      <span className="metric-value">
                        {fmt(countryCodes.length)}
                      </span>
                    </div>
                    <span className="metric-meta">
                      {topCountry
                        ? `Top country · ${countryNameFromCode(topCountry) || topCountry}`
                        : "No location data"}
                    </span>
                  </div>
                </div>

                <TrafficChart data={series} />
              </>
            )}

            {activeSection === "geography" && (
              <div className="split">
                <section className="panel">
                  <div className="panel-head">
                    <h2 className="panel-title">Top countries</h2>
                    <span className="panel-sub">
                      {topCountries.length}{" "}
                      {topCountries.length === 1 ? "country" : "countries"}
                    </span>
                  </div>
                  <div className="panel-body" style={{ padding: 0 }}>
                    {topCountries.length === 0 && (
                      <StatePanel
                        compact
                        title="No country data for these clicks"
                        action={
                          <button className="ui-btn ui-btn--secondary" type="button" onClick={() => changeSection("overview")}>
                            View traffic
                          </button>
                        }
                      />
                    )}
                    {topCountries.map((item, index) => {
                      const pct =
                        totalClicks > 0
                          ? Math.round((item.clicks / totalClicks) * 100)
                          : 0;
                      return (
                        <div
                          key={item.country}
                          style={{
                            display: "grid",
                            gridTemplateColumns: "26px 1fr auto",
                            gap: 10,
                            alignItems: "center",
                            padding: "10px 16px",
                            borderTop: index ? "1px solid var(--line)" : 0,
                          }}
                        >
                          <span className="metric-meta">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 8,
                                fontSize: "var(--text-sm)",
                                color: "var(--ink-2)",
                              }}
                            >
                              <CountryFlag
                                code={item.country}
                                className="w-4 h-3 shrink-0"
                              />
                              <span
                                style={{
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {countryNameFromCode(item.country) ||
                                  item.country}
                              </span>
                            </div>
                            <div
                              style={{
                                height: 3,
                                marginTop: 6,
                                borderRadius: 2,
                                background: "var(--surface-3)",
                                overflow: "hidden",
                              }}
                            >
                              <div
                                style={{
                                  width: `${Math.max((item.clicks / maxCountryClicks) * 100, 1)}%`,
                                  height: "100%",
                                  background: "var(--chart-1)",
                                }}
                              />
                            </div>
                          </div>
                          <span className="metric-meta" style={{ textAlign: "right" }}>
                            {fmt(item.clicks)}
                            <br />
                            {pct}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="panel">
                  <div className="panel-head">
                    <h2 className="panel-title">World map</h2>
                    <span className="panel-sub">Top countries by clicks</span>
                  </div>
                  <div className="panel-body">
                    <Suspense
                      fallback={
                        <LoadingLabel centered height={320}>
                          Loading map…
                        </LoadingLabel>
                      }
                    >
                      <WorldMapChart countries={topCountries} />
                    </Suspense>
                  </div>
                </section>
              </div>
            )}

            {activeSection === "technology" && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: 16,
                }}
              >
                <section className="panel">
                  <div className="panel-head">
                    <h2 className="panel-title">Devices</h2>
                  </div>
                  <div className="panel-body breakdown-panel">
                    <DonutBreakdown
                      data={a?.devices ?? []}
                      title="Devices"
                      icon={<LuMonitor className="w-4 h-4" />}
                      iconFor={(label) => (
                        <DeviceIcon type={label} className="w-3.5 h-3.5" />
                      )}
                    />
                  </div>
                </section>
                <section className="panel">
                  <div className="panel-head">
                    <h2 className="panel-title">Browsers</h2>
                  </div>
                  <div className="panel-body breakdown-panel">
                    <DonutBreakdown
                      data={a?.browsers ?? []}
                      title="Browsers"
                      icon={<LuGlobe className="w-4 h-4" />}
                      iconFor={(label) => (
                        <BrowserIcon name={label} className="w-3.5 h-3.5" />
                      )}
                    />
                  </div>
                </section>
                <section className="panel">
                  <div className="panel-head">
                    <h2 className="panel-title">Operating systems</h2>
                  </div>
                  <div className="panel-body breakdown-panel">
                    <DonutBreakdown
                      data={a?.os ?? []}
                      title="Operating systems"
                      icon={<LuCpu className="w-4 h-4" />}
                      iconFor={(label) => (
                        <OsIcon name={label} className="w-3.5 h-3.5" />
                      )}
                    />
                  </div>
                </section>
              </div>
            )}

            {activeSection === "links" && topLinks.length === 0 && (
              <StatePanel
                kind="search"
                title={hasNoLinks ? "No links yet" : "No link data for this period"}
                action={
                  <Link className="ui-btn ui-btn--secondary" to={hasNoLinks ? "/links?create=1" : "/links"}>
                    {hasNoLinks ? "Create a link" : "View links"}
                  </Link>
                }
              />
            )}

            {activeSection === "links" && topLinks.length > 0 && (
              <section className="panel">
                <div className="panel-head">
                  <h2 className="panel-title">Top links</h2>
                  <span className="panel-sub">
                    Select a link to see its traffic
                  </span>
                </div>
                <div style={{ overflowX: "auto" }} tabIndex={0} role="region" aria-label="Top links by traffic">
                  <table className="ui-table analytics-links">
                    <thead>
                      <tr>
                        <th style={{ width: 42 }}>#</th>
                        <th>Link</th>
                        <SortHeader
                          label="Clicks"
                          field="clicks"
                          sortField={sortField}
                          sortDir={sortDir}
                          onSort={toggleSort}
                          align="right"
                        />
                        <SortHeader
                          label="Visitors"
                          field="unique"
                          sortField={sortField}
                          sortDir={sortDir}
                          onSort={toggleSort}
                          align="right"
                        />
                        <SortHeader
                          label="Status"
                          field="status"
                          sortField={sortField}
                          sortDir={sortDir}
                          onSort={toggleSort}
                        />
                        <SortHeader
                          label="Countries"
                          field="countries"
                          sortField={sortField}
                          sortDir={sortDir}
                          onSort={toggleSort}
                          align="right"
                        />
                        <th className="num">Last click</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topLinks.map((link, index) => (
                        <tr
                          key={link.id}
                          tabIndex={0}
                          role="button"
                          aria-label={`View analytics for ${link.short_code}`}
                          style={{ cursor: "pointer" }}
                          onClick={() => focusLink(link.id)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              focusLink(link.id);
                            }
                          }}
                        >
                          <td className="g-idx">{index + 1}</td>
                          <td>
                            <div className="ui-cell-primary">
                              <span className="ui-code" title={link.short_code}>{link.short_code}</span>
                            </div>
                            {link.original_url && (
                              <div className="ui-cell-sub" title={link.original_url}>
                                {link.original_url}
                              </div>
                            )}
                          </td>
                          <td className="num">{fmt(link.clicks)}</td>
                          <td className="num">{fmt(link.unique)}</td>
                          <td>
                            {link.status === "active" ? (
                              <span className="badge" data-tone="active">
                                Active
                              </span>
                            ) : (
                              <span className="badge" data-tone="paused">
                                Paused
                              </span>
                            )}
                          </td>
                          <td className="num">{fmt(link.countries)}</td>
                          <td className="num" style={{ color: "var(--ink-3)" }}>
                            {formatDateTime(link.last_click_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {activeSection === "timeline" && (
              <section className="panel">
                <div className="panel-head">
                  <h2 className="panel-title">Click feed</h2>
                  <span className="panel-sub">
                    Select a day to see its clicks
                  </span>
                </div>
                <div className="panel-body">
                  <ClickTimeline
                    timeline={timelineReady ? (a?.timeline ?? []) : []}
                    dayCounts={a?.clicksOverTime ?? []}
                    selectedDay={selectedDay}
                    onSelectDay={setSelectedDay}
                    limit={timelineLimit}
                    onLoadMore={() =>
                      setTimelineLimit((limit) => Math.min(limit + 25, 500))
                    }
                    totalClicks={summary.clicks}
                    isLoading={!timelineReady}
                    isFetching={isPlaceholderData}
                    search={timelineSearch}
                    onSearchChange={setTimelineSearch}
                    onFocusLink={(id) => focusLink(id)}
                  />
                </div>
              </section>
            )}

            <p className="metric-meta">
              Refreshes every {Math.round(POLL_INTERVAL_MS / 1000)} seconds
              {" · "}{Intl.DateTimeFormat().resolvedOptions().timeZone}
            </p>
          </div>
        )}

        {!loading && !isError && !isEmpty && !noResults && !sectionReady && (
          <AnalyticsSkeleton />
        )}
      </div>
    </div>
  );
};

function fLinkIdLabel(linkId, links) {
  if (!linkId) return "";
  const match = links.find((link) => link.id === Number(linkId));
  return match ? `link ${match.short_code}` : `link #${linkId}`;
}

export default Analytics;
