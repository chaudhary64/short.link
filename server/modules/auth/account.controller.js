import { invalidateLinks } from "../links/links.cache.js";
import { updateUser, deleteUser } from "./user.repository.js";
import { serializeUser } from "./user.js";

export async function updateInfoController(req, res) {
  const userId = req.user.id;
  const { name } = req.body;

  const updatedUser = await updateUser(userId, { name });

  if (!updatedUser) {
    return res.status(404).json({ message: "User not found" });
  }

  res.status(200).json({
    message: "User information updated successfully",
    user: serializeUser(updatedUser),
  });
}

export async function deleteUserController(req, res) {
  const userId = req.user.id;

  const { user: deletedUser, codes } = await deleteUser(userId);
  if (!deletedUser) {
    return res.status(404).json({ message: "User not found" });
  }
  await invalidateLinks(codes);
  const { password, provider_id, auth_provider, ...safeUser } = deletedUser;
  res
    .status(200)
    .json({ message: "User deleted successfully", user: safeUser });
}
