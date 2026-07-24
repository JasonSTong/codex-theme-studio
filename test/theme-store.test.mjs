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
    shell: {
      preset: "classic-blue", title: "My Classic Shell", topbar: { visible: true },
      petDock: { visible: true, width: 24, title: "Pet", placeholder: "Drop here" },
      statusbar: { visible: true, text: "Ready" },
    },
    responsive: { compactWidth: 1040, shortHeight: 700, decorationScale: 0.8, hideBackgroundWidgets: true },
    rightSidebar: { enabled: true, width: 23, title: "Tools", opacity: 0.84, utilities: { files: true, tasks: true, browser: false, terminal: true } },
    pet: {
      enabled: true, name: "Pixel", imageDataUrl: PNG, scale: 0.88, position: "bottom", motion: "float", speech: "Ready",
      buddy: { enabled: true, name: "Buddy", imageDataUrl: PNG, scale: 0.74, position: "center", motion: "breathe", speech: "Visiting" },
      interaction: { enabled: true, speech: "Together" },
    },
    surfaces: { chrome: "#2E82E6", chromeHighlight: "#EAF6FF", panel: "#EDF7FF", panelAlt: "#DCEEFF", border: "#72A8D8", code: "#F4FAFF", inlineCode: "#DDEEFF" },
    typography: { ui: "classic", code: "classic-mono", scale: 0.95 },
    widgets: [
      { id: "logo", name: "Logo", imageDataUrl: PNG, attachment: "composer-cover", positionX: 20, positionY: 30, width: 14, opacity: 0.9, fit: "contain" },
      { id: "caption", type: "text", name: "Caption", text: "Vertical", orientation: "vertical", rotation: 90, positionX: 42, positionY: 18, width: 12, opacity: 1, fit: "contain" },
    ],
  });
  assert.match(created.id, /^my-theme-[a-f0-9]{8}$/);
  assert.equal(created.source, "user");
  assert.deepEqual(created.welcome, {
    placement: "custom", positionX: 0, positionY: 12, alignment: "left",
    visibility: { icon: true, copy: true, cardsModule: true, cards: [true, true, true, true] },
    modules: {
      icon: { offsetX: 0, offsetY: 0 }, copy: { offsetX: 0, offsetY: 0 }, cards: { offsetX: 0, offsetY: 0 },
    },
    cardModules: Array.from({ length: 4 }, () => ({ offsetX: 0, offsetY: 0 })),
    cardLabels: null,
    cardIcons: ["native", "native", "native", "native"],
  });
  assert.equal(created.sidebar.brand, "Workspace");
  assert.equal(created.sidebar.visible, true);
  assert.equal(created.sidebar.visibility.plugins, false);
  assert.equal(created.sidebar.visibility.sites, true);
  assert.deepEqual((await store.list()).map((theme) => theme.source).sort(), ["bundled", "user"]);
  const loaded = await store.load(created.id);
  assert.equal(loaded.hero, "hero.png");
  assert.equal(loaded.widgets[0].image, "widget-logo.png");
  assert.equal(loaded.widgets[0].attachment, "composer-cover");
  assert.equal(loaded.widgets[1].image, null);
  assert.equal(loaded.widgets[1].orientation, "vertical");
  assert.equal(loaded.shell.preset, "classic-blue");
  assert.equal(loaded.shell.petDock.width, 24);
  assert.equal(loaded.rightSidebar.width, 23);
  assert.equal(loaded.pet.image, "pet-primary.png");
  assert.equal(loaded.pet.buddy.image, "pet-buddy.png");
  assert.equal(loaded.pet.interaction.speech, "Together");
  assert.deepEqual(await store.petBytes(loaded, "primary"), Buffer.from(PNG.split(",")[1], "base64"));
  assert.deepEqual(await store.petBytes(loaded, "buddy"), Buffer.from(PNG.split(",")[1], "base64"));
  assert.equal(loaded.surfaces.code, "#F4FAFF");
  assert.equal(loaded.typography.ui, "classic");
  assert.deepEqual(await store.widgetBytes(loaded, "logo"), Buffer.from(PNG.split(",")[1], "base64"));
  assert.match(await readFile(join(loaded.directory, "theme.json"), "utf8"), /My Theme/);
  const updated = await store.update(created.id, { name: "My Updated Theme", imageDataUrl: null });
  assert.equal(updated.id, created.id);
  assert.equal(updated.name, "My Updated Theme");
  assert.equal(updated.hasHero, false);
  assert.equal(updated.widgets.length, 2);
  assert.equal(updated.pet.image, "pet-primary.png");
  assert.equal(updated.pet.buddy.image, "pet-buddy.png");
  assert.equal((await store.load(created.id)).welcome.modules.copy.offsetY, 0);
  assert.equal((await store.list()).filter((theme) => theme.source === "user").length, 1);
  await store.delete(created.id);
  await assert.rejects(() => store.load(created.id), /找不到主题/);
});

test("rejects forged image content and protects bundled themes", async (t) => {
  const { root, store } = await fixture();
  t.after(() => rm(root, { recursive: true, force: true }));
  const forged = `data:image/png;base64,${Buffer.from("not png").toString("base64")}`;
  await assert.rejects(() => store.create({ name: "Bad", imageDataUrl: forged }), /格式不一致/);
  await assert.rejects(() => store.update("builtin", { name: "Changed" }), /内置主题不能修改/);
  await assert.rejects(() => store.delete("builtin"), /内置主题不能删除/);
});

test("ignores malformed theme directories during listing", async (t) => {
  const { root, store } = await fixture();
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(store.userRoot, "broken"));
  await writeFile(join(store.userRoot, "broken", "theme.json"), "not json");
  assert.deepEqual((await store.list()).map((theme) => theme.id), ["builtin"]);
});
