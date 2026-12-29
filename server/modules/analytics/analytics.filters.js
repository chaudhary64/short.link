const isoDate = (date) => date.toISOString().slice(0, 10);

export const defaultRange = () => {
  const to = new Date();
  const from = new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000);
  return { from: isoDate(from), to: isoDate(to) };
};

const parseDate = (value) => {
  if (!value) return null;
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const [, y, m, d] = match.map(Number);
  const dt = new Date(y, m - 1, d);
  const valid =
    dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
  return valid ? value : null;
};

const parseTz = (value) => {
  if (typeof value !== "string") return "UTC";
  if (!/^[A-Za-z0-9_+\-]+(?:\/[A-Za-z0-9_+\-]+)*$/.test(value)) return "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return value;
  } catch {
    return "UTC";
  }
};

const parseSearch = (value) => {
  if (typeof value !== "string") return null;
  const q = value.trim().slice(0, 100);
  return q || null;
};

export function dashboardFilters(query) {
  const filters = {
    linkId: query.linkId ?? null,
    country: query.country || null,
    device: query.device || null,
    from: parseDate(query.from),
    to: parseDate(query.to),
    day: parseDate(query.day),
    tz: parseTz(query.tz),
    q: parseSearch(query.q),
  };

  if (!filters.from && !filters.to) {
    Object.assign(filters, defaultRange());
  }
  return filters;
}
