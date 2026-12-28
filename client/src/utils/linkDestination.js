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

export function isSelfReferencingUrl(value, blockedHost = "") {
  const blockedHostname = normalizeHostname(blockedHost);
  if (!blockedHostname) return false;
  try {
    const hostname = new URL(value).hostname
      .toLowerCase()
      .replace(/\.+$/, "");
    return hostname === blockedHostname;
  } catch {
    return false;
  }
}

export const normalizeUrl = (value) => {
  const trimmed = value.trim();
  if (!trimmed || /^(?!https?:)[a-z][a-z\d+.-]*:\/\//i.test(trimmed)) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (!parsed.hostname.includes(".")) return null;
    return { href: parsed.href, host: parsed.hostname };
  } catch {
    return null;
  }
};

export function prepareLinkEdit(link, destination, code, blockedHost = "") {
  const changedCode = code !== link.short_code;
  const changedUrl = destination.trim() !== link.original_url;
  const url = changedUrl ? normalizeUrl(destination)?.href : link.original_url;
  const isSelfUrl = changedUrl && !!url && isSelfReferencingUrl(url, blockedHost);
  const validCode = !changedCode || /^[a-zA-Z0-9_-]{1,21}$/.test(code);
  const update = url && !isSelfUrl && validCode && (changedUrl || changedCode)
    ? { id: link.id, url, ...(changedCode ? { shortCode: code } : {}) }
    : null;
  return { changedCode, validCode, url, isSelfUrl, update };
}
