import { API_KEY_SCOPES } from "./apiKey.js";
import { z } from "zod";
import { validateBody } from "../../middlewares/validate.middleware.js";

const createApiKeySchema = z.object({
  name: z
    .string({ error: "name is required" })
    .trim()
    .min(1, "name is required")
    .max(80, "name must be 80 characters or fewer"),
  scopes: z
    .array(z.enum(API_KEY_SCOPES), { error: "scopes are required" })
    .min(1, "at least one scope is required")
    .max(2, "unknown scope"),
});

export const validateCreateApiKey = validateBody(createApiKeySchema);
