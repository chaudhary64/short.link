import db, { redisClient } from "../db/index.js";
import { clicksTable } from "../models/analytics.schema.js";
import { linksTable } from "../models/links.schema.js";
import { and, eq, sql, desc, isNotNull, inArray } from "drizzle-orm";
import { getClientInfo } from "../utils/clientInfo.js";
import { claimClickSlot, shouldTrackClick } from "../utils/clickGuard.js";

const tzLiteral = (tz) => {
  const safe =
    typeof tz === "string" &&
    /^[A-Za-z0-9_+\-]+(?:\/[A-Za-z0-9_+\-]+)*$/.test(tz)
      ? tz
      : "UTC";
  return sql.raw(`'${safe}'`);
};

const escapeLike = (value) =>
  String(value ?? "").replace(/[\\%_]/g, (c) => `\\${c}`);

const clickConditions = (filters = {}) => {
  const conditions = [];

  if (filters.country)
    conditions.push(eq(clicksTable.country, filters.country));
  if (filters.device)
    conditions.push(eq(clicksTable.device_type, filters.device));

  const tz = filters.tz || "UTC";
  if (filters.from) {
    conditions.push(
      sql`${clicksTable.clicked_at} >= (${filters.from}::date::timestamp AT TIME ZONE ${tzLiteral(tz)})`,
    );
  }
  if (filters.to) {
    conditions.push(
      sql`${clicksTable.clicked_at} < (((${filters.to}::date + 1)::timestamp) AT TIME ZONE ${tzLiteral(tz)})`,
    );
  }

  return conditions;
};

const normalizeFilters = (filters = {}) => {
  const conditions = [];
  if (filters.linkId)
    conditions.push(eq(clicksTable.link_id, Number(filters.linkId)));
  conditions.push(...clickConditions(filters));
  return conditions.length ? and(...conditions) : undefined;
};

async function recordClick(linkId, clickData) {
  try {
    await db.insert(clicksTable).values({
      link_id: linkId,
      country: clickData.country || null,
      city: clickData.city || null,
      device_type: clickData.device_type || null,
      browser: clickData.browser || null,
      os: clickData.os || null,
      visitor_hash: clickData.visitor_hash || null,
    });
  } catch (error) {
    console.error("[analytics] Failed to record click:", error);
  }
}

async function recordClickForLink(linkId, req) {
  try {
    if (!shouldTrackClick(req)) return;
    const clickData = getClientInfo(req);
    const allowed = await claimClickSlot(
      redisClient,
      `link:${linkId}`,
      clickData.visitor_hash,
      req.headers?.["user-agent"],
    );
    if (!allowed) return;
    await recordClick(linkId, clickData);
  } catch (error) {
    console.error("[analytics] Failed to record click:", error);
  }
}

async function bulkInsertClicks(rows) {
  if (!rows.length) return;

  const CHUNK = 5000;
  for (let i = 0; i < rows.length; i += CHUNK) {
    await db.insert(clicksTable).values(rows.slice(i, i + CHUNK));
  }
}

async function countClicksForLink(linkId) {
  const [row] = await db
    .select({ count: sql`count(*)::int` })
    .from(clicksTable)
    .where(eq(clicksTable.link_id, linkId));
  return row?.count ?? 0;
}

async function getSummary(userId, filters) {
  const where = and(
    sql`${clicksTable.link_id} IN (SELECT ${linksTable.id} FROM ${linksTable} WHERE ${linksTable.user_id} = ${userId})`,
    normalizeFilters(filters),
  );

  const [row] = await db
    .select({
      clicks: sql`count(*)::int`,
      uniqueClicks: sql`count(distinct ${clicksTable.visitor_hash})::int`,
    })
    .from(clicksTable)
    .where(where);

  return {
    clicks: row?.clicks ?? 0,
    uniqueClicks: row?.uniqueClicks ?? 0,
  };
}

async function getClicksOverTime(userId, filters) {
  const where = and(
    sql`${clicksTable.link_id} IN (SELECT ${linksTable.id} FROM ${linksTable} WHERE ${linksTable.user_id} = ${userId})`,
    normalizeFilters(filters),
  );

  const tz = filters.tz || "UTC";
  const dayExpr = sql`date_trunc('day', ${clicksTable.clicked_at} AT TIME ZONE ${tzLiteral(tz)})`;
  const rows = await db
    .select({
      date: sql`to_char(${dayExpr}, 'YYYY-MM-DD')`,
      clicks: sql`count(*)::int`,
      visitors: sql`count(distinct ${clicksTable.visitor_hash})::int`,
    })
    .from(clicksTable)
    .where(where)
    .groupBy(dayExpr)
    .orderBy(dayExpr);

  return rows.map((r) => ({
    date: r.date,
    clicks: r.clicks,
    visitors: r.visitors,
  }));
}

async function getTopCountries(userId, filters) {
  const where = and(
    sql`${clicksTable.link_id} IN (SELECT ${linksTable.id} FROM ${linksTable} WHERE ${linksTable.user_id} = ${userId})`,
    normalizeFilters(filters),
    isNotNull(clicksTable.country),
  );

  return db
    .select({
      country: clicksTable.country,
      clicks: sql`count(*)::int`,
    })
    .from(clicksTable)
    .where(where)
    .groupBy(clicksTable.country)
    .orderBy(desc(sql`count(*)`))
    .limit(12);
}

async function getDeviceBreakdown(userId, filters) {
  const where = and(
    sql`${clicksTable.link_id} IN (SELECT ${linksTable.id} FROM ${linksTable} WHERE ${linksTable.user_id} = ${userId})`,
    normalizeFilters(filters),
    isNotNull(clicksTable.device_type),
  );

  return db
    .select({
      label: clicksTable.device_type,
      clicks: sql`count(*)::int`,
    })
    .from(clicksTable)
    .where(where)
    .groupBy(clicksTable.device_type)
    .orderBy(desc(sql`count(*)`));
}

async function getBrowserBreakdown(userId, filters) {
  const where = and(
    sql`${clicksTable.link_id} IN (SELECT ${linksTable.id} FROM ${linksTable} WHERE ${linksTable.user_id} = ${userId})`,
    normalizeFilters(filters),
    isNotNull(clicksTable.browser),
  );

  return db
    .select({
      label: clicksTable.browser,
      clicks: sql`count(*)::int`,
    })
    .from(clicksTable)
    .where(where)
    .groupBy(clicksTable.browser)
    .orderBy(desc(sql`count(*)`));
}

async function getOsBreakdown(userId, filters) {
  const where = and(
    sql`${clicksTable.link_id} IN (SELECT ${linksTable.id} FROM ${linksTable} WHERE ${linksTable.user_id} = ${userId})`,
    normalizeFilters(filters),
    isNotNull(clicksTable.os),
  );

  return db
    .select({
      label: clicksTable.os,
      clicks: sql`count(*)::int`,
    })
    .from(clicksTable)
    .where(where)
    .groupBy(clicksTable.os)
    .orderBy(desc(sql`count(*)`));
}

async function getTopLinks(userId, filters) {
  const clickFilters = clickConditions(filters);

  const linkConditions = [eq(linksTable.user_id, userId)];
  if (filters.linkId && !isNaN(filters.linkId)) {
    linkConditions.push(eq(linksTable.id, Number(filters.linkId)));
  }

  const clickJoin = clickFilters.length
    ? and(eq(clicksTable.link_id, linksTable.id), ...clickFilters)
    : eq(clicksTable.link_id, linksTable.id);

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
    .where(and(...linkConditions))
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

async function getLinkPerformance(userId, filters) {
  const links = await getTopLinks(userId, filters);
  if (!links.length || !filters.from || !filters.to || filters.from > filters.to)
    return links;

  // Shift calendar dates before applying the requested zone, including across DST.
  const start = Date.parse(filters.from);
  const previous = new Date(start - (Date.parse(filters.to) - start + 86400000));
  if (previous.getUTCFullYear() < 1) return links;
  const from = previous.toISOString().slice(0, 10);
  const day = sql`(${clicksTable.clicked_at} AT TIME ZONE ${tzLiteral(filters.tz)})::date`;
  const rows = await db
    .select({
      id: clicksTable.link_id,
      date: sql`to_char(${day}, 'YYYY-MM-DD')`,
      clicks: sql`count(*)::int`,
    })
    .from(clicksTable)
    .where(and(
      inArray(clicksTable.link_id, links.map((link) => link.id)),
      ...clickConditions({ ...filters, from }),
    ))
    .groupBy(clicksTable.link_id, day)
    .orderBy(day);

  const byId = new Map(links.map((link) => [
    link.id, { ...link, previousClicks: 0, daily: [] },
  ]));
  for (const { id, date, clicks } of rows) {
    const link = byId.get(id);
    if (date < filters.from) link.previousClicks += clicks;
    else link.daily.push({ date, clicks });
  }
  return Array.from(byId.values());
}

async function getTimeline(userId, filters, limit = 25) {
  const conditions = [
    sql`${clicksTable.link_id} IN (SELECT ${linksTable.id} FROM ${linksTable} WHERE ${linksTable.user_id} = ${userId})`,
    ...clickConditions(filters),
  ];
  if (filters.linkId)
    conditions.push(eq(clicksTable.link_id, Number(filters.linkId)));
  if (filters.day) {
    const tz = filters.tz || "UTC";
    conditions.push(
      sql`${clicksTable.clicked_at} >= (${filters.day}::date::timestamp AT TIME ZONE ${tzLiteral(tz)})`,
    );
    conditions.push(
      sql`${clicksTable.clicked_at} < (((${filters.day}::date + 1)::timestamp) AT TIME ZONE ${tzLiteral(tz)})`,
    );
  }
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

async function getFilterOptions(userId, filters = {}) {
  const userLinks = sql`${clicksTable.link_id} IN (SELECT ${linksTable.id} FROM ${linksTable} WHERE ${linksTable.user_id} = ${userId})`;
  const conditions = [
    userLinks,
    ...clickConditions({ ...filters, country: null }),
    isNotNull(clicksTable.country),
  ];
  if (filters.linkId)
    conditions.push(eq(clicksTable.link_id, Number(filters.linkId)));

  const countries = await db
    .select({ value: clicksTable.country })
    .from(clicksTable)
    .where(and(...conditions))
    .groupBy(clicksTable.country)
    .orderBy(desc(sql`count(*)`));

  return {
    countries: countries.map((c) => c.value),
  };
}

export {
  recordClick,
  recordClickForLink,
  bulkInsertClicks,
  countClicksForLink,
  getSummary,
  getClicksOverTime,
  getTopCountries,
  getDeviceBreakdown,
  getBrowserBreakdown,
  getOsBreakdown,
  getTopLinks,
  getLinkPerformance,
  getTimeline,
  getFilterOptions,
};
