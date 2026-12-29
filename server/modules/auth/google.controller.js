import {
  getUserById,
  getUserByProviderId,
  updateUser,
} from "./user.repository.js";
import { getGoogleProfile, resolveGoogleUser } from "./google.service.js";
import { issueSession } from "./session.service.js";
import { serializeUser } from "./user.js";

export async function googleController(req, res) {
  const profile = await getGoogleProfile(req.body?.token);
  const user = await resolveGoogleUser(profile);
  const tokens = await issueSession(user, req, res);
  res.status(200).json({
    message: "Google Login successful",
    user: serializeUser(user),
    ...tokens,
  });
}

export async function linkGoogleController(req, res) {
  const userId = req.user.id;
  const { sub: googleId, email: googleEmail } = await getGoogleProfile(
    req.body?.token,
  );
  const user = await getUserById(userId);

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  if (user.provider_id) {
    return res.status(400).json({
      message: "Your Google account is already linked.",
    });
  }

  if (user.email.toLowerCase() !== googleEmail.toLowerCase()) {
    return res.status(400).json({
      message:
        "The Google account email does not match your account email. Please sign in with the same email.",
    });
  }

  const existingGoogleUser = await getUserByProviderId(googleId);
  if (existingGoogleUser) {
    return res.status(400).json({
      message: "This Google account is already linked to another user.",
    });
  }

  const updatedUser = await updateUser(userId, {
    provider_id: googleId,
  });

  res.status(200).json({
    message: "Google account linked successfully",
    user: serializeUser(updatedUser),
  });
}
