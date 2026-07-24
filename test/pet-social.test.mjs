import test from "node:test";
import assert from "node:assert/strict";

import { buildPetSocialRuntimeSource } from "../src/codex/pet-social.mjs";

test("builds a syntactically closed social runtime with local device credentials", () => {
  const source = buildPetSocialRuntimeSource();
  assert.doesNotThrow(() => new Function("payload", "window", "localStorage", "fetch", "AbortController", `${source}; return petSocial;`));
  assert.match(source, /pet-social:v1/);
  assert.match(source, /localStorage\.setItem/);
  assert.match(source, /__codexThemeManagerSocialRequest/);
  assert.match(source, /token: auth\?\.token/);
  assert.doesNotMatch(source, /fetch\(baseUrl/);
  assert.match(source, /\/v1\/friend-requests/);
  assert.match(source, /\/v1\/visits/);
  assert.match(source, /\/v1\/events\?cursor=/);
  assert.match(source, /AbortController/);
  assert.match(source, /removeFriend/);
  assert.match(source, /deleteAccount/);
  assert.match(source, /const activeVisit/);
  assert.match(source, /refresh\(\{ force: true \}\)/);
  assert.match(source, /syncPromise/);
  assert.match(source, /nativeAsset/);
  assert.match(source, /visit\.user\?\.pet/);
});

test("keeps device credentials outside the serializable theme payload", () => {
  const source = buildPetSocialRuntimeSource();
  assert.match(source, /payload\.pet\.social/);
  assert.doesNotMatch(source, /payload\.pet\.social\.token/);
  assert.doesNotMatch(source, /config\.token/);
});
