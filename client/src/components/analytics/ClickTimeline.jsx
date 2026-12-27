import { StatePanel } from "../ui/StatePanel";
import { Link } from "react-router";
import LoadingLabel from "../ui/LoadingLabel.jsx";
import { useMemo, useState } from "react";
import {
  LuCalendarDays,
  LuChevronDown,
  LuSearch,
  LuX,
} from "react-icons/lu";

import CountryFlag from "./CountryFlag";
import Favicon from "./Favicon";
import { BrowserIcon, DeviceIcon, OsIcon } from "./DeviceIcons";
import { countryNameFromCode } from "../../utils/countryCodes";
import { formatDate, formatDateTime } from "../../utils/format";
import { dayKeyLabel } from "../../utils/timeline";

const clock = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });

function ClickRow({ click, onFocusLink }) {
  const [expanded, setExpanded] = useState(false);
  const date = new Date(click.clicked_at);
  const time = Number.isNaN(date.getTime()) ? "Unknown" : clock.format(date);
  const country = countryNameFromCode(click.country);
  const device = click.device_type || "Unknown device";
  const canFocus = onFocusLink && click.link_id != null;

  return (
    <>
      <tr className="feed-row" data-expanded={expanded}>
        <td>
          <button
            type="button"
            className="feed-link"
            disabled={!canFocus}
            onClick={() => onFocusLink(click.link_id)}
            aria-label={canFocus ? `View analytics for ${click.short_code}` : click.short_code}
            title={click.original_url}
          >
            <Favicon url={click.original_url} className="size-4 shrink-0" alt="" />
            <span>{click.short_code}</span>
          </button>
        </td>
        <td>
          <span className="feed-value capitalize" title={country}>
            <CountryFlag code={click.country} className="w-4 h-3 rounded-[2px] shrink-0" />
            {click.city || country || "Unknown"}
          </span>
        </td>
        <td>
          <span className="feed-value capitalize" title={device}>
            <DeviceIcon type={click.device_type} className="size-4 shrink-0" />
            <span className="feed-device-name">{device}</span>
          </span>
        </td>
        <td>
          <button
            type="button"
            className="feed-toggle"
            aria-expanded={expanded}
            aria-label={`Click details for ${click.short_code} at ${time}`}
            onClick={() => setExpanded(!expanded)}
          >
            <time dateTime={click.clicked_at} title={formatDateTime(click.clicked_at)}>{time}</time>
            <LuChevronDown aria-hidden="true" />
          </button>
        </td>
      </tr>
      {expanded && (
        <tr className="feed-detail">
          <td colSpan={4}>
            <dl>
              <div>
                <dt>Destination</dt>
                <dd>
                  <a href={click.original_url} target="_blank" rel="noopener noreferrer">
                    {click.original_url}
                  </a>
                </dd>
              </div>
              <div className="feed-device-detail">
                <dt>Device</dt>
                <dd className="capitalize">{device}</dd>
              </div>
              <div>
                <dt>Browser</dt>
                <dd><BrowserIcon name={click.browser} className="size-4 shrink-0" />{click.browser || "Unknown"}</dd>
              </div>
              <div>
                <dt>Operating system</dt>
                <dd><OsIcon name={click.os} className="size-4 shrink-0" />{click.os || "Unknown"}</dd>
              </div>
            </dl>
          </td>
        </tr>
      )}
    </>
  );
}

const ClickTimeline = ({
  timeline = [],
  dayCounts = [],
  selectedDay = null,
  onSelectDay,
  limit = 25,
  onLoadMore,
  totalClicks = 0,
  isLoading = false,
  isFetching = false,
  search = "",
  onSearchChange,
  onFocusLink,
}) => {
  const dayChips = useMemo(() => {
    return dayCounts
      .filter((d) => d.date && d.clicks > 0)
      .map((d) => ({ date: d.date, count: d.clicks }))
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [dayCounts]);

  const groups = useMemo(() => {
    const days = new Map();
    for (const click of timeline) {
      const day = formatDate(click.clicked_at);
      if (!days.has(day)) days.set(day, []);
      days.get(day).push(click);
    }
    return Array.from(days);
  }, [timeline]);

  const itemCount = timeline.length;
  const isLatest = !selectedDay;
  const activeDayCount = isLatest
    ? totalClicks
    : (dayChips.find((c) => c.date === selectedDay)?.count ?? itemCount);

  const isDayLoading = isFetching && isLoading;

  const isLoadingMore = isFetching && !isLoading && timeline.length < limit;

  const searching = search.trim().length > 0;

  const canLoadMore = searching
    ? !isLoading && timeline.length >= limit
    : !isLoading &&
      timeline.length < activeDayCount &&
      (timeline.length >= limit || isLoadingMore);

  const clearSearch = () => onSearchChange?.("");

  return (
    <div className="click-feed">
      <div className="feed-tools">
        <div className="feed-heading">
          <h2 className="panel-title">Click feed</h2>
          <span aria-live="polite">
            {searching && !isLoading && `${itemCount.toLocaleString()} ${itemCount === 1 ? "match" : "matches"}`}
          </span>
        </div>
        <div className="g-search">
          <LuSearch className="g-search-ico" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Search links, URLs, cities…"
            aria-label="Search clicks"
          />
          {search && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear search"
              className="g-search-x"
            >
              <LuX className="w-3 h-3" />
            </button>
          )}
        </div>
        <label className="feed-day">
          <LuCalendarDays aria-hidden="true" />
          <select
            aria-label="Filter clicks by day"
            value={selectedDay ?? ""}
            disabled={isDayLoading}
            onChange={(e) => onSelectDay(e.target.value || null)}
          >
            <option value="">All days</option>
            {dayChips.map(({ date, count }) => (
              <option key={date} value={date}>{dayKeyLabel(date)} &middot; {count.toLocaleString()}</option>
            ))}
          </select>
          <LuChevronDown aria-hidden="true" />
        </label>
      </div>

      {isLoading ? (
        <div
          className="flex flex-col gap-2"
          aria-busy="true"
          aria-label="Loading clicks"
        >
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-[var(--r-sm)] border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-3 animate-pulse"
            >
              <div className="w-9 h-9 shrink-0 rounded-[var(--r-xs)] border border-[var(--line)] bg-[var(--surface-3)]" />
              <div className="flex-1 min-w-0 flex flex-col gap-2">
                <div className="h-3 bg-[var(--surface-3)] w-1/3" />
                <div className="h-2.5 bg-[var(--surface-3)] w-1/2" />
              </div>
              <div className="w-14 shrink-0 flex flex-col gap-1.5">
                <div className="h-2.5 bg-[var(--surface-3)] w-12 ml-auto" />
                <div className="h-2 bg-[var(--surface-3)] w-10 ml-auto" />
              </div>
            </div>
          ))}
        </div>
      ) : itemCount === 0 ? (
        <StatePanel
          compact
          kind="search"
          title={searching ? "No clicks match your search" : selectedDay ? "No clicks on this day" : "No clicks in this period"}
          action={searching ? (
            <button type="button" onClick={clearSearch} className="ui-btn ui-btn--secondary">Clear search</button>
          ) : selectedDay ? (
            <button type="button" onClick={() => onSelectDay(null)} className="ui-btn ui-btn--secondary">Show all days</button>
          ) : (
            <Link className="ui-btn ui-btn--secondary" to="/links">View links</Link>
          )}
        />
      ) : (
        <div className="feed-events" role="region" aria-label="Click history" tabIndex={0} aria-busy={isLoadingMore}>
          <table className="feed-table" aria-label="Clicks by link and time">
            <thead>
              <tr>
                <th scope="col">Short link</th>
                <th scope="col">Location</th>
                <th scope="col">Device</th>
                <th scope="col">Clicked at</th>
              </tr>
            </thead>
            {groups.map(([day, clicks]) => (
              <tbody key={day}>
                <tr className="feed-date">
                  <th scope="rowgroup" colSpan={4}>{day}</th>
                </tr>
                {clicks.map((click) => (
                  <ClickRow key={click.id} click={click} onFocusLink={onFocusLink} />
                ))}
              </tbody>
            ))}
          </table>
        </div>
      )}

      {canLoadMore && (
        <div className="flex justify-center py-3">
          <button
            type="button"
            onClick={onLoadMore}
            disabled={isLoadingMore}
            className="g-btn g-btn-line g-btn-sm"
          >
            {isLoadingMore ? (
              <LoadingLabel size={14}>Loading…</LoadingLabel>
            ) : (
              "Load more"
            )}
          </button>
        </div>
      )}
    </div>
  );
};

export default ClickTimeline;
