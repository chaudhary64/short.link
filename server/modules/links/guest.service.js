import crypto from "node:crypto";
import { guestCodeLength } from "../../config/settings.js";
import { redisClient } from "../../db/index.js";
import AppError from "../../shared/AppError.js";
import { claimCode, destinationConflict, uniqueConstraint } from "./codes.js";
import { invalidateLinks } from "./links.cache.js";
import {
  createLink,
  getLinkByShortCode,
  withCodeLock,
} from "./links.repository.js";
import {
  conversionId,
  conversionCommitted,
  persistHistory,
} from "./guest.history.js";
import {
  appendGuestVisit,
  convertedLinkId,
  createGuestDoc,
  fingerprintKey,
  finishGuest,
  freezeGuest,
  guestDocKey,
  resolveGuestDoc,
  unlinkFingerprint,
} from "./guest.store.js";

function generateFingerprint(req) {
  const ip =
    req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
    req.ip ||
    req.socket?.remoteAddress ||
    "unknown";
  const ua = req.headers["user-agent"] || "unknown";
  const raw = `${ip}:${ua}`;
  return crypto.createHash("sha256").update(raw).digest("hex").substring(0, 16);
}

// Normal reads and writes stay Redis-only. If a conversion interrupted one,
// wait for its transaction and recover even if the original process died.
async function activeGuest(code, tx, targetOnly = false) {
  const doc = await resolveGuestDoc(code, targetOnly);
  if (!doc?.conversion) return doc;
  if (!tx)
    return withCodeLock(code, (locked) =>
      activeGuest(code, locked, targetOnly),
    );

  const committed = await conversionCommitted(tx, doc.conversion.xid);
  await finishGuest(code, doc.conversion, committed);
  return committed ? null : doc;
}

export function resolveGuestTarget(code) {
  return activeGuest(code, null, true);
}

export async function trackGuestVisit(code, timestamp, visitId) {
  if (!visitId || (await appendGuestVisit(code, timestamp, visitId))) return;
  return withCodeLock(code, async (tx) => {
    const guest = await activeGuest(code, tx, true);
    if (
      guest?.visitId === visitId &&
      (await appendGuestVisit(code, timestamp, visitId))
    )
      return;
    // Codes can be reused. Only follow the receipt for this exact guest.
    return convertedLinkId(visitId);
  });
}

export async function createGuestLink(req, url) {
  const fingerprint = generateFingerprint(req);
  const key = fingerprintKey(fingerprint);
  for (let attempt = 0; attempt < 5; attempt++) {
    let code = await redisClient.get(key);
    const reused = Boolean(code);
    if (!code) {
      code = await claimCode(
        { length: guestCodeLength, exclude: fingerprint },
        async (candidate) =>
          (await createGuestDoc(candidate, url, fingerprint))
            ? candidate
            : null,
      );
      if (!code) continue; // Another request published this fingerprint first.
    }

    const doc = await activeGuest(code);
    const expiresAt = await redisClient.pExpireTime(guestDocKey(code));
    const remaining = expiresAt - Date.now();
    if (!doc || remaining <= 0) {
      await unlinkFingerprint(code, fingerprint);
      continue;
    }
    return {
      link: {
        short_code: code,
        original_url: doc.url,
        views: Number(doc.views) || 0,
        guest: true,
      },
      expiresAt,
      expiresIn: reused ? Math.ceil(remaining / 1000) + "s" : "24h",
      ...(reused && { alreadyExists: true }),
      fingerprint,
    };
  }
  throw new Error("Concurrent guest link unavailable");
}

const expired = () =>
  new AppError(
    404,
    "Guest link has expired. Create a new link from your dashboard.",
  );
const taken = () =>
  new AppError(
    409,
    "This short code is already taken in our system. Create a new link from your dashboard.",
  );

async function persistConversion(tx, userId, code, fingerprint) {
  if ((await redisClient.get(fingerprintKey(fingerprint))) !== code) {
    throw new AppError(
      404,
      "Guest link not found or has already expired. Create a new link instead.",
    );
  }
  const doc = await resolveGuestDoc(code);
  if (!doc || (doc.fingerprint && doc.fingerprint !== fingerprint)) {
    await unlinkFingerprint(code, fingerprint);
    throw expired();
  }

  const existing = await getLinkByShortCode(code, tx, { forShare: true });
  if (
    existing &&
    (existing.user_id !== userId || existing.original_url !== doc.url)
  ) {
    throw taken();
  }
  if (doc.conversion && (await conversionCommitted(tx, doc.conversion.xid))) {
    if (!existing) {
      await finishGuest(code, doc.conversion, true);
      throw expired();
    }
    return { link: existing, existing: true, receipt: doc.conversion };
  }

  const link = existing ?? (await createLink(userId, doc.url, code, tx));
  // Store the transaction ID before inserting clicks. After a crash, even
  // an empty snapshot has a definitive outcome independent of click counts.
  const expiresAt = await redisClient.pExpireTime(guestDocKey(code));
  const snapshot = await freezeGuest(
    code,
    fingerprint,
    await conversionId(tx),
    link.id,
  );
  if (!snapshot) throw expired();
  try {
    await persistHistory(tx, link.id, snapshot, expiresAt, Boolean(existing));
  } catch (error) {
    console.error(
      "[convert-guest] click migration failed:",
      error.cause?.message ?? error.message,
    );
    throw new AppError(
      500,
      "Could not preserve your guest link's history. Please try again.",
    );
  }
  return { link, existing: Boolean(existing), receipt: snapshot.conversion };
}

export async function convertGuestLink(userId, code, fingerprint) {
  let result;
  try {
    result = await withCodeLock(code, (tx) =>
      persistConversion(tx, userId, code, fingerprint),
    );
  } catch (error) {
    const constraint = uniqueConstraint(error);
    if (constraint === "user_url_unique") throw destinationConflict();
    if (constraint === "links_short_code_unique") throw taken();
    throw error;
  }

  await invalidateLinks([code]);
  // The transaction committed. A later read can recover the frozen document.
  try {
    await finishGuest(code, result.receipt, true);
  } catch (error) {
    console.error("[convert-guest] cleanup deferred:", error.message);
  }
  return { link: result.link, existing: result.existing };
}
