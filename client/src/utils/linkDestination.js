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

export function prepareLinkEdit(link, destination, code) {
  const changedCode = code !== link.short_code;
  const changedUrl = destination.trim() !== link.original_url;
  const url = changedUrl ? normalizeUrl(destination)?.href : link.original_url;
  const validCode = !changedCode || /^[a-zA-Z0-9_-]{1,21}$/.test(code);
  const update = url && validCode && (changedUrl || changedCode)
    ? { id: link.id, url, ...(changedCode ? { shortCode: code } : {}) }
    : null;
  return { changedCode, validCode, url, update };
}
