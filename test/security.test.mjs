import test from "node:test";
import assert from "node:assert/strict";

import { authorizeRequest, createAccessToken } from "../src/security.mjs";

function request(headers) { return { headers }; }

test("requires exact host, origin, fetch metadata and token", () => {
  const token = createAccessToken();
  const valid = { host: "127.0.0.1:3000", origin: "http://127.0.0.1:3000", "sec-fetch-site": "same-origin", "x-codex-theme-token": token };
  assert.equal(authorizeRequest(request(valid), { token, port: 3000 }).ok, true);
  assert.equal(authorizeRequest(request({ ...valid, host: "evil.test" }), { token, port: 3000 }).status, 421);
  assert.equal(authorizeRequest(request({ ...valid, origin: "https://evil.test" }), { token, port: 3000 }).status, 403);
  assert.equal(authorizeRequest(request({ ...valid, "sec-fetch-site": "cross-site" }), { token, port: 3000 }).status, 403);
  assert.equal(authorizeRequest(request({ ...valid, "x-codex-theme-token": "wrong" }), { token, port: 3000 }).status, 401);
});

test("generates 256-bit url-safe access tokens", () => {
  const token = createAccessToken();
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  assert.notEqual(token, createAccessToken());
});
