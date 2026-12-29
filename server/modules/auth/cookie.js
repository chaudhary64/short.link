import { ttlSeconds } from "../../config/settings.js";

// The SPA (Vercel) and the API (VPS) are different sites, so this cookie has
// to be cross-site capable in every deployment: SameSite=None requires Secure.
// These must not be gated on NODE_ENV -- production does not set it, and a Lax
// cookie is never sent on the cross-site /api/auth/refresh call, so every
// reload would drop the session.
const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "none",
  maxAge: ttlSeconds.refresh * 1000,
};

export function setRefreshCookie(res, token) {
  res.cookie("refresh_token", token, cookieOptions);
}

export function clearRefreshCookie(res) {
  res.clearCookie("refresh_token", cookieOptions);
}
