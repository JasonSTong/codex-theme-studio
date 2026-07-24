import { createServer } from "node:net";
import { access } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { join } from "node:path";

import { discoverTargets, waitForTargets } from "./cdp.mjs";

const runFile = promisify(execFile);
const BUNDLE_ID = "com.openai.codex";
const DEFAULT_CANDIDATES = ["/Applications/ChatGPT.app", "/Applications/Codex.app"];

async function exists(path) {
  return access(path).then(() => true, () => false);
}

async function plistValue(appPath, key, { exec = runFile } = {}) {
  const { stdout } = await exec("/usr/bin/plutil", ["-extract", key, "raw", "-o", "-", join(appPath, "Contents", "Info.plist")]);
  return stdout.trim();
}

async function reserveLoopbackPort() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

export class CodexAppController {
  constructor({ runtimeState, diagnostics = null, exec = runFile, discover = discoverTargets, wait = waitForTargets, candidates = DEFAULT_CANDIDATES } = {}) {
    this.runtimeState = runtimeState;
    this.diagnostics = diagnostics;
    this.exec = exec;
    this.discover = discover;
    this.wait = wait;
    this.candidates = candidates;
  }

  async record(event, details = {}) {
    try {
      await this.diagnostics?.write(event, details);
    } catch {
      // Diagnostics must never block theme operations.
    }
  }

  async locate() {
    const runtime = await this.runtimeState.read();
    const candidates = [...new Set([runtime.codexPath, ...this.candidates].filter(Boolean))];
    try {
      const { stdout } = await this.exec("/usr/bin/mdfind", [`kMDItemCFBundleIdentifier == \"${BUNDLE_ID}\"`]);
      candidates.push(...stdout.split("\n").map((value) => value.trim()).filter((value) => value.endsWith(".app")));
    } catch {
      // Fixed candidates still provide a deterministic fallback.
    }
    for (const appPath of [...new Set(candidates)]) {
      if (!(await exists(join(appPath, "Contents", "Info.plist")))) continue;
      try {
        if (await plistValue(appPath, "CFBundleIdentifier", { exec: this.exec }) === BUNDLE_ID) return appPath;
      } catch {
        // Ignore unrelated or unreadable app bundles.
      }
    }
    throw new Error("没有找到 bundle ID 为 com.openai.codex 的 Codex Desktop");
  }

  async isRunning() {
    try {
      const { stdout } = await this.exec("/usr/bin/osascript", ["-e", `application id \"${BUNDLE_ID}\" is running`]);
      return stdout.trim() === "true";
    } catch {
      return false;
    }
  }

  async quitGracefully({ timeoutMs = 15_000 } = {}) {
    if (!(await this.isRunning())) return;
    await this.record("codex.quit.requested", { timeoutMs });
    await this.exec("/usr/bin/osascript", ["-e", `tell application id \"${BUNDLE_ID}\" to quit`]);
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (!(await this.isRunning())) {
        await this.record("codex.quit.completed");
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    await this.record("codex.quit.timeout", { timeoutMs });
    throw new Error("Codex 未在 15 秒内正常退出；工具不会强制结束进程");
  }

  async launchWithDebugging(appPath, port) {
    await this.record("codex.launch.requested", { port });
    await this.exec("/usr/bin/open", [
      "-na",
      appPath,
      "--args",
      "--remote-debugging-address=127.0.0.1",
      `--remote-debugging-port=${port}`,
    ]);
    await this.runtimeState.write({ codexPath: appPath, cdpPort: port, launchedAt: new Date().toISOString() });
    const targets = await this.wait(port);
    await this.record("codex.launch.renderer-found", { port, rendererCount: targets.length });
    return targets;
  }

  async currentDebugSession() {
    const runtime = await this.runtimeState.read();
    const port = Number(runtime.cdpPort);
    if (!Number.isInteger(port)) return null;
    try {
      const targets = await this.discover(port);
      return targets.length ? { port, targets } : null;
    } catch {
      return null;
    }
  }

  async ensureDebugSession({ forceRestart = false, onPhase = () => {} } = {}) {
    if (!forceRestart) {
      const current = await this.currentDebugSession();
      if (current) {
        await this.record("codex.debug.reused", { port: current.port, rendererCount: current.targets.length });
        return { ...current, restarted: false };
      }
    }
    onPhase("locating-codex");
    const appPath = await this.locate();
    if (await this.isRunning()) {
      onPhase("stopping-codex");
      await this.quitGracefully();
    }
    onPhase("launching-codex");
    const port = await reserveLoopbackPort();
    onPhase("waiting-for-renderer");
    const targets = await this.launchWithDebugging(appPath, port);
    return { port, targets, restarted: true, appPath };
  }

  async status() {
    const [running, runtime] = await Promise.all([this.isRunning(), this.runtimeState.read()]);
    const session = running ? await this.currentDebugSession() : null;
    return {
      running,
      debugReady: Boolean(session),
      cdpPort: session?.port ?? null,
      rendererCount: session?.targets.length ?? 0,
      codexPath: runtime.codexPath ?? null,
    };
  }
}
