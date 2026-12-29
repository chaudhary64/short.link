import { ttlSeconds } from "../../config/settings.js";
import { redisClient } from "../../db/index.js";
import {
  getLinkByShortCode,
  withRedisTransaction,
} from "./links.repository.js";

// Old servers expect a plain URL at link:<code>. Never send JSON to that
// key or trust a legacy pair that may be incomplete or stale.
const cacheKey = (code) => `redirect:${code}`;
const legacyKeys = (code) => [`link:${code}`, `link:${code}:id`];
// A previous process may have exited with invalidations still pending.
const bootId = crypto.randomUUID();
const pending = new Map();

export async function invalidateLinks(codes) {
  const unique = [...new Set(codes)];
  if (!unique.length) return;
  const batch = Symbol();
  for (const code of unique) pending.set(code, batch);
  if (!redisClient.isReady) return;
  try {
    await redisClient.del(
      unique.flatMap((code) => [cacheKey(code), ...legacyKeys(code)]),
    );
    for (const code of unique) {
      if (pending.get(code) === batch) pending.delete(code);
    }
  } catch (error) {
    console.error("Link cache invalidation failed:", error.message);
  }
}

redisClient.on("ready", () => void invalidateLinks([...pending.keys()]));

export async function readCachedLink(code) {
  if (!redisClient.isReady) return null;
  if (pending.has(code)) {
    await invalidateLinks([code]);
    return null;
  }
  try {
    const raw = await redisClient.get(cacheKey(code));
    if (!raw) return null;
    const link = JSON.parse(raw);
    if (
      link?.bootId === bootId &&
      Number.isSafeInteger(link.id) &&
      link.id > 0 &&
      typeof link.original_url === "string" &&
      /^https?:\/\//i.test(link.original_url)
    ) {
      return { id: link.id, original_url: link.original_url };
    }
  } catch (error) {
    console.error("Link cache read failed:", error.message);
  }
  return null;
}

export async function loadPermanentLink(code) {
  if (!redisClient.isReady) return getLinkByShortCode(code);

  // A concurrent edit/delete must commit and invalidate AFTER this fill.
  return withRedisTransaction(async (tx) => {
    const link = await getLinkByShortCode(code, tx, { forShare: true });
    if (link?.status !== "active" || !redisClient.isReady) return link;
    const { id, original_url } = link;
    try {
      await redisClient
        .multi()
        .del(legacyKeys(code))
        .set(cacheKey(code), JSON.stringify({ bootId, id, original_url }), {
          EX: ttlSeconds.linkCache,
        })
        .exec();
    } catch (error) {
      console.error("Link cache write failed:", error.message);
    }
    return link;
  });
}
