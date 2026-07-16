import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { startServer } from "../src/server.mjs";

test("serves the workspace but protects every API with the startup token", async (t) => {
  const home = await mkdtemp(join(tmpdir(), "ctm-server-"));
  const supervisor = {
    activeThemeId: null,
    initialize: async () => {}, close: () => {},
    status: async () => ({ phase: "idle", activeThemeId: null, app: { running: false, debugReady: false, rendererCount: 0 } }),
    apply: async (id) => ({ themeId: id }), pause: async () => ({ paused: true }),
  };
  const app = await startServer({ home, openBrowser: false, token: "test-token", dependencies: { supervisor } });
  t.after(async () => { await app.close(); await rm(home, { recursive: true, force: true }); });
  const origin = `http://127.0.0.1:${app.port}`;
  const page = await fetch(`${origin}/`);
  assert.equal(page.status, 200);
  assert.match(page.headers.get("content-security-policy"), /default-src 'self'/);
  assert.equal((await fetch(`${origin}/api/bootstrap`)).status, 401);
  const response = await fetch(`${origin}/api/bootstrap`, { headers: { "X-Codex-Theme-Token": "test-token" } });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).status.phase, "idle");
});

test("rejects cross-origin API calls even with a valid token", async (t) => {
  const home = await mkdtemp(join(tmpdir(), "ctm-server-"));
  const supervisor = { activeThemeId: null, initialize: async () => {}, close: () => {}, status: async () => ({ phase: "idle", app: {} }) };
  const app = await startServer({ home, openBrowser: false, token: "test-token", dependencies: { supervisor } });
  t.after(async () => { await app.close(); await rm(home, { recursive: true, force: true }); });
  const response = await fetch(`http://127.0.0.1:${app.port}/api/status`, { headers: { Origin: "https://evil.test", "X-Codex-Theme-Token": "test-token" } });
  assert.equal(response.status, 403);
});
