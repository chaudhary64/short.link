import { setRefreshCookie } from "./cookie.js";
import { reuseGraceMs } from "../../config/settings.js";
import {
  activeReplacement,
  withSessionLock,
  getSessionByRefreshToken,
  deleteSessionFamily,
  createSession,
  markSessionRotated,
} from "./session.repository.js";
import { getSessionClientInfo } from "../../utils/clientInfo.js";
import { generateAccessToken, generateRefreshToken } from "./tokens.js";

async function createTokens(user, req, tx, previousSession) {
  const refreshToken = generateRefreshToken(user);

  const session = await createSession(
    {
      user_id: user.id,
      refresh_token: refreshToken,
      ...getSessionClientInfo(req),
    },
    tx,
  );

  const accessToken = generateAccessToken(user, session.session_id);

  if (previousSession) {
    await markSessionRotated(
      tx,
      previousSession.session_id,
      session.session_id,
    );
  }
  return { accessToken, refreshToken };
}

export async function issueSession(user, req, res) {
  const tokens = await createTokens(user, req);
  setRefreshCookie(res, tokens.refreshToken);
  return tokens;
}

export function rotateSession(userId, token, req) {
  return withSessionLock(userId, async (tx, user) => {
    const session = await getSessionByRefreshToken(token, tx);
    if (!user || session?.user_id !== userId) return {};
    if (
      session.rotated_at &&
      Date.now() - session.rotated_at.getTime() > reuseGraceMs
    ) {
      await deleteSessionFamily(tx, session.session_id);
      return { revoked: true };
    }
    if (!user.is_verified) return { user };
    // Grace retries extend the same chain. A deleted successor ends it.
    const current = await activeReplacement(tx, session);
    if (!current) return {};
    const tokens = await createTokens(user, req, tx, current);
    return { user, tokens };
  });
}
