import AppError from "../../shared/AppError.js";
import {
  getUserByEmail,
  getUserByProviderId,
  createUser,
  updateUser,
} from "./user.repository.js";
import { sendWelcomeEmail } from "./verification.service.js";

export async function getGoogleProfile(token) {
  if (!token) throw new AppError(400, "Google token is required");
  const response = await fetch(
    "https://www.googleapis.com/oauth2/v3/userinfo",
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  if (!response.ok) throw new AppError(401, "Invalid Google token");
  return response.json();
}

async function findGoogleUser(googleId, email) {
  const linked = await getUserByProviderId(googleId);
  if (linked) return linked;

  const existing = await getUserByEmail(email);
  if (existing) {
    return updateUser(existing.id, {
      provider_id: googleId,
      is_verified: true,
    });
  }
}

export async function resolveGoogleUser(profile) {
  const { sub: googleId, name, gender } = profile;
  const email = profile.email?.toLowerCase();
  let user = await findGoogleUser(googleId, email);
  if (user) return user;

  try {
    user = await createUser({
      name,
      email,
      password: null,
      auth_provider: "google",
      provider_id: googleId,
      gender: gender || "unknown",
      is_verified: true,
    });
  } catch (error) {
    // Another request may have registered this account during the lookup.
    if ((error.cause ?? error).code !== "23505") throw error;
    user = await findGoogleUser(googleId, email);
    if (!user) throw error;
  }
  sendWelcomeEmail(user);
  return user;
}
