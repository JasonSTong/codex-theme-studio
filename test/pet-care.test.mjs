import test from "node:test";
import assert from "node:assert/strict";

import {
  applyPetCareAction,
  buildPetCareRuntimeSource,
  defaultPetCareState,
  normalizePetCareState,
  petCareSummary,
  settlePetCareState,
} from "../src/codex/pet-care.mjs";

const NOON = new Date(2026, 6, 20, 12).getTime();

test("normalizes and gently settles a bounded local care profile", () => {
  const normalized = normalizePetCareState({ mood: 180, fullness: -20, totalXp: 245 }, NOON);
  assert.equal(normalized.mood, 100);
  assert.equal(normalized.fullness, 0);
  assert.equal(normalized.level, 3);

  const settled = settlePetCareState({ ...defaultPetCareState(NOON), updatedAt: NOON }, NOON + 6 * 60 * 60 * 1000);
  assert.equal(settled.fullness, 76);
  assert.equal(settled.cleanliness, 83);
  assert.equal(settled.energy, 77);
});

test("applies care actions, cooldowns, daily goals and streaks", () => {
  let state = defaultPetCareState(NOON);
  for (const [index, action] of ["pat", "feed", "clean", "play"].entries()) {
    const result = applyPetCareAction(state, action, { now: NOON + index * 60_000, dailyGoal: 4 });
    assert.equal(result.ok, true);
    state = result.state;
  }
  assert.equal(state.today.actions, 4);
  assert.equal(state.today.completed, true);
  assert.equal(state.streakDays, 1);
  assert.ok(state.totalXp >= 60);

  const cooldown = applyPetCareAction(state, "play", { now: NOON + 3 * 60_000 + 1, dailyGoal: 4 });
  assert.equal(cooldown.ok, false);
  assert.equal(cooldown.reason, "cooldown");

  const nextDay = applyPetCareAction(state, "rest", { now: NOON + 24 * 60 * 60 * 1000, dailyGoal: 4 });
  assert.equal(nextDay.state.streakDays, 2);
  assert.equal(nextDay.state.today.actions, 1);
});

test("summarizes care and emits a self-contained browser runtime", () => {
  const summary = petCareSummary({ ...defaultPetCareState(NOON), mood: 20, fullness: 20, cleanliness: 20, energy: 20 }, NOON);
  assert.equal(summary.summary, "想休息一下");
  const source = buildPetCareRuntimeSource();
  assert.match(source, /const petCare/);
  assert.match(source, /pet-care:v1/);
  assert.match(source, /dailyGoal/);
  assert.match(source, /applyPetCareAction/);
  assert.doesNotMatch(source, /undefined/);
});
