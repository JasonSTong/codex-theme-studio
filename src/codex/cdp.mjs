const DEFAULT_TIMEOUT_MS = 5_000;

function loopbackSocket(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "ws:" || url.hostname !== "127.0.0.1" || !url.port || url.username || url.password) {
    return null;
  }
  return url;
}

export function filterCodexTargets(input) {
  if (!Array.isArray(input)) return [];
  return input
    .filter((target) => {
      if (!target || target.type !== "page" || typeof target.url !== "string") return false;
      if (!target.url.startsWith("app://") || target.url.includes("avatar-overlay")) return false;
      return Boolean(loopbackSocket(target.webSocketDebuggerUrl));
    })
    .map((target) => ({
      id: String(target.id ?? ""),
      title: String(target.title ?? "Codex"),
      url: target.url,
      webSocketDebuggerUrl: target.webSocketDebuggerUrl,
    }))
    .sort((left, right) => left.id.localeCompare(right.id));
}

export function filterNativePetTargets(input) {
  if (!Array.isArray(input)) return [];
  return input
    .filter((target) => {
      if (!target || target.type !== "page" || typeof target.url !== "string") return false;
      if (!target.url.startsWith("app://") || !target.url.includes("avatar-overlay")) return false;
      return Boolean(loopbackSocket(target.webSocketDebuggerUrl));
    })
    .map((target) => ({
      id: String(target.id ?? ""),
      title: String(target.title ?? "Codex Pet"),
      url: target.url,
      webSocketDebuggerUrl: target.webSocketDebuggerUrl,
    }))
    .sort((left, right) => left.id.localeCompare(right.id));
}

export async function discoverTargets(port, { timeoutMs = 2_000, fetchImpl = globalThis.fetch } = {}) {
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new TypeError("CDP 端口无效");
  const response = await fetchImpl(`http://127.0.0.1:${port}/json/list`, {
    redirect: "error",
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`CDP discovery 返回 HTTP ${response.status}`);
  return filterCodexTargets(await response.json());
}

export async function discoverNativePetTargets(port, { timeoutMs = 2_000, fetchImpl = globalThis.fetch } = {}) {
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new TypeError("CDP 端口无效");
  const response = await fetchImpl(`http://127.0.0.1:${port}/json/list`, {
    redirect: "error",
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`CDP discovery 返回 HTTP ${response.status}`);
  return filterNativePetTargets(await response.json());
}

export async function waitForTargets(port, { timeoutMs = 25_000, pollMs = 250, discover = discoverTargets } = {}) {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const targets = await discover(port, { timeoutMs: Math.min(2_000, Math.max(250, deadline - Date.now())) });
      if (targets.length) return targets;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, pollMs));
  }
  throw new Error(`等待 Codex renderer 超时${lastError ? `：${lastError.message}` : ""}`);
}

export class CdpSession {
  constructor(url, { WebSocketImpl = globalThis.WebSocket, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
    if (!loopbackSocket(url)) throw new TypeError("只允许连接回环地址 CDP WebSocket");
    if (typeof WebSocketImpl !== "function") throw new Error("当前 Node.js 不支持 WebSocket");
    this.url = url;
    this.WebSocketImpl = WebSocketImpl;
    this.timeoutMs = timeoutMs;
    this.socket = null;
    this.sequence = 0;
    this.pending = new Map();
    this.listeners = new Map();
  }

  async open() {
    if (this.socket) return;
    const socket = new this.WebSocketImpl(this.url);
    this.socket = socket;
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        socket.close();
        reject(new Error("连接 CDP WebSocket 超时"));
      }, this.timeoutMs);
      socket.addEventListener("open", () => {
        clearTimeout(timer);
        resolve();
      }, { once: true });
      socket.addEventListener("error", () => {
        clearTimeout(timer);
        reject(new Error("无法连接 CDP WebSocket"));
      }, { once: true });
    });
    socket.addEventListener("message", (event) => this.onMessage(event.data));
    socket.addEventListener("close", () => {
      this.failPending(new Error("CDP WebSocket 已关闭"));
      this.emit("close", {});
    });
  }

  onMessage(raw) {
    let message;
    try {
      message = JSON.parse(String(raw));
    } catch {
      return;
    }
    if (!Number.isInteger(message.id)) {
      if (typeof message.method === "string") this.emit(message.method, message.params ?? {});
      return;
    }
    const pending = this.pending.get(message.id);
    if (!pending) return;
    this.pending.delete(message.id);
    clearTimeout(pending.timer);
    if (message.error) {
      pending.reject(new Error(`CDP ${pending.method} 失败：${message.error.message ?? "未知错误"}`));
    } else {
      pending.resolve(message.result);
    }
  }

  on(method, listener) {
    if (typeof method !== "string" || typeof listener !== "function") throw new TypeError("CDP 事件监听参数无效");
    const listeners = this.listeners.get(method) ?? new Set();
    listeners.add(listener);
    this.listeners.set(method, listeners);
    return () => {
      listeners.delete(listener);
      if (!listeners.size) this.listeners.delete(method);
    };
  }

  emit(method, params) {
    for (const listener of this.listeners.get(method) ?? []) {
      Promise.resolve().then(() => listener(params)).catch(() => {});
    }
  }

  isOpen() {
    return Boolean(this.socket && this.socket.readyState === this.WebSocketImpl.OPEN);
  }

  send(method, params = {}) {
    if (!this.socket || this.socket.readyState !== this.WebSocketImpl.OPEN) {
      return Promise.reject(new Error("CDP WebSocket 尚未连接"));
    }
    const id = ++this.sequence;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP ${method} 超时`));
      }, this.timeoutMs);
      this.pending.set(id, { method, resolve, reject, timer });
      try {
        this.socket.send(JSON.stringify({ id, method, params }));
      } catch (error) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(error);
      }
    });
  }

  async evaluate(expression) {
    if (typeof expression !== "string") throw new TypeError("CDP 表达式必须是字符串");
    const result = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (result.exceptionDetails) {
      throw new Error(`主题注入脚本执行失败：${result.exceptionDetails.text ?? "未知异常"}`);
    }
    return result.result?.value;
  }

  failPending(error) {
    for (const item of this.pending.values()) {
      clearTimeout(item.timer);
      item.reject(error);
    }
    this.pending.clear();
  }

  close() {
    this.failPending(new Error("CDP 会话已结束"));
    if (this.socket && this.socket.readyState < this.WebSocketImpl.CLOSING) this.socket.close();
    this.socket = null;
    this.listeners.clear();
  }
}

export async function evaluateTarget(target, expression, { Session = CdpSession } = {}) {
  const session = new Session(target.webSocketDebuggerUrl);
  try {
    await session.open();
    return await session.evaluate(expression);
  } finally {
    session.close();
  }
}
