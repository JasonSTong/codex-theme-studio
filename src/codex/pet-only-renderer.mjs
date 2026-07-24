import { buildPetCleanupSource, buildPetResetSource, buildPetRuntimeSource } from "./pet-runtime.mjs";
import { renderPetCss } from "./pet-styles.mjs";
import { loadPetSprite } from "./pet-sprites.mjs";

function rgb(hex) {
  return [1, 3, 5].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16));
}

function rgba(hex, opacity) {
  return `rgba(${rgb(hex).join(", ")}, ${opacity})`;
}

function cssFor(mode) {
  const light = mode === "light";
  const palette = light
    ? { accent: "#0A8F75", secondary: "#5C7CFA", surface: "#FFFFFF", text: "#202329" }
    : { accent: "#72E2C6", secondary: "#8AA7FF", surface: "#15171C", text: "#F3F5F7" };
  const surfaces = light
    ? { panel: "#F7F8F9", panelAlt: "#EEF1F3", border: "#C9D0D6", chromeHighlight: "#FFFFFF" }
    : { panel: "#1D2228", panelAlt: "#252C34", border: "#46515C", chromeHighlight: "#20262D" };
  const material = { radius: 14 };
  const rightSidebar = { opacity: 0.92 };
  const responsive = { compactWidth: 1120, shortHeight: 720 };
  const softShadow = rgba("#000000", light ? 0.12 : 0.34);
  return `
:root[data-codex-pet-profile="default"] {
  --ctm-accent: ${palette.accent};
  --ctm-text: ${palette.text};
  --ctm-text-secondary: ${rgba(palette.text, 0.7)};
  --ctm-text-tertiary: ${rgba(palette.text, 0.52)};
  --ctm-panel-surface: ${rgba(surfaces.panel, 0.94)};
  --ctm-ui-font: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", sans-serif;
  --ctm-right-sidebar-width: 0px;
}
${renderPetCss({ palette, material, surfaces, rightSidebar, responsive, softShadow, rgba })}`;
}

export async function petProfilePayload(profile) {
  return {
    id: "default",
    pet: {
      enabled: profile.enabled,
      preset: profile.preset ?? "native",
      name: profile.name,
      dataUrl: profile.imageDataUrl ?? null,
      sprite: await loadPetSprite(profile.preset),
      scale: profile.scale,
      position: profile.position,
      motion: profile.motion,
      speech: profile.speech,
      buddy: {
        ...profile.buddy,
        dataUrl: profile.buddy?.imageDataUrl ?? null,
        sprite: await loadPetSprite(profile.buddy?.preset),
      },
      interaction: profile.interaction,
      care: profile.care ?? { enabled: true, showStatus: true, dailyGoal: 4 },
      social: profile.social,
    },
    cssDark: cssFor("dark"),
    cssLight: cssFor("light"),
  };
}

export function buildPetOnlyApplyExpression(input) {
  const data = JSON.stringify(input);
  return `(() => {
    const payload = ${data};
    const mainUi = document.querySelector(".main-surface, .browser-main-surface");
    if (!mainUi) return { ready: false, mode: "pet-only", reason: "main-ui-not-ready", matches: { main: 0 } };

    ${buildPetResetSource()}
    if (window.__codexPetOnlyRefreshTimer) clearInterval(window.__codexPetOnlyRefreshTimer);
    if (window.__codexPetOnlyClick) document.removeEventListener("click", window.__codexPetOnlyClick, true);
    const parsed = getComputedStyle(mainUi).backgroundColor.match(/[\\d.]+/g)?.slice(0, 3).map(Number) || [20, 22, 26];
    const luminance = parsed[0] * .2126 + parsed[1] * .7152 + parsed[2] * .0722;
    let style = document.getElementById("codex-pet-only-style");
    if (!style) {
      style = document.createElement("style");
      style.id = "codex-pet-only-style";
      document.head.append(style);
    }
    style.textContent = luminance > 150 ? payload.cssLight : payload.cssDark;
    document.documentElement.dataset.codexPetProfile = payload.id;
    document.documentElement.dataset.ctmRightSidebarEnabled = "false";

    let applyShell = () => {};
    ${buildPetRuntimeSource()}
    const findControls = () => {
      const labels = ["切换置顶摘要", "切换摘要", "Toggle pinned summary", "Toggle summary", "切换底部面板显示", "Toggle bottom panel", "显示/隐藏侧边栏", "Show/hide sidebar", "Toggle sidebar"];
      const visibleControls = [...document.querySelectorAll("button[aria-label]")].filter((button) => {
        if (!labels.includes(button.getAttribute("aria-label"))) return false;
        const rect = button.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && rect.top >= 4 && rect.bottom <= 60 && rect.right > 200;
      });
      let controlsHost = visibleControls[0]?.parentElement ?? null;
      while (controlsHost && !visibleControls.every((button) => controlsHost.contains(button))) controlsHost = controlsHost.parentElement;
      return { controlsHost, visibleControls };
    };
    applyShell = () => {
      const { controlsHost, visibleControls } = findControls();
      const enabled = Boolean(payload.pet.enabled || payload.pet.buddy.enabled || payload.pet.care.enabled || payload.pet.social.enabled);
      petRuntime.mountFriendEntry({ controlsHost, visibleControls, enabled });
      petRuntime.mountSlot({ rightSidebarActive: false, rightSidebar: null, scrollHost: null });
      return { controls: visibleControls.length, enabled };
    };
    window.__codexPetOnlyClick = (event) => {
      const action = event.target?.closest?.("[data-ctm-friend-action]");
      if (action) {
        event.preventDefault();
        event.stopPropagation();
        petRuntime.runFriendAction(action.dataset.ctmFriendAction, action.dataset);
        return;
      }
      const entry = event.target?.closest?.("#ctm-friend-entry");
      if (entry) {
        event.preventDefault();
        event.stopPropagation();
        petRuntime.toggleFriendPanel();
        return;
      }
      if (!event.target?.closest?.("#ctm-friend-panel")) petRuntime.closeFriendPanel();
    };
    document.addEventListener("click", window.__codexPetOnlyClick, true);
    const shell = applyShell();
    window.__codexPetOnlyRefreshTimer = setInterval(() => {
      if (!document.getElementById("ctm-friend-entry") && (payload.pet.enabled || payload.pet.buddy.enabled || payload.pet.care.enabled || payload.pet.social.enabled)) applyShell();
    }, 1600);
    return { ready: true, mode: "pet-only", petProfile: payload.id, matches: { main: 1 }, shell, viewport: { width: innerWidth, height: innerHeight } };
  })()`;
}

export function buildPetOnlyRemoveExpression() {
  return `(() => {
    if (window.__codexPetOnlyRefreshTimer) clearInterval(window.__codexPetOnlyRefreshTimer);
    delete window.__codexPetOnlyRefreshTimer;
    if (window.__codexPetOnlyClick) document.removeEventListener("click", window.__codexPetOnlyClick, true);
    delete window.__codexPetOnlyClick;
    ${buildPetCleanupSource()}
    document.getElementById("codex-pet-only-style")?.remove();
    delete document.documentElement.dataset.codexPetProfile;
    delete document.documentElement.dataset.ctmRightSidebarEnabled;
    return true;
  })()`;
}
