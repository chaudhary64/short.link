import {
  getApiKeysController,
  createApiKeyController,
  revokeApiKeyController,
} from "./apiKeys.controller.js";
import express from "express";

import authenticateMiddleware from "../../middlewares/authenticate.middleware.js";
import rejectApiKey from "../../middlewares/rejectApiKey.middleware.js";
import { validateId } from "../../validations/common.validation.js";
import { validateCreateApiKey } from "./apiKey.validation.js";

const keysRouter = express.Router();

// Keys are managed by the account owner in a browser session. A key must not
// be able to mint or revoke other keys, so the same guard that protects the
// account routes protects this one.
keysRouter.use(authenticateMiddleware, rejectApiKey);

keysRouter.get("/", getApiKeysController);
keysRouter.post("/", validateCreateApiKey, createApiKeyController);
keysRouter.delete("/:id", validateId, revokeApiKeyController);

export default keysRouter;
