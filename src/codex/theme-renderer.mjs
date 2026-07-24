import { extname, join } from "node:path";
import { readFile } from "node:fs/promises";

import { buildPetCleanupSource, buildPetResetSource, buildPetRuntimeSource } from "./pet-runtime.mjs";
import { renderPetCss } from "./pet-styles.mjs";

const MIME = new Map([
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".webp", "image/webp"],
]);

function rgb(hex) {
  return [1, 3, 5].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16));
}

function rgba(hex, opacity) {
  return `rgba(${rgb(hex).join(", ")}, ${opacity})`;
}

function mixColor(left, right, amount) {
  const mixed = rgb(left).map((value, index) => Math.round(value + (rgb(right)[index] - value) * amount));
  return `#${mixed.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

function imageUrl(value) {
  return value ? `url(${JSON.stringify(value)})` : "none";
}

export async function themePayload(theme) {
  let heroDataUrl = null;
  if (theme.hero) {
    const extension = extname(theme.hero).toLowerCase();
    const mime = MIME.get(extension);
    if (!mime) throw new Error("主题图片格式不受支持");
    const bytes = await readFile(join(theme.directory, theme.hero));
    heroDataUrl = `data:${mime};base64,${bytes.toString("base64")}`;
  }
  const widgetDataUrls = {};
  for (const widget of theme.widgets ?? []) {
    if (!widget.image) continue;
    const extension = extname(widget.image).toLowerCase();
    const mime = MIME.get(extension);
    if (!mime) throw new Error("图片组件格式不受支持");
    const bytes = await readFile(join(theme.directory, widget.image));
    widgetDataUrls[widget.id] = `data:${mime};base64,${bytes.toString("base64")}`;
  }
  const readThemeImage = async (filename, label) => {
    if (!filename) return null;
    const extension = extname(filename).toLowerCase();
    const mime = MIME.get(extension);
    if (!mime) throw new Error(`${label}图片格式不受支持`);
    const bytes = await readFile(join(theme.directory, filename));
    return `data:${mime};base64,${bytes.toString("base64")}`;
  };
  const petDataUrls = {
    primary: await readThemeImage(theme.pet?.image, "宠物"),
    buddy: await readThemeImage(theme.pet?.buddy?.image, "访客宠物"),
  };
  return { theme, heroDataUrl, widgetDataUrls, petDataUrl: petDataUrls.primary, petDataUrls };
}

export function renderThemeCss({ theme, heroDataUrl }) {
  const { palette, material, composition } = theme;
  const composer = theme.composer ?? { style: "glass", glowIntensity: 0.7, imageOpacity: 0.28 };
  const shell = theme.shell ?? {
    preset: "native", title: "Codex", topbar: { visible: false },
    petDock: { visible: false, width: 20, title: "Codex 宠物", placeholder: "将 Codex 宠物拖到这里" },
    statusbar: { visible: false, text: "Codex 已就绪" },
  };
  const responsive = theme.responsive ?? { compactWidth: 1120, shortHeight: 720, decorationScale: 0.82, hideBackgroundWidgets: false };
  const rightSidebar = theme.rightSidebar ?? {
    enabled: shell.petDock?.visible ?? false, width: shell.petDock?.width ?? 22,
    title: shell.petDock?.title ?? "主题工具坞", opacity: 0.9,
    utilities: { files: true, tasks: true, browser: true, terminal: true },
  };
  const pet = theme.pet ?? {
    enabled: shell.petDock?.visible ?? false, name: shell.petDock?.title ?? "Codex 小伙伴",
    scale: 0.82, position: "bottom", motion: "float", speech: shell.petDock?.placeholder ?? "今天也一起把事情做好。",
    buddy: { enabled: false, name: "访客小伙伴", scale: 0.74, position: "center", motion: "breathe", speech: "我来串门啦。" },
    interaction: { enabled: true, speech: "碰个面，继续开工。" },
    social: { enabled: false, serviceUrl: "https://pet.unreal.ink" },
  };
  const surfaces = theme.surfaces ?? {
    chrome: "#2E82E6", chromeHighlight: "#EAF6FF", panel: "#EDF7FF", panelAlt: "#DCEEFF",
    border: "#72A8D8", code: "#F4FAFF", inlineCode: "#DDEEFF",
  };
  const typography = theme.typography ?? { ui: "system", code: "system-mono", scale: 1 };
  const uiFont = typography.ui === "classic"
    ? 'Tahoma, Verdana, "Microsoft YaHei", sans-serif'
    : typography.ui === "rounded"
      ? 'ui-rounded, "SF Pro Rounded", "Microsoft YaHei", sans-serif'
      : 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", sans-serif';
  const codeFont = typography.code === "classic-mono"
    ? '"Lucida Console", Monaco, Consolas, monospace'
    : 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
  const isLight = rgb(palette.surface).reduce((sum, value) => sum + value, 0) > 420;
  const panelOpacity = Math.max(0.48, material.glassOpacity - 0.18);
  const assistantOpacity = Math.max(0.42, material.glassOpacity - 0.28);
  const userOpacity = Math.max(0.52, material.glassOpacity - 0.14);
  const composerOpacity = Math.max(0.62, material.glassOpacity - 0.1);
  const elevatedOpacity = Math.max(0.76, material.glassOpacity - 0.02);
  const panel = rgba(mixColor(palette.surface, palette.secondary, isLight ? 0.035 : 0.025), panelOpacity);
  const assistantPanel = rgba(mixColor(palette.surface, palette.secondary, isLight ? 0.055 : 0.035), assistantOpacity);
  const userPanel = rgba(mixColor(palette.surface, palette.accent, isLight ? 0.11 : 0.14), userOpacity);
  const composerPanel = rgba(mixColor(palette.surface, palette.secondary, isLight ? 0.025 : 0.035), composerOpacity);
  const border = rgba(palette.text, isLight ? 0.11 : 0.14);
  const userBorder = rgba(palette.accent, isLight ? 0.2 : 0.24);
  const shadow = rgba("#000000", isLight ? 0.14 : 0.5);
  const softShadow = rgba("#000000", isLight ? 0.08 : 0.3);
  const elevatedColor = mixColor(palette.surface, palette.secondary, isLight ? 0.05 : 0.035);
  const elevated = rgba(elevatedColor, elevatedOpacity);
  const elevatedOpaque = rgba(elevatedColor, 1);
  const foregroundFade = rgba(palette.surface, Math.min(0.95, material.backdropDim + 0.25));
  const background = heroDataUrl
    ? `linear-gradient(90deg, ${foregroundFade} 0%, ${rgba(palette.surface, material.backdropDim)} 46%, transparent 76%), ${imageUrl(heroDataUrl)}`
    : `radial-gradient(circle at 78% 18%, ${rgba(palette.secondary, 0.24)}, transparent 32%), radial-gradient(circle at 58% 82%, ${rgba(palette.accent, 0.18)}, transparent 36%), linear-gradient(145deg, ${palette.surface}, ${rgba(palette.text, 0.08)})`;
  const composerBackground = composer.style === "image" && heroDataUrl
    ? `linear-gradient(${rgba(palette.surface, 1 - composer.imageOpacity)}, ${rgba(palette.surface, 1 - composer.imageOpacity)}), ${imageUrl(heroDataUrl)}`
    : composerPanel;
  const composerBorder = composer.style === "glow"
    ? rgba(palette.accent, 0.45 + composer.glowIntensity * 0.45)
    : border;
  const composerShadow = composer.style === "glow"
    ? `0 0 ${Math.round(5 + composer.glowIntensity * 24)}px ${rgba(palette.accent, 0.28 + composer.glowIntensity * 0.3)}, inset 0 0 ${Math.round(3 + composer.glowIntensity * 10)}px ${rgba(palette.accent, 0.12)}`
    : `0 16px 42px ${softShadow}`;

  return `/* Codex Theme Manager: ${theme.id} */
:root[data-codex-window-type="electron"] {
  color-scheme: ${isLight ? "light" : "dark"} !important;
  --ctm-accent: ${palette.accent};
  --ctm-secondary: ${palette.secondary};
  --ctm-surface: ${palette.surface};
  --ctm-text: ${palette.text};
  --ctm-panel-surface: ${panel};
  --ctm-assistant-surface: ${assistantPanel};
  --ctm-user-surface: ${userPanel};
  --ctm-composer-surface: ${composerPanel};
  --ctm-composer-background: ${composerBackground};
  --ctm-composer-border: ${composerBorder};
  --ctm-composer-shadow: ${composerShadow};
  --ctm-elevated-surface: ${elevated};
  --ctm-glass-border: ${border};
  --ctm-user-border: ${userBorder};
  --ctm-glass-shadow: ${shadow};
  --ctm-text-secondary: ${rgba(palette.text, 0.7)};
  --ctm-text-tertiary: ${rgba(palette.text, 0.54)};
  --ctm-chrome: ${surfaces.chrome};
  --ctm-chrome-highlight: ${surfaces.chromeHighlight};
  --ctm-shell-panel: ${surfaces.panel};
  --ctm-shell-panel-alt: ${surfaces.panelAlt};
  --ctm-shell-border: ${surfaces.border};
  --ctm-code-surface: ${surfaces.code};
  --ctm-inline-code-surface: ${surfaces.inlineCode};
  --ctm-ui-font: ${uiFont};
  --ctm-code-font: ${codeFont};
  --ctm-type-scale: ${typography.scale};
  --ctm-right-sidebar-width: clamp(240px, ${rightSidebar.width}vw, 460px);
  --ctm-right-sidebar-opacity: ${rightSidebar.opacity};
  --ctm-pet-scale: ${pet.scale};
  --ctm-buddy-pet-scale: ${pet.buddy?.scale ?? 0.74};
  --ctm-decoration-scale: 1;
  --color-background-button-primary: var(--ctm-accent) !important;
  --color-text-foreground: var(--ctm-text) !important;
  --color-text-foreground-secondary: var(--ctm-text-secondary) !important;
  --color-text-foreground-tertiary: var(--ctm-text-tertiary) !important;
  --color-token-foreground: var(--ctm-text) !important;
  --color-token-text-secondary: var(--ctm-text-secondary) !important;
  --color-token-text-tertiary: var(--ctm-text-tertiary) !important;
  --color-icon-primary: var(--ctm-text) !important;
  --color-icon-secondary: var(--ctm-text-secondary) !important;
  --color-icon-tertiary: var(--ctm-text-tertiary) !important;
  --vscode-foreground: var(--ctm-text) !important;
  --vscode-descriptionForeground: var(--ctm-text-tertiary) !important;
  --color-border: var(--ctm-glass-border) !important;
  --color-background-surface: var(--ctm-panel-surface) !important;
  --color-background-panel: ${elevatedOpaque} !important;
  --color-background-control: ${elevated} !important;
  --color-background-control-opaque: ${elevatedOpaque} !important;
  --color-background-elevated-primary: ${elevated} !important;
  --color-background-elevated-secondary: ${elevated} !important;
  --color-background-elevated-primary-opaque: ${elevatedOpaque} !important;
  --color-background-elevated-secondary-opaque: ${elevatedOpaque} !important;
  --color-token-menu-background: ${elevated} !important;
  --color-token-dropdown-background: ${elevatedOpaque} !important;
  --color-token-input-background: ${elevated} !important;
  --vscode-menu-background: ${elevated} !important;
  --vscode-dropdown-background: ${elevatedOpaque} !important;
  --vscode-input-background: ${elevated} !important;
  --vscode-quickInput-background: ${elevated} !important;
  --vscode-editorHoverWidget-background: ${elevated} !important;
  --vscode-notifications-background: ${elevated} !important;
}

html, body { background: ${palette.surface} !important; }

#root { font-family: var(--ctm-ui-font) !important; font-size: ${typography.scale * 100}% !important; }
#root :is(code, pre, kbd, samp) { font-family: var(--ctm-code-font) !important; }

:root[data-ctm-shell-preset="classic-blue"] {
  --ctm-commandbar-height: 44px;
  --color-token-main-surface-primary: var(--ctm-chrome-highlight) !important;
  --color-token-sidebar-surface-primary: var(--ctm-shell-panel) !important;
  --color-token-sidebar-surface-secondary: var(--ctm-shell-panel-alt) !important;
  --color-token-list-hover-background: ${rgba(surfaces.chrome, 0.12)} !important;
  --color-token-list-active-background: ${rgba(surfaces.chrome, 0.2)} !important;
  --color-token-border-default: var(--ctm-shell-border) !important;
  --color-token-border-heavy: ${mixColor(surfaces.border, "#174A7D", 0.22)} !important;
  --color-token-dropdown-background: var(--ctm-chrome-highlight) !important;
  --color-token-menu-background: var(--ctm-chrome-highlight) !important;
}

:root[data-ctm-shell-preset="classic-blue"] #root {
  background: linear-gradient(180deg, var(--ctm-chrome-highlight), var(--ctm-shell-panel)) !important;
  background-image: none !important;
}

:root[data-ctm-shell-preset="classic-blue"] .app-header-tint {
  border-bottom: 1px solid ${mixColor(surfaces.border, "#174A7D", 0.28)} !important;
  background: linear-gradient(180deg, ${mixColor(surfaces.chrome, "#FFFFFF", 0.36)} 0%, var(--ctm-chrome) 48%, ${mixColor(surfaces.chrome, "#0B4E9C", 0.34)} 100%) !important;
  box-shadow: inset 0 1px ${rgba("#FFFFFF", 0.74)}, inset 0 -1px ${rgba("#003A8C", 0.3)}, 0 2px 5px ${rgba("#000000", 0.16)} !important;
  color: #fff !important;
  text-shadow: 0 1px ${rgba("#003A8C", 0.5)} !important;
}

:root[data-ctm-shell-preset="classic-blue"] .app-header-tint :is(button, svg) {
  color: #fff !important;
}

:root[data-ctm-shell-preset="classic-blue"] [data-ctm-window-title="true"] {
  color: #fff !important;
  font-weight: 700 !important;
}

:root[data-ctm-shell-preset="classic-blue"] [data-ctm-window-title="true"]::before {
  content: attr(data-ctm-window-prefix);
}

:root[data-ctm-shell-preset="classic-blue"] #ctm-classic-app-title {
  position: absolute;
  left: 160px;
  display: block;
  overflow: hidden;
  max-width: 360px;
  color: #fff;
  font-size: 14px;
  font-weight: 750;
  text-overflow: ellipsis;
  text-shadow: 0 1px ${rgba("#003A8C", 0.5)};
  white-space: nowrap;
}

:root[data-ctm-shell-preset="classic-blue"] [data-ctm-classic-workspace="true"] {
  box-sizing: border-box !important;
  padding-top: var(--ctm-commandbar-height) !important;
}

#ctm-native-commandbar {
  display: none;
}

:root[data-ctm-shell-preset="classic-blue"] #ctm-native-commandbar {
  position: fixed;
  z-index: 29;
  top: 46px;
  right: 0;
  left: 0;
  height: var(--ctm-commandbar-height);
  display: flex;
  align-items: center;
  gap: 3px;
  box-sizing: border-box;
  padding: 4px 10px;
  border-top: 1px solid #fff;
  border-bottom: 1px solid var(--ctm-shell-border);
  background: linear-gradient(180deg, #fff 0%, var(--ctm-chrome-highlight) 38%, var(--ctm-shell-panel-alt) 100%);
  box-shadow: inset 0 -1px ${rgba(surfaces.chrome, 0.18)}, 0 2px 5px ${rgba("#174A7D", 0.18)};
  color: #12385f;
}

#ctm-native-commandbar button {
  height: 34px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 0 11px;
  border: 1px solid transparent;
  border-radius: 4px;
  background: transparent;
  color: #12385f;
  font: 650 13px var(--ctm-ui-font);
  cursor: pointer;
}

#ctm-native-commandbar button:hover {
  border-color: var(--ctm-shell-border);
  background: linear-gradient(180deg, #fff, var(--ctm-shell-panel));
  box-shadow: inset 0 0 0 1px #fff;
}

#ctm-native-commandbar button:active {
  background: linear-gradient(180deg, var(--ctm-shell-panel-alt), #fff);
}

#ctm-native-commandbar button > :first-child {
  width: 18px;
  height: 18px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  color: var(--ctm-chrome);
}

#ctm-native-commandbar svg {
  width: 18px !important;
  height: 18px !important;
}

${renderPetCss({ palette, material, surfaces, rightSidebar, responsive, softShadow, rgba })}

:root[data-ctm-shell-preset="classic-blue"] [data-ctm-window-controls="true"] {
  gap: 4px !important;
  padding-right: 6px !important;
}

:root[data-ctm-shell-preset="classic-blue"] [data-ctm-window-control],
:root[data-ctm-shell-preset="classic-blue"] [data-ctm-left-sidebar-toggle="true"] {
  width: 30px !important;
  height: 27px !important;
  border: 1px solid ${rgba("#FFFFFF", 0.76)} !important;
  border-radius: 4px !important;
  background: linear-gradient(180deg, ${rgba("#FFFFFF", 0.34)}, ${rgba("#0B4E9C", 0.18)}) !important;
  box-shadow: inset 0 0 0 1px ${rgba("#0B4E9C", 0.22)}, 0 1px 2px ${rgba("#003A8C", 0.28)} !important;
  color: #fff !important;
}

:root[data-ctm-shell-preset="classic-blue"] [data-ctm-window-control]:hover,
:root[data-ctm-shell-preset="classic-blue"] [data-ctm-left-sidebar-toggle="true"]:hover {
  background: linear-gradient(180deg, ${rgba("#FFFFFF", 0.52)}, ${rgba("#B7DEFF", 0.28)}) !important;
}

:root[data-ctm-shell-preset="classic-blue"] [data-ctm-window-control][aria-pressed="true"] {
  background: linear-gradient(180deg, #fff, var(--ctm-shell-panel-alt)) !important;
  color: #174a7d !important;
  text-shadow: none !important;
}

:root[data-ctm-shell-preset="classic-blue"] :is(.app-shell-left-panel, [data-ctm-right-sidebar="true"]) {
  border-color: var(--ctm-shell-border) !important;
  background: linear-gradient(180deg, var(--ctm-chrome-highlight), var(--ctm-shell-panel) 24%, var(--ctm-shell-panel-alt)) !important;
  box-shadow: inset -1px 0 #fff, inset 0 1px #fff !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}

:root[data-ctm-shell-preset="classic-blue"] [data-ctm-sidebar-section-header="true"] {
  min-height: 27px !important;
  margin: 6px 0 3px !important;
  padding: 0 7px !important;
  border: 1px solid var(--ctm-shell-border) !important;
  border-radius: 3px !important;
  background: linear-gradient(180deg, #fff, var(--ctm-shell-panel-alt)) !important;
  box-shadow: inset 0 0 0 1px #fff !important;
  color: #174a7d !important;
}

:root[data-ctm-shell-preset="classic-blue"] [data-ctm-sidebar-section-header="true"] button {
  color: #174a7d !important;
  font-weight: 700 !important;
}

:root[data-ctm-shell-preset="classic-blue"] .app-shell-left-panel::after,
:root[data-ctm-shell-preset="classic-blue"] :is(.main-surface, .browser-main-surface)::after {
  display: none !important;
}

:root[data-ctm-shell-preset="classic-blue"] .app-shell-main-content-frame {
  border-color: var(--ctm-shell-border) !important;
  background: var(--ctm-chrome-highlight) !important;
  box-shadow: inset 0 1px #fff !important;
}

:root[data-ctm-shell-preset="classic-blue"] :is(.main-surface, .browser-main-surface) {
  background: linear-gradient(180deg, var(--ctm-chrome-highlight), var(--ctm-shell-panel)) !important;
}

:root[data-ctm-shell-preset="classic-blue"] [data-ctm-right-sidebar="true"] {
  border-left: 1px solid var(--ctm-shell-border) !important;
  color: #12385f !important;
}

:root[data-ctm-right-sidebar-enabled="true"] [data-ctm-right-sidebar="true"] {
  width: var(--ctm-right-sidebar-width) !important;
  min-width: min(240px, var(--ctm-right-sidebar-width)) !important;
  border-left: 1px solid ${rgba(palette.accent, 0.28)} !important;
  background: ${rgba(mixColor(palette.surface, palette.secondary, isLight ? 0.06 : 0.035), rightSidebar.opacity)} !important;
  box-shadow: inset 1px 0 ${rgba(palette.text, 0.08)}, -10px 0 32px ${rgba("#000000", isLight ? 0.08 : 0.2)} !important;
  backdrop-filter: blur(${Math.max(12, material.blur)}px) saturate(1.06) !important;
  -webkit-backdrop-filter: blur(${Math.max(12, material.blur)}px) saturate(1.06) !important;
}

#ctm-right-sidebar-header {
  min-height: 38px;
  display: flex;
  align-items: center;
  flex: 0 0 auto;
  padding: 0 12px;
  border-bottom: 1px solid ${rgba(palette.accent, 0.22)};
  color: var(--ctm-text);
  background: ${rgba(palette.surface, Math.min(1, rightSidebar.opacity + 0.05))};
  font-size: 13px;
  font-weight: 720;
}

[data-ctm-right-utility][data-ctm-visible="false"] { display: none !important; }

:root[data-ctm-shell-preset="classic-blue"] [data-ctm-right-tools="true"] {
  justify-content: flex-start !important;
  overflow: hidden !important;
  margin: 0 4px 4px !important;
  border: 1px solid var(--ctm-shell-border) !important;
  border-radius: 7px !important;
  background: var(--ctm-chrome-highlight) !important;
  box-shadow: inset 0 0 0 2px #fff !important;
}

:root[data-ctm-shell-preset="classic-blue"] [data-ctm-right-tools="true"]::before {
  content: "Codex 工具";
  height: 34px;
  display: flex;
  align-items: center;
  flex: 0 0 auto;
  padding: 0 11px;
  border-bottom: 1px solid var(--ctm-shell-border);
  background: linear-gradient(180deg, #fff, var(--ctm-shell-panel-alt));
  color: #174a7d;
  font-size: 13px;
  font-weight: 700;
}

:root[data-ctm-shell-preset="classic-blue"] [data-ctm-right-tools="true"] button {
  border: 1px solid transparent !important;
  border-radius: 3px !important;
  color: #174a7d !important;
}

:root[data-ctm-shell-preset="classic-blue"] [data-ctm-right-tools="true"] button:hover {
  border-color: var(--ctm-shell-border) !important;
  background: linear-gradient(180deg, #fff, var(--ctm-shell-panel-alt)) !important;
}

:root[data-ctm-shell-preset="classic-blue"] [data-ctm-output-panel="true"] {
  overflow: hidden !important;
  border: 1px solid var(--ctm-shell-border) !important;
  border-radius: 8px !important;
  background: var(--ctm-chrome-highlight) !important;
  box-shadow: inset 0 0 0 2px #fff, 0 5px 16px ${rgba("#174A7D", 0.2)} !important;
}

:root[data-ctm-shell-preset="classic-blue"] [data-ctm-output-header="true"] {
  border-bottom: 1px solid var(--ctm-shell-border) !important;
  background: linear-gradient(180deg, #fff, var(--ctm-shell-panel-alt)) !important;
  color: #174a7d !important;
}

@media (max-width: ${responsive.compactWidth}px), (max-height: ${responsive.shortHeight}px) {
  :root[data-codex-window-type="electron"] { --ctm-decoration-scale: ${responsive.decorationScale}; }
  #ctm-widget-layer > [data-ctm-widget][data-ctm-attachment="free"] { max-width: calc(100% * var(--ctm-decoration-scale)); }
}

${responsive.hideBackgroundWidgets ? `@media (max-width: ${responsive.compactWidth}px), (max-height: ${responsive.shortHeight}px) {
  #ctm-widget-layer > [data-ctm-widget][data-ctm-depth="background"] { display: none !important; }
}` : ""}

@media (prefers-reduced-motion: reduce) {
  #ctm-widget-layer > [data-ctm-widget] > img { transform: none !important; }
}

:root[data-ctm-shell-preset="classic-blue"] .composer-surface-chrome {
  border: 1px solid var(--ctm-shell-border) !important;
  border-radius: 7px !important;
  outline: 0 !important;
  background: linear-gradient(180deg, #fff, var(--ctm-chrome-highlight)) !important;
  box-shadow: inset 0 0 0 2px ${rgba(surfaces.panelAlt, 0.5)}, 0 3px 12px ${rgba("#174A7D", 0.16)} !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}

:root[data-ctm-shell-preset="classic-blue"] [data-ctm-thread-scroll="true"] {
  box-sizing: border-box !important;
  padding-top: 34px !important;
  border-right: 1px solid var(--ctm-shell-border) !important;
  border-left: 1px solid var(--ctm-shell-border) !important;
  background: #fff !important;
  box-shadow: inset 0 0 0 2px ${rgba(surfaces.panelAlt, 0.34)} !important;
}

#ctm-thread-titlebar {
  display: none;
}

:root[data-ctm-shell-preset="classic-blue"] #ctm-thread-titlebar {
  position: absolute;
  z-index: 24;
  top: 0;
  right: 0;
  left: 0;
  height: 34px;
  display: flex;
  align-items: center;
  box-sizing: border-box;
  padding: 0 13px;
  border-bottom: 1px solid var(--ctm-shell-border);
  background: linear-gradient(180deg, #fff, var(--ctm-shell-panel-alt));
  box-shadow: inset 0 0 0 1px #fff;
  color: #174a7d;
  font-size: 13px;
  font-weight: 700;
  pointer-events: none;
}

:root[data-ctm-shell-preset="classic-blue"] [data-turn-key] {
  box-sizing: border-box !important;
  overflow: visible !important;
  border: 0 !important;
  border-radius: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
}

:root[data-ctm-shell-preset="classic-blue"] [data-local-conversation-final-assistant] {
  border: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}

:root[data-ctm-shell-preset="classic-blue"] [data-user-message-bubble] {
  border: 1px solid var(--ctm-shell-border) !important;
  border-radius: 6px !important;
  background: linear-gradient(180deg, #fff, var(--ctm-shell-panel-alt)) !important;
  box-shadow: inset 0 0 0 1px #fff, 0 2px 6px ${rgba("#174A7D", 0.12)} !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}

:root[data-ctm-shell-preset="classic-blue"] [data-turn-key] :is([data-local-conversation-final-assistant], [data-user-message-bubble]) {
  color: #12385f !important;
}

:root[data-ctm-shell-preset="classic-blue"] :is(pre, [data-language], [class*="code-block"]) {
  border: 1px solid var(--ctm-shell-border) !important;
  border-radius: 6px !important;
  background: var(--ctm-code-surface) !important;
  box-shadow: inset 0 0 0 1px #fff !important;
}

:root[data-ctm-shell-preset="classic-blue"] :not(pre) > code {
  border: 1px solid ${rgba(surfaces.border, 0.42)} !important;
  border-radius: 4px !important;
  background: var(--ctm-inline-code-surface) !important;
  color: #12385f !important;
}

:root[data-ctm-shell-preset="classic-blue"] :is([role="dialog"], dialog, [role="menu"], [role="listbox"], [data-radix-popper-content-wrapper] > *) {
  border-color: var(--ctm-shell-border) !important;
  border-radius: 7px !important;
  background: var(--ctm-chrome-highlight) !important;
  box-shadow: inset 0 0 0 1px #fff, 0 8px 28px ${rgba("#174A7D", 0.24)} !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}

:root[data-ctm-shell-preset="classic-blue"] * {
  scrollbar-color: ${mixColor(surfaces.border, "#FFFFFF", 0.2)} var(--ctm-shell-panel) !important;
}

#root {
  color: var(--ctm-text) !important;
  background-image: ${background} !important;
  background-position: ${composition.positionX}% ${composition.positionY}% !important;
  background-size: ${composition.scale} !important;
  background-attachment: fixed !important;
  background-repeat: no-repeat !important;
}

.app-shell-left-panel {
  position: relative !important;
  background: ${rgba(palette.surface, Math.min(0.96, material.glassOpacity + 0.08))} !important;
  border-right: 1px solid ${border} !important;
  box-shadow: inset -1px 0 ${rgba(palette.accent, 0.16)}, inset 0 0 34px ${rgba(palette.secondary, 0.06)} !important;
  backdrop-filter: blur(${material.blur}px) saturate(1.08) !important;
}

.app-shell-left-panel::after {
  content: "";
  position: absolute;
  z-index: 0;
  inset: 10px 8px;
  border: 1px solid ${rgba(palette.accent, isLight ? 0.18 : 0.22)};
  border-radius: ${Math.min(material.radius, 12)}px;
  box-shadow: inset 0 0 0 1px ${rgba(palette.secondary, isLight ? 0.08 : 0.1)};
  pointer-events: none;
}

.app-shell-left-panel > * {
  position: relative;
  z-index: 1;
}

.app-shell-left-panel[data-ctm-sidebar-visible="false"] {
  display: none !important;
}

.main-surface,
.browser-main-surface {
  position: relative !important;
  isolation: isolate !important;
  background: linear-gradient(180deg, transparent 0%, ${rgba(palette.surface, material.backdropDim)} 100%) !important;
}

.main-surface::after,
.browser-main-surface::after {
  content: "";
  position: absolute;
  z-index: 0;
  inset: clamp(10px, 1.4vw, 22px);
  border: 1px solid ${rgba(palette.accent, isLight ? 0.2 : 0.28)};
  border-radius: ${Math.min(material.radius + 4, 20)}px;
  box-shadow: inset 0 0 0 3px ${rgba(palette.surface, 0.16)}, inset 0 0 0 4px ${rgba(palette.secondary, 0.12)}, 0 14px 50px ${softShadow};
  pointer-events: none;
}

.composer-surface-chrome,
[data-codex-approval-surface] {
  color: var(--ctm-text) !important;
  background: var(--ctm-composer-surface) !important;
  border: 1px solid var(--ctm-glass-border) !important;
  border-radius: ${material.radius}px !important;
  box-shadow: 0 16px 42px ${softShadow} !important;
  backdrop-filter: blur(${material.blur}px) saturate(1.06) !important;
  -webkit-backdrop-filter: blur(${material.blur}px) saturate(1.06) !important;
}

.composer-surface-chrome {
  background: var(--ctm-composer-background) !important;
  background-position: ${composition.positionX}% ${composition.positionY}% !important;
  background-size: ${composer.style === "image" ? "cover" : "auto"} !important;
  border-color: var(--ctm-composer-border) !important;
  outline: 1px solid ${rgba(palette.secondary, isLight ? 0.18 : 0.24)} !important;
  outline-offset: -5px !important;
  box-shadow: var(--ctm-composer-shadow), inset 0 0 0 3px ${rgba(palette.surface, 0.13)} !important;
}

[data-ctm-sidebar-icon],
[data-ctm-card-icon] {
  display: inline-grid !important;
  place-items: center !important;
  flex: 0 0 auto !important;
  color: var(--ctm-accent) !important;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace !important;
  font-style: normal !important;
  line-height: 1 !important;
  pointer-events: none !important;
}

[data-ctm-sidebar-icon] { width: 18px !important; font-size: 14px !important; }
[data-ctm-card-icon] { width: 24px !important; height: 24px !important; border: 1px solid ${rgba(palette.accent, 0.62)} !important; border-radius: 50% !important; background: ${rgba(palette.surface, isLight ? 0.26 : 0.48)} !important; box-shadow: 0 0 0 3px ${rgba(palette.accent, 0.08)} !important; font-size: 13px !important; }

[data-ctm-sidebar-action] [data-ctm-sidebar-icon] {
  height: 18px !important;
  border-radius: 50% !important;
  background: ${rgba(palette.accent, isLight ? 0.1 : 0.14)} !important;
  box-shadow: inset 0 0 0 1px ${rgba(palette.accent, 0.2)} !important;
}

[data-ctm-sidebar-action] {
  border: 1px solid transparent !important;
  border-radius: ${Math.min(material.radius, 10)}px !important;
}

[data-ctm-sidebar-action]:hover {
  border-color: ${rgba(palette.accent, 0.2)} !important;
  background: linear-gradient(90deg, ${rgba(palette.accent, 0.12)}, ${rgba(palette.secondary, 0.05)}) !important;
}

[data-ctm-home-card] {
  position: relative !important;
  isolation: isolate !important;
  border-radius: ${Math.min(material.radius, 12)}px !important;
}

[data-ctm-home-card] button {
  overflow: hidden !important;
  border: 1px solid ${rgba(palette.accent, isLight ? 0.26 : 0.34)} !important;
  border-radius: ${Math.min(material.radius, 12)}px !important;
  background: linear-gradient(145deg, ${rgba(mixColor(palette.surface, palette.secondary, isLight ? 0.05 : 0.08), Math.max(0.68, material.glassOpacity - 0.04))}, ${rgba(palette.surface, Math.max(0.58, material.glassOpacity - 0.15))}) !important;
  box-shadow: inset 0 0 0 3px ${rgba(palette.surface, 0.2)}, inset 0 0 0 4px ${rgba(palette.secondary, 0.1)}, 0 14px 36px ${softShadow} !important;
  backdrop-filter: blur(${Math.max(10, material.blur)}px) saturate(1.08) !important;
  -webkit-backdrop-filter: blur(${Math.max(10, material.blur)}px) saturate(1.08) !important;
}

[data-ctm-home-card]::before {
  content: "";
  position: absolute;
  z-index: 3;
  top: -5px;
  left: 50%;
  width: 22px;
  height: 12px;
  border: 1px solid ${rgba(palette.text, 0.28)};
  border-radius: 3px 3px 9px 9px;
  background: linear-gradient(135deg, ${palette.accent}, ${palette.secondary});
  box-shadow: 0 4px 14px ${rgba(palette.accent, 0.3)};
  transform: translateX(-50%) rotate(45deg) scale(0.72);
  pointer-events: none;
}

[data-ctm-home-card]::after {
  content: "";
  position: absolute;
  z-index: 2;
  inset: 5px;
  border: 1px solid ${rgba(palette.text, isLight ? 0.1 : 0.14)};
  border-radius: ${Math.max(2, Math.min(material.radius - 4, 8))}px;
  pointer-events: none;
}

[data-ctm-home-card]:nth-child(2)::before { background: linear-gradient(135deg, ${palette.secondary}, ${palette.accent}); }
[data-ctm-home-card]:nth-child(3)::before { background: linear-gradient(135deg, ${palette.text}, ${palette.accent}); }
[data-ctm-home-card]:nth-child(4)::before { background: linear-gradient(135deg, ${palette.secondary}, ${palette.text}); }

[data-user-message-bubble] {
  color: var(--ctm-text) !important;
  background: var(--ctm-user-surface) !important;
  border: 1px solid var(--ctm-user-border) !important;
  border-radius: ${material.radius}px !important;
  padding: 10px 14px !important;
  box-shadow: 0 8px 24px ${softShadow} !important;
  backdrop-filter: blur(${material.blur}px) saturate(1.08) !important;
  -webkit-backdrop-filter: blur(${material.blur}px) saturate(1.08) !important;
}

[data-local-conversation-final-assistant] {
  color: var(--ctm-text) !important;
  background: var(--ctm-assistant-surface) !important;
  border: 1px solid var(--ctm-glass-border) !important;
  border-radius: ${material.radius}px !important;
  padding: clamp(15px, 1.4vw, 18px) clamp(16px, 1.7vw, 20px) clamp(13px, 1.2vw, 16px) !important;
  box-shadow: 0 12px 38px ${softShadow} !important;
  backdrop-filter: blur(${material.blur}px) saturate(1.04) !important;
  -webkit-backdrop-filter: blur(${material.blur}px) saturate(1.04) !important;
}

[data-app-action-sidebar-thread-active="true"] {
  background: linear-gradient(90deg, ${rgba(palette.accent, 0.2)}, ${rgba(palette.secondary, 0.12)}) !important;
}

[role="dialog"],
dialog,
[role="menu"],
[role="listbox"],
[data-radix-popper-content-wrapper] > * {
  color: var(--ctm-text) !important;
  background: var(--ctm-elevated-surface) !important;
  border: 1px solid var(--ctm-glass-border) !important;
  box-shadow: 0 24px 70px var(--ctm-glass-shadow) !important;
  backdrop-filter: blur(${Math.max(material.blur, 18)}px) saturate(1.06) !important;
  -webkit-backdrop-filter: blur(${Math.max(material.blur, 18)}px) saturate(1.06) !important;
}

[data-ctm-home-cluster="true"][data-ctm-welcome-placement="custom"] {
  z-index: 1;
  transform: translate3d(var(--ctm-welcome-offset-x, 0), var(--ctm-welcome-offset-y, 0), 0) !important;
  transition: none !important;
}

[data-ctm-home-module][data-ctm-module-moved="true"] {
  transform: translate3d(var(--ctm-module-offset-x, 0), var(--ctm-module-offset-y, 0), 0) !important;
  transition: none !important;
}

[data-ctm-home-card][data-ctm-card-moved="true"] {
  transform: translate3d(var(--ctm-card-offset-x, 0), var(--ctm-card-offset-y, 0), 0) !important;
  transition: none !important;
}

[data-ctm-welcome-host="true"][data-ctm-welcome-icon-visible="false"] > [data-testid="home-icon"],
[data-ctm-welcome-host="true"][data-ctm-welcome-copy-visible="false"] > :is([data-feature="game-source"], #ctm-welcome-kicker, #ctm-welcome-subtitle),
[data-ctm-home-card][data-ctm-visible="false"],
[data-ctm-home-suggestions="true"][data-ctm-visible="false"],
[data-ctm-sidebar-action][data-ctm-visible="false"] {
  display: none !important;
}

[data-ctm-home-suggestions="true"][data-ctm-cards-module-visible="false"] {
  display: none !important;
}

#ctm-widget-layer {
  position: absolute !important;
  z-index: 20 !important;
  inset: 0 !important;
  overflow: hidden !important;
  pointer-events: none !important;
}

#ctm-widget-layer > [data-ctm-widget] {
  position: absolute !important;
  display: block !important;
  transform-origin: center !important;
  pointer-events: none !important;
  user-select: none !important;
}

#ctm-widget-layer > [data-ctm-widget][data-ctm-depth="background"] { z-index: -1 !important; }
#ctm-widget-layer > [data-ctm-widget][data-ctm-depth="content"] { z-index: 1 !important; }
#ctm-widget-layer > [data-ctm-widget][data-ctm-depth="foreground"] { z-index: 3 !important; }

#ctm-widget-layer > [data-ctm-widget] > img {
  display: block !important;
  width: 100% !important;
  height: auto !important;
  max-width: none !important;
  max-height: none !important;
  pointer-events: none !important;
  user-select: none !important;
  filter: blur(var(--ctm-widget-blur, 0px)) !important;
  transform: translate3d(var(--ctm-widget-parallax-x, 0px), var(--ctm-widget-parallax-y, 0px), 0) !important;
  transition: transform 90ms linear !important;
}

#ctm-widget-layer > [data-ctm-widget-type="image"][data-ctm-attachment="free"] > img {
  padding: clamp(3px, .3vw, 7px) !important;
  border: 1px solid ${rgba(palette.accent, isLight ? 0.34 : 0.46)} !important;
  border-radius: ${Math.min(material.radius, 12)}px !important;
  background: ${rgba(palette.surface, isLight ? 0.66 : 0.78)} !important;
  box-shadow: inset 0 0 0 3px ${rgba(palette.secondary, 0.09)}, 0 14px 34px ${softShadow} !important;
  backdrop-filter: blur(${Math.round(material.blur * 0.5)}px) !important;
}

#ctm-widget-layer > [data-ctm-widget][data-ctm-attachment^="composer-"] > img {
  height: 100% !important;
  max-height: none !important;
}

#ctm-widget-layer > [data-ctm-widget][data-ctm-attachment="composer-frame"] > img {
  object-fit: fill !important;
}

#ctm-widget-layer > [data-ctm-widget][data-ctm-attachment="composer-cover"] {
  overflow: hidden !important;
  border-radius: ${material.radius}px !important;
}

#ctm-widget-layer > [data-ctm-widget][data-ctm-attachment="composer-cover"] > img {
  object-fit: cover !important;
}

#ctm-widget-layer > [data-ctm-widget-type="text"] > span {
  display: block !important;
  width: max-content !important;
  max-width: 100% !important;
  padding: 10px 12px !important;
  border: 1px solid var(--ctm-glass-border) !important;
  border-radius: ${Math.min(material.radius, 12)}px !important;
  color: var(--ctm-text) !important;
  background: var(--ctm-panel-surface) !important;
  box-shadow: 0 10px 28px ${softShadow} !important;
  font-size: 14px !important;
  line-height: 1.45 !important;
  white-space: pre-wrap !important;
  overflow-wrap: anywhere !important;
  backdrop-filter: blur(${Math.round(material.blur * 0.45)}px) !important;
}

#ctm-widget-layer > [data-ctm-widget-type="text"][data-ctm-orientation="vertical"] > span {
  width: auto !important;
  max-width: none !important;
  max-height: 48% !important;
  writing-mode: vertical-rl !important;
  text-orientation: upright !important;
}

[data-ctm-home-cluster="true"][data-ctm-welcome-empty="true"] > :first-child {
  min-height: 0 !important;
}

[data-ctm-welcome-host="true"][data-ctm-welcome-align="left"] { align-items: flex-start !important; }
[data-ctm-welcome-host="true"][data-ctm-welcome-align="center"] { align-items: center !important; }
[data-ctm-welcome-host="true"][data-ctm-welcome-align="right"] { align-items: flex-end !important; }
[data-ctm-welcome-host="true"][data-ctm-welcome-align="left"] > :is([data-feature="game-source"], #ctm-welcome-kicker, #ctm-welcome-subtitle) { text-align: left !important; }
[data-ctm-welcome-host="true"][data-ctm-welcome-align="center"] > :is([data-feature="game-source"], #ctm-welcome-kicker, #ctm-welcome-subtitle) { text-align: center !important; }
[data-ctm-welcome-host="true"][data-ctm-welcome-align="right"] > :is([data-feature="game-source"], #ctm-welcome-kicker, #ctm-welcome-subtitle) { text-align: right !important; }
[data-ctm-welcome-host="true"][data-ctm-welcome-align="left"] > [data-feature="game-source"] { justify-content: flex-start !important; }
[data-ctm-welcome-host="true"][data-ctm-welcome-align="center"] > [data-feature="game-source"] { justify-content: center !important; }
[data-ctm-welcome-host="true"][data-ctm-welcome-align="right"] > [data-feature="game-source"] { justify-content: flex-end !important; }

[data-ctm-welcome-host="true"] > [data-feature="game-source"] {
  font-family: ui-serif, Georgia, "Times New Roman", serif !important;
  text-shadow: 0 2px 18px ${rgba(palette.surface, isLight ? 0.16 : 0.62)}, 0 0 28px ${rgba(palette.accent, 0.12)} !important;
}

#ctm-welcome-kicker,
#ctm-welcome-subtitle {
  display: block;
  width: min(80vw, 680px);
  pointer-events: none;
  text-align: center;
  white-space: normal;
}

#ctm-welcome-kicker {
  margin-bottom: -16px;
  color: var(--ctm-accent);
  font-size: 10px;
  line-height: 1.2;
  font-weight: 800;
  letter-spacing: 0;
  text-shadow: 0 0 18px ${rgba(palette.accent, 0.28)};
}

#ctm-welcome-subtitle {
  margin-top: -16px;
  color: color-mix(in srgb, var(--ctm-text) 62%, transparent);
  font-size: 13px;
  line-height: 1.45;
  font-weight: 450;
}`;
}

function nativeUiProbeScript() {
  return `
    const nativeRound = (value) => Math.round(value * 100) / 100;
    const nativeRect = (element, offsetX = 0, offsetY = 0) => {
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      return {
        left: nativeRound(rect.left - offsetX), top: nativeRound(rect.top - offsetY),
        width: nativeRound(rect.width), height: nativeRound(rect.height),
        right: nativeRound(rect.right - offsetX), bottom: nativeRound(rect.bottom - offsetY)
      };
    };
    const nativeSvg = (root) => {
      const svg = root?.matches?.("svg") ? root : root?.querySelector?.('svg[data-ctm-original-icon="true"], svg');
      if (!svg) return null;
      const allowedTags = new Set(["path", "circle", "rect", "line", "polyline", "polygon", "ellipse"]);
      const allowedAttributes = new Set([
        "d", "fill", "fill-rule", "clip-rule", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin",
        "cx", "cy", "r", "x", "y", "width", "height", "x1", "y1", "x2", "y2", "points", "rx", "ry",
        "transform", "opacity"
      ]);
      const shapes = [...svg.querySelectorAll("path, circle, rect, line, polyline, polygon, ellipse")].slice(0, 24).map((shape) => ({
        tag: shape.tagName.toLowerCase(),
        attributes: Object.fromEntries([...shape.attributes]
          .filter((attribute) => allowedAttributes.has(attribute.name))
          .map((attribute) => [attribute.name, attribute.value]))
      })).filter((shape) => allowedTags.has(shape.tag) && Object.keys(shape.attributes).length);
      if (!shapes.length) return null;
      const svgRect = svg.getBoundingClientRect();
      const style = getComputedStyle(svg);
      const rootAttributes = new Set(["fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "opacity"]);
      return {
        viewBox: svg.getAttribute("viewBox") ?? "0 0 16 16",
        width: nativeRound(svgRect.width || Number(svg.getAttribute("width")) || 16),
        height: nativeRound(svgRect.height || Number(svg.getAttribute("height")) || 16),
        color: style.color,
        attributes: Object.fromEntries([...svg.attributes]
          .filter((attribute) => rootAttributes.has(attribute.name))
          .map((attribute) => [attribute.name, attribute.value])),
        shapes
      };
    };
    const nativeSidebarLabels = {
      newTask: ["新建任务", "New task"], scheduled: ["已安排", "Scheduled"],
      plugins: ["插件", "Plugins"], sites: ["站点", "Sites"],
      pullRequests: ["拉取请求", "Pull requests"], chat: ["聊天", "Chat"]
    };
    const nativeSidebarPanel = document.querySelector(".app-shell-left-panel");
    const nativeSidebarIcons = {};
    const nativeSidebarActions = {};
    if (nativeSidebarPanel) {
      for (const [key, labels] of Object.entries(nativeSidebarLabels)) {
        const matchedLabel = [...nativeSidebarPanel.querySelectorAll("span")].find((element) =>
          element.children.length === 0 && labels.includes(element.dataset.ctmOriginalText ?? element.textContent?.trim())
        );
        const action = matchedLabel?.closest("button, a, [role=button]")
          ?? nativeSidebarPanel.querySelector('[data-ctm-sidebar-action="' + key + '"]');
        const icon = nativeSvg(action);
        if (icon) nativeSidebarIcons[key] = icon;
        if (action) {
          const label = [...action.querySelectorAll("span")].find((element) =>
            element.children.length === 0 && (labels.includes(element.textContent?.trim()) || element.dataset.ctmOriginalText)
          );
          nativeSidebarActions[key] = {
            label: label?.dataset.ctmOriginalText ?? label?.textContent?.trim() ?? labels[0],
            rect: nativeRect(action),
            icon
          };
        }
      }
    }
    const nativeHeading = document.querySelector('[data-feature="game-source"]');
    const nativeHomeHost = nativeHeading?.parentElement ?? null;
    const nativeMain = document.querySelector(".main-surface, .browser-main-surface");
    const nativeHomeIcon = nativeHomeHost?.querySelector(':scope > [data-testid="home-icon"]') ?? document.querySelector('[data-testid="home-icon"]');
    const nativeSuggestions = document.querySelector('[class*="group/home-suggestions"]');
    const nativeSuggestionsWrapper = nativeSuggestions?.parentElement ?? null;
    const nativeCluster = nativeHeading?.closest('[data-ctm-home-cluster="true"]')
      ?? nativeSuggestions?.closest('[data-ctm-home-cluster="true"]');
    const nativeNumber = (value) => Number.parseFloat(value) || 0;
    const nativeClusterX = nativeCluster ? nativeNumber(nativeCluster.style.getPropertyValue("--ctm-welcome-offset-x")) : 0;
    const nativeClusterY = nativeCluster ? nativeNumber(nativeCluster.style.getPropertyValue("--ctm-welcome-offset-y")) : 0;
    const nativeModuleX = nativeSuggestionsWrapper ? nativeNumber(nativeSuggestionsWrapper.style.getPropertyValue("--ctm-module-offset-x")) : 0;
    const nativeModuleY = nativeSuggestionsWrapper ? nativeNumber(nativeSuggestionsWrapper.style.getPropertyValue("--ctm-module-offset-y")) : 0;
    const nativeIconModuleX = nativeHomeIcon ? nativeNumber(nativeHomeIcon.style.getPropertyValue("--ctm-module-offset-x")) : 0;
    const nativeIconModuleY = nativeHomeIcon ? nativeNumber(nativeHomeIcon.style.getPropertyValue("--ctm-module-offset-y")) : 0;
    const nativeCopyModuleX = nativeHeading ? nativeNumber(nativeHeading.style.getPropertyValue("--ctm-module-offset-x")) : 0;
    const nativeCopyModuleY = nativeHeading ? nativeNumber(nativeHeading.style.getPropertyValue("--ctm-module-offset-y")) : 0;
    const nativeCardButtons = nativeSuggestions
      ? [...nativeSuggestions.querySelectorAll("button")].filter((button) => button.querySelector("svg") || button.getAttribute("aria-labelledby"))
      : [];
    const nativeCards = nativeCardButtons.slice(0, 4).map((button) => {
      const labelId = button.getAttribute("aria-labelledby")?.trim().split(/\\s+/)[0];
      const labelled = labelId ? document.getElementById(labelId) : null;
      const label = labelled ?? [...button.querySelectorAll("span, p, div")].find((element) =>
        element.children.length === 0 && element.textContent?.trim()
      );
      const cardHost = button.closest("[data-ctm-home-card]");
      const cardOffsetX = cardHost ? nativeNumber(cardHost.style.getPropertyValue("--ctm-card-offset-x")) : 0;
      const cardOffsetY = cardHost ? nativeNumber(cardHost.style.getPropertyValue("--ctm-card-offset-y")) : 0;
      return {
        label: label?.dataset.ctmOriginalText ?? label?.textContent?.trim() ?? button.textContent?.trim() ?? "",
        icon: nativeSvg(button),
        rect: nativeRect(button, nativeClusterX + nativeModuleX + cardOffsetX, nativeClusterY + nativeModuleY + cardOffsetY)
      };
    });
    const nativeVisibleCards = nativeCards.filter((card) => card.rect);
    const nativeCardsRect = nativeVisibleCards.length === 4 ? {
      left: Math.min(...nativeVisibleCards.map((card) => card.rect.left)),
      top: Math.min(...nativeVisibleCards.map((card) => card.rect.top)),
      right: Math.max(...nativeVisibleCards.map((card) => card.rect.right)),
      bottom: Math.max(...nativeVisibleCards.map((card) => card.rect.bottom))
    } : null;
    if (nativeCardsRect) {
      nativeCardsRect.width = nativeRound(nativeCardsRect.right - nativeCardsRect.left);
      nativeCardsRect.height = nativeRound(nativeCardsRect.bottom - nativeCardsRect.top);
    }
    const nativeUi = {
      sidebarIcons: nativeSidebarIcons,
      sidebarActions: nativeSidebarActions,
      home: nativeHeading && nativeSuggestions && nativeCards.length === 4 ? {
        main: nativeRect(nativeMain),
        cluster: nativeRect(nativeHomeHost, nativeClusterX, nativeClusterY),
        iconRect: nativeRect(nativeHomeIcon, nativeClusterX + nativeIconModuleX, nativeClusterY + nativeIconModuleY),
        icon: nativeSvg(nativeHomeIcon),
        headingRect: nativeRect(nativeHeading, nativeClusterX + nativeCopyModuleX, nativeClusterY + nativeCopyModuleY),
        heading: nativeHeading?.querySelector("span")?.dataset.ctmOriginalText
          ?? nativeHeading?.textContent?.trim() ?? "",
        suggestions: nativeRect(nativeSuggestions, nativeClusterX + nativeModuleX, nativeClusterY + nativeModuleY),
        cardsRect: nativeCardsRect,
        cards: nativeCards
      } : null
    };
  `;
}

export function buildApplyExpression(payload) {
  const css = renderThemeCss(payload);
  const welcome = payload.theme.welcome ?? {};
  const sidebar = payload.theme.sidebar ?? {};
  const shell = payload.theme.shell ?? {};
  const responsive = payload.theme.responsive ?? {};
  const rightSidebar = payload.theme.rightSidebar ?? {};
  const pet = payload.theme.pet ?? {};
  const buddyPet = pet.buddy ?? {};
  const petDataUrls = payload.petDataUrls ?? {};
  const data = JSON.stringify({
    id: payload.theme.id,
    css,
    copy: payload.theme.copy,
    welcome: {
      placement: welcome.placement ?? "native",
      positionX: welcome.positionX ?? 50,
      positionY: welcome.positionY ?? 22,
      alignment: welcome.alignment ?? "center",
      visibility: {
        icon: welcome.visibility?.icon ?? true,
        copy: welcome.visibility?.copy ?? true,
        cardsModule: welcome.visibility?.cardsModule ?? true,
        cards: welcome.visibility?.cards ?? [true, true, true, true],
      },
      modules: {
        icon: welcome.modules?.icon ?? { offsetX: 0, offsetY: 0 },
        copy: welcome.modules?.copy ?? { offsetX: 0, offsetY: 0 },
        cards: welcome.modules?.cards ?? { offsetX: 0, offsetY: 0 },
      },
      cardModules: Array.from({ length: welcome.cardLabels?.length ?? welcome.visibility?.cards?.length ?? 4 }, (_, index) =>
        welcome.cardModules?.[index] ?? { offsetX: 0, offsetY: 0 }),
      cardLabels: welcome.cardLabels ?? null,
      cardIcons: welcome.cardIcons ?? Array.from({ length: welcome.visibility?.cards?.length ?? 4 }, () => "native"),
    },
    sidebar: {
      visible: sidebar.visible ?? true,
      brand: sidebar.brand ?? "Codex",
      visibility: {
        newTask: sidebar.visibility?.newTask ?? true,
        scheduled: sidebar.visibility?.scheduled ?? true,
        plugins: sidebar.visibility?.plugins ?? true,
        sites: sidebar.visibility?.sites ?? true,
        pullRequests: sidebar.visibility?.pullRequests ?? true,
        chat: sidebar.visibility?.chat ?? true,
      },
      actions: sidebar.actions ?? {},
    },
    shell: {
      preset: shell.preset ?? "native",
      title: shell.title ?? "Codex",
      topbar: { visible: shell.topbar?.visible ?? false },
      petDock: {
        visible: shell.petDock?.visible ?? false,
        width: shell.petDock?.width ?? 20,
        title: shell.petDock?.title ?? "Codex 宠物",
        placeholder: shell.petDock?.placeholder ?? "将 Codex 宠物拖到这里",
      },
      statusbar: {
        visible: shell.statusbar?.visible ?? false,
        text: shell.statusbar?.text ?? "Codex 已就绪",
      },
    },
    responsive: {
      compactWidth: responsive.compactWidth ?? 1120,
      shortHeight: responsive.shortHeight ?? 720,
      decorationScale: responsive.decorationScale ?? 0.82,
      hideBackgroundWidgets: responsive.hideBackgroundWidgets ?? false,
    },
    rightSidebar: {
      enabled: rightSidebar.enabled ?? shell.petDock?.visible ?? false,
      width: rightSidebar.width ?? shell.petDock?.width ?? 22,
      title: rightSidebar.title ?? shell.petDock?.title ?? "主题工具坞",
      opacity: rightSidebar.opacity ?? 0.9,
      utilities: rightSidebar.utilities ?? { files: true, tasks: true, browser: true, terminal: true },
    },
    pet: {
      enabled: pet.enabled ?? shell.petDock?.visible ?? false,
      preset: pet.preset ?? "native",
      name: pet.name ?? shell.petDock?.title ?? "Codex 小伙伴",
      dataUrl: petDataUrls.primary ?? payload.petDataUrl ?? null,
      sprite: payload.petSprite ?? null,
      scale: pet.scale ?? 0.82,
      position: pet.position ?? "bottom",
      motion: pet.motion ?? "float",
      speech: pet.speech ?? shell.petDock?.placeholder ?? "今天也一起把事情做好。",
      buddy: {
        enabled: buddyPet.enabled ?? false,
        preset: buddyPet.preset ?? "native",
        name: buddyPet.name ?? "访客小伙伴",
        dataUrl: petDataUrls.buddy ?? null,
        sprite: payload.buddyPetSprite ?? null,
        scale: buddyPet.scale ?? 0.74,
        position: buddyPet.position ?? "center",
        motion: buddyPet.motion ?? "breathe",
        speech: buddyPet.speech ?? "我来串门啦。",
      },
      interaction: {
        enabled: pet.interaction?.enabled ?? true,
        speech: pet.interaction?.speech ?? "碰个面，继续开工。",
      },
      care: {
        enabled: pet.care?.enabled ?? true,
        showStatus: pet.care?.showStatus ?? true,
        dailyGoal: pet.care?.dailyGoal ?? 4,
      },
      social: {
        enabled: pet.social?.enabled ?? false,
        serviceUrl: pet.social?.serviceUrl ?? "https://pet.unreal.ink",
      },
    },
    widgets: (payload.theme.widgets ?? []).map((widget) => ({
      ...widget,
      dataUrl: payload.widgetDataUrls?.[widget.id] ?? null,
    })),
  });
  return `(() => {
    const payload = ${data};
    if (window.__codexPetOnlyRefreshTimer) clearInterval(window.__codexPetOnlyRefreshTimer);
    delete window.__codexPetOnlyRefreshTimer;
    if (window.__codexPetOnlyClick) document.removeEventListener("click", window.__codexPetOnlyClick, true);
    delete window.__codexPetOnlyClick;
    document.getElementById("codex-pet-only-style")?.remove();
    delete document.documentElement.dataset.codexPetProfile;
    const mainUi = document.querySelector(".main-surface, .browser-main-surface");
    if (!mainUi) {
      return {
        ready: false,
        themeId: null,
        reason: "main-ui-not-ready",
        viewport: { width: window.innerWidth, height: window.innerHeight },
        matches: { main: 0 }
      };
    }
    const styleId = "codex-theme-studio-style";
    let style = document.getElementById(styleId);
    if (!style) {
      style = document.createElement("style");
      style.id = styleId;
      document.head.appendChild(style);
    }
	    style.textContent = payload.css;
	    document.documentElement.dataset.codexThemeManager = payload.id;
	    ${buildPetResetSource()}

    const findHomeCluster = (host) => {
      const welcomeWrapper = host.parentElement;
      const candidate = welcomeWrapper?.parentElement;
      return candidate?.querySelector('[class*="group/home-suggestions"]') ? candidate : host;
    };

    const sidebarActionLabels = {
      newTask: ["新建任务", "New task"],
      scheduled: ["已安排", "Scheduled"],
      plugins: ["插件", "Plugins"],
      sites: ["站点", "Sites"],
      pullRequests: ["拉取请求", "Pull requests"],
      chat: ["聊天", "Chat"],
    };

	    const sidebarIconGlyphs = {
	      plus: "+", calendar: "◷", plugins: "◎", sites: "▦", "pull-request": "⑂", chat: "⊕",
	      terminal: ">_", folder: "□", search: "⌕", sparkles: "✦",
	    };
	    const cardIconGlyphs = {
	      search: "⌕", sparkles: "✦", review: "✓", wrench: "⌁", terminal: ">_", bolt: "ϟ", book: "▤",
	    };

	    let applyShell = () => {};
	    ${buildPetRuntimeSource()}
	    applyShell = () => {
	      document.documentElement.dataset.ctmShellPreset = payload.shell.preset;
	      const isClassic = payload.shell.preset === "classic-blue";
	      document.documentElement.dataset.ctmClassicHeader = String(isClassic && payload.shell.topbar.visible);
	      const activePets = petRuntime.configuredPets();
	      const rightSidebarActive = Boolean(payload.rightSidebar.enabled || activePets.length);
	      document.documentElement.dataset.ctmRightSidebarEnabled = String(rightSidebarActive);
	      document.documentElement.dataset.ctmPetEnabled = String(activePets.length > 0);

      document.getElementById("ctm-shell-topbar")?.remove();
      document.getElementById("ctm-pet-dock")?.remove();
      document.getElementById("ctm-shell-statusbar")?.remove();
      document.getElementById("ctm-right-sidebar-header")?.remove();

      for (const element of document.querySelectorAll("[data-ctm-window-control], [data-ctm-window-controls], [data-ctm-window-title], [data-ctm-left-sidebar-toggle], [data-ctm-classic-workspace], [data-ctm-thread-scroll], [data-ctm-right-sidebar], [data-ctm-right-tools], [data-ctm-right-utility], [data-ctm-output-panel], [data-ctm-output-header]")) {
        delete element.dataset.ctmWindowControl;
        delete element.dataset.ctmWindowControls;
        delete element.dataset.ctmWindowTitle;
        delete element.dataset.ctmWindowPrefix;
        delete element.dataset.ctmLeftSidebarToggle;
        delete element.dataset.ctmClassicWorkspace;
        delete element.dataset.ctmThreadScroll;
        delete element.dataset.ctmThreadTitle;
        delete element.dataset.ctmRightSidebar;
        delete element.dataset.ctmRightTools;
        delete element.dataset.ctmRightUtility;
        delete element.dataset.ctmVisible;
        delete element.dataset.ctmOutputPanel;
        delete element.dataset.ctmOutputHeader;
      }

      const appHeader = document.querySelector(".app-header-tint");
      const windowTitle = [...(appHeader?.querySelectorAll("span") ?? [])].find((element) => {
        const rect = element.getBoundingClientRect();
        return element.children.length === 0 && element.textContent?.trim() && rect.width > 0 && rect.height > 0;
      }) ?? null;
      if (windowTitle) {
        windowTitle.dataset.ctmWindowTitle = "true";
        windowTitle.dataset.ctmWindowPrefix = payload.shell.title + " - ";
      }
      let classicAppTitle = document.getElementById("ctm-classic-app-title");
      if (!isClassic || windowTitle || !appHeader) {
        classicAppTitle?.remove();
      } else {
        if (!classicAppTitle) {
          classicAppTitle = document.createElement("strong");
          classicAppTitle.id = "ctm-classic-app-title";
          appHeader.append(classicAppTitle);
        }
        classicAppTitle.textContent = payload.shell.title;
      }

      const workspace = mainUi.parentElement;
      if (workspace && isClassic && payload.shell.topbar.visible) workspace.dataset.ctmClassicWorkspace = "true";

      let commandbar = document.getElementById("ctm-native-commandbar");
      if (!isClassic || !payload.shell.topbar.visible) {
        commandbar?.remove();
        commandbar = null;
      } else {
        if (!commandbar) {
          commandbar = document.createElement("nav");
          commandbar.id = "ctm-native-commandbar";
          commandbar.setAttribute("aria-label", "Codex quick actions");
          document.body.append(commandbar);
        }
        const expectedActions = [];
        for (const [key, labels] of Object.entries(sidebarActionLabels)) {
          if (!payload.sidebar.visibility[key]) continue;
          const nativeAction = document.querySelector('[data-ctm-sidebar-action="' + key + '"]');
          if (!nativeAction) continue;
          expectedActions.push(key);
          let button = commandbar.querySelector('[data-ctm-command-action="' + key + '"]');
          if (!button) {
            button = document.createElement("button");
            button.type = "button";
            button.dataset.ctmCommandAction = key;
            const icon = document.createElement("span");
            icon.setAttribute("aria-hidden", "true");
            const label = document.createElement("b");
            button.append(icon, label);
            commandbar.append(button);
          }
          const iconHost = button.firstElementChild;
          const customIcon = nativeAction.querySelector("[data-ctm-sidebar-icon]");
          const nativeIcon = nativeAction.querySelector("svg");
          iconHost.replaceChildren(customIcon?.textContent
            ? document.createTextNode(customIcon.textContent)
            : nativeIcon ? nativeIcon.cloneNode(true) : document.createTextNode(sidebarIconGlyphs[payload.sidebar.actions[key]?.icon] || "•"));
          button.lastElementChild.textContent = payload.sidebar.actions[key]?.label || labels[0];
          button.disabled = nativeAction.matches(":disabled, [aria-disabled=true]");
        }
        for (const button of commandbar.querySelectorAll("[data-ctm-command-action]")) {
          if (!expectedActions.includes(button.dataset.ctmCommandAction)) button.remove();
        }
      }

      const threadScroll = document.querySelector("[data-app-action-timeline-scroll]");
      let threadTitlebar = document.getElementById("ctm-thread-titlebar");
      if (threadScroll && isClassic) {
        threadScroll.dataset.ctmThreadScroll = "true";
        threadScroll.dataset.ctmThreadTitle = windowTitle?.textContent?.trim() || payload.shell.title;
        if (!threadTitlebar) {
          threadTitlebar = document.createElement("div");
          threadTitlebar.id = "ctm-thread-titlebar";
        }
        threadTitlebar.textContent = threadScroll.dataset.ctmThreadTitle;
        if (threadTitlebar.parentElement !== threadScroll.parentElement) threadScroll.parentElement?.prepend(threadTitlebar);
      } else {
        threadTitlebar?.remove();
        threadTitlebar = null;
      }

      const controlLabels = {
        summary: ["切换置顶摘要", "切换摘要", "Toggle pinned summary", "Toggle summary"],
        bottom: ["切换底部面板显示", "Toggle bottom panel"],
        sidebar: ["显示/隐藏侧边栏", "Show/hide sidebar", "Toggle sidebar"],
      };
      const controls = [];
      for (const [key, labels] of Object.entries(controlLabels)) {
        for (const button of document.querySelectorAll("button[aria-label]")) {
          if (!labels.includes(button.getAttribute("aria-label"))) continue;
          controls.push({ button, key });
        }
      }
      const visibleControls = controls.filter(({ button }) => {
        const rect = button.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && rect.top >= 4 && rect.bottom <= 60 && rect.right > 200;
      }).map(({ button, key }) => {
        button.dataset.ctmWindowControl = key;
        return button;
      });
      let controlsHost = visibleControls[0]?.parentElement;
	      while (controlsHost && !visibleControls.every((button) => controlsHost.contains(button))) controlsHost = controlsHost.parentElement;
	      if (controlsHost) controlsHost.dataset.ctmWindowControls = "true";
	      for (const button of document.querySelectorAll('[data-app-shell-sidebar-trigger="true"]')) {
	        button.dataset.ctmLeftSidebarToggle = "true";
	      }
	      petRuntime.mountFriendEntry({
	        controlsHost,
	        visibleControls,
	        enabled: rightSidebarActive || payload.pet.care.enabled || payload.pet.social.enabled || payload.pet.buddy.enabled,
	      });

	      const rightSidebar = [...document.querySelectorAll("aside")].find((element) => {
        const rect = element.getBoundingClientRect();
        return rect.width >= 260 && rect.height >= window.innerHeight * 0.7 && rect.right >= window.innerWidth - 2 && rect.left > window.innerWidth * 0.45;
      }) ?? null;
      if (rightSidebar) rightSidebar.dataset.ctmRightSidebar = "true";

      const scrollHost = rightSidebar
        ? [...rightSidebar.querySelectorAll("div")].find((element) => {
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return rect.height > window.innerHeight * 0.45 && (style.overflowY === "auto" || style.overflowY === "scroll");
        }) ?? rightSidebar
        : null;
	      if (rightSidebarActive && scrollHost) {
        const header = document.createElement("div");
        header.id = "ctm-right-sidebar-header";
        header.textContent = payload.rightSidebar.title;
        scrollHost.prepend(header);
      }

      const rightUtilityLabels = {
        files: ["文件", "Files"], tasks: ["侧边任务", "Tasks"],
        browser: ["浏览器", "Browser"], terminal: ["终端", "Terminal"],
      };
      if (rightSidebar) {
        for (const [key, labels] of Object.entries(rightUtilityLabels)) {
          const control = [...rightSidebar.querySelectorAll("button, [role=button]")].find((element) => {
            const label = (element.getAttribute("aria-label") || element.textContent || "").trim();
            return labels.some((candidate) => label === candidate || label.includes(candidate));
          });
          if (!control) continue;
          control.dataset.ctmRightUtility = key;
          control.dataset.ctmVisible = String(payload.rightSidebar.utilities[key] ?? true);
        }
      }

	      const petSlot = petRuntime.mountSlot({ rightSidebarActive, rightSidebar, scrollHost });
	      if (petSlot && scrollHost) {
	        const header = document.getElementById("ctm-right-sidebar-header");
	        const toolsHost = [...scrollHost.children].find((element) => element !== petSlot && element !== header && element.querySelectorAll("button").length >= 2);
	        if (toolsHost) toolsHost.dataset.ctmRightTools = "true";
	      }

      const outputToggle = [...document.querySelectorAll("button")].find((button) => ["输出", "Output"].includes(button.textContent?.trim()));
      const outputHeader = outputToggle?.closest("header");
      let outputPanel = outputHeader?.parentElement ?? null;
      while (outputPanel && !String(outputPanel.className).includes("bg-token-dropdown-background")) outputPanel = outputPanel.parentElement;
      if (outputHeader) outputHeader.dataset.ctmOutputHeader = "true";
      if (outputPanel) outputPanel.dataset.ctmOutputPanel = "true";
      return { controls: visibleControls.length, commandbar: commandbar?.childElementCount ?? 0, threadTitlebar: Boolean(threadTitlebar), rightSidebar: Boolean(rightSidebar), petSlot: Boolean(petSlot), outputPanel: Boolean(outputPanel) };
    };

    const applyCustomIcon = (host, type, iconKey, glyphs) => {
      if (!host) return;
      const attribute = type === "sidebar" ? "data-ctm-sidebar-icon" : "data-ctm-card-icon";
      let custom = host.querySelector("[" + attribute + "]");
      const originals = [...host.querySelectorAll('svg, [data-ctm-original-icon="true"]')];
      if (iconKey === "native" || !glyphs[iconKey]) {
        custom?.remove();
        originals.forEach((element) => {
          element.style.removeProperty("display");
          delete element.dataset.ctmOriginalIcon;
        });
        return;
      }
      const original = originals[0];
      if (!custom) {
        custom = document.createElement("span");
        custom.setAttribute(attribute, "true");
        const parent = original?.parentElement ?? host;
        parent.insertBefore(custom, original ?? parent.firstChild);
      }
      if (custom.textContent !== glyphs[iconKey]) custom.textContent = glyphs[iconKey];
      if (original) {
        original.dataset.ctmOriginalIcon = "true";
        original.style.setProperty("display", "none", "important");
      }
    };

    const applySidebar = () => {
      const panel = document.querySelector(".app-shell-left-panel");
      if (!panel) return false;
      for (const element of panel.querySelectorAll("[data-ctm-sidebar-section-header]")) delete element.dataset.ctmSidebarSectionHeader;
      panel.dataset.ctmSidebarVisible = String(payload.sidebar.visible);
      let brand = panel.querySelector('[data-ctm-sidebar-brand="true"]');
      if (!brand) {
        brand = [...panel.querySelectorAll("span")].find((element) =>
          element.children.length === 0 && element.textContent?.trim() === "Codex" && element.closest("button")
        );
      }
      if (brand) {
        brand.dataset.ctmSidebarBrand = "true";
        if (!brand.dataset.ctmOriginalText) brand.dataset.ctmOriginalText = brand.textContent ?? "Codex";
        if (brand.textContent !== payload.sidebar.brand) brand.textContent = payload.sidebar.brand;
      }
      for (const [key, labels] of Object.entries(sidebarActionLabels)) {
        const matchedLabel = [...panel.querySelectorAll("span")].find((element) =>
          element.children.length === 0 && labels.includes(element.dataset.ctmOriginalText ?? element.textContent?.trim())
        );
        const action = matchedLabel?.closest("button, a, [role=button]")
          ?? panel.querySelector('[data-ctm-sidebar-action="' + key + '"]');
        if (!action) continue;
        action.dataset.ctmSidebarAction = key;
        action.dataset.ctmVisible = String(payload.sidebar.visibility[key]);
        const config = payload.sidebar.actions[key] ?? { label: null, icon: "native" };
        const label = [...action.querySelectorAll("span")].find((element) =>
          element.children.length === 0 && (labels.includes(element.textContent?.trim()) || element.dataset.ctmOriginalText)
        );
        if (label && config.label) {
          if (!label.dataset.ctmOriginalText) label.dataset.ctmOriginalText = label.textContent ?? labels[0];
          if (label.textContent !== config.label) label.textContent = config.label;
        } else if (label?.dataset.ctmOriginalText) {
          label.textContent = label.dataset.ctmOriginalText;
          delete label.dataset.ctmOriginalText;
        }
        applyCustomIcon(action, "sidebar", config.icon ?? "native", sidebarIconGlyphs);
      }
      for (const toggle of panel.querySelectorAll("[data-app-action-sidebar-section-toggle]")) {
        const sectionHeader = toggle.parentElement?.parentElement?.parentElement;
        if (sectionHeader) sectionHeader.dataset.ctmSidebarSectionHeader = "true";
      }
      return true;
    };

    const applyWidgets = () => {
      const main = document.querySelector(".main-surface, .browser-main-surface");
      if (!main) return false;
      let layer = document.getElementById("ctm-widget-layer");
      if (!payload.widgets.length) {
        layer?.remove();
        return true;
      }
      if (!layer) {
        layer = document.createElement("div");
        layer.id = "ctm-widget-layer";
        main.prepend(layer);
      } else if (layer.parentElement !== main) {
        main.prepend(layer);
      }
      const expected = new Set(payload.widgets.map((widget) => widget.id));
      const composer = main.querySelector(".composer-surface-chrome") ?? document.querySelector(".composer-surface-chrome");
      const mainRect = main.getBoundingClientRect();
      const composerRect = composer?.getBoundingClientRect();
      const compact = window.innerWidth <= payload.responsive.compactWidth || window.innerHeight <= payload.responsive.shortHeight;
      document.documentElement.dataset.ctmResponsiveMode = compact ? "compact" : "wide";
      const decorationScale = compact ? payload.responsive.decorationScale : 1;
      const safeInset = Math.max(8, Math.min(mainRect.width, mainRect.height) * 0.012);
      const constrainFreeWidget = (host, rotation) => {
        host.style.transform = "rotate(" + rotation + "deg)";
        const rect = host.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const minLeft = mainRect.left + safeInset;
        const maxRight = mainRect.right - safeInset;
        const minTop = mainRect.top + safeInset;
        const maxBottom = mainRect.bottom - safeInset;
        let shiftX = rect.left < minLeft ? minLeft - rect.left : rect.right > maxRight ? maxRight - rect.right : 0;
        let shiftY = rect.top < minTop ? minTop - rect.top : rect.bottom > maxBottom ? maxBottom - rect.bottom : 0;
        if (rect.width > maxRight - minLeft) shiftX = minLeft - rect.left;
        if (rect.height > maxBottom - minTop) shiftY = minTop - rect.top;
        shiftX = Math.round(shiftX * 100) / 100;
        shiftY = Math.round(shiftY * 100) / 100;
        host.style.transform = "translate3d(" + shiftX + "px," + shiftY + "px,0) rotate(" + rotation + "deg)";
      };
      for (const element of layer.querySelectorAll(":scope > [data-ctm-widget]")) {
        if (!expected.has(element.dataset.ctmWidget)) element.remove();
      }
      for (const widget of payload.widgets) {
        let host = layer.querySelector(':scope > [data-ctm-widget="' + CSS.escape(widget.id) + '"]');
        if (!host || host.tagName !== "DIV") {
          host?.remove();
          host = document.createElement("div");
          host.dataset.ctmWidget = widget.id;
          layer.appendChild(host);
        }
        const type = widget.type === "text" ? "text" : "image";
        const attachment = type === "image" ? widget.attachment ?? "free" : "free";
        if (host.dataset.ctmWidgetType !== type) host.replaceChildren();
        host.dataset.ctmWidgetType = type;
        host.dataset.ctmOrientation = widget.orientation ?? "horizontal";
        host.dataset.ctmAttachment = attachment;
        host.dataset.ctmAnchor = widget.anchor ?? "main";
        host.dataset.ctmDepth = widget.depth ?? "content";
        host.dataset.ctmParallax = String(widget.parallax ?? 0);
        host.style.setProperty("--ctm-widget-blur", (widget.blur ?? 0) + "px");
        if (type === "text") {
          let text = host.querySelector(":scope > span");
          if (!text) {
            text = document.createElement("span");
            host.replaceChildren(text);
          }
          if (text.textContent !== widget.text) text.textContent = widget.text;
        } else {
          let image = host.querySelector(":scope > img");
          if (!image) {
            image = document.createElement("img");
            image.alt = "";
            image.draggable = false;
            host.replaceChildren(image);
          }
          if (image.src !== widget.dataUrl) {
            image.addEventListener("load", () => {
              if (image.isConnected) applyWidgets();
            }, { once: true });
            image.src = widget.dataUrl;
          }
          image.style.objectFit = attachment === "composer-frame" ? "fill" : attachment === "composer-cover" ? "cover" : widget.fit;
        }
        const rotation = widget.rotation ?? 0;
        if (attachment !== "free" && composerRect) {
          host.style.left = composerRect.left - mainRect.left + "px";
          host.style.top = composerRect.top - mainRect.top + "px";
          host.style.width = composerRect.width + "px";
          host.style.height = composerRect.height + "px";
          host.style.transform = "rotate(" + rotation + "deg)";
        } else {
          const anchorElement = widget.anchor === "composer" ? composer
            : widget.anchor === "welcome" ? document.querySelector('[data-ctm-home-cluster="true"]')
              : widget.anchor === "cards" ? document.querySelector('[data-ctm-home-suggestions="true"]')
                : main;
          const anchorRect = anchorElement?.getBoundingClientRect() ?? mainRect;
          host.style.left = anchorRect.left - mainRect.left + anchorRect.width * widget.positionX / 100 + "px";
          host.style.top = anchorRect.top - mainRect.top + anchorRect.height * widget.positionY / 100 + "px";
          host.style.width = anchorRect.width * widget.width / 100 * decorationScale + "px";
          host.style.removeProperty("height");
          constrainFreeWidget(host, rotation);
        }
        host.style.opacity = String(widget.opacity);
      }
      return true;
    };

    const observeWidgetAnchors = () => {
      const main = document.querySelector(".main-surface, .browser-main-surface");
      const composer = main?.querySelector(".composer-surface-chrome") ?? document.querySelector(".composer-surface-chrome");
      if (!main || !composer || typeof ResizeObserver !== "function") return;
      if (window.__codexThemeManagerWidgetMain === main && window.__codexThemeManagerWidgetComposer === composer) return;
      window.__codexThemeManagerWidgetResizeObserver?.disconnect();
      window.__codexThemeManagerWidgetMain = main;
      window.__codexThemeManagerWidgetComposer = composer;
      window.__codexThemeManagerWidgetResizeObserver = new ResizeObserver(() => {
        if (window.__codexThemeManagerWidgetResizeFrame) cancelAnimationFrame(window.__codexThemeManagerWidgetResizeFrame);
        window.__codexThemeManagerWidgetResizeFrame = requestAnimationFrame(applyWidgets);
      });
      window.__codexThemeManagerWidgetResizeObserver.observe(main);
      window.__codexThemeManagerWidgetResizeObserver.observe(composer);
    };

    const observeWidgetParallax = () => {
      if (window.__codexThemeManagerPointerMove) window.removeEventListener("pointermove", window.__codexThemeManagerPointerMove);
      if (!payload.widgets.some((widget) => (widget.parallax ?? 0) > 0)) return;
      window.__codexThemeManagerPointerMove = (event) => {
        window.__codexThemeManagerPointerEvent = event;
        if (window.__codexThemeManagerPointerFrame) return;
        window.__codexThemeManagerPointerFrame = requestAnimationFrame(() => {
          window.__codexThemeManagerPointerFrame = 0;
          const latest = window.__codexThemeManagerPointerEvent;
          const x = latest.clientX / Math.max(1, window.innerWidth) - 0.5;
          const y = latest.clientY / Math.max(1, window.innerHeight) - 0.5;
          for (const host of document.querySelectorAll("#ctm-widget-layer > [data-ctm-widget]")) {
            const amount = Number(host.dataset.ctmParallax) || 0;
            host.style.setProperty("--ctm-widget-parallax-x", (x * amount * 24).toFixed(2) + "px");
            host.style.setProperty("--ctm-widget-parallax-y", (y * amount * 18).toFixed(2) + "px");
          }
        });
      };
      window.addEventListener("pointermove", window.__codexThemeManagerPointerMove, { passive: true });
    };

    const positionWelcome = (host) => {
      host.dataset.ctmWelcomePlacement = payload.welcome.placement;
      host.dataset.ctmWelcomeAlign = payload.welcome.alignment;
      delete host.dataset.ctmWelcomeOffsetX;
      delete host.dataset.ctmWelcomeOffsetY;
      host.style.removeProperty("--ctm-welcome-offset-x");
      host.style.removeProperty("--ctm-welcome-offset-y");
      const cluster = findHomeCluster(host);
      cluster.dataset.ctmHomeCluster = "true";
      cluster.dataset.ctmWelcomePlacement = payload.welcome.placement;
      let offsetX = 0;
      let offsetY = 0;
      if (payload.welcome.placement === "custom") {
        const main = host.closest(".main-surface, .browser-main-surface") ?? document.querySelector(".main-surface, .browser-main-surface");
        if (main) {
          const clusterRect = cluster.getBoundingClientRect();
          const mainRect = main.getBoundingClientRect();
          const composer = main.querySelector(".composer-surface-chrome") ?? document.querySelector(".composer-surface-chrome");
          const composerRect = composer?.getBoundingClientRect();
          const suggestions = cluster.querySelector('[class*="group/home-suggestions"]')?.parentElement;
          const suggestionsRect = suggestions?.getBoundingClientRect();
          const overflowBottom = suggestionsRect ? Math.max(0, suggestionsRect.bottom - clusterRect.bottom) : 0;
          const insetX = Math.min(32, Math.max(20, mainRect.width * 0.035));
          const minLeft = mainRect.left + insetX;
          const maxLeft = Math.max(minLeft, mainRect.right - insetX - clusterRect.width);
          const minTop = mainRect.top + 72;
          const maxBottom = composerRect ? composerRect.top - 28 : mainRect.bottom - 96;
          const maxTop = Math.max(minTop, maxBottom - clusterRect.height - overflowBottom);
          const renderedTransform = getComputedStyle(cluster).transform;
          const matrix = renderedTransform === "none" ? null : new DOMMatrixReadOnly(renderedTransform);
          const baseLeft = clusterRect.left - (matrix?.m41 ?? 0);
          const baseTop = clusterRect.top - (matrix?.m42 ?? 0);
          const targetLeft = minLeft + (maxLeft - minLeft) * payload.welcome.positionX / 100;
          const targetTop = minTop + (maxTop - minTop) * payload.welcome.positionY / 100;
          offsetX = targetLeft - baseLeft;
          offsetY = targetTop - baseTop;
        }
      }
      const stableX = Math.round(offsetX * 100) / 100;
      const stableY = Math.round(offsetY * 100) / 100;
      const previousX = Number(cluster.dataset.ctmWelcomeOffsetX);
      const previousY = Number(cluster.dataset.ctmWelcomeOffsetY);
      if (Math.abs(previousX - stableX) < 0.05 && Math.abs(previousY - stableY) < 0.05) return;
      cluster.dataset.ctmWelcomeOffsetX = String(stableX);
      cluster.dataset.ctmWelcomeOffsetY = String(stableY);
      cluster.style.setProperty("--ctm-welcome-offset-x", stableX + "px");
      cluster.style.setProperty("--ctm-welcome-offset-y", stableY + "px");
    };

    const queueWelcomePosition = (host) => {
      if (window.__codexThemeManagerPositionFrame) cancelAnimationFrame(window.__codexThemeManagerPositionFrame);
      window.__codexThemeManagerPositionFrame = requestAnimationFrame(() => {
        window.__codexThemeManagerPositionFrame = requestAnimationFrame(() => {
          if (host.isConnected) positionWelcome(host);
        });
      });
    };

    const applyWelcomeCopy = (forcePosition = false) => {
      const heading = document.querySelector('[data-feature="game-source"]');
      if (!heading) return false;
      const title = [...heading.querySelectorAll("span")].find((element) => !element.id.startsWith("ctm-welcome-"));
      if (!title) return false;
      if (!title.dataset.ctmOriginalText) title.dataset.ctmOriginalText = title.textContent ?? "";
      if (title.textContent !== payload.copy.headline) title.textContent = payload.copy.headline;
      const host = heading.parentElement;
      if (!host) return false;
      host.dataset.ctmWelcomeHost = "true";
      host.dataset.ctmWelcomePlacement = payload.welcome.placement;
      host.dataset.ctmWelcomeAlign = payload.welcome.alignment;
      host.dataset.ctmWelcomeIconVisible = String(payload.welcome.visibility.icon);
      host.dataset.ctmWelcomeCopyVisible = String(payload.welcome.visibility.copy);
      let kicker = document.getElementById("ctm-welcome-kicker");
      if (!kicker) {
        kicker = document.createElement("span");
        kicker.id = "ctm-welcome-kicker";
      }
      if (kicker.parentElement !== host || kicker.nextElementSibling !== heading) host.insertBefore(kicker, heading);
      let subtitle = document.getElementById("ctm-welcome-subtitle");
      if (!subtitle) {
        subtitle = document.createElement("span");
        subtitle.id = "ctm-welcome-subtitle";
      }
      if (subtitle.parentElement !== host || heading.nextElementSibling !== subtitle) heading.after(subtitle);
      if (kicker.textContent !== payload.copy.kicker) kicker.textContent = payload.copy.kicker;
      if (subtitle.textContent !== payload.copy.subtitle) subtitle.textContent = payload.copy.subtitle;
      const cluster = findHomeCluster(host);
      cluster.dataset.ctmHomeCluster = "true";
      cluster.dataset.ctmWelcomePlacement = payload.welcome.placement;
      cluster.dataset.ctmWelcomeEmpty = String(!payload.welcome.visibility.icon && !payload.welcome.visibility.copy);
      const suggestions = cluster.querySelector('[class*="group/home-suggestions"]');
      const suggestionsWrapper = suggestions?.parentElement;
      const cardGrid = suggestions?.querySelector("button")?.parentElement?.parentElement;
      const cards = cardGrid ? [...cardGrid.children].filter((element) => element.querySelector(":scope > button")) : [];
      const cardCount = payload.welcome.cardLabels?.length ?? payload.welcome.visibility.cards.length;
      const anyCardVisible = payload.welcome.visibility.cards.slice(0, cardCount).some(Boolean);
      if (suggestionsWrapper) {
        suggestionsWrapper.dataset.ctmHomeSuggestions = "true";
        suggestionsWrapper.dataset.ctmCardsModuleVisible = String(payload.welcome.visibility.cardsModule);
        suggestionsWrapper.dataset.ctmVisible = String(anyCardVisible);
      }
      cards.slice(0, 4).forEach((card, index) => {
        const configured = index < cardCount;
        card.dataset.ctmHomeCard = String(index);
        card.dataset.ctmVisible = String(configured && payload.welcome.visibility.cards[index]);
        const button = card.querySelector(":scope > button") ?? card.querySelector("button");
        const labelId = button?.getAttribute("aria-labelledby")?.trim().split(/\s+/)[0];
        const labelledElement = labelId ? document.getElementById(labelId) : null;
        const label = labelledElement ?? [...(button?.querySelectorAll("span, p, div") ?? [])].find((element) =>
          element.children.length === 0 && element.textContent?.trim()
        );
        if (label) {
          if (configured && payload.welcome.cardLabels) {
            if (!label.dataset.ctmOriginalText) label.dataset.ctmOriginalText = label.textContent ?? "";
            if (label.textContent !== payload.welcome.cardLabels[index]) label.textContent = payload.welcome.cardLabels[index];
          } else if (label.dataset.ctmOriginalText) {
            label.textContent = label.dataset.ctmOriginalText;
            delete label.dataset.ctmOriginalText;
          }
        }
        applyCustomIcon(button, "card", configured ? payload.welcome.cardIcons[index] ?? "native" : "native", cardIconGlyphs);
      });
      const main = host.closest(".main-surface, .browser-main-surface") ?? document.querySelector(".main-surface, .browser-main-surface");
      if (main) {
        const mainRect = main.getBoundingClientRect();
        const moduleElements = {
          icon: [host.querySelector(':scope > [data-testid="home-icon"]')].filter(Boolean),
          copy: [kicker, heading, subtitle],
          cards: [suggestionsWrapper].filter(Boolean),
        };
        for (const [key, elements] of Object.entries(moduleElements)) {
          const module = payload.welcome.modules[key];
          const offsetX = Math.round(mainRect.width * module.offsetX) / 100;
          const offsetY = Math.round(mainRect.height * module.offsetY) / 100;
          for (const element of elements) {
            element.dataset.ctmHomeModule = key;
            element.dataset.ctmModuleMoved = String(offsetX !== 0 || offsetY !== 0);
            element.style.setProperty("--ctm-module-offset-x", offsetX + "px");
            element.style.setProperty("--ctm-module-offset-y", offsetY + "px");
          }
        }
        cards.slice(0, 4).forEach((card, index) => {
          const module = payload.welcome.cardModules[index] ?? { offsetX: 0, offsetY: 0 };
          const offsetX = Math.round(mainRect.width * module.offsetX) / 100;
          const offsetY = Math.round(mainRect.height * module.offsetY) / 100;
          card.dataset.ctmCardMoved = String(offsetX !== 0 || offsetY !== 0);
          card.style.setProperty("--ctm-card-offset-x", offsetX + "px");
          card.style.setProperty("--ctm-card-offset-y", offsetY + "px");
        });
      }
      const clusterChanged = window.__codexThemeManagerWelcomeHost !== host || window.__codexThemeManagerHomeCluster !== cluster;
      window.__codexThemeManagerWelcomeHost = host;
      window.__codexThemeManagerHomeCluster = cluster;
      if (forcePosition || clusterChanged) queueWelcomePosition(host);
      return true;
    };
    if (window.__codexThemeManagerWelcomeResize) window.removeEventListener("resize", window.__codexThemeManagerWelcomeResize);
    window.__codexThemeManagerWelcomeResize = () => {
      applyWidgets();
      observeWidgetAnchors();
      const heading = document.querySelector('[data-feature="game-source"]');
      if (heading?.parentElement) {
        applyWelcomeCopy(false);
        queueWelcomePosition(heading.parentElement);
      }
    };
    window.addEventListener("resize", window.__codexThemeManagerWelcomeResize);
    window.__codexThemeManagerCopyObserver?.disconnect();
    delete window.__codexThemeManagerCopyObserver;
    if (window.__codexThemeManagerRefreshTimer) clearInterval(window.__codexThemeManagerRefreshTimer);
    if (window.__codexThemeManagerRefreshFrame) cancelAnimationFrame(window.__codexThemeManagerRefreshFrame);
	    if (window.__codexThemeManagerShellClick) document.removeEventListener("click", window.__codexThemeManagerShellClick, true);
	    window.__codexThemeManagerShellClick = (event) => {
	      const friendAction = event.target?.closest?.("[data-ctm-friend-action]");
	      if (friendAction) {
	        event.preventDefault();
	        event.stopPropagation();
	        petRuntime.runFriendAction(friendAction.dataset.ctmFriendAction, friendAction.dataset);
	        return;
	      }
	      const friendEntry = event.target?.closest?.("#ctm-friend-entry");
	      if (friendEntry) {
	        event.preventDefault();
	        event.stopPropagation();
	        petRuntime.toggleFriendPanel();
	        return;
	      }
	      if (!event.target?.closest?.("#ctm-friend-panel")) petRuntime.closeFriendPanel();
	      const command = event.target?.closest?.("[data-ctm-command-action]");
	      if (command) {
        const nativeAction = document.querySelector('[data-ctm-sidebar-action="' + command.dataset.ctmCommandAction + '"]');
        if (nativeAction && nativeAction !== command) nativeAction.click();
        setTimeout(() => {
          applySidebar();
          applyShell();
        }, 180);
        return;
      }
      if (!event.target?.closest?.('[data-ctm-window-control="sidebar"]')) return;
      setTimeout(() => {
        applySidebar();
        applyShell();
      }, 180);
    };
    document.addEventListener("click", window.__codexThemeManagerShellClick, true);
    applySidebar();
    applyShell();
    applyWidgets();
    observeWidgetAnchors();
    observeWidgetParallax();
    applyWelcomeCopy(true);
    let refreshTicks = 0;
    let anchorState = {
      main: document.querySelector(".main-surface, .browser-main-surface"),
      sidebar: document.querySelector(".app-shell-left-panel"),
      heading: document.querySelector('[data-feature="game-source"]'),
      composer: document.querySelector(".composer-surface-chrome")
    };
    window.__codexThemeManagerRefreshTimer = setInterval(() => {
      if (document.visibilityState === "hidden") return;
      const next = {
        main: document.querySelector(".main-surface, .browser-main-surface"),
        sidebar: document.querySelector(".app-shell-left-panel"),
        heading: document.querySelector('[data-feature="game-source"]'),
        composer: document.querySelector(".composer-surface-chrome")
      };
      refreshTicks += 1;
      const anchorsChanged = Object.keys(next).some((key) => next[key] !== anchorState[key]);
      if (!anchorsChanged && refreshTicks % 4 !== 0) return;
      anchorState = next;
      if (window.__codexThemeManagerRefreshFrame) cancelAnimationFrame(window.__codexThemeManagerRefreshFrame);
      window.__codexThemeManagerRefreshFrame = requestAnimationFrame(() => {
        applySidebar();
        applyShell();
        applyWidgets();
        observeWidgetAnchors();
        applyWelcomeCopy(false);
      });
    }, 2500);

    const selectors = {
      sidebar: ".app-shell-left-panel",
      main: ".main-surface, .browser-main-surface",
      composer: ".composer-surface-chrome",
      messages: "[data-user-message-bubble], [data-local-conversation-final-assistant]",
      approvals: "[data-codex-approval-surface]",
      dialogs: '[role="dialog"], dialog',
      welcome: '[data-feature="game-source"]',
      sidebarActions: "[data-ctm-sidebar-action]",
      homeModules: "[data-ctm-home-module]",
      appHeader: ".app-header-tint",
      windowControls: "[data-ctm-window-control]",
      commandbar: "#ctm-native-commandbar",
      threadPanel: "[data-ctm-thread-scroll]",
      threadTitlebar: "#ctm-thread-titlebar",
      rightSidebar: "[data-ctm-right-sidebar]",
      petSlot: "#ctm-native-pet-slot",
      outputPanel: "[data-ctm-output-panel]"
    };
    const measure = (selector) => {
      const element = document.querySelector(selector);
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      const round = (value) => Math.round(value * 100) / 100;
      return {
        left: round(rect.left), top: round(rect.top),
        width: round(rect.width), height: round(rect.height),
        right: round(rect.right), bottom: round(rect.bottom)
      };
    };
    ${nativeUiProbeScript()}
    return {
      ready: true,
      themeId: payload.id,
      matches: Object.fromEntries(Object.entries(selectors).map(([key, selector]) => [key, document.querySelectorAll(selector).length])),
      viewport: { width: window.innerWidth, height: window.innerHeight },
      layout: {
        sidebar: measure(selectors.sidebar),
        main: measure(selectors.main),
        composer: measure(selectors.composer),
        rightSidebar: measure(selectors.rightSidebar)
      },
      nativeUi
    };
  })()`;
}

export function buildProbeExpression() {
  return `(() => {
    const measureElement = (element) => {
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      const round = (value) => Math.round(value * 100) / 100;
      return {
        left: round(rect.left), top: round(rect.top),
        width: round(rect.width), height: round(rect.height),
        right: round(rect.right), bottom: round(rect.bottom)
      };
    };
    const measure = (selector) => measureElement(document.querySelector(selector));
    const rightSidebar = [...document.querySelectorAll("aside")].find((element) => {
      const rect = element.getBoundingClientRect();
      return rect.width >= 260 && rect.height >= window.innerHeight * 0.7 && rect.right >= window.innerWidth - 2 && rect.left > window.innerWidth * 0.45;
    }) ?? null;
    ${nativeUiProbeScript()}
    return {
      themeId: document.documentElement.dataset.codexThemeManager ?? null,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      layout: {
        sidebar: measure(".app-shell-left-panel"),
        main: measure(".main-surface, .browser-main-surface"),
        composer: measure(".composer-surface-chrome"),
        rightSidebar: measureElement(rightSidebar)
      },
      nativeUi
    };
  })()`;
}

export function buildRuntimeStateExpression() {
  return `(() => ({
    ready: Boolean(document.querySelector(".main-surface, .browser-main-surface")),
    themeId: document.documentElement.dataset.codexThemeManager ?? null,
    petProfile: document.documentElement.dataset.codexPetProfile ?? null,
    visibility: document.visibilityState,
    viewport: { width: window.innerWidth, height: window.innerHeight }
  }))()`;
}

export function buildRemoveExpression() {
  return `(() => {
    window.__codexThemeManagerCopyObserver?.disconnect();
    delete window.__codexThemeManagerCopyObserver;
    window.__codexThemeManagerWidgetResizeObserver?.disconnect();
    delete window.__codexThemeManagerWidgetResizeObserver;
    if (window.__codexThemeManagerRefreshTimer) clearInterval(window.__codexThemeManagerRefreshTimer);
    delete window.__codexThemeManagerRefreshTimer;
    if (window.__codexThemeManagerRefreshFrame) cancelAnimationFrame(window.__codexThemeManagerRefreshFrame);
    delete window.__codexThemeManagerRefreshFrame;
    if (window.__codexThemeManagerShellClick) document.removeEventListener("click", window.__codexThemeManagerShellClick, true);
    delete window.__codexThemeManagerShellClick;
    ${buildPetCleanupSource()}
    if (window.__codexThemeManagerWidgetResizeFrame) cancelAnimationFrame(window.__codexThemeManagerWidgetResizeFrame);
    delete window.__codexThemeManagerWidgetResizeFrame;
    delete window.__codexThemeManagerWidgetMain;
    delete window.__codexThemeManagerWidgetComposer;
    if (window.__codexThemeManagerPointerMove) window.removeEventListener("pointermove", window.__codexThemeManagerPointerMove);
    delete window.__codexThemeManagerPointerMove;
    if (window.__codexThemeManagerPointerFrame) cancelAnimationFrame(window.__codexThemeManagerPointerFrame);
    delete window.__codexThemeManagerPointerFrame;
    delete window.__codexThemeManagerPointerEvent;
    if (window.__codexThemeManagerWelcomeResize) window.removeEventListener("resize", window.__codexThemeManagerWelcomeResize);
    delete window.__codexThemeManagerWelcomeResize;
    if (window.__codexThemeManagerPositionFrame) cancelAnimationFrame(window.__codexThemeManagerPositionFrame);
    delete window.__codexThemeManagerPositionFrame;
    delete window.__codexThemeManagerWelcomeHost;
    delete window.__codexThemeManagerHomeCluster;
    for (const element of document.querySelectorAll("[data-ctm-original-text]")) {
      element.textContent = element.dataset.ctmOriginalText ?? element.textContent;
      delete element.dataset.ctmOriginalText;
    }
    document.getElementById("ctm-welcome-kicker")?.remove();
    document.getElementById("ctm-welcome-subtitle")?.remove();
    document.getElementById("ctm-widget-layer")?.remove();
    document.getElementById("ctm-shell-topbar")?.remove();
    document.getElementById("ctm-pet-dock")?.remove();
    document.getElementById("ctm-shell-statusbar")?.remove();
    document.getElementById("ctm-native-commandbar")?.remove();
    document.getElementById("ctm-classic-app-title")?.remove();
	    document.getElementById("ctm-thread-titlebar")?.remove();
	    document.getElementById("ctm-right-sidebar-header")?.remove();
    for (const element of document.querySelectorAll("[data-ctm-window-control], [data-ctm-window-controls], [data-ctm-window-title], [data-ctm-left-sidebar-toggle], [data-ctm-classic-workspace], [data-ctm-thread-scroll], [data-ctm-right-sidebar], [data-ctm-right-tools], [data-ctm-right-utility], [data-ctm-output-panel], [data-ctm-output-header]")) {
      delete element.dataset.ctmWindowControl;
      delete element.dataset.ctmWindowControls;
      delete element.dataset.ctmWindowTitle;
      delete element.dataset.ctmWindowPrefix;
      delete element.dataset.ctmLeftSidebarToggle;
      delete element.dataset.ctmClassicWorkspace;
      delete element.dataset.ctmThreadScroll;
      delete element.dataset.ctmThreadTitle;
      delete element.dataset.ctmRightSidebar;
      delete element.dataset.ctmRightTools;
      delete element.dataset.ctmRightUtility;
      delete element.dataset.ctmVisible;
      delete element.dataset.ctmOutputPanel;
      delete element.dataset.ctmOutputHeader;
    }
    for (const element of document.querySelectorAll("[data-ctm-sidebar-icon], [data-ctm-card-icon]")) element.remove();
    for (const element of document.querySelectorAll('[data-ctm-original-icon="true"]')) {
      element.style.removeProperty("display");
      delete element.dataset.ctmOriginalIcon;
    }
    for (const element of document.querySelectorAll('[data-ctm-welcome-host="true"]')) {
      delete element.dataset.ctmWelcomeHost;
      delete element.dataset.ctmWelcomePlacement;
      delete element.dataset.ctmWelcomeAlign;
      delete element.dataset.ctmWelcomeIconVisible;
      delete element.dataset.ctmWelcomeCopyVisible;
      delete element.dataset.ctmWelcomeOffsetX;
      delete element.dataset.ctmWelcomeOffsetY;
      element.style.removeProperty("--ctm-welcome-offset-x");
      element.style.removeProperty("--ctm-welcome-offset-y");
    }
    for (const element of document.querySelectorAll('[data-ctm-home-cluster="true"]')) {
      delete element.dataset.ctmHomeCluster;
      delete element.dataset.ctmWelcomePlacement;
      delete element.dataset.ctmWelcomeEmpty;
      delete element.dataset.ctmWelcomeOffsetX;
      delete element.dataset.ctmWelcomeOffsetY;
      element.style.removeProperty("--ctm-welcome-offset-x");
      element.style.removeProperty("--ctm-welcome-offset-y");
    }
    for (const element of document.querySelectorAll("[data-ctm-home-suggestions], [data-ctm-home-card]")) {
      delete element.dataset.ctmHomeSuggestions;
      delete element.dataset.ctmHomeCard;
      delete element.dataset.ctmCardsModuleVisible;
      delete element.dataset.ctmVisible;
      delete element.dataset.ctmCardMoved;
      element.style.removeProperty("--ctm-card-offset-x");
      element.style.removeProperty("--ctm-card-offset-y");
    }
    for (const element of document.querySelectorAll("[data-ctm-home-module]")) {
      delete element.dataset.ctmHomeModule;
      delete element.dataset.ctmModuleMoved;
      element.style.removeProperty("--ctm-module-offset-x");
      element.style.removeProperty("--ctm-module-offset-y");
    }
    for (const element of document.querySelectorAll("[data-ctm-sidebar-brand], [data-ctm-sidebar-action]")) {
      delete element.dataset.ctmSidebarBrand;
      delete element.dataset.ctmSidebarAction;
      delete element.dataset.ctmVisible;
    }
    for (const element of document.querySelectorAll("[data-ctm-sidebar-section-header]")) delete element.dataset.ctmSidebarSectionHeader;
    for (const element of document.querySelectorAll("[data-ctm-sidebar-visible]")) delete element.dataset.ctmSidebarVisible;
    document.getElementById("codex-theme-studio-style")?.remove();
    delete document.documentElement.dataset.codexThemeManager;
    delete document.documentElement.dataset.ctmShellPreset;
    delete document.documentElement.dataset.ctmClassicHeader;
    delete document.documentElement.dataset.ctmRightSidebarEnabled;
    delete document.documentElement.dataset.ctmPetEnabled;
    delete document.documentElement.dataset.ctmResponsiveMode;
    return true;
  })()`;
}
