import { ttlSeconds } from "../../config/settings.js";
import { redisClient } from "../../db/index.js";

const legacyKeys = (shortCode) => [
  `guest_link:${shortCode}`,
  `guest_views:${shortCode}`,
  `guest_clicks:${shortCode}`,
  `guest_clicks_min:${shortCode}`,
];

export const guestDocKey = (shortCode) => `guest:${shortCode}`;

const buildGuestDoc = (url, fingerprint) => ({
  url,
  visitId: crypto.randomUUID(),
  fingerprint,
  views: 0,
  clicks: [],
  perMinute: {},
});

export async function hasGuestCode(code) {
  return (
    (await redisClient.exists([guestDocKey(code), legacyKeys(code)[0]])) > 0
  );
}

// Publish the fingerprint and document together so a concurrent request
// cannot mistake an in-progress claim for an expired guest.
export async function createGuestDoc(shortCode, url, fingerprint) {
  return redisClient.eval(
    `
    if redis.call('EXISTS', KEYS[1]) == 1 then return 0 end
    redis.call('JSON.SET', KEYS[2], '$', ARGV[1])
    redis.call('EXPIRE', KEYS[2], ARGV[2])
    redis.call('SET', KEYS[1], ARGV[3], 'EX', ARGV[2])
    return 1
  `,
    {
      keys: [fingerprintKey(fingerprint), guestDocKey(shortCode)],
      arguments: [
        JSON.stringify(buildGuestDoc(url, fingerprint)),
        String(ttlSeconds.guest),
        shortCode,
      ],
    },
  );
}

async function migrateLegacyGuest(shortCode) {
  const legacyUrl = await redisClient.get(`guest_link:${shortCode}`);
  if (!legacyUrl) return null;

  const [views, rawTimes, minuteCounts, expiresAt] = await Promise.all([
    redisClient.get(`guest_views:${shortCode}`),
    redisClient.lRange(`guest_clicks:${shortCode}`, 0, -1),
    redisClient.hGetAll(`guest_clicks_min:${shortCode}`),
    redisClient.pExpireTime(`guest_link:${shortCode}`),
  ]);

  if (expiresAt === -2 || (expiresAt >= 0 && expiresAt <= Date.now()))
    return null;

  const doc = {
    url: legacyUrl,
    visitId: crypto.randomUUID(),
    fingerprint: null,
    views: parseInt(views || "0", 10) || 0,
    clicks: (rawTimes || [])
      .map(Number)
      .filter((t) => Number.isFinite(t) && t > 0),
    perMinute: Object.fromEntries(
      Object.entries(minuteCounts || {}).map(([minute, count]) => [
        minute,
        parseInt(count, 10) || 0,
      ]),
    ),
  };

  // A late reader must not overwrite visits or revive an expired link.
  await redisClient.eval(
    `
    if redis.call('GET', KEYS[2]) ~= ARGV[1] then return 0 end
    local deadline = redis.call('PEXPIRETIME', KEYS[2])
    if deadline ~= tonumber(ARGV[4]) then return 0 end
    if deadline == -1 then deadline = tonumber(ARGV[3]) end
    if redis.call('EXISTS', KEYS[1]) == 1 then return 0 end
    redis.call('JSON.SET', KEYS[1], '$', ARGV[2])
    redis.call('PEXPIREAT', KEYS[1], math.min(deadline, tonumber(ARGV[3])))
    return redis.call('UNLINK', unpack(KEYS, 2))
  `,
    {
      keys: [guestDocKey(shortCode), ...legacyKeys(shortCode)],
      arguments: [
        legacyUrl,
        JSON.stringify(doc),
        String(Date.now() + ttlSeconds.guest * 1000),
        String(expiresAt),
      ],
    },
  );
}

export async function resolveGuestDoc(code, targetOnly = false) {
  const key = guestDocKey(code);
  async function read() {
    if (!targetOnly) return redisClient.json.get(key);
    // Assign old documents a stable identity without resetting their TTL.
    const raw = await redisClient.eval(
      `
      if redis.call('EXISTS', KEYS[1]) == 0 then return nil end
      if redis.call('JSON.GET', KEYS[1], '$.visitId') == '[]' then
        redis.call('JSON.SET', KEYS[1], '.visitId', ARGV[1], 'NX')
      end
      return redis.call('JSON.GET', KEYS[1], '$.url', '$.conversion', '$.visitId')
    `,
      { keys: [key], arguments: [JSON.stringify(crypto.randomUUID())] },
    );
    if (!raw) return null;
    const fields = JSON.parse(raw);
    return {
      url: fields["$.url"][0],
      conversion: fields["$.conversion"][0],
      visitId: fields["$.visitId"][0],
    };
  }
  const doc = await read();
  if (doc) return doc;
  await migrateLegacyGuest(code);
  return read();
}

const GUEST_TRACK_SCRIPT = `
if redis.call('EXISTS', KEYS[1]) == 0 or
   redis.call('JSON.GET', KEYS[1], '.visitId') ~= ARGV[3] or
   redis.call('JSON.GET', KEYS[1], '$.conversion') ~= '[]' then return 0 end
local minute = ARGV[1]
local now = ARGV[2]
local cur = redis.call('JSON.GET', KEYS[1], '$.perMinute.' .. minute)
if not cur or cur == '[]' then
  redis.call('JSON.SET', KEYS[1], '$.perMinute.' .. minute, '0')
end
redis.call('JSON.NUMINCRBY', KEYS[1], '$.perMinute.' .. minute, 1)
redis.call('JSON.NUMINCRBY', KEYS[1], '.views', 1)
redis.call('JSON.ARRAPPEND', KEYS[1], '.clicks', now)
redis.call('JSON.ARRTRIM', KEYS[1], '.clicks', -5000, -1)
return 1
`;

export async function appendGuestVisit(shortCode, timestamp, visitId) {
  const minute = String(Math.floor(timestamp / 60000));
  return redisClient.eval(GUEST_TRACK_SCRIPT, {
    keys: [guestDocKey(shortCode)],
    arguments: [minute, String(timestamp), JSON.stringify(visitId)],
  });
}

export const fingerprintKey = (fingerprint) => `guest:${fingerprint}`;

export function unlinkFingerprint(code, fingerprint) {
  return redisClient.eval(
    "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) end",
    { keys: [fingerprintKey(fingerprint)], arguments: [code] },
  );
}

// Freeze guest writes and snapshot all earlier visits atomically.
export async function freezeGuest(code, fingerprint, xid, linkId) {
  const raw = await redisClient.eval(
    `
    if redis.call('GET', KEYS[2]) ~= ARGV[1] or
       redis.call('EXISTS', KEYS[1]) == 0 then return nil end
    redis.call('JSON.SET', KEYS[1], '.conversion', ARGV[2])
    return redis.call('JSON.GET', KEYS[1])
  `,
    {
      keys: [guestDocKey(code), fingerprintKey(fingerprint)],
      arguments: [code, JSON.stringify({ xid, fingerprint, linkId })],
    },
  );
  return raw && JSON.parse(raw);
}

// Route in-flight clicks to the committed link even after a rename.
const receiptPrefix = "converted:";
export async function convertedLinkId(visitId) {
  return Number(await redisClient.get(receiptPrefix + visitId)) || undefined;
}

export function finishGuest(code, { fingerprint, xid, linkId }, committed) {
  return redisClient.eval(
    `
    if redis.call('JSON.GET', KEYS[1], '$.conversion.xid') ~= ARGV[1] then return 0 end
    if ARGV[2] == 'rollback' then
      return redis.call('JSON.DEL', KEYS[1], '.conversion')
    end
    local visit = redis.call('JSON.GET', KEYS[1], '$.visitId')
    if visit ~= '[]' and ARGV[4] ~= '' then
      redis.call('SET', ARGV[5] .. cjson.decode(visit)[1], ARGV[4], 'EX', 300)
    end
    if redis.call('GET', KEYS[2]) == ARGV[3] then redis.call('DEL', KEYS[2]) end
    return redis.call('UNLINK', KEYS[1], unpack(KEYS, 3))
  `,
    {
      keys: [
        guestDocKey(code),
        fingerprintKey(fingerprint),
        ...legacyKeys(code),
      ],
      arguments: [
        JSON.stringify([xid]),
        committed ? "commit" : "rollback",
        code,
        String(linkId ?? ""),
        receiptPrefix,
      ],
    },
  );
}
