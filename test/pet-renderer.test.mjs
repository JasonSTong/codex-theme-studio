import test from "node:test";
import assert from "node:assert/strict";

import { buildPetCleanupSource, buildPetResetSource, buildPetRuntimeSource } from "../src/codex/pet-runtime.mjs";
import { renderPetCss } from "../src/codex/pet-styles.mjs";
import { buildPetVisitRuntimeSource } from "../src/codex/pet-visit.mjs";

const rgba = (hex, opacity) => `${hex}/${opacity}`;

test("builds a self-contained Codex pet runtime with local and remote visits", () => {
  const source = buildPetRuntimeSource();
  assert.match(source, /const petRuntime/);
  assert.match(source, /pet-preferences:v1/);
  assert.match(source, /localStorage\.getItem/);
  assert.match(source, /localStorage\.setItem/);
  assert.match(source, /data-ctm-pet-action/);
  assert.match(source, /\["pat", "摸摸"\]/);
  assert.match(source, /contextmenu/);
  assert.match(source, /role", "button/);
  assert.match(source, /创建本机身份后即可添加好友并发送串门邀请/);
  assert.match(source, /social-remove-friend/);
  assert.match(source, /petSocial\.removeFriend/);
  assert.match(source, /native-pet-sidecar:v1/);
  assert.match(source, /selfUserId: petSocial\.state\(\)\.profile\?\.id/);
  assert.match(source, /NativePetCommandListener/);
  assert.match(source, /pet-care:v1/);
  assert.match(source, /ctm-care-body/);
  assert.match(source, /care-feed/);
  assert.match(source, /command\.action === "care"/);
  assert.match(source, /queueNativeGesture/);
  assert.match(source, /nativeGesture/);
  assert.match(source, /durationMs/);
  assert.match(source, /feed: 7000/);
  assert.match(source, /play: 8000/);
  assert.match(source, /petCare\.act\("visit"\)/);
  assert.doesNotMatch(source, /\{ key: "primary", \.\.\.payload\.pet/);
  assert.match(source, /social-delete-account/);
  assert.match(source, /petSocial\.deleteAccount/);
  assert.match(source, /CODEXPET/);
  assert.match(source, /friend\.official/);
  assert.match(source, /官方已接待/);
  assert.match(source, /petSocial\.activeVisit/);
  assert.match(source, /nativeAsset/);
  assert.match(source, /skin: payload\.pet\.preset/);
  assert.match(source, /payload\.pet\.dataUrl/);
  assert.match(source, /interactionAction/);
  assert.match(source, /command\.action === "end-visit"/);
  assert.match(source, /邀请串门/);
  assert.match(source, /送访客回家/);
  assert.doesNotMatch(source, /省电/);
});

test("builds a bounded local visit history state machine", () => {
  const source = buildPetVisitRuntimeSource();
  assert.match(source, /arriving/);
  assert.match(source, /visiting/);
  assert.match(source, /departing/);
  assert.match(source, /pet-visits:v1/);
  assert.match(source, /durationSeconds/);
  assert.match(source, /interactions/);
  assert.match(source, /slice\(0, 8\)/);
  assert.match(source, /history: readHistory/);
  assert.match(source, /const resume/);
});

test("keeps reset and full cleanup responsibilities separate", () => {
  const reset = buildPetResetSource();
  const cleanup = buildPetCleanupSource();
  assert.match(reset, /PetHideTimers/);
  assert.doesNotMatch(reset, /delete window\.__codexThemeManagerPetState/);
  assert.match(cleanup, /delete window\.__codexThemeManagerPetState/);
  assert.match(cleanup, /ctm-native-pet-slot/);
});

test("renders focused, reduced-motion-aware pet controls", () => {
  const css = renderPetCss({
    palette: { accent: "#73DACA", surface: "#12151A", text: "#EEF2F5" },
    material: { radius: 16 },
    surfaces: { panel: "#1A2028", panelAlt: "#202A36", border: "#506070", chromeHighlight: "#EAF6FF" },
    rightSidebar: { opacity: 0.86 },
    responsive: { compactWidth: 1080, shortHeight: 680 },
    softShadow: "rgba(0, 0, 0, .3)",
    rgba,
  });
  assert.match(css, /\.ctm-pet-actions/);
  assert.match(css, /grid-template-columns: repeat\(4/);
  assert.match(css, /:focus-visible::after/);
  assert.match(css, /ctm-pet-arrive/);
  assert.match(css, /ctm-pet-depart/);
  assert.match(css, /ctm-friend-history/);
  assert.match(css, /ctm-care-metrics/);
  assert.match(css, /ctm-care-actions/);
  assert.match(css, /data-ctm-right-sidebar-enabled="false"/);
  assert.match(css, /prefers-reduced-motion/);
  assert.doesNotMatch(css, /undefined/);
});
