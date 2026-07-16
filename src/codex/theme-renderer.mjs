import { extname, join } from "node:path";
import { readFile } from "node:fs/promises";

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
  return { theme, heroDataUrl };
}

export function renderThemeCss({ theme, heroDataUrl }) {
  const { palette, material, composition } = theme;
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
  --ctm-elevated-surface: ${elevated};
  --ctm-glass-border: ${border};
  --ctm-user-border: ${userBorder};
  --ctm-glass-shadow: ${shadow};
  --ctm-text-secondary: ${rgba(palette.text, 0.7)};
  --ctm-text-tertiary: ${rgba(palette.text, 0.54)};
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

#root {
  color: var(--ctm-text) !important;
  background-image: ${background} !important;
  background-position: ${composition.positionX}% ${composition.positionY}% !important;
  background-size: ${composition.scale} !important;
  background-attachment: fixed !important;
  background-repeat: no-repeat !important;
}

.app-shell-left-panel {
  background: ${rgba(palette.surface, Math.min(0.96, material.glassOpacity + 0.08))} !important;
  border-right: 1px solid ${border} !important;
  backdrop-filter: blur(${material.blur}px) saturate(1.08) !important;
}

.main-surface,
.browser-main-surface {
  background: linear-gradient(180deg, transparent 0%, ${rgba(palette.surface, material.backdropDim)} 100%) !important;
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

[data-ctm-welcome-host="true"][data-ctm-welcome-icon-visible="false"] > [data-testid="home-icon"],
[data-ctm-welcome-host="true"][data-ctm-welcome-copy-visible="false"] > :is([data-feature="game-source"], #ctm-welcome-kicker, #ctm-welcome-subtitle),
[data-ctm-home-card][data-ctm-visible="false"],
[data-ctm-home-suggestions="true"][data-ctm-visible="false"],
[data-ctm-sidebar-action][data-ctm-visible="false"] {
  display: none !important;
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
  letter-spacing: .18em;
}

#ctm-welcome-subtitle {
  margin-top: -16px;
  color: color-mix(in srgb, var(--ctm-text) 62%, transparent);
  font-size: 13px;
  line-height: 1.45;
  font-weight: 450;
}`;
}

export function buildApplyExpression(payload) {
  const css = renderThemeCss(payload);
  const welcome = payload.theme.welcome ?? {};
  const sidebar = payload.theme.sidebar ?? {};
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
        cards: welcome.visibility?.cards ?? [true, true, true, true],
      },
      modules: {
        icon: welcome.modules?.icon ?? { offsetX: 0, offsetY: 0 },
        copy: welcome.modules?.copy ?? { offsetX: 0, offsetY: 0 },
        cards: welcome.modules?.cards ?? { offsetX: 0, offsetY: 0 },
      },
      cardLabels: welcome.cardLabels ?? null,
    },
    sidebar: {
      brand: sidebar.brand ?? "Codex",
      visibility: {
        newTask: sidebar.visibility?.newTask ?? true,
        scheduled: sidebar.visibility?.scheduled ?? true,
        plugins: sidebar.visibility?.plugins ?? true,
        sites: sidebar.visibility?.sites ?? true,
        pullRequests: sidebar.visibility?.pullRequests ?? true,
        chat: sidebar.visibility?.chat ?? true,
      },
    },
  });
  return `(() => {
    const payload = ${data};
    const styleId = "codex-theme-studio-style";
    let style = document.getElementById(styleId);
    if (!style) {
      style = document.createElement("style");
      style.id = styleId;
      document.head.appendChild(style);
    }
    style.textContent = payload.css;
    document.documentElement.dataset.codexThemeManager = payload.id;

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

    const applySidebar = () => {
      const panel = document.querySelector(".app-shell-left-panel");
      if (!panel) return false;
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
        let action = panel.querySelector('[data-ctm-sidebar-action="' + key + '"]');
        if (!action) {
          const label = [...panel.querySelectorAll("span")].find((element) =>
            element.children.length === 0 && labels.includes(element.textContent?.trim())
          );
          action = label?.closest("button, a, [role=button]");
        }
        if (!action) continue;
        action.dataset.ctmSidebarAction = key;
        action.dataset.ctmVisible = String(payload.sidebar.visibility[key]);
      }
      return true;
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
      const anyCardVisible = payload.welcome.visibility.cards.some(Boolean);
      if (suggestionsWrapper) {
        suggestionsWrapper.dataset.ctmHomeSuggestions = "true";
        suggestionsWrapper.dataset.ctmVisible = String(anyCardVisible);
      }
      cards.slice(0, 4).forEach((card, index) => {
        card.dataset.ctmHomeCard = String(index);
        card.dataset.ctmVisible = String(payload.welcome.visibility.cards[index]);
        const button = card.querySelector(":scope > button") ?? card.querySelector("button");
        const labelId = button?.getAttribute("aria-labelledby")?.trim().split(/\s+/)[0];
        const labelledElement = labelId ? document.getElementById(labelId) : null;
        const label = labelledElement ?? [...(button?.querySelectorAll("span, p, div") ?? [])].find((element) =>
          element.children.length === 0 && element.textContent?.trim()
        );
        if (label) {
          if (payload.welcome.cardLabels) {
            if (!label.dataset.ctmOriginalText) label.dataset.ctmOriginalText = label.textContent ?? "";
            if (label.textContent !== payload.welcome.cardLabels[index]) label.textContent = payload.welcome.cardLabels[index];
          } else if (label.dataset.ctmOriginalText) {
            label.textContent = label.dataset.ctmOriginalText;
            delete label.dataset.ctmOriginalText;
          }
        }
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
      }
      const clusterChanged = window.__codexThemeManagerWelcomeHost !== host || window.__codexThemeManagerHomeCluster !== cluster;
      window.__codexThemeManagerWelcomeHost = host;
      window.__codexThemeManagerHomeCluster = cluster;
      if (forcePosition || clusterChanged) queueWelcomePosition(host);
      return true;
    };
    if (window.__codexThemeManagerWelcomeResize) window.removeEventListener("resize", window.__codexThemeManagerWelcomeResize);
    window.__codexThemeManagerWelcomeResize = () => {
      const heading = document.querySelector('[data-feature="game-source"]');
      if (heading?.parentElement) {
        applyWelcomeCopy(false);
        queueWelcomePosition(heading.parentElement);
      }
    };
    window.addEventListener("resize", window.__codexThemeManagerWelcomeResize);
    window.__codexThemeManagerCopyObserver?.disconnect();
    applySidebar();
    applyWelcomeCopy(true);
    let copyUpdateQueued = false;
    const copyObserver = new MutationObserver(() => {
      if (copyUpdateQueued) return;
      copyUpdateQueued = true;
      queueMicrotask(() => {
        copyUpdateQueued = false;
        applySidebar();
        applyWelcomeCopy(false);
      });
    });
    copyObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
    window.__codexThemeManagerCopyObserver = copyObserver;

    const selectors = {
      sidebar: ".app-shell-left-panel",
      main: ".main-surface, .browser-main-surface",
      composer: ".composer-surface-chrome",
      messages: "[data-user-message-bubble], [data-local-conversation-final-assistant]",
      approvals: "[data-codex-approval-surface]",
      dialogs: '[role="dialog"], dialog',
      welcome: '[data-feature="game-source"]',
      sidebarActions: "[data-ctm-sidebar-action]",
      homeModules: "[data-ctm-home-module]"
    };
    return {
      themeId: payload.id,
      matches: Object.fromEntries(Object.entries(selectors).map(([key, selector]) => [key, document.querySelectorAll(selector).length]))
    };
  })()`;
}

export function buildProbeExpression() {
  return `(() => document.documentElement.dataset.codexThemeManager ?? null)()`;
}

export function buildRemoveExpression() {
  return `(() => {
    window.__codexThemeManagerCopyObserver?.disconnect();
    delete window.__codexThemeManagerCopyObserver;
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
      delete element.dataset.ctmVisible;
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
    document.getElementById("codex-theme-studio-style")?.remove();
    delete document.documentElement.dataset.codexThemeManager;
    return true;
  })()`;
}
