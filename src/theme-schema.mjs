import { extname } from "node:path";

import { THEME_SCHEMA_VERSION } from "./config.mjs";

const THEME_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX = /^#[0-9a-f]{6}$/i;
const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp"]);
const SCALE_VALUES = new Set(["cover", "contain"]);
const WELCOME_PLACEMENTS = new Set(["native", "custom"]);
const WELCOME_ALIGNMENTS = new Set(["left", "center", "right"]);
const CARD_ICONS = new Set(["native", "search", "sparkles", "review", "wrench", "terminal", "bolt", "book"]);
const SIDEBAR_ICONS = new Set(["native", "plus", "calendar", "plugins", "sites", "pull-request", "chat", "terminal", "folder", "search", "sparkles"]);
const COMPOSER_STYLES = new Set(["glass", "glow", "image"]);
const SHELL_PRESETS = new Set(["native", "classic-blue"]);
const UI_FONTS = new Set(["system", "classic", "rounded"]);
const CODE_FONTS = new Set(["system-mono", "classic-mono"]);
const WIDGET_FITS = new Set(["contain", "cover"]);
const WIDGET_TYPES = new Set(["image", "text"]);
const WIDGET_ORIENTATIONS = new Set(["horizontal", "vertical"]);
const WIDGET_ATTACHMENTS = new Set(["free", "composer-frame", "composer-cover"]);
const WIDGET_ANCHORS = new Set(["main", "welcome", "cards", "composer"]);
const WIDGET_DEPTHS = new Set(["background", "content", "foreground"]);
const PET_MOTIONS = new Set(["none", "float", "breathe"]);
const PET_POSITIONS = new Set(["top", "center", "bottom"]);
const SIDEBAR_ACTION_KEYS = ["newTask", "scheduled", "plugins", "sites", "pullRequests", "chat"];
const RIGHT_SIDEBAR_UTILITY_KEYS = ["files", "tasks", "browser", "terminal"];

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
      cardsModule: true,
      cards: [true, true, true, true],
    },
    modules: {
      icon: { offsetX: 0, offsetY: 0 },
      copy: { offsetX: 0, offsetY: 0 },
      cards: { offsetX: 0, offsetY: 0 },
    },
    cardModules: Array.from({ length: 4 }, () => ({ offsetX: 0, offsetY: 0 })),
    cardLabels: null,
    cardIcons: ["native", "native", "native", "native"],
  },
  sidebar: {
    visible: true,
    brand: "Codex",
    visibility: {
      newTask: true,
      scheduled: true,
      plugins: true,
      sites: true,
      pullRequests: true,
      chat: true,
    },
    actions: Object.fromEntries(SIDEBAR_ACTION_KEYS.map((key) => [key, { label: null, icon: "native" }])),
  },
  composer: {
    style: "glass",
    glowIntensity: 0.7,
    imageOpacity: 0.28,
  },
  shell: {
    preset: "native",
    title: "Codex",
    topbar: { visible: false },
    petDock: {
      visible: false,
      width: 20,
      title: "Codex 宠物",
      placeholder: "将 Codex 宠物拖到这里",
    },
    statusbar: { visible: false, text: "Codex 已就绪" },
  },
  responsive: {
    compactWidth: 1120,
    shortHeight: 720,
    decorationScale: 0.82,
    hideBackgroundWidgets: false,
  },
  rightSidebar: {
    enabled: false,
    width: 22,
    title: "主题工具坞",
    opacity: 0.9,
    utilities: Object.fromEntries(RIGHT_SIDEBAR_UTILITY_KEYS.map((key) => [key, true])),
  },
  pet: {
    enabled: false,
    preset: "native",
    name: "Codex 小伙伴",
    image: null,
    scale: 0.82,
    position: "bottom",
    motion: "float",
    speech: "今天也一起把事情做好。",
    buddy: {
      enabled: false,
      preset: "native",
      name: "访客小伙伴",
      image: null,
      scale: 0.74,
      position: "center",
      motion: "breathe",
      speech: "我来串门啦。",
    },
    interaction: {
      enabled: true,
      speech: "碰个面，继续开工。",
    },
    care: {
      enabled: true,
      showStatus: true,
      dailyGoal: 4,
    },
    social: {
      enabled: false,
      serviceUrl: "https://pet.unreal.ink",
    },
  },
  surfaces: {
    chrome: "#2E82E6",
    chromeHighlight: "#EAF6FF",
    panel: "#EDF7FF",
    panelAlt: "#DCEEFF",
    border: "#72A8D8",
    code: "#F4FAFF",
    inlineCode: "#DDEEFF",
  },
  typography: {
    ui: "system",
    code: "system-mono",
    scale: 1,
  },
  widgets: [],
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
  if (!Array.isArray(result) || result.length > 4 || result.some((item) => typeof item !== "boolean")) {
    throw new TypeError("welcome.visibility.cards 必须包含 0 到 4 个布尔值");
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
  if (!Array.isArray(value) || value.length > 4) throw new TypeError("welcome.cardLabels 必须包含 0 到 4 段文字");
  return value.map((item, index) => copyText(item, `welcome.cardLabels[${index}]`, "", 80));
}

function enumValue(value, label, fallback, allowed) {
  const result = value ?? fallback;
  if (!allowed.has(result)) throw new TypeError(`${label} 不是受支持的值`);
  return result;
}

function cardIcons(value, count) {
  const result = value ?? defaults.welcome.cardIcons.slice(0, count);
  if (!Array.isArray(result) || result.length !== count) {
    throw new TypeError("welcome.cardIcons 数量必须与快捷卡片一致");
  }
  return result.map((item, index) => enumValue(item, `welcome.cardIcons[${index}]`, "native", CARD_ICONS));
}

function optionalCopyText(value, label, max) {
  if (value == null) return null;
  return copyText(value, label, "", max);
}

function sidebarAction(value, key) {
  const action = value == null ? {} : record(value, `sidebar.actions.${key}`);
  return {
    label: optionalCopyText(action.label, `sidebar.actions.${key}.label`, 24),
    icon: enumValue(action.icon, `sidebar.actions.${key}.icon`, "native", SIDEBAR_ICONS),
  };
}

function imageFile(value, label) {
  if (typeof value !== "string" || value.includes("/") || value.includes("\\") || value.includes("..")) {
    throw new TypeError(`${label} 必须是主题目录内的图片文件名`);
  }
  if (!IMAGE_EXTENSIONS.has(extname(value).toLowerCase())) {
    throw new TypeError(`${label} 仅支持 PNG、JPEG 和 WebP`);
  }
  return value;
}

function petUnit(value, label, fallback) {
  const pet = value == null ? {} : record(value, label);
  return {
    enabled: boolean(pet.enabled, `${label}.enabled`, fallback.enabled),
    name: copyText(pet.name, `${label}.name`, fallback.name, 32),
    image: pet.image == null ? null : imageFile(pet.image, `${label}.image`),
    scale: number(pet.scale, `${label}.scale`, fallback.scale, 0.35, 1.25),
    position: enumValue(pet.position, `${label}.position`, fallback.position, PET_POSITIONS),
    motion: enumValue(pet.motion, `${label}.motion`, fallback.motion, PET_MOTIONS),
    speech: copyText(pet.speech, `${label}.speech`, fallback.speech, 80),
  };
}

function socialServiceUrl(value, fallback) {
  const raw = copyText(value, "pet.social.serviceUrl", fallback, 200);
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new TypeError("pet.social.serviceUrl 必须是有效的网址");
  }
  const path = url.pathname.replace(/\/+$/, "");
  if (url.username || url.password || url.search || url.hash) {
    throw new TypeError("pet.social.serviceUrl 不能包含凭证、参数或 fragment");
  }
  if (path && !/^\/(?:[A-Za-z0-9._~-]+\/?)*$/.test(path)) {
    throw new TypeError("pet.social.serviceUrl 路径只能包含安全路径段");
  }
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && local)) {
    throw new TypeError("好友服务公网地址必须使用 HTTPS");
  }
  return url.origin + path;
}

export function defaultPetProfile() {
  const pet = structuredClone(defaults.pet);
  pet.enabled = Boolean(pet.enabled || pet.buddy.enabled || pet.care.enabled || pet.social.enabled);
  return pet;
}

export function validatePetProfile(input = {}) {
  const pet = record(input, "pet");
  const interaction = pet.interaction == null ? {} : record(pet.interaction, "pet.interaction");
  const care = pet.care == null ? {} : record(pet.care, "pet.care");
  const social = pet.social == null ? {} : record(pet.social, "pet.social");
  const normalized = {
    ...petUnit(pet, "pet", defaults.pet),
    preset: copyText(pet.preset, "pet.preset", defaults.pet.preset, 32),
    buddy: {
      ...petUnit(pet.buddy, "pet.buddy", defaults.pet.buddy),
      preset: copyText(pet.buddy?.preset, "pet.buddy.preset", defaults.pet.buddy.preset, 32),
    },
    interaction: {
      enabled: boolean(interaction.enabled, "pet.interaction.enabled", defaults.pet.interaction.enabled),
      speech: copyText(interaction.speech, "pet.interaction.speech", defaults.pet.interaction.speech, 80),
    },
    care: {
      enabled: boolean(care.enabled, "pet.care.enabled", defaults.pet.care.enabled),
      showStatus: boolean(care.showStatus, "pet.care.showStatus", defaults.pet.care.showStatus),
      dailyGoal: number(care.dailyGoal, "pet.care.dailyGoal", defaults.pet.care.dailyGoal, 1, 12),
    },
    social: {
      enabled: boolean(social.enabled, "pet.social.enabled", defaults.pet.social.enabled),
      serviceUrl: socialServiceUrl(social.serviceUrl, defaults.pet.social.serviceUrl),
    },
  };
  normalized.enabled = Boolean(normalized.enabled || normalized.buddy.enabled || normalized.care.enabled || normalized.social.enabled);
  return normalized;
}

function widgets(value) {
  const result = value ?? defaults.widgets;
  if (!Array.isArray(result) || result.length > 8) throw new TypeError("widgets 必须包含 0 到 8 个组件");
  const ids = new Set();
  return result.map((raw, index) => {
    const widget = record(raw, `widgets[${index}]`);
    const id = text(widget.id, `widgets[${index}].id`, { max: 48 });
    if (!THEME_ID.test(id) || ids.has(id)) throw new TypeError("组件 ID 必须唯一且只能包含小写字母、数字和连字符");
    ids.add(id);
    const type = enumValue(widget.type, `widgets[${index}].type`, "image", WIDGET_TYPES);
    return {
      id,
      type,
      name: copyText(widget.name, `widgets[${index}].name`, type === "text" ? `文本 ${index + 1}` : `图片 ${index + 1}`, 48),
      image: type === "image" ? imageFile(widget.image, `widgets[${index}].image`) : null,
      text: type === "text" ? copyText(widget.text, `widgets[${index}].text`, "输入文字", 140) : null,
      orientation: enumValue(widget.orientation, `widgets[${index}].orientation`, "horizontal", WIDGET_ORIENTATIONS),
      attachment: type === "image"
        ? enumValue(widget.attachment, `widgets[${index}].attachment`, "free", WIDGET_ATTACHMENTS)
        : "free",
      anchor: enumValue(widget.anchor, `widgets[${index}].anchor`, "main", WIDGET_ANCHORS),
      depth: enumValue(widget.depth, `widgets[${index}].depth`, "content", WIDGET_DEPTHS),
      blur: number(widget.blur, `widgets[${index}].blur`, 0, 0, 24),
      parallax: number(widget.parallax, `widgets[${index}].parallax`, 0, 0, 1),
      rotation: number(widget.rotation, `widgets[${index}].rotation`, 0, -180, 180),
      positionX: number(widget.positionX, `widgets[${index}].positionX`, 40, 0, 100),
      positionY: number(widget.positionY, `widgets[${index}].positionY`, 28, 0, 100),
      width: number(widget.width, `widgets[${index}].width`, 18, 2, 80),
      opacity: number(widget.opacity, `widgets[${index}].opacity`, 1, 0.05, 1),
      fit: enumValue(widget.fit, `widgets[${index}].fit`, "contain", WIDGET_FITS),
    };
  });
}

function hero(value) {
  if (value === null || value === undefined || value === "") return null;
  return imageFile(value, "hero");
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
  const sidebarActions = sidebar.actions == null ? {} : record(sidebar.actions, "sidebar.actions");
  const composer = value.composer == null ? {} : record(value.composer, "composer");
  const shell = value.shell == null ? {} : record(value.shell, "shell");
  const shellTopbar = shell.topbar == null ? {} : record(shell.topbar, "shell.topbar");
  const shellPetDock = shell.petDock == null ? {} : record(shell.petDock, "shell.petDock");
  const shellStatusbar = shell.statusbar == null ? {} : record(shell.statusbar, "shell.statusbar");
  const responsive = value.responsive == null ? {} : record(value.responsive, "responsive");
  const rightSidebar = value.rightSidebar == null ? {} : record(value.rightSidebar, "rightSidebar");
  const rightSidebarUtilities = rightSidebar.utilities == null ? {} : record(rightSidebar.utilities, "rightSidebar.utilities");
  const pet = value.pet == null ? {} : record(value.pet, "pet");
  const petInteraction = pet.interaction == null ? {} : record(pet.interaction, "pet.interaction");
  const petCare = pet.care == null ? {} : record(pet.care, "pet.care");
  const petSocial = pet.social == null ? {} : record(pet.social, "pet.social");
  const surfaces = value.surfaces == null ? {} : record(value.surfaces, "surfaces");
  const typography = value.typography == null ? {} : record(value.typography, "typography");
  const scale = composition.scale ?? defaults.composition.scale;
  if (!SCALE_VALUES.has(scale)) throw new TypeError("composition.scale 只能是 cover 或 contain");
  const welcomePlacement = welcome.placement ?? defaults.welcome.placement;
  if (!WELCOME_PLACEMENTS.has(welcomePlacement)) throw new TypeError("welcome.placement 只能是 native 或 custom");
  const welcomeAlignment = welcome.alignment ?? defaults.welcome.alignment;
  if (!WELCOME_ALIGNMENTS.has(welcomeAlignment)) throw new TypeError("welcome.alignment 只能是 left、center 或 right");
  const visibilityCards = cardVisibility(welcomeVisibility.cards, defaults.welcome.visibility.cards);
  const labels = cardLabels(welcome.cardLabels);
  const cardCount = labels?.length ?? visibilityCards.length;
  if (labels && labels.length !== visibilityCards.length) {
    throw new TypeError("welcome.cardLabels 数量必须与 welcome.visibility.cards 一致");
  }
  if (welcome.cardModules != null && (!Array.isArray(welcome.cardModules) || welcome.cardModules.length !== cardCount)) {
    throw new TypeError("welcome.cardModules 数量必须与快捷卡片一致");
  }
  const composerStyle = enumValue(composer.style, "composer.style", defaults.composer.style, COMPOSER_STYLES);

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
        cardsModule: boolean(welcomeVisibility.cardsModule, "welcome.visibility.cardsModule", defaults.welcome.visibility.cardsModule),
        cards: visibilityCards,
      },
      modules: {
        icon: moduleOffset(welcomeModules.icon, "welcome.modules.icon", defaults.welcome.modules.icon),
        copy: moduleOffset(welcomeModules.copy, "welcome.modules.copy", defaults.welcome.modules.copy),
        cards: moduleOffset(welcomeModules.cards, "welcome.modules.cards", defaults.welcome.modules.cards),
      },
      cardModules: Array.from({ length: cardCount }, (_, index) => moduleOffset(
        welcome.cardModules?.[index],
        `welcome.cardModules[${index}]`,
        { offsetX: 0, offsetY: 0 },
      )),
      cardLabels: labels,
      cardIcons: cardIcons(welcome.cardIcons, cardCount),
    },
    sidebar: {
      visible: boolean(sidebar.visible, "sidebar.visible", defaults.sidebar.visible),
      brand: copyText(sidebar.brand, "sidebar.brand", defaults.sidebar.brand, 24),
      visibility: {
        newTask: boolean(sidebarVisibility.newTask, "sidebar.visibility.newTask", defaults.sidebar.visibility.newTask),
        scheduled: boolean(sidebarVisibility.scheduled, "sidebar.visibility.scheduled", defaults.sidebar.visibility.scheduled),
        plugins: boolean(sidebarVisibility.plugins, "sidebar.visibility.plugins", defaults.sidebar.visibility.plugins),
        sites: boolean(sidebarVisibility.sites, "sidebar.visibility.sites", defaults.sidebar.visibility.sites),
        pullRequests: boolean(sidebarVisibility.pullRequests, "sidebar.visibility.pullRequests", defaults.sidebar.visibility.pullRequests),
        chat: boolean(sidebarVisibility.chat, "sidebar.visibility.chat", defaults.sidebar.visibility.chat),
      },
      actions: Object.fromEntries(SIDEBAR_ACTION_KEYS.map((key) => [key, sidebarAction(sidebarActions[key], key)])),
    },
    composer: {
      style: composerStyle,
      glowIntensity: number(composer.glowIntensity, "composer.glowIntensity", defaults.composer.glowIntensity, 0, 1),
      imageOpacity: number(composer.imageOpacity, "composer.imageOpacity", defaults.composer.imageOpacity, 0, 0.8),
    },
    shell: {
      preset: enumValue(shell.preset, "shell.preset", defaults.shell.preset, SHELL_PRESETS),
      title: copyText(shell.title, "shell.title", defaults.shell.title, 48),
      topbar: {
        visible: boolean(shellTopbar.visible, "shell.topbar.visible", defaults.shell.topbar.visible),
      },
      petDock: {
        visible: boolean(shellPetDock.visible, "shell.petDock.visible", defaults.shell.petDock.visible),
        width: number(shellPetDock.width, "shell.petDock.width", defaults.shell.petDock.width, 14, 30),
        title: copyText(shellPetDock.title, "shell.petDock.title", defaults.shell.petDock.title, 32),
        placeholder: copyText(shellPetDock.placeholder, "shell.petDock.placeholder", defaults.shell.petDock.placeholder, 56),
      },
      statusbar: {
        visible: boolean(shellStatusbar.visible, "shell.statusbar.visible", defaults.shell.statusbar.visible),
        text: copyText(shellStatusbar.text, "shell.statusbar.text", defaults.shell.statusbar.text, 64),
      },
    },
    responsive: {
      compactWidth: number(responsive.compactWidth, "responsive.compactWidth", defaults.responsive.compactWidth, 800, 1600),
      shortHeight: number(responsive.shortHeight, "responsive.shortHeight", defaults.responsive.shortHeight, 560, 1000),
      decorationScale: number(responsive.decorationScale, "responsive.decorationScale", defaults.responsive.decorationScale, 0.5, 1),
      hideBackgroundWidgets: boolean(responsive.hideBackgroundWidgets, "responsive.hideBackgroundWidgets", defaults.responsive.hideBackgroundWidgets),
    },
    rightSidebar: {
      enabled: boolean(rightSidebar.enabled, "rightSidebar.enabled", shellPetDock.visible ?? defaults.rightSidebar.enabled),
      width: number(rightSidebar.width, "rightSidebar.width", shellPetDock.width ?? defaults.rightSidebar.width, 14, 30),
      title: copyText(rightSidebar.title, "rightSidebar.title", shellPetDock.title ?? defaults.rightSidebar.title, 32),
      opacity: number(rightSidebar.opacity, "rightSidebar.opacity", defaults.rightSidebar.opacity, 0.45, 1),
      utilities: Object.fromEntries(RIGHT_SIDEBAR_UTILITY_KEYS.map((key) => [
        key,
        boolean(rightSidebarUtilities[key], `rightSidebar.utilities.${key}`, defaults.rightSidebar.utilities[key]),
      ])),
    },
    pet: {
      ...petUnit(pet, "pet", {
        ...defaults.pet,
        enabled: shellPetDock.visible ?? defaults.pet.enabled,
        name: shellPetDock.title ?? defaults.pet.name,
        speech: shellPetDock.placeholder ?? defaults.pet.speech,
      }),
      preset: copyText(pet.preset, "pet.preset", defaults.pet.preset, 32),
      buddy: {
        ...petUnit(pet.buddy, "pet.buddy", defaults.pet.buddy),
        preset: copyText(pet.buddy?.preset, "pet.buddy.preset", defaults.pet.buddy.preset, 32),
      },
      interaction: {
        enabled: boolean(petInteraction.enabled, "pet.interaction.enabled", defaults.pet.interaction.enabled),
        speech: copyText(petInteraction.speech, "pet.interaction.speech", defaults.pet.interaction.speech, 80),
      },
      care: {
        enabled: boolean(petCare.enabled, "pet.care.enabled", defaults.pet.care.enabled),
        showStatus: boolean(petCare.showStatus, "pet.care.showStatus", defaults.pet.care.showStatus),
        dailyGoal: number(petCare.dailyGoal, "pet.care.dailyGoal", defaults.pet.care.dailyGoal, 1, 12),
      },
      social: {
        enabled: boolean(petSocial.enabled, "pet.social.enabled", defaults.pet.social.enabled),
        serviceUrl: socialServiceUrl(petSocial.serviceUrl, defaults.pet.social.serviceUrl),
      },
    },
    surfaces: {
      chrome: color(surfaces.chrome, "surfaces.chrome", defaults.surfaces.chrome),
      chromeHighlight: color(surfaces.chromeHighlight, "surfaces.chromeHighlight", defaults.surfaces.chromeHighlight),
      panel: color(surfaces.panel, "surfaces.panel", defaults.surfaces.panel),
      panelAlt: color(surfaces.panelAlt, "surfaces.panelAlt", defaults.surfaces.panelAlt),
      border: color(surfaces.border, "surfaces.border", defaults.surfaces.border),
      code: color(surfaces.code, "surfaces.code", defaults.surfaces.code),
      inlineCode: color(surfaces.inlineCode, "surfaces.inlineCode", defaults.surfaces.inlineCode),
    },
    typography: {
      ui: enumValue(typography.ui, "typography.ui", defaults.typography.ui, UI_FONTS),
      code: enumValue(typography.code, "typography.code", defaults.typography.code, CODE_FONTS),
      scale: number(typography.scale, "typography.scale", defaults.typography.scale, 0.85, 1.2),
    },
    widgets: widgets(value.widgets),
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
