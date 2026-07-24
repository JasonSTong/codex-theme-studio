import test from "node:test";
import assert from "node:assert/strict";

import { buildPetOnlyApplyExpression, buildPetOnlyRemoveExpression, petProfilePayload } from "../src/codex/pet-only-renderer.mjs";
import { defaultPetProfile } from "../src/theme-schema.mjs";

test("builds a standalone pet expression without theme surface overrides", async () => {
  const payload = await petProfilePayload({ ...defaultPetProfile(), enabled: true });
  const apply = buildPetOnlyApplyExpression(payload);
  const remove = buildPetOnlyRemoveExpression();
  assert.doesNotThrow(() => new Function(`return ${apply};`));
  assert.doesNotThrow(() => new Function(`return ${remove};`));
  assert.match(apply, /codex-pet-only-style/);
  assert.match(apply, /mode: "pet-only"/);
  assert.doesNotMatch(apply, /--color-background-surface/);
  assert.match(remove, /codex-pet-only-style/);
});
