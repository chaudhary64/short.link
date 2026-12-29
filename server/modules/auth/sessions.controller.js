import {
  getSessionByRefreshToken,
  deleteSessionFamily,
  withSessionLock,
  deleteSessionByIdAndUserId,
  deleteSessionsByUserId,
  getSessionsByUserId,
  hashRefreshToken,
} from "./session.repository.js";
import { verifyRefreshToken } from "./tokens.js";
import { clearRefreshCookie, setRefreshCookie } from "./cookie.js";
import { rotateSession } from "./session.service.js";
import { serializeUser } from "./user.js";

export async function getSessionsController(req, res) {
  const sessions = await getSessionsByUserId(req.user.id);
  const currentHash = req.cookies.refresh_token
    ? hashRefreshToken(req.cookies.refresh_token)
    : null;

  const list = sessions.map((s) => ({
    session_id: s.session_id,
    browser: s.browser,
    os: s.os,
    device_type: s.device_type,
    country: s.country,
    city: s.city,
    created_at: s.created_at,
    is_current: s.refresh_token === currentHash,
  }));

  return res.status(200).json({ sessions: list });
}

export async function revokeSessionController(req, res) {
  const sessionId = Number(req.params.id);
  if (!Number.isInteger(sessionId) || sessionId <= 0) {
    return res.status(400).json({ message: "Invalid session id" });
  }

  const deleted = await deleteSessionByIdAndUserId(sessionId, req.user.id);

  if (!deleted) {
    return res.status(404).json({ message: "Session not found" });
  }

  const isCurrent =
    !!req.cookies.refresh_token &&
    hashRefreshToken(req.cookies.refresh_token) === deleted.refresh_token;

  if (isCurrent) {
    clearRefreshCookie(res);
  }

  return res
    .status(200)
    .json({ message: "Session ended", ended_current: isCurrent });
}

export async function revokeAllSessionsController(req, res) {
  await deleteSessionsByUserId(req.user.id);
  clearRefreshCookie(res);
  return res.status(200).json({ message: "All sessions ended" });
}

export async function logoutController(req, res) {
  const token = req.cookies.refresh_token;
  if (!token) {
    return res.status(401).json({ message: "No refresh token provided" });
  }

  const session = await getSessionByRefreshToken(token);
  if (session) {
    await withSessionLock(session.user_id, (tx) =>
      deleteSessionFamily(tx, session.session_id),
    );
  }

  clearRefreshCookie(res);
  return res.status(200).json({ message: "Logged out successfully" });
}

export async function refreshController(req, res) {
  const { refresh_token } = req.cookies;

  if (!refresh_token) {
    return res.status(401).json({ message: "No refresh token provided" });
  }

  const decoded = verifyRefreshToken(refresh_token);

  if (!decoded) {
    clearRefreshCookie(res);
    return res
      .status(401)
      .json({ message: "Invalid or expired refresh token" });
  }

  const { user, tokens, revoked } = await rotateSession(
    decoded.id,
    refresh_token,
    req,
  );
  if (revoked) {
    clearRefreshCookie(res);
    return res.status(401).json({ message: "Session has been revoked" });
  }
  if (!user) {
    clearRefreshCookie(res);
    return res.status(401).json({ message: "Session not found" });
  }

  if (!user.is_verified) {
    clearRefreshCookie(res);
    return res
      .status(403)
      .json({ message: "Please verify your email address first" });
  }

  setRefreshCookie(res, tokens.refreshToken);
  res.status(200).json({
    message: "Tokens refreshed successfully",
    ...tokens,
    user: serializeUser(user),
  });
}
