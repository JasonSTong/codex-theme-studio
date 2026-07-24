import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { DiagnosticLog } from "../src/diagnostic-log.mjs";

test("writes structured diagnostics and rotates bounded logs", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "ctm-diagnostics-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const path = join(root, "diagnostics.log");
  const log = new DiagnosticLog(path, { maxBytes: 120 });

  await log.write("theme.apply.started", { themeId: "quiet" });
  const first = JSON.parse((await readFile(path, "utf8")).trim());
  assert.equal(first.event, "theme.apply.started");
  assert.equal(first.themeId, "quiet");

  await log.write("theme.apply.completed", { themeId: "quiet", note: "x".repeat(90) });
  assert.match(await readFile(`${path}.1`, "utf8"), /theme\.apply\.started/);
  assert.match(await readFile(path, "utf8"), /theme\.apply\.completed/);
});
