import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const stylesUrl = new URL("../src/web/styles.css", import.meta.url);

test("keeps desktop panes inside the viewport with isolated scrolling", async () => {
  const css = await readFile(stylesUrl, "utf8");

  assert.match(css, /\.workspace\s*\{[^}]*grid-template-rows:\s*minmax\(0,\s*1fr\)[^}]*overflow:\s*hidden/s);
  assert.match(css, /\.library,\s*\.inspector\s*\{[^}]*min-height:\s*0/s);
  assert.match(css, /\.inspector\s*\{[^}]*overflow-y:\s*auto[^}]*overscroll-behavior-y:\s*contain/s);
  assert.match(css, /\.theme-list\s*\{[^}]*overflow-y:\s*auto[^}]*overscroll-behavior-y:\s*contain/s);
  assert.match(css, /\.theme-item-row\s*\{[^}]*flex:\s*0\s+0\s+auto/s);
});

test("restores natural document scrolling on narrow screens", async () => {
  const css = await readFile(stylesUrl, "utf8");
  const narrowScreen = css.match(/@media\s*\(max-width:\s*840px\)\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";

  assert.match(narrowScreen, /body\s*\{[^}]*height:\s*auto[^}]*overflow:\s*auto/s);
  assert.match(narrowScreen, /\.workspace\s*\{[^}]*grid-template-rows:\s*auto[^}]*overflow:\s*visible/s);
  assert.match(narrowScreen, /\.inspector\s*\{[^}]*overflow:\s*visible/s);
});

test("adapts the Studio toolbar to the center pane width", async () => {
  const css = await readFile(stylesUrl, "utf8");

  assert.match(css, /\.stage\s*\{[^}]*container-name:\s*studio-stage[^}]*container-type:\s*inline-size/s);
  assert.match(css, /@container\s+studio-stage\s*\(max-width:\s*920px\)/);
  assert.match(css, /\.stage-quick-actions\s*\{[^}]*overflow-x:\s*auto/s);
});
