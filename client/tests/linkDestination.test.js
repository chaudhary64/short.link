import assert from "node:assert/strict";
import test from "node:test";
import {
  isSelfReferencingUrl,
  prepareLinkEdit,
} from "../src/utils/linkDestination.js";

const link = { id: 1, short_code: "menu", original_url: "https://example.com/spring" };

test("changing a destination omits the printed code from the update", () => {
  const { update } = prepareLinkEdit(link, " example.com/summer ", "menu");
  assert.deepEqual(update, { id: 1, url: "https://example.com/summer" });
});

test("an intentional rename preserves the original destination", () => {
  const { changedCode, update } = prepareLinkEdit(link, link.original_url, "Menu_2027");
  assert.ok(changedCode);
  assert.deepEqual(update, { id: 1, url: link.original_url, shortCode: "Menu_2027" });
});

test("invalid or unchanged edits cannot be submitted", () => {
  for (const code of ["menu", "", "bad code", "a".repeat(22)]) {
    assert.equal(prepareLinkEdit(link, link.original_url, code).update, null);
  }
  for (const url of ["", "invalid", "ftp://example.com"]) {
    assert.equal(prepareLinkEdit(link, url, "menu").update, null);
  }
});

test("self-domain destinations are rejected case-insensitively", () => {
  const host = "raiden-url.duckdns.org";
  for (const url of [
    "https://raiden-url.duckdns.org/demo",
    "HTTP://RAIDEN-URL.DUCKDNS.ORG:443/abc",
    "https://raiden-url.duckdns.org./abc",
    "https://raiden-url.duckdns.org",
  ]) {
    assert.equal(isSelfReferencingUrl(url, host), true);
    const result = prepareLinkEdit(link, url, "menu", host);
    assert.equal(result.isSelfUrl, true);
    assert.equal(result.update, null);
  }

  for (const url of [
    "https://chiragchaudhary.dev/",
    "https://example.com/?next=https://raiden-url.duckdns.org/demo",
    "https://raiden-url.duckdns.org.evil.com/demo",
    "https://sub.raiden-url.duckdns.org/demo",
  ]) {
    assert.equal(isSelfReferencingUrl(url, host), false);
    const result = prepareLinkEdit(link, url, "menu", host);
    assert.equal(result.isSelfUrl, false);
    assert.ok(result.update);
  }

  assert.equal(isSelfReferencingUrl("https://raiden-url.duckdns.org/demo", ""), false);
});
