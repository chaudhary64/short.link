import assert from "node:assert/strict";
import test from "node:test";
import {
  SELF_DOMAIN_MESSAGE,
  getSelfHostnames,
  isSelfReferencingUrl,
} from "../utils/url.js";
import {
  validateEditLink,
  validateGuestLink,
  validateLink,
} from "../validations/links.validation.js";

function makeReq({ body, params = {}, host = "short.example", forwardedHost, serverUrl }) {
  const prev = process.env.SERVER_URL;
  if (serverUrl !== undefined) process.env.SERVER_URL = serverUrl;
  return {
    req: {
      body,
      params,
      headers: forwardedHost ? { "x-forwarded-host": forwardedHost, host } : { host },
      get: (name) => (name.toLowerCase() === "host" ? host : undefined),
    },
    restore: () => {
      if (prev === undefined) delete process.env.SERVER_URL;
      else process.env.SERVER_URL = prev;
    },
  };
}

function makeRes() {
  return {
    statusCode: 200,
    payload: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.payload = body;
      return this;
    },
  };
}

test("getSelfHostnames combines SERVER_URL, forwarded host, and Host header", () => {
  const hosts = getSelfHostnames({
    serverUrl: "https://API.Example.com/",
    baseUrl: "https://links.example.com",
    req: {
      headers: { "x-forwarded-host": "proxy.example.com:443, inner.local" },
      get: (name) => (name === "host" ? "localhost:3000" : undefined),
    },
  });
  assert.deepEqual(
    [...hosts].sort(),
    ["api.example.com", "links.example.com", "localhost", "proxy.example.com"],
  );
  assert.equal(isSelfReferencingUrl("https://api.example.com./demo", hosts), true);
  assert.equal(isSelfReferencingUrl("https://other.example.com/demo", hosts), false);
});

for (const [name, middleware, params] of [
  ["validateLink", validateLink, {}],
  ["validateGuestLink", validateGuestLink, {}],
  ["validateEditLink", validateEditLink, { id: "66" }],
]) {
  test(`${name} rejects self-domain destination with 400`, () => {
    const { req, restore } = makeReq({
      body: { originalUrl: "https://SHORT.EXAMPLE/demo", shortCode: "demo" },
      params,
      host: "other.local:3000",
      serverUrl: "https://short.example",
    });
    const res = makeRes();
    let called = false;
    try {
      middleware(req, res, () => {
        called = true;
      });
    } finally {
      restore();
    }
    assert.equal(called, false);
    assert.equal(res.statusCode, 400);
    assert.equal(res.payload.message, SELF_DOMAIN_MESSAGE);
    assert.deepEqual(res.payload.errors.originalUrl, [SELF_DOMAIN_MESSAGE]);
  });

  test(`${name} rejects request host even when SERVER_URL differs`, () => {
    const { req, restore } = makeReq({
      body: { originalUrl: "http://incoming.example/abc" },
      params,
      host: "incoming.example:3000",
      serverUrl: "https://configured.example",
    });
    const res = makeRes();
    let called = false;
    try {
      middleware(req, res, () => {
        called = true;
      });
    } finally {
      restore();
    }
    assert.equal(called, false);
    assert.equal(res.statusCode, 400);
  });

  test(`${name} allows external destination`, () => {
    const { req, restore } = makeReq({
      body: { originalUrl: "https://chiragchaudhary.dev/" },
      params,
      host: "short.example",
      serverUrl: "https://short.example",
    });
    const res = makeRes();
    let called = false;
    try {
      middleware(req, res, () => {
        called = true;
      });
    } finally {
      restore();
    }
    assert.equal(called, true);
    assert.equal(res.statusCode, 200);
  });
}
