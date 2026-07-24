import test from "node:test";
import assert from "node:assert/strict";

import {
  CdpSession,
  discoverNativePetTargets,
  filterCodexTargets,
  filterNativePetTargets,
} from "../src/codex/cdp.mjs";

class FakeWebSocket extends EventTarget {
  static OPEN = 1;
  static CLOSING = 2;

  constructor() {
    super();
    this.readyState = 0;
    this.sent = [];
    queueMicrotask(() => {
      this.readyState = FakeWebSocket.OPEN;
      this.dispatchEvent(new Event("open"));
    });
  }

  send(value) {
    this.sent.push(value);
  }

  close() {
    this.readyState = 3;
    this.dispatchEvent(new Event("close"));
  }
}

test("opens a CDP session without enabling the Runtime event stream", async () => {
  const session = new CdpSession("ws://127.0.0.1:9341/devtools/page/main", {
    WebSocketImpl: FakeWebSocket,
    timeoutMs: 50,
  });
  await session.open();
  assert.deepEqual(session.socket.sent, []);
  session.close();
});

test("keeps main and native pet renderers in separate target sets", () => {
  const targets = [
    {
      id: "main",
      title: "Codex",
      type: "page",
      url: "app://-/index.html",
      webSocketDebuggerUrl: "ws://127.0.0.1:9341/devtools/page/main",
    },
    {
      id: "pet",
      title: "Codex Pet",
      type: "page",
      url: "app://-/index.html?initialRoute=%2Favatar-overlay",
      webSocketDebuggerUrl: "ws://127.0.0.1:9341/devtools/page/pet",
    },
  ];

  assert.deepEqual(filterCodexTargets(targets).map((target) => target.id), ["main"]);
  assert.deepEqual(filterNativePetTargets(targets).map((target) => target.id), ["pet"]);
});

test("rejects unsafe or malformed native pet targets", () => {
  const valid = {
    id: "pet",
    type: "page",
    url: "app://-/index.html?initialRoute=%2Favatar-overlay",
    webSocketDebuggerUrl: "ws://127.0.0.1:9341/devtools/page/pet",
  };
  const rejected = [
    { ...valid, type: "worker" },
    { ...valid, url: "https://example.com/avatar-overlay" },
    { ...valid, webSocketDebuggerUrl: "ws://localhost:9341/devtools/page/pet" },
    { ...valid, webSocketDebuggerUrl: "ws://192.168.1.20:9341/devtools/page/pet" },
    { ...valid, webSocketDebuggerUrl: "not-a-url" },
    null,
  ];
  assert.deepEqual(filterNativePetTargets(rejected), []);
});

test("discovers native pet targets only from loopback CDP", async () => {
  const pet = {
    id: "pet",
    type: "page",
    url: "app://-/index.html?initialRoute=%2Favatar-overlay",
    webSocketDebuggerUrl: "ws://127.0.0.1:9341/devtools/page/pet",
  };
  const fetchImpl = async (url, options) => {
    assert.equal(url, "http://127.0.0.1:9341/json/list");
    assert.equal(options.redirect, "error");
    return { ok: true, json: async () => [pet] };
  };
  assert.deepEqual(await discoverNativePetTargets(9341, { fetchImpl }), [{
    id: "pet",
    title: "Codex Pet",
    url: pet.url,
    webSocketDebuggerUrl: pet.webSocketDebuggerUrl,
  }]);
});
