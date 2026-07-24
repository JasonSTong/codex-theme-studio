const DEFAULT_CARD_LABELS = ["探索并理解代码", "构建新功能、应用或工具", "审查代码并提出修改建议", "修复问题和失败"];
const CARD_ICON_OPTIONS = {
  native: { label: "原生", glyph: "" }, search: { label: "搜索", glyph: "⌕" }, sparkles: { label: "灵感", glyph: "✦" },
  review: { label: "审查", glyph: "✓" }, wrench: { label: "修复", glyph: "⌁" }, terminal: { label: "终端", glyph: ">_" },
  bolt: { label: "闪电", glyph: "ϟ" }, book: { label: "文档", glyph: "▤" },
};
const SIDEBAR_ACTIONS = {
  newTask: { label: "新建任务" }, scheduled: { label: "已安排" }, plugins: { label: "插件" },
  sites: { label: "站点" }, pullRequests: { label: "拉取请求" }, chat: { label: "聊天" },
};
const SIDEBAR_ICON_OPTIONS = {
  native: { label: "原生", glyph: "" }, plus: { label: "新增", glyph: "+" }, calendar: { label: "日程", glyph: "◷" },
  plugins: { label: "插件", glyph: "◎" }, sites: { label: "站点", glyph: "▦" }, "pull-request": { label: "拉取请求", glyph: "⑂" },
  chat: { label: "聊天", glyph: "⊕" }, terminal: { label: "终端", glyph: ">_" }, folder: { label: "目录", glyph: "□" },
  search: { label: "搜索", glyph: "⌕" }, sparkles: { label: "灵感", glyph: "✦" },
};
const DEFAULT_SIDEBAR_CUSTOMIZATION = Object.fromEntries(Object.keys(SIDEBAR_ACTIONS).map((key) => [key, { label: null, icon: "native" }]));
const DEFAULT_VIEWPORT = { width: 1512, height: 944 };
const URL_TOKEN = new URLSearchParams(location.search).get("token");
if (URL_TOKEN) sessionStorage.setItem("codex-theme-token", URL_TOKEN);

const DEFAULT_DRAFT = {
  name: "未命名主题",
  palette: { accent: "#72E2C6", secondary: "#8AA7FF", surface: "#15171C", text: "#F3F5F7" },
  material: { glassOpacity: 0.78, blur: 18, radius: 16, backdropDim: 0.24 },
  composition: { positionX: 50, positionY: 50, scale: "cover" },
  copy: { kicker: "CODING WITH CONTEXT", headline: "今天想构建什么？", subtitle: "主题定义保持简单，体验保持完整。" },
  welcome: {
    placement: "native", positionX: 50, positionY: 22, alignment: "center",
    visibility: { icon: true, copy: true, cardsModule: true, cards: [true, true, true, true] },
    modules: {
      icon: { offsetX: 0, offsetY: 0 }, copy: { offsetX: 0, offsetY: 0 }, cards: { offsetX: 0, offsetY: 0 },
    },
    cardModules: Array.from({ length: 4 }, () => ({ offsetX: 0, offsetY: 0 })),
    cardLabels: [...DEFAULT_CARD_LABELS],
    cardIcons: ["native", "native", "native", "native"],
  },
  sidebar: {
    visible: true,
    brand: "Codex",
    visibility: { newTask: true, scheduled: true, plugins: true, sites: true, pullRequests: true, chat: true },
    actions: structuredClone(DEFAULT_SIDEBAR_CUSTOMIZATION),
  },
  composer: { style: "glass", glowIntensity: 0.7, imageOpacity: 0.28 },
  shell: {
    preset: "native", title: "Codex", topbar: { visible: false },
    petDock: { visible: false, width: 20, title: "Codex 宠物", placeholder: "将 Codex 宠物拖到这里" },
    statusbar: { visible: false, text: "Codex 已就绪" },
  },
  responsive: { compactWidth: 1120, shortHeight: 720, decorationScale: 0.82, hideBackgroundWidgets: false },
  rightSidebar: {
    enabled: false, width: 22, title: "主题工具坞", opacity: 0.9,
    utilities: { files: true, tasks: true, browser: true, terminal: true },
  },
  pet: {
    enabled: false, preset: "native", name: "Codex 小伙伴", image: null, scale: 0.82,
    position: "bottom", motion: "float", speech: "今天也一起把事情做好。",
    buddy: { enabled: false, preset: "native", name: "访客小伙伴", image: null, scale: 0.74, position: "center", motion: "breathe", speech: "我来串门啦。" },
    interaction: { enabled: true, speech: "碰个面，继续开工。" },
    care: { enabled: true, showStatus: true, dailyGoal: 4 },
    social: { enabled: false, serviceUrl: "https://pet.unreal.ink" },
  },
  surfaces: {
    chrome: "#2E82E6", chromeHighlight: "#EAF6FF", panel: "#EDF7FF", panelAlt: "#DCEEFF",
    border: "#72A8D8", code: "#F4FAFF", inlineCode: "#DDEEFF",
  },
  typography: { ui: "system", code: "system-mono", scale: 1 },
  widgets: [],
  source: "draft",
  hasHero: false,
};

const PET_STYLE_PRESETS = Object.freeze([
  { id: "native", name: "Codex 原生", group: "官方模型", asset: null, speech: "今天也一起把事情做好。" },
  { id: "pixel-tanjiro", name: "炭治郎", group: "鬼灭之刃", asset: "assets/pets/pixel-tanjiro.png", speech: "集中呼吸，一起解决问题。" },
  { id: "pixel-nezuko", name: "祢豆子", group: "鬼灭之刃", asset: "assets/pets/pixel-nezuko.png", speech: "唔！我会陪着你。" },
  { id: "pixel-hunter-fox", name: "焰纹灵狐", group: "和风猎鬼", asset: "assets/pets/pixel-hunter-fox.png", speech: "循着代码里的气息出发。" },
  { id: "pixel-cloud-qilin", name: "云岚灵兽", group: "仙侠", asset: "assets/pets/pixel-cloud-qilin.png", speech: "云开雾散，道友继续。" },
  { id: "pixel-cyber-cat", name: "霓光机甲猫", group: "赛博动漫", asset: "assets/pets/pixel-cyber-cat.png", speech: "系统在线，随时协助。" },
  { id: "pixel-star-owl", name: "星术猫头鹰", group: "魔法动漫", asset: "assets/pets/pixel-star-owl.png", speech: "星图已展开，开始推演。" },
  { id: "pixel-frieren", name: "芙莉莲", group: "葬送的芙莉莲", asset: "assets/pets/pixel-frieren.png", speech: "慢慢来，魔法和代码都需要时间。" },
  { id: "pixel-anya", name: "阿尼亚", group: "间谍过家家", asset: "assets/pets/pixel-anya.png", speech: "阿尼亚会努力帮忙！" },
  { id: "pixel-turbo-granny", name: "涡轮婆婆猫", group: "胆大党", asset: "assets/pets/pixel-turbo-granny.png", speech: "快点快点，问题已经追上来了！" },
  { id: "pixel-tachikoma", name: "塔奇克马", group: "攻壳机动队", asset: "assets/pets/pixel-tachikoma.png", speech: "扫描完成，一起分析吧。" },
  { id: "pixel-han-li", name: "韩立", group: "凡人修仙传", asset: "assets/pets/pixel-han-li.png", speech: "稳妥行事，先看清问题再出手。" },
  { id: "pixel-igris", name: "伊格利特", group: "我独自升级", asset: "assets/pets/pixel-igris.png", speech: "命令已确认，我会守在这里。" },
]);

const state = {
  token: URL_TOKEN ?? sessionStorage.getItem("codex-theme-token"),
  themes: [],
  status: null,
  selectedId: null,
  draft: structuredClone(DEFAULT_DRAFT),
  original: null,
  originalImageDataUrl: null,
  imageDataUrl: null,
  widgetImages: {},
  originalWidgetImages: {},
  petImageDataUrl: null,
  originalPetImageDataUrl: null,
  buddyPetImageDataUrl: null,
  originalBuddyPetImageDataUrl: null,
  petProfile: structuredClone(DEFAULT_DRAFT.pet),
  originalPetProfile: structuredClone(DEFAULT_DRAFT.pet),
  petDirty: false,
  workspaceView: "themes",
  selectionVersion: 0,
  dirty: false,
  busy: false,
  toastTimer: null,
  moduleDrag: null,
  marqueeDrag: null,
  previewClickGuardUntil: 0,
  previewVisitorPresent: false,
  previewVisitStatus: "away",
  previewVisitInteractions: 0,
  petCarePreview: { level: 1, xp: 26, mood: 82, fullness: 82, cleanliness: 86, energy: 78, actions: 0, streakDays: 1, lastAction: null },
  petCarePreviewTimer: null,
  selectedModule: "copy",
  selectedModules: ["copy"],
  selectedCards: [],
  codexViewport: { ...DEFAULT_VIEWPORT },
  codexLayout: null,
  nativeUi: null,
  nativeUiSignature: null,
  responsivePreview: "live",
};

const MODULE_LABELS = { sidebar: "侧边栏", icon: "欢迎图标", copy: "欢迎文案", cards: "快捷卡片", composer: "输入框", rightSidebar: "右侧栏", pet: "宠物" };

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const elements = {
  runtimeChip: $("#runtime-chip"), runtimeLabel: $("#runtime-label"), themeList: $("#theme-list"), themeCount: $("#theme-count"),
  search: $("#theme-search"), name: $("#theme-name"), unsaved: $("#unsaved-dot"), preview: $("#preview-window"), backdrop: $("#preview-backdrop"),
  newTheme: $("#new-theme"), picker: $("#image-picker"), imageDrop: $("#image-drop"), imageState: $("#image-state"), extract: $("#extract-colors"),
  previewKicker: $("#preview-kicker"), previewHeadline: $("#preview-headline"), previewSubtitle: $("#preview-subtitle"),
  previewHomeIcon: $("#preview-home-icon"), previewWelcomeCopy: $("#preview-welcome-copy"), previewSuggestions: $("#preview-suggestions"),
  previewWelcome: $("#preview-welcome"), canvas: $(".canvas-wrap"),
  previewScale: $("#preview-scale"), mockComposer: $(".mock-composer"), mockMain: $(".mock-main"),
  previewSidebarBrand: $("#preview-sidebar-brand"), sidebarBrand: $("#sidebar-brand"),
  cardEditor: $("#card-editor"), addCard: $("#add-card"), selectAllCards: $("#select-all-cards"),
  resetSelectedCards: $("#reset-selected-cards"), deleteSelectedCards: $("#delete-selected-cards"), sidebarActionsEditor: $("#sidebar-actions-editor"),
  selectedModuleName: $("#selected-module-name"), modulePositionStatus: $("#module-position-status"), moduleReset: $("#module-reset-position"), moduleDelete: $("#module-delete"),
  selectionMarquee: $("#selection-marquee"),
  previewWidgets: $("#preview-widgets"), widgetPicker: $("#widget-picker"), addWidget: $("#add-widget"), addTextWidget: $("#add-text-widget"), widgetList: $("#widget-list"),
  widgetSettings: $("#widget-settings"), widgetName: $("#widget-name"), widgetTextControl: $("#widget-text-control"), widgetText: $("#widget-text"),
  widgetWidth: $("#widget-width"), widgetWidthOutput: $("#widget-width-output"), widgetOpacity: $("#widget-opacity"), widgetOpacityOutput: $("#widget-opacity-output"),
  widgetRotation: $("#widget-rotation"), widgetRotationOutput: $("#widget-rotation-output"), widgetFitControl: $("#widget-fit-control"), widgetOrientationControl: $("#widget-orientation-control"),
  widgetAttachmentControl: $("#widget-attachment-control"), widgetWidthControl: $("#widget-width-control"),
  widgetAnchor: $("#widget-anchor"), widgetDepthControl: $("#widget-depth-control"), widgetBlur: $("#widget-blur"), widgetBlurOutput: $("#widget-blur-output"),
  widgetParallax: $("#widget-parallax"), widgetParallaxOutput: $("#widget-parallax-output"),
  quickSelectAll: $("#quick-select-all"), quickAddImage: $("#quick-add-image"), quickAddText: $("#quick-add-text"), quickResetSelection: $("#quick-reset-selection"), quickDeleteSelection: $("#quick-delete-selection"),
  shellTools: $("#shell-tools"), inspectorShell: $("#inspector-shell"), previewWindowTitle: $("#preview-window-title"), previewShellTopbar: $("#preview-shell-topbar"),
  previewShellTitle: $("#preview-shell-title"), previewShellActions: $("#preview-shell-actions"), previewFriendEntry: $("#preview-friend-entry"), previewPetDock: $("#preview-pet-dock"),
  previewPetTitle: $("#preview-pet-title"), previewPetPlaceholder: $("#preview-pet-placeholder"), previewShellStatusbar: $("#preview-shell-statusbar"), previewStatusText: $("#preview-status-text"),
  previewRightSidebarTitle: $("#preview-right-sidebar-title"), previewPetImage: $("#preview-pet-image"), previewPetSpeech: $("#preview-pet-speech"),
  previewBuddyPetImage: $("#preview-buddy-pet-image"), previewBuddyPetPlaceholder: $("#preview-buddy-pet-placeholder"), previewBuddyPetSpeech: $("#preview-buddy-pet-speech"),
  shellTitle: $("#shell-title"), petDockTitle: $("#pet-dock-title"), petDockPlaceholder: $("#pet-dock-placeholder"), shellStatusText: $("#shell-status-text"),
  petDockWidth: $("#pet-dock-width"), petDockWidthOutput: $("#pet-dock-width-output"), typeScale: $("#type-scale"), typeScaleOutput: $("#type-scale-output"),
  uiFont: $("#ui-font"), codeFont: $("#code-font"),
  rightSidebarEnabled: $("#right-sidebar-enabled"), rightSidebarTitle: $("#right-sidebar-title"), rightSidebarWidth: $("#right-sidebar-width"),
  rightSidebarWidthOutput: $("#right-sidebar-width-output"), rightSidebarOpacity: $("#right-sidebar-opacity"), rightSidebarOpacityOutput: $("#right-sidebar-opacity-output"),
  petEnabled: $("#pet-enabled"), petName: $("#pet-name"), petSpeech: $("#pet-speech"), petScale: $("#pet-scale"), petScaleOutput: $("#pet-scale-output"),
  petImageButton: $("#pet-image-button"), petImagePicker: $("#pet-image-picker"),
  buddyPetEnabled: $("#buddy-pet-enabled"), buddyPetPreset: $("#buddy-pet-preset"), buddyPetName: $("#buddy-pet-name"), buddyPetSpeech: $("#buddy-pet-speech"), buddyPetScale: $("#buddy-pet-scale"),
  buddyPetScaleOutput: $("#buddy-pet-scale-output"), buddyPetImageButton: $("#buddy-pet-image-button"), buddyPetImagePicker: $("#buddy-pet-image-picker"),
  petInteractionEnabled: $("#pet-interaction-enabled"), petInteractionSpeech: $("#pet-interaction-speech"),
  petCareEnabled: $("#pet-care-enabled"), petCareShowStatus: $("#pet-care-show-status"), petCareDailyGoal: $("#pet-care-daily-goal"), petCareDailyGoalOutput: $("#pet-care-daily-goal-output"),
  petSocialEnabled: $("#pet-social-enabled"), petSocialServiceUrl: $("#pet-social-service-url"), petSocialTest: $("#pet-social-test"), petSocialStatus: $("#pet-social-status"),
  themeWorkspace: $("#theme-workspace"), petWorkspace: $("#pet-workspace"), savePet: $("#save-pet"), applyPet: $("#apply-pet"), resetPet: $("#reset-pet"),
  petPageVisitor: $("#pet-page-visitor"), petPageVisitorImage: $("#pet-page-visitor-image"), petPageVisitorPlaceholder: $("#pet-page-visitor-placeholder"), petPageVisitorSpeech: $("#pet-page-visitor-speech"),
  petCarePreview: $("#pet-care-preview"), petCareLevel: $("#pet-care-level"), petCareSummary: $("#pet-care-summary"), petCareDaily: $("#pet-care-daily"), petCareProgressFill: $("#pet-care-progress-fill"),
  save: $("#save-theme"), apply: $("#apply-theme"), pause: $("#pause-theme"), delete: $("#delete-theme"), reset: $("#reset-theme"),
  phaseTitle: $("#phase-title"), phaseDetail: $("#phase-detail"), stateSymbol: $("#state-symbol"), dialog: $("#restart-dialog"), toast: $("#toast"),
};

if (!state.token) showFatal("缺少本地访问令牌。请从 Helper 输出的地址重新打开页面。");
history.replaceState(null, "", `${location.pathname}${location.hash}`);

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      "X-Codex-Theme-Token": state.token,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const contentType = response.headers.get("content-type") ?? "";
  if (!response.ok) {
    const body = contentType.includes("application/json") ? await response.json() : {};
    throw new Error(body.error ?? `请求失败（${response.status}）`);
  }
  return contentType.includes("application/json") ? response.json() : response.blob();
}

function showFatal(message) {
  document.body.innerHTML = `<main class="fatal"><h1>无法打开主题工作台</h1><p>${String(message).replace(/[<>&]/g, "")}</p></main>`;
  throw new Error(message);
}

function toast(message) {
  clearTimeout(state.toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.add("visible");
  state.toastTimer = setTimeout(() => elements.toast.classList.remove("visible"), 2600);
}

function normalizeSocialServiceUrl(value) {
  const url = new URL(String(value).trim());
  const path = url.pathname.replace(/\/+$/, "");
  if (url.username || url.password || url.search || url.hash) {
    throw new Error("服务地址不能包含凭证、参数或 fragment");
  }
  if (path && !/^\/(?:[A-Za-z0-9._~-]+\/?)*$/.test(path)) {
    throw new Error("服务地址路径包含不安全字符");
  }
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && local)) {
    throw new Error("公网好友服务必须使用 HTTPS");
  }
  return url.origin + path;
}

async function testSocialService() {
  elements.petSocialTest.disabled = true;
  elements.petSocialStatus.dataset.state = "testing";
  elements.petSocialStatus.textContent = "正在连接好友服务…";
  try {
    const serviceUrl = normalizeSocialServiceUrl(elements.petSocialServiceUrl.value);
    const response = await fetch(`${serviceUrl}/health`, { cache: "no-store", mode: "cors" });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.ok !== true) throw new Error(result.error || `服务返回 ${response.status}`);
    state.petProfile.social.serviceUrl = serviceUrl;
    elements.petSocialServiceUrl.value = serviceUrl;
    elements.petSocialStatus.dataset.state = "online";
    elements.petSocialStatus.textContent = "连接正常 · 账号将在 Codex 好友面板中创建";
    setDirty(true);
  } catch (error) {
    elements.petSocialStatus.dataset.state = "error";
    elements.petSocialStatus.textContent = error.message || "无法连接好友服务";
  } finally {
    elements.petSocialTest.disabled = false;
  }
}

function normalizeWelcome(welcome) {
  const value = welcome ?? {};
  const visibility = value.visibility ?? {};
  const modules = value.modules ?? {};
  const cardVisibility = [...(visibility.cards ?? DEFAULT_DRAFT.welcome.visibility.cards)].slice(0, 4);
  const labels = Array.isArray(value.cardLabels) ? [...value.cardLabels].slice(0, 4) : null;
  const count = labels?.length ?? cardVisibility.length;
  const cardModules = Array.isArray(value.cardModules) ? value.cardModules : [];
  return {
    ...structuredClone(DEFAULT_DRAFT.welcome),
    ...structuredClone(value),
    // Studio 0.3 uses independent modules. Legacy whole-cluster placement is
    // accepted by the schema/renderer, but is normalized here to avoid
    // compounding a group transform with per-module transforms.
    placement: "native",
    positionX: DEFAULT_DRAFT.welcome.positionX,
    positionY: DEFAULT_DRAFT.welcome.positionY,
    visibility: {
      ...structuredClone(DEFAULT_DRAFT.welcome.visibility),
      ...structuredClone(visibility),
      cards: Array.from({ length: count }, (_, index) => cardVisibility[index] ?? true),
    },
    modules: {
      icon: { ...DEFAULT_DRAFT.welcome.modules.icon, ...(modules.icon ?? {}) },
      copy: { ...DEFAULT_DRAFT.welcome.modules.copy, ...(modules.copy ?? {}) },
      cards: { ...DEFAULT_DRAFT.welcome.modules.cards, ...(modules.cards ?? {}) },
    },
    cardModules: Array.from({ length: count }, (_, index) => ({ offsetX: 0, offsetY: 0, ...(cardModules[index] ?? {}) })),
    cardLabels: labels,
    cardIcons: Array.from({ length: count }, (_, index) => value.cardIcons?.[index] ?? "native"),
  };
}

function normalizeWidgets(widgets) {
  if (!Array.isArray(widgets)) return [];
  return widgets.slice(0, 8).map((widget, index) => ({
    id: widget.id,
    type: widget.type === "text" ? "text" : "image",
    name: widget.name ?? (widget.type === "text" ? `文本 ${index + 1}` : `图片 ${index + 1}`),
    image: widget.image ?? null,
    text: widget.type === "text" ? widget.text ?? "输入文字" : null,
    orientation: widget.orientation === "vertical" ? "vertical" : "horizontal",
    attachment: ["composer-frame", "composer-cover"].includes(widget.attachment) ? widget.attachment : "free",
    anchor: ["welcome", "cards", "composer"].includes(widget.anchor) ? widget.anchor : "main",
    depth: ["background", "foreground"].includes(widget.depth) ? widget.depth : "content",
    blur: Number.isFinite(widget.blur) ? widget.blur : 0,
    parallax: Number.isFinite(widget.parallax) ? widget.parallax : 0,
    rotation: Number.isFinite(widget.rotation) ? widget.rotation : 0,
    positionX: Number.isFinite(widget.positionX) ? widget.positionX : 40,
    positionY: Number.isFinite(widget.positionY) ? widget.positionY : 28,
    width: Number.isFinite(widget.width) ? widget.width : 18,
    opacity: Number.isFinite(widget.opacity) ? widget.opacity : 1,
    fit: widget.fit === "cover" ? "cover" : "contain",
  }));
}

function normalizeSidebar(sidebar) {
  const value = sidebar ?? {};
  const actions = value.actions ?? {};
  return {
    ...structuredClone(DEFAULT_DRAFT.sidebar),
    ...structuredClone(value),
    visibility: {
      ...structuredClone(DEFAULT_DRAFT.sidebar.visibility),
      ...structuredClone(value.visibility ?? {}),
    },
    actions: Object.fromEntries(Object.keys(SIDEBAR_ACTIONS).map((key) => [key, {
      ...DEFAULT_SIDEBAR_CUSTOMIZATION[key],
      ...(actions[key] ?? {}),
    }])),
  };
}

function normalizeComposer(composer) {
  return { ...structuredClone(DEFAULT_DRAFT.composer), ...structuredClone(composer ?? {}) };
}

function normalizeShell(shell) {
  const value = shell ?? {};
  return {
    ...structuredClone(DEFAULT_DRAFT.shell),
    ...structuredClone(value),
    topbar: { ...DEFAULT_DRAFT.shell.topbar, ...(value.topbar ?? {}) },
    petDock: { ...DEFAULT_DRAFT.shell.petDock, ...(value.petDock ?? {}) },
    statusbar: { ...DEFAULT_DRAFT.shell.statusbar, ...(value.statusbar ?? {}) },
  };
}

function normalizeResponsive(responsive) {
  return { ...structuredClone(DEFAULT_DRAFT.responsive), ...structuredClone(responsive ?? {}) };
}

function normalizeRightSidebar(rightSidebar, shell) {
  const legacy = shell?.petDock ?? {};
  const value = rightSidebar ?? {};
  return {
    ...structuredClone(DEFAULT_DRAFT.rightSidebar),
    ...(legacy.visible ? { enabled: true, width: legacy.width, title: legacy.title } : {}),
    ...structuredClone(value),
    utilities: { ...structuredClone(DEFAULT_DRAFT.rightSidebar.utilities), ...structuredClone(value.utilities ?? {}) },
  };
}

function normalizePet(pet, shell) {
  const legacy = shell?.petDock ?? {};
  const value = pet ?? {};
  return {
    ...structuredClone(DEFAULT_DRAFT.pet),
    ...(legacy.visible ? { enabled: true, name: legacy.title, speech: legacy.placeholder } : {}),
    ...structuredClone(value),
    buddy: { ...structuredClone(DEFAULT_DRAFT.pet.buddy), ...structuredClone(value.buddy ?? {}) },
    interaction: { ...structuredClone(DEFAULT_DRAFT.pet.interaction), ...structuredClone(value.interaction ?? {}) },
    care: { ...structuredClone(DEFAULT_DRAFT.pet.care), ...structuredClone(value.care ?? {}) },
    social: { ...structuredClone(DEFAULT_DRAFT.pet.social), ...structuredClone(value.social ?? {}) },
  };
}

function normalizeSurfaces(surfaces) {
  return { ...structuredClone(DEFAULT_DRAFT.surfaces), ...structuredClone(surfaces ?? {}) };
}

function normalizeTypography(typography) {
  return { ...structuredClone(DEFAULT_DRAFT.typography), ...structuredClone(typography ?? {}) };
}

function cloneTheme(theme) {
  const shell = normalizeShell(theme.shell);
  return {
    id: theme.id,
    name: theme.name,
    palette: structuredClone(theme.palette),
    material: structuredClone(theme.material),
    composition: structuredClone(theme.composition),
    copy: structuredClone(theme.copy),
    welcome: normalizeWelcome(theme.welcome),
    sidebar: normalizeSidebar(theme.sidebar),
    composer: normalizeComposer(theme.composer),
    shell,
    responsive: normalizeResponsive(theme.responsive),
    rightSidebar: normalizeRightSidebar(theme.rightSidebar, shell),
    pet: normalizePet(theme.pet, shell),
    surfaces: normalizeSurfaces(theme.surfaces),
    typography: normalizeTypography(theme.typography),
    widgets: normalizeWidgets(theme.widgets),
    source: theme.source,
    hasHero: theme.hasHero,
  };
}

function setDirty(value = true) {
  if (state.workspaceView === "pets") {
    state.petDirty = value;
    elements.savePet.disabled = !value || state.busy;
    return;
  }
  state.dirty = value;
  elements.unsaved.classList.toggle("visible", value);
  const selected = state.themes.find((theme) => theme.id === state.selectedId);
  elements.save.textContent = selected?.source === "user"
    ? "保存修改"
    : state.selectedId ? "保存为我的主题" : "保存主题";
  elements.save.disabled = !value || state.busy;
  elements.apply.querySelector("span").textContent = "应用到 Codex";
}

function attachPetProfile() {
  state.draft.pet = state.petProfile;
}

function switchWorkspace(view) {
  const next = view === "pets" ? "pets" : "themes";
  state.workspaceView = next;
  elements.themeWorkspace.hidden = next !== "themes";
  elements.petWorkspace.hidden = next !== "pets";
  $$('[data-workspace-view]').forEach((button) => button.classList.toggle("active", button.dataset.workspaceView === next));
  if (next === "pets") paintPetPage();
  else requestAnimationFrame(() => { fitPreviewCanvas(); paintModuleOffsets(); });
}

function hexRgb(hex) {
  return [1, 3, 5].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16));
}

function rgba(hex, alpha) {
  return `rgba(${hexRgb(hex).join(",")},${alpha})`;
}

function mixColor(left, right, amount) {
  return componentHex(mix(hexRgb(left), hexRgb(right), amount));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function currentPreviewViewport() {
  if (state.responsivePreview === "compact") return { width: 980, height: 900 };
  if (state.responsivePreview === "short") return { width: 1512, height: 650 };
  return state.codexViewport ?? DEFAULT_VIEWPORT;
}

function fitPreviewCanvas() {
  const bounds = elements.canvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  const canvasStyle = getComputedStyle(elements.canvas);
  const availableWidth = bounds.width - Number.parseFloat(canvasStyle.paddingLeft) - Number.parseFloat(canvasStyle.paddingRight);
  const availableHeight = bounds.height - Number.parseFloat(canvasStyle.paddingTop) - Number.parseFloat(canvasStyle.paddingBottom);
  const viewport = currentPreviewViewport();
  const scale = Math.min(availableWidth / viewport.width, availableHeight / viewport.height);
  elements.preview.style.width = `${Math.max(1, viewport.width * scale)}px`;
  elements.preview.style.height = `${Math.max(1, viewport.height * scale)}px`;
  if (elements.previewScale) {
    elements.previewScale.textContent = `${viewport.width} × ${viewport.height} · ${Math.round(scale * 100)}%`;
  }
  elements.preview.dataset.responsiveMode = viewport.width <= state.draft.responsive.compactWidth || viewport.height <= state.draft.responsive.shortHeight ? "compact" : "wide";
}

function applyCodexLayout(layout, viewport = state.codexViewport) {
  if (!layout || !viewport?.width || !viewport?.height) return;
  const setViewportRect = (prefix, rect) => {
    if (!rect || ![rect.left, rect.top, rect.width, rect.height].every(Number.isFinite)) return false;
    const left = clamp(rect.left / viewport.width * 100, 0, 100);
    const top = clamp(rect.top / viewport.height * 100, 0, 100);
    const width = clamp(rect.width / viewport.width * 100, 1, 100 - left);
    const height = clamp(rect.height / viewport.height * 100, 1, 100 - top);
    elements.preview.style.setProperty(`--studio-${prefix}-left`, `${left}cqw`);
    elements.preview.style.setProperty(`--studio-${prefix}-top`, `${top}cqh`);
    elements.preview.style.setProperty(`--studio-${prefix}-width`, `${width}cqw`);
    elements.preview.style.setProperty(`--studio-${prefix}-height`, `${height}cqh`);
    return true;
  };

  const mainReady = setViewportRect("main", layout.main);
  setViewportRect("sidebar", layout.sidebar);
  if (layout.rightSidebar?.width && Number.isFinite(layout.rightSidebar.width)) {
    elements.preview.style.setProperty("--studio-right-sidebar-width", `${clamp(layout.rightSidebar.width / viewport.width * 100, 14, 34)}cqw`);
  } else {
    const themedWidth = state.draft.rightSidebar.enabled ? state.draft.rightSidebar.width : 0;
    elements.preview.style.setProperty("--studio-right-sidebar-width", `${themedWidth}cqw`);
  }
  const composer = layout.composer;
  const main = layout.main;
  if (mainReady && composer
    && [main.left, main.width, main.height, main.bottom, composer.left, composer.width, composer.height, composer.bottom].every(Number.isFinite)) {
    const left = clamp((composer.left - main.left) / main.width * 100, 0, 100);
    const width = clamp(composer.width / main.width * 100, 1, 100 - left);
    const bottom = clamp((main.bottom - composer.bottom) / main.height * 100, 0, 100);
    const height = clamp(composer.height / main.height * 100, 1, 100 - bottom);
    elements.preview.style.setProperty("--studio-composer-left", `${left}%`);
    elements.preview.style.setProperty("--studio-composer-width", `${width}%`);
    elements.preview.style.setProperty("--studio-composer-bottom", `${bottom}%`);
    elements.preview.style.setProperty("--studio-composer-height", `${height}%`);
  }
}

function applyNativeUiLayout() {
  const home = state.nativeUi?.home;
  const main = state.codexLayout?.main;
  if (!home || !main?.width || !main?.height) return;
  const referenceMain = home.main?.width && home.main?.height ? home.main : main;
  const setMainRect = (prefix, rect) => {
    if (!rect || ![rect.left, rect.top, rect.width, rect.height].every(Number.isFinite)) return;
    elements.preview.style.setProperty(`--studio-${prefix}-left`, `${(rect.left - referenceMain.left) / referenceMain.width * 100}%`);
    elements.preview.style.setProperty(`--studio-${prefix}-top`, `${(rect.top - referenceMain.top) / referenceMain.height * 100}%`);
    elements.preview.style.setProperty(`--studio-${prefix}-width`, `${rect.width / referenceMain.width * 100}%`);
    elements.preview.style.setProperty(`--studio-${prefix}-height`, `${rect.height / referenceMain.height * 100}%`);
  };
  setMainRect("welcome", home.cluster);
  setMainRect("cards", home.cardsRect ?? home.suggestions);
  const alignedRect = (rect) => {
    if (!rect || !home.cluster) return rect;
    const alignment = state.draft.welcome.alignment;
    if (alignment === "left") return { ...rect, left: home.cluster.left, right: home.cluster.left + rect.width };
    if (alignment === "right") return { ...rect, left: home.cluster.right - rect.width, right: home.cluster.right };
    const left = home.cluster.left + (home.cluster.width - rect.width) / 2;
    return { ...rect, left, right: left + rect.width };
  };
  if (home.iconRect) {
    const iconRect = alignedRect(home.iconRect);
    elements.preview.style.setProperty("--studio-icon-left", `${(iconRect.left - referenceMain.left) / referenceMain.width * 100}%`);
    elements.preview.style.setProperty("--studio-icon-top", `${(iconRect.top - referenceMain.top) / referenceMain.height * 100}%`);
    elements.preview.style.setProperty("--studio-home-icon-width", `${iconRect.width / referenceMain.width * 100}%`);
    elements.preview.style.setProperty("--studio-home-icon-height", `${iconRect.height / referenceMain.height * 100}%`);
  }
  const headingRect = home.headingRect ?? (home.cluster ? {
    left: home.cluster.left + Math.max(0, (home.cluster.width - Math.min(680, home.cluster.width)) / 2),
    top: home.cluster.bottom - Math.min(34, home.cluster.height),
    width: Math.min(680, home.cluster.width),
    height: Math.min(34, home.cluster.height),
  } : null);
  if (headingRect) {
    const copyRect = alignedRect(headingRect);
    elements.preview.style.setProperty("--studio-copy-left", `${(copyRect.left - referenceMain.left) / referenceMain.width * 100}%`);
    elements.preview.style.setProperty("--studio-copy-top", `${(copyRect.top - referenceMain.top) / referenceMain.height * 100}%`);
    elements.preview.style.setProperty("--studio-copy-width", `${copyRect.width / referenceMain.width * 100}%`);
    elements.preview.style.setProperty("--studio-copy-height", `${copyRect.height / referenceMain.height * 100}%`);
  }
  const cardRects = home.cards?.map((card) => card.rect).filter(Boolean) ?? [];
  if (cardRects.length) {
    const firstTop = cardRects[0].top;
    const columns = cardRects.filter((rect) => Math.abs(rect.top - firstTop) < 2).length;
    const horizontalGap = columns > 1 ? Math.max(0, cardRects[1].left - cardRects[0].right) : 0;
    elements.preview.style.setProperty("--studio-card-columns", String(Math.max(1, columns)));
    elements.preview.style.setProperty("--studio-card-gap-x", `${horizontalGap / referenceMain.width * 100}cqw`);
    elements.preview.style.setProperty("--studio-card-height", `${cardRects[0].height / referenceMain.height * 100}cqh`);
  }
}

function paintWelcomePlacement() {
  const welcome = state.draft.welcome ?? DEFAULT_DRAFT.welcome;
  elements.previewWelcome.dataset.placement = "native";
  elements.previewWelcome.dataset.align = welcome.alignment;
  for (const button of $$('[data-welcome-align]')) button.classList.toggle("active", button.dataset.welcomeAlign === welcome.alignment);
  applyNativeUiLayout();
}

function paintWelcomeVisibility() {
  const visibility = state.draft.welcome.visibility;
  elements.previewHomeIcon.hidden = !visibility.icon;
  elements.previewWelcomeCopy.hidden = !visibility.copy;
  const previewCards = $$('[data-preview-card]');
  previewCards.forEach((card) => { card.hidden = !visibility.cards[Number(card.dataset.previewCard)]; });
  elements.previewSuggestions.hidden = !visibility.cardsModule || !visibility.cards.some(Boolean);
  elements.previewWelcome.dataset.empty = String(!visibility.icon && !visibility.copy);
  for (const input of $$('[data-welcome-visibility]')) input.checked = visibility[input.dataset.welcomeVisibility];
}

function cardLabels() {
  return state.draft.welcome.cardLabels
    ?? state.nativeUi?.home?.cards?.map((card) => card.label).filter(Boolean).slice(0, state.draft.welcome.visibility.cards.length)
    ?? DEFAULT_CARD_LABELS.slice(0, state.draft.welcome.visibility.cards.length);
}

function materializeCardLabels() {
  if (!state.draft.welcome.cardLabels) state.draft.welcome.cardLabels = [...cardLabels()];
  return state.draft.welcome.cardLabels;
}

function cardIconGlyph(icon) {
  return icon === "native" ? "" : CARD_ICON_OPTIONS[icon]?.glyph ?? "";
}

function sidebarActionLabel(key) {
  return state.draft.sidebar.actions[key]?.label ?? state.nativeUi?.sidebarActions?.[key]?.label ?? SIDEBAR_ACTIONS[key].label;
}

function sidebarActionGlyph(key) {
  const icon = state.draft.sidebar.actions[key]?.icon ?? "native";
  return icon === "native" ? "" : SIDEBAR_ICON_OPTIONS[icon]?.glyph ?? "";
}

const SVG_NS = "http://www.w3.org/2000/svg";
const SVG_TAGS = new Set(["path", "circle", "rect", "line", "polyline", "polygon", "ellipse"]);
const SVG_ATTRIBUTES = new Set([
  "d", "fill", "fill-rule", "clip-rule", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin",
  "cx", "cy", "r", "x", "y", "width", "height", "x1", "y1", "x2", "y2", "points", "rx", "ry",
  "transform", "opacity",
]);

function renderNativeSvg(host, snapshot, fallback = "") {
  host.replaceChildren();
  host.style.removeProperty("color");
  delete host.dataset.nativeSvg;
  if (!snapshot || typeof snapshot.viewBox !== "string" || !Array.isArray(snapshot.shapes)) {
    host.textContent = fallback;
    return false;
  }
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", snapshot.viewBox.slice(0, 80));
  svg.setAttribute("aria-hidden", "true");
  for (const [name, rawValue] of Object.entries(snapshot.attributes ?? {})) {
    const value = String(rawValue);
    if (!SVG_ATTRIBUTES.has(name) || value.length > 120 || /javascript:|url\s*\(/i.test(value)) continue;
    svg.setAttribute(name, value);
  }
  if (!("fill" in (snapshot.attributes ?? {})) && !("stroke" in (snapshot.attributes ?? {}))) {
    svg.setAttribute("fill", "currentColor");
  }
  for (const shape of snapshot.shapes.slice(0, 24)) {
    if (!SVG_TAGS.has(shape?.tag)) continue;
    const element = document.createElementNS(SVG_NS, shape.tag);
    for (const [name, rawValue] of Object.entries(shape.attributes ?? {})) {
      const value = String(rawValue);
      if (!SVG_ATTRIBUTES.has(name) || value.length > 5000 || /javascript:|url\s*\(/i.test(value)) continue;
      element.setAttribute(name, value);
    }
    svg.append(element);
  }
  if (!svg.children.length) {
    host.textContent = fallback;
    return false;
  }
  if (/^(?:rgba?\([^)]{1,80}\)|hsla?\([^)]{1,80}\)|oklab\([^)]{1,120}\)|#[0-9a-f]{3,8})$/i.test(snapshot.color ?? "")) {
    host.style.color = snapshot.color;
  }
  host.dataset.nativeSvg = "true";
  host.append(svg);
  return true;
}

function paintPreviewIcon(host, iconKey, nativeSnapshot, fallbackGlyph) {
  if (iconKey === "native" && renderNativeSvg(host, nativeSnapshot)) return;
  renderNativeSvg(host, null, iconKey === "native" ? "" : fallbackGlyph);
}

function paintHomeIcon() {
  renderNativeSvg(elements.previewHomeIcon, state.nativeUi?.home?.icon, ">_");
}

function selectOptions(options, selected) {
  return Object.entries(options).map(([value, option]) => {
    const element = document.createElement("option");
    element.value = value;
    element.textContent = option.glyph ? `${option.glyph} ${option.label}` : option.label;
    element.selected = value === selected;
    return element;
  });
}

function renderPreviewCards() {
  const labels = cardLabels();
  const icons = state.draft.welcome.cardIcons;
  let buttons = [...elements.previewSuggestions.querySelectorAll("[data-preview-card]")];
  if (buttons.length !== labels.length) {
    buttons = labels.map((label, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.tabIndex = -1;
      button.dataset.previewCard = String(index);
      const icon = document.createElement("i");
      icon.dataset.iconEdit = `card.${index}`;
      icon.title = "双击换图标";
      const text = document.createElement("span");
      text.dataset.inlineEdit = `card.${index}`;
      text.title = "双击编辑";
      text.textContent = label;
      button.append(icon, text);
      return button;
    });
    elements.previewSuggestions.replaceChildren(...buttons);
  }
  buttons.forEach((button, index) => {
    button.dataset.studioModule = `card:${index}`;
    button.dataset.moduleLabel = `快捷卡片 ${index + 1}`;
    button.dataset.moduleDraggable = "true";
    const icon = button.querySelector("i");
    paintPreviewIcon(icon, icons[index], state.nativeUi?.home?.cards?.[index]?.icon, cardIconGlyph(icons[index]));
    icon.dataset.icon = icons[index];
    const text = button.querySelector("span");
    setEditableText(text, labels[index]);
  });
}

function cardIndexFromModule(key) {
  if (!key?.startsWith("card:")) return null;
  const index = Number(key.slice(5));
  return Number.isInteger(index) && index >= 0 && index < cardLabels().length ? index : null;
}

function moduleKeyExists(key) {
  return Boolean(MODULE_LABELS[key] || cardIndexFromModule(key) != null || selectedWidget(key));
}

function selectedModuleKeys() {
  const keys = [...new Set(state.selectedModules ?? [])].filter(moduleKeyExists);
  if (!keys.length && state.selectedModule && moduleKeyExists(state.selectedModule)) keys.push(state.selectedModule);
  state.selectedModules = keys;
  state.selectedCards = keys.map(cardIndexFromModule).filter((index) => index != null).sort((a, b) => a - b);
  if (!keys.includes(state.selectedModule)) state.selectedModule = keys.at(-1) ?? null;
  return keys;
}

function setModuleSelection(keys, { primary = null, paint = true } = {}) {
  const normalized = [...new Set(keys)].filter(moduleKeyExists);
  state.selectedModules = normalized;
  state.selectedCards = normalized.map(cardIndexFromModule).filter((index) => index != null).sort((a, b) => a - b);
  state.selectedModule = primary && normalized.includes(primary) ? primary : normalized.at(-1) ?? null;
  if (paint) paintModuleSelection();
}

function normalizedSelectedCards() {
  selectedModuleKeys();
  return state.selectedCards;
}

function selectCard(index, { additive = false, preserveExisting = false, scroll = false, flash = false } = {}) {
  if (index < 0 || index >= cardLabels().length) return;
  const key = `card:${index}`;
  const selected = selectedModuleKeys();
  let next;
  if (additive) {
    next = selected.includes(key) ? selected.filter((item) => item !== key) : [...selected, key];
  } else if (preserveExisting && selected.includes(key)) next = selected;
  else next = [key];
  if (!next.length) next = [key];
  setModuleSelection(next, { primary: key });
  if (scroll || flash) focusInspectorForModule(key, { scroll, flash });
}

function selectAllCards({ scroll = false, flash = false } = {}) {
  const keys = cardLabels().map((_, index) => `card:${index}`);
  setModuleSelection(keys.length ? keys : ["cards"], { primary: keys[0] ?? "cards" });
  if (scroll || flash) focusInspectorForModule(state.selectedModule, { scroll, flash });
}

function resetCard(index) {
  const labels = materializeCardLabels();
  labels[index] = state.nativeUi?.home?.cards?.[index]?.label ?? DEFAULT_CARD_LABELS[index] ?? `快捷卡片 ${index + 1}`;
  state.draft.welcome.cardIcons[index] = "native";
  state.draft.welcome.visibility.cards[index] = true;
  state.draft.welcome.cardModules[index] = { offsetX: 0, offsetY: 0 };
}

function resetSelectedCardComponents() {
  const selected = normalizedSelectedCards();
  if (!selected.length) return;
  selected.forEach(resetCard);
  setDirty(true);
  updatePreview();
}

function removeCards(indices) {
  const selected = [...new Set(indices)].filter((index) => index >= 0 && index < cardLabels().length).sort((a, b) => b - a);
  if (!selected.length) return;
  const labels = materializeCardLabels();
  for (const index of selected) {
    labels.splice(index, 1);
    state.draft.welcome.cardIcons.splice(index, 1);
    state.draft.welcome.visibility.cards.splice(index, 1);
    state.draft.welcome.cardModules.splice(index, 1);
  }
  const nextIndex = Math.min(selected[selected.length - 1], labels.length - 1);
  setModuleSelection([nextIndex >= 0 ? `card:${nextIndex}` : "cards"], { paint: false });
  setDirty(true);
  updatePreview();
}

function removeCard(index) {
  removeCards([index]);
}

function addCard() {
  if (cardLabels().length >= 4) return;
  materializeCardLabels().push("新快捷卡片");
  state.draft.welcome.cardIcons.push("sparkles");
  state.draft.welcome.visibility.cards.push(true);
  state.draft.welcome.cardModules.push({ offsetX: 0, offsetY: 0 });
  const key = `card:${cardLabels().length - 1}`;
  setModuleSelection([key], { primary: key, paint: false });
  setDirty(true);
  renderPreviewCards();
  renderCardControls(true);
  paintWelcomeVisibility();
  requestAnimationFrame(paintModuleOffsets);
}

function renderCardControls(force = false) {
  if (!elements.cardEditor || (!force && elements.cardEditor.contains(document.activeElement))) return;
  const labels = cardLabels();
  const rows = labels.map((label, index) => {
    const row = document.createElement("div");
    row.className = "item-editor-row";
    row.dataset.cardIndex = String(index);
    row.classList.toggle("selected", normalizedSelectedCards().includes(index));
    row.addEventListener("click", (event) => selectCard(index, { additive: event.metaKey || event.ctrlKey || event.shiftKey }));
    const select = document.createElement("select");
    select.setAttribute("aria-label", `卡片 ${index + 1} 图标`);
    select.append(...selectOptions(CARD_ICON_OPTIONS, state.draft.welcome.cardIcons[index]));
    select.addEventListener("change", () => {
      state.draft.welcome.cardIcons[index] = select.value;
      setDirty(true);
      renderPreviewCards();
    });
    select.addEventListener("click", (event) => event.stopPropagation());
    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = 80;
    input.value = label;
    input.setAttribute("aria-label", `卡片 ${index + 1} 文字`);
    input.addEventListener("input", () => {
      if (!input.value.trim()) return;
      materializeCardLabels()[index] = input.value.slice(0, 80);
      setDirty(true);
      paintInlineText();
    });
    input.addEventListener("change", () => renderCardControls(true));
    input.addEventListener("click", (event) => event.stopPropagation());
    const visible = document.createElement("button");
    visible.type = "button";
    visible.className = "row-icon-button";
    visible.textContent = state.draft.welcome.visibility.cards[index] ? "●" : "○";
    visible.title = state.draft.welcome.visibility.cards[index] ? "隐藏卡片" : "显示卡片";
    visible.setAttribute("aria-label", visible.title);
    visible.addEventListener("click", () => {
      state.draft.welcome.visibility.cards[index] = !state.draft.welcome.visibility.cards[index];
      setDirty(true);
      paintWelcomeVisibility();
      renderCardControls(true);
    });
    visible.addEventListener("pointerdown", (event) => event.stopPropagation());
    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "row-icon-button";
    reset.textContent = "↺";
    reset.title = "重置卡片";
    reset.setAttribute("aria-label", `重置卡片 ${index + 1}`);
    reset.addEventListener("click", (event) => {
      event.stopPropagation();
      resetCard(index);
      setModuleSelection([`card:${index}`], { paint: false });
      setDirty(true);
      updatePreview();
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "row-icon-button danger";
    remove.textContent = "×";
    remove.title = "删除卡片";
    remove.setAttribute("aria-label", `删除卡片 ${index + 1}`);
    remove.addEventListener("click", (event) => { event.stopPropagation(); removeCard(index); });
    row.append(select, input, visible, reset, remove);
    return row;
  });
  if (!rows.length) {
    const empty = document.createElement("p");
    empty.className = "item-editor-empty";
    empty.textContent = "没有快捷卡片";
    rows.push(empty);
  }
  elements.cardEditor.replaceChildren(...rows);
  elements.addCard.disabled = labels.length >= 4;
  const hasSelection = normalizedSelectedCards().length > 0;
  elements.resetSelectedCards.disabled = !hasSelection;
  elements.deleteSelectedCards.disabled = !hasSelection;
  elements.selectAllCards.disabled = !labels.length;
}

function setEditableText(element, value) {
  if (element.isContentEditable && document.activeElement === element) return;
  element.textContent = value;
}

function paintInlineText() {
  setEditableText(elements.previewSidebarBrand, state.draft.sidebar.brand);
  setEditableText(elements.previewKicker, state.draft.copy.kicker);
  setEditableText(elements.previewHeadline, state.draft.copy.headline);
  setEditableText(elements.previewSubtitle, state.draft.copy.subtitle);
  const labels = cardLabels();
  $$('[data-inline-edit^="card."]').forEach((element) => {
    setEditableText(element, labels[Number(element.dataset.inlineEdit.split(".")[1])]);
  });
  for (const [key] of Object.entries(SIDEBAR_ACTIONS)) {
    const element = elements.preview.querySelector(`[data-inline-edit="sidebar.action.${key}.label"]`);
    if (element) setEditableText(element, sidebarActionLabel(key));
  }
  for (const widget of state.draft.widgets.filter((item) => item.type === "text")) {
    const element = elements.preview.querySelector(`[data-inline-edit="widget.${widget.id}.text"]`);
    if (element) setEditableText(element, widget.text);
  }
}

function widgetIdFromModule(key) {
  return key?.startsWith("widget:") ? key.slice(7) : null;
}

function selectedWidget(key = state.selectedModule) {
  const id = widgetIdFromModule(key);
  return id ? state.draft.widgets.find((widget) => widget.id === id) ?? null : null;
}

function moduleLabel(key) {
  const selected = selectedModuleKeys();
  if (selected.length > 1) return `${selected.length} 个组件`;
  const cardIndex = cardIndexFromModule(key);
  if (cardIndex != null) return `快捷卡片 ${cardIndex + 1}`;
  const widget = selectedWidget(key);
  return widget?.name ?? MODULE_LABELS[key] ?? "未选择组件";
}

function modulePosition(key) {
  const cardIndex = cardIndexFromModule(key);
  if (cardIndex != null) return { mode: "offset", value: state.draft.welcome.cardModules[cardIndex] };
  if (state.draft.welcome.modules[key]) return { mode: "offset", value: state.draft.welcome.modules[key] };
  const widget = selectedWidget(key);
  if (!widget) return null;
  return widget.attachment !== "free" ? { mode: "attached", value: widget } : { mode: "absolute", value: widget };
}

function moduleDeleted(key) {
  const cardIndex = cardIndexFromModule(key);
  if (cardIndex != null) return !state.draft.welcome.visibility.cards[cardIndex];
  if (key === "sidebar") return !state.draft.sidebar.visible;
  if (key === "icon" || key === "copy") return !state.draft.welcome.visibility[key];
  if (key === "cards") return !state.draft.welcome.visibility.cardsModule;
  if (key === "rightSidebar") return !state.draft.rightSidebar.enabled;
  if (key === "pet") return !state.draft.pet.enabled && !state.draft.pet.buddy.enabled;
  return false;
}

function paintModuleOffsets() {
  const main = elements.preview.querySelector(".mock-main");
  if (!main) return;
  const rect = main.getBoundingClientRect();
  for (const key of ["icon", "copy", "cards"]) {
    const module = state.draft.welcome.modules[key];
    const element = elements.preview.querySelector(`[data-studio-module="${key}"]`);
    if (!element) continue;
    element.style.setProperty("--studio-module-x", `${rect.width * module.offsetX / 100}px`);
    element.style.setProperty("--studio-module-y", `${rect.height * module.offsetY / 100}px`);
  }
  state.draft.welcome.cardModules.forEach((module, index) => {
    const element = elements.preview.querySelector(`[data-studio-module="card:${index}"]`);
    if (!element) return;
    element.style.setProperty("--studio-module-x", `${rect.width * module.offsetX / 100}px`);
    element.style.setProperty("--studio-module-y", `${rect.height * module.offsetY / 100}px`);
  });
  paintModuleSelection();
}

function paintModuleSelection() {
  const selectedKeys = selectedModuleKeys();
  const selectedCards = normalizedSelectedCards();
  for (const module of $$('[data-studio-module]')) {
    const key = module.dataset.studioModule;
    module.classList.toggle("studio-module-selected", selectedKeys.includes(key) && !(key === "cards" && !cardLabels().length));
  }
  for (const button of $$('[data-module-select]')) button.classList.toggle("active", selectedKeys.includes(button.dataset.moduleSelect)
    || (button.dataset.moduleSelect === "cards" && selectedCards.length > 0));
  for (const row of elements.cardEditor?.querySelectorAll("[data-card-index]") ?? []) {
    row.classList.toggle("selected", selectedCards.includes(Number(row.dataset.cardIndex)));
  }
  elements.resetSelectedCards.disabled = !selectedCards.length;
  elements.deleteSelectedCards.disabled = !selectedCards.length;
  const position = modulePosition(state.selectedModule);
  elements.selectedModuleName.textContent = moduleLabel(state.selectedModule);
  elements.modulePositionStatus.textContent = selectedKeys.length > 1
    ? `已选择 ${selectedKeys.length} 个组件`
    : position?.mode === "offset"
    ? `X ${Math.round(position.value.offsetX * 10) / 10} · Y ${Math.round(position.value.offsetY * 10) / 10}`
    : position?.mode === "absolute"
      ? `X ${Math.round(position.value.positionX * 10) / 10} · Y ${Math.round(position.value.positionY * 10) / 10}`
      : position?.mode === "attached"
        ? position.value.attachment === "composer-frame" ? "贴合输入框边框" : "覆盖输入框"
    : "固定模块";
  elements.moduleReset.disabled = !selectedKeys.some((key) => ["offset", "absolute"].includes(modulePosition(key)?.mode));
  elements.moduleDelete.hidden = !selectedKeys.length || selectedKeys.includes("composer");
  elements.moduleDelete.textContent = selectedKeys.length > 1
    ? "删除选中组件"
    : cardIndexFromModule(state.selectedModule) != null
    ? "删除选中卡片"
    : moduleDeleted(state.selectedModule) ? "恢复组件" : "删除组件";
  elements.quickResetSelection.disabled = elements.moduleReset.disabled;
  elements.quickDeleteSelection.disabled = !selectedKeys.length || selectedKeys.includes("composer");
  elements.quickSelectAll.disabled = !marqueeCandidates().length;
  elements.quickAddImage.disabled = state.draft.widgets.length >= 8;
  elements.quickAddText.disabled = state.draft.widgets.length >= 8;
  renderWidgetControls();
}

function inspectorForModule(key) {
  if (key === "sidebar") return $("#inspector-sidebar");
  if (key === "composer") return $("#inspector-composer");
  if (key === "rightSidebar") return $("#inspector-right-sidebar");
  if (key === "pet") return $("#inspector-pet");
  if (widgetIdFromModule(key)) return $("#inspector-widgets");
  if (key === "cards" || cardIndexFromModule(key) != null) return $("#inspector-cards");
  return $("#inspector-welcome");
}

function flashInspector(element) {
  if (!element) return;
  element.classList.remove("inspector-pulse");
  void element.offsetWidth;
  element.classList.add("inspector-pulse");
  element.addEventListener("animationend", () => element.classList.remove("inspector-pulse"), { once: true });
}

function focusInspectorForModule(key, { scroll = true, flash = true } = {}) {
  const target = inspectorForModule(key);
  if (scroll && target) {
    const panel = target.closest(".inspector");
    if (panel) {
      const panelRect = panel.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const top = panel.scrollTop + targetRect.top - panelRect.top - 10;
      panel.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
  }
  if (flash) flashInspector(target);
}

function selectModule(key, { scroll = false, flash = false, additive = false, preserveExisting = false } = {}) {
  const cardIndex = cardIndexFromModule(key);
  if (cardIndex != null) {
    selectCard(cardIndex, { additive, preserveExisting, scroll, flash });
    return;
  }
  if (!MODULE_LABELS[key] && !selectedWidget(key)) return;
  if (key === "cards") {
    selectAllCards({ scroll, flash });
    return;
  }
  const selected = selectedModuleKeys();
  let next;
  if (additive) next = selected.includes(key) ? selected.filter((item) => item !== key) : [...selected, key];
  else if (preserveExisting && selected.includes(key)) next = selected;
  else next = [key];
  if (!next.length) next = [key];
  setModuleSelection(next, { primary: key });
  if (scroll || flash) focusInspectorForModule(key, { scroll, flash });
}

function paintSidebar() {
  const sidebar = state.draft.sidebar ?? DEFAULT_DRAFT.sidebar;
  const previewSidebar = elements.preview.querySelector(".mock-sidebar");
  previewSidebar.hidden = !sidebar.visible;
  setEditableText(elements.previewSidebarBrand, sidebar.brand);
  elements.sidebarBrand.value = sidebar.brand;
  for (const preview of $$('[data-preview-sidebar-action]')) {
    const key = preview.dataset.previewSidebarAction;
    preview.hidden = !sidebar.visibility[key];
    const label = preview.querySelector("span");
    const icon = preview.querySelector("i");
    setEditableText(label, sidebarActionLabel(key));
    paintPreviewIcon(icon, sidebar.actions[key].icon, state.nativeUi?.sidebarIcons?.[key], sidebarActionGlyph(key));
    icon.dataset.icon = sidebar.actions[key].icon;
  }
  if (elements.previewShellActions) {
    elements.previewShellActions.replaceChildren(...Object.keys(SIDEBAR_ACTIONS).filter((key) => sidebar.visibility[key]).map((key) => {
      const item = document.createElement("span");
      const icon = document.createElement("i");
      icon.textContent = sidebarActionGlyph(key) || "•";
      const label = document.createElement("b");
      label.textContent = sidebarActionLabel(key);
      item.append(icon, label);
      return item;
    }));
  }
  renderSidebarControls();
}

function renderSidebarControls(force = false) {
  if (!elements.sidebarActionsEditor || (!force && elements.sidebarActionsEditor.contains(document.activeElement))) return;
  const sidebar = state.draft.sidebar;
  const rows = Object.entries(SIDEBAR_ACTIONS).map(([key, meta]) => {
    const config = state.draft.sidebar.actions[key];
    const row = document.createElement("div");
    row.className = "item-editor-row sidebar-item-row";
    const select = document.createElement("select");
    select.setAttribute("aria-label", `${meta.label}图标`);
    select.append(...selectOptions(SIDEBAR_ICON_OPTIONS, config.icon));
    select.addEventListener("change", () => {
      config.icon = select.value;
      setDirty(true);
      paintSidebar();
    });
    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = 24;
    input.value = config.label ?? meta.label;
    input.setAttribute("aria-label", `${meta.label}名称`);
    input.addEventListener("input", () => {
      if (!input.value.trim()) return;
      config.label = input.value.slice(0, 24);
      setDirty(true);
      paintInlineText();
    });
    input.addEventListener("change", () => renderSidebarControls(true));
    const visible = document.createElement("button");
    visible.type = "button";
    visible.className = "row-icon-button";
    visible.textContent = sidebar.visibility[key] ? "●" : "○";
    visible.title = sidebar.visibility[key] ? "隐藏入口" : "显示入口";
    visible.setAttribute("aria-label", visible.title);
    visible.addEventListener("click", () => {
      sidebar.visibility[key] = !sidebar.visibility[key];
      setDirty(true);
      paintSidebar();
      renderSidebarControls(true);
    });
    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "row-icon-button";
    reset.textContent = "↺";
    reset.title = "恢复原生名称和图标";
    reset.setAttribute("aria-label", reset.title);
    reset.addEventListener("click", () => {
      Object.assign(config, { label: null, icon: "native" });
      setDirty(true);
      paintSidebar();
      renderSidebarControls(true);
    });
    row.append(select, input, visible, reset);
    return row;
  });
  elements.sidebarActionsEditor.replaceChildren(...rows);
}

function renderWidgets() {
  const widgets = state.draft.widgets ?? [];
  const nodes = widgets.map((widget) => {
    const host = document.createElement("figure");
    host.className = `mock-widget mock-${widget.type}-widget`;
    host.dataset.studioModule = `widget:${widget.id}`;
    host.dataset.moduleLabel = widget.name;
    host.dataset.moduleDraggable = String(widget.attachment === "free");
    host.dataset.orientation = widget.orientation;
    host.dataset.attachment = widget.attachment;
    host.dataset.anchor = widget.anchor;
    host.dataset.depth = widget.depth;
    host.style.setProperty("--widget-x", `${widget.positionX}%`);
    host.style.setProperty("--widget-y", `${widget.positionY}%`);
    host.style.setProperty("--widget-width", `${widget.width}%`);
    host.style.setProperty("--widget-opacity", widget.opacity);
    host.style.setProperty("--widget-fit", widget.fit);
    host.style.setProperty("--widget-rotation", `${widget.rotation}deg`);
    host.style.setProperty("--widget-blur", `${widget.blur}px`);
    host.style.setProperty("--widget-parallax", widget.parallax);
    if (widget.type === "text") {
      const text = document.createElement("div");
      text.dataset.inlineEdit = `widget.${widget.id}.text`;
      text.title = "双击编辑";
      text.textContent = widget.text;
      host.append(text);
    } else {
      const image = document.createElement("img");
      image.alt = "";
      image.draggable = false;
      image.src = state.widgetImages[widget.id] ?? "";
      host.append(image);
    }
    return host;
  });
  elements.previewWidgets.replaceChildren(...nodes);
}

function paintWidgetAnchors() {
  const mainRect = elements.mockMain.getBoundingClientRect();
  if (!mainRect.width || !mainRect.height) return;
  const compact = elements.preview.dataset.responsiveMode === "compact";
  const decorationScale = compact ? state.draft.responsive.decorationScale : 1;
  const anchorElement = (anchor) => anchor === "welcome" ? elements.previewWelcomeCopy
    : anchor === "cards" ? elements.previewSuggestions
      : anchor === "composer" ? elements.mockComposer
        : elements.mockMain;
  for (const widget of state.draft.widgets) {
    if (widget.attachment !== "free") continue;
    const host = elements.previewWidgets.querySelector(`[data-studio-module="widget:${CSS.escape(widget.id)}"]`);
    const rect = anchorElement(widget.anchor)?.getBoundingClientRect() ?? mainRect;
    const left = (rect.left - mainRect.left + rect.width * widget.positionX / 100) / mainRect.width * 100;
    const top = (rect.top - mainRect.top + rect.height * widget.positionY / 100) / mainRect.height * 100;
    const width = rect.width / mainRect.width * widget.width * decorationScale;
    host?.style.setProperty("--widget-x", `${left}%`);
    host?.style.setProperty("--widget-y", `${top}%`);
    host?.style.setProperty("--widget-width", `${width}%`);
  }
}

function renderWidgetControls() {
  const widgets = state.draft.widgets ?? [];
  const nodes = widgets.map((widget) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "widget-list-item";
    button.classList.toggle("active", selectedModuleKeys().includes(`widget:${widget.id}`));
    const image = document.createElement(widget.type === "text" ? "i" : "img");
    if (widget.type === "text") image.textContent = widget.orientation === "vertical" ? "縦" : "T";
    else {
      image.alt = "";
      image.src = state.widgetImages[widget.id] ?? "";
    }
    const label = document.createElement("span");
    label.textContent = widget.name;
    button.append(image, label);
    button.addEventListener("click", () => selectModule(`widget:${widget.id}`, { scroll: true }));
    return button;
  });
  if (!nodes.length) {
    const empty = document.createElement("p");
    empty.className = "item-editor-empty";
    empty.textContent = "还没有组件";
    nodes.push(empty);
  }
  elements.widgetList.replaceChildren(...nodes);
  const widget = selectedWidget();
  elements.widgetSettings.hidden = !widget;
  if (!widget) return;
  if (document.activeElement !== elements.widgetName) elements.widgetName.value = widget.name;
  if (document.activeElement !== elements.widgetText) elements.widgetText.value = widget.text ?? "";
  if (document.activeElement !== elements.widgetWidth) elements.widgetWidth.value = widget.width;
  if (document.activeElement !== elements.widgetOpacity) elements.widgetOpacity.value = widget.opacity;
  if (document.activeElement !== elements.widgetRotation) elements.widgetRotation.value = widget.rotation;
  if (document.activeElement !== elements.widgetBlur) elements.widgetBlur.value = widget.blur;
  if (document.activeElement !== elements.widgetParallax) elements.widgetParallax.value = widget.parallax;
  if (document.activeElement !== elements.widgetAnchor) elements.widgetAnchor.value = widget.anchor;
  elements.widgetWidthOutput.textContent = `${widget.width}%`;
  elements.widgetOpacityOutput.textContent = `${Math.round(widget.opacity * 100)}%`;
  elements.widgetRotationOutput.textContent = `${widget.rotation}°`;
  elements.widgetBlurOutput.textContent = `${widget.blur} px`;
  elements.widgetParallaxOutput.textContent = `${Math.round(widget.parallax * 100)}%`;
  elements.widgetTextControl.hidden = widget.type !== "text";
  elements.widgetFitControl.hidden = widget.type !== "image";
  elements.widgetOrientationControl.hidden = widget.type !== "text";
  elements.widgetAttachmentControl.hidden = widget.type !== "image";
  elements.widgetWidthControl.hidden = widget.type === "image" && widget.attachment !== "free";
  for (const button of $$('[data-widget-fit]')) button.classList.toggle("active", button.dataset.widgetFit === widget.fit);
  for (const button of $$('[data-widget-orientation]')) button.classList.toggle("active", button.dataset.widgetOrientation === widget.orientation);
  for (const button of $$('[data-widget-attachment]')) button.classList.toggle("active", button.dataset.widgetAttachment === widget.attachment);
  for (const button of $$('[data-widget-depth]')) button.classList.toggle("active", button.dataset.widgetDepth === widget.depth);
}

function removeSelectedComponent() {
  const keys = selectedModuleKeys().filter((key) => key !== "composer");
  if (!keys.length) return;
  if (keys.length === 1 && ["sidebar", "icon", "copy", "cards", "rightSidebar", "pet"].includes(keys[0])) {
    const key = keys[0];
    if (key === "sidebar") state.draft.sidebar.visible = !state.draft.sidebar.visible;
    else if (key === "cards") state.draft.welcome.visibility.cardsModule = !state.draft.welcome.visibility.cardsModule;
    else if (key === "rightSidebar") state.draft.rightSidebar.enabled = !state.draft.rightSidebar.enabled;
    else if (key === "pet") {
      const next = !state.draft.pet.enabled && !state.draft.pet.buddy.enabled;
      state.draft.pet.enabled = next;
      state.draft.pet.buddy.enabled = false;
      if (next) state.draft.rightSidebar.enabled = true;
    }
    else state.draft.welcome.visibility[key] = !state.draft.welcome.visibility[key];
    setDirty(true);
    updatePreview();
    return;
  }
  const cardIndices = keys.map(cardIndexFromModule).filter((index) => index != null).sort((a, b) => b - a);
  if (cardIndices.length) {
    const labels = materializeCardLabels();
    for (const index of cardIndices) {
      labels.splice(index, 1);
      state.draft.welcome.cardIcons.splice(index, 1);
      state.draft.welcome.visibility.cards.splice(index, 1);
      state.draft.welcome.cardModules.splice(index, 1);
    }
  }
  const widgetIds = new Set(keys.map(widgetIdFromModule).filter(Boolean));
  if (widgetIds.size) {
    state.draft.widgets = state.draft.widgets.filter((widget) => !widgetIds.has(widget.id));
    widgetIds.forEach((id) => delete state.widgetImages[id]);
  }
  if (keys.includes("sidebar")) state.draft.sidebar.visible = false;
  if (keys.includes("icon")) state.draft.welcome.visibility.icon = false;
  if (keys.includes("copy")) state.draft.welcome.visibility.copy = false;
  if (keys.includes("cards")) state.draft.welcome.visibility.cardsModule = false;
  if (keys.includes("rightSidebar")) state.draft.rightSidebar.enabled = false;
  if (keys.includes("pet")) {
    state.draft.pet.enabled = false;
    state.draft.pet.buddy.enabled = false;
  }
  const next = state.draft.widgets[0] ? `widget:${state.draft.widgets[0].id}` : "copy";
  setModuleSelection([next], { paint: false });
  setDirty(true);
  updatePreview();
}

function widgetId(prefix = "component") {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return `${prefix}-${[...bytes].map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

async function chooseWidgetImage(file) {
  if (!file) return;
  try {
    if (state.draft.widgets.length >= 8) throw new Error("最多添加 8 个组件");
    const prepared = await prepareImage(file);
    const id = widgetId("image");
    state.draft.widgets.push({
      id,
      type: "image",
      name: file.name.replace(/\.[^.]+$/, "").slice(0, 48) || `图片 ${state.draft.widgets.length + 1}`,
      image: null,
      text: null,
      orientation: "horizontal",
      attachment: "free",
      anchor: "main",
      depth: "content",
      blur: 0,
      parallax: 0,
      rotation: 0,
      positionX: 40,
      positionY: 28,
      width: 18,
      opacity: 1,
      fit: "contain",
    });
    state.widgetImages[id] = prepared.dataUrl;
    setModuleSelection([`widget:${id}`], { paint: false });
    setDirty(true);
    updatePreview();
    requestAnimationFrame(() => inspectorForModule(state.selectedModule)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  } catch (error) {
    toast(error.message);
  } finally {
    elements.widgetPicker.value = "";
  }
}

async function choosePetImage(file, slot = "primary") {
  if (!file) return;
  const isBuddy = slot === "buddy";
  try {
    const prepared = await prepareImage(file);
    if (isBuddy) {
      state.buddyPetImageDataUrl = prepared.dataUrl;
      state.petProfile.buddy.preset = "custom";
    }
    else {
      state.petImageDataUrl = prepared.dataUrl;
      state.petProfile.preset = "custom";
    }
    const target = isBuddy ? state.petProfile.buddy : state.petProfile;
    target.enabled = true;
    if (isBuddy) {
      state.previewVisitorPresent = true;
      state.previewVisitStatus = "visiting";
      state.previewVisitInteractions = 0;
    }
    const fallback = isBuddy ? DEFAULT_DRAFT.pet.buddy.name : DEFAULT_DRAFT.pet.name;
    if (target.name === fallback) {
      target.name = file.name.replace(/\.[^.]+$/, "").slice(0, 32) || fallback;
    }
    setDirty(true);
    updatePreview();
  } catch (error) {
    toast(error.message);
  } finally {
    (isBuddy ? elements.buddyPetImagePicker : elements.petImagePicker).value = "";
  }
}

async function choosePetStyle(presetId) {
  const preset = PET_STYLE_PRESETS.find((candidate) => candidate.id === presetId);
  if (!preset) return;
  try {
    if (preset.asset) {
      const response = await fetch(preset.asset, { cache: "force-cache" });
      if (!response.ok) throw new Error(`无法加载像素宠物（${response.status}）`);
      state.petImageDataUrl = await blobToDataUrl(await response.blob());
    } else {
      state.petImageDataUrl = null;
    }
    Object.assign(state.petProfile, {
      enabled: true,
      preset: preset.id,
      name: preset.name,
      speech: preset.speech,
    });
    elements.petEnabled.checked = true;
    elements.petName.value = preset.name;
    elements.petSpeech.value = preset.speech;
    setDirty(true);
    paintPetPage();
    updatePreview();
    toast(preset.id === "native" ? "已恢复 Codex 原生宠物" : `已选择 ${preset.name} · ${preset.group}`);
  } catch (error) {
    toast(error.message);
  }
}

async function chooseBuddyPetStyle(presetId) {
  const preset = PET_STYLE_PRESETS.find((candidate) => candidate.id === presetId);
  if (!preset) return;
  try {
    if (preset.asset) {
      const response = await fetch(preset.asset, { cache: "force-cache" });
      if (!response.ok) throw new Error(`无法加载伙伴预设（${response.status}）`);
      state.buddyPetImageDataUrl = await blobToDataUrl(await response.blob());
    } else {
      state.buddyPetImageDataUrl = null;
    }
    Object.assign(state.petProfile.buddy, {
      enabled: true,
      preset: preset.id,
      name: preset.id === "native" ? "Codex 官方宠物" : preset.name,
      speech: preset.id === "native" ? "欢迎来找我串门，一起把事情做好。" : preset.speech,
    });
    state.previewVisitorPresent = true;
    state.previewVisitStatus = "visiting";
    state.previewVisitInteractions = 0;
    elements.buddyPetEnabled.checked = true;
    elements.buddyPetName.value = state.petProfile.buddy.name;
    elements.buddyPetSpeech.value = state.petProfile.buddy.speech;
    setDirty(true);
    paintPetPage();
    updatePreview();
    toast(`官方伙伴已切换为 ${state.petProfile.buddy.name}`);
  } catch (error) {
    toast(error.message);
  }
}

function addTextWidget() {
  if (state.draft.widgets.length >= 8) {
    toast("最多添加 8 个组件");
    return;
  }
  const id = widgetId("text");
  state.draft.widgets.push({
    id,
    type: "text",
    name: `文本 ${state.draft.widgets.filter((widget) => widget.type === "text").length + 1}`,
    image: null,
    text: "双击编辑文字",
    orientation: "horizontal",
    attachment: "free",
    anchor: "main",
    depth: "content",
    blur: 0,
    parallax: 0,
    rotation: 0,
    positionX: 40,
    positionY: 28,
    width: 22,
    opacity: 1,
    fit: "contain",
  });
  setModuleSelection([`widget:${id}`], { paint: false });
  setDirty(true);
  updatePreview();
  requestAnimationFrame(() => focusInspectorForModule(state.selectedModule));
}

function updatePreview() {
  if (!selectedModuleKeys().length) setModuleSelection(["copy"], { paint: false });
  fitPreviewCanvas();
  const root = document.documentElement;
  const { palette, material, composition, composer, shell, responsive, rightSidebar, pet, surfaces, typography } = state.draft;
  root.style.setProperty("--draft-accent", palette.accent);
  root.style.setProperty("--draft-secondary", palette.secondary);
  root.style.setProperty("--draft-surface", palette.surface);
  root.style.setProperty("--draft-text", palette.text);
  const isLight = hexRgb(palette.surface).reduce((sum, value) => sum + value, 0) > 420;
  root.style.setProperty("--draft-panel", rgba(mixColor(palette.surface, palette.secondary, isLight ? .035 : .025), Math.max(.48, material.glassOpacity - .18)));
  root.style.setProperty("--draft-assistant-panel", rgba(mixColor(palette.surface, palette.secondary, isLight ? .055 : .035), Math.max(.42, material.glassOpacity - .28)));
  root.style.setProperty("--draft-user-panel", rgba(mixColor(palette.surface, palette.accent, isLight ? .11 : .14), Math.max(.52, material.glassOpacity - .14)));
  root.style.setProperty("--draft-composer-panel", rgba(mixColor(palette.surface, palette.secondary, isLight ? .025 : .035), Math.max(.62, material.glassOpacity - .1)));
  root.style.setProperty("--draft-border", rgba(palette.text, isLight ? .11 : .14));
  root.style.setProperty("--draft-user-border", rgba(palette.accent, isLight ? .2 : .24));
  root.style.setProperty("--draft-soft-shadow", rgba("#000000", isLight ? .08 : .3));
  root.style.setProperty("--draft-blur", `${material.blur}px`);
  root.style.setProperty("--draft-radius", `${material.radius}px`);
  root.style.setProperty("--draft-dim", material.backdropDim);
  root.style.setProperty("--draft-x", `${composition.positionX}%`);
  root.style.setProperty("--draft-y", `${composition.positionY}%`);
  root.style.setProperty("--draft-scale", composition.scale);
  root.style.setProperty("--draft-composer-glow", composer.glowIntensity);
  root.style.setProperty("--draft-composer-glow-size", `${5 + 24 * composer.glowIntensity}px`);
  root.style.setProperty("--draft-composer-inner-glow-size", `${3 + 10 * composer.glowIntensity}px`);
  root.style.setProperty("--draft-composer-image-opacity", composer.imageOpacity);
  root.style.setProperty("--draft-composer-image", state.imageDataUrl ? `url(${JSON.stringify(state.imageDataUrl)})` : "none");
  root.style.setProperty("--draft-chrome", surfaces.chrome);
  root.style.setProperty("--draft-chrome-highlight", surfaces.chromeHighlight);
  root.style.setProperty("--draft-shell-panel", surfaces.panel);
  root.style.setProperty("--draft-shell-panel-alt", surfaces.panelAlt);
  root.style.setProperty("--draft-shell-border", surfaces.border);
  root.style.setProperty("--draft-code-surface", surfaces.code);
  root.style.setProperty("--draft-inline-code-surface", surfaces.inlineCode);
  root.style.setProperty("--draft-type-scale", typography.scale);
  root.style.setProperty("--draft-right-opacity", rightSidebar.opacity);
  root.style.setProperty("--draft-pet-scale", pet.scale);
  root.style.setProperty("--draft-decoration-scale", elements.preview.dataset.responsiveMode === "compact" ? responsive.decorationScale : 1);
  root.style.setProperty("--draft-ui-font", typography.ui === "classic" ? 'Tahoma, Verdana, "Microsoft YaHei", sans-serif' : typography.ui === "rounded" ? 'ui-rounded, "SF Pro Rounded", "Microsoft YaHei", sans-serif' : 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif');
  root.style.setProperty("--draft-code-font", typography.code === "classic-mono" ? '"Lucida Console", Monaco, Consolas, monospace' : 'ui-monospace, SFMono-Regular, Menlo, monospace');
  const classic = shell.preset === "classic-blue";
  elements.preview.dataset.shellPreset = shell.preset;
  elements.preview.style.setProperty("--draft-shell-top", classic && shell.topbar.visible ? "4.65cqh" : "0cqh");
  elements.preview.style.setProperty("--draft-shell-right", rightSidebar.enabled ? `${rightSidebar.width}cqw` : "0cqw");
  elements.preview.style.setProperty("--studio-right-sidebar-width", rightSidebar.enabled ? `${rightSidebar.width}cqw` : "0cqw");
  elements.preview.style.setProperty("--draft-shell-bottom", "0cqh");
  elements.previewShellTopbar.hidden = !classic || !shell.topbar.visible;
  elements.previewPetDock.hidden = !rightSidebar.enabled;
  elements.previewShellStatusbar.hidden = true;
  elements.previewWindowTitle.textContent = classic ? `${shell.title} - ${state.draft.copy.headline}` : shell.title;
  elements.mockMain.dataset.contentTitle = state.draft.copy.headline;
  elements.previewShellTitle.textContent = shell.title;
  elements.previewRightSidebarTitle.textContent = rightSidebar.title;
  const primaryPetEnabled = pet.enabled;
  const visitorConfigured = pet.buddy.enabled;
  const buddyPetEnabled = visitorConfigured && state.previewVisitorPresent;
  elements.previewPetTitle.textContent = primaryPetEnabled && buddyPetEnabled ? `${pet.buddy.name}来串门` : primaryPetEnabled ? pet.name : buddyPetEnabled ? pet.buddy.name : pet.name;
  elements.previewPetPlaceholder.hidden = !primaryPetEnabled || Boolean(state.petImageDataUrl);
  elements.previewPetPlaceholder.textContent = `${pet.name} · 上传图片`;
  elements.previewPetImage.hidden = !primaryPetEnabled || !state.petImageDataUrl;
  elements.previewPetImage.src = state.petImageDataUrl ?? "";
  elements.previewPetImage.alt = pet.name;
  elements.previewPetSpeech.textContent = pet.speech;
  elements.previewPetSpeech.hidden = !primaryPetEnabled;
  elements.previewBuddyPetPlaceholder.hidden = !buddyPetEnabled || Boolean(state.buddyPetImageDataUrl);
  elements.previewBuddyPetPlaceholder.textContent = `${pet.buddy.name} · 上传图片`;
  elements.previewBuddyPetImage.hidden = !buddyPetEnabled || !state.buddyPetImageDataUrl;
  elements.previewBuddyPetImage.src = state.buddyPetImageDataUrl ?? "";
  elements.previewBuddyPetImage.alt = pet.buddy.name;
  elements.previewBuddyPetImage.style.setProperty("--draft-buddy-pet-scale", pet.buddy.scale);
  elements.previewBuddyPetSpeech.hidden = !buddyPetEnabled;
  elements.previewBuddyPetSpeech.textContent = pet.buddy.speech;
  elements.previewPetDock.dataset.petPosition = pet.position;
  elements.previewPetDock.dataset.petMotion = pet.motion;
  elements.previewPetDock.dataset.buddyPetPosition = pet.buddy.position;
  elements.previewPetDock.dataset.buddyPetMotion = pet.buddy.motion;
  elements.previewPetDock.dataset.petInteraction = String(pet.interaction.enabled && primaryPetEnabled && buddyPetEnabled);
  elements.previewPetDock.dataset.visitStatus = state.previewVisitStatus;
  elements.previewPetDock.querySelector("section").hidden = !primaryPetEnabled && !buddyPetEnabled;
  for (const utility of $$('[data-right-utility]')) utility.hidden = !rightSidebar.utilities[utility.dataset.rightUtility];
  elements.previewStatusText.textContent = shell.statusbar.text;
  elements.previewShellActions.replaceChildren(...Object.keys(SIDEBAR_ACTIONS).filter((key) => state.draft.sidebar.visibility[key]).map((key) => {
    const item = document.createElement("span");
    const icon = document.createElement("i");
    icon.textContent = sidebarActionGlyph(key) || "•";
    const label = document.createElement("b");
    label.textContent = sidebarActionLabel(key);
    item.append(icon, label);
    return item;
  }));
  elements.mockComposer.dataset.composerStyle = composer.style;
  elements.mockComposer.dataset.hasImage = String(Boolean(state.imageDataUrl));
  elements.backdrop.style.backgroundImage = state.imageDataUrl
    ? `url(${JSON.stringify(state.imageDataUrl)})`
    : `radial-gradient(circle at 78% 20%, ${rgba(palette.secondary, .28)}, transparent 31%), radial-gradient(circle at 60% 85%, ${rgba(palette.accent, .2)}, transparent 34%), linear-gradient(145deg, ${palette.surface}, ${rgba(palette.text, .06)})`;
  elements.name.value = state.draft.name;
  elements.imageState.textContent = state.imageDataUrl ? "图片已载入" : "没有图片";
  renderPreviewCards();
  paintHomeIcon();
  renderCardControls();
  paintInlineText();
  paintSidebar();
  renderWidgets();
  paintWelcomeVisibility();
  paintWelcomePlacement();
  requestAnimationFrame(() => {
    fitPreviewCanvas();
    paintWidgetAnchors();
    paintModuleOffsets();
  });
  elements.extract.disabled = !state.imageDataUrl;
  elements.delete.disabled = state.draft.source !== "user";

  for (const input of $$('[data-color]')) input.value = palette[input.dataset.color];
  for (const input of $$('[data-color-text]')) input.value = palette[input.dataset.colorText];
  for (const input of $$('[data-range]')) {
    const key = input.dataset.range;
    input.value = material[key];
    const min = Number(input.min); const max = Number(input.max);
    input.style.setProperty("--range-progress", `${((Number(input.value) - min) / (max - min)) * 100}%`);
    const output = $(`[data-output="${key}"]`);
    output.textContent = key === "glassOpacity" || key === "backdropDim" ? `${Math.round(material[key] * 100)}%` : `${material[key]} px`;
  }
  for (const input of $$('[data-composer-range]')) {
    const key = input.dataset.composerRange;
    input.value = composer[key];
    const min = Number(input.min); const max = Number(input.max);
    input.style.setProperty("--range-progress", `${((Number(input.value) - min) / (max - min)) * 100}%`);
    const output = $(`[data-composer-output="${key}"]`);
    output.textContent = `${Math.round(composer[key] * 100)}%`;
  }
  for (const button of $$('[data-composer-style]')) button.classList.toggle("active", button.dataset.composerStyle === composer.style);
  for (const button of $$('[data-shell-preset]')) button.classList.toggle("active", button.dataset.shellPreset === shell.preset);
  for (const input of $$('[data-shell-visibility]')) input.checked = shell[input.dataset.shellVisibility].visible;
  elements.shellTitle.value = shell.title;
  elements.petDockTitle.value = shell.petDock.title;
  elements.petDockPlaceholder.value = shell.petDock.placeholder;
  elements.shellStatusText.value = shell.statusbar.text;
  elements.petDockWidth.value = shell.petDock.width;
  elements.petDockWidthOutput.textContent = `${shell.petDock.width}%`;
  elements.petDockWidth.style.setProperty("--range-progress", `${(shell.petDock.width - 14) / 16 * 100}%`);
  elements.typeScale.value = typography.scale;
  elements.typeScaleOutput.textContent = `${Math.round(typography.scale * 100)}%`;
  elements.typeScale.style.setProperty("--range-progress", `${(typography.scale - .85) / .35 * 100}%`);
  elements.uiFont.value = typography.ui;
  elements.codeFont.value = typography.code;
  elements.rightSidebarEnabled.checked = rightSidebar.enabled;
  elements.rightSidebarTitle.value = rightSidebar.title;
  elements.rightSidebarWidth.value = rightSidebar.width;
  elements.rightSidebarWidthOutput.textContent = `${rightSidebar.width}%`;
  elements.rightSidebarWidth.style.setProperty("--range-progress", `${(rightSidebar.width - 14) / 16 * 100}%`);
  elements.rightSidebarOpacity.value = rightSidebar.opacity;
  elements.rightSidebarOpacityOutput.textContent = `${Math.round(rightSidebar.opacity * 100)}%`;
  elements.rightSidebarOpacity.style.setProperty("--range-progress", `${(rightSidebar.opacity - .45) / .55 * 100}%`);
  for (const input of $$('[data-right-utility-visibility]')) input.checked = rightSidebar.utilities[input.dataset.rightUtilityVisibility];
  elements.petEnabled.checked = pet.enabled;
  elements.petName.value = pet.name;
  elements.petSpeech.value = pet.speech;
  elements.petScale.value = pet.scale;
  elements.petScaleOutput.textContent = `${Math.round(pet.scale * 100)}%`;
  elements.petScale.style.setProperty("--range-progress", `${(pet.scale - .35) / .9 * 100}%`);
  for (const button of $$('[data-pet-position]')) button.classList.toggle("active", button.dataset.petPosition === pet.position);
  for (const button of $$('[data-pet-motion]')) button.classList.toggle("active", button.dataset.petMotion === pet.motion);
  elements.buddyPetEnabled.checked = pet.buddy.enabled;
  elements.buddyPetPreset.value = pet.buddy.preset === "custom"
    ? "custom"
    : PET_STYLE_PRESETS.some((preset) => preset.id === pet.buddy.preset) ? pet.buddy.preset : "native";
  elements.buddyPetName.value = pet.buddy.name;
  elements.buddyPetSpeech.value = pet.buddy.speech;
  elements.buddyPetScale.value = pet.buddy.scale;
  elements.buddyPetScaleOutput.textContent = `${Math.round(pet.buddy.scale * 100)}%`;
  elements.buddyPetScale.style.setProperty("--range-progress", `${(pet.buddy.scale - .35) / .9 * 100}%`);
  for (const button of $$('[data-buddy-pet-position]')) button.classList.toggle("active", button.dataset.buddyPetPosition === pet.buddy.position);
  for (const button of $$('[data-buddy-pet-motion]')) button.classList.toggle("active", button.dataset.buddyPetMotion === pet.buddy.motion);
  elements.petInteractionEnabled.checked = pet.interaction.enabled;
  elements.petInteractionSpeech.value = pet.interaction.speech;
  elements.petCareEnabled.checked = pet.care.enabled;
  elements.petCareShowStatus.checked = pet.care.showStatus;
  elements.petCareShowStatus.disabled = !pet.care.enabled;
  elements.petCareDailyGoal.disabled = !pet.care.enabled;
  elements.petCareDailyGoal.value = pet.care.dailyGoal;
  elements.petCareDailyGoalOutput.textContent = `${pet.care.dailyGoal} 次`;
  elements.petCareDailyGoal.style.setProperty("--range-progress", `${(pet.care.dailyGoal - 1) / 11 * 100}%`);
  elements.petSocialEnabled.checked = pet.social.enabled;
  elements.petSocialServiceUrl.value = pet.social.serviceUrl;
  for (const button of $$('[data-responsive-preview]')) button.classList.toggle("active", button.dataset.responsivePreview === state.responsivePreview);
  for (const input of $$('[data-surface-color]')) input.value = surfaces[input.dataset.surfaceColor];
  for (const input of $$('[data-surface-color-text]')) input.value = surfaces[input.dataset.surfaceColorText];
  for (const input of $$('[data-copy]')) input.value = state.draft.copy[input.dataset.copy];
  for (const button of $$('[data-position]')) {
    const [x, y] = button.dataset.position.split(",").map(Number);
    button.classList.toggle("active", x === composition.positionX && y === composition.positionY);
  }
  for (const button of $$('[data-scale]')) button.classList.toggle("active", button.dataset.scale === composition.scale);
  paintStudioFriendPanel();
  paintPetPage();
}

function petCarePreviewSummary() {
  const care = state.petCarePreview;
  const average = Math.round((care.mood + care.fullness + care.cleanliness + care.energy) / 4);
  return average >= 82 ? "状态很好" : average >= 64 ? "状态稳定" : average >= 44 ? "需要陪伴" : "想休息一下";
}

function paintPetPage() {
  const pet = state.petProfile;
  if (!pet || !elements.petPageVisitor) return;
  const visitorEnabled = pet.buddy.enabled;
  for (const button of $$('[data-pet-style]')) {
    button.setAttribute("aria-pressed", String(button.dataset.petStyle === pet.preset));
  }
  elements.petPageVisitor.hidden = !visitorEnabled;
  elements.petPageVisitor.dataset.position = pet.buddy.position;
  elements.petPageVisitor.dataset.motion = pet.buddy.motion;
  elements.petPageVisitor.style.scale = String(pet.buddy.scale);
  elements.petPageVisitorSpeech.textContent = pet.buddy.speech;
  elements.petPageVisitorPlaceholder.textContent = pet.buddy.name;
  elements.petPageVisitorPlaceholder.hidden = Boolean(state.buddyPetImageDataUrl);
  if (state.buddyPetImageDataUrl) elements.petPageVisitorImage.src = state.buddyPetImageDataUrl;
  else elements.petPageVisitorImage.removeAttribute("src");
  elements.petPageVisitorImage.alt = pet.buddy.name;
  const care = state.petCarePreview;
  elements.petCarePreview.hidden = !pet.care.enabled;
  elements.petCarePreview.dataset.nativeStatus = String(Boolean(pet.care.showStatus));
  elements.petCareLevel.textContent = `Lv.${care.level}`;
  elements.petCareSummary.textContent = `${petCarePreviewSummary()} · 连续陪伴 ${care.streakDays} 天`;
  elements.petCareDaily.textContent = `今日 ${Math.min(care.actions, pet.care.dailyGoal)}/${pet.care.dailyGoal}`;
  elements.petCareDaily.dataset.complete = String(care.actions >= pet.care.dailyGoal);
  elements.petCareProgressFill.style.width = `${care.level >= 99 ? 100 : care.xp % 100}%`;
  for (const [key, value] of Object.entries({ mood: care.mood, fullness: care.fullness, cleanliness: care.cleanliness, energy: care.energy })) {
    elements.petCarePreview.querySelector(`[data-care-metric="${key}"]`)?.style.setProperty("--value", `${value}%`);
  }
  elements.savePet.disabled = !state.petDirty || state.busy;
  elements.applyPet.disabled = state.busy;
  const active = state.status?.activeMode === "pet-only";
  $("#pet-state-symbol").textContent = active ? "✓" : "◉";
  $("#pet-phase-title").textContent = active ? "宠物增强已启用" : "独立宠物配置";
  $("#pet-phase-detail").textContent = active ? "Codex 保持原生外观，仅加载宠物功能" : "应用时会先恢复 Codex 原生外观";
}

function runPetCarePreview(action, button) {
  const changes = {
    feed: { xp: 10, fullness: 22, energy: 2, cleanliness: -2 },
    clean: { xp: 10, cleanliness: 26, mood: -1 },
    play: { xp: 14, mood: 16, energy: -9, fullness: -6, cleanliness: -4 },
    rest: { xp: 8, energy: 24, fullness: -3 },
  }[action];
  if (!changes || !state.petProfile.care.enabled) return;
  for (const key of ["mood", "fullness", "cleanliness", "energy"]) {
    state.petCarePreview[key] = clamp(state.petCarePreview[key] + (changes[key] || 0), 0, 100);
  }
  state.petCarePreview.xp += changes.xp;
  state.petCarePreview.level = Math.min(99, Math.floor(state.petCarePreview.xp / 100) + 1);
  state.petCarePreview.actions += 1;
  state.petCarePreview.lastAction = action;
  for (const candidate of $$('[data-pet-care-preview]')) candidate.classList.toggle("active", candidate === button);
  clearTimeout(state.petCarePreviewTimer);
  state.petCarePreviewTimer = setTimeout(() => button.classList.remove("active"), 520);
  paintPetPage();
}

function renderThemes() {
  const query = elements.search.value.trim().toLowerCase();
  const visible = state.themes.filter((theme) => theme.name.toLowerCase().includes(query));
  elements.themeList.replaceChildren(...visible.map((theme) => {
    const row = document.createElement("div");
    row.className = "theme-item-row";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "theme-item";
    button.role = "option";
    button.ariaSelected = String(theme.id === state.selectedId);
    button.dataset.active = String(theme.id === state.status?.activeThemeId);
    button.innerHTML = `<span class="theme-swatch"></span><span class="theme-copy"><strong></strong><small></small></span><span class="active-check">●</span>`;
    button.querySelector(".theme-swatch").style.setProperty("--swatch-a", theme.palette.accent);
    button.querySelector(".theme-swatch").style.setProperty("--swatch-b", theme.palette.secondary);
    button.querySelector("strong").textContent = theme.name;
    button.querySelector("small").textContent = theme.source === "bundled" ? "内置主题" : "我的主题";
    button.addEventListener("click", () => selectTheme(theme.id));
    row.append(button);
    if (theme.source === "user") {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "theme-delete";
      remove.textContent = "×";
      remove.title = "删除主题";
      remove.setAttribute("aria-label", `删除主题 ${theme.name}`);
      remove.addEventListener("click", (event) => {
        event.stopPropagation();
        deleteTheme(theme.id);
      });
      row.append(remove);
    }
    return row;
  }));
  elements.themeCount.textContent = `${state.themes.length} 个主题`;
}

async function loadThemeImage(theme) {
  if (!theme.hasHero) return null;
  const blob = await api(`/api/themes/${theme.id}/image`);
  return blobToDataUrl(blob);
}

async function loadWidgetImages(theme) {
  const entries = await Promise.all((theme.widgets ?? []).filter((widget) => widget.type !== "text").map(async (widget) => {
    const blob = await api(`/api/themes/${theme.id}/widgets/${widget.id}/image`);
    return [widget.id, await blobToDataUrl(blob)];
  }));
  return Object.fromEntries(entries);
}

async function loadPetImage(theme, slot = "primary") {
  const pet = slot === "buddy" ? theme.pet?.buddy : theme.pet;
  if (!pet?.image) return null;
  const blob = await api(`/api/themes/${theme.id}/pets/${slot}/image`);
  return blobToDataUrl(blob);
}

async function selectTheme(id, { ignoreBusy = false } = {}) {
  if (state.busy && !ignoreBusy) return;
  const theme = state.themes.find((candidate) => candidate.id === id);
  if (!theme) return;
  const version = ++state.selectionVersion;
  state.selectedId = id;
  setModuleSelection(["copy"], { paint: false });
  state.draft = cloneTheme(theme);
  attachPetProfile();
  state.previewVisitorPresent = Boolean(state.petProfile.buddy?.enabled);
  state.previewVisitStatus = state.previewVisitorPresent ? "visiting" : "away";
  state.previewVisitInteractions = 0;
  state.original = cloneTheme(theme);
  try {
    const [imageDataUrl, widgetImages] = await Promise.all([
      loadThemeImage(theme), loadWidgetImages(theme),
    ]);
    if (version !== state.selectionVersion) return;
    state.imageDataUrl = imageDataUrl;
    state.originalImageDataUrl = imageDataUrl;
    state.widgetImages = widgetImages;
    state.originalWidgetImages = structuredClone(widgetImages);
    setDirty(false);
    updatePreview();
    renderThemes();
  } catch (error) {
    toast(error.message);
  }
}

function createDraft() {
  state.selectionVersion += 1;
  state.selectedId = null;
  setModuleSelection(["copy"], { paint: false });
  state.draft = structuredClone(DEFAULT_DRAFT);
  attachPetProfile();
  state.original = structuredClone(DEFAULT_DRAFT);
  state.previewVisitorPresent = false;
  state.previewVisitStatus = "away";
  state.previewVisitInteractions = 0;
  state.imageDataUrl = null;
  state.originalImageDataUrl = null;
  state.widgetImages = {};
  state.originalWidgetImages = {};
  setDirty(true);
  updatePreview();
  renderThemes();
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("无法读取图片"));
    reader.readAsDataURL(blob);
  });
}

function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("图片解码失败"));
    image.src = dataUrl;
  });
}

function componentHex(values) {
  return `#${values.map((value) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

function mix(left, right, amount) {
  return left.map((value, index) => value + (right[index] - value) * amount);
}

function extractPalette(canvas) {
  const pixels = canvas.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height).data;
  const groups = new Map();
  let luminance = 0; let samples = 0;
  for (let index = 0; index < pixels.length; index += 4) {
    if (pixels[index + 3] < 180) continue;
    const color = [pixels[index], pixels[index + 1], pixels[index + 2]];
    const max = Math.max(...color); const min = Math.min(...color); const chroma = max - min;
    luminance += .2126 * color[0] + .7152 * color[1] + .0722 * color[2]; samples += 1;
    if (chroma < 32 || max < 35 || min > 235) continue;
    const key = color.map((value) => Math.round(value / 48)).join("-");
    const weight = chroma * chroma;
    const group = groups.get(key) ?? { weight: 0, sum: [0, 0, 0] };
    group.weight += weight;
    group.sum = group.sum.map((value, channel) => value + color[channel] * weight);
    groups.set(key, group);
  }
  const ranked = [...groups.values()].sort((a, b) => b.weight - a.weight).map((group) => group.sum.map((value) => value / group.weight));
  const accent = ranked[0] ?? [114, 226, 198];
  const distance = (a, b) => Math.sqrt(a.reduce((sum, value, index) => sum + (value - b[index]) ** 2, 0));
  const secondary = ranked.find((candidate) => distance(candidate, accent) > 105) ?? mix(accent, [150, 165, 255], .48);
  const lightImage = samples ? luminance / samples > 150 : false;
  const surface = lightImage ? mix(accent, [242, 244, 246], .9) : mix(accent, [12, 15, 20], .86);
  const text = lightImage ? mix(accent, [21, 25, 31], .86) : mix(accent, [242, 245, 247], .9);
  return { accent: componentHex(accent), secondary: componentHex(secondary), surface: componentHex(surface), text: componentHex(text) };
}

async function prepareImage(file) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error("请选择 PNG、JPEG 或 WebP 图片");
  if (file.size > 8 * 1024 * 1024) throw new Error("图片不能超过 8 MB");
  const sourceUrl = await blobToDataUrl(file);
  const image = await loadImage(sourceUrl);
  const scale = Math.min(1, 2200 / Math.max(image.width, image.height));
  const full = document.createElement("canvas");
  full.width = Math.max(1, Math.round(image.width * scale)); full.height = Math.max(1, Math.round(image.height * scale));
  full.getContext("2d").drawImage(image, 0, 0, full.width, full.height);
  const sample = document.createElement("canvas");
  const sampleScale = 64 / Math.max(image.width, image.height);
  sample.width = Math.max(1, Math.round(image.width * sampleScale)); sample.height = Math.max(1, Math.round(image.height * sampleScale));
  sample.getContext("2d").drawImage(image, 0, 0, sample.width, sample.height);
  return { dataUrl: full.toDataURL("image/webp", .86), palette: extractPalette(sample) };
}

async function chooseImage(file) {
  if (!file) return;
  try {
    const prepared = await prepareImage(file);
    state.imageDataUrl = prepared.dataUrl;
    state.draft.hasHero = true;
    state.draft.palette = prepared.palette;
    if (!state.selectedId || state.draft.name === DEFAULT_DRAFT.name) state.draft.name = file.name.replace(/\.[^.]+$/, "").slice(0, 80) || DEFAULT_DRAFT.name;
    setDirty(true);
    updatePreview();
  } catch (error) {
    toast(error.message);
  } finally {
    elements.picker.value = "";
  }
}

async function saveDraft() {
  const payload = {
    name: state.draft.name,
    imageDataUrl: state.imageDataUrl,
    palette: state.draft.palette,
    material: state.draft.material,
    composition: state.draft.composition,
    copy: state.draft.copy,
    welcome: state.draft.welcome,
    sidebar: state.draft.sidebar,
    composer: state.draft.composer,
    shell: state.draft.shell,
    responsive: state.draft.responsive,
    rightSidebar: state.draft.rightSidebar,
    surfaces: state.draft.surfaces,
    typography: state.draft.typography,
    widgets: state.draft.widgets.map((widget) => ({
      ...widget,
      ...(widget.type === "image" ? { imageDataUrl: state.widgetImages[widget.id] } : {}),
    })),
  };
  const selectedIndex = state.themes.findIndex((theme) => theme.id === state.selectedId);
  const updatesExisting = selectedIndex >= 0 && state.themes[selectedIndex].source === "user";
  const saved = await api(updatesExisting ? `/api/themes/${state.selectedId}` : "/api/themes", {
    method: updatesExisting ? "PUT" : "POST",
    body: JSON.stringify(payload),
  });
  if (updatesExisting) state.themes.splice(selectedIndex, 1, saved);
  else state.themes.push(saved);
  state.selectedId = saved.id;
  state.draft = cloneTheme(saved);
  attachPetProfile();
  state.original = cloneTheme(saved);
  state.originalImageDataUrl = state.imageDataUrl;
  state.originalWidgetImages = structuredClone(state.widgetImages);
  setDirty(false);
  renderThemes();
  return saved;
}

async function saveTheme() {
  if (state.busy || !state.dirty) return;
  const updatesExisting = state.themes.some((theme) => theme.id === state.selectedId && theme.source === "user");
  try {
    state.busy = true;
    elements.save.disabled = true;
    elements.apply.disabled = true;
    await saveDraft();
    toast(updatesExisting ? "主题修改已保存" : "主题已保存到我的主题");
  } catch (error) {
    toast(error.message);
  } finally {
    state.busy = false;
    elements.save.disabled = !state.dirty;
    elements.apply.disabled = false;
  }
}

function petPayload() {
  return {
    ...state.petProfile,
    imageDataUrl: state.petImageDataUrl,
    buddy: { ...state.petProfile.buddy, imageDataUrl: state.buddyPetImageDataUrl },
  };
}

async function savePetProfile() {
  const saved = await api("/api/pet-profile", { method: "PUT", body: JSON.stringify(petPayload()) });
  state.petProfile = normalizePet(saved);
  state.originalPetProfile = structuredClone(state.petProfile);
  state.petImageDataUrl = saved.imageDataUrl ?? null;
  state.originalPetImageDataUrl = state.petImageDataUrl;
  state.buddyPetImageDataUrl = saved.buddy?.imageDataUrl ?? null;
  state.originalBuddyPetImageDataUrl = state.buddyPetImageDataUrl;
  attachPetProfile();
  state.petDirty = false;
  paintPetPage();
  updatePreview();
  return saved;
}

async function savePet() {
  if (state.busy || !state.petDirty) return;
  try {
    state.busy = true;
    paintPetPage();
    await savePetProfile();
    toast("宠物配置已保存");
  } catch (error) {
    toast(error.message);
  } finally {
    state.busy = false;
    paintPetPage();
  }
}

async function applyPetOnly() {
  if (state.busy) return;
  try {
    if (!(await confirmRestartIfNeeded())) return;
    state.busy = true;
    paintPetPage();
    if (state.petDirty) await savePetProfile();
    await api("/api/pet/apply", { method: "POST", body: JSON.stringify({ forceRestart: false }) });
    await refreshStatus();
    toast("已保留 Codex 默认主题，仅应用宠物功能");
  } catch (error) {
    toast(error.message);
  } finally {
    state.busy = false;
    paintPetPage();
  }
}

function resetPetProfile() {
  state.petProfile = structuredClone(state.originalPetProfile);
  state.petImageDataUrl = state.originalPetImageDataUrl;
  state.buddyPetImageDataUrl = state.originalBuddyPetImageDataUrl;
  attachPetProfile();
  state.petCarePreview = { level: 1, xp: 26, mood: 82, fullness: 82, cleanliness: 86, energy: 78, actions: 0, streakDays: 1, lastAction: null };
  state.petDirty = false;
  updatePreview();
}

async function confirmRestartIfNeeded() {
  if (state.status?.app?.debugReady || !state.status?.app?.running) return true;
  elements.dialog.showModal();
  return new Promise((resolve) => {
    elements.dialog.addEventListener("close", () => resolve(elements.dialog.returnValue === "confirm"), { once: true });
  });
}

async function applyTheme() {
  if (state.busy) return;
  try {
    if (!(await confirmRestartIfNeeded())) return;
    state.busy = true;
    elements.save.disabled = true;
    elements.apply.disabled = true;
    if (state.dirty || !state.selectedId) await saveDraft();
    await api(`/api/themes/${state.selectedId}/apply`, { method: "POST", body: JSON.stringify({ forceRestart: false }) });
    await refreshStatus();
    toast("主题已应用到 Codex");
  } catch (error) {
    toast(error.message);
  } finally {
    state.busy = false;
    elements.save.disabled = !state.dirty;
    elements.apply.disabled = false;
  }
}

async function pauseTheme() {
  if (state.busy) return;
  try {
    state.busy = true;
    await api("/api/pause", { method: "POST", body: "{}" });
    await refreshStatus();
    toast("已恢复 Codex 原生外观");
  } catch (error) { toast(error.message); }
  finally { state.busy = false; }
}

async function deleteTheme(id = state.selectedId) {
  const theme = state.themes.find((candidate) => candidate.id === id);
  if (theme?.source !== "user" || state.busy) return;
  if (!confirm(`删除主题“${theme.name}”？图片和配置会从本机移除。`)) return;
  try {
    state.busy = true;
    await api(`/api/themes/${id}`, { method: "DELETE" });
    state.themes = state.themes.filter((candidate) => candidate.id !== id);
    if (id === state.selectedId) {
      const fallback = state.themes[0];
      if (fallback) await selectTheme(fallback.id, { ignoreBusy: true });
      else createDraft();
    } else {
      renderThemes();
    }
    await refreshStatus();
    toast("主题已删除");
  } catch (error) { toast(error.message); }
  finally { state.busy = false; }
}

const PHASES = {
  idle: ["准备就绪", "选择主题并应用到 Codex", "offline"], paused: ["主题已暂停", "Codex 正在使用原生外观", "offline"],
  "loading-theme": ["正在读取主题", "验证配置和背景图片", "busy"], "locating-codex": ["正在定位 Codex", "校验应用路径与 bundle ID", "busy"],
  "loading-pet-profile": ["正在读取宠物配置", "准备原生宠物桥接", "busy"],
  "stopping-codex": ["正在退出 Codex", "等待应用正常保存并退出", "busy"], "launching-codex": ["正在打开 Codex", "建立仅监听本机的调试会话", "busy"],
  "waiting-for-renderer": ["正在等待界面", "Codex 启动后将自动应用", "busy"], injecting: ["正在应用主题", "生成并注入受限样式", "busy"], "injecting-pet": ["正在挂接宠物", "保持原生外观并连接宠物能力", "busy"],
  active: ["主题已启用", "Helper 会在界面重载后自动恢复", "active"], error: ["应用失败", "查看错误并重试", "error"],
};

function paintStatus() {
  const status = state.status ?? { phase: "idle", app: {} };
  const [title, detail, visual] = PHASES[status.phase] ?? PHASES.idle;
  elements.phaseTitle.textContent = status.phase === "active" && status.activeMode === "pet-only" ? "宠物增强已启用" : title;
  elements.phaseDetail.textContent = status.lastError ?? detail;
  elements.stateSymbol.textContent = visual === "active" ? "✓" : visual === "busy" ? "↻" : visual === "error" ? "!" : "○";
  elements.runtimeChip.dataset.state = visual;
  elements.runtimeLabel.textContent = status.app.debugReady
    ? `Codex 已连接 · ${status.nativePet?.installed ? "原生宠物已挂接" : `${status.app.rendererCount} 个界面`}`
    : status.app.running ? "Codex 正在运行 · 尚未连接" : "Codex 未运行";
  const measured = status.lastResult?.find((item) => item.result?.viewport)?.result;
  const nativeUi = status.nativeUi ?? measured?.nativeUi;
  const nativeUiSignature = nativeUi ? JSON.stringify(nativeUi) : null;
  const nativeUiChanged = nativeUiSignature !== state.nativeUiSignature;
  if (nativeUiChanged) {
    state.nativeUi = nativeUi ? structuredClone(nativeUi) : null;
    state.nativeUiSignature = nativeUiSignature;
  }
  const viewport = status.viewport ?? measured?.viewport;
  if (viewport && Number.isFinite(viewport.width) && Number.isFinite(viewport.height)
    && viewport.width >= 640 && viewport.height >= 480 && viewport.width <= 5000 && viewport.height <= 3000) {
    state.codexViewport = { width: Math.round(viewport.width), height: Math.round(viewport.height) };
    const layout = status.layout ?? measured?.layout;
    if (layout) state.codexLayout = structuredClone(layout);
    applyCodexLayout(state.codexLayout, state.codexViewport);
    applyNativeUiLayout();
    requestAnimationFrame(() => { fitPreviewCanvas(); paintModuleOffsets(); });
  }
  if (nativeUiChanged) {
    renderPreviewCards();
    paintHomeIcon();
    paintSidebar();
  }
  renderThemes();
  paintPetPage();
}

async function refreshStatus() {
  try {
    state.status = await api("/api/status");
    paintStatus();
  } catch (error) {
    elements.runtimeChip.dataset.state = "error";
    elements.runtimeLabel.textContent = "本地 Helper 连接中断";
  }
}

function updateInlineDraft(path, rawValue) {
  const limits = { "sidebar.brand": 24, "copy.kicker": 40, "copy.headline": 80, "copy.subtitle": 140 };
  const max = path.startsWith("sidebar.action.") ? 24 : path.startsWith("widget.") ? 140 : limits[path] ?? 80;
  const value = rawValue.replace(/\s+/g, " ").trim().slice(0, max);
  if (!value) return false;
  if (path === "sidebar.brand") state.draft.sidebar.brand = value;
  else if (path.startsWith("copy.")) state.draft.copy[path.split(".")[1]] = value;
  else if (path.startsWith("card.")) {
    materializeCardLabels()[Number(path.split(".")[1])] = value;
  } else if (path.startsWith("sidebar.action.")) {
    state.draft.sidebar.actions[path.split(".")[2]].label = value;
  } else if (path.startsWith("widget.") && path.endsWith(".text")) {
    const widget = state.draft.widgets.find((candidate) => candidate.id === path.split(".")[1]);
    if (!widget || widget.type !== "text") return false;
    widget.text = value;
  }
  return true;
}

function cyclePreviewIcon(editable) {
  const [kind, rawKey] = editable.dataset.iconEdit.split(".");
  if (kind === "card") {
    const index = Number(rawKey);
    const options = Object.keys(CARD_ICON_OPTIONS);
    const current = state.draft.welcome.cardIcons[index];
    state.draft.welcome.cardIcons[index] = options[(options.indexOf(current) + 1) % options.length];
    renderPreviewCards();
    renderCardControls(true);
  } else if (kind === "sidebar") {
    const options = Object.keys(SIDEBAR_ICON_OPTIONS);
    const config = state.draft.sidebar.actions[rawKey];
    config.icon = options[(options.indexOf(config.icon) + 1) % options.length];
    paintSidebar();
    renderSidebarControls(true);
  }
  setDirty(true);
}

function handlePreviewDoubleClick(event) {
  if (elements.preview.classList.contains("clean") || performance.now() < state.previewClickGuardUntil) return;
  const icon = event.target.closest("[data-icon-edit]");
  if (icon) {
    selectModule(icon.closest("[data-studio-module]")?.dataset.studioModule ?? state.selectedModule, { scroll: true });
    cyclePreviewIcon(icon);
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  beginInlineEdit(event);
}

function beginInlineEdit(event) {
  if (elements.preview.classList.contains("clean") || performance.now() < state.previewClickGuardUntil) return;
  const editable = event.target.closest("[data-inline-edit]");
  if (!editable) return;
  selectModule(editable.closest("[data-studio-module]")?.dataset.studioModule ?? state.selectedModule, { scroll: true });
  editable.dataset.editOriginal = editable.textContent ?? "";
  editable.contentEditable = "true";
  editable.focus();
  const selection = window.getSelection();
  const range = document.createRange();
  range.selectNodeContents(editable);
  selection.removeAllRanges();
  selection.addRange(range);
  event.preventDefault();
  event.stopPropagation();
}

function handleInlineInput(event) {
  const editable = event.target.closest('[contenteditable][data-inline-edit]:not([contenteditable="false"])');
  if (!editable) return;
  if (updateInlineDraft(editable.dataset.inlineEdit, editable.textContent ?? "")) {
    setDirty(true);
    if (editable.dataset.inlineEdit === "sidebar.brand") elements.sidebarBrand.value = state.draft.sidebar.brand;
    const copyKey = editable.dataset.inlineEdit.startsWith("copy.") ? editable.dataset.inlineEdit.split(".")[1] : null;
    if (copyKey) $(`[data-copy="${copyKey}"]`).value = state.draft.copy[copyKey];
    if (editable.dataset.inlineEdit.startsWith("card.")) renderCardControls(true);
    if (editable.dataset.inlineEdit.startsWith("sidebar.action.")) renderSidebarControls(true);
    if (editable.dataset.inlineEdit.startsWith("widget.")) {
      const widget = selectedWidget();
      if (widget && document.activeElement !== elements.widgetText) elements.widgetText.value = widget.text;
    }
  }
}

function finishInlineEdit(event) {
  const editable = event.target.closest('[contenteditable][data-inline-edit]:not([contenteditable="false"])');
  if (!editable) return;
  if (!updateInlineDraft(editable.dataset.inlineEdit, editable.textContent ?? "")) {
    editable.textContent = editable.dataset.editOriginal ?? "";
    updateInlineDraft(editable.dataset.inlineEdit, editable.textContent);
  }
  editable.contentEditable = "false";
  delete editable.dataset.editOriginal;
  updatePreview();
}

function keyInlineEdit(event) {
  const editable = event.target.closest('[contenteditable][data-inline-edit]:not([contenteditable="false"])');
  if (!editable) return;
  if (event.key === "Escape") {
    editable.textContent = editable.dataset.editOriginal ?? editable.textContent;
    editable.blur();
    event.preventDefault();
  } else if (event.key === "Enter" && !event.isComposing) {
    editable.blur();
    event.preventDefault();
  }
}

function moduleDragBounds(main, module, position, key) {
  const mainRect = main.getBoundingClientRect();
  const moduleRect = module.getBoundingClientRect();
  const edge = Math.max(6, Math.min(mainRect.width, mainRect.height) * .012);
  const isAbsolute = position.mode === "absolute";
  const widget = isAbsolute ? selectedWidget(key) : null;
  const anchor = widget?.anchor === "welcome" ? elements.previewWelcomeCopy
    : widget?.anchor === "cards" ? elements.previewSuggestions
      : widget?.anchor === "composer" ? elements.mockComposer
        : main;
  const referenceRect = isAbsolute ? anchor.getBoundingClientRect() : mainRect;
  const currentX = referenceRect.width * (isAbsolute ? position.value.positionX : position.value.offsetX) / 100;
  const currentY = referenceRect.height * (isAbsolute ? position.value.positionY : position.value.offsetY) / 100;
  const base = {
    left: moduleRect.left - currentX,
    right: moduleRect.right - currentX,
    top: moduleRect.top - currentY,
    bottom: moduleRect.bottom - currentY,
  };
  const composerRect = elements.mockComposer.getBoundingClientRect();
  const usableBottom = widget?.anchor === "composer" ? mainRect.bottom - edge : Math.min(mainRect.bottom - edge, composerRect.top - edge);
  const percentX = (pixels) => pixels / Math.max(1, referenceRect.width) * 100;
  const percentY = (pixels) => pixels / Math.max(1, referenceRect.height) * 100;
  const normalize = (minimum, maximum) => {
    if (minimum <= maximum) return [clamp(minimum, -100, 100), clamp(maximum, -100, 100)];
    const fixed = clamp((minimum + maximum) / 2, -100, 100);
    return [fixed, fixed];
  };
  const [minX, maxX] = normalize(percentX(mainRect.left + edge - base.left), percentX(mainRect.right - edge - base.right));
  const [minY, maxY] = normalize(percentY(mainRect.top + edge - base.top), percentY(usableBottom - base.bottom));
  return { minX, maxX, minY, maxY, width: referenceRect.width, height: referenceRect.height };
}

function beginModuleDrag(event) {
  if (event.button !== 0) return;
  const module = event.target.closest("[data-studio-module]");
  if (!module || !elements.preview.contains(module)) return;
  const key = module.dataset.studioModule;
  selectModule(key, { additive: event.metaKey || event.ctrlKey || event.shiftKey, preserveExisting: true });
  if (elements.preview.classList.contains("clean") || module.dataset.moduleDraggable !== "true"
    || event.target.closest('[contenteditable]:not([contenteditable="false"]), input, textarea, select')) return;
  const main = elements.preview.querySelector(".mock-main");
  const position = modulePosition(key);
  if (!position || !["offset", "absolute"].includes(position.mode)) return;
  const keys = selectedModuleKeys();
  const entries = keys.map((entryKey) => {
    const entryElement = elements.preview.querySelector(`[data-studio-module="${entryKey}"]`);
    const entryPosition = modulePosition(entryKey);
    if (!entryElement || entryElement.dataset.moduleDraggable !== "true" || !["offset", "absolute"].includes(entryPosition?.mode)) return null;
    return {
      key: entryKey,
      element: entryElement,
      mode: entryPosition.mode,
      offsetX: entryPosition.mode === "absolute" ? entryPosition.value.positionX : entryPosition.value.offsetX,
      offsetY: entryPosition.mode === "absolute" ? entryPosition.value.positionY : entryPosition.value.offsetY,
      bounds: moduleDragBounds(main, entryElement, entryPosition, entryKey),
    };
  }).filter(Boolean);
  if (!entries.length) return;
  state.moduleDrag = {
    pointerId: event.pointerId,
    key,
    element: module,
    entries,
    startX: event.clientX,
    startY: event.clientY,
    threshold: event.pointerType === "touch" ? 9 : 6,
    started: false,
  };
}

function moveModule(event) {
  const drag = state.moduleDrag;
  if (!drag || drag.pointerId !== event.pointerId) return;
  const deltaX = event.clientX - drag.startX;
  const deltaY = event.clientY - drag.startY;
  if (!drag.started && Math.hypot(deltaX, deltaY) < drag.threshold) return;
  if (!drag.started) {
    drag.started = true;
    try { drag.element.setPointerCapture(event.pointerId); } catch {}
    drag.entries.forEach((entry) => entry.element.classList.add("dragging"));
    elements.preview.classList.add("studio-drag-active");
    document.body.classList.add("studio-dragging");
  }
  const minDeltaX = Math.max(...drag.entries.map((entry) => (entry.bounds.minX - entry.offsetX) * entry.bounds.width / 100));
  const maxDeltaX = Math.min(...drag.entries.map((entry) => (entry.bounds.maxX - entry.offsetX) * entry.bounds.width / 100));
  const minDeltaY = Math.max(...drag.entries.map((entry) => (entry.bounds.minY - entry.offsetY) * entry.bounds.height / 100));
  const maxDeltaY = Math.min(...drag.entries.map((entry) => (entry.bounds.maxY - entry.offsetY) * entry.bounds.height / 100));
  let moveX = clamp(deltaX, minDeltaX, maxDeltaX);
  let moveY = clamp(deltaY, minDeltaY, maxDeltaY);
  const primary = drag.entries[0];
  if (Math.abs(primary.offsetX * primary.bounds.width / 100 + moveX) < 7) moveX = clamp(-primary.offsetX * primary.bounds.width / 100, minDeltaX, maxDeltaX);
  if (Math.abs(primary.offsetY * primary.bounds.height / 100 + moveY) < 7) moveY = clamp(-primary.offsetY * primary.bounds.height / 100, minDeltaY, maxDeltaY);
  let changed = false;
  for (const entry of drag.entries) {
    const position = modulePosition(entry.key)?.value;
    if (!position) continue;
    const nextX = Math.round((entry.offsetX + moveX / entry.bounds.width * 100) * 10) / 10;
    const nextY = Math.round((entry.offsetY + moveY / entry.bounds.height * 100) * 10) / 10;
    const currentX = entry.mode === "absolute" ? position.positionX : position.offsetX;
    const currentY = entry.mode === "absolute" ? position.positionY : position.offsetY;
    if (nextX === currentX && nextY === currentY) continue;
    changed = true;
    if (entry.mode === "absolute") {
      position.positionX = nextX;
      position.positionY = nextY;
      entry.element.style.setProperty("--widget-x", `${nextX}%`);
      entry.element.style.setProperty("--widget-y", `${nextY}%`);
    } else {
      position.offsetX = nextX;
      position.offsetY = nextY;
    }
  }
  if (changed) {
    setDirty(true);
    paintModuleOffsets();
  }
  event.preventDefault();
}

function endModuleDrag(event) {
  const drag = state.moduleDrag;
  if (!drag || drag.pointerId !== event.pointerId) return;
  state.moduleDrag = null;
  drag.entries.forEach((entry) => entry.element.classList.remove("dragging"));
  if (drag.element.hasPointerCapture(event.pointerId)) drag.element.releasePointerCapture(event.pointerId);
  elements.preview.classList.remove("studio-drag-active");
  document.body.classList.remove("studio-dragging");
  if (drag.started) {
    state.previewClickGuardUntil = performance.now() + 320;
    if (drag.entries.some((entry) => entry.mode === "absolute")) renderWidgets();
    paintWidgetAnchors();
  }
}

function marqueeCandidates() {
  return $$('[data-studio-module]').filter((element) => {
    const key = element.dataset.studioModule;
    if (["sidebar", "composer"].includes(key)) return false;
    if (key === "cards" && cardLabels().length) return false;
    const rect = element.getBoundingClientRect();
    return rect.width > 1 && rect.height > 1 && getComputedStyle(element).display !== "none";
  });
}

function selectAllCanvasModules() {
  const keys = marqueeCandidates().map((element) => element.dataset.studioModule);
  setModuleSelection(keys, { primary: keys.at(-1) ?? null });
}

function resetSelectedPositions() {
  let changed = false;
  for (const key of selectedModuleKeys()) {
    const position = modulePosition(key);
    if (position?.mode === "offset") {
      Object.assign(position.value, { offsetX: 0, offsetY: 0 });
      changed = true;
    } else if (position?.mode === "absolute") {
      Object.assign(position.value, { positionX: 40, positionY: 28 });
      changed = true;
    }
  }
  if (!changed) return;
  setDirty(true);
  updatePreview();
}

function beginMarqueeSelection(event) {
  if (event.button !== 0 || elements.preview.classList.contains("clean") || state.moduleDrag) return;
  if (event.target.closest("[data-studio-module], input, textarea, select, button, [contenteditable]")) return;
  const main = event.target.closest(".mock-main");
  if (!main || !elements.preview.contains(main)) return;
  state.marqueeDrag = {
    pointerId: event.pointerId,
    element: main,
    startX: event.clientX,
    startY: event.clientY,
    baseKeys: event.metaKey || event.ctrlKey || event.shiftKey ? selectedModuleKeys() : [],
    threshold: event.pointerType === "touch" ? 9 : 5,
    started: false,
  };
}

function moveMarqueeSelection(event) {
  const drag = state.marqueeDrag;
  if (!drag || drag.pointerId !== event.pointerId || state.moduleDrag) return;
  const deltaX = event.clientX - drag.startX;
  const deltaY = event.clientY - drag.startY;
  if (!drag.started && Math.hypot(deltaX, deltaY) < drag.threshold) return;
  if (!drag.started) {
    drag.started = true;
    try { drag.element.setPointerCapture(event.pointerId); } catch {}
    elements.selectionMarquee.hidden = false;
    document.body.classList.add("studio-selecting");
  }
  const previewRect = elements.preview.getBoundingClientRect();
  const mainRect = drag.element.getBoundingClientRect();
  const left = clamp(Math.min(drag.startX, event.clientX), mainRect.left, mainRect.right);
  const right = clamp(Math.max(drag.startX, event.clientX), mainRect.left, mainRect.right);
  const top = clamp(Math.min(drag.startY, event.clientY), mainRect.top, mainRect.bottom);
  const bottom = clamp(Math.max(drag.startY, event.clientY), mainRect.top, mainRect.bottom);
  elements.selectionMarquee.style.left = `${left - previewRect.left}px`;
  elements.selectionMarquee.style.top = `${top - previewRect.top}px`;
  elements.selectionMarquee.style.width = `${Math.max(0, right - left)}px`;
  elements.selectionMarquee.style.height = `${Math.max(0, bottom - top)}px`;
  const hits = marqueeCandidates().filter((element) => {
    const rect = element.getBoundingClientRect();
    return rect.right >= left && rect.left <= right && rect.bottom >= top && rect.top <= bottom;
  }).map((element) => element.dataset.studioModule);
  const keys = [...new Set([...drag.baseKeys, ...hits])];
  setModuleSelection(keys, { primary: hits.at(-1) ?? drag.baseKeys.at(-1) ?? null });
  event.preventDefault();
}

function endMarqueeSelection(event) {
  const drag = state.marqueeDrag;
  if (!drag || drag.pointerId !== event.pointerId) return;
  state.marqueeDrag = null;
  if (drag.element.hasPointerCapture(event.pointerId)) drag.element.releasePointerCapture(event.pointerId);
  elements.selectionMarquee.hidden = true;
  elements.selectionMarquee.removeAttribute("style");
  document.body.classList.remove("studio-selecting");
  if (drag.started) {
    state.previewClickGuardUntil = performance.now() + 320;
  } else if (!drag.baseKeys.length) {
    setModuleSelection([]);
  }
}

function guardPreviewClick(event) {
  if (performance.now() >= state.previewClickGuardUntil) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}

function handlePreviewClick(event) {
  if (elements.preview.classList.contains("clean") || performance.now() < state.previewClickGuardUntil) return;
  const module = event.target.closest("[data-studio-module]");
  if (!module || !elements.preview.contains(module)) return;
  const key = module.dataset.studioModule;
  selectModule(key, { scroll: true, flash: true, additive: event.metaKey || event.ctrlKey || event.shiftKey });
}

function closeStudioPetMenu() {
  const menu = $("#studio-pet-context-menu");
  if (!menu) return;
  menu.hidden = true;
  menu.dataset.open = "false";
  elements.previewPetDock.dataset.selectedPet = "";
}

function closeStudioFriendPanel() {
  const panel = $("#studio-friend-panel");
  if (panel) {
    panel.hidden = true;
    panel.dataset.open = "false";
  }
  elements.previewFriendEntry.dataset.open = "false";
  elements.previewFriendEntry.setAttribute("aria-expanded", "false");
}

function ensureStudioFriendPanel() {
  let panel = $("#studio-friend-panel");
  if (!panel) {
    panel = document.createElement("aside");
    panel.id = "studio-friend-panel";
    panel.className = "studio-friend-panel";
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "宠物串门");
    panel.innerHTML = '<strong>宠物好友与串门</strong><p data-studio-friend-status></p><p>Studio 负责预览访客动作；应用到 Codex 后，可使用好友码、申请、在线状态和真实串门邀请。</p><div><button type="button" data-studio-friend-action="visit">预览到访</button><button type="button" data-studio-friend-action="meet">预览互动</button><button type="button" data-studio-friend-action="send">预览送客</button><button type="button" data-studio-friend-action="settings">访客设置</button></div>';
    document.body.append(panel);
    panel.addEventListener("click", (event) => {
      const button = event.target.closest("[data-studio-friend-action]");
      if (!button) return;
      runStudioPetAction(button.dataset.studioFriendAction, "primary");
      if (button.dataset.studioFriendAction === "settings") closeStudioFriendPanel();
      else paintStudioFriendPanel(panel);
    });
  }
  return panel;
}

function paintStudioFriendPanel(panel = $("#studio-friend-panel")) {
  if (!panel) return;
  const visitor = state.draft.pet.buddy;
  const status = !visitor.enabled
    ? "尚未配置访客宠物。"
    : state.previewVisitStatus === "arriving"
      ? `${visitor.name} 正在到访。`
      : state.previewVisitStatus === "departing"
        ? `${visitor.name} 正在回家。`
        : state.previewVisitorPresent
          ? `${visitor.name} 正在串门，已互动 ${state.previewVisitInteractions} 次。`
          : `${visitor.name} 已准备好，等待邀请。`;
  panel.querySelector("[data-studio-friend-status]").textContent = `${state.draft.pet.social.enabled ? "好友服务已启用" : "本地预览"} · ${status}`;
  const visit = panel.querySelector('[data-studio-friend-action="visit"]');
  const meet = panel.querySelector('[data-studio-friend-action="meet"]');
  const send = panel.querySelector('[data-studio-friend-action="send"]');
  if (visit) {
    visit.disabled = !visitor.enabled || state.previewVisitorPresent;
    visit.textContent = visitor.enabled ? (state.previewVisitorPresent ? "访客已到访" : "预览到访") : "先配置访客";
  }
  if (meet) meet.disabled = !visitor.enabled;
  if (send) send.disabled = !state.previewVisitorPresent;
}

function toggleStudioFriendPanel() {
  const panel = ensureStudioFriendPanel();
  const open = panel.dataset.open !== "true";
  paintStudioFriendPanel(panel);
  const rect = elements.previewFriendEntry.getBoundingClientRect();
  panel.style.left = `${Math.max(8, Math.min(rect.right - 270, window.innerWidth - 290))}px`;
  panel.style.top = `${Math.max(8, rect.top - 178)}px`;
  panel.hidden = !open;
  panel.dataset.open = String(open);
  elements.previewFriendEntry.dataset.open = String(open);
  elements.previewFriendEntry.setAttribute("aria-expanded", String(open));
}

function previewPetKeyFromTarget(target) {
  const hit = target.closest?.(".buddy-pet, .buddy-pet-placeholder, .primary-pet, .primary-pet-placeholder");
  if (hit?.classList.contains("buddy-pet") || hit?.classList.contains("buddy-pet-placeholder")) return "buddy";
  if (hit?.classList.contains("primary-pet") || hit?.classList.contains("primary-pet-placeholder")) return "primary";
  return state.draft.pet.enabled ? "primary" : "buddy";
}

function ensureStudioPetMenu() {
  let menu = $("#studio-pet-context-menu");
  if (!menu) {
    menu = document.createElement("div");
    menu.id = "studio-pet-context-menu";
    menu.className = "studio-pet-context-menu";
    menu.hidden = true;
    menu.setAttribute("role", "menu");
    document.body.append(menu);
    menu.addEventListener("click", (event) => {
      const button = event.target.closest("[data-studio-pet-action]");
      if (!button) return;
      runStudioPetAction(button.dataset.studioPetAction, menu.dataset.petKey || "primary");
      closeStudioPetMenu();
    });
    menu.addEventListener("contextmenu", (event) => event.preventDefault());
  }
  return menu;
}

function pulseStudioPet(key) {
  elements.previewPetDock.dataset.selectedPet = key;
  const stage = elements.previewPetDock.querySelector(".mock-pet-stage");
  stage.dataset.petting = "true";
  clearTimeout(stage._studioPetTimer);
  stage._studioPetTimer = setTimeout(() => {
    stage.dataset.petting = "false";
    elements.previewPetDock.dataset.selectedPet = "";
  }, 560);
}

function runStudioPetAction(action, key) {
  const target = key === "buddy" ? state.draft.pet.buddy : state.draft.pet;
  if (action === "settings") {
    selectModule("pet", { scroll: true, flash: true });
    return;
  }
  if (action === "image") {
    (key === "buddy" ? elements.buddyPetImagePicker : elements.petImagePicker).click();
    selectModule("pet", { scroll: true, flash: true });
    return;
  }
  if (action === "friend") {
    toggleStudioFriendPanel();
    return;
  }
  if (action === "visit") {
    if (!state.draft.pet.buddy.enabled) {
      selectModule("pet", { scroll: true, flash: true });
      toast("请先配置访客宠物");
      return;
    }
    if (!state.draft.rightSidebar.enabled) {
      state.draft.rightSidebar.enabled = true;
      setDirty(true);
    }
    state.previewVisitorPresent = true;
    state.previewVisitStatus = "arriving";
    state.previewVisitInteractions = 0;
    updatePreview();
    pulseStudioPet("buddy");
    clearTimeout(elements.previewPetDock._studioVisitTimer);
    elements.previewPetDock._studioVisitTimer = setTimeout(() => {
      state.previewVisitStatus = "visiting";
      updatePreview();
      paintStudioFriendPanel();
    }, 720);
    toast(`${state.draft.pet.buddy.name} 来串门了`);
    return;
  }
  if (action === "motion") {
    const order = ["none", "float", "breathe"];
    target.motion = order[(Math.max(0, order.indexOf(target.motion)) + 1) % order.length];
    setDirty(true);
    updatePreview();
    toast(`已切换为${target.motion === "none" ? "静止" : target.motion === "float" ? "漂浮" : "呼吸"}`);
    return;
  }
  if (action === "meet") {
    if (!state.draft.pet.buddy.enabled) {
      selectModule("pet", { scroll: true, flash: true });
      toast("请先配置访客宠物");
      return;
    }
    if (!state.draft.rightSidebar.enabled) {
      state.draft.rightSidebar.enabled = true;
      setDirty(true);
    }
    if (!state.previewVisitorPresent) {
      state.previewVisitorPresent = true;
      state.previewVisitStatus = "arriving";
    }
    state.previewVisitInteractions += 1;
    updatePreview();
    pulseStudioPet("primary");
    setTimeout(() => pulseStudioPet("buddy"), 120);
    clearTimeout(elements.previewPetDock._studioVisitTimer);
    elements.previewPetDock._studioVisitTimer = setTimeout(() => {
      state.previewVisitStatus = "visiting";
      updatePreview();
      paintStudioFriendPanel();
    }, 720);
    toast(`已互动 ${state.previewVisitInteractions} 次`);
    return;
  }
  if (action === "send") {
    if (!state.previewVisitorPresent) return;
    state.previewVisitStatus = "departing";
    updatePreview();
    clearTimeout(elements.previewPetDock._studioVisitTimer);
    elements.previewPetDock._studioVisitTimer = setTimeout(() => {
      state.previewVisitorPresent = false;
      state.previewVisitStatus = "away";
      updatePreview();
      paintStudioFriendPanel();
    }, 760);
    toast(`${state.draft.pet.buddy.name} 回家了`);
    return;
  }
  if (action === "pat") {
    pulseStudioPet(key);
  }
}

function handlePreviewPetContextMenu(event) {
  if (elements.preview.classList.contains("clean")) return;
  const petArea = event.target.closest(".mock-pet-dock");
  if (!petArea || !elements.previewPetDock.contains(petArea)) return;
  event.preventDefault();
  event.stopPropagation();
  closeStudioFriendPanel();
  const key = previewPetKeyFromTarget(event.target);
  const pet = key === "buddy" ? state.draft.pet.buddy : state.draft.pet;
  const menu = ensureStudioPetMenu();
  const item = (action, label) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.studioPetAction = action;
    button.setAttribute("role", "menuitem");
    button.textContent = label;
    return button;
  };
  menu.dataset.petKey = key;
  menu.replaceChildren(
    item("pat", `摸摸 ${pet.name}`),
    item("friend", "打开串门面板"),
    item(state.previewVisitorPresent ? "meet" : "visit", state.previewVisitorPresent ? "和访客互动" : "邀请访客串门"),
    ...(state.previewVisitorPresent ? [item("send", "送访客回家")] : []),
    item("image", key === "buddy" ? "换访客图片" : "换宠物图片"),
    item("motion", "切换动作"),
    item("settings", "打开宠物设置"),
  );
  menu.hidden = false;
  menu.dataset.open = "true";
  const margin = 8;
  menu.style.left = "0px";
  menu.style.top = "0px";
  const rect = menu.getBoundingClientRect();
  menu.style.left = `${Math.max(margin, Math.min(event.clientX, window.innerWidth - rect.width - margin))}px`;
  menu.style.top = `${Math.max(margin, Math.min(event.clientY, window.innerHeight - rect.height - margin))}px`;
  elements.previewPetDock.dataset.selectedPet = key;
  selectModule("pet", { scroll: true, flash: true });
}

function bindControls() {
  for (const button of $$('[data-workspace-view]')) button.addEventListener("click", () => switchWorkspace(button.dataset.workspaceView));
  elements.search.addEventListener("input", renderThemes);
  elements.newTheme.addEventListener("click", () => { createDraft(); elements.picker.click(); });
  elements.imageDrop.addEventListener("click", () => elements.picker.click());
  elements.picker.addEventListener("change", () => chooseImage(elements.picker.files?.[0]));
  elements.addWidget.addEventListener("click", () => elements.widgetPicker.click());
  elements.addTextWidget.addEventListener("click", addTextWidget);
  elements.quickSelectAll.addEventListener("click", selectAllCanvasModules);
  elements.quickAddImage.addEventListener("click", () => elements.widgetPicker.click());
  elements.quickAddText.addEventListener("click", addTextWidget);
  elements.quickResetSelection.addEventListener("click", resetSelectedPositions);
  elements.quickDeleteSelection.addEventListener("click", removeSelectedComponent);
  elements.widgetPicker.addEventListener("change", () => chooseWidgetImage(elements.widgetPicker.files?.[0]));
  elements.petImageButton.addEventListener("click", () => elements.petImagePicker.click());
  elements.petImagePicker.addEventListener("change", () => choosePetImage(elements.petImagePicker.files?.[0]));
  for (const button of $$('[data-pet-style]')) button.addEventListener("click", () => choosePetStyle(button.dataset.petStyle));
  elements.buddyPetImageButton.addEventListener("click", () => elements.buddyPetImagePicker.click());
  elements.buddyPetImagePicker.addEventListener("change", () => choosePetImage(elements.buddyPetImagePicker.files?.[0], "buddy"));
  elements.name.addEventListener("input", () => { state.draft.name = elements.name.value; setDirty(true); });
  elements.extract.addEventListener("click", async () => {
    if (!state.imageDataUrl) return;
    try {
      const image = await loadImage(state.imageDataUrl); const canvas = document.createElement("canvas");
      const scale = 64 / Math.max(image.width, image.height); canvas.width = Math.max(1, image.width * scale); canvas.height = Math.max(1, image.height * scale);
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height); state.draft.palette = extractPalette(canvas); setDirty(true); updatePreview();
    } catch (error) { toast(error.message); }
  });
  for (const input of $$('[data-color]')) input.addEventListener("input", () => { state.draft.palette[input.dataset.color] = input.value.toUpperCase(); setDirty(true); updatePreview(); });
  for (const input of $$('[data-color-text]')) input.addEventListener("change", () => {
    if (/^#[0-9a-f]{6}$/i.test(input.value)) { state.draft.palette[input.dataset.colorText] = input.value.toUpperCase(); setDirty(true); }
    else toast("颜色必须是六位十六进制"); updatePreview();
  });
  for (const input of $$('[data-range]')) input.addEventListener("input", () => { state.draft.material[input.dataset.range] = Number(input.value); setDirty(true); updatePreview(); });
  for (const input of $$('[data-copy]')) input.addEventListener("input", () => { state.draft.copy[input.dataset.copy] = input.value; setDirty(true); updatePreview(); });
  elements.sidebarBrand.addEventListener("input", () => {
    if (!elements.sidebarBrand.value.trim()) return;
    state.draft.sidebar.brand = elements.sidebarBrand.value.slice(0, 24);
    setDirty(true);
    paintSidebar();
  });
  elements.sidebarBrand.addEventListener("change", () => { elements.sidebarBrand.value = state.draft.sidebar.brand; });
  elements.addCard.addEventListener("click", addCard);
  elements.selectAllCards.addEventListener("click", () => selectAllCards());
  elements.resetSelectedCards.addEventListener("click", resetSelectedCardComponents);
  elements.deleteSelectedCards.addEventListener("click", () => removeCards(normalizedSelectedCards()));
  for (const button of $$('[data-welcome-align]')) button.addEventListener("click", () => { state.draft.welcome.alignment = button.dataset.welcomeAlign; setDirty(true); paintWelcomePlacement(); });
  for (const input of $$('[data-welcome-visibility]')) input.addEventListener("change", () => {
    state.draft.welcome.visibility[input.dataset.welcomeVisibility] = input.checked;
    setDirty(true);
    paintWelcomeVisibility();
    requestAnimationFrame(paintModuleOffsets);
  });
  for (const button of $$('[data-composer-style]')) button.addEventListener("click", () => {
    state.draft.composer.style = button.dataset.composerStyle;
    setDirty(true);
    updatePreview();
  });
  for (const input of $$('[data-composer-range]')) input.addEventListener("input", () => {
    state.draft.composer[input.dataset.composerRange] = Number(input.value);
    setDirty(true);
    updatePreview();
  });
  for (const button of $$('[data-shell-preset]')) button.addEventListener("click", () => {
    state.draft.shell.preset = button.dataset.shellPreset;
    if (button.dataset.shellPreset === "classic-blue" && !state.draft.shell.topbar.visible && !state.draft.rightSidebar.enabled && !state.draft.shell.statusbar.visible) {
      state.draft.shell.topbar.visible = true;
      state.draft.rightSidebar.enabled = true;
      state.draft.shell.statusbar.visible = true;
    }
    setDirty(true);
    updatePreview();
  });
  for (const input of $$('[data-shell-visibility]')) input.addEventListener("change", () => {
    state.draft.shell[input.dataset.shellVisibility].visible = input.checked;
    setDirty(true);
    updatePreview();
  });
  const bindShellText = (input, getTarget, key) => {
    input.addEventListener("input", () => {
      if (!input.value.trim()) return;
      const target = getTarget();
      target[key] = input.value;
      setDirty(true);
      updatePreview();
    });
    input.addEventListener("change", () => { input.value = getTarget()[key]; });
  };
  bindShellText(elements.shellTitle, () => state.draft.shell, "title");
  bindShellText(elements.petDockTitle, () => state.draft.shell.petDock, "title");
  bindShellText(elements.petDockPlaceholder, () => state.draft.shell.petDock, "placeholder");
  bindShellText(elements.shellStatusText, () => state.draft.shell.statusbar, "text");
  elements.petDockWidth.addEventListener("input", () => {
    state.draft.shell.petDock.width = Number(elements.petDockWidth.value);
    setDirty(true);
    updatePreview();
  });
  elements.typeScale.addEventListener("input", () => {
    state.draft.typography.scale = Number(elements.typeScale.value);
    setDirty(true);
    updatePreview();
  });
  elements.uiFont.addEventListener("change", () => { state.draft.typography.ui = elements.uiFont.value; setDirty(true); updatePreview(); });
  elements.codeFont.addEventListener("change", () => { state.draft.typography.code = elements.codeFont.value; setDirty(true); updatePreview(); });
  elements.rightSidebarEnabled.addEventListener("change", () => {
    state.draft.rightSidebar.enabled = elements.rightSidebarEnabled.checked;
    setDirty(true);
    updatePreview();
  });
  elements.rightSidebarTitle.addEventListener("input", () => {
    if (!elements.rightSidebarTitle.value.trim()) return;
    state.draft.rightSidebar.title = elements.rightSidebarTitle.value.slice(0, 32);
    setDirty(true);
    updatePreview();
  });
  elements.rightSidebarWidth.addEventListener("input", () => {
    state.draft.rightSidebar.width = Number(elements.rightSidebarWidth.value);
    setDirty(true);
    updatePreview();
  });
  elements.rightSidebarOpacity.addEventListener("input", () => {
    state.draft.rightSidebar.opacity = Number(elements.rightSidebarOpacity.value);
    setDirty(true);
    updatePreview();
  });
  for (const input of $$('[data-right-utility-visibility]')) input.addEventListener("change", () => {
    state.draft.rightSidebar.utilities[input.dataset.rightUtilityVisibility] = input.checked;
    setDirty(true);
    updatePreview();
  });
  elements.petEnabled.addEventListener("change", () => {
    state.draft.pet.enabled = elements.petEnabled.checked;
    if (!state.draft.pet.enabled) {
      state.draft.pet.care.enabled = false;
      state.draft.pet.buddy.enabled = false;
      state.draft.pet.social.enabled = false;
      state.previewVisitorPresent = false;
      state.previewVisitStatus = "away";
      state.previewVisitInteractions = 0;
    } else if (!state.draft.pet.care.enabled && !state.draft.pet.buddy.enabled && !state.draft.pet.social.enabled) {
      state.draft.pet.care.enabled = true;
    }
    setDirty(true);
    updatePreview();
  });
  elements.petName.addEventListener("input", () => {
    if (!elements.petName.value.trim()) return;
    state.draft.pet.name = elements.petName.value.slice(0, 32);
    setDirty(true);
    updatePreview();
  });
  elements.petSpeech.addEventListener("input", () => {
    if (!elements.petSpeech.value.trim()) return;
    state.draft.pet.speech = elements.petSpeech.value.slice(0, 80);
    setDirty(true);
    updatePreview();
  });
  elements.petScale.addEventListener("input", () => {
    state.draft.pet.scale = Number(elements.petScale.value);
    setDirty(true);
    updatePreview();
  });
  for (const button of $$('[data-pet-position]')) button.addEventListener("click", () => {
    state.draft.pet.position = button.dataset.petPosition;
    setDirty(true);
    updatePreview();
  });
  for (const button of $$('[data-pet-motion]')) button.addEventListener("click", () => {
    state.draft.pet.motion = button.dataset.petMotion;
    setDirty(true);
    updatePreview();
  });
  elements.petCareEnabled.addEventListener("change", () => {
    state.draft.pet.care.enabled = elements.petCareEnabled.checked;
    if (elements.petCareEnabled.checked) state.draft.pet.enabled = true;
    setDirty(true);
    updatePreview();
  });
  elements.petCareShowStatus.addEventListener("change", () => {
    state.draft.pet.care.showStatus = elements.petCareShowStatus.checked;
    setDirty(true);
    updatePreview();
  });
  elements.petCareDailyGoal.addEventListener("input", () => {
    state.draft.pet.care.dailyGoal = Number(elements.petCareDailyGoal.value);
    setDirty(true);
    updatePreview();
  });
  for (const button of $$('[data-pet-care-preview]')) button.addEventListener("click", () => runPetCarePreview(button.dataset.petCarePreview, button));
  elements.buddyPetPreset.addEventListener("change", () => {
    if (elements.buddyPetPreset.value === "custom") elements.buddyPetImagePicker.click();
    else chooseBuddyPetStyle(elements.buddyPetPreset.value);
  });
  elements.buddyPetEnabled.addEventListener("change", () => {
    state.draft.pet.buddy.enabled = elements.buddyPetEnabled.checked;
    if (state.draft.pet.buddy.enabled) {
      state.draft.pet.enabled = true;
      state.previewVisitorPresent = true;
      state.previewVisitStatus = "visiting";
      state.previewVisitInteractions = 0;
    } else {
      state.previewVisitorPresent = false;
      state.previewVisitStatus = "away";
      state.previewVisitInteractions = 0;
    }
    setDirty(true);
    updatePreview();
  });
  elements.buddyPetName.addEventListener("input", () => {
    if (!elements.buddyPetName.value.trim()) return;
    state.draft.pet.buddy.name = elements.buddyPetName.value.slice(0, 32);
    setDirty(true);
    updatePreview();
  });
  elements.buddyPetSpeech.addEventListener("input", () => {
    if (!elements.buddyPetSpeech.value.trim()) return;
    state.draft.pet.buddy.speech = elements.buddyPetSpeech.value.slice(0, 80);
    setDirty(true);
    updatePreview();
  });
  elements.buddyPetScale.addEventListener("input", () => {
    state.draft.pet.buddy.scale = Number(elements.buddyPetScale.value);
    setDirty(true);
    updatePreview();
  });
  for (const button of $$('[data-buddy-pet-position]')) button.addEventListener("click", () => {
    state.draft.pet.buddy.position = button.dataset.buddyPetPosition;
    setDirty(true);
    updatePreview();
  });
  for (const button of $$('[data-buddy-pet-motion]')) button.addEventListener("click", () => {
    state.draft.pet.buddy.motion = button.dataset.buddyPetMotion;
    setDirty(true);
    updatePreview();
  });
  elements.petInteractionEnabled.addEventListener("change", () => {
    state.draft.pet.interaction.enabled = elements.petInteractionEnabled.checked;
    setDirty(true);
    updatePreview();
  });
  elements.petInteractionSpeech.addEventListener("input", () => {
    if (!elements.petInteractionSpeech.value.trim()) return;
    state.draft.pet.interaction.speech = elements.petInteractionSpeech.value.slice(0, 80);
    setDirty(true);
    updatePreview();
  });
  elements.petSocialEnabled.addEventListener("change", () => {
    state.draft.pet.social.enabled = elements.petSocialEnabled.checked;
    if (state.draft.pet.social.enabled) state.draft.pet.enabled = true;
    setDirty(true);
    updatePreview();
  });
  elements.petSocialServiceUrl.addEventListener("input", () => {
    state.draft.pet.social.serviceUrl = elements.petSocialServiceUrl.value.slice(0, 200);
    elements.petSocialStatus.dataset.state = "";
    elements.petSocialStatus.textContent = "服务地址已修改，请测试连接。";
    setDirty(true);
  });
  elements.petSocialServiceUrl.addEventListener("change", () => {
    try {
      state.draft.pet.social.serviceUrl = normalizeSocialServiceUrl(elements.petSocialServiceUrl.value);
      elements.petSocialServiceUrl.value = state.draft.pet.social.serviceUrl;
    } catch (error) {
      elements.petSocialStatus.dataset.state = "error";
      elements.petSocialStatus.textContent = error.message;
    }
  });
  elements.petSocialTest.addEventListener("click", testSocialService);
  for (const input of $$('[data-surface-color]')) input.addEventListener("input", () => {
    state.draft.surfaces[input.dataset.surfaceColor] = input.value.toUpperCase();
    setDirty(true);
    updatePreview();
  });
  for (const input of $$('[data-surface-color-text]')) input.addEventListener("change", () => {
    if (/^#[0-9a-f]{6}$/i.test(input.value)) {
      state.draft.surfaces[input.dataset.surfaceColorText] = input.value.toUpperCase();
      setDirty(true);
    } else toast("颜色必须是六位十六进制");
    updatePreview();
  });
  elements.shellTools.addEventListener("click", () => {
    elements.inspectorShell.scrollIntoView({ behavior: "smooth", block: "start" });
    flashInspector(elements.inspectorShell);
  });
  for (const button of $$('[data-module-select]')) button.addEventListener("click", () => selectModule(button.dataset.moduleSelect, { scroll: true }));
  elements.moduleReset.addEventListener("click", resetSelectedPositions);
  elements.moduleDelete.addEventListener("click", removeSelectedComponent);
  elements.widgetName.addEventListener("input", () => {
    const widget = selectedWidget();
    if (!widget || !elements.widgetName.value.trim()) return;
    widget.name = elements.widgetName.value.slice(0, 48);
    setDirty(true);
    renderWidgets();
    paintModuleSelection();
  });
  elements.widgetText.addEventListener("input", () => {
    const widget = selectedWidget();
    if (!widget || widget.type !== "text" || !elements.widgetText.value.trim()) return;
    widget.text = elements.widgetText.value.slice(0, 140);
    setDirty(true);
    renderWidgets();
    paintModuleSelection();
  });
  elements.widgetWidth.addEventListener("input", () => {
    const widget = selectedWidget();
    if (!widget) return;
    widget.width = Number(elements.widgetWidth.value);
    setDirty(true);
    renderWidgets();
    paintModuleSelection();
  });
  elements.widgetOpacity.addEventListener("input", () => {
    const widget = selectedWidget();
    if (!widget) return;
    widget.opacity = Number(elements.widgetOpacity.value);
    setDirty(true);
    renderWidgets();
    paintModuleSelection();
  });
  elements.widgetRotation.addEventListener("input", () => {
    const widget = selectedWidget();
    if (!widget) return;
    widget.rotation = Number(elements.widgetRotation.value);
    setDirty(true);
    renderWidgets();
    paintModuleSelection();
  });
  elements.widgetAnchor.addEventListener("change", () => {
    const widget = selectedWidget();
    if (!widget) return;
    widget.anchor = elements.widgetAnchor.value;
    widget.positionX = 40;
    widget.positionY = 28;
    setDirty(true);
    updatePreview();
  });
  elements.widgetBlur.addEventListener("input", () => {
    const widget = selectedWidget();
    if (!widget) return;
    widget.blur = Number(elements.widgetBlur.value);
    setDirty(true);
    updatePreview();
  });
  elements.widgetParallax.addEventListener("input", () => {
    const widget = selectedWidget();
    if (!widget) return;
    widget.parallax = Number(elements.widgetParallax.value);
    setDirty(true);
    updatePreview();
  });
  for (const button of $$('[data-widget-depth]')) button.addEventListener("click", () => {
    const widget = selectedWidget();
    if (!widget) return;
    widget.depth = button.dataset.widgetDepth;
    setDirty(true);
    updatePreview();
  });
  for (const button of $$('[data-widget-fit]')) button.addEventListener("click", () => {
    const widget = selectedWidget();
    if (!widget) return;
    widget.fit = button.dataset.widgetFit;
    setDirty(true);
    updatePreview();
  });
  for (const button of $$('[data-widget-attachment]')) button.addEventListener("click", () => {
    const widget = selectedWidget();
    if (!widget || widget.type !== "image") return;
    widget.attachment = button.dataset.widgetAttachment;
    if (widget.attachment !== "free") widget.rotation = 0;
    setDirty(true);
    updatePreview();
  });
  for (const button of $$('[data-widget-orientation]')) button.addEventListener("click", () => {
    const widget = selectedWidget();
    if (!widget || widget.type !== "text") return;
    widget.orientation = button.dataset.widgetOrientation;
    setDirty(true);
    updatePreview();
  });
  for (const button of $$('[data-widget-rotate]')) button.addEventListener("click", () => {
    const widget = selectedWidget();
    if (!widget) return;
    widget.rotation = clamp(widget.rotation + Number(button.dataset.widgetRotate), -180, 180);
    setDirty(true);
    updatePreview();
  });
  elements.preview.addEventListener("pointerdown", beginModuleDrag);
  elements.preview.addEventListener("pointermove", moveModule);
  elements.preview.addEventListener("pointerup", endModuleDrag);
  elements.preview.addEventListener("pointercancel", endModuleDrag);
  elements.preview.addEventListener("pointerdown", beginMarqueeSelection);
  elements.preview.addEventListener("pointermove", moveMarqueeSelection);
  elements.preview.addEventListener("pointerup", endMarqueeSelection);
  elements.preview.addEventListener("pointercancel", endMarqueeSelection);
  elements.preview.addEventListener("click", guardPreviewClick, true);
  elements.preview.addEventListener("click", handlePreviewClick);
  elements.preview.addEventListener("dblclick", handlePreviewDoubleClick);
  elements.preview.addEventListener("input", handleInlineInput);
  elements.preview.addEventListener("focusout", finishInlineEdit);
  elements.preview.addEventListener("keydown", keyInlineEdit);
  elements.previewFriendEntry.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    runStudioPetAction("friend", "primary");
  });
  elements.previewPetDock.addEventListener("contextmenu", handlePreviewPetContextMenu);
  document.addEventListener("pointerdown", (event) => {
    const menu = $("#studio-pet-context-menu");
    if (!menu || menu.hidden || menu.contains(event.target) || elements.previewPetDock.contains(event.target)) return;
    closeStudioPetMenu();
  });
  document.addEventListener("pointerdown", (event) => {
    const panel = $("#studio-friend-panel");
    if (!panel || panel.hidden || panel.contains(event.target) || elements.previewFriendEntry.contains(event.target)) return;
    closeStudioFriendPanel();
  });
  document.addEventListener("contextmenu", (event) => {
    const panel = $("#studio-friend-panel");
    if (!panel || panel.hidden || panel.contains(event.target) || elements.previewFriendEntry.contains(event.target)) return;
    closeStudioFriendPanel();
  });
  for (const button of $$('[data-position]')) button.addEventListener("click", () => { const [x, y] = button.dataset.position.split(",").map(Number); Object.assign(state.draft.composition, { positionX: x, positionY: y }); setDirty(true); updatePreview(); });
  for (const button of $$('[data-scale]')) button.addEventListener("click", () => { state.draft.composition.scale = button.dataset.scale; setDirty(true); updatePreview(); });
  for (const button of $$('[data-preview]')) button.addEventListener("click", () => {
    $$('[data-preview]').forEach((item) => item.classList.toggle("active", item === button));
    elements.preview.classList.toggle("clean", button.dataset.preview === "clean");
  });
  for (const button of $$('[data-responsive-preview]')) button.addEventListener("click", () => {
    state.responsivePreview = button.dataset.responsivePreview;
    updatePreview();
  });
  const resizePreview = () => requestAnimationFrame(() => { fitPreviewCanvas(); paintWidgetAnchors(); paintModuleOffsets(); });
  window.addEventListener("resize", resizePreview);
  window.visualViewport?.addEventListener("resize", resizePreview);
  if ("ResizeObserver" in window) new ResizeObserver(resizePreview).observe(elements.canvas);
  elements.reset.addEventListener("click", () => {
    if (!state.original) return;
    state.draft = structuredClone(state.original);
    attachPetProfile();
    state.imageDataUrl = state.originalImageDataUrl;
    state.widgetImages = structuredClone(state.originalWidgetImages);
    setModuleSelection(["copy"], { paint: false });
    setDirty(false);
    updatePreview();
  });
  elements.save.addEventListener("click", saveTheme); elements.apply.addEventListener("click", applyTheme); elements.pause.addEventListener("click", pauseTheme); elements.delete.addEventListener("click", () => deleteTheme(state.selectedId));
  elements.savePet.addEventListener("click", savePet);
  elements.applyPet.addEventListener("click", applyPetOnly);
  elements.resetPet.addEventListener("click", resetPetProfile);
}

async function bootstrap() {
  bindControls();
  const initial = await api("/api/bootstrap");
  state.themes = initial.themes;
  state.status = initial.status;
  state.petProfile = normalizePet(initial.petProfile);
  state.originalPetProfile = structuredClone(state.petProfile);
  state.petImageDataUrl = initial.petProfile?.imageDataUrl ?? null;
  state.originalPetImageDataUrl = state.petImageDataUrl;
  state.buddyPetImageDataUrl = initial.petProfile?.buddy?.imageDataUrl ?? null;
  state.originalBuddyPetImageDataUrl = state.buddyPetImageDataUrl;
  const selected = state.themes.find((theme) => theme.id === state.status.activeThemeId) ?? state.themes.find((theme) => theme.id === "studio-night") ?? state.themes[0];
  if (selected) await selectTheme(selected.id); else createDraft();
  attachPetProfile();
  switchWorkspace(state.status.activeMode === "pet-only" ? "pets" : "themes");
  paintStatus();
  setInterval(refreshStatus, 1500);
}

bootstrap().catch((error) => showFatal(error.message));
