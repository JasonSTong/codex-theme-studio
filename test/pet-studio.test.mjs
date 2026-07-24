import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const app = await readFile(new URL("../src/web/app.js", import.meta.url), "utf8");
const html = await readFile(new URL("../src/web/index.html", import.meta.url), "utf8");
const css = await readFile(new URL("../src/web/styles.css", import.meta.url), "utf8");

test("presents the buddy slot as a configurable visit flow", () => {
  assert.match(html, /串门访客/);
  assert.match(html, /允许访客串门/);
  assert.match(html, /buddy-pet-preset/);
  assert.match(html, /官方伙伴预设/);
  assert.match(html, /自定义图片…/);
  assert.match(app, /previewVisitorPresent/);
  assert.match(app, /previewVisitStatus/);
  assert.match(app, /chooseBuddyPetStyle/);
  assert.match(app, /data-studio-friend-action="visit"/);
  assert.match(app, /data-studio-friend-action="send"/);
  assert.match(css, /studio-pet-arrive/);
  assert.match(css, /studio-pet-depart/);
});

test("exposes remote friend service configuration without storing a device token", () => {
  assert.match(html, /好友服务/);
  assert.match(html, /pet-social-enabled/);
  assert.match(html, /pet-social-service-url/);
  assert.match(html, /测试连接/);
  assert.match(app, /normalizeSocialServiceUrl/);
  assert.match(app, /\/health/);
  assert.match(html, /设备令牌不会写入主题/);
  assert.doesNotMatch(html, /device-token|Bearer/);
});

test("does not expose a pet power-saving mode", () => {
  assert.doesNotMatch(app, /previewPetMuted|预览省电|省电模式/);
  assert.doesNotMatch(html, /省电模式|预览省电/);
  assert.doesNotMatch(css, /data-pet-muted/);
});

test("configures and previews local pet growth without replacing the native pet", () => {
  assert.match(html, /启用宠物增强/);
  assert.match(html, /陪伴成长/);
  assert.match(html, /pet-care-enabled/);
  assert.match(html, /pet-care-show-status/);
  assert.match(html, /pet-care-daily-goal/);
  assert.match(html, /data-pet-care-preview="feed"/);
  assert.match(app, /petCarePreview/);
  assert.match(app, /runPetCarePreview/);
  assert.match(css, /pet-care-preview-metrics/);
});

test("offers selectable pixel pet identities for outgoing visits", () => {
  assert.match(html, /我的宠物外观/);
  assert.match(html, /本机与好友串门时显示/);
  assert.match(html, /data-pet-style="native"/);
  assert.match(html, /data-pet-style="pixel-tanjiro"/);
  assert.match(html, /data-pet-style="pixel-nezuko"/);
  assert.match(html, /data-pet-style="pixel-frieren"/);
  assert.match(html, /data-pet-style="pixel-anya"/);
  assert.match(html, /data-pet-style="pixel-turbo-granny"/);
  assert.match(html, /data-pet-style="pixel-tachikoma"/);
  assert.match(html, /data-pet-style="pixel-han-li"/);
  assert.match(html, /data-pet-style="pixel-igris"/);
  assert.match(html, /assets\/pets\/pixel-cyber-cat\.png/);
  assert.match(app, /PET_STYLE_PRESETS/);
  assert.match(app, /choosePetStyle/);
  assert.match(app, /petProfile\.preset = "custom"/);
  assert.match(css, /image-rendering: pixelated/);
});
