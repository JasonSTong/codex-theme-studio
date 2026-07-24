import test from "node:test";
import assert from "node:assert/strict";

import {
  buildPetSocialBridgeClientSource,
  normalizePetServiceUrl,
  PetSocialBridge,
} from "../src/codex/pet-social-bridge.mjs";

test("normalizes only HTTPS or loopback companion endpoints", () => {
  assert.equal(normalizePetServiceUrl("https://pet.unreal.ink/"), "https://pet.unreal.ink");
  assert.equal(normalizePetServiceUrl("http://127.0.0.1:43128/dev"), "http://127.0.0.1:43128/dev");
  assert.throws(() => normalizePetServiceUrl("http://pet.unreal.ink"), /HTTPS/);
  assert.throws(() => normalizePetServiceUrl("https://pet.unreal.ink/?token=x"), /不能包含/);
  assert.throws(() => normalizePetServiceUrl("https://pet.unreal.ink/a%2Fb"), /不安全/);
});

test("builds a renderer bridge client without direct network access", () => {
  const source = buildPetSocialBridgeClientSource();
  assert.doesNotThrow(() => new Function("globalThis", source));
  assert.match(source, /__codexThemeManagerPetBridge/);
  assert.match(source, /__codexThemeManagerSocialRequest/);
  assert.doesNotMatch(source, /fetch\(/);
});

test("relays allowlisted JSON API requests and rejects escape paths", async () => {
  const calls = [];
  const bridge = new PetSocialBridge({
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return new Response(JSON.stringify({ ok: true }), { status: 201, headers: { "Content-Type": "application/json" } });
    },
  });
  const response = await bridge.relay("https://pet.unreal.ink", {
    method: "POST",
    path: "/v1/register",
    body: { displayName: "Miku" },
  }, new AbortController().signal);
  assert.deepEqual(response, { status: 201, body: { ok: true } });
  assert.equal(calls[0].url, "https://pet.unreal.ink/v1/register");
  assert.equal(calls[0].options.redirect, "error");
  assert.equal(calls[0].options.headers["Content-Type"], "application/json");
  await assert.rejects(() => bridge.relay("https://pet.unreal.ink", { method: "GET", path: "/v1/../admin" }, new AbortController().signal), /路径/);
  await assert.rejects(() => bridge.relay("https://pet.unreal.ink", { method: "PUT", path: "/v1/me" }, new AbortController().signal), /方法/);
});
