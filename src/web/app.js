const DEFAULT_DRAFT = {
  name: "未命名主题",
  palette: { accent: "#72E2C6", secondary: "#8AA7FF", surface: "#15171C", text: "#F3F5F7" },
  material: { glassOpacity: 0.78, blur: 18, radius: 16, backdropDim: 0.24 },
  composition: { positionX: 50, positionY: 50, scale: "cover" },
  copy: { kicker: "CODING WITH CONTEXT", headline: "今天想构建什么？", subtitle: "主题定义保持简单，体验保持完整。" },
  welcome: {
    placement: "native", positionX: 50, positionY: 22, alignment: "center",
    visibility: { icon: true, copy: true, cards: [true, true, true, true] },
    modules: {
      icon: { offsetX: 0, offsetY: 0 }, copy: { offsetX: 0, offsetY: 0 }, cards: { offsetX: 0, offsetY: 0 },
    },
    cardLabels: null,
  },
  sidebar: {
    brand: "Codex",
    visibility: { newTask: true, scheduled: true, plugins: true, sites: true, pullRequests: true, chat: true },
  },
  source: "draft",
  hasHero: false,
};

const state = {
  token: new URLSearchParams(location.search).get("token"),
  themes: [],
  status: null,
  selectedId: null,
  draft: structuredClone(DEFAULT_DRAFT),
  original: null,
  originalImageDataUrl: null,
  imageDataUrl: null,
  selectionVersion: 0,
  dirty: false,
  busy: false,
  toastTimer: null,
  moduleDrag: null,
  selectedModule: "copy",
};

const DEFAULT_CARD_LABELS = ["探索并理解代码", "构建新功能、应用或工具", "审查代码并提出修改建议", "修复问题和失败"];
const MODULE_LABELS = { sidebar: "侧边栏", icon: "欢迎图标", copy: "欢迎文案", cards: "快捷卡片", composer: "输入框" };

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const elements = {
  runtimeChip: $("#runtime-chip"), runtimeLabel: $("#runtime-label"), themeList: $("#theme-list"), themeCount: $("#theme-count"),
  search: $("#theme-search"), name: $("#theme-name"), unsaved: $("#unsaved-dot"), preview: $("#preview-window"), backdrop: $("#preview-backdrop"),
  newTheme: $("#new-theme"), picker: $("#image-picker"), imageDrop: $("#image-drop"), imageState: $("#image-state"), extract: $("#extract-colors"),
  previewKicker: $("#preview-kicker"), previewHeadline: $("#preview-headline"), previewSubtitle: $("#preview-subtitle"),
  previewHomeIcon: $("#preview-home-icon"), previewWelcomeCopy: $("#preview-welcome-copy"), previewSuggestions: $("#preview-suggestions"),
  previewWelcome: $("#preview-welcome"), canvas: $(".canvas-wrap"),
  previewSidebarBrand: $("#preview-sidebar-brand"), sidebarBrand: $("#sidebar-brand"),
  selectedModuleName: $("#selected-module-name"), modulePositionStatus: $("#module-position-status"), moduleReset: $("#module-reset-position"),
  apply: $("#apply-theme"), pause: $("#pause-theme"), delete: $("#delete-theme"), reset: $("#reset-theme"),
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

function normalizeWelcome(welcome) {
  const value = welcome ?? {};
  const visibility = value.visibility ?? {};
  const modules = value.modules ?? {};
  return {
    ...structuredClone(DEFAULT_DRAFT.welcome),
    ...structuredClone(value),
    // Studio uses independent modules. Legacy whole-cluster placement is
    // accepted by the schema/renderer, but is normalized here to avoid
    // compounding a group transform with per-module transforms.
    placement: "native",
    positionX: DEFAULT_DRAFT.welcome.positionX,
    positionY: DEFAULT_DRAFT.welcome.positionY,
    visibility: {
      ...structuredClone(DEFAULT_DRAFT.welcome.visibility),
      ...structuredClone(visibility),
      cards: [...(visibility.cards ?? DEFAULT_DRAFT.welcome.visibility.cards)],
    },
    modules: {
      icon: { ...DEFAULT_DRAFT.welcome.modules.icon, ...(modules.icon ?? {}) },
      copy: { ...DEFAULT_DRAFT.welcome.modules.copy, ...(modules.copy ?? {}) },
      cards: { ...DEFAULT_DRAFT.welcome.modules.cards, ...(modules.cards ?? {}) },
    },
    cardLabels: value.cardLabels ? [...value.cardLabels] : null,
  };
}

function normalizeSidebar(sidebar) {
  const value = sidebar ?? {};
  return {
    ...structuredClone(DEFAULT_DRAFT.sidebar),
    ...structuredClone(value),
    visibility: {
      ...structuredClone(DEFAULT_DRAFT.sidebar.visibility),
      ...structuredClone(value.visibility ?? {}),
    },
  };
}

function cloneTheme(theme) {
  return {
    id: theme.id,
    name: theme.name,
    palette: structuredClone(theme.palette),
    material: structuredClone(theme.material),
    composition: structuredClone(theme.composition),
    copy: structuredClone(theme.copy),
    welcome: normalizeWelcome(theme.welcome),
    sidebar: normalizeSidebar(theme.sidebar),
    source: theme.source,
    hasHero: theme.hasHero,
  };
}

function setDirty(value = true) {
  state.dirty = value;
  elements.unsaved.classList.toggle("visible", value);
  elements.apply.querySelector("span").textContent = value ? "保存并应用" : "应用到 Codex";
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

function fitPreviewCanvas() {
  // Studio 是工作画布，不是固定比例截图框。尺寸始终交给 CSS grid，
  // 内部模块再使用容器单位按当前可用空间响应式缩放。
  elements.preview.style.removeProperty("width");
  elements.preview.style.removeProperty("height");
}

function paintWelcomePlacement() {
  const welcome = state.draft.welcome ?? DEFAULT_DRAFT.welcome;
  elements.previewWelcome.dataset.placement = "native";
  elements.previewWelcome.dataset.align = welcome.alignment;
  for (const button of $$('[data-welcome-align]')) button.classList.toggle("active", button.dataset.welcomeAlign === welcome.alignment);
}

function paintWelcomeVisibility() {
  const visibility = state.draft.welcome.visibility;
  elements.previewHomeIcon.hidden = !visibility.icon;
  elements.previewWelcomeCopy.hidden = !visibility.copy;
  const previewCards = $$('[data-preview-card]');
  previewCards.forEach((card) => { card.hidden = !visibility.cards[Number(card.dataset.previewCard)]; });
  elements.previewSuggestions.hidden = !visibility.cards.some(Boolean);
  elements.previewWelcome.dataset.empty = String(!visibility.icon && !visibility.copy);
  for (const input of $$('[data-welcome-visibility]')) input.checked = visibility[input.dataset.welcomeVisibility];
  for (const button of $$('[data-welcome-card]')) {
    const visible = visibility.cards[Number(button.dataset.welcomeCard)];
    button.ariaPressed = String(visible);
    button.classList.toggle("active", visible);
  }
}

function cardLabels() {
  return state.draft.welcome.cardLabels ?? DEFAULT_CARD_LABELS;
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
  paintModuleSelection();
}

function paintModuleSelection() {
  for (const module of $$('[data-studio-module]')) {
    module.classList.toggle("studio-module-selected", module.dataset.studioModule === state.selectedModule);
  }
  for (const button of $$('[data-module-select]')) button.classList.toggle("active", button.dataset.moduleSelect === state.selectedModule);
  const position = state.draft.welcome.modules[state.selectedModule];
  elements.selectedModuleName.textContent = MODULE_LABELS[state.selectedModule];
  elements.modulePositionStatus.textContent = position
    ? `X ${Math.round(position.offsetX * 10) / 10} · Y ${Math.round(position.offsetY * 10) / 10}`
    : "固定模块";
  elements.moduleReset.disabled = !position;
}

function selectModule(key) {
  if (!MODULE_LABELS[key]) return;
  state.selectedModule = key;
  paintModuleSelection();
}

function paintSidebar() {
  const sidebar = state.draft.sidebar ?? DEFAULT_DRAFT.sidebar;
  setEditableText(elements.previewSidebarBrand, sidebar.brand);
  elements.sidebarBrand.value = sidebar.brand;
  for (const preview of $$('[data-preview-sidebar-action]')) {
    preview.hidden = !sidebar.visibility[preview.dataset.previewSidebarAction];
  }
  for (const button of $$('[data-sidebar-action]')) {
    const visible = sidebar.visibility[button.dataset.sidebarAction];
    button.ariaPressed = String(visible);
    button.classList.toggle("active", visible);
  }
}

function updatePreview() {
  fitPreviewCanvas();
  const root = document.documentElement;
  const { palette, material, composition } = state.draft;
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
  elements.backdrop.style.backgroundImage = state.imageDataUrl
    ? `url(${JSON.stringify(state.imageDataUrl)})`
    : `radial-gradient(circle at 78% 20%, ${rgba(palette.secondary, .28)}, transparent 31%), radial-gradient(circle at 60% 85%, ${rgba(palette.accent, .2)}, transparent 34%), linear-gradient(145deg, ${palette.surface}, ${rgba(palette.text, .06)})`;
  elements.name.value = state.draft.name;
  elements.imageState.textContent = state.imageDataUrl ? "图片已载入" : "没有图片";
  paintInlineText();
  paintSidebar();
  paintWelcomeVisibility();
  paintWelcomePlacement();
  requestAnimationFrame(() => {
    fitPreviewCanvas();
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
  for (const input of $$('[data-copy]')) input.value = state.draft.copy[input.dataset.copy];
  for (const button of $$('[data-position]')) {
    const [x, y] = button.dataset.position.split(",").map(Number);
    button.classList.toggle("active", x === composition.positionX && y === composition.positionY);
  }
  for (const button of $$('[data-scale]')) button.classList.toggle("active", button.dataset.scale === composition.scale);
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

async function selectTheme(id, { ignoreBusy = false } = {}) {
  if (state.busy && !ignoreBusy) return;
  const theme = state.themes.find((candidate) => candidate.id === id);
  if (!theme) return;
  const version = ++state.selectionVersion;
  state.selectedId = id;
  state.draft = cloneTheme(theme);
  state.original = cloneTheme(theme);
  try {
    const imageDataUrl = await loadThemeImage(theme);
    if (version !== state.selectionVersion) return;
    state.imageDataUrl = imageDataUrl;
    state.originalImageDataUrl = imageDataUrl;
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
  state.draft = structuredClone(DEFAULT_DRAFT);
  state.original = structuredClone(DEFAULT_DRAFT);
  state.imageDataUrl = null;
  state.originalImageDataUrl = null;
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
  };
  const created = await api("/api/themes", { method: "POST", body: JSON.stringify(payload) });
  state.themes.push(created);
  state.selectedId = created.id;
  state.draft = cloneTheme(created);
  state.original = cloneTheme(created);
  state.originalImageDataUrl = state.imageDataUrl;
  setDirty(false);
  renderThemes();
  return created;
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
    state.busy = true; elements.apply.disabled = true;
    if (state.dirty || !state.selectedId) await saveDraft();
    await api(`/api/themes/${state.selectedId}/apply`, { method: "POST", body: JSON.stringify({ forceRestart: false }) });
    await refreshStatus();
    toast("主题已应用到 Codex");
  } catch (error) {
    toast(error.message);
  } finally {
    state.busy = false; elements.apply.disabled = false;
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
  "stopping-codex": ["正在退出 Codex", "等待应用正常保存并退出", "busy"], "launching-codex": ["正在打开 Codex", "建立仅监听本机的调试会话", "busy"],
  "waiting-for-renderer": ["正在等待界面", "Codex 启动后将自动应用主题", "busy"], injecting: ["正在应用主题", "生成并注入受限样式", "busy"],
  active: ["主题已启用", "Helper 会在界面重载后自动恢复", "active"], error: ["应用失败", "查看错误并重试", "error"],
};

function paintStatus() {
  const status = state.status ?? { phase: "idle", app: {} };
  const [title, detail, visual] = PHASES[status.phase] ?? PHASES.idle;
  elements.phaseTitle.textContent = title;
  elements.phaseDetail.textContent = status.lastError ?? detail;
  elements.stateSymbol.textContent = visual === "active" ? "✓" : visual === "busy" ? "↻" : visual === "error" ? "!" : "○";
  elements.runtimeChip.dataset.state = visual;
  elements.runtimeLabel.textContent = status.app.debugReady
    ? `Codex 已连接 · ${status.app.rendererCount} 个界面`
    : status.app.running ? "Codex 正在运行 · 尚未连接" : "Codex 未运行";
  renderThemes();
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
  const value = rawValue.replace(/\s+/g, " ").trim().slice(0, limits[path] ?? 80);
  if (!value) return false;
  if (path === "sidebar.brand") state.draft.sidebar.brand = value;
  else if (path.startsWith("copy.")) state.draft.copy[path.split(".")[1]] = value;
  else if (path.startsWith("card.")) {
    if (!state.draft.welcome.cardLabels) state.draft.welcome.cardLabels = [...DEFAULT_CARD_LABELS];
    state.draft.welcome.cardLabels[Number(path.split(".")[1])] = value;
  }
  return true;
}

function beginInlineEdit(event) {
  if (elements.preview.classList.contains("clean")) return;
  const editable = event.target.closest("[data-inline-edit]");
  if (!editable) return;
  selectModule(editable.closest("[data-studio-module]")?.dataset.studioModule ?? state.selectedModule);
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
  const editable = event.target.closest('[contenteditable="true"][data-inline-edit]');
  if (!editable) return;
  if (updateInlineDraft(editable.dataset.inlineEdit, editable.textContent ?? "")) {
    setDirty(true);
    if (editable.dataset.inlineEdit === "sidebar.brand") elements.sidebarBrand.value = state.draft.sidebar.brand;
    const copyKey = editable.dataset.inlineEdit.startsWith("copy.") ? editable.dataset.inlineEdit.split(".")[1] : null;
    if (copyKey) $(`[data-copy="${copyKey}"]`).value = state.draft.copy[copyKey];
  }
}

function finishInlineEdit(event) {
  const editable = event.target.closest('[contenteditable="true"][data-inline-edit]');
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
  const editable = event.target.closest('[contenteditable="true"][data-inline-edit]');
  if (!editable) return;
  if (event.key === "Escape") {
    editable.textContent = editable.dataset.editOriginal ?? editable.textContent;
    editable.blur();
    event.preventDefault();
  } else if (event.key === "Enter") {
    editable.blur();
    event.preventDefault();
  }
}

function beginModuleDrag(event) {
  if (event.button !== 0) return;
  const module = event.target.closest("[data-studio-module]");
  if (!module || !elements.preview.contains(module)) return;
  const key = module.dataset.studioModule;
  selectModule(key);
  if (elements.preview.classList.contains("clean") || module.dataset.moduleDraggable !== "true" || event.target.closest('[contenteditable="true"]')) return;
  const main = elements.preview.querySelector(".mock-main");
  const rect = main.getBoundingClientRect();
  const position = state.draft.welcome.modules[key];
  state.moduleDrag = {
    pointerId: event.pointerId,
    key,
    element: module,
    startX: event.clientX,
    startY: event.clientY,
    offsetX: position.offsetX,
    offsetY: position.offsetY,
    width: rect.width,
    height: rect.height,
  };
  module.setPointerCapture(event.pointerId);
  module.classList.add("dragging");
}

function moveModule(event) {
  const drag = state.moduleDrag;
  if (!drag || drag.pointerId !== event.pointerId) return;
  const snap = (value) => Math.abs(value) < .6 ? 0 : Math.round(clamp(value, -100, 100) * 10) / 10;
  const position = state.draft.welcome.modules[drag.key];
  position.offsetX = snap(drag.offsetX + (event.clientX - drag.startX) / drag.width * 100);
  position.offsetY = snap(drag.offsetY + (event.clientY - drag.startY) / drag.height * 100);
  setDirty(true);
  paintModuleOffsets();
  event.preventDefault();
}

function endModuleDrag(event) {
  const drag = state.moduleDrag;
  if (!drag || drag.pointerId !== event.pointerId) return;
  drag.element.classList.remove("dragging");
  if (drag.element.hasPointerCapture(event.pointerId)) drag.element.releasePointerCapture(event.pointerId);
  state.moduleDrag = null;
}

function bindControls() {
  elements.search.addEventListener("input", renderThemes);
  elements.newTheme.addEventListener("click", () => { createDraft(); elements.picker.click(); });
  elements.imageDrop.addEventListener("click", () => elements.picker.click());
  elements.picker.addEventListener("change", () => chooseImage(elements.picker.files?.[0]));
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
    state.draft.sidebar.brand = elements.sidebarBrand.value;
    setDirty(true);
    paintSidebar();
  });
  for (const button of $$('[data-sidebar-action]')) button.addEventListener("click", () => {
    const key = button.dataset.sidebarAction;
    state.draft.sidebar.visibility[key] = !state.draft.sidebar.visibility[key];
    setDirty(true);
    paintSidebar();
  });
  for (const button of $$('[data-welcome-align]')) button.addEventListener("click", () => { state.draft.welcome.alignment = button.dataset.welcomeAlign; setDirty(true); paintWelcomePlacement(); });
  for (const input of $$('[data-welcome-visibility]')) input.addEventListener("change", () => {
    state.draft.welcome.visibility[input.dataset.welcomeVisibility] = input.checked;
    setDirty(true);
    paintWelcomeVisibility();
    requestAnimationFrame(paintModuleOffsets);
  });
  for (const button of $$('[data-welcome-card]')) button.addEventListener("click", () => {
    const index = Number(button.dataset.welcomeCard);
    state.draft.welcome.visibility.cards[index] = !state.draft.welcome.visibility.cards[index];
    setDirty(true);
    paintWelcomeVisibility();
    requestAnimationFrame(paintModuleOffsets);
  });
  for (const button of $$('[data-module-select]')) button.addEventListener("click", () => selectModule(button.dataset.moduleSelect));
  elements.moduleReset.addEventListener("click", () => {
    const module = state.draft.welcome.modules[state.selectedModule];
    if (!module) return;
    Object.assign(module, { offsetX: 0, offsetY: 0 });
    setDirty(true);
    paintModuleOffsets();
  });
  elements.preview.addEventListener("pointerdown", beginModuleDrag);
  elements.preview.addEventListener("pointermove", moveModule);
  elements.preview.addEventListener("pointerup", endModuleDrag);
  elements.preview.addEventListener("pointercancel", endModuleDrag);
  elements.preview.addEventListener("dblclick", beginInlineEdit);
  elements.preview.addEventListener("input", handleInlineInput);
  elements.preview.addEventListener("focusout", finishInlineEdit);
  elements.preview.addEventListener("keydown", keyInlineEdit);
  for (const button of $$('[data-position]')) button.addEventListener("click", () => { const [x, y] = button.dataset.position.split(",").map(Number); Object.assign(state.draft.composition, { positionX: x, positionY: y }); setDirty(true); updatePreview(); });
  for (const button of $$('[data-scale]')) button.addEventListener("click", () => { state.draft.composition.scale = button.dataset.scale; setDirty(true); updatePreview(); });
  for (const button of $$('[data-preview]')) button.addEventListener("click", () => {
    $$('[data-preview]').forEach((item) => item.classList.toggle("active", item === button));
    elements.preview.classList.toggle("clean", button.dataset.preview === "clean");
  });
  const resizePreview = () => requestAnimationFrame(() => { fitPreviewCanvas(); paintModuleOffsets(); });
  window.addEventListener("resize", resizePreview);
  if ("ResizeObserver" in window) new ResizeObserver(resizePreview).observe(elements.canvas);
  elements.reset.addEventListener("click", () => { if (!state.original) return; state.draft = structuredClone(state.original); state.imageDataUrl = state.originalImageDataUrl; setDirty(false); updatePreview(); });
  elements.apply.addEventListener("click", applyTheme); elements.pause.addEventListener("click", pauseTheme); elements.delete.addEventListener("click", () => deleteTheme(state.selectedId));
}

async function bootstrap() {
  bindControls();
  const initial = await api("/api/bootstrap");
  state.themes = initial.themes;
  state.status = initial.status;
  const selected = state.themes.find((theme) => theme.id === state.status.activeThemeId) ?? state.themes.find((theme) => theme.id === "studio-night") ?? state.themes[0];
  if (selected) await selectTheme(selected.id); else createDraft();
  paintStatus();
  setInterval(refreshStatus, 1500);
}

bootstrap().catch((error) => showFatal(error.message));
