import { invalidateLinks } from "./links.cache.js";
import { permanentCodeLength } from "../../config/settings.js";
import AppError from "../../shared/AppError.js";
import { claimCode, destinationConflict, uniqueConstraint } from "./codes.js";
import {
  createLink,
  deleteLink,
  getLinkById,
  updateLink,
} from "./links.repository.js";

async function ownedLink(userId, id) {
  const link = await getLinkById(id);
  if (!link) throw new AppError(404, "Link not found");
  if (link.user_id !== userId) {
    throw new AppError(403, "Forbidden: You do not own this link");
  }
  return link;
}

export async function createPermanentLink(userId, { originalUrl, shortCode }) {
  const link = await claimCode(
    { requested: shortCode, length: permanentCodeLength },
    (code, tx) => createLink(userId, originalUrl, code, tx),
  );
  await invalidateLinks([link.short_code]);
  return link;
}

export async function editPermanentLink(userId, id, { originalUrl, shortCode, status }) {
  const current = await ownedLink(userId, id);
  const rename = shortCode && shortCode !== current.short_code;
  const fields = status ? { status } : { original_url: originalUrl };
  let previousCode = current.short_code;
  let link;
  if (rename) {
    link = await claimCode({ requested: shortCode }, async (code, tx) => {
      // Another rename may have committed since the ownership check.
      const locked = await getLinkById(id, tx);
      if (!locked) throw new AppError(404, "Link not found");
      previousCode = locked.short_code;
      return updateLink(id, { ...fields, short_code: code }, tx);
    });
  } else {
    try {
      link = await updateLink(id, fields);
    } catch (error) {
      if (uniqueConstraint(error) === "user_url_unique") throw destinationConflict();
      throw error;
    }
  }
  if (!link) throw new AppError(404, "Link not found");
  await invalidateLinks([previousCode, link.short_code]);
  return link;
}

export async function removePermanentLink(userId, id) {
  await ownedLink(userId, id);
  const deleted = await deleteLink(id);
  if (deleted) await invalidateLinks([deleted.short_code]);
}
