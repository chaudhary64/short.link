import { redisClient } from "../../db/index.js";
import { readCachedLink, loadPermanentLink } from "../links/links.cache.js";
import { resolveGuestTarget } from "../links/guest.service.js";
import { recordClick } from "../analytics/clicks.service.js";

async function guestTarget(code) {
  if (redisClient.isReady) {
    try {
      return await resolveGuestTarget(code);
    } catch (error) {
      console.error("Guest lookup failed:", error.message);
    }
  }
}

async function resolveLink(code) {
  const cached = await readCachedLink(code);
  if (cached) return cached;

  // Older versions allowed a guest and a permanent link to share a code.
  // Verify permanent ownership and disabled status before serving a guest.
  const guest = await guestTarget(code);
  const permanent = await loadPermanentLink(code);
  if (permanent) return permanent;
  if (guest)
    return { guest: true, original_url: guest.url, visitId: guest.visitId };
}

export default async function redirectController(req, res) {
  const { short_code: code } = req.params;
  const link = await resolveLink(code);
  if (!link) {
    return res.status(404).json({ message: "Short link not found" });
  }
  if (link.status === "disabled") {
    return res.status(410).json({
      message: "This link has been disabled and is no longer active.",
    });
  }

  res.redirect(302, link.original_url);
  void recordClick(link, code, req);
}
