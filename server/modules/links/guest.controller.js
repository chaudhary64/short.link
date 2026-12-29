import { createGuestLink, convertGuestLink } from "./guest.service.js";

export async function createGuestLinkController(req, res) {
  const result = await createGuestLink(req, req.body.originalUrl);
  res.status(result.alreadyExists ? 200 : 201).json({
    message: result.alreadyExists
      ? "You already have an active guest link. Create a free account for unlimited links."
      : "Link created successfully! It will expire in 24 hours. Create a free account to keep it forever.",
    ...result,
  });
}

export async function convertGuestLinkController(req, res) {
  const { short_code, fingerprint } = req.body;
  const { link, existing } = await convertGuestLink(req.user.id, short_code, fingerprint);
  res.json({
    message: existing
      ? "Your guest link has already been converted to a permanent link! It will no longer expire."
      : "Your guest link has been converted to a permanent link! It will no longer expire.",
    link,
  });
}
