import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { ThemeStore } from "../src/theme-store.mjs";

const PNG = `data:image/png;base64,${Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,1,2,3]).toString("base64")}`;

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "ctm-store-"));
  const bundledRoot = join(root, "bundled");
  const userRoot = join(root, "user");
  await mkdir(join(bundledRoot, "builtin"), { recursive: true });
  await writeFile(join(bundledRoot, "builtin", "theme.json"), JSON.stringify({ schemaVersion: 1, id: "builtin", name: "Builtin", hero: null }));
  const store = new ThemeStore({ bundledRoot, userRoot });
  await store.initialize();
  return { root, store };
}

test("creates, lists, loads and deletes a user theme atomically", async (t) => {
  const { root, store } = await fixture();
  t.after(() => rm(root, { recursive: true, force: true }));
  const created = await store.create({
    name: "My Theme",
    imageDataUrl: PNG,
    welcome: { placement: "custom", positionX: 0, positionY: 12, alignment: "left" },
    sidebar: { brand: "Workspace", visibility: { plugins: false } },
  });
  assert.match(created.id, /^my-theme-[a-f0-9]{8}$/);
  assert.equal(created.source, "user");
  assert.deepEqual(created.welcome, {
    placement: "custom", positionX: 0, positionY: 12, alignment: "left",
    visibility: { icon: true, copy: true, cards: [true, true, true, true] },
    modules: {
      icon: { offsetX: 0, offsetY: 0 }, copy: { offsetX: 0, offsetY: 0 }, cards: { offsetX: 0, offsetY: 0 },
    },
    cardLabels: null,
  });
  assert.equal(created.sidebar.brand, "Workspace");
  assert.equal(created.sidebar.visibility.plugins, false);
  assert.equal(created.sidebar.visibility.sites, true);
  assert.deepEqual((await store.list()).map((theme) => theme.source).sort(), ["bundled", "user"]);
  const loaded = await store.load(created.id);
  assert.equal(loaded.hero, "hero.png");
  assert.match(await readFile(join(loaded.directory, "theme.json"), "utf8"), /My Theme/);
  await store.delete(created.id);
  await assert.rejects(() => store.load(created.id), /找不到主题/);
});

test("rejects forged image content and protects bundled themes", async (t) => {
  const { root, store } = await fixture();
  t.after(() => rm(root, { recursive: true, force: true }));
  const forged = `data:image/png;base64,${Buffer.from("not png").toString("base64")}`;
  await assert.rejects(() => store.create({ name: "Bad", imageDataUrl: forged }), /格式不一致/);
  await assert.rejects(() => store.delete("builtin"), /内置主题不能删除/);
});

test("ignores malformed theme directories during listing", async (t) => {
  const { root, store } = await fixture();
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(store.userRoot, "broken"));
  await writeFile(join(store.userRoot, "broken", "theme.json"), "not json");
  assert.deepEqual((await store.list()).map((theme) => theme.id), ["builtin"]);
});
