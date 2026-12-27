const DAY = 86400000;
const dayLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const fullLabel = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

// API dates already reflect the requested time zone. UTC arithmetic keeps
// daylight saving transitions from skipping or duplicating calendar dates.
export function trafficSeries(rows, from, to) {
  const start = Date.parse(from);
  const days = (Date.parse(to) - start) / DAY + 1;
  if (!(days > 0)) return [];
  const span = days <= 92 ? 1 : Math.max(7, Math.ceil(days / 92));
  const points = Array.from({ length: Math.ceil(days / span) }, (_, index) => {
    const first = start + index * span * DAY;
    const count = Math.min(span, days - index * span);
    const last = first + (count - 1) * DAY;
    return {
      label: dayLabel.format(first),
      period: fullLabel.formatRange(first, last),
      days: count,
      clicks: 0,
      visitors: 0,
    };
  });
  for (const row of rows ?? []) {
    const offset = (Date.parse(row.date) - start) / DAY;
    if (!(offset >= 0 && offset < days)) continue;
    const point = points[Math.floor(offset / span)];
    point.clicks += Number(row.clicks ?? 0);
    point.visitors += Number(row.visitors ?? 0);
  }
  for (const point of points) {
    point.clicks /= point.days;
    point.visitors /= point.days;
  }
  return points;
}

export function clickChange(rows, to, windowDays) {
  const end = Date.parse(to);
  let current = 0;
  let previous = 0;
  for (const row of rows ?? []) {
    const age = (end - Date.parse(row.date)) / DAY;
    if (age < 0) continue;
    if (age < windowDays) current += Number(row.clicks);
    else if (age < windowDays * 2) previous += Number(row.clicks);
  }
  return previous ? ((current - previous) / previous) * 100 : null;
}

export function linkGrowth(clicks, previousClicks) {
  if (previousClicks == null) return null;
  if (!previousClicks) return clicks ? "New" : null;
  return ((clicks - previousClicks) / previousClicks) * 100;
}

export function linkTrend(daily, from, to) {
  if (!daily?.length) return [];
  const start = Date.parse(from);
  const days = (Date.parse(to) - start) / DAY + 1;
  if (!(days > 0)) return [];
  const buckets = Array(Math.min(60, days)).fill(0);
  for (const row of daily) {
    const offset = (Date.parse(row.date) - start) / DAY;
    if (offset >= 0 && offset < days)
      buckets[Math.floor(offset * buckets.length / days)] += Number(row.clicks);
  }
  return buckets;
}
