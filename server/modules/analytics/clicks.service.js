import db from "../../db/index.js";
import { clicksTable } from "../../models/analytics.schema.js";
import { getClientInfo } from "../../utils/clientInfo.js";
import { trackGuestVisit } from "../links/guest.service.js";
import { isDuplicateClick, shouldTrackClick } from "./clickGuard.js";

export async function recordClick(link, code, req) {
  try {
    if (!shouldTrackClick(req)) return;
    const info = getClientInfo(req);
    const visitorHash = info.visitor_hash;
    const userAgent = req.headers?.["user-agent"];

    let linkId = link.id;
    if (link.guest) {
      if (await isDuplicateClick(`guest:${link.visitId}`, visitorHash, userAgent))
        return;
      // A conversion racing this visit can return the permanent link ID.
      linkId = await trackGuestVisit(code, Date.now(), link.visitId);
      if (!linkId) return;
    }

    if (await isDuplicateClick(`link:${linkId}`, visitorHash, userAgent)) return;
    await db.insert(clicksTable).values({
      link_id: linkId,
      country: info.country || null,
      city: info.city || null,
      device_type: info.device_type || null,
      browser: info.browser || null,
      os: info.os || null,
      visitor_hash: visitorHash || null,
    });
  } catch (error) {
    console.error("[analytics] Failed to record click:", error);
  }
}
