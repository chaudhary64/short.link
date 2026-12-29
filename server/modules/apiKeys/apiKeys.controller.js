import {
  createApiKey,
  revokeApiKey,
  listApiKeysByUserId,
} from "./apiKey.repository.js";
import { generateApiKey } from "./apiKey.js";

export async function createApiKeyController(req, res) {
  const userId = req.user.id;
  const { name, scopes } = req.body;

  const token = generateApiKey();

  const apiKey = await createApiKey({
    userId,
    name,
    token,
    scopes,
  });

  // The plaintext token is returned exactly once, here. Only its hash is
  // stored, so it can never be shown again.
  res.status(201).json({
    message: "API key created",
    apiKey,
    token,
  });
}

export async function getApiKeysController(req, res) {
  const apiKeys = await listApiKeysByUserId(req.user.id);

  res.status(200).json({ apiKeys });
}

export async function revokeApiKeyController(req, res) {
  const userId = req.user.id;
  const apiKeyId = req.params.id;

  const apiKey = await revokeApiKey(apiKeyId, userId);

  if (!apiKey) {
    return res
      .status(404)
      .json({ message: "API key not found or already revoked" });
  }

  res.status(200).json({ message: "API key revoked", apiKey });
}
