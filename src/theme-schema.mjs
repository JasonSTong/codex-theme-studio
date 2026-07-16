import { extname } from "node:path";

import { THEME_SCHEMA_VERSION } from "./config.mjs";

const THEME_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX = /^#[0-9a-f]{6}$/i;
const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp"]);
const SCALE_VALUES = new Set(["cover", "contain"]);
const WELCOME_PLACEMENTS = new Set(["native", "custom"]);
const WELCOME_ALIGNMENTS = new Set(["left", "center", "right"]);

const defaults = Object.freeze({
  palette: {
    accent: "#72E2C6",
    secondary: "#8AA7FF",
    surface: "#15171C",
    text: "#F3F5F7",
  },
  material: {
    glassOpacity: 0.78,
    blur: 18,
    radius: 16,
    backdropDim: 0.24,
  },
  composition: {
    positionX: 72,
    positionY: 50,
    scale: "cover",
  },
  copy: {
    kicker: "CODING WITH CONTEXT",
    headline: "今天想构建什么？",
    subtitle: "主题定义保持简单，体验保持完整。",
  },
  welcome: {
    placement: "native",
    positionX: 50,
    positionY: 22,
    alignment: "center",
    visibility: {
      icon: true,
      copy: true,
      cards: [true, true, true, true],
    },
    modules: {
      icon: { offsetX: 0, offsetY: 0 },
      copy: { offsetX: 0, offsetY: 0 },
      cards: { offsetX: 0, offsetY: 0 },
    },
    cardLabels: null,
  },
  sidebar: {
    brand: "Codex",
    visibility: {
      newTask: true,
      scheduled: true,
      plugins: true,
      sites: true,
      pullRequests: true,
      chat: true,
    },
  },
});

function record(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError(`${label} 必须是对象`);
  }
  return value;
}

function text(value, label, { max = 80 } = {}) {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(`${label} 不能为空`);
  const result = value.trim();
  if (result.length > max) throw new TypeError(`${label} 不能超过 ${max} 个字符`);
  return result;
}

function color(value, label, fallback) {
  const result = value ?? fallback;
  if (typeof result !== "string" || !HEX.test(result)) {
    throw new TypeError(`${label} 必须是六位十六进制颜色`);
  }
  return result.toUpperCase();
}

function number(value, label, fallback, min, max) {
  const result = value ?? fallback;
  if (!Number.isFinite(result) || result < min || result > max) {
    throw new TypeError(`${label} 必须在 ${min} 到 ${max} 之间`);
  }
  return Math.round(result * 100) / 100;
}

function boolean(value, label, fallback) {
  const result = value ?? fallback;
  if (typeof result !== "boolean") throw new TypeError(`${label} 必须是布尔值`);
  return result;
}

function cardVisibility(value, fallback) {
  const result = value ?? fallback;
  if (!Array.isArray(result) || result.length !== 4 || result.some((item) => typeof item !== "boolean")) {
    throw new TypeError("welcome.visibility.cards 必须包含四个布尔值");
  }
  return [...result];
}

function moduleOffset(value, label, fallback) {
  const module = value == null ? {} : record(value, label);
  return {
    offsetX: number(module.offsetX, `${label}.offsetX`, fallback.offsetX, -100, 100),
    offsetY: number(module.offsetY, `${label}.offsetY`, fallback.offsetY, -100, 100),
  };
}

function cardLabels(value) {
  if (value == null) return null;
  if (!Array.isArray(value) || value.length !== 4) throw new TypeError("welcome.cardLabels 必须包含四段文字");
  return value.map((item, index) => copyText(item, `welcome.cardLabels[${index}]`, "", 80));
}

function hero(value) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" || value.includes("/") || value.includes("\\") || value.includes("..")) {
    throw new TypeError("hero 必须是主题目录内的图片文件名");
  }
  if (!IMAGE_EXTENSIONS.has(extname(value).toLowerCase())) {
    throw new TypeError("hero 仅支持 PNG、JPEG 和 WebP");
  }
  return value;
}

function copyText(value, label, fallback, max) {
  const result = value ?? fallback;
  if (typeof result !== "string") throw new TypeError(`${label} 必须是字符串`);
  const normalized = result.trim();
  if (!normalized || normalized.length > max) throw new TypeError(`${label} 必须为 1 到 ${max} 个字符`);
  return normalized;
}

export function validateTheme(input, { expectedId } = {}) {
  const value = record(input, "主题");
  if (value.schemaVersion !== THEME_SCHEMA_VERSION) {
    throw new TypeError(`不支持主题 Schema ${value.schemaVersion}`);
  }
  const id = text(value.id, "主题 ID", { max: 64 });
  if (!THEME_ID.test(id)) throw new TypeError("主题 ID 只能包含小写字母、数字和连字符");
  if (expectedId && id !== expectedId) throw new TypeError("主题目录与主题 ID 不一致");

  const palette = value.palette == null ? {} : record(value.palette, "palette");
  const material = value.material == null ? {} : record(value.material, "material");
  const composition = value.composition == null ? {} : record(value.composition, "composition");
  const copy = value.copy == null ? {} : record(value.copy, "copy");
  const welcome = value.welcome == null ? {} : record(value.welcome, "welcome");
  const welcomeVisibility = welcome.visibility == null ? {} : record(welcome.visibility, "welcome.visibility");
  const welcomeModules = welcome.modules == null ? {} : record(welcome.modules, "welcome.modules");
  const sidebar = value.sidebar == null ? {} : record(value.sidebar, "sidebar");
  const sidebarVisibility = sidebar.visibility == null ? {} : record(sidebar.visibility, "sidebar.visibility");
  const scale = composition.scale ?? defaults.composition.scale;
  if (!SCALE_VALUES.has(scale)) throw new TypeError("composition.scale 只能是 cover 或 contain");
  const welcomePlacement = welcome.placement ?? defaults.welcome.placement;
  if (!WELCOME_PLACEMENTS.has(welcomePlacement)) throw new TypeError("welcome.placement 只能是 native 或 custom");
  const welcomeAlignment = welcome.alignment ?? defaults.welcome.alignment;
  if (!WELCOME_ALIGNMENTS.has(welcomeAlignment)) throw new TypeError("welcome.alignment 只能是 left、center 或 right");

  return {
    schemaVersion: THEME_SCHEMA_VERSION,
    id,
    name: text(value.name, "主题名称"),
    palette: {
      accent: color(palette.accent, "palette.accent", defaults.palette.accent),
      secondary: color(palette.secondary, "palette.secondary", defaults.palette.secondary),
      surface: color(palette.surface, "palette.surface", defaults.palette.surface),
      text: color(palette.text, "palette.text", defaults.palette.text),
    },
    material: {
      glassOpacity: number(material.glassOpacity, "material.glassOpacity", defaults.material.glassOpacity, 0.35, 1),
      blur: number(material.blur, "material.blur", defaults.material.blur, 0, 36),
      radius: number(material.radius, "material.radius", defaults.material.radius, 0, 28),
      backdropDim: number(material.backdropDim, "material.backdropDim", defaults.material.backdropDim, 0, 0.75),
    },
    composition: {
      positionX: number(composition.positionX, "composition.positionX", defaults.composition.positionX, 0, 100),
      positionY: number(composition.positionY, "composition.positionY", defaults.composition.positionY, 0, 100),
      scale,
    },
    copy: {
      kicker: copyText(copy.kicker, "copy.kicker", defaults.copy.kicker, 40),
      headline: copyText(copy.headline, "copy.headline", defaults.copy.headline, 80),
      subtitle: copyText(copy.subtitle, "copy.subtitle", defaults.copy.subtitle, 140),
    },
    welcome: {
      placement: welcomePlacement,
      positionX: number(welcome.positionX, "welcome.positionX", defaults.welcome.positionX, 0, 100),
      positionY: number(welcome.positionY, "welcome.positionY", defaults.welcome.positionY, 0, 100),
      alignment: welcomeAlignment,
      visibility: {
        icon: boolean(welcomeVisibility.icon, "welcome.visibility.icon", defaults.welcome.visibility.icon),
        copy: boolean(welcomeVisibility.copy, "welcome.visibility.copy", defaults.welcome.visibility.copy),
        cards: cardVisibility(welcomeVisibility.cards, defaults.welcome.visibility.cards),
      },
      modules: {
        icon: moduleOffset(welcomeModules.icon, "welcome.modules.icon", defaults.welcome.modules.icon),
        copy: moduleOffset(welcomeModules.copy, "welcome.modules.copy", defaults.welcome.modules.copy),
        cards: moduleOffset(welcomeModules.cards, "welcome.modules.cards", defaults.welcome.modules.cards),
      },
      cardLabels: cardLabels(welcome.cardLabels),
    },
    sidebar: {
      brand: copyText(sidebar.brand, "sidebar.brand", defaults.sidebar.brand, 24),
      visibility: {
        newTask: boolean(sidebarVisibility.newTask, "sidebar.visibility.newTask", defaults.sidebar.visibility.newTask),
        scheduled: boolean(sidebarVisibility.scheduled, "sidebar.visibility.scheduled", defaults.sidebar.visibility.scheduled),
        plugins: boolean(sidebarVisibility.plugins, "sidebar.visibility.plugins", defaults.sidebar.visibility.plugins),
        sites: boolean(sidebarVisibility.sites, "sidebar.visibility.sites", defaults.sidebar.visibility.sites),
        pullRequests: boolean(sidebarVisibility.pullRequests, "sidebar.visibility.pullRequests", defaults.sidebar.visibility.pullRequests),
        chat: boolean(sidebarVisibility.chat, "sidebar.visibility.chat", defaults.sidebar.visibility.chat),
      },
    },
    hero: hero(value.hero),
  };
}

export function slug(value) {
  const result = String(value)
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return result || "custom-theme";
}

export function defaultThemeDraft() {
  return structuredClone({
    schemaVersion: THEME_SCHEMA_VERSION,
    id: "custom-theme",
    name: "未命名主题",
    ...defaults,
    hero: null,
  });
}
