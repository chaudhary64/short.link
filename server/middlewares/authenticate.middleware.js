import { verifyAccessToken } from "../modules/auth/tokens.js";
import { getSessionById } from "../modules/auth/session.repository.js";
import {
  getApiKeyByHash,
  touchApiKey,
} from "../modules/apiKeys/apiKey.repository.js";
import {
  evaluateApiKey,
  hashApiKey,
  isApiKeyToken,
} from "../modules/apiKeys/apiKey.js";

export default async function authenticateMiddleware(req, res, next) {
  const authHeader = req.headers["authorization"];

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res
      .status(401)
      .json({ message: "Unauthorized: No token provided" });
  }

  const token = authHeader.split(" ")[1];

  if (isApiKeyToken(token)) {
    const record = await getApiKeyByHash(hashApiKey(token));
    const evaluation = evaluateApiKey(record);

    if (!evaluation.ok) {
      return res.status(401).json({ message: evaluation.message });
    }

    req.user = { id: record.user_id };
    req.apiKey = { id: record.id, scopes: record.scopes };

    // Usage timestamps are diagnostic, not authorization: a failed update
    // must never turn a valid request into an error.
    touchApiKey(record.id).catch(() => {});

    return next();
  }

  const decoded = verifyAccessToken(token);

  if (!decoded) {
    return res
      .status(401)
      .json({ message: "Unauthorized: Invalid or expired token" });
  }

  if (!decoded.sid) {
    return res
      .status(401)
      .json({ message: "Unauthorized: No session bound to token" });
  }

  const session = await getSessionById(decoded.sid);

  if (!session || session.user_id !== decoded.id) {
    return res
      .status(401)
      .json({ message: "Unauthorized: Session has been revoked" });
  }

  req.user = decoded;

  next();
}
