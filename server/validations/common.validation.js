import { z } from "zod";
import { validateParams } from "../middlewares/validate.middleware.js";

// Link and API key identities are positive PostgreSQL integers.
export const idSchema = z
  .string({ error: "id is required" })
  .regex(/^[1-9]\d*$/, "id must be a positive integer")
  .transform(Number)
  .pipe(z.int32("id must be a positive integer within range"));

export const validateId = validateParams(z.object({ id: idSchema }));
