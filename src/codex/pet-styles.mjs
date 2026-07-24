export function renderPetCss({ palette, material, surfaces, rightSidebar, responsive, softShadow, rgba }) {
  return `
#ctm-friend-entry {
  position: fixed;
  z-index: 2147483645;
  top: 8px;
  right: 112px;
  height: 30px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 0 10px;
  border: 1px solid ${rgba(palette.accent, 0.34)};
  border-radius: 999px;
  background: ${rgba(surfaces.panel, 0.82)};
  box-shadow: 0 8px 24px ${softShadow}, inset 0 0 0 1px ${rgba(palette.text, 0.06)};
  color: var(--ctm-text);
  font: 700 12px var(--ctm-ui-font);
  cursor: pointer;
  pointer-events: auto !important;
  user-select: none;
  -webkit-app-region: no-drag;
  app-region: no-drag;
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

#ctm-friend-entry[data-ctm-inline="true"] {
  position: relative;
  z-index: 1;
  top: auto;
  right: auto;
  flex: 0 0 auto;
  height: 28px;
  margin-right: 6px;
}

#ctm-friend-entry::before {
  content: "";
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--ctm-accent);
  box-shadow: 0 0 0 4px ${rgba(palette.accent, 0.14)};
}

#ctm-friend-entry[data-ctm-online="false"]::before { background: var(--ctm-text-tertiary); box-shadow: none; }
#ctm-friend-entry[data-ctm-online="true"]::before { animation: ctm-social-online 2.4s ease-in-out infinite; }

#ctm-friend-entry:hover,
#ctm-friend-entry[data-ctm-open="true"] {
  border-color: ${rgba(palette.accent, 0.58)};
  background: ${rgba(surfaces.panelAlt, 0.9)};
}

#ctm-friend-panel {
  position: fixed;
  z-index: 2147483646;
  top: 46px;
  right: calc(var(--ctm-right-sidebar-width) + 18px);
  display: none;
  width: min(370px, calc(100vw - 24px));
  max-height: min(680px, calc(100vh - 64px));
  overflow-y: auto;
  padding: 12px;
  border: 1px solid ${rgba(palette.accent, 0.34)};
  border-radius: 14px;
  background: ${rgba(palette.surface, 0.96)};
  box-shadow: 0 18px 46px ${rgba("#000000", 0.28)}, inset 0 0 0 1px ${rgba(palette.text, 0.06)};
  color: var(--ctm-text);
  pointer-events: auto !important;
  -webkit-app-region: no-drag;
  app-region: no-drag;
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}

:root[data-ctm-right-sidebar-enabled="false"] #ctm-friend-panel { right: 12px; }

#ctm-friend-panel[data-ctm-open="true"] { display: grid; gap: 10px; }
#ctm-friend-panel > header { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
#ctm-friend-panel > header > span { display: inline-flex; align-items: center; gap: 5px; color: var(--ctm-text-tertiary); font-size: 10px; }
#ctm-friend-panel > header > span::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
#ctm-friend-panel > header > span[data-online="true"] { color: var(--ctm-accent); }
#ctm-friend-panel strong { font-size: 13px; }
#ctm-friend-panel p { margin: 0; color: var(--ctm-text-secondary); font-size: 11px; line-height: 1.45; }
#ctm-friend-panel .ctm-care-body { display: grid; gap: 9px; padding: 10px; border: 1px solid ${rgba(palette.accent, 0.2)}; border-radius: 11px; background: ${rgba(surfaces.panel, 0.48)}; }
#ctm-friend-panel .ctm-care-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
#ctm-friend-panel .ctm-care-heading > span { display: grid; gap: 2px; }
#ctm-friend-panel .ctm-care-heading strong { color: var(--ctm-text); font-size: 13px; }
#ctm-friend-panel .ctm-care-heading small { color: var(--ctm-text-tertiary); font-size: 9px; }
#ctm-friend-panel .ctm-care-heading em { padding: 3px 6px; border-radius: 999px; background: ${rgba(palette.text, 0.06)}; color: var(--ctm-text-tertiary); font-size: 9px; font-style: normal; font-weight: 700; }
#ctm-friend-panel .ctm-care-heading em[data-complete="true"] { background: ${rgba(palette.accent, 0.14)}; color: var(--ctm-accent); }
#ctm-friend-panel .ctm-care-level-progress { height: 3px; overflow: hidden; border-radius: 999px; background: ${rgba(palette.text, 0.08)}; }
#ctm-friend-panel .ctm-care-level-progress i { display: block; height: 100%; border-radius: inherit; background: var(--ctm-accent); transition: width 180ms ease; }
#ctm-friend-panel .ctm-care-metrics { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px 12px; }
#ctm-friend-panel .ctm-care-metric { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 3px 8px; color: var(--ctm-text-tertiary); font-size: 9px; }
#ctm-friend-panel .ctm-care-metric strong { color: var(--ctm-text-secondary); font-size: 9px; }
#ctm-friend-panel .ctm-care-metric i { grid-column: 1 / -1; height: 3px; overflow: hidden; border-radius: 999px; background: ${rgba(palette.text, 0.08)}; }
#ctm-friend-panel .ctm-care-metric b { display: block; height: 100%; border-radius: inherit; background: ${rgba(palette.secondary ?? palette.accent, 0.8)}; transition: width 180ms ease; }
#ctm-friend-panel .ctm-care-feedback { min-height: 16px; padding-top: 2px; }
#ctm-friend-panel .ctm-care-actions { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5px; }
#ctm-friend-panel .ctm-care-actions button { min-width: 0; min-height: 29px; padding: 4px; font-size: 9px; }
#ctm-friend-panel .ctm-social-details,
#ctm-friend-panel .ctm-local-visit { padding-top: 8px; border-top: 1px solid ${rgba(palette.text, 0.08)}; }
#ctm-friend-panel .ctm-social-details summary,
#ctm-friend-panel .ctm-local-visit summary { color: var(--ctm-text-tertiary); font-size: 10px; cursor: pointer; user-select: none; }
#ctm-friend-panel .ctm-social-details > div,
#ctm-friend-panel .ctm-local-visit > div { display: grid; gap: 8px; padding-top: 9px; }
#ctm-friend-panel .ctm-social-body { display: grid; gap: 9px; }
#ctm-friend-panel .ctm-social-section { display: grid; gap: 5px; padding-top: 8px; border-top: 1px solid ${rgba(palette.text, 0.08)}; }
#ctm-friend-panel .ctm-social-section > span { color: var(--ctm-text-tertiary); font-size: 9px; font-weight: 750; letter-spacing: .08em; }
#ctm-friend-panel .ctm-social-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 36px; }
#ctm-friend-panel .ctm-social-row > span { display: grid; min-width: 0; gap: 2px; }
#ctm-friend-panel .ctm-social-row > span strong { overflow: hidden; color: var(--ctm-text); font-size: 11px; text-overflow: ellipsis; white-space: nowrap; }
#ctm-friend-panel .ctm-social-row > span small { overflow: hidden; color: var(--ctm-text-tertiary); font-size: 9px; text-overflow: ellipsis; white-space: nowrap; }
#ctm-friend-panel .ctm-social-row > div { display: flex; flex: 0 0 auto; gap: 5px; }
#ctm-friend-panel .ctm-social-row button { min-height: 27px; padding: 4px 7px; font-size: 10px; }
#ctm-friend-panel .ctm-social-connect { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 7px; }
#ctm-friend-panel .ctm-social-connect input { min-width: 0; height: 32px; box-sizing: border-box; padding: 0 9px; border: 1px solid ${rgba(palette.accent, 0.2)}; border-radius: 8px; outline: 0; background: ${rgba(surfaces.panel, 0.6)}; color: var(--ctm-text); font: 500 11px var(--ctm-ui-font); }
#ctm-friend-panel .ctm-social-connect input:focus { border-color: ${rgba(palette.accent, 0.58)}; box-shadow: 0 0 0 3px ${rgba(palette.accent, 0.12)}; }
#ctm-friend-panel .ctm-social-error { color: #ef6b73; }
#ctm-friend-panel .ctm-social-account-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; padding-top: 4px; }
#ctm-friend-panel [data-ctm-friend-action="social-delete-account"] { color: #ef6b73; }
#ctm-friend-panel .ctm-local-visit ol { display: grid; gap: 3px; margin: 0; padding: 0; list-style: none; color: var(--ctm-text-secondary); font-size: 10px; }
#ctm-friend-panel .ctm-friend-history {
  display: grid;
  gap: 5px;
  padding: 8px 9px;
  border: 1px solid ${rgba(palette.accent, 0.16)};
  border-radius: 9px;
  background: ${rgba(surfaces.panel, 0.48)};
}
#ctm-friend-panel .ctm-friend-history[hidden] { display: none; }
#ctm-friend-panel .ctm-friend-history > span { color: var(--ctm-text); font-size: 10px; font-weight: 750; }
#ctm-friend-panel .ctm-friend-history ol { display: grid; gap: 3px; margin: 0; padding: 0; list-style: none; }
#ctm-friend-panel .ctm-friend-history li { color: var(--ctm-text-secondary); font-size: 10px; line-height: 1.35; }
#ctm-friend-panel .ctm-friend-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }

#ctm-friend-panel button {
  min-height: 32px;
  padding: 7px 9px;
  border: 1px solid ${rgba(palette.accent, 0.2)};
  border-radius: 8px;
  background: ${rgba(surfaces.panel, 0.72)};
  color: var(--ctm-text);
  font: 650 12px var(--ctm-ui-font);
  cursor: pointer;
  pointer-events: auto;
  -webkit-app-region: no-drag;
  app-region: no-drag;
}

#ctm-friend-panel button:hover {
  border-color: ${rgba(palette.accent, 0.5)};
  background: ${rgba(palette.accent, 0.14)};
}

#ctm-friend-panel button:disabled {
  cursor: default;
  opacity: .48;
}

#ctm-native-pet-slot {
  display: flex;
  min-height: clamp(220px, 36vh, 360px);
  flex: 0 0 auto;
  flex-direction: column;
  overflow: hidden;
  margin: 4px 4px 10px;
  border: 1px solid ${rgba(palette.accent, 0.35)};
  border-radius: ${Math.min(material.radius, 12)}px;
  background: var(--ctm-panel-surface);
  box-shadow: inset 0 0 0 2px ${rgba(palette.text, 0.05)}, 0 10px 28px ${softShadow};
  color: var(--ctm-text);
}

#ctm-native-pet-slot .ctm-pet-title {
  height: 34px;
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  padding: 0 11px;
  border-bottom: 1px solid ${rgba(palette.accent, 0.24)};
  background: ${rgba(palette.surface, Math.min(1, rightSidebar.opacity + 0.06))};
  color: var(--ctm-text);
  font-size: 13px;
  font-weight: 700;
}

#ctm-native-pet-slot .ctm-pet-dropzone {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: center;
  flex: 1;
  overflow: hidden;
  margin: 8px 8px 5px;
  border: 1px dashed ${rgba(surfaces.border, 0.56)};
  border-radius: 7px;
  background: linear-gradient(145deg, ${rgba(surfaces.chromeHighlight, 0.72)}, ${rgba(surfaces.panelAlt, 0.45)});
}

#ctm-native-pet-slot .ctm-pet-stage {
  display: flex;
  flex: 1;
  align-items: stretch;
  justify-content: center;
  gap: 8px;
  min-height: 0;
  padding: 34px 6px 8px;
}

#ctm-native-pet-slot .ctm-pet-figure {
  position: relative;
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  align-items: center;
  justify-content: var(--ctm-pet-align, flex-end);
  min-width: 0;
  margin: 0;
  border-radius: 10px;
  outline: none;
  transform-origin: 50% 100%;
  cursor: pointer;
}

#ctm-native-pet-slot .ctm-pet-figure:focus-visible::after,
#ctm-native-pet-slot .ctm-pet-figure[data-ctm-pet-selected="true"]::after {
  content: "";
  position: absolute;
  inset: -6px 4px 0;
  pointer-events: none;
  border: 1px solid ${rgba(palette.accent, 0.5)};
  border-radius: 12px;
  box-shadow: 0 0 0 3px ${rgba(palette.accent, 0.16)};
}

#ctm-native-pet-slot .ctm-pet-figure[data-ctm-pet="buddy"]::before {
  content: "访客";
  position: absolute;
  z-index: 1;
  right: 5px;
  bottom: 4px;
  padding: 2px 5px;
  border: 1px solid ${rgba(palette.accent, 0.32)};
  border-radius: 999px;
  background: ${rgba(palette.surface, 0.84)};
  color: var(--ctm-text-secondary);
  font-size: 9px;
  font-weight: 700;
  pointer-events: none;
}

#ctm-native-pet-slot .ctm-pet-image {
  display: block;
  width: min(100%, calc(138px * var(--ctm-pet-scale)));
  max-height: 100%;
  object-fit: contain;
  transform-origin: 50% 100%;
  user-select: none;
  -webkit-user-drag: none;
}

#ctm-native-pet-slot .ctm-pet-figure[data-ctm-pet-motion="float"] .ctm-pet-image { animation: ctm-pet-float 3.4s ease-in-out infinite; }
#ctm-native-pet-slot .ctm-pet-figure[data-ctm-pet-motion="breathe"] .ctm-pet-image { animation: ctm-pet-breathe 2.8s ease-in-out infinite; }
#ctm-native-pet-slot .ctm-pet-figure[data-ctm-pet-session-hidden="true"] { animation: none !important; }
#ctm-native-pet-slot .ctm-pet-figure[data-ctm-pet-session-hidden="true"] { display: none; }
#ctm-native-pet-slot[data-ctm-petting="true"] .ctm-pet-figure[data-ctm-pet-selected="true"] .ctm-pet-image { animation: ctm-pet-pat 460ms cubic-bezier(.2, .8, .2, 1) both; }
#ctm-native-pet-slot .ctm-pet-placeholder { display: grid; place-items: center; min-height: 72px; color: var(--ctm-text-tertiary); font-size: 12px; text-align: center; }

#ctm-native-pet-slot .ctm-pet-speech {
  position: absolute;
  z-index: 2;
  top: 10px;
  right: 10px;
  left: 10px;
  padding: 7px 9px;
  border: 1px solid ${rgba(palette.accent, 0.3)};
  border-radius: 8px;
  color: var(--ctm-text);
  background: ${rgba(palette.surface, 0.86)};
  box-shadow: 0 6px 18px ${softShadow};
  font-size: 11px;
  line-height: 1.4;
  opacity: 0;
  transform: translateY(-4px);
  transition: opacity 140ms ease, transform 140ms ease;
  pointer-events: none;
}

#ctm-native-pet-slot:hover .ctm-pet-speech,
#ctm-native-pet-slot[data-ctm-speaking="true"] .ctm-pet-speech { opacity: 1; transform: translateY(0); }

#ctm-native-pet-slot .ctm-pet-actions {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
  flex: 0 0 auto;
  padding: 0 8px 8px;
}

#ctm-native-pet-slot .ctm-pet-actions button {
  min-width: 0;
  min-height: 28px;
  padding: 4px 2px;
  overflow: hidden;
  border: 1px solid ${rgba(palette.accent, 0.2)};
  border-radius: 7px;
  background: ${rgba(surfaces.panel, 0.64)};
  color: var(--ctm-text-secondary);
  font: 650 10px var(--ctm-ui-font);
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}

#ctm-native-pet-slot .ctm-pet-actions button:hover,
#ctm-native-pet-slot .ctm-pet-actions button:focus-visible {
  outline: 0;
  border-color: ${rgba(palette.accent, 0.5)};
  background: ${rgba(palette.accent, 0.14)};
  color: var(--ctm-text);
}

#ctm-native-pet-slot[data-ctm-interacting="true"] .ctm-pet-figure[data-ctm-pet="primary"] { animation: ctm-pet-greet-left 520ms ease both; }
#ctm-native-pet-slot[data-ctm-interacting="true"] .ctm-pet-figure[data-ctm-pet="buddy"] { animation: ctm-pet-greet-right 520ms ease both; }
#ctm-native-pet-slot[data-ctm-visit-status="arriving"] .ctm-pet-figure[data-ctm-pet="buddy"] { animation: ctm-pet-arrive 700ms cubic-bezier(.2, .85, .25, 1) both; }
#ctm-native-pet-slot[data-ctm-visit-status="departing"] .ctm-pet-figure[data-ctm-pet="buddy"] { animation: ctm-pet-depart 720ms cubic-bezier(.55, 0, .85, .45) both; }

@keyframes ctm-pet-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }
@keyframes ctm-pet-breathe { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.025); } }
@keyframes ctm-pet-greet-left { 0%, 100% { transform: translateX(0); } 45% { transform: translateX(9px) rotate(2deg); } }
@keyframes ctm-pet-greet-right { 0%, 100% { transform: translateX(0); } 45% { transform: translateX(-9px) rotate(-2deg); } }
@keyframes ctm-pet-pat { 0%, 100% { transform: translateY(0) scale(1); } 38% { transform: translateY(3px) scale(.97); } 70% { transform: translateY(-5px) scale(1.04); } }
@keyframes ctm-pet-arrive { 0% { opacity: 0; transform: translateX(34px) scale(.84); } 70% { opacity: 1; transform: translateX(-3px) scale(1.03); } 100% { opacity: 1; transform: translateX(0) scale(1); } }
@keyframes ctm-pet-depart { 0% { opacity: 1; transform: translateX(0) scale(1); } 100% { opacity: 0; transform: translateX(38px) scale(.84); } }
@keyframes ctm-social-online { 0%, 100% { box-shadow: 0 0 0 3px ${rgba(palette.accent, 0.1)}; } 50% { box-shadow: 0 0 0 6px ${rgba(palette.accent, 0.02)}; } }

#ctm-pet-context-menu {
  position: fixed;
  z-index: 2147483647;
  display: none;
  min-width: 178px;
  max-width: min(220px, calc(100vw - 18px));
  padding: 6px;
  border: 1px solid ${rgba(palette.accent, 0.34)};
  border-radius: 10px;
  background: ${rgba(palette.surface, 0.96)};
  box-shadow: 0 16px 38px ${rgba("#000000", 0.24)}, inset 0 0 0 1px ${rgba(palette.text, 0.06)};
  color: var(--ctm-text);
  pointer-events: auto !important;
  -webkit-app-region: no-drag;
  app-region: no-drag;
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}

#ctm-pet-context-menu[data-ctm-open="true"] { display: grid; gap: 2px; }

#ctm-pet-context-menu button {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 8px;
  width: 100%;
  min-height: 30px;
  padding: 6px 9px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--ctm-text);
  font: inherit;
  font-size: 12px;
  line-height: 1.25;
  text-align: left;
  cursor: default;
}

#ctm-pet-context-menu button:hover,
#ctm-pet-context-menu button:focus-visible {
  outline: 0;
  background: ${rgba(palette.accent, 0.16)};
}

#ctm-pet-context-menu button[disabled] { color: var(--ctm-text-tertiary); opacity: .62; }

@media (max-width: ${responsive.compactWidth}px), (max-height: ${responsive.shortHeight}px) {
  #ctm-native-pet-slot { min-height: clamp(185px, 32vh, 280px); }
  #ctm-native-pet-slot .ctm-pet-actions button { font-size: 9px; }
}

@media (prefers-reduced-motion: reduce) {
  #ctm-native-pet-slot .ctm-pet-image,
  #ctm-native-pet-slot .ctm-pet-figure { animation: none !important; }
  #ctm-friend-entry::before { animation: none !important; }
  #ctm-pet-context-menu { backdrop-filter: none; -webkit-backdrop-filter: none; }
}
`;
}
