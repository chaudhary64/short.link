// node --experimental-test-module-mocks --test server/tests/guestExpiry.test.js
import assert from "node:assert/strict";
import { mock, test } from "node:test";

const now = 1800000000000;
const hour = 3600000;
const redisClient = {
  get: async () => "menu",
  json: { get: async () => ({ url: "https://example.com/menu" }), set: async () => {} },
  pExpireTime: async () => now + hour,
};
mock.module("../db/index.js", { namedExports: { redisClient } });
const { default: create } = await import("../controllers/link/createGuest.controller.js");
const { migrateLegacyGuest } = await import("../services/guest.service.js");

for (const race of [false, true]) {
  test(race ? "concurrent request gets the winner's deadline" : "reuse reports only the remaining hour", async (t) => {
    t.mock.method(Date, "now", () => now);
    if (race) {
      let first = true;
      t.mock.method(redisClient, "get", () => {
        if (!first) return "menu";
        first = false;
        return null;
      });
      redisClient.set = async () => null;
    }
    const res = {
      status(code) { this.code = code; return this; },
      json(body) { this.body = body; },
    };
    await create({ headers: {}, ip: "192.0.2.1", body: { originalUrl: "https://example.com/new" } }, res);
    assert.equal(res.code, 200);
    assert.equal(res.body.link.short_code, "menu");
    assert.equal(res.body.expiresAt, now + hour);
    assert.equal(res.body.expiresIn, "3600s");
  });
}

test("legacy migration preserves the last fraction of a second without reviving expired links", async (t) => {
  t.mock.method(Date, "now", () => now);
  const writes = [];
  Object.assign(redisClient, {
    lRange: async () => [],
    hGetAll: async () => ({}),
    pExpireAt: async (...args) => writes.push(args),
    unlink: async () => {},
  });
  let deadline = now + 250;
  t.mock.method(redisClient, "pExpireTime", () => deadline);
  await migrateLegacyGuest("menu");
  deadline = -2;
  assert.equal(await migrateLegacyGuest("expired"), null);
  assert.deepEqual(writes, [["guest:menu", now + 250]]);
});
