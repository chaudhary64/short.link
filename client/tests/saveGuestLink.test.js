import assert from "node:assert/strict";
import test from "node:test";
import { saveGuestLink } from "../src/features/auth/saveGuestLink.js";

const record = JSON.stringify({ short_code: "menu", fingerprint: "fixture" });
const saved = { data: { link: { short_code: "menu" } } };

function setup(t, initial = record) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const storage = {
    value: initial,
    getItem() { return this.value; },
    removeItem() { this.value = null; },
  };
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else delete globalThis.localStorage;
  });
  const notices = [];
  const toast = Object.fromEntries(["success", "warning", "info"].map(
    type => [type, (...text) => notices.push([type, text.join(" ")])],
  ));
  return { storage, notices, toast };
}

test("waits for the matching short code before confirming permanence", async t => {
  const { storage, notices, toast } = setup(t);
  await saveGuestLink(async payload => {
    assert.deepEqual(payload, { shortCode: "menu", fingerprint: "fixture" });
    assert.deepEqual(notices, []);
    return saved;
  }, toast);
  assert.equal(storage.value, null);
  assert.equal(notices[0][0], "success");
  assert.match(notices[0][1], /permanent/);
});

for (const status of [404, 409, 500, "network", "mismatch"]) {
  test("unconfirmed conversion " + status, async t => {
    const { storage, notices, toast } = setup(t);
    await saveGuestLink(async () => {
      if (status === "mismatch") return { data: { link: { short_code: "other" } } };
      if (status === "network") throw new Error("offline");
      throw { response: { status } };
    }, toast);
    assert.equal(storage.value, status === 404 ? null : record);
    assert.equal(notices[0][0], status === 404 ? "info" : "warning");
    assert.doesNotMatch(notices[0][1], /permanent|will be converted|has expired/);
  });
}

test("preserves a newer guest record written during conversion", async t => {
  const { storage, toast } = setup(t);
  await saveGuestLink(async () => {
    storage.value = "newer";
    return saved;
  }, toast);
  assert.equal(storage.value, "newer");
});

test("missing, corrupt and blocked storage do not interrupt login", async t => {
  const { storage, toast, notices } = setup(t, null);
  const convert = t.mock.fn();
  await saveGuestLink(convert, toast);
  assert.deepEqual(notices, []);
  storage.value = "{";
  await saveGuestLink(convert, toast);
  assert.equal(storage.value, null);
  storage.getItem = () => { throw new Error("blocked"); };
  await saveGuestLink(convert, toast);
  assert.equal(convert.mock.callCount(), 0);
});
