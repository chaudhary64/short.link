import {
  getSummary,
  getClicksOverTime,
  getTopCountries,
  getDeviceBreakdown,
  getBrowserBreakdown,
  getOsBreakdown,
  getLinkPerformance,
  getTimeline,
  getFilterOptions,
} from "./analytics.queries.js";
import { dashboardFilters } from "./analytics.filters.js";

const parseLimit = (value) => {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) return 25;
  return Math.min(n, 500);
};

const SECTIONS = {
  overview: {},
  geography: { topCountries: getTopCountries },
  technology: {
    devices: getDeviceBreakdown,
    browsers: getBrowserBreakdown,
    os: getOsBreakdown,
  },
  links: { topLinks: getLinkPerformance },
  timeline: { timeline: getTimeline },
};

export default async function getAnalyticsController(req, res) {
  const query = req.validatedQuery;
  const filters = dashboardFilters(query);
  const view =
    typeof query.view === "string" && Object.hasOwn(SECTIONS, query.view)
      ? query.view
      : "overview";
  const limit = parseLimit(query.limit);
  const sections = {
    summary: getSummary,
    clicksOverTime: getClicksOverTime,
    ...SECTIONS[view],
    filters: getFilterOptions,
  };

  // A failed section should not hide successful reports.
  const fallbacks = {
    summary: { clicks: 0, uniqueClicks: 0 },
    filters: { countries: [] },
  };
  const entries = await Promise.all(
    Object.entries(sections).map(async ([name, run]) => {
      try {
        return [name, await run(req.user.id, filters, limit)];
      } catch (error) {
        console.error(`[analytics] Query ${name} failed:`, error);
        return [name, fallbacks[name] ?? []];
      }
    }),
  );
  const { summary, filters: options, ...reports } = Object.fromEntries(entries);
  res.status(200).json({
    view,
    day: filters.day,
    summary,
    filters: {
      from: filters.from,
      to: filters.to,
      countries: options.countries,
    },
    ...reports,
  });
}
