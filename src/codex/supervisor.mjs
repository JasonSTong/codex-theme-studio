import { buildApplyExpression, buildProbeExpression, buildRemoveExpression, buildRuntimeStateExpression, themePayload } from "./theme-renderer.mjs";
import { buildPetOnlyApplyExpression, buildPetOnlyRemoveExpression, petProfilePayload } from "./pet-only-renderer.mjs";
import { loadPetSprite } from "./pet-sprites.mjs";
import { discoverTargets, evaluateTarget } from "./cdp.mjs";

export class ThemeSupervisor {
  constructor({ themeStore, petProfileStore = null, appController, runtimeState, diagnostics = null, diagnosticsPath = null, nativePetBridge = null, petSocialBridge = null, discover = discoverTargets, evaluate = evaluateTarget, monitorMs = 5_000, maxHealFailures = 3, readyTimeoutMs = 20_000, readyPollMs = 300 }) {
    this.themeStore = themeStore;
    this.petProfileStore = petProfileStore;
    this.appController = appController;
    this.runtimeState = runtimeState;
    this.diagnostics = diagnostics;
    this.diagnosticsPath = diagnosticsPath;
    this.discover = discover;
    this.evaluate = evaluate;
    this.monitorMs = monitorMs;
    this.phase = "idle";
    this.activeThemeId = null;
    this.activeMode = null;
    this.cdpPort = null;
    this.lastError = null;
    this.lastResult = null;
    this.viewport = null;
    this.layout = null;
    this.nativeUi = null;
    this.nativePetBridge = nativePetBridge;
    this.petSocialBridge = petSocialBridge;
    this.nativePet = { available: false, installed: false, awake: false };
    this.operation = Promise.resolve();
    this.timer = null;
    this.healing = false;
    this.refreshRuntimeOnNextHeal = false;
    this.healFailures = 0;
    this.maxHealFailures = maxHealFailures;
    this.readyTimeoutMs = readyTimeoutMs;
    this.readyPollMs = readyPollMs;
  }

  async syncNativePet({ install = true } = {}) {
    if (!this.nativePetBridge || !this.cdpPort) {
      this.nativePet = { available: false, installed: false, awake: false };
      return this.nativePet;
    }
    try {
      let skin = null;
      let visitorSkin = null;
      if (install && this.petProfileStore) {
        const profile = await this.petProfileStore.read();
        if (profile.preset && profile.preset !== "native" && profile.imageDataUrl) {
          skin = {
            preset: profile.preset,
            name: profile.name || "我的宠物",
            imageDataUrl: profile.imageDataUrl,
            sprite: await loadPetSprite(profile.preset),
          };
        }
        if (profile.buddy?.enabled && profile.buddy.preset && profile.buddy.preset !== "native"
          && profile.buddy.imageDataUrl) {
          visitorSkin = {
            preset: profile.buddy.preset,
            name: profile.buddy.name || "好友宠物",
            imageDataUrl: profile.buddy.imageDataUrl,
            sprite: await loadPetSprite(profile.buddy.preset),
          };
        }
      }
      const result = install
        ? await this.nativePetBridge.install(this.cdpPort, { skin, visitorSkin })
        : await this.nativePetBridge.snapshot(this.cdpPort, { refresh: true });
      const snapshot = result?.snapshot ?? result;
      this.nativePet = {
        available: result?.available !== false,
        installed: result?.installed === true,
        awake: snapshot?.awake === true,
        status: snapshot?.statuses?.[0] ?? null,
        statuses: snapshot?.statuses ?? [],
        activityCount: snapshot?.activityCount ?? 0,
        revision: snapshot?.revision ?? null,
      };
      await this.record("native-pet.bridge.synced", this.nativePet);
    } catch (error) {
      this.nativePet = { available: false, installed: false, awake: false, error: error.message };
      await this.record("native-pet.bridge.failed", { error: error.message });
    }
    return this.nativePet;
  }

  setPhase(phase) {
    this.phase = phase;
    this.lastError = null;
    void this.record("supervisor.phase", { phase });
  }

  async record(event, details = {}) {
    try {
      await this.diagnostics?.write(event, details);
    } catch {
      // Diagnostics must never block theme operations.
    }
  }

  enqueue(work) {
    const next = this.operation.then(work, work);
    this.operation = next.catch(() => {});
    return next;
  }

  async initialize() {
    const runtime = await this.runtimeState.read();
    this.activeThemeId = runtime.activeThemeId ?? null;
    this.activeMode = runtime.activeMode ?? (this.activeThemeId ? "theme" : null);
    this.cdpPort = Number.isInteger(runtime.cdpPort) ? runtime.cdpPort : null;
    this.viewport = runtime.viewport ?? null;
    this.layout = runtime.layout ?? null;
    this.nativeUi = runtime.nativeUi ?? null;
    if (this.nativeUi?.home && !this.nativeUi.home.main && this.layout?.main) {
      this.nativeUi = { ...this.nativeUi, home: { ...this.nativeUi.home, main: this.layout.main } };
    }
    if (this.activeMode && this.cdpPort) this.startMonitor();
  }

  absorbProbe(result) {
    if (!result || typeof result !== "object") return;
    if (result.viewport) this.viewport = result.viewport;
    if (result.layout) this.layout = result.layout;
    const sidebarIcons = result.nativeUi?.sidebarIcons;
    const sidebarActions = result.nativeUi?.sidebarActions;
    const home = result.nativeUi?.home;
    if (sidebarIcons || sidebarActions || home) {
      this.nativeUi = {
        sidebarIcons: { ...(this.nativeUi?.sidebarIcons ?? {}), ...(sidebarIcons ?? {}) },
        sidebarActions: { ...(this.nativeUi?.sidebarActions ?? {}), ...(sidebarActions ?? {}) },
        home: home ? { ...(this.nativeUi?.home ?? {}), ...home } : this.nativeUi?.home ?? null,
      };
    }
  }

  async injectTargets(theme, targets) {
    const profile = this.petProfileStore ? await this.petProfileStore.read() : theme.pet;
    const themedProfile = profile ? {
      ...profile,
      image: null,
      buddy: { ...(profile.buddy ?? {}), image: null },
    } : theme.pet;
    const payload = await themePayload({ ...theme, pet: themedProfile });
    if (profile) {
      payload.petDataUrl = profile.imageDataUrl ?? null;
      payload.petDataUrls = {
        primary: profile.imageDataUrl ?? null,
        buddy: profile.buddy?.imageDataUrl ?? null,
      };
      payload.petSprite = await loadPetSprite(profile.preset);
      payload.buddyPetSprite = await loadPetSprite(profile.buddy?.preset);
    }
    const expression = buildApplyExpression(payload);
    const results = [];
    for (const target of targets) {
      await this.petSocialBridge?.attach(target, profile?.social ?? theme.pet?.social, { refreshClient: true });
      results.push({ targetId: target.id, result: await this.evaluate(target, expression) });
    }
    this.lastResult = results;
    await this.record("theme.inject.results", {
      themeId: theme.id,
      rendererCount: results.length,
      results: results.map(({ targetId, result }) => ({
        targetId,
        ready: result?.ready === true,
        appliedThemeId: result?.themeId ?? null,
        matches: result?.matches ?? null,
      })),
    });
    const successful = results.filter((item) => item.result?.ready === true && item.result?.themeId === theme.id && item.result?.matches?.main > 0);
    if (!successful.length) throw new Error("主题未注入：Codex 主界面尚未准备完成");
    const measured = successful.find((item) => item.result?.viewport)?.result;
    this.absorbProbe(measured);
    return successful;
  }

  async waitForReadyTargets(port, initialTargets = []) {
    await this.record("renderer.wait.started", { port, initialRendererCount: initialTargets.length, timeoutMs: this.readyTimeoutMs });
    const deadline = Date.now() + this.readyTimeoutMs;
    let targets = initialTargets;
    let lastError = null;
    while (Date.now() < deadline) {
      if (!targets.length) {
        try {
          targets = await this.discover(port);
        } catch (error) {
          lastError = error;
        }
      }
      const ready = [];
      for (const target of targets) {
        try {
          const state = await this.evaluate(target, buildRuntimeStateExpression());
          if (state?.ready) ready.push(target);
        } catch (error) {
          lastError = error;
        }
      }
      if (ready.length) {
        await this.record("renderer.wait.ready", { port, readyRendererCount: ready.length });
        return ready;
      }
      await new Promise((resolve) => setTimeout(resolve, this.readyPollMs));
      try {
        targets = await this.discover(port);
      } catch (error) {
        lastError = error;
        targets = [];
      }
    }
    await this.record("renderer.wait.timeout", { port, error: lastError?.message ?? null });
    throw new Error(`等待 Codex 主界面超时${lastError ? `：${lastError.message}` : ""}`);
  }

  async apply(themeId, { forceRestart = false } = {}) {
    return this.enqueue(async () => {
      try {
        await this.record("theme.apply.started", { themeId, forceRestart });
        this.setPhase("loading-theme");
        const theme = await this.themeStore.load(themeId);
        const session = await this.appController.ensureDebugSession({
          forceRestart,
          onPhase: (phase) => this.setPhase(phase),
        });
        this.cdpPort = session.port;
        this.setPhase("waiting-for-renderer");
        const readyTargets = await this.waitForReadyTargets(session.port, session.targets);
        for (const target of readyTargets) this.absorbProbe(await this.evaluate(target, buildProbeExpression()));
        this.setPhase("injecting");
        const results = await this.injectTargets(theme, readyTargets);
        this.activeThemeId = theme.id;
        this.activeMode = "theme";
        this.refreshRuntimeOnNextHeal = false;
        await this.syncNativePet({ install: true });
        this.healFailures = 0;
        this.setPhase("active");
        await this.runtimeState.write({
          activeThemeId: theme.id, activeMode: "theme", cdpPort: session.port,
          viewport: this.viewport, layout: this.layout, nativeUi: this.nativeUi,
        });
        this.startMonitor();
        await this.record("theme.apply.completed", { themeId: theme.id, port: session.port, restarted: session.restarted, rendererCount: results.length });
        return { themeId: theme.id, restarted: session.restarted, renderers: results.length, results };
      } catch (error) {
        this.phase = "error";
        this.lastError = error.message;
        await this.record("theme.apply.failed", { themeId, error: error.message });
        throw error;
      }
    });
  }

  async injectPetTargets(profile, targets) {
    const expression = buildPetOnlyApplyExpression(await petProfilePayload(profile));
    const results = [];
    for (const target of targets) {
      await this.petSocialBridge?.attach(target, profile.social, { refreshClient: true });
      await this.evaluate(target, buildRemoveExpression());
      results.push({ targetId: target.id, result: await this.evaluate(target, expression) });
    }
    this.lastResult = results;
    const successful = results.filter((item) => item.result?.ready === true && item.result?.mode === "pet-only" && item.result?.matches?.main > 0);
    if (!successful.length) throw new Error("宠物功能未注入：Codex 主界面尚未准备完成");
    return successful;
  }

  async applyPetProfile({ forceRestart = false } = {}) {
    return this.enqueue(async () => {
      try {
        if (!this.petProfileStore) throw new Error("宠物配置存储尚未初始化");
        await this.record("pet.apply.started", { forceRestart });
        this.setPhase("loading-pet-profile");
        const profile = await this.petProfileStore.read();
        const session = await this.appController.ensureDebugSession({
          forceRestart,
          onPhase: (phase) => this.setPhase(phase),
        });
        this.cdpPort = session.port;
        this.setPhase("waiting-for-renderer");
        const readyTargets = await this.waitForReadyTargets(session.port, session.targets);
        for (const target of readyTargets) this.absorbProbe(await this.evaluate(target, buildProbeExpression()));
        this.setPhase("injecting-pet");
        const results = await this.injectPetTargets(profile, readyTargets);
        this.activeThemeId = null;
        this.activeMode = "pet-only";
        this.refreshRuntimeOnNextHeal = false;
        await this.syncNativePet({ install: true });
        this.healFailures = 0;
        this.setPhase("active");
        await this.runtimeState.write({
          activeThemeId: null, activeMode: "pet-only", cdpPort: session.port,
          viewport: this.viewport, layout: this.layout, nativeUi: this.nativeUi,
        });
        this.startMonitor();
        await this.record("pet.apply.completed", { port: session.port, restarted: session.restarted, rendererCount: results.length });
        return { mode: "pet-only", restarted: session.restarted, renderers: results.length, results };
      } catch (error) {
        this.phase = "error";
        this.lastError = error.message;
        await this.record("pet.apply.failed", { error: error.message });
        throw error;
      }
    });
  }

  async pause() {
    return this.enqueue(async () => {
      try {
        const session = await this.appController.currentDebugSession();
        if (session) {
          for (const target of session.targets) {
            await this.petSocialBridge?.detach(target.id);
            await this.evaluate(target, buildRemoveExpression());
            await this.evaluate(target, buildPetOnlyRemoveExpression());
            this.absorbProbe(await this.evaluate(target, buildProbeExpression()));
          }
          try {
            await this.nativePetBridge?.remove(session.port);
          } catch (error) {
            await this.record("native-pet.bridge.remove-failed", { error: error.message });
          }
        }
        this.nativePet = { available: false, installed: false, awake: false };
        this.activeThemeId = null;
        this.activeMode = null;
        this.healFailures = 0;
        this.phase = "paused";
        this.lastError = null;
        await this.runtimeState.write({
          activeThemeId: null, activeMode: null, cdpPort: session?.port ?? this.cdpPort,
          viewport: this.viewport, layout: this.layout, nativeUi: this.nativeUi,
        });
        this.stopMonitor();
        return { paused: true, renderers: session?.targets.length ?? 0 };
      } catch (error) {
        this.phase = "error";
        this.lastError = error.message;
        throw error;
      }
    });
  }

  async heal() {
    const mode = this.activeMode ?? (this.activeThemeId ? "theme" : null);
    if (!mode || !this.cdpPort || this.phase.startsWith("injecting") || this.healing) return;
    this.healing = true;
    try {
      const [configuration, targets] = await Promise.all([
        mode === "pet-only" ? this.petProfileStore.read() : this.themeStore.load(this.activeThemeId),
        this.discover(this.cdpPort),
      ]);
      if (!targets.length) throw new Error("暂未找到 Codex 界面");
      const refreshRuntime = this.refreshRuntimeOnNextHeal;
      let readyCount = 0;
      for (const target of targets) {
        const state = await this.evaluate(target, buildRuntimeStateExpression());
        if (!state?.ready) continue;
        readyCount += 1;
        const social = mode === "pet-only" ? configuration.social : (this.petProfileStore ? (await this.petProfileStore.read()).social : configuration.pet?.social);
        await this.petSocialBridge?.attach(target, social);
        if (mode === "pet-only") {
          if (refreshRuntime || state.petProfile !== "default") await this.injectPetTargets(configuration, [target]);
        } else if (refreshRuntime || state.themeId !== this.activeThemeId) await this.injectTargets(configuration, [target]);
      }
      if (!readyCount) throw new Error("暂未找到已完成加载的 Codex 主界面");
      if (readyCount) {
        this.refreshRuntimeOnNextHeal = false;
        await this.syncNativePet({ install: this.nativePet.installed !== true });
        this.healFailures = 0;
        this.phase = "active";
        this.lastError = null;
      }
    } catch (error) {
      this.healFailures += 1;
      await this.record("theme.heal.failed", { themeId: this.activeThemeId, failure: this.healFailures, error: error.message });
      if (this.healFailures < this.maxHealFailures) {
        this.lastError = `自动恢复等待中（${this.healFailures}/${this.maxHealFailures}）：${error.message}`;
      } else {
        this.activeThemeId = null;
        this.activeMode = null;
        this.cdpPort = null;
        this.phase = "paused";
        this.lastError = "Codex 调试连接已失效，主题已自动暂停";
        this.stopMonitor();
        try {
          await this.runtimeState.write({
            activeThemeId: null, activeMode: null, cdpPort: null,
            viewport: this.viewport, layout: this.layout, nativeUi: this.nativeUi,
          });
          await this.record("theme.heal.paused", { reason: "failure-limit" });
        } catch (stateError) {
          this.phase = "error";
          this.lastError = `停止自动恢复失败：${stateError.message}`;
        }
      }
    } finally {
      this.healing = false;
    }
  }

  startMonitor() {
    if (this.timer) return;
    this.timer = setInterval(() => void this.heal(), this.monitorMs);
    this.timer.unref?.();
  }

  async refreshActiveRuntime() {
    if (!this.activeMode || !this.cdpPort) return { refreshed: false };
    this.refreshRuntimeOnNextHeal = true;
    await this.heal();
    return { refreshed: !this.refreshRuntimeOnNextHeal, phase: this.phase };
  }

  stopMonitor() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  async status() {
    return {
      phase: this.phase,
      activeThemeId: this.activeThemeId,
      activeMode: this.activeMode,
      lastError: this.lastError,
      lastResult: this.lastResult,
      viewport: this.viewport,
      layout: this.layout,
      nativeUi: this.nativeUi,
      nativePet: this.nativePet,
      petSocialBridge: this.petSocialBridge?.status?.() ?? { attachedTargets: 0, targets: [] },
      diagnosticsPath: this.diagnosticsPath,
      app: await this.appController.status(),
    };
  }

  close() {
    this.stopMonitor();
    this.petSocialBridge?.close();
  }
}
