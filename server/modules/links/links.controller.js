import { isAvailable } from "./codes.js";
import { getAllLinksByUserId } from "./links.repository.js";
import {
  createPermanentLink,
  editPermanentLink,
  removePermanentLink,
} from "./links.service.js";

export async function getLinkController(req, res) {
  try {
    const links = await getAllLinksByUserId(req.user.id);
    res.json({ links });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  }
}

export async function checkAliasController(req, res) {
  res.json({ available: await isAvailable(req.validatedQuery.alias) });
}

export async function postLinkController(req, res) {
  const link = await createPermanentLink(req.user.id, req.body);
  res.status(201).json({ message: "Link created successfully", link });
}

export async function editLinkController(req, res) {
  const link = await editPermanentLink(req.user.id, req.params.id, req.body);
  res.json({ message: "Link updated successfully", link });
}

export async function updateLinkStatusController(req, res) {
  const link = await editPermanentLink(req.user.id, req.params.id, req.body);
  const action = req.body.status === "active" ? "activated" : "disabled";
  res.json({ message: `Link ${action} successfully`, link });
}

export async function removeLinkController(req, res) {
  await removePermanentLink(req.user.id, req.params.id);
  res.status(204).send();
}
