import test from "node:test";
import assert from "node:assert/strict";

import { ThemeSupervisor } from "../src/codex/supervisor.mjs";

function fixture() {
  const writes = []; const evaluations = [];
  const theme = { id: "quiet", directory: "/tmp", hero: null, palette: { accent: "#73DACA", secondary: "#8AA7FF", surface: "#12151A", text: "#EEF2F5" }, material: { glassOpacity: .8, blur: 18, radius: 16, backdropDim: .2 }, composition: { positionX: 50, positionY: 50, scale: "cover" }, copy: { kicker: "BUILD", headline: "开始吧", subtitle: "保持专注" } };
  const target = { id: "main", webSocketDebuggerUrl: "ws://127.0.0.1:9341/devtools/page/main" };
  const runtimeState = { read: async () => ({}), write: async (value) => { writes.push(value); return value; } };
  const themeStore = { load: async (id) => ({ ...theme, id }) };
  const appController = {
    ensureDebugSession: async ({ onPhase }) => { onPhase("waiting-for-renderer"); return { port: 9341, targets: [target], restarted: true }; },
    currentDebugSession: async () => ({ port: 9341, targets: [target] }),
    status: async () => ({ running: true, debugReady: true, cdpPort: 9341, rendererCount: 1 }),
  };
  const evaluate = async (_target, expression) => { evaluations.push(expression); return expression.includes("dataset.codexThemeManager ??") ? null : { themeId: "quiet" }; };
  const supervisor = new ThemeSupervisor({ themeStore, appController, runtimeState, evaluate, discover: async () => [target], monitorMs: 100000 });
  return { supervisor, writes, evaluations };
}

test("applies a theme, records runtime state and reports active status", async (t) => {
  const { supervisor, writes, evaluations } = fixture(); t.after(() => supervisor.close());
  const result = await supervisor.apply("quiet");
  assert.equal(result.restarted, true);
  assert.equal(supervisor.phase, "active");
  assert.equal(supervisor.activeThemeId, "quiet");
  assert.equal(writes.at(-1).activeThemeId, "quiet");
  assert.match(evaluations[0], /codex-theme-studio-style/);
});

test("pauses by removing only its own injected style", async (t) => {
  const { supervisor, evaluations } = fixture(); t.after(() => supervisor.close());
  await supervisor.apply("quiet");
  await supervisor.pause();
  assert.equal(supervisor.phase, "paused");
  assert.equal(supervisor.activeThemeId, null);
  assert.match(evaluations.at(-1), /codex-theme-studio-style/);
  assert.match(evaluations.at(-1), /remove/);
});
