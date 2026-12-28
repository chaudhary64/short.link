export const SELF_DOMAIN_MESSAGE =
  "You can't shorten a link that already points to this domain.";

function normalizeHostname(value) {
  if (!value || typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed)
      ? trimmed
      : `http://${trimmed}`;
    const hostname = new URL(candidate).hostname
      .toLowerCase()
      .replace(/\.+$/, "");
    return hostname || null;
  } catch {
    return null;
  }
}

export function getSelfHostnames({
  req,
  baseUrl,
  serverUrl = process.env.SERVER_URL,
} = {}) {
  const hosts = new Set();
  const candidates = [serverUrl, baseUrl];

  if (req) {
    const forwardedHost = req.headers?.["x-forwarded-host"];
    if (forwardedHost) {
      candidates.push(String(forwardedHost).split(",")[0]);
    }
    const hostHeader =
      typeof req.get === "function" ? req.get("host") : req.headers?.host;
    if (hostHeader) {
      candidates.push(hostHeader);
    }
  }

  for (const candidate of candidates) {
    const normalized = normalizeHostname(candidate);
    if (normalized) hosts.add(normalized);
  }

  return hosts;
}

export function isSelfReferencingUrl(value, selfHostnames) {
  if (!selfHostnames || selfHostnames.size === 0) return false;
  try {
    const hostname = new URL(value).hostname
      .toLowerCase()
      .replace(/\.+$/, "");
    return selfHostnames.has(hostname);
  } catch {
    return false;
  }
}
