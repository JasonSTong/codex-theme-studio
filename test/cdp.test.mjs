import test from "node:test";
import assert from "node:assert/strict";

import { filterCodexTargets } from "../src/codex/cdp.mjs";

test("only accepts main app pages on IPv4 loopback sockets", () => {
  const targets = filterCodexTargets([
    { id: "b", type: "page", url: "app://main", webSocketDebuggerUrl: "ws://127.0.0.1:9341/devtools/page/b" },
    { id: "a", type: "page", url: "app://main", webSocketDebuggerUrl: "ws://127.0.0.1:9341/devtools/page/a" },
    { id: "pet", type: "page", url: "app://avatar-overlay", webSocketDebuggerUrl: "ws://127.0.0.1:9341/devtools/page/pet" },
    { id: "web", type: "page", url: "https://example.com", webSocketDebuggerUrl: "ws://127.0.0.1:9341/devtools/page/web" },
    { id: "remote", type: "page", url: "app://main", webSocketDebuggerUrl: "ws://192.168.1.5:9341/devtools/page/x" },
  ]);
  assert.deepEqual(targets.map((target) => target.id), ["a", "b"]);
});
