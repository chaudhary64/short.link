import { ttlSeconds } from "../../config/settings.js";
import crypto from "node:crypto";

function headerContains(req, name, tokens) {
  const raw = req?.headers?.[name];
  if (!raw) return false;
  const value = String(raw).toLowerCase();
  return tokens.some((token) => value.includes(token));
}

export function shouldTrackClick(req) {
  if (!req) return false;
  const method = String(req.method || "GET").toUpperCase();
  if (method !== "GET") return false;

  if (headerContains(req, "sec-purpose", ["prefetch", "prerender"])) {
    return false;
  }
  if (headerContains(req, "purpose", ["prefetch", "preview"])) return false;
  if (headerContains(req, "x-purpose", ["preview"])) return false;
  if (headerContains(req, "x-moz", ["prefetch"])) return false;

  return true;
}

export async function claimClickSlot(
  redisClient,
  scopeKey,
  visitorHash,
  userAgent,
) {
  if (!visitorHash || !redisClient?.isOpen || redisClient.isReady === false)
    return true;

  const uaHash = crypto
    .createHash("sha256")
    .update(String(userAgent || ""))
    .digest("hex")
    .slice(0, 16);
  const key = `click_dedupe:${scopeKey}:${visitorHash}:${uaHash}`;

  try {
    const claimed = await redisClient.set(key, "1", {
      NX: true,
      EX: ttlSeconds.clickDedupe,
    });
    return claimed === "OK";
  } catch (error) {
    console.error("[analytics] Click dedupe failed, recording click:", error);
    return true;
  }
}
