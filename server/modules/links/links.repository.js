import db from "../../db/index.js";
import { linksTable } from "../../models/links.schema.js";
import { clicksTable } from "../../models/analytics.schema.js";
import { eq, sql, desc } from "drizzle-orm";

async function getAllLinksByUserId(userId) {
  const links = await db
    .select({
      id: linksTable.id,
      user_id: linksTable.user_id,
      original_url: linksTable.original_url,
      short_code: linksTable.short_code,
      status: linksTable.status,
      created_at: linksTable.created_at,
      updated_at: linksTable.updated_at,
      views: sql`count(${clicksTable.id})::int`,
      last_click_at: sql`max(${clicksTable.clicked_at})`,
    })
    .from(linksTable)
    .leftJoin(clicksTable, eq(clicksTable.link_id, linksTable.id))
    .where(eq(linksTable.user_id, userId))
    .groupBy(
      linksTable.id,
      linksTable.user_id,
      linksTable.original_url,
      linksTable.short_code,
      linksTable.status,
      linksTable.created_at,
      linksTable.updated_at,
    )
    .orderBy(desc(linksTable.created_at));
  return links;
}

async function getLinkById(linkId, tx) {
  const query = (tx ?? db)
    .select()
    .from(linksTable)
    .where(eq(linksTable.id, linkId));
  const [link] = await (tx ? query.for("update") : query);
  return link;
}

async function getLinkByShortCode(
  shortCode,
  tx = db,
  { forShare = false } = {},
) {
  const query = tx
    .select()
    .from(linksTable)
    .where(eq(linksTable.short_code, shortCode));
  const [link] = await (forShare ? query.for("share") : query);
  return link;
}

// Keep connections available for auth, reporting and ordinary SQL while
// Redis is slow. Queue before checking out a PostgreSQL connection.
const waiting = [];
let available = 4;
export async function withRedisTransaction(work) {
  if (available) available--;
  else await new Promise((resolve) => waiting.push(resolve));
  try {
    return await db.transaction(work);
  } finally {
    if (waiting.length) waiting.shift()();
    else available++;
  }
}

// Both stores allocate from the same namespace. Hold the lock through the
// Redis write or PostgreSQL commit, using the transaction for all SQL inside.
export function withCodeLock(code, work) {
  return withRedisTransaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext('links'), hashtext(${code}))`,
    );
    return work(tx);
  });
}

async function createLink(userId, originalUrl, shortCode, tx = db) {
  const [link] = await tx
    .insert(linksTable)
    .values({
      user_id: userId,
      original_url: originalUrl,
      short_code: shortCode,
    })
    .returning();
  return link;
}

async function updateLink(linkId, updatedFields, tx = db) {
  const [link] = await tx
    .update(linksTable)
    .set(updatedFields)
    .where(eq(linksTable.id, linkId))
    .returning();
  return link;
}

async function deleteLink(linkId) {
  const [link] = await db
    .delete(linksTable)
    .where(eq(linksTable.id, linkId))
    .returning();
  return link;
}

export {
  getAllLinksByUserId,
  getLinkById,
  getLinkByShortCode,
  createLink,
  updateLink,
  deleteLink,
};
