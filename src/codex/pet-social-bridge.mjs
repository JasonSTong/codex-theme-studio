import { CdpSession } from "./cdp.mjs";

const BINDING_NAME = "__codexThemeManagerPetBridge";
const REQUEST_NAME = "__codexThemeManagerSocialRequest";
const RESPONSE_NAME = "__codexThemeManagerSocialRespond";
const MAX_REQUEST_BYTES = 1_300_000;
const MAX_RESPONSE_BYTES = 2_000_000;
const REQUEST_TIMEOUT_MS = 30_000;

function byteLength(value) {
  return Buffer.byteLength(typeof value === "string" ? value : JSON.stringify(value ?? null));
}

export function normalizePetServiceUrl(value) {
  const url = new URL(String(value ?? "").trim());
  if (url.username || url.password || url.search || url.hash) throw new Error("好友服务地址不能包含凭证、参数或 fragment");
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && local)) throw new Error("公网好友服务必须使用 HTTPS");
  if (/%2f|%5c/i.test(url.pathname)) throw new Error("好友服务地址包含不安全路径");
  const segments = url.pathname.split("/").filter(Boolean);
  if (segments.some((segment) => !/^[A-Za-z0-9._~-]+$/.test(segment) || segment === "." || segment === "..")) {
    throw new Error("好友服务地址包含不安全路径");
  }
  return url.origin + (segments.length ? `/${segments.join("/")}` : "");
}

function normalizeRequestPath(value) {
  const path = String(value ?? "");
  if (!path.startsWith("/") || path.length > 700 || /%2f|%5c/i.test(path)) throw new Error("好友服务请求路径无效");
  const parsed = new URL(path, "https://pet.invalid");
  if (parsed.origin !== "https://pet.invalid" || !["/health", "/v1", "/v1/"].some((prefix) => parsed.pathname === prefix || parsed.pathname.startsWith(`${prefix}/`))) {
    throw new Error("好友服务请求路径不受支持");
  }
  const segments = parsed.pathname.split("/").filter(Boolean);
  if (segments.some((segment) => !/^[A-Za-z0-9._~-]+$/.test(segment) || segment === "." || segment === "..")) {
    throw new Error("好友服务请求路径无效");
  }
  if ([...parsed.searchParams].some(([key, value]) => !/^[A-Za-z0-9._~-]{1,80}$/.test(key) || !/^[A-Za-z0-9._~-]{0,160}$/.test(value))) {
    throw new Error("好友服务请求参数无效");
  }
  return parsed.pathname + parsed.search;
}

export function buildPetSocialBridgeClientSource() {
  return `(() => {
    const binding = globalThis.${BINDING_NAME};
    if (typeof binding !== "function") throw new Error("宠物好友桥接未就绪");
    const previous = globalThis.__codexThemeManagerSocialPending;
    if (previous instanceof Map) {
      for (const item of previous.values()) item.reject(new Error("宠物好友桥接已刷新"));
    }
    const pending = new Map();
    globalThis.__codexThemeManagerSocialPending = pending;
    globalThis.${RESPONSE_NAME} = (packet) => {
      if (!packet || typeof packet.id !== "string") return;
      const item = pending.get(packet.id);
      if (!item) return;
      pending.delete(packet.id);
      clearTimeout(item.timer);
      item.cleanup?.();
      if (packet.ok) item.resolve(packet.response);
      else item.reject(new Error(packet.error || "好友服务桥接请求失败"));
    };
    globalThis.${REQUEST_NAME} = (request, signal) => new Promise((resolve, reject) => {
      const id = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
      const cancel = () => {
        const item = pending.get(id);
        if (!item) return;
        pending.delete(id);
        clearTimeout(item.timer);
        item.cleanup?.();
        try { binding(JSON.stringify({ type: "cancel", id })); } catch {}
        const error = new Error("好友服务请求已取消");
        error.name = "AbortError";
        reject(error);
      };
      if (signal?.aborted) {
        const error = new Error("好友服务请求已取消");
        error.name = "AbortError";
        reject(error);
        return;
      }
      const cleanup = signal ? () => signal.removeEventListener("abort", cancel) : null;
      const timer = setTimeout(() => {
        pending.delete(id);
        cleanup?.();
        try { binding(JSON.stringify({ type: "cancel", id })); } catch {}
        reject(new Error("好友服务请求超时"));
      }, ${REQUEST_TIMEOUT_MS + 5_000});
      pending.set(id, { resolve, reject, timer, cleanup });
      if (signal) signal.addEventListener("abort", cancel, { once: true });
      try { binding(JSON.stringify({ type: "request", id, ...request })); }
      catch (error) {
        pending.delete(id);
        clearTimeout(timer);
        cleanup?.();
        reject(error);
      }
    });
    return true;
  })()`;
}

function responseExpression(packet) {
  return `globalThis.${RESPONSE_NAME}?.(${JSON.stringify(packet)})`;
}

export class PetSocialBridge {
  constructor({ Session = CdpSession, fetchImpl = globalThis.fetch, timeoutMs = REQUEST_TIMEOUT_MS } = {}) {
    this.Session = Session;
    this.fetchImpl = fetchImpl;
    this.timeoutMs = timeoutMs;
    this.targets = new Map();
  }

  async attach(target, social, { refreshClient = false } = {}) {
    if (!target?.id || !target.webSocketDebuggerUrl) throw new TypeError("宠物好友桥接目标无效");
    if (!social?.enabled || !social.serviceUrl) {
      await this.detach(target.id);
      return { attached: false };
    }
    const baseUrl = normalizePetServiceUrl(social.serviceUrl);
    let entry = this.targets.get(target.id);
    if (entry && (!entry.session.isOpen() || entry.webSocketDebuggerUrl !== target.webSocketDebuggerUrl)) {
      await this.detach(target.id);
      entry = null;
    }
    if (!entry) {
      const session = new this.Session(target.webSocketDebuggerUrl, { timeoutMs: this.timeoutMs });
      entry = { targetId: target.id, webSocketDebuggerUrl: target.webSocketDebuggerUrl, baseUrl, session, inflight: new Map(), unsubscribe: null };
      this.targets.set(target.id, entry);
      try {
        await session.open();
        entry.unsubscribe = session.on("Runtime.bindingCalled", (params) => this.onBinding(entry, params));
        await session.send("Runtime.enable");
        try { await session.send("Runtime.removeBinding", { name: BINDING_NAME }); } catch {}
        await session.send("Runtime.addBinding", { name: BINDING_NAME });
        refreshClient = true;
      } catch (error) {
        await this.detach(target.id);
        throw error;
      }
    }
    entry.baseUrl = baseUrl;
    if (refreshClient) {
      await entry.session.evaluate(buildPetSocialBridgeClientSource());
      try {
        const probe = await entry.session.evaluate(`globalThis.${REQUEST_NAME}({ path: "/health", method: "GET" })`);
        entry.health = { ok: probe?.status === 200 && probe?.body?.ok === true, status: probe?.status ?? 0, checkedAt: new Date().toISOString() };
      } catch (error) {
        entry.health = { ok: false, status: 0, error: error.message || "好友服务健康检查失败", checkedAt: new Date().toISOString() };
      }
    }
    return { attached: true, baseUrl, health: entry.health ?? null };
  }

  async onBinding(entry, params) {
    if (params?.name !== BINDING_NAME || typeof params.payload !== "string" || params.payload.length > MAX_REQUEST_BYTES * 2) return;
    let packet;
    try { packet = JSON.parse(params.payload); } catch { return; }
    if (!packet || !/^[a-z0-9-]{4,80}$/i.test(packet.id ?? "")) return;
    if (packet.type === "cancel") {
      entry.inflight.get(packet.id)?.abort();
      return;
    }
    if (packet.type !== "request") return;
    const controller = new AbortController();
    entry.inflight.set(packet.id, controller);
    let result;
    try {
      result = { id: packet.id, ok: true, response: await this.relay(entry.baseUrl, packet, controller.signal) };
    } catch (error) {
      result = { id: packet.id, ok: false, error: error.name === "AbortError" ? "好友服务请求已取消" : (error.message || "好友服务请求失败") };
    } finally {
      entry.inflight.delete(packet.id);
    }
    if (!entry.session.isOpen()) return;
    try {
      await entry.session.send("Runtime.evaluate", {
        expression: responseExpression(result),
        contextId: params.executionContextId,
        returnByValue: true,
      });
    } catch {
      // The renderer may have navigated while the HTTPS request was in flight.
    }
  }

  async relay(baseUrl, packet, signal) {
    const method = String(packet.method ?? "GET").toUpperCase();
    if (!["GET", "POST", "PATCH", "DELETE"].includes(method)) throw new Error("好友服务请求方法不受支持");
    const path = normalizeRequestPath(packet.path);
    const headers = { Accept: "application/json" };
    if (packet.token != null) {
      const token = String(packet.token);
      if (!/^[A-Za-z0-9_-]{32,128}$/.test(token)) throw new Error("好友服务凭证无效");
      headers.Authorization = `Bearer ${token}`;
    }
    let body;
    if (packet.body !== undefined) {
      body = JSON.stringify(packet.body);
      if (byteLength(body) > MAX_REQUEST_BYTES) throw new Error("好友服务请求内容过大");
      headers["Content-Type"] = "application/json";
    }
    const timeout = AbortSignal.timeout(this.timeoutMs);
    const combined = AbortSignal.any([signal, timeout]);
    const response = await this.fetchImpl(baseUrl + path, { method, headers, body, redirect: "error", cache: "no-store", signal: combined });
    const declared = Number(response.headers?.get?.("content-length") ?? 0);
    if (declared > MAX_RESPONSE_BYTES) throw new Error("好友服务响应内容过大");
    const text = await response.text();
    if (byteLength(text) > MAX_RESPONSE_BYTES) throw new Error("好友服务响应内容过大");
    let parsed = {};
    if (text) {
      try { parsed = JSON.parse(text); } catch { throw new Error("好友服务响应格式无效"); }
    }
    return { status: response.status, body: parsed };
  }

  async detach(targetId) {
    const entry = this.targets.get(targetId);
    if (!entry) return false;
    this.targets.delete(targetId);
    entry.unsubscribe?.();
    for (const controller of entry.inflight.values()) controller.abort();
    entry.inflight.clear();
    if (entry.session.isOpen()) {
      try {
        await entry.session.evaluate(`(() => {
          const pending = globalThis.__codexThemeManagerSocialPending;
          if (pending instanceof Map) for (const item of pending.values()) item.reject(new Error("宠物好友桥接已停止"));
          delete globalThis.__codexThemeManagerSocialPending;
          delete globalThis.${REQUEST_NAME};
          delete globalThis.${RESPONSE_NAME};
          return true;
        })()`);
        await entry.session.send("Runtime.removeBinding", { name: BINDING_NAME });
      } catch {}
    }
    entry.session.close();
    return true;
  }

  status() {
    return {
      attachedTargets: this.targets.size,
      targets: [...this.targets.values()].map((entry) => ({ targetId: entry.targetId, health: entry.health ?? null })),
    };
  }

  close() {
    for (const targetId of [...this.targets.keys()]) void this.detach(targetId);
  }
}
