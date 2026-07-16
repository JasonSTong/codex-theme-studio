import { buildApplyExpression, buildProbeExpression, buildRemoveExpression, themePayload } from "./theme-renderer.mjs";
import { discoverTargets, evaluateTarget } from "./cdp.mjs";

export class ThemeSupervisor {
  constructor({ themeStore, appController, runtimeState, discover = discoverTargets, evaluate = evaluateTarget, monitorMs = 2_000 }) {
    this.themeStore = themeStore;
    this.appController = appController;
    this.runtimeState = runtimeState;
    this.discover = discover;
    this.evaluate = evaluate;
    this.monitorMs = monitorMs;
    this.phase = "idle";
    this.activeThemeId = null;
    this.cdpPort = null;
    this.lastError = null;
    this.lastResult = null;
    this.operation = Promise.resolve();
    this.timer = null;
  }

  setPhase(phase) {
    this.phase = phase;
    this.lastError = null;
  }

  enqueue(work) {
    const next = this.operation.then(work, work);
    this.operation = next.catch(() => {});
    return next;
  }

  async initialize() {
    const runtime = await this.runtimeState.read();
    this.activeThemeId = runtime.activeThemeId ?? null;
    this.cdpPort = Number.isInteger(runtime.cdpPort) ? runtime.cdpPort : null;
    if (this.activeThemeId && this.cdpPort) this.startMonitor();
  }

  async injectTargets(theme, targets) {
    const payload = await themePayload(theme);
    const expression = buildApplyExpression(payload);
    const results = [];
    for (const target of targets) {
      results.push({ targetId: target.id, result: await this.evaluate(target, expression) });
    }
    this.lastResult = results;
    return results;
  }

  async apply(themeId, { forceRestart = false } = {}) {
    return this.enqueue(async () => {
      try {
        this.setPhase("loading-theme");
        const theme = await this.themeStore.load(themeId);
        const session = await this.appController.ensureDebugSession({
          forceRestart,
          onPhase: (phase) => this.setPhase(phase),
        });
        this.cdpPort = session.port;
        this.setPhase("injecting");
        const results = await this.injectTargets(theme, session.targets);
        this.activeThemeId = theme.id;
        this.setPhase("active");
        await this.runtimeState.write({ activeThemeId: theme.id, cdpPort: session.port });
        this.startMonitor();
        return { themeId: theme.id, restarted: session.restarted, renderers: results.length, results };
      } catch (error) {
        this.phase = "error";
        this.lastError = error.message;
        throw error;
      }
    });
  }

  async pause() {
    return this.enqueue(async () => {
      try {
        const session = await this.appController.currentDebugSession();
        if (session) {
          for (const target of session.targets) await this.evaluate(target, buildRemoveExpression());
        }
        this.activeThemeId = null;
        this.phase = "paused";
        this.lastError = null;
        await this.runtimeState.write({ activeThemeId: null });
        return { paused: true, renderers: session?.targets.length ?? 0 };
      } catch (error) {
        this.phase = "error";
        this.lastError = error.message;
        throw error;
      }
    });
  }

  async heal() {
    if (!this.activeThemeId || !this.cdpPort || this.phase === "injecting") return;
    try {
      const [theme, targets] = await Promise.all([
        this.themeStore.load(this.activeThemeId),
        this.discover(this.cdpPort),
      ]);
      for (const target of targets) {
        const installed = await this.evaluate(target, buildProbeExpression());
        if (installed !== this.activeThemeId) await this.injectTargets(theme, [target]);
      }
      if (targets.length) {
        this.phase = "active";
        this.lastError = null;
      }
    } catch (error) {
      this.lastError = `自动恢复等待中：${error.message}`;
    }
  }

  startMonitor() {
    if (this.timer) return;
    this.timer = setInterval(() => this.heal(), this.monitorMs);
    this.timer.unref?.();
  }

  async status() {
    return {
      phase: this.phase,
      activeThemeId: this.activeThemeId,
      lastError: this.lastError,
      lastResult: this.lastResult,
      app: await this.appController.status(),
    };
  }

  close() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
}
