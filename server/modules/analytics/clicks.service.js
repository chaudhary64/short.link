import db, { redisClient } from "../../db/index.js";
import { clicksTable } from "../../models/analytics.schema.js";
import { getClientInfo } from "../../utils/clientInfo.js";
import { trackGuestVisit } from "../links/guest.service.js";
import { claimClickSlot, shouldTrackClick } from "./clickGuard.js";

export async function recordClick(link, code, req) {
  try {
    if (!shouldTrackClick(req)) return;
    const info = getClientInfo(req);
    const claim = (scope) =>
      claimClickSlot(
        redisClient,
        scope,
        info.visitor_hash,
        req.headers?.["user-agent"],
      );

    let linkId = link.id;
    if (link.guest) {
      if (!(await claim(`guest:${link.visitId}`))) return;
      // A conversion racing this visit can return the permanent link ID.
      linkId = await trackGuestVisit(code, Date.now(), link.visitId);
      if (!linkId) return;
    }

    if (!(await claim(`link:${linkId}`))) return;
    await db.insert(clicksTable).values({
      link_id: linkId,
      country: info.country || null,
      city: info.city || null,
      device_type: info.device_type || null,
      browser: info.browser || null,
      os: info.os || null,
      visitor_hash: info.visitor_hash || null,
    });
  } catch (error) {
    console.error("[analytics] Failed to record click:", error);
  }
}
