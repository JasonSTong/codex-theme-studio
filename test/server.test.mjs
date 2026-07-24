import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { startServer } from "../src/server.mjs";

const PNG = `data:image/png;base64,${Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,1,2,3]).toString("base64")}`;

test("serves the workspace but protects every API with the startup token", async (t) => {
  const home = await mkdtemp(join(tmpdir(), "ctm-server-"));
  const supervisor = {
    activeThemeId: null,
    initialize: async () => {}, close: () => {},
    status: async () => ({ phase: "idle", activeThemeId: null, app: { running: false, debugReady: false, rendererCount: 0 } }),
    apply: async (id) => ({ themeId: id }), applyPetProfile: async () => ({ mode: "pet-only" }), pause: async () => ({ paused: true }),
  };
  const app = await startServer({ home, openBrowser: false, token: "test-token", dependencies: { supervisor } });
  t.after(async () => { await app.close(); await rm(home, { recursive: true, force: true }); });
  const origin = `http://127.0.0.1:${app.port}`;
  const page = await fetch(`${origin}/`);
  assert.equal(page.status, 200);
  assert.match(page.headers.get("content-security-policy"), /default-src 'self'/);
  assert.match(page.headers.get("content-security-policy"), /connect-src 'self' http:\/\/127\.0\.0\.1:\* http:\/\/localhost:\* http:\/\/\[::1\]:\* https:/);
  const pixelPet = await fetch(`${origin}/assets/pets/pixel-tanjiro.png`);
  assert.equal(pixelPet.status, 200);
  assert.equal(pixelPet.headers.get("content-type"), "image/png");
  assert.ok((await pixelPet.arrayBuffer()).byteLength > 1_000);
  const animatedPet = await fetch(`${origin}/assets/pets/pixel-frieren-sheet.png`);
  assert.equal(animatedPet.status, 200);
  assert.equal(animatedPet.headers.get("content-type"), "image/png");
  assert.ok((await animatedPet.arrayBuffer()).byteLength > 1_000);
  assert.equal((await fetch(`${origin}/assets/pets/not-a-preset.png`)).status, 404);
  assert.equal((await fetch(`${origin}/api/bootstrap`)).status, 401);
  const response = await fetch(`${origin}/api/bootstrap`, { headers: { "X-Codex-Theme-Token": "test-token" } });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).status.phase, "idle");

  const headers = { "Content-Type": "application/json", "X-Codex-Theme-Token": "test-token" };
  const petProfileResponse = await fetch(`${origin}/api/pet-profile`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ enabled: true, name: "Native", buddy: { enabled: true, name: "Visitor", imageDataUrl: PNG } }),
  });
  assert.equal(petProfileResponse.status, 200);
  assert.equal((await petProfileResponse.json()).buddy.name, "Visitor");
  const petApplyResponse = await fetch(`${origin}/api/pet/apply`, { method: "POST", headers, body: "{}" });
  assert.equal(petApplyResponse.status, 200);
  assert.equal((await petApplyResponse.json()).mode, "pet-only");
  const createdResponse = await fetch(`${origin}/api/themes`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      name: "Editable",
      imageDataUrl: null,
      widgets: [{ id: "logo", name: "Logo", imageDataUrl: PNG, positionX: 12, positionY: 18, width: 14, opacity: 1, fit: "contain" }],
      pet: {
        enabled: true, name: "Primary", imageDataUrl: PNG, scale: 0.8, position: "bottom", motion: "float", speech: "Hello",
        buddy: { enabled: true, name: "Buddy", imageDataUrl: PNG, scale: 0.7, position: "center", motion: "breathe", speech: "Visiting" },
        interaction: { enabled: true, speech: "Together" },
      },
    }),
  });
  assert.equal(createdResponse.status, 201);
  const created = await createdResponse.json();
  const widgetResponse = await fetch(`${origin}/api/themes/${created.id}/widgets/logo/image`, { headers: { "X-Codex-Theme-Token": "test-token" } });
  assert.equal(widgetResponse.status, 200);
  assert.equal(widgetResponse.headers.get("content-type"), "image/png");
  const primaryPetResponse = await fetch(`${origin}/api/themes/${created.id}/pets/primary/image`, { headers: { "X-Codex-Theme-Token": "test-token" } });
  assert.equal(primaryPetResponse.status, 200);
  assert.equal(primaryPetResponse.headers.get("content-type"), "image/png");
  const buddyPetResponse = await fetch(`${origin}/api/themes/${created.id}/pets/buddy/image`, { headers: { "X-Codex-Theme-Token": "test-token" } });
  assert.equal(buddyPetResponse.status, 200);
  assert.equal(buddyPetResponse.headers.get("content-type"), "image/png");
  const updatedResponse = await fetch(`${origin}/api/themes/${created.id}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ name: "Edited in place", imageDataUrl: null }),
  });
  assert.equal(updatedResponse.status, 200);
  const updated = await updatedResponse.json();
  assert.equal(updated.id, created.id);
  assert.equal(updated.name, "Edited in place");
  const refreshed = await fetch(`${origin}/api/bootstrap`, { headers: { "X-Codex-Theme-Token": "test-token" } });
  assert.equal((await refreshed.json()).themes.filter((theme) => theme.id === created.id).length, 1);
});

test("rejects cross-origin API calls even with a valid token", async (t) => {
  const home = await mkdtemp(join(tmpdir(), "ctm-server-"));
  const supervisor = { activeThemeId: null, initialize: async () => {}, close: () => {}, status: async () => ({ phase: "idle", app: {} }) };
  const app = await startServer({ home, openBrowser: false, token: "test-token", dependencies: { supervisor } });
  t.after(async () => { await app.close(); await rm(home, { recursive: true, force: true }); });
  const response = await fetch(`http://127.0.0.1:${app.port}/api/status`, { headers: { Origin: "https://evil.test", "X-Codex-Theme-Token": "test-token" } });
  assert.equal(response.status, 403);
});
