import { and, eq, isNull, sql } from "drizzle-orm";
import { clicksTable } from "../../models/analytics.schema.js";
import { ttlSeconds } from "../../config/settings.js";

export async function conversionId(tx) {
  const { rows } = await tx.execute(sql`select pg_current_xact_id()::text as xid`);
  return rows[0].xid;
}

// Only read this under the same code lock, after the writer has finished.
export async function conversionCommitted(tx, xid) {
  const { rows } = await tx.execute(sql`select pg_xact_status(${xid}::xid8) as status`);
  const { status } = rows[0];
  if (status !== "committed" && status !== "aborted") {
    throw new Error("Guest conversion outcome unavailable");
  }
  return status === "committed";
}

function historyRows(doc, linkId, expiresAt) {
  const views = Number(doc.views) || 0;
  const rawTimes = Array.isArray(doc.clicks) ? doc.clicks : [];
  const minuteCounts = doc.perMinute || {};

  const rows = rawTimes
    .map((t) => Number(t))
    .filter((t) => Number.isFinite(t) && t > 0)
    .map((t) => ({
      link_id: linkId,
      clicked_at: new Date(t),
    }));

  const exactByMinute = new Map();
  for (const row of rows) {
    const minute = Math.floor(row.clicked_at.getTime() / 60000);
    exactByMinute.set(minute, (exactByMinute.get(minute) || 0) + 1);
  }

  const buckets = Object.entries(minuteCounts)
    .map(([minute, count]) => ({
      minute: Number(minute),
      count: parseInt(count, 10),
    }))
    .filter((b) => Number.isFinite(b.minute) && b.count > 0)
    .sort((a, b) => a.minute - b.minute);

  for (const bucket of buckets) {
    const bucketStart = bucket.minute * 60000;
    const overflow = Math.max(
      0,
      bucket.count - (exactByMinute.get(bucket.minute) || 0),
    );
    for (let i = 0; i < overflow; i++) {
      const frac = overflow > 1 ? i / overflow : 0;
      rows.push({
        link_id: linkId,
        clicked_at: new Date(bucketStart + frac * 60000),
      });
    }
  }

  const remaining = Math.max(0, views - rows.length);
  if (remaining > 0) {
    const start = expiresAt - ttlSeconds.guest * 1000;
    const oldest = rows.reduce(
      (min, row) => Math.min(min, row.clicked_at.getTime()),
      Date.now(),
    );
    const end = Math.max(start, oldest);
    const step = remaining > 1 ? (end - start) / (remaining - 1) : 0;
    for (let i = 0; i < remaining; i++) {
      rows.push({
        link_id: linkId,
        clicked_at: new Date(start + i * step),
      });
    }
  }

  return rows;
}

// Older converters could commit part of a batch. Match only guest-shaped
// rows and consume one per timestamp, including same-millisecond visits.
async function missingHistory(tx, linkId, rows) {
  const previous = await tx.select({ time: clicksTable.clicked_at })
    .from(clicksTable)
    .where(and(
      eq(clicksTable.link_id, linkId),
      isNull(clicksTable.visitor_hash),
      isNull(clicksTable.device_type),
      isNull(clicksTable.browser),
      isNull(clicksTable.os),
      isNull(clicksTable.city),
      isNull(clicksTable.country),
    ));
  const counts = new Map();
  for (const { time } of previous) {
    const ms = time.getTime();
    counts.set(ms, (counts.get(ms) || 0) + 1);
  }
  return rows.filter(({ clicked_at }) => {
    const ms = clicked_at.getTime();
    if (!counts.get(ms)) return true;
    counts.set(ms, counts.get(ms) - 1);
    return false;
  });
}

export async function persistHistory(tx, linkId, doc, expiresAt, existing) {
  const rows = historyRows(doc, linkId, expiresAt);
  const pending = existing ? await missingHistory(tx, linkId, rows) : rows;
  for (let i = 0; i < pending.length; i += 5000) {
    await tx.insert(clicksTable).values(pending.slice(i, i + 5000));
  }
}
