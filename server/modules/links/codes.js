import { nanoid } from "nanoid";
import AppError from "../../shared/AppError.js";
import { hasGuestCode } from "./guest.store.js";
import { getLinkByShortCode, withCodeLock } from "./links.repository.js";

export const MAX_CODE_LENGTH = 21;
const alphabet = "[a-zA-Z0-9_-]";
export const CODE_CHARACTERS = new RegExp(`^${alphabet}+$`);
export const CODE_PATTERN = new RegExp(`^${alphabet}{1,${MAX_CODE_LENGTH}}$`);

// Express matches these single-segment routes before /:short_code, ignoring case.
const reservedCodes = new Set(["health", "mcp"]);

export async function isAvailable(code, tx) {
  if (reservedCodes.has(code.toLowerCase())) return false;
  return !(await getLinkByShortCode(code, tx)) && !(await hasGuestCode(code));
}

export function uniqueConstraint(error) {
  const cause = error?.cause ?? error;
  return cause?.code === "23505" ? cause.constraint : null;
}

export function destinationConflict() {
  return new AppError(409, "You already have a link to this destination.");
}

export async function claimCode({ requested, length, exclude }, save) {
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = requested || nanoid(length);
    if (code === exclude) continue;
    try {
      const result = await withCodeLock(code, async (tx) => {
        if (!(await isAvailable(code, tx))) return null;
        return { value: await save(code, tx) };
      });
      if (result) return result.value;
      if (requested) {
        throw new AppError(
          409,
          `The short code "${code}" is already taken. Try another one.`,
        );
      }
    } catch (error) {
      const constraint = uniqueConstraint(error);
      if (constraint === "user_url_unique") throw destinationConflict();
      if (constraint !== "links_short_code_unique") throw error;
      if (requested) {
        throw new AppError(409, "That short code was just taken. Try another one.");
      }
    }
  }
  throw new AppError(409, "Could not allocate a short code. Try again.");
}
