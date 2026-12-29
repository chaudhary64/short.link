import db from "../../db/index.js";
import { clicksTable } from "../../models/analytics.schema.js";
import { linksTable } from "../../models/links.schema.js";
import { and, eq, sql, desc, isNotNull, inArray } from "drizzle-orm";

const escapeLike = (value) =>
  String(value ?? "").replace(/[\\%_]/g, (c) => `\\${c}`);

function dateRange(from, to, tz = "UTC") {
  // Use local midnights so the inclusive end date works across DST changes.
  return and(
    from
      ? sql`${clicksTable.clicked_at} >= (${from}::date::timestamp AT TIME ZONE ${tz})`
      : undefined,
    to
      ? sql`${clicksTable.clicked_at} < ((${to}::date + 1)::timestamp AT TIME ZONE ${tz})`
      : undefined,
  );
}

function clickConditions({ country, device, from, to, tz }) {
  return and(
    country ? eq(clicksTable.country, country) : undefined,
    device ? eq(clicksTable.device_type, device) : undefined,
    dateRange(from, to, tz),
  );
}

function ownedLinks(userId, { linkId }) {
  return and(
    eq(linksTable.user_id, userId),
    linkId != null ? eq(linksTable.id, linkId) : undefined,
  );
}

function ownedClicks(userId, filters) {
  const ids = db
    .select({ id: linksTable.id })
    .from(linksTable)
    .where(ownedLinks(userId, filters));
  return and(inArray(clicksTable.link_id, ids), clickConditions(filters));
}

const localDate = (tz = "UTC") =>
  sql`to_char(${clicksTable.clicked_at} AT TIME ZONE ${tz}, 'YYYY-MM-DD')`.as(
    "date",
  );

export async function getSummary(userId, filters) {
  const [row] = await db
    .select({
      clicks: sql`count(*)::int`,
      uniqueClicks: sql`count(distinct ${clicksTable.visitor_hash})::int`,
    })
    .from(clicksTable)
    .where(ownedClicks(userId, filters));

  return {
    clicks: row?.clicks ?? 0,
    uniqueClicks: row?.uniqueClicks ?? 0,
  };
}

export function getClicksOverTime(userId, filters) {
  return db
    .select({
      date: localDate(filters.tz),
      clicks: sql`count(*)::int`,
      visitors: sql`count(distinct ${clicksTable.visitor_hash})::int`,
    })
    .from(clicksTable)
    .where(ownedClicks(userId, filters))
    .groupBy(sql`"date"`)
    .orderBy(sql`"date"`);
}

function breakdown(userId, filters, column, key = "label") {
  return db
    .select({ [key]: column, clicks: sql`count(*)::int` })
    .from(clicksTable)
    .where(and(ownedClicks(userId, filters), isNotNull(column)))
    .groupBy(column)
    .orderBy(desc(sql`count(*)`));
}

export const getTopCountries = (userId, filters) =>
  breakdown(userId, filters, clicksTable.country, "country").limit(12);

export const getDeviceBreakdown = (userId, filters) =>
  breakdown(userId, filters, clicksTable.device_type);

export const getBrowserBreakdown = (userId, filters) =>
  breakdown(userId, filters, clicksTable.browser);

export const getOsBreakdown = (userId, filters) =>
  breakdown(userId, filters, clicksTable.os);

export async function getTopLinks(userId, filters) {
  // Keep click filters in the join so links with no matching visits survive.
  const clickJoin = and(
    eq(clicksTable.link_id, linksTable.id),
    clickConditions(filters),
  );
  const rows = await db
    .select({
      id: linksTable.id,
      short_code: linksTable.short_code,
      original_url: linksTable.original_url,
      status: linksTable.status,
      created_at: linksTable.created_at,
      updated_at: linksTable.updated_at,
      clicks: sql`count(${clicksTable.id})::int`,
      unique: sql`count(distinct ${clicksTable.visitor_hash})::int`,
      countries: sql`count(distinct ${clicksTable.country})::int`,
      last_click_at: sql`max(${clicksTable.clicked_at})`,
    })
    .from(linksTable)
    .leftJoin(clicksTable, clickJoin)
    .where(ownedLinks(userId, filters))
    .groupBy(
      linksTable.id,
      linksTable.short_code,
      linksTable.original_url,
      linksTable.status,
      linksTable.created_at,
      linksTable.updated_at,
    )
    .orderBy(desc(sql`count(${clicksTable.id})`), linksTable.id)
    .limit(50);

  return rows.map((r) => ({
    ...r,
    ctr: r.clicks > 0 ? Number(((r.unique / r.clicks) * 100).toFixed(1)) : 0,
  }));
}

export async function getLinkPerformance(userId, filters) {
  const links = await getTopLinks(userId, filters);
  if (
    !links.length ||
    !filters.from ||
    !filters.to ||
    filters.from > filters.to
  )
    return links;

  // Shift calendar dates before applying the requested zone, including across DST.
  const start = Date.parse(filters.from);
  const previous = new Date(
    start - (Date.parse(filters.to) - start + 86400000),
  );
  if (previous.getUTCFullYear() < 1) return links;
  const from = previous.toISOString().slice(0, 10);
  const rows = await db
    .select({
      id: clicksTable.link_id,
      date: localDate(filters.tz),
      clicks: sql`count(*)::int`,
    })
    .from(clicksTable)
    .where(
      and(
        inArray(
          clicksTable.link_id,
          links.map((link) => link.id),
        ),
        clickConditions({ ...filters, from }),
      ),
    )
    .groupBy(clicksTable.link_id, sql`"date"`)
    .orderBy(sql`"date"`);

  const byId = new Map(
    links.map((link) => [link.id, { ...link, previousClicks: 0, daily: [] }]),
  );
  for (const { id, date, clicks } of rows) {
    const link = byId.get(id);
    if (date < filters.from) link.previousClicks += clicks;
    else link.daily.push({ date, clicks });
  }
  return Array.from(byId.values());
}

export async function getTimeline(userId, filters, limit = 25) {
  const conditions = [
    ownedLinks(userId, filters),
    clickConditions(filters),
    dateRange(filters.day, filters.day, filters.tz),
  ];
  if (filters.q) {
    const like = `%${escapeLike(filters.q)}%`;
    conditions.push(sql`(
      ${linksTable.short_code} ILIKE ${like} OR
      ${linksTable.original_url} ILIKE ${like} OR
      ${clicksTable.city} ILIKE ${like} OR
      ${clicksTable.country} ILIKE ${like}
    )`);
  }

  return db
    .select({
      id: clicksTable.id,
      link_id: clicksTable.link_id,
      clicked_at: clicksTable.clicked_at,
      country: clicksTable.country,
      city: clicksTable.city,
      browser: clicksTable.browser,
      os: clicksTable.os,
      device_type: clicksTable.device_type,
      short_code: linksTable.short_code,
      original_url: linksTable.original_url,
    })
    .from(clicksTable)
    .innerJoin(linksTable, eq(clicksTable.link_id, linksTable.id))
    .where(and(...conditions))
    .orderBy(desc(clicksTable.clicked_at))
    .limit(limit);
}

export async function getFilterOptions(userId, filters) {
  // Keep other countries selectable even when one is selected.
  const rows = await breakdown(
    userId,
    { ...filters, country: null },
    clicksTable.country,
  );
  return { countries: rows.map((row) => row.label) };
}
