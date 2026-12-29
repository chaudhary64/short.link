import { tokenSecrets, ttlSeconds } from "../../config/settings.js";
import jwt from "jsonwebtoken";
import { nanoid } from "nanoid";

function generateAccessToken(user, sid) {
  return jwt.sign({ id: user.id, sid }, tokenSecrets.access, {
    expiresIn: ttlSeconds.access,
  });
}

function generateRefreshToken(user) {
  return jwt.sign({ id: user.id, jti: nanoid() }, tokenSecrets.refresh, {
    expiresIn: ttlSeconds.refresh,
  });
}

function generateResetToken(user) {
  return jwt.sign({ id: user.id }, tokenSecrets.reset, {
    expiresIn: ttlSeconds.resetToken,
  });
}

function verifyAccessToken(token) {
  try {
    return jwt.verify(token, tokenSecrets.access);
  } catch {
    return null;
  }
}

function verifyRefreshToken(token) {
  try {
    return jwt.verify(token, tokenSecrets.refresh);
  } catch {
    return null;
  }
}

export {
  generateAccessToken,
  generateRefreshToken,
  generateResetToken,
  verifyAccessToken,
  verifyRefreshToken,
};
