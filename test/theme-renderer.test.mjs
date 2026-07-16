import test from "node:test";
import assert from "node:assert/strict";

import { buildApplyExpression, buildRemoveExpression, renderThemeCss } from "../src/codex/theme-renderer.mjs";

const theme = {
  id: "quiet-orbit", palette: { accent: "#73DACA", secondary: "#8AA7FF", surface: "#12151A", text: "#EEF2F5" },
  material: { glassOpacity: .82, blur: 20, radius: 16, backdropDim: .28 },
  composition: { positionX: 72, positionY: 50, scale: "cover" },
  copy: { kicker: "BUILD CALMLY", headline: "从哪里开始？", subtitle: "先把问题看清楚。" },
  welcome: {
    placement: "custom", positionX: 0, positionY: 0, alignment: "left",
    visibility: { icon: false, copy: true, cards: [true, false, true, false] },
    modules: {
      icon: { offsetX: 4, offsetY: -2 }, copy: { offsetX: 8, offsetY: 3 }, cards: { offsetX: -6, offsetY: 5 },
    },
    cardLabels: ["理解", "构建", "审查", "修复"],
  },
  sidebar: {
    brand: "Quiet Lab",
    visibility: { newTask: true, scheduled: false, plugins: true, sites: false, pullRequests: true, chat: false },
  },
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
  assert.match(css, /border: 1px solid var\(--ctm-glass-border\)/);
  assert.match(css, /padding: 10px 14px/);
  assert.match(css, /padding: clamp\(15px, 1\.4vw, 18px\)/);
  assert.match(css, /data-ctm-welcome-placement="custom"/);
  assert.match(css, /data-ctm-home-cluster="true"/);
  assert.match(css, /data-ctm-welcome-icon-visible="false"/);
  assert.match(css, /data-ctm-home-card/);
  assert.match(css, /data-ctm-sidebar-action/);
  assert.match(css, /data-ctm-home-module/);
  assert.match(css, /--ctm-welcome-offset-x/);
  assert.doesNotMatch(css, /transition: transform 200ms/);
  assert.doesNotMatch(css, /width: min\(80vw, 680px\) !important/);
  assert.match(css, /justify-content: flex-start/);
  assert.match(css, /justify-content: flex-end/);
  assert.doesNotMatch(css, /undefined/);
});

test("builds closed apply and remove expressions without a generic execution bridge", () => {
  const expression = buildApplyExpression({ theme, heroDataUrl: "data:image/png;base64,iVBORw0KGgo=" });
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
  assert.doesNotMatch(expression, /heading\.appendChild\(kicker\)/);
  assert.match(expression, /MutationObserver/);
  assert.doesNotMatch(expression, /eval\(/);
  const remove = buildRemoveExpression();
  assert.match(remove, /\.remove\(\)/);
  assert.match(remove, /data-ctm-home-cluster/);
  assert.match(remove, /data-ctm-home-suggestions/);
  assert.match(remove, /data-ctm-sidebar-action/);
  assert.match(remove, /data-ctm-home-module/);
  assert.match(remove, /removeProperty\("--ctm-welcome-offset-x"\)/);
});
