import test from "node:test";
import assert from "node:assert/strict";

import { buildApplyExpression, buildProbeExpression, buildRemoveExpression, buildRuntimeStateExpression, renderThemeCss } from "../src/codex/theme-renderer.mjs";

const theme = {
  id: "quiet-orbit", palette: { accent: "#73DACA", secondary: "#8AA7FF", surface: "#12151A", text: "#EEF2F5" },
  material: { glassOpacity: .82, blur: 20, radius: 16, backdropDim: .28 },
  composition: { positionX: 72, positionY: 50, scale: "cover" },
  copy: { kicker: "BUILD CALMLY", headline: "从哪里开始？", subtitle: "先把问题看清楚。" },
  welcome: {
    placement: "custom", positionX: 0, positionY: 0, alignment: "left",
    visibility: { icon: false, copy: true, cardsModule: true, cards: [true, false, true, false] },
    modules: {
      icon: { offsetX: 4, offsetY: -2 }, copy: { offsetX: 8, offsetY: 3 }, cards: { offsetX: -6, offsetY: 5 },
    },
    cardModules: [
      { offsetX: 1, offsetY: 2 }, { offsetX: 0, offsetY: 0 }, { offsetX: -2, offsetY: 3 }, { offsetX: 0, offsetY: 0 },
    ],
    cardLabels: ["理解", "构建", "审查", "修复"],
    cardIcons: ["search", "sparkles", "review", "wrench"],
  },
  sidebar: {
    brand: "Quiet Lab",
    visibility: { newTask: true, scheduled: false, plugins: true, sites: false, pullRequests: true, chat: false },
    actions: {
      newTask: { label: "开始", icon: "plus" }, scheduled: { label: null, icon: "native" },
      plugins: { label: "扩展", icon: "sparkles" }, sites: { label: null, icon: "native" },
      pullRequests: { label: null, icon: "native" }, chat: { label: null, icon: "native" },
    },
  },
  composer: { style: "glow", glowIntensity: 0.8, imageOpacity: 0.32 },
  responsive: { compactWidth: 1080, shortHeight: 680, decorationScale: 0.76, hideBackgroundWidgets: true },
  rightSidebar: { enabled: true, width: 23, title: "Quiet Tools", opacity: 0.86, utilities: { files: true, tasks: true, browser: false, terminal: true } },
  pet: {
    enabled: true, name: "Orbit", image: "pet-primary.png", scale: 0.9, position: "center", motion: "breathe", speech: "Still with you.",
    buddy: { enabled: true, name: "Buddy", image: "pet-buddy.png", scale: 0.74, position: "bottom", motion: "float", speech: "Visiting." },
    interaction: { enabled: true, speech: "Together." },
  },
  shell: {
    preset: "classic-blue", title: "Quiet 2007", topbar: { visible: true },
    petDock: { visible: true, width: 21, title: "Pet Dock", placeholder: "Drop here" },
    statusbar: { visible: true, text: "Ready" },
  },
  surfaces: { chrome: "#2E82E6", chromeHighlight: "#EAF6FF", panel: "#EDF7FF", panelAlt: "#DCEEFF", border: "#72A8D8", code: "#F4FAFF", inlineCode: "#DDEEFF" },
  typography: { ui: "classic", code: "classic-mono", scale: 0.96 },
  widgets: [
    { id: "logo", type: "image", name: "Logo", image: "widget-logo.png", attachment: "composer-frame", anchor: "composer", depth: "foreground", blur: 1, parallax: 0.45, positionX: 24, positionY: 18, width: 12, opacity: 0.85, fit: "contain", rotation: 20 },
    { id: "caption", type: "text", name: "Caption", image: null, text: "Vertical", orientation: "vertical", rotation: -10, positionX: 42, positionY: 18, width: 12, opacity: 1, fit: "contain" },
  ],
};

test("renders fixed CSS from typed theme tokens", () => {
  const css = renderThemeCss({ theme, heroDataUrl: null });
  assert.match(css, /--ctm-accent: #73DACA/);
  assert.match(css, /border-radius: 16px/);
  assert.match(css, /radial-gradient/);
  assert.match(css, /--color-background-elevated-primary/);
  assert.match(css, /--ctm-assistant-surface/);
  assert.match(css, /--color-token-text-tertiary: var\(--ctm-text-tertiary\)/);
  assert.match(css, /--ctm-user-surface/);
  assert.match(css, /--ctm-composer-surface/);
  assert.match(css, /--ctm-composer-background/);
  assert.match(css, /--ctm-composer-shadow/);
  assert.match(css, /border: 1px solid var\(--ctm-glass-border\)/);
  assert.match(css, /padding: 10px 14px/);
  assert.match(css, /padding: clamp\(15px, 1\.4vw, 18px\)/);
  assert.match(css, /data-ctm-welcome-placement="custom"/);
  assert.match(css, /data-ctm-home-cluster="true"/);
  assert.match(css, /data-ctm-welcome-icon-visible="false"/);
  assert.match(css, /data-ctm-home-card/);
  assert.match(css, /data-ctm-sidebar-action/);
  assert.match(css, /data-ctm-home-module/);
  assert.match(css, /data-ctm-card-moved/);
  assert.match(css, /data-ctm-widget-type="text"/);
  assert.match(css, /data-ctm-attachment="composer-frame"/);
  assert.match(css, /data-ctm-sidebar-icon/);
  assert.match(css, /data-ctm-card-icon/);
  assert.match(css, /\.app-shell-left-panel::after/);
  assert.match(css, /\.main-surface::after/);
  assert.match(css, /\[data-ctm-home-card\]::before/);
  assert.match(css, /\[data-ctm-home-card\]::after/);
  assert.match(css, /data-ctm-attachment="free"/);
  assert.match(css, /outline-offset: -5px/);
  assert.match(css, /--ctm-welcome-offset-x/);
  assert.match(css, /--ctm-chrome: #2E82E6/);
  assert.match(css, /data-ctm-shell-preset="classic-blue"/);
  assert.match(css, /\.app-header-tint/);
  assert.match(css, /data-ctm-window-control/);
  assert.match(css, /data-ctm-right-sidebar/);
  assert.match(css, /#ctm-native-pet-slot/);
  assert.match(css, /data-ctm-right-sidebar-enabled/);
  assert.match(css, /ctm-pet-breathe/);
  assert.match(css, /ctm-pet-greet-left/);
  assert.match(css, /ctm-pet-context-menu/);
  assert.match(css, /ctm-friend-entry/);
  assert.match(css, /ctm-friend-panel/);
  assert.match(css, /ctm-pet-pat/);
  assert.match(css, /ctm-pet-actions/);
  assert.match(css, /data-ctm-visit-status="arriving"/);
  assert.match(css, /ctm-pet-depart/);
  assert.match(css, /data-ctm-pet="buddy"/);
  assert.match(css, /max-width: 1080px/);
  assert.match(css, /data-ctm-depth="background"/);
  assert.match(css, /#ctm-native-commandbar/);
  assert.match(css, /#ctm-thread-titlebar/);
  assert.match(css, /data-ctm-output-panel/);
  assert.match(css, /data-turn-key/);
  assert.doesNotMatch(css, /padding: var\(--ctm-shell-top\) var\(--ctm-shell-right\)/);
  assert.match(css, /Lucida Console/);
  assert.doesNotMatch(css, /transition: transform 200ms/);
  assert.doesNotMatch(css, /width: min\(80vw, 680px\) !important/);
  assert.match(css, /justify-content: flex-start/);
  assert.match(css, /justify-content: flex-end/);
  assert.doesNotMatch(css, /undefined/);
});

test("builds closed apply and remove expressions with a narrow pet request bridge", () => {
  const expression = buildApplyExpression({
    theme,
    heroDataUrl: "data:image/png;base64,iVBORw0KGgo=",
    widgetDataUrls: { logo: "data:image/png;base64,iVBORw0KGgo=" },
    petDataUrls: { primary: "data:image/png;base64,iVBORw0KGgo=", buddy: "data:image/png;base64,iVBORw0KGgo=" },
  });
  assert.match(expression, /codex-theme-studio-style/);
  assert.match(expression, /querySelectorAll/);
  assert.match(expression, /ctm-welcome-kicker/);
  assert.match(expression, /host\.insertBefore\(kicker, heading\)/);
  assert.match(expression, /positionWelcome/);
  assert.match(expression, /findHomeCluster/);
  assert.match(expression, /ctmHomeCluster/);
  assert.match(expression, /overflowBottom/);
  assert.match(expression, /forcePosition/);
  assert.match(expression, /ctmWelcomeIconVisible/);
  assert.match(expression, /ctmHomeSuggestions/);
  assert.match(expression, /Math\.abs\(previousX - stableX\)/);
  assert.match(expression, /payload\.welcome\.positionX/);
  assert.match(expression, /DOMMatrixReadOnly/);
  assert.match(expression, /__codexThemeManagerWelcomeResize/);
  assert.match(expression, /applySidebar/);
  assert.match(expression, /ctmSidebarBrand/);
  assert.match(expression, /Quiet Lab/);
  assert.match(expression, /pullRequests/);
  assert.match(expression, /ctmHomeModule/);
  assert.match(expression, /payload\.welcome\.modules/);
  assert.match(expression, /payload\.welcome\.cardLabels/);
  assert.match(expression, /payload\.welcome\.cardIcons/);
  assert.match(expression, /payload\.welcome\.cardModules/);
  assert.match(expression, /applyCustomIcon/);
  assert.match(expression, /payload\.sidebar\.actions/);
  assert.match(expression, /applyWidgets/);
  assert.match(expression, /applyShell/);
  assert.match(expression, /ctm-native-pet-slot/);
  assert.match(expression, /ctmInteractionSpeech/);
  assert.match(expression, /contextmenu/);
  assert.match(expression, /ctm-pet-context-menu/);
  assert.match(expression, /__codexThemeManagerPetState/);
  assert.match(expression, /pet-preferences:v1/);
  assert.match(expression, /pet-visits:v1/);
  assert.match(expression, /localStorage\.setItem/);
  assert.match(expression, /ctm-pet-actions/);
  assert.match(expression, /宠物操作/);
  assert.match(expression, /发送串门邀请/);
  assert.match(expression, /pet-social:v1/);
  assert.match(expression, /\/v1\/events/);
  assert.match(expression, /__codexThemeManagerSocialRequest/);
  assert.match(expression, /token: auth\?\.token/);
  assert.doesNotMatch(expression, /fetch\(baseUrl/);
  assert.match(expression, /ctm-friend-entry/);
  assert.match(expression, /宠物串门/);
  assert.match(expression, /送访客回家/);
  assert.doesNotMatch(expression, /省电模式/);
  assert.match(expression, /data-ctm-friend-action/);
  assert.match(expression, /data-ctm-pet/);
  assert.match(expression, /Buddy/);
  assert.match(expression, /ctm-native-commandbar/);
  assert.match(expression, /ctm-thread-titlebar/);
  assert.match(expression, /ctmCommandAction/);
  assert.match(expression, /ctmWindowControl/);
  assert.match(expression, /ctmRightSidebar/);
  assert.match(expression, /ctm-right-sidebar-header/);
  assert.match(expression, /ctmRightUtility/);
  assert.match(expression, /observeWidgetParallax/);
  assert.match(expression, /payload\.pet\.buddy/);
  assert.match(expression, /ctmInteractionSpeech/);
  assert.match(expression, /ctmOutputPanel/);
  assert.match(expression, /__codexThemeManagerShellClick/);
  assert.match(expression, /Quiet 2007/);
  assert.match(expression, /ctm-widget-layer/);
  assert.match(expression, /composerRect\.width/);
  assert.match(expression, /ResizeObserver/);
  assert.match(expression, /ctmAttachment/);
  assert.match(expression, /constrainFreeWidget/);
  assert.match(expression, /translate3d/);
  assert.match(expression, /viewport/);
  assert.match(expression, /getBoundingClientRect/);
  assert.match(expression, /layout/);
  assert.doesNotMatch(expression, /heading\.appendChild\(kicker\)/);
  assert.match(expression, /main-ui-not-ready/);
  assert.match(expression, /__codexThemeManagerRefreshTimer/);
  assert.doesNotMatch(expression, /new MutationObserver/);
  assert.doesNotMatch(expression, /eval\(/);
  assert.doesNotThrow(() => new Function(`return ${expression}`));
  const remove = buildRemoveExpression();
  assert.match(remove, /\.remove\(\)/);
  assert.match(remove, /data-ctm-home-cluster/);
  assert.match(remove, /data-ctm-home-suggestions/);
  assert.match(remove, /data-ctm-sidebar-action/);
  assert.match(remove, /data-ctm-home-module/);
  assert.match(remove, /ctmCardMoved/);
  assert.match(remove, /data-ctm-original-icon/);
  assert.match(remove, /ctm-widget-layer/);
  assert.match(remove, /ctm-native-pet-slot/);
  assert.match(remove, /ctm-pet-context-menu/);
  assert.match(remove, /ctm-friend-panel/);
  assert.match(remove, /PetMenuDismiss/);
  assert.match(remove, /PetHideTimers/);
  assert.match(remove, /ctm-native-commandbar/);
  assert.match(remove, /ctm-thread-titlebar/);
  assert.match(remove, /ctmWindowControl/);
  assert.match(remove, /__codexThemeManagerShellClick/);
  assert.match(remove, /ctmShellPreset/);
  assert.match(remove, /WidgetResizeObserver/);
  assert.match(remove, /RefreshTimer/);
  assert.match(remove, /removeProperty\("--ctm-welcome-offset-x"\)/);
  assert.doesNotThrow(() => new Function(`return ${remove}`));
  const probe = buildProbeExpression();
  assert.match(probe, /\.main-surface, \.browser-main-surface/);
  assert.match(probe, /\.composer-surface-chrome/);
  assert.match(probe, /getBoundingClientRect/);
  assert.match(probe, /nativeSidebarIcons/);
  assert.match(probe, /nativeSidebarActions/);
  assert.match(probe, /headingRect/);
  assert.match(probe, /group\/home-suggestions/);
  assert.match(probe, /nativeCardsRect/);
  assert.match(probe, /allowedAttributes/);
  assert.match(probe, /nativeUi/);
  assert.match(probe, /rightSidebar/);
  const runtimeState = buildRuntimeStateExpression();
  assert.match(runtimeState, /ready: Boolean/);
  assert.match(runtimeState, /codexThemeManager/);
});
