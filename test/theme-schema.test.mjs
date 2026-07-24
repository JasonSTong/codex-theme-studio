import test from "node:test";
import assert from "node:assert/strict";

import { defaultPetProfile, defaultThemeDraft, slug, validatePetProfile, validateTheme } from "../src/theme-schema.mjs";

test("normalizes a minimal theme with deterministic defaults", () => {
  const theme = validateTheme({ schemaVersion: 1, id: "quiet-orbit", name: " Quiet Orbit ", hero: null });
  assert.equal(theme.name, "Quiet Orbit");
  assert.equal(theme.palette.accent, "#72E2C6");
  assert.equal(theme.material.blur, 18);
  assert.equal(theme.composition.scale, "cover");
  assert.equal(theme.copy.headline, "今天想构建什么？");
  assert.deepEqual(theme.welcome, {
    placement: "native", positionX: 50, positionY: 22, alignment: "center",
    visibility: { icon: true, copy: true, cardsModule: true, cards: [true, true, true, true] },
    modules: {
      icon: { offsetX: 0, offsetY: 0 }, copy: { offsetX: 0, offsetY: 0 }, cards: { offsetX: 0, offsetY: 0 },
    },
    cardModules: Array.from({ length: 4 }, () => ({ offsetX: 0, offsetY: 0 })),
    cardLabels: null,
    cardIcons: ["native", "native", "native", "native"],
  });
  assert.deepEqual(theme.sidebar, {
    visible: true,
    brand: "Codex",
    visibility: { newTask: true, scheduled: true, plugins: true, sites: true, pullRequests: true, chat: true },
    actions: {
      newTask: { label: null, icon: "native" }, scheduled: { label: null, icon: "native" },
      plugins: { label: null, icon: "native" }, sites: { label: null, icon: "native" },
      pullRequests: { label: null, icon: "native" }, chat: { label: null, icon: "native" },
    },
  });
  assert.deepEqual(theme.composer, { style: "glass", glowIntensity: 0.7, imageOpacity: 0.28 });
  assert.deepEqual(theme.shell, {
    preset: "native", title: "Codex", topbar: { visible: false },
    petDock: { visible: false, width: 20, title: "Codex 宠物", placeholder: "将 Codex 宠物拖到这里" },
    statusbar: { visible: false, text: "Codex 已就绪" },
  });
  assert.equal(theme.pet.enabled, false);
  assert.equal(theme.pet.preset, "native");
  assert.equal(theme.pet.name, "Codex 小伙伴");
  assert.equal(theme.pet.buddy.enabled, false);
  assert.equal(theme.pet.buddy.preset, "native");
  assert.equal(theme.pet.buddy.name, "访客小伙伴");
  assert.deepEqual(theme.pet.interaction, { enabled: true, speech: "碰个面，继续开工。" });
  assert.deepEqual(theme.pet.care, { enabled: true, showStatus: true, dailyGoal: 4 });
  assert.deepEqual(theme.pet.social, { enabled: false, serviceUrl: "https://pet.unreal.ink" });
  assert.equal(validateTheme({ schemaVersion: 1, id: "ipv6", name: "IPv6", pet: { social: { serviceUrl: "http://[::1]:43128" } } }).pet.social.serviceUrl, "http://[::1]:43128");
  assert.equal(theme.surfaces.chrome, "#2E82E6");
  assert.deepEqual(theme.typography, { ui: "system", code: "system-mono", scale: 1 });
  assert.deepEqual(theme.widgets, []);
});

test("keeps the standalone pet profile master switch consistent with enabled modules", () => {
  assert.equal(defaultPetProfile().enabled, true);
  assert.equal(validatePetProfile({ enabled: false, care: { enabled: true } }).enabled, true);
  assert.equal(validatePetProfile({ enabled: false, care: { enabled: false } }).enabled, false);
});

test("rejects untrusted theme fields that could escape the deterministic renderer", () => {
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "Bad ID", name: "x" }), /主题 ID/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", hero: "../x.png" }), /hero/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", palette: { accent: "red" } }), /六位/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", material: { blur: 200 } }), /0 到 36/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", copy: { headline: "" } }), /1 到 80/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", welcome: { positionX: 101 } }), /0 到 100/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", welcome: { alignment: "middle" } }), /left、center 或 right/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", welcome: { visibility: { icon: "yes" } } }), /布尔值/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", welcome: { visibility: { cards: [true, true, true, true, true] } } }), /0 到 4/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", welcome: { modules: { icon: { offsetX: 101 } } } }), /-100 到 100/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", welcome: { visibility: { cards: [true] }, cardLabels: ["a", "b"] } }), /数量必须/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", welcome: { cardIcons: ["unsafe", "native", "native", "native"] } }), /受支持/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", sidebar: { brand: "" } }), /1 到 24/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", sidebar: { visibility: { plugins: "yes" } } }), /布尔值/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", sidebar: { actions: { plugins: { icon: "unsafe" } } } }), /受支持/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", composer: { style: "neon" } }), /受支持/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", composer: { imageOpacity: 1 } }), /0 到 0.8/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", shell: { preset: "windows-xp" } }), /受支持/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", shell: { petDock: { width: 50 } } }), /14 到 30/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", pet: { buddy: { scale: 2 } } }), /0.35 到 1.25/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", pet: { interaction: { speech: "" } } }), /1 到 80/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", pet: { care: { dailyGoal: 13 } } }), /1 到 12/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", pet: { care: { showStatus: "yes" } } }), /布尔值/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", pet: { social: { enabled: "yes" } } }), /布尔值/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", pet: { social: { serviceUrl: "http:\/\/example.com" } } }), /HTTPS/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", pet: { social: { serviceUrl: "https:\/\/example.com\/api?token=secret" } } }), /参数/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", pet: { social: { serviceUrl: "https:\/\/example.com\/api%2Fprivate" } } }), /安全路径段/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", surfaces: { chrome: "blue" } }), /六位/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", typography: { ui: "comic-sans" } }), /受支持/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", widgets: [{ id: "../bad", image: "x.png" }] }), /组件 ID/);
  assert.throws(() => validateTheme({ schemaVersion: 1, id: "safe", name: "x", widgets: [{ id: "logo", image: "../x.png" }] }), /主题目录/);
  assert.throws(() => validateTheme({ schemaVersion: 2, id: "safe", name: "x" }), /Schema/);
});

test("accepts variable cards and typed sidebar and composer customization", () => {
  const theme = validateTheme({
    schemaVersion: 1,
    id: "custom-ui",
    name: "Custom UI",
    welcome: {
      visibility: { cards: [true, false] },
      cardLabels: ["分析项目", "编写测试"],
      cardIcons: ["search", "terminal"],
      cardModules: [{ offsetX: 2, offsetY: 3 }, { offsetX: -4, offsetY: 5 }],
    },
    sidebar: { actions: { plugins: { label: "扩展", icon: "sparkles" } } },
    composer: { style: "glow", glowIntensity: 1, imageOpacity: 0.4 },
    responsive: { compactWidth: 1080, shortHeight: 680, decorationScale: 0.76, hideBackgroundWidgets: true },
    rightSidebar: { enabled: true, width: 24, title: "灵感工具坞", opacity: 0.86, utilities: { terminal: false } },
    shell: {
      preset: "classic-blue", title: "Codex 2007", topbar: { visible: true },
      petDock: { visible: true, width: 22, title: "伙伴", placeholder: "拖到这里" },
      statusbar: { visible: true, text: "已就绪" },
    },
    surfaces: { chrome: "#2676D9", code: "#F0F7FF" },
    typography: { ui: "classic", code: "classic-mono", scale: 0.95 },
    pet: {
      enabled: true, preset: "pixel-tanjiro", name: "主宠", image: "pet-primary.webp", scale: 0.8, position: "bottom", motion: "float", speech: "开工",
      buddy: { enabled: true, preset: "pixel-frieren", name: "伙伴", image: "pet-buddy.webp", scale: 0.7, position: "center", motion: "breathe", speech: "我来了" },
      interaction: { enabled: true, speech: "一起开工" },
      care: { enabled: true, showStatus: false, dailyGoal: 6 },
      social: { enabled: true, serviceUrl: "https://friends.example.com" },
    },
    widgets: [
      { id: "brand-logo", name: "Logo", image: "widget-brand-logo.webp", attachment: "composer-frame", anchor: "composer", depth: "foreground", blur: 2, parallax: 0.4, positionX: 12, positionY: 20, width: 16, opacity: 0.8, fit: "contain", rotation: 15 },
      { id: "vertical-copy", type: "text", name: "Vertical", text: "纵向文字", orientation: "vertical", rotation: -12, positionX: 50, positionY: 20, width: 18, opacity: 1, fit: "contain" },
    ],
  });
  assert.deepEqual(theme.welcome.visibility.cards, [true, false]);
  assert.deepEqual(theme.welcome.cardIcons, ["search", "terminal"]);
  assert.deepEqual(theme.sidebar.actions.plugins, { label: "扩展", icon: "sparkles" });
  assert.equal(theme.composer.style, "glow");
  assert.equal(theme.shell.preset, "classic-blue");
  assert.equal(theme.shell.petDock.width, 22);
  assert.deepEqual(theme.responsive, { compactWidth: 1080, shortHeight: 680, decorationScale: 0.76, hideBackgroundWidgets: true });
  assert.equal(theme.rightSidebar.title, "灵感工具坞");
  assert.equal(theme.rightSidebar.utilities.terminal, false);
  assert.equal(theme.surfaces.chrome, "#2676D9");
  assert.deepEqual(theme.typography, { ui: "classic", code: "classic-mono", scale: 0.95 });
  assert.equal(theme.pet.image, "pet-primary.webp");
  assert.equal(theme.pet.preset, "pixel-tanjiro");
  assert.equal(theme.pet.buddy.image, "pet-buddy.webp");
  assert.equal(theme.pet.buddy.preset, "pixel-frieren");
  assert.equal(theme.pet.interaction.speech, "一起开工");
  assert.deepEqual(theme.pet.care, { enabled: true, showStatus: false, dailyGoal: 6 });
  assert.deepEqual(theme.pet.social, { enabled: true, serviceUrl: "https://friends.example.com" });
  assert.equal(theme.widgets[0].positionX, 12);
  assert.equal(theme.widgets[0].type, "image");
  assert.equal(theme.widgets[0].rotation, 15);
  assert.equal(theme.widgets[0].attachment, "composer-frame");
  assert.equal(theme.widgets[0].anchor, "composer");
  assert.equal(theme.widgets[0].depth, "foreground");
  assert.equal(theme.widgets[0].parallax, 0.4);
  assert.equal(theme.widgets[1].image, null);
  assert.equal(theme.widgets[1].orientation, "vertical");
  assert.equal(theme.widgets[1].attachment, "free");
  assert.deepEqual(theme.welcome.cardModules[1], { offsetX: -4, offsetY: 5 });
});

test("accepts a safe HTTPS companion service path prefix", () => {
  const theme = validateTheme({
    schemaVersion: 1,
    id: "safe-path",
    name: "Safe path",
    pet: { social: { enabled: true, serviceUrl: "https://coding.example.com/codex-companion/" } },
  });
  assert.deepEqual(theme.pet.social, {
    enabled: true,
    serviceUrl: "https://coding.example.com/codex-companion",
  });
});

test("generates safe slugs and independent drafts", () => {
  assert.equal(slug("Hello, Theme!"), "hello-theme");
  assert.equal(slug("主题"), "custom-theme");
  const first = defaultThemeDraft();
  const second = defaultThemeDraft();
  first.palette.accent = "#000000";
  assert.notEqual(first.palette.accent, second.palette.accent);
});
