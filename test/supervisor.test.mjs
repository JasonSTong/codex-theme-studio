import test from "node:test";
import assert from "node:assert/strict";

import { ThemeSupervisor } from "../src/codex/supervisor.mjs";

function fixture({ petProfile = null } = {}) {
  const writes = []; const evaluations = []; const nativePetCalls = [];
  const theme = { id: "quiet", directory: "/tmp", hero: null, palette: { accent: "#73DACA", secondary: "#8AA7FF", surface: "#12151A", text: "#EEF2F5" }, material: { glassOpacity: .8, blur: 18, radius: 16, backdropDim: .2 }, composition: { positionX: 50, positionY: 50, scale: "cover" }, copy: { kicker: "BUILD", headline: "开始吧", subtitle: "保持专注" } };
  const target = { id: "main", webSocketDebuggerUrl: "ws://127.0.0.1:9341/devtools/page/main" };
  const runtimeState = { read: async () => ({}), write: async (value) => { writes.push(value); return value; } };
  const themeStore = { load: async (id) => ({ ...theme, id }) };
  const petProfileStore = {
    read: async () => petProfile ?? ({
      enabled: true,
      name: "Native",
      buddy: { enabled: false },
      interaction: { enabled: true, speech: "Hi" },
      social: { enabled: false, serviceUrl: "http://127.0.0.1:43128" },
    }),
  };
  const appController = {
    ensureDebugSession: async ({ onPhase }) => { onPhase("waiting-for-renderer"); return { port: 9341, targets: [target], restarted: true }; },
    currentDebugSession: async () => ({ port: 9341, targets: [target] }),
    status: async () => ({ running: true, debugReady: true, cdpPort: 9341, rendererCount: 1 }),
  };
  const measured = {
    ready: true,
    themeId: "quiet",
    matches: { main: 1 },
    viewport: { width: 1280, height: 900 },
    layout: {
      sidebar: { left: 0, top: 0, width: 260, height: 900, right: 260, bottom: 900 },
      main: { left: 260, top: 0, width: 1020, height: 900, right: 1280, bottom: 900 },
      composer: { left: 400, top: 790, width: 740, height: 94, right: 1140, bottom: 884 },
    },
    nativeUi: {
      sidebarIcons: { newTask: { viewBox: "0 0 16 16", shapes: [{ tag: "path", attributes: { d: "M1 1h14" } }] } },
      home: null,
    },
  };
  const evaluate = async (_target, expression) => { evaluations.push(expression); return measured; };
  const nativePetBridge = {
    install: async (port, options) => {
      nativePetCalls.push(["install", port, options]);
      return { installed: true, snapshot: { awake: true, statuses: ["ready"], activityCount: 1, revision: 1 } };
    },
    snapshot: async (port) => {
      nativePetCalls.push(["snapshot", port]);
      return { installed: true, snapshot: { awake: true, statuses: ["ready"], activityCount: 1, revision: 2 } };
    },
    remove: async (port) => {
      nativePetCalls.push(["remove", port]);
      return { removed: true, installed: false };
    },
  };
  const supervisor = new ThemeSupervisor({ themeStore, petProfileStore, appController, runtimeState, nativePetBridge, evaluate, discover: async () => [target], monitorMs: 100000 });
  return { supervisor, writes, evaluations, nativePetCalls, measured };
}

test("applies a theme, records runtime state and reports active status", async (t) => {
  const { supervisor, writes, evaluations, nativePetCalls } = fixture(); t.after(() => supervisor.close());
  const result = await supervisor.apply("quiet");
  assert.equal(result.restarted, true);
  assert.equal(supervisor.phase, "active");
  assert.equal(supervisor.activeThemeId, "quiet");
  assert.equal(writes.at(-1).activeThemeId, "quiet");
  assert.deepEqual(supervisor.viewport, { width: 1280, height: 900 });
  assert.equal(supervisor.layout.main.height, 900);
  assert.ok(evaluations.some((expression) => /nativeUi/.test(expression)));
  assert.ok(evaluations.some((expression) => /codex-theme-studio-style/.test(expression)));
  assert.equal(supervisor.nativeUi.sidebarIcons.newTask.viewBox, "0 0 16 16");
  assert.equal(writes.at(-1).nativeUi.sidebarIcons.newTask.viewBox, "0 0 16 16");
  assert.deepEqual(nativePetCalls[0].slice(0, 2), ["install", 9341]);
  assert.deepEqual(nativePetCalls[0][2], { skin: null, visitorSkin: null });
  assert.equal((await supervisor.status()).nativePet.status, "ready");
});

test("passes the configured buddy sprite to the native pet bridge", async (t) => {
  const petProfile = {
    enabled: true,
    name: "Native",
    preset: "native",
    buddy: {
      enabled: true,
      name: "官方伙伴",
      preset: "pixel-frieren",
      imageDataUrl: "data:image/png;base64,AAAA",
    },
    interaction: { enabled: true, speech: "Hi" },
    social: { enabled: false, serviceUrl: "http://127.0.0.1:43128" },
  };
  const { supervisor, nativePetCalls } = fixture({ petProfile });
  t.after(() => supervisor.close());
  supervisor.cdpPort = 9341;
  await supervisor.syncNativePet();
  const options = nativePetCalls[0][2];
  assert.equal(options.skin, null);
  assert.equal(options.visitorSkin.preset, "pixel-frieren");
  assert.equal(options.visitorSkin.name, "官方伙伴");
  assert.equal(options.visitorSkin.sprite.columns, 4);
  assert.ok(options.visitorSkin.sprite.motions.play.frames.length > 1);
});

test("pauses by removing only its own injected style", async (t) => {
  const { supervisor, evaluations, writes, nativePetCalls } = fixture(); t.after(() => supervisor.close());
  await supervisor.apply("quiet");
  await supervisor.pause();
  assert.equal(supervisor.phase, "paused");
  assert.equal(supervisor.activeThemeId, null);
  assert.ok(evaluations.some((expression) => /getElementById\("codex-theme-studio-style"\)\?\.remove/.test(expression)));
  assert.match(evaluations.at(-1), /nativeUi/);
  assert.equal(supervisor.viewport.width, 1280);
  assert.equal(writes.at(-1).activeThemeId, null);
  assert.ok(nativePetCalls.some(([action]) => action === "remove"));
});

test("applies pet features while leaving the active theme id empty", async (t) => {
  const { supervisor, writes, measured } = fixture(); t.after(() => supervisor.close());
  supervisor.evaluate = async (_target, expression) => expression.includes('mode: "pet-only"') && expression.includes("codex-pet-only-style")
    ? { ...measured, themeId: null, mode: "pet-only", petProfile: "default" }
    : measured;
  const result = await supervisor.applyPetProfile();
  assert.equal(result.mode, "pet-only");
  assert.equal(supervisor.activeThemeId, null);
  assert.equal(supervisor.activeMode, "pet-only");
  assert.equal(writes.at(-1).activeThemeId, null);
  assert.equal(writes.at(-1).activeMode, "pet-only");
});

test("does not overlap recovery attempts", async (t) => {
  const { supervisor } = fixture(); t.after(() => supervisor.close());
  supervisor.activeThemeId = "quiet";
  supervisor.cdpPort = 9341;
  let release;
  let discoveries = 0;
  supervisor.discover = async () => {
    discoveries += 1;
    await new Promise((resolve) => { release = resolve; });
    return [];
  };
  const first = supervisor.heal();
  await Promise.resolve();
  await supervisor.heal();
  assert.equal(discoveries, 1);
  release();
  await first;
});

test("stops automatic recovery and clears stale runtime state", async (t) => {
  const { supervisor, writes } = fixture(); t.after(() => supervisor.close());
  supervisor.activeThemeId = "quiet";
  supervisor.cdpPort = 9341;
  supervisor.maxHealFailures = 2;
  supervisor.discover = async () => { throw new Error("CDP Runtime.enable 超时"); };

  await supervisor.heal();
  assert.equal(supervisor.activeThemeId, "quiet");
  assert.match(supervisor.lastError, /1\/2/);

  await supervisor.heal();
  assert.equal(supervisor.phase, "paused");
  assert.equal(supervisor.activeThemeId, null);
  assert.equal(supervisor.cdpPort, null);
  assert.equal(supervisor.lastError, "Codex 调试连接已失效，主题已自动暂停");
  assert.equal(writes.at(-1).activeThemeId, null);
  assert.equal(writes.at(-1).cdpPort, null);
});

test("refuses to inject before the Codex main UI exists", async (t) => {
  const { supervisor } = fixture(); t.after(() => supervisor.close());
  const theme = await supervisor.themeStore.load("quiet");
  supervisor.evaluate = async () => ({
    ready: false,
    themeId: null,
    matches: { main: 0 },
    viewport: { width: 1280, height: 900 },
  });
  await assert.rejects(supervisor.injectTargets(theme, [{ id: "loading" }]), /主界面尚未准备/);
});

test("refreshes an already active renderer after the helper restarts", async (t) => {
  const { supervisor, evaluations } = fixture(); t.after(() => supervisor.close());
  supervisor.activeThemeId = "quiet";
  supervisor.activeMode = "theme";
  supervisor.cdpPort = 9341;
  const result = await supervisor.refreshActiveRuntime();
  assert.equal(result.refreshed, true);
  assert.ok(evaluations.some((expression) => /codex-theme-studio-style/.test(expression)));
  assert.equal(supervisor.refreshRuntimeOnNextHeal, false);
});
