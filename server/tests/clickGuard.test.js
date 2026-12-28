import assert from "node:assert/strict";
import test from "node:test";
import { claimClickSlot, shouldTrackClick } from "../utils/clickGuard.js";

test("shouldTrackClick allows plain GET requests and skips HEAD and prefetch/preview headers", () => {
  assert.equal(shouldTrackClick({ method: "GET", headers: {} }), true);
  assert.equal(
    shouldTrackClick({ method: "GET", headers: { "sec-purpose": "document" } }),
    true,
  );
  assert.equal(shouldTrackClick({ method: "HEAD", headers: {} }), false);
  assert.equal(
    shouldTrackClick({
      method: "GET",
      headers: { "sec-purpose": "prefetch;prerender" },
    }),
    false,
  );
  assert.equal(
    shouldTrackClick({ method: "GET", headers: { purpose: "prefetch" } }),
    false,
  );
  assert.equal(
    shouldTrackClick({ method: "GET", headers: { "x-purpose": "preview" } }),
    false,
  );
  assert.equal(
    shouldTrackClick({ method: "GET", headers: { "x-moz": "prefetch" } }),
    false,
  );
});

test("claimClickSlot deduplicates identical hits inside the Redis TTL window", async () => {
  const seen = new Map();
  const fakeRedis = {
    isOpen: true,
    async set(key, value, opts) {
      assert.equal(opts.NX, true);
      assert.equal(opts.EX, 3);
      if (seen.has(key)) return null;
      seen.set(key, value);
      return "OK";
    },
  };

  assert.equal(await claimClickSlot(fakeRedis, "link:66", "abc", "Edge/1"), true);
  assert.equal(await claimClickSlot(fakeRedis, "link:66", "abc", "Edge/1"), false);
  assert.equal(await claimClickSlot(fakeRedis, "link:66", "abc", "Chrome/1"), true);
  assert.equal(await claimClickSlot(fakeRedis, "link:66", "def", "Edge/1"), true);
  assert.equal(await claimClickSlot(fakeRedis, "link:67", "abc", "Edge/1"), true);
});

test("claimClickSlot fails open when Redis is unavailable or missing visitor hash", async () => {
  assert.equal(await claimClickSlot(null, "link:66", "abc", "Edge/1"), true);
  assert.equal(
    await claimClickSlot({ isOpen: false }, "link:66", "abc", "Edge/1"),
    true,
  );
  assert.equal(
    await claimClickSlot({ isOpen: true }, "link:66", null, "Edge/1"),
    true,
  );
  assert.equal(
    await claimClickSlot(
      {
        isOpen: true,
        async set() {
          throw new Error("redis down");
        },
      },
      "link:66",
      "abc",
      "Edge/1",
    ),
    true,
  );
});
