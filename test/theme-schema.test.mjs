import test from "node:test";
import assert from "node:assert/strict";

import { defaultThemeDraft, slug, validateTheme } from "../src/theme-schema.mjs";

test("normalizes a minimal theme with deterministic defaults", () => {
  const theme = validateTheme({ schemaVersion: 1, id: "quiet-orbit", name: " Quiet Orbit ", hero: null });
  assert.equal(theme.name, "Quiet Orbit");
  assert.equal(theme.palette.accent, "#72E2C6");
  assert.equal(theme.material.blur, 18);
  assert.equal(theme.composition.scale, "cover");
  assert.equal(theme.copy.headline, "今天想构建什么？");
  assert.deepEqual(theme.welcome, {
    placement: "native", positionX: 50, positionY: 22, alignment: "center",
    visibility: { icon: true, copy: true, cards: [true, true, true, true] },
    modules: {
      icon: { offsetX: 0, offsetY: 0 }, copy: { offsetX: 0, offsetY: 0 }, cards: { offsetX: 0, offsetY: 0 },
    },
    cardLabels: null,
  });
  assert.deepEqual(theme.sidebar, {
    brand: "Codex",
    visibility: { newTask: true, scheduled: true, plugins: true, sites: true, pullRequests: true, chat: true },
  });
});

test("rejects untrusted theme fields that could escape the deterministic renderer", () => {
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "Bad ID", name: "x" }), /主题 ID/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", hero: "../x.png" }), /hero/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", palette: { accent: "red" } }), /六位/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", material: { blur: 200 } }), /0 到 36/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", copy: { headline: "" } }), /1 到 80/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", welcome: { positionX: 101 } }), /0 到 100/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", welcome: { alignment: "middle" } }), /left、center 或 right/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", welcome: { visibility: { icon: "yes" } } }), /布尔值/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", welcome: { visibility: { cards: [true] } } }), /四个布尔值/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", welcome: { modules: { icon: { offsetX: 101 } } } }), /-100 到 100/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", welcome: { cardLabels: ["a"] } }), /四段文字/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", sidebar: { brand: "" } }), /1 到 24/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", sidebar: { visibility: { plugins: "yes" } } }), /布尔值/);
  assert.throws(() => validateTheme({ schemaVersion: 2, id: "safe", name: "x" }), /Schema/);
});

test("generates safe slugs and independent drafts", () => {
  assert.equal(slug("Hello, Theme!"), "hello-theme");
  assert.equal(slug("主题"), "custom-theme");
  const first = defaultThemeDraft();
  const second = defaultThemeDraft();
  first.palette.accent = "#000000";
  assert.notEqual(first.palette.accent, second.palette.accent);
});
