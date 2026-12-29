import { z } from "zod";
import { validateBody, validateQuery } from "../../middlewares/validate.middleware.js";
import {
  getSelfHostnames,
  checkDestination,
} from "../../utils/url.js";
import { CODE_CHARACTERS, MAX_CODE_LENGTH } from "./codes.js";

export function rejectSelfUrl(req, res, next) {
  const { originalUrl } = req.body;
  const { error } = checkDestination(originalUrl, getSelfHostnames({ req }));
  if (error) {
    return res.status(400).json({
      message: error,
      errors: { originalUrl: [error] },
    });
  }
  next();
}

const httpUrlSchema = z
  .string({ error: "URL is required" })
  .trim()
  .min(1, "URL is required")
  .url("Invalid URL format")
  .refine((url) => /^https?:\/\//i.test(url), {
    message: "URL must start with http:// or https://",
  });

const shortCodeSchema = z
  .string()
  .trim()
  .transform((v) => (v.length === 0 ? undefined : v))
  .pipe(
    z.union([
      z.undefined(),
      z
        .string()
        .min(1, "Custom short code cannot be empty")
        .max(MAX_CODE_LENGTH, "Custom short code must be 21 characters or fewer")
        .regex(
          CODE_CHARACTERS,
          "Custom short code can only contain letters, numbers, dashes, and underscores",
        ),
    ]),
  )
  .optional();

const guestLinkSchema = z.object({ originalUrl: httpUrlSchema });
const linkSchema = guestLinkSchema.extend({ shortCode: shortCodeSchema });

export const validateLink = validateBody(linkSchema);
export const validateGuestLink = validateBody(guestLinkSchema);

const checkAliasSchema = z.object({
  alias: z
    .string()
    .trim()
    .min(1, "alias is required")
    .max(MAX_CODE_LENGTH, "Alias must be 21 characters or fewer")
    .regex(
      CODE_CHARACTERS,
      "Alias can only contain letters, numbers, dashes, and underscores",
    ),
});

export const validateCheckAlias = validateQuery(checkAliasSchema);

const convertGuestSchema = z.object({
  short_code: z
    .string({ error: "short_code is required" })
    .trim()
    .min(1, "short_code is required"),
  fingerprint: z
    .string({ error: "fingerprint is required" })
    .trim()
    .min(1, "fingerprint is required")
    .length(16, "Invalid fingerprint format"),
});

export const validateConvertGuest = validateBody(convertGuestSchema);

const updateStatusSchema = z.object({
  status: z.enum(["active", "disabled"], {
    error: "status must be 'active' or 'disabled'",
  }),
});

export const validateUpdateStatus = validateBody(updateStatusSchema);
