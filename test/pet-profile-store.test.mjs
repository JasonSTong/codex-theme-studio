import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { PetProfileStore } from "../src/pet-profile-store.mjs";

const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

test("stores pet configuration independently from theme manifests", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "codex-pet-profile-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const path = join(root, "pet-profile.json");
  const store = new PetProfileStore(path);
  await store.initialize();

  const saved = await store.save({
    enabled: true,
    name: "原生伙伴",
    speech: "一起工作。",
    care: { enabled: true, showStatus: false, dailyGoal: 6 },
    buddy: { enabled: true, name: "访客", speech: "来串门。", imageDataUrl: PNG },
    social: { enabled: false, serviceUrl: "http://127.0.0.1:43128" },
  });
  assert.equal(saved.enabled, true);
  assert.equal(saved.buddy.name, "访客");
  assert.deepEqual(saved.care, { enabled: true, showStatus: false, dailyGoal: 6 });
  assert.match(saved.buddy.imageDataUrl, /^data:image\/png;base64,/);

  const reloaded = await new PetProfileStore(path).read();
  assert.equal(reloaded.name, "原生伙伴");
  assert.equal(reloaded.buddy.enabled, true);
  const disk = JSON.parse(await readFile(path, "utf8"));
  assert.equal(disk.pet.buddy.image, null);
  assert.equal(Object.hasOwn(disk, "themeId"), false);
});

test("rejects forged pet image data", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "codex-pet-profile-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const store = new PetProfileStore(join(root, "pet-profile.json"));
  await assert.rejects(() => store.save({ buddy: { imageDataUrl: "data:image/png;base64,ZmFrZQ==" } }), /图片内容/);
});
