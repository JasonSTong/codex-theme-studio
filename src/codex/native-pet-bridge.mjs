import { discoverNativePetTargets, evaluateTarget } from "./cdp.mjs";

const BRIDGE_KEY = "__codexThemeManagerNativePetBridge";
const SATELLITE_ID = "ctm-native-pet-satellite";
const CARE_BADGE_ID = "ctm-native-pet-care-status";
const SIDECAR_STATE_KEY = "codex-theme-studio:native-pet-sidecar:v1";
const SIDECAR_COMMAND_KEY = "codex-theme-studio:native-pet-command:v1";

export function resolvePetDragDirection(deltaX, deltaY, currentDirection = null, { threshold = 4, axisBias = 1.15 } = {}) {
  const x = Math.abs(Number(deltaX) || 0);
  const y = Math.abs(Number(deltaY) || 0);
  if (Math.max(x, y) < threshold) return currentDirection;
  if (x >= y * axisBias) return deltaX >= 0 ? "right" : "left";
  if (y >= x * axisBias) return deltaY >= 0 ? "down" : "up";
  if (currentDirection) return currentDirection;
  return x >= y ? (deltaX >= 0 ? "right" : "left") : (deltaY >= 0 ? "down" : "up");
}

function serializeOptions(options = {}) {
  return JSON.stringify({
    showMarker: Boolean(options.showMarker),
    skin: options.skin ?? null,
    visitorSkin: options.visitorSkin ?? null,
  });
}

export function buildNativePetProbeExpression() {
  return `(() => {
    const mascot = document.querySelector('[data-testid="avatar-mascot-button"]');
    const avatar = document.querySelector('[data-testid="codex-avatar"]');
    const activityList = [...document.querySelectorAll('[role="list"]')]
      .find((node) => /动态通知|activity|notifications?/i.test(node.getAttribute('aria-label') || '')) || null;
    const activityItems = activityList ? [...activityList.querySelectorAll('[role="listitem"]')] : [];
    const labels = [...document.querySelectorAll('[role="img"][aria-label]')]
      .map((node) => node.getAttribute('aria-label'))
      .filter(Boolean);
    const normalizeStatus = (label) => {
      if (/失败|受阻|已阻止|blocked|error/i.test(label)) return 'blocked';
      if (/需要.*输入|等待.*输入|需要.*确认|needs? input|approval/i.test(label)) return 'needs-input';
      if (/已完成|就绪|ready|complete/i.test(label)) return 'ready';
      if (/正在运行|运行中|running/i.test(label)) return 'running';
      return 'unknown';
    };
    const bounds = mascot?.getBoundingClientRect();
    return {
      available: true,
      awake: Boolean(mascot && avatar),
      avatar: bounds ? {
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: bounds.height,
      } : null,
      activityCount: activityItems.length,
      statuses: [...new Set(labels.map(normalizeStatus).filter((value) => value !== 'unknown'))],
      viewport: { width: window.innerWidth, height: window.innerHeight },
    };
  })()`;
}

export function buildNativePetBridgeInstallExpression(options = {}) {
  const serializedOptions = serializeOptions(options);
  const dragDirectionResolver = resolvePetDragDirection.toString();
  return `(() => {
    const bridgeKey = ${JSON.stringify(BRIDGE_KEY)};
    const satelliteId = ${JSON.stringify(SATELLITE_ID)};
    const careBadgeId = ${JSON.stringify(CARE_BADGE_ID)};
    const sidecarStateKey = ${JSON.stringify(SIDECAR_STATE_KEY)};
    const sidecarCommandKey = ${JSON.stringify(SIDECAR_COMMAND_KEY)};
    const options = ${serializedOptions};
    const resolvePetDragDirection = ${dragDirectionResolver};
    const bridgeOwner = crypto.randomUUID?.() || (Date.now().toString(36) + Math.random().toString(36).slice(2));
    const nativeSkinId = 'ctm-native-pet-skin-' + bridgeOwner;
    window[bridgeKey]?.cleanup?.();
    document.getElementById(satelliteId)?.remove();
    document.getElementById(careBadgeId)?.remove();
    document.getElementById('ctm-native-pet-skin')?.remove();

    const satellite = document.createElement('aside');
    satellite.id = satelliteId;
    satellite.dataset.owner = 'codex-theme-studio';
    satellite.dataset.bridgeOwner = bridgeOwner;
    satellite.setAttribute('aria-label', '宠物好友访客');
    Object.assign(satellite.style, {
      position: 'fixed',
      zIndex: '2147483000',
      width: '0px',
      height: '0px',
      pointerEvents: 'none',
      display: 'none',
      transition: 'none',
    });
    document.body.append(satellite);
    const ownsBridgeDom = () => satellite.isConnected && document.getElementById(satelliteId) === satellite;

    const careBadge = document.createElement('button');
    careBadge.id = careBadgeId;
    careBadge.type = 'button';
    careBadge.dataset.ctmNativePetCare = 'true';
    careBadge.setAttribute('aria-label', '打开我的宠物成长面板');
    Object.assign(careBadge.style, {
      position: 'fixed', zIndex: '2147483001', display: 'none', width: '116px', height: '28px',
      padding: '0 9px', overflow: 'hidden', border: '1px solid rgba(115, 218, 202, 0.36)',
      borderRadius: '999px', color: '#dfe7ea', background: 'rgba(18, 21, 26, 0.86)',
      boxShadow: '0 8px 22px rgba(0, 0, 0, 0.24)', backdropFilter: 'blur(14px)',
      pointerEvents: 'auto', cursor: 'pointer', font: '700 10px system-ui, sans-serif',
      textOverflow: 'ellipsis', whiteSpace: 'nowrap',
    });
    careBadge.addEventListener('click', () => {
      localStorage.setItem(sidecarCommandKey, JSON.stringify({
        id: crypto.randomUUID?.() || String(Date.now()), action: 'open-care', at: Date.now(),
      }));
    });
    document.body.append(careBadge);

    const contextMenu = document.createElement('div');
    contextMenu.id = 'ctm-native-pet-context-menu';
    contextMenu.dataset.owner = 'codex-theme-studio';
    contextMenu.setAttribute('role', 'menu');
    Object.assign(contextMenu.style, {
      position: 'fixed', zIndex: '2147483646', display: 'none', minWidth: '164px',
      maxHeight: 'calc(100vh - 16px)', padding: '6px', overflowY: 'auto', overscrollBehavior: 'contain',
      border: '1px solid rgba(115, 218, 202, 0.38)', borderRadius: '13px', color: '#eef2f5',
      background: 'rgba(18, 21, 26, 0.96)', boxShadow: '0 18px 42px rgba(0, 0, 0, 0.38)',
      backdropFilter: 'blur(18px)', pointerEvents: 'auto', font: '600 11px system-ui, sans-serif',
      transformOrigin: '50% 50%',
    });
    document.body.append(contextMenu);

    let frame = null;
    let revision = 0;
    let latestSnapshot = null;
    let latestSidecar = { skin: null, visitor: null, care: null, notifications: 0 };
    let renderedSignature = '';
    let observedNativeAvatar = null;
    let nativeAvatarObserver = null;
    let playedInteraction = '';
    let playedGesture = '';
    let sidecarRaw = localStorage.getItem(sidecarStateKey);
    let skinnedNativeAvatar = null;
    let skinnedNativeOpacity = '';
    let skinFrameTimer = null;
    let skinHoldTimer = null;
    let skinPoseAnimation = null;
    let skinSequenceEpoch = 0;
    let skinMotionKey = '';
    let skinGestureKey = '';
    let skinSpriteSignature = '';
    let skinRestingLocked = false;
    let skinRestSourceState = '';
    let skinDragPointer = null;
    let skinDragDirection = '';
    let skinDragCandidate = '';
    let skinDragCandidateCount = 0;
    let skinDragSuppressClickUntil = 0;
    let nativeFallbackHoldTimer = null;
    let nativeFallbackResting = false;
    let nativeFallbackAvatar = null;
    let nativeFallbackAnimation = null;
    let visitorFrameTimer = null;
    let visitorFrameHoldTimer = null;
    let visitorSequenceEpoch = 0;
    let visitorMotionKey = '';
    let activeInteraction = null;

    const optionSkin = options.skin && typeof options.skin === 'object'
      && typeof options.skin.imageDataUrl === 'string'
      && new RegExp('^data:image/(?:png|jpeg|webp);base64,', 'i').test(options.skin.imageDataUrl) ? {
        preset: String(options.skin.preset || 'custom').slice(0, 32),
        name: String(options.skin.name || '我的宠物').slice(0, 32),
        imageDataUrl: options.skin.imageDataUrl,
        sprite: options.skin.sprite && typeof options.skin.sprite === 'object' ? options.skin.sprite : null,
      } : null;

    const optionVisitorSkin = options.visitorSkin && typeof options.visitorSkin === 'object'
      && typeof options.visitorSkin.imageDataUrl === 'string'
      && new RegExp('^data:image/(?:png|jpeg|webp);base64,', 'i').test(options.visitorSkin.imageDataUrl) ? {
        preset: String(options.visitorSkin.preset || 'custom').slice(0, 32),
        name: String(options.visitorSkin.name || '好友宠物').slice(0, 32),
        imageDataUrl: options.visitorSkin.imageDataUrl,
        sprite: options.visitorSkin.sprite && typeof options.visitorSkin.sprite === 'object'
          ? options.visitorSkin.sprite : null,
      } : null;

    const normalizeStatus = (label) => {
      if (/失败|受阻|已阻止|blocked|error/i.test(label)) return 'blocked';
      if (/需要.*输入|等待.*输入|需要.*确认|needs? input|approval/i.test(label)) return 'needs-input';
      if (/已完成|就绪|ready|complete/i.test(label)) return 'ready';
      if (/正在运行|运行中|running/i.test(label)) return 'running';
      return 'unknown';
    };

    const readSidecarState = () => {
      try {
        const value = JSON.parse(localStorage.getItem(sidecarStateKey) || 'null');
        if (!value || typeof value !== 'object') return { skin: optionSkin, visitor: null, care: null, notifications: 0 };
        const skin = value.skin && typeof value.skin === 'object' && typeof value.skin.imageDataUrl === 'string'
          && new RegExp('^data:image/(?:png|jpeg|webp);base64,', 'i').test(value.skin.imageDataUrl) ? {
            preset: String(value.skin.preset || 'custom').slice(0, 32),
            name: String(value.skin.name || '我的宠物').slice(0, 32),
            imageDataUrl: value.skin.imageDataUrl,
            sprite: (() => {
              const source = value.skin.sprite;
              if (!source || typeof source !== 'object' || typeof source.dataUrl !== 'string'
                || !new RegExp('^data:image/png;base64,', 'i').test(source.dataUrl)) return null;
              const columns = Math.max(1, Math.min(16, Number.parseInt(source.columns, 10) || 1));
              const rows = Math.max(1, Math.min(16, Number.parseInt(source.rows, 10) || 1));
              const maxFrame = columns * rows - 1;
              const motions = {};
              for (const [key, raw] of Object.entries(source.motions || {})) {
                if (!raw || typeof raw !== 'object') continue;
                const frames = (Array.isArray(raw.frames) ? raw.frames : [])
                  .map((frame) => Math.max(0, Math.min(maxFrame, Number.parseInt(frame, 10) || 0)))
                  .slice(0, 256);
                if (!frames.length) continue;
                motions[String(key).slice(0, 24)] = {
                  frames,
                  fps: Math.max(1, Math.min(24, Number(raw.fps) || 4)),
                  loop: raw.loop !== false,
                  hold: Math.max(0, Math.min(3000, Number(raw.hold) || 0)),
                  duration: Math.max(5000, Math.min(10000, Number(raw.duration) || 6000)),
                };
              }
              return {
                kind: source.kind === 'pose-atlas' ? 'pose-atlas' : 'frames',
                dataUrl: source.dataUrl,
                columns,
                rows,
                motions,
              };
            })(),
          } : null;
        const visitor = value.visitor && typeof value.visitor === 'object' ? {
          name: String(value.visitor.name || '好友宠物').slice(0, 32),
          preset: String(value.visitor.preset || 'native').slice(0, 32),
          speech: String(value.visitor.speech || '我来串门啦。').slice(0, 80),
          imageDataUrl: typeof value.visitor.imageDataUrl === 'string' && new RegExp('^data:image/(?:png|jpeg|webp);base64,', 'i').test(value.visitor.imageDataUrl)
            ? value.visitor.imageDataUrl : null,
          nativeAsset: value.visitor.nativeAsset === true,
          direction: value.visitor.direction === 'outgoing' ? 'outgoing' : 'incoming',
          interactions: Math.max(0, Number.parseInt(value.visitor.interactions, 10) || 0),
          lastInteraction: value.visitor.lastInteraction && typeof value.visitor.lastInteraction === 'object' ? {
            action: String(value.visitor.lastInteraction.action || '').slice(0, 32),
            byUserId: String(value.visitor.lastInteraction.byUserId || '').slice(0, 80),
            at: String(value.visitor.lastInteraction.at || '').slice(0, 40),
          } : null,
          visitId: String(value.visitor.visitId || '').slice(0, 80),
        } : null;
        const care = value.care && typeof value.care === 'object' && value.care.enabled ? {
          enabled: true,
          level: Math.max(1, Math.min(99, Number.parseInt(value.care.level, 10) || 1)),
          summary: String(value.care.summary || '状态稳定').slice(0, 24),
          mood: Math.max(0, Math.min(100, Number.parseInt(value.care.mood, 10) || 0)),
          todayActions: Math.max(0, Math.min(99, Number.parseInt(value.care.todayActions, 10) || 0)),
          dailyGoal: Math.max(1, Math.min(12, Number.parseInt(value.care.dailyGoal, 10) || 4)),
        } : null;
        const gesture = value.gesture && typeof value.gesture === 'object' ? {
          id: String(value.gesture.id || '').slice(0, 80),
          action: String(value.gesture.action || value.gesture.motion || 'pat').slice(0, 24),
          motion: String(value.gesture.motion || value.gesture.action || 'pat').slice(0, 24),
          durationMs: Math.max(5000, Math.min(10000, Number(value.gesture.durationMs) || 6000)),
          at: Math.max(0, Number(value.gesture.at) || 0),
        } : null;
        return {
          skin: optionSkin || skin,
          visitor,
          care,
          gesture,
          selfUserId: String(value.selfUserId || '').slice(0, 80),
          notifications: Math.max(0, Math.min(99, Number.parseInt(value.notifications, 10) || 0)),
        };
      } catch {
        return { skin: optionSkin, visitor: null, care: null, notifications: 0 };
      }
    };

    const restoreNativeSkin = () => {
      skinSequenceEpoch += 1;
      clearInterval(skinFrameTimer);
      clearTimeout(skinHoldTimer);
      skinPoseAnimation?.cancel?.();
      skinFrameTimer = null;
      skinHoldTimer = null;
      skinPoseAnimation = null;
      skinMotionKey = '';
      skinGestureKey = '';
      skinSpriteSignature = '';
      skinRestingLocked = false;
      skinRestSourceState = '';
      skinDragPointer = null;
      skinDragDirection = '';
      skinDragCandidate = '';
      skinDragCandidateCount = 0;
      if (skinnedNativeAvatar?.isConnected) skinnedNativeAvatar.style.opacity = skinnedNativeOpacity;
      skinnedNativeAvatar = null;
      skinnedNativeOpacity = '';
      document.getElementById(nativeSkinId)?.remove();
      document.querySelector('[data-testid="avatar-mascot-button"]')?.removeAttribute('data-ctm-native-pet-skin');
    };

    const nativeSkinMotion = (value) => {
      if (/blocked|error|failed/i.test(value)) return 'blocked';
      if (/sleep|rest/i.test(value)) return 'resting';
      if (/running-left/i.test(value)) return 'drag-left';
      if (/running-right/i.test(value)) return 'drag-right';
      if (/jump/i.test(value)) return 'jumping';
      if (/wav/i.test(value)) return 'waving';
      if (/wait/i.test(value)) return 'waiting';
      if (/think/i.test(value)) return 'thinking';
      if (/review/i.test(value)) return 'review';
      if (/running|working|active/i.test(value)) return 'working';
      if (/ready|complete|success/i.test(value)) return 'ready';
      return 'idle';
    };

    const stopNativeFallbackGesture = () => {
      clearTimeout(nativeFallbackHoldTimer);
      nativeFallbackHoldTimer = null;
      nativeFallbackAnimation?.cancel?.();
      nativeFallbackAnimation = null;
      nativeFallbackResting = false;
      if (nativeFallbackAvatar?.isConnected) {
        delete nativeFallbackAvatar.dataset.ctmNativePetNativeGesture;
        nativeFallbackAvatar.style.transformOrigin = '';
      }
      nativeFallbackAvatar = null;
      document.getElementById('ctm-native-pet-native-effect')?.remove();
    };

    const nativeFallbackFrames = (action) => {
      if (/rest/.test(action)) return [
        { transform: 'translateY(0) scale(1)', offset: 0 },
        { transform: 'translateY(2px) scale(1.02,.98)', offset: .22 },
        { transform: 'translateY(2px) scale(1.02,.98)', offset: 1 },
      ];
      if (/feed|review/.test(action)) return [
        { transform: 'translate(0,0) rotate(0deg) scale(1)', offset: 0 },
        { transform: 'translate(2px,1px) rotate(4deg) scale(.99,1.01)', offset: .22 },
        { transform: 'translate(2px,2px) rotate(4deg) scale(1.02,.97)', offset: .48 },
        { transform: 'translate(0,-2px) rotate(-2deg) scale(.99,1.02)', offset: .68 },
        { transform: 'translate(0,0) rotate(0deg) scale(1)', offset: 1 },
      ];
      if (/play|jump/.test(action)) return [
        { transform: 'translateY(0) rotate(0deg) scale(1)', offset: 0 },
        { transform: 'translateY(-7px) rotate(-4deg) scale(.98,1.03)', offset: .22 },
        { transform: 'translateY(1px) rotate(0deg) scale(1.03,.97)', offset: .38 },
        { transform: 'translateY(-5px) rotate(4deg) scale(.99,1.02)', offset: .58 },
        { transform: 'translateY(0) rotate(0deg) scale(1)', offset: .76 },
        { transform: 'translateY(0) rotate(0deg) scale(1)', offset: 1 },
      ];
      if (/think|wait/.test(action)) return [
        { transform: 'translate(0,0) rotate(0deg)', offset: 0 },
        { transform: 'translate(0,-2px) rotate(-5deg)', offset: .24 },
        { transform: 'translate(0,-2px) rotate(-5deg)', offset: .7 },
        { transform: 'translate(0,0) rotate(0deg)', offset: 1 },
      ];
      if (/pat/.test(action)) return [
        { transform: 'translateY(0) scale(1)', offset: 0 },
        { transform: 'translateY(3px) scale(1.05,.94)', offset: .28 },
        { transform: 'translateY(-2px) scale(.98,1.03)', offset: .48 },
        { transform: 'translateY(2px) scale(1.03,.97)', offset: .66 },
        { transform: 'translateY(0) scale(1)', offset: 1 },
      ];
      return [
        { transform: 'translateY(0) scale(1)', offset: 0 },
        { transform: 'translateY(-3px) scale(.99,1.02)', offset: .28 },
        { transform: 'translateY(0) scale(1.02,.98)', offset: .5 },
        { transform: 'translateY(-2px) scale(1,1.01)', offset: .7 },
        { transform: 'translateY(0) scale(1)', offset: 1 },
      ];
    };

    const playNativeFallbackGesture = (action, { durationMs = null, effectAction = action } = {}) => {
      const button = document.querySelector('[data-testid="avatar-mascot-button"]');
      const avatar = document.querySelector('[data-testid="codex-avatar"]');
      if (!button || !avatar) return false;
      stopNativeFallbackGesture();
      nativeFallbackAvatar = avatar;
      avatar.dataset.ctmNativePetNativeGesture = action;
      avatar.style.transformOrigin = '50% 82%';
      const resting = /rest/.test(action);
      const totalDuration = Math.max(5000, Math.min(10000, Number(durationMs) || (resting ? 10000 : 6000)));
      const frames = matchMedia('(prefers-reduced-motion: reduce)').matches
        ? [{ transform: 'none' }, { transform: 'none' }]
        : nativeFallbackFrames(action);
      nativeFallbackAnimation = avatar.animate(frames, {
        duration: totalDuration,
        easing: 'cubic-bezier(.2,.78,.22,1)',
        fill: resting ? 'forwards' : 'none',
      });
      const effect = document.createElement('span');
      effect.id = 'ctm-native-pet-native-effect';
      effect.textContent = /feed/.test(effectAction) ? '◉' : /clean/.test(effectAction) ? '◌' : /play|jump/.test(effectAction) ? '✦' : /rest/.test(effectAction) ? 'zZ' : /pat/.test(effectAction) ? '♡' : '•';
      Object.assign(effect.style, {
        position: 'absolute', zIndex: '40', right: '-7px', top: '-8px', color: '#73daca',
        pointerEvents: 'none', font: '800 13px system-ui, sans-serif', textShadow: '0 3px 9px rgba(0,0,0,.35)',
      });
      button.append(effect);
      effect.animate([
        { opacity: 0, transform: 'translateY(3px) scale(.8)', offset: 0 },
        { opacity: 1, transform: 'translateY(-3px) scale(1)', offset: .16 },
        { opacity: 1, transform: 'translateY(-3px) scale(1)', offset: .72 },
        { opacity: resting ? 1 : 0, transform: 'translateY(-8px) scale(.94)', offset: 1 },
      ], { duration: totalDuration, easing: 'ease-out', fill: resting ? 'forwards' : 'none' });
      if (resting) {
        nativeFallbackResting = true;
        return true;
      }
      nativeFallbackHoldTimer = setTimeout(stopNativeFallbackGesture, totalDuration);
      return true;
    };

    const setNativeSkinFrame = (frameIndex, source = 'unknown') => {
      if (!ownsBridgeDom()) return;
      const image = document.getElementById(nativeSkinId);
      const sprite = latestSidecar.skin?.sprite;
      if (!image || !sprite) return;
      const index = Math.max(0, Math.min(sprite.columns * sprite.rows - 1, Number.parseInt(frameIndex, 10) || 0));
      const column = index % sprite.columns;
      const row = Math.floor(index / sprite.columns);
      const x = sprite.columns > 1 ? column / (sprite.columns - 1) * 100 : 0;
      const y = sprite.rows > 1 ? row / (sprite.rows - 1) * 100 : 0;
      image.style.backgroundPosition = x + '% ' + y + '%';
      image.dataset.ctmNativePetFrame = String(index);
      image.dataset.ctmNativePetFrameSource = source;
    };

    const setNativeSkinFacing = (motion) => {
      if (!ownsBridgeDom()) return;
      const image = document.getElementById(nativeSkinId);
      if (!image) return;
      const direction = motion.startsWith('drag-') ? motion.slice(5) : '';
      image.style.transform = direction === 'left' ? 'scaleX(-1)' : 'none';
      image.style.transformOrigin = '50% 82%';
      if (direction) image.dataset.ctmNativePetDirection = direction;
      else delete image.dataset.ctmNativePetDirection;
    };

    const finishNativeSkinGesture = () => {
      if (!ownsBridgeDom()) return;
      skinPoseAnimation?.cancel?.();
      skinPoseAnimation = null;
      skinGestureKey = '';
      const image = document.getElementById(nativeSkinId);
      if (image) delete image.dataset.ctmNativePetGesture;
      syncNativeSkinMotion(true);
    };

    const poseAtlasFrame = (sprite, sequence, key) => {
      const idleFrame = sprite?.motions?.idle?.frames?.[0] ?? 0;
      if (key === 'idle') return idleFrame;
      if (key === 'resting') return sequence.frames[0];
      return sequence.frames.find((frame) => frame !== idleFrame) ?? sequence.frames[0];
    };

    const poseAtlasGestureFrames = (sprite, sequence, key) => {
      const idleFrame = sprite?.motions?.idle?.frames?.[0] ?? 0;
      const maxFrame = Math.max(0, sprite.columns * sprite.rows - 1);
      const frames = [];
      for (const raw of sequence.frames || []) {
        const frame = Math.max(0, Math.min(maxFrame, Number.parseInt(raw, 10) || 0));
        if (frames.at(-1) !== frame) frames.push(frame);
      }
      while (frames.length > 1 && frames.at(-1) === idleFrame) frames.pop();
      const actionFrame = poseAtlasFrame(sprite, sequence, key);
      if (!frames.length) frames.push(actionFrame);
      if (frames.length === 1 && frames[0] === idleFrame && actionFrame !== idleFrame) frames.push(actionFrame);
      return frames.slice(0, 12);
    };

    const isPoseAtlasSprite = (sprite) => Boolean(
      sprite && (
        sprite.kind === 'pose-atlas'
        || (sprite.columns === 4 && sprite.rows === 4 && sprite.motions?.resting?.frames?.[0] === 15)
      )
    );

    const playNativeSkinSequence = (key, { gesture = false, force = false, durationMs = null } = {}) => {
      if (!ownsBridgeDom()) return false;
      const image = document.getElementById(nativeSkinId);
      const sprite = latestSidecar.skin?.sprite;
      const sequence = sprite?.motions?.[key]
        || (key.startsWith('drag-') ? sprite?.motions?.working : null)
        || sprite?.motions?.idle;
      if (!image || !sprite || !sequence?.frames?.length) return false;
      if (!force && !gesture && key === skinMotionKey) return true;
      clearInterval(skinFrameTimer);
      clearTimeout(skinHoldTimer);
      skinPoseAnimation?.cancel?.();
      skinFrameTimer = null;
      skinHoldTimer = null;
      skinPoseAnimation = null;
      const sequenceEpoch = ++skinSequenceEpoch;
      skinMotionKey = key;
      setNativeSkinFacing(key);
      const gestureDuration = gesture
        ? Math.max(5000, Math.min(10000, Number(durationMs) || Number(sequence.duration) || 6000))
        : 0;
      const complete = () => {
        if (sequenceEpoch !== skinSequenceEpoch || !ownsBridgeDom()) return;
        skinFrameTimer = null;
        skinHoldTimer = null;
        if (gesture) finishNativeSkinGesture();
      };
      image.dataset.ctmNativePetSpriteKind = isPoseAtlasSprite(sprite) ? 'pose-atlas' : 'frames';
      if (isPoseAtlasSprite(sprite)) {
        const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const gestureFrames = gesture && !reducedMotion
          ? poseAtlasGestureFrames(sprite, sequence, key)
          : [poseAtlasFrame(sprite, sequence, key)];
        let cursor = 0;
        setNativeSkinFrame(gestureFrames[cursor], gesture ? 'pose-sequence:' + key : 'pose:' + key);
        if (gesture) {
          const transformFrames = reducedMotion
            ? [{ transform: 'none' }, { transform: 'none' }]
            : nativeFallbackFrames(key);
          skinPoseAnimation = image.animate(transformFrames, {
            duration: gestureDuration,
            easing: 'cubic-bezier(.2,.78,.22,1)',
            fill: 'none',
          });
          const gestureDeadline = performance.now() + gestureDuration;
          if (gestureFrames.length === 1) {
            skinHoldTimer = setTimeout(complete, gestureDuration);
            return true;
          }
          const frameDuration = Math.max(
            260,
            Math.min(700, Math.round(gestureDuration * .42 / Math.max(1, gestureFrames.length - 1))),
          );
          const frameTimer = setInterval(() => {
            if (sequenceEpoch !== skinSequenceEpoch || !ownsBridgeDom()) {
              clearInterval(frameTimer);
              if (skinFrameTimer === frameTimer) skinFrameTimer = null;
              return;
            }
            cursor += 1;
            setNativeSkinFrame(gestureFrames[cursor], 'pose-sequence:' + key);
            if (cursor < gestureFrames.length - 1) return;
            clearInterval(frameTimer);
            if (skinFrameTimer === frameTimer) skinFrameTimer = null;
            skinHoldTimer = setTimeout(complete, Math.max(0, gestureDeadline - performance.now()));
          }, frameDuration);
          skinFrameTimer = frameTimer;
        }
        return true;
      }
      let cursor = 0;
      setNativeSkinFrame(sequence.frames[cursor], 'sequence:' + key);
      const frameDuration = gesture
        ? Math.max(90, Math.round(gestureDuration * .58 / Math.max(1, sequence.frames.length - 1)))
        : Math.round(1000 / sequence.fps);
      const gestureDeadline = gesture ? performance.now() + gestureDuration : 0;
      if (sequence.frames.length === 1) {
        if (gesture) skinHoldTimer = setTimeout(complete, gestureDuration);
        return true;
      }
      const loop = gesture ? false : sequence.loop !== false;
      const frameTimer = setInterval(() => {
        if (sequenceEpoch !== skinSequenceEpoch || !ownsBridgeDom()) {
          clearInterval(frameTimer);
          if (skinFrameTimer === frameTimer) skinFrameTimer = null;
          return;
        }
        if (cursor < sequence.frames.length - 1) {
          cursor += 1;
          setNativeSkinFrame(sequence.frames[cursor], 'sequence:' + key);
          return;
        }
        if (loop) {
          cursor = 0;
          setNativeSkinFrame(sequence.frames[cursor], 'sequence:' + key);
          return;
        }
        clearInterval(frameTimer);
        if (skinFrameTimer === frameTimer) skinFrameTimer = null;
        const remaining = gesture ? Math.max(0, gestureDeadline - performance.now()) : sequence.hold || 0;
        skinHoldTimer = setTimeout(complete, remaining);
      }, frameDuration);
      skinFrameTimer = frameTimer;
      return true;
    };

    const syncNativeSkinMotion = (force = false) => {
      if (!ownsBridgeDom()) return;
      const image = document.getElementById(nativeSkinId);
      const avatar = document.querySelector('[data-testid="codex-avatar"]');
      if (!image || !avatar) return;
      const sourceState = avatar.dataset.avatarState || 'idle';
      const sourceMotion = nativeSkinMotion(sourceState);
      if (skinRestingLocked && sourceState !== skinRestSourceState) {
        if (sourceMotion === 'working' || sourceMotion === 'ready' || sourceMotion === 'blocked') {
          skinRestingLocked = false;
          skinRestSourceState = '';
          delete image.dataset.ctmNativePetResting;
        } else {
          skinRestSourceState = sourceState;
        }
      }
      const motion = skinDragDirection ? 'drag-' + skinDragDirection : skinRestingLocked ? 'resting' : sourceMotion;
      image.dataset.ctmNativePetMotion = motion;
      if (skinGestureKey) return;
      playNativeSkinSequence(motion, { force });
    };

    const playNativeSkinGesture = (action = 'pat', { durationMs = null, effectAction = action } = {}) => {
      if (!ownsBridgeDom()) return false;
      const image = document.getElementById(nativeSkinId);
      if (!image || !latestSidecar.skin?.sprite) return playNativeFallbackGesture(action, { durationMs, effectAction });
      stopNativeFallbackGesture();
      const avatar = document.querySelector('[data-testid="codex-avatar"]');
      const resting = action === 'rest' || action === 'resting';
      const motion = resting ? 'resting' : action;
      if (resting) {
        skinRestingLocked = true;
        skinRestSourceState = avatar?.dataset.avatarState || 'idle';
        skinGestureKey = '';
        delete image.dataset.ctmNativePetGesture;
        image.dataset.ctmNativePetResting = 'true';
        image.dataset.ctmNativePetMotion = 'resting';
        playNativeSkinSequence('resting', { force: true });
        return;
      }
      skinRestingLocked = false;
      skinRestSourceState = '';
      delete image.dataset.ctmNativePetResting;
      skinGestureKey = motion;
      image.dataset.ctmNativePetGesture = action;
      if (!playNativeSkinSequence(motion, { gesture: true, force: true, durationMs })) finishNativeSkinGesture();
    };

    const applyNativeSkin = (state) => {
      const button = document.querySelector('[data-testid="avatar-mascot-button"]');
      const avatar = document.querySelector('[data-testid="codex-avatar"]');
      if (!button || !avatar || !state.skin) {
        restoreNativeSkin();
        return;
      }
      stopNativeFallbackGesture();
      if (skinnedNativeAvatar !== avatar) {
        restoreNativeSkin();
        skinnedNativeAvatar = avatar;
        skinnedNativeOpacity = avatar.style.opacity;
      }
      avatar.style.opacity = '0';
      button.dataset.ctmNativePetSkin = state.skin.preset;
      let image = document.getElementById(nativeSkinId);
      if (!image) {
        image = document.createElement('span');
        image.id = nativeSkinId;
        image.dataset.ctmNativePetSkinOwner = bridgeOwner;
        image.setAttribute('aria-hidden', 'true');
        Object.assign(image.style, {
          position: 'absolute', inset: '0', zIndex: '20', width: '100%', height: '100%',
          display: 'block', backgroundRepeat: 'no-repeat', imageRendering: 'pixelated', pointerEvents: 'none',
          filter: 'drop-shadow(0 7px 10px rgba(0, 0, 0, 0.22))',
          transformOrigin: '50% 82%',
        });
        button.append(image);
      }
      image.title = state.skin.name;
      const sprite = state.skin.sprite;
      const signature = state.skin.preset + ':' + (sprite?.dataUrl?.length || 0) + ':' + (sprite?.columns || 1) + 'x' + (sprite?.rows || 1);
      if (sprite) {
        image.style.backgroundImage = 'url("' + sprite.dataUrl + '")';
        image.style.backgroundSize = (sprite.columns * 100) + '% ' + (sprite.rows * 100) + '%';
        image.style.backgroundColor = 'transparent';
      } else {
        image.style.backgroundImage = 'url("' + state.skin.imageDataUrl + '")';
        image.style.backgroundSize = 'contain';
        image.style.backgroundPosition = 'center';
      }
      const changed = signature !== skinSpriteSignature;
      skinSpriteSignature = signature;
      image.dataset.ctmNativePetAnimated = String(Boolean(sprite));
      syncNativeSkinMotion(changed);
    };

    const renderCareStatus = (state) => {
      if (!state.care) {
        careBadge.style.display = 'none';
        careBadge.textContent = '';
        return;
      }
      careBadge.textContent = 'Lv.' + state.care.level + ' · ' + state.care.summary;
      careBadge.title = '我的宠物 · 今日陪伴 '
        + Math.min(state.care.todayActions, state.care.dailyGoal) + '/' + state.care.dailyGoal;
    };

    const visitorSprite = () => {
      const visitor = latestSidecar.visitor;
      if (!visitor || !optionVisitorSkin?.sprite) return null;
      const samePreset = visitor.preset && visitor.preset === optionVisitorSkin.preset;
      const sameImage = visitor.imageDataUrl && visitor.imageDataUrl === optionVisitorSkin.imageDataUrl;
      return samePreset || sameImage ? optionVisitorSkin.sprite : null;
    };

    const stopVisitorSprite = () => {
      visitorSequenceEpoch += 1;
      clearInterval(visitorFrameTimer);
      clearTimeout(visitorFrameHoldTimer);
      visitorFrameTimer = null;
      visitorFrameHoldTimer = null;
      visitorMotionKey = '';
    };

    const setVisitorSpriteFrame = (frameIndex) => {
      if (!ownsBridgeDom()) return;
      const image = satellite.querySelector('[data-ctm-native-visitor-sprite]');
      const sprite = visitorSprite();
      if (!image || !sprite) return;
      const index = Math.max(0, Math.min(sprite.columns * sprite.rows - 1, Number.parseInt(frameIndex, 10) || 0));
      const column = index % sprite.columns;
      const row = Math.floor(index / sprite.columns);
      const x = sprite.columns > 1 ? column / (sprite.columns - 1) * 100 : 0;
      const y = sprite.rows > 1 ? row / (sprite.rows - 1) * 100 : 0;
      image.style.backgroundPosition = x + '% ' + y + '%';
      image.dataset.ctmNativeVisitorFrame = String(index);
    };

    const startVisitorIdle = () => {
      if (!ownsBridgeDom()) return false;
      stopVisitorSprite();
      const image = satellite.querySelector('[data-ctm-native-visitor-sprite]');
      const nativeAvatar = satellite.querySelector('[data-ctm-native-visitor-avatar]');
      const sprite = visitorSprite();
      visitorMotionKey = 'resting';
      if (image && sprite) {
        const sequence = sprite.motions?.resting || sprite.motions?.idle;
        if (sequence?.frames?.length) setVisitorSpriteFrame(sequence.frames[0]);
        image.dataset.ctmNativeVisitorMotion = 'resting';
        image.dataset.ctmNativeVisitorResting = 'true';
        return true;
      }
      if (nativeAvatar) {
        const source = document.querySelector('[data-testid="codex-avatar"]');
        if (source) nativeAvatar.style.backgroundPosition = getComputedStyle(source).backgroundPosition;
        nativeAvatar.dataset.ctmNativeVisitorMotion = 'resting';
        nativeAvatar.dataset.ctmNativeVisitorResting = 'true';
        nativeAvatar.dataset.ctmNativeVisitorFrame = 'locked';
        return true;
      }
      visitorMotionKey = '';
      return false;
    };

    const playVisitorSpriteSequence = (key, { gesture = false, force = false, durationMs = null } = {}) => {
      const image = satellite.querySelector('[data-ctm-native-visitor-sprite]');
      const nativeAvatar = satellite.querySelector('[data-ctm-native-visitor-avatar]');
      const sprite = visitorSprite();
      const sequence = sprite?.motions?.[key] || sprite?.motions?.idle;
      if ((!image || !sprite || !sequence?.frames?.length) && nativeAvatar) {
        if (!force && !gesture && visitorMotionKey === key) return true;
        stopVisitorSprite();
        const sequenceEpoch = visitorSequenceEpoch;
        visitorMotionKey = key;
        nativeAvatar.dataset.ctmNativeVisitorMotion = key;
        delete nativeAvatar.dataset.ctmNativeVisitorResting;
        nativeAvatar.dataset.ctmNativeVisitorFrame = 'locked-action';
        const totalDuration = gesture
          ? Math.max(5000, Math.min(10000, Number(durationMs) || 6000))
          : 0;
        if (gesture) visitorFrameHoldTimer = setTimeout(() => {
          if (sequenceEpoch === visitorSequenceEpoch && ownsBridgeDom()) startVisitorIdle();
        }, totalDuration);
        return true;
      }
      if (!image || !sprite || !sequence?.frames?.length) return false;
      if (!force && !gesture && visitorMotionKey === key) return true;
      stopVisitorSprite();
      const sequenceEpoch = visitorSequenceEpoch;
      visitorMotionKey = key;
      image.dataset.ctmNativeVisitorMotion = key;
      delete image.dataset.ctmNativeVisitorResting;
      const totalDuration = gesture
        ? Math.max(5000, Math.min(10000, Number(durationMs) || Number(sequence.duration) || 6000))
        : 0;
      image.dataset.ctmNativeVisitorSpriteKind = isPoseAtlasSprite(sprite) ? 'pose-atlas' : 'frames';
      if (isPoseAtlasSprite(sprite)) {
        const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const gestureFrames = gesture && !reducedMotion
          ? poseAtlasGestureFrames(sprite, sequence, key)
          : [poseAtlasFrame(sprite, sequence, key)];
        let cursor = 0;
        setVisitorSpriteFrame(gestureFrames[cursor]);
        if (gesture && gestureFrames.length > 1) {
          const deadline = performance.now() + totalDuration;
          const frameDuration = Math.max(
            260,
            Math.min(700, Math.round(totalDuration * .42 / Math.max(1, gestureFrames.length - 1))),
          );
          const frameTimer = setInterval(() => {
            if (sequenceEpoch !== visitorSequenceEpoch || !ownsBridgeDom()) {
              clearInterval(frameTimer);
              if (visitorFrameTimer === frameTimer) visitorFrameTimer = null;
              return;
            }
            cursor += 1;
            setVisitorSpriteFrame(gestureFrames[cursor]);
            if (cursor < gestureFrames.length - 1) return;
            clearInterval(frameTimer);
            if (visitorFrameTimer === frameTimer) visitorFrameTimer = null;
            visitorFrameHoldTimer = setTimeout(() => {
              if (sequenceEpoch === visitorSequenceEpoch && ownsBridgeDom()) startVisitorIdle();
            }, Math.max(0, deadline - performance.now()));
          }, frameDuration);
          visitorFrameTimer = frameTimer;
        } else if (gesture) {
          visitorFrameHoldTimer = setTimeout(() => {
            if (sequenceEpoch === visitorSequenceEpoch && ownsBridgeDom()) startVisitorIdle();
          }, totalDuration);
        }
        return true;
      }
      let cursor = 0;
      setVisitorSpriteFrame(sequence.frames[cursor]);
      const frameDuration = gesture
        ? Math.max(90, Math.round(totalDuration * .58 / Math.max(1, sequence.frames.length - 1)))
        : Math.round(1000 / Math.max(1, Number(sequence.fps) || 4));
      const deadline = gesture ? performance.now() + totalDuration : 0;
      const complete = () => {
        if (sequenceEpoch !== visitorSequenceEpoch || !ownsBridgeDom()) return;
        visitorFrameTimer = null;
        visitorFrameHoldTimer = null;
        if (gesture) startVisitorIdle();
      };
      if (sequence.frames.length === 1) {
        if (gesture) visitorFrameHoldTimer = setTimeout(complete, totalDuration);
        return true;
      }
      const loop = !gesture && sequence.loop !== false;
      const frameTimer = setInterval(() => {
        if (sequenceEpoch !== visitorSequenceEpoch || !ownsBridgeDom()) {
          clearInterval(frameTimer);
          if (visitorFrameTimer === frameTimer) visitorFrameTimer = null;
          return;
        }
        if (cursor < sequence.frames.length - 1) {
          cursor += 1;
          setVisitorSpriteFrame(sequence.frames[cursor]);
          return;
        }
        if (loop) {
          cursor = 0;
          setVisitorSpriteFrame(sequence.frames[cursor]);
          return;
        }
        clearInterval(frameTimer);
        if (visitorFrameTimer === frameTimer) visitorFrameTimer = null;
        const remaining = gesture ? Math.max(0, deadline - performance.now()) : Number(sequence.hold) || 0;
        visitorFrameHoldTimer = setTimeout(complete, remaining);
      }, frameDuration);
      visitorFrameTimer = frameTimer;
      return true;
    };

    const renderSidecar = (state) => {
      const signature = JSON.stringify({
        name: state.visitor?.name || '',
        preset: state.visitor?.preset || '',
        speech: state.visitor?.speech || '',
        image: state.visitor?.imageDataUrl || '',
        nativeAsset: Boolean(state.visitor?.nativeAsset),
        direction: state.visitor?.direction || '',
        interactions: state.visitor?.interactions || 0,
        interactionAction: state.visitor?.lastInteraction?.action || '',
        interactionBy: state.visitor?.lastInteraction?.byUserId || '',
        interactionAt: state.visitor?.lastInteraction?.at || '',
        selfUserId: state.selfUserId || '',
        visitId: state.visitor?.visitId || '',
        care: state.care || null,
        notifications: state.notifications,
        marker: options.showMarker,
      });
      if (signature === renderedSignature) return;
      renderedSignature = signature;
      if (activeInteraction) cancelActiveInteraction({ resumeVisitor: false });
      stopVisitorSprite();
      satellite.replaceChildren();
      renderCareStatus(state);
      if (state.visitor) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.ctmNativeVisitor = 'true';
        button.setAttribute('aria-label', '与' + state.visitor.name + '互动');
        Object.assign(button.style, {
          position: 'relative', display: 'grid', placeItems: 'end center', width: '88px', height: '92px', padding: '0',
          border: '0', borderRadius: '0', color: '#eef2f5', background: 'transparent', boxShadow: 'none',
          backdropFilter: 'none', pointerEvents: 'auto', cursor: 'pointer', font: '600 11px system-ui, sans-serif',
        });
        const animatedVisitor = optionVisitorSkin?.sprite
          && (state.visitor.preset === optionVisitorSkin.preset
            || state.visitor.imageDataUrl === optionVisitorSkin.imageDataUrl);
        if (animatedVisitor) {
          const image = document.createElement('span');
          image.dataset.ctmNativeVisitorSprite = 'true';
          image.setAttribute('role', 'img');
          image.setAttribute('aria-label', state.visitor.name);
          Object.assign(image.style, {
            display: 'block', width: '88px', height: '88px', backgroundImage: 'url("' + optionVisitorSkin.sprite.dataUrl + '")',
            backgroundSize: (optionVisitorSkin.sprite.columns * 100) + '% ' + (optionVisitorSkin.sprite.rows * 100) + '%',
            backgroundRepeat: 'no-repeat', backgroundColor: 'transparent', imageRendering: 'pixelated',
            pointerEvents: 'none', filter: 'drop-shadow(0 7px 10px rgba(0, 0, 0, 0.18))',
            transformOrigin: '50% 82%',
          });
          button.append(image);
        } else if (state.visitor.imageDataUrl) {
          const image = document.createElement('img');
          image.src = state.visitor.imageDataUrl;
          image.alt = state.visitor.name;
          image.draggable = false;
          Object.assign(image.style, { width: '88px', height: '88px', objectFit: 'contain', imageRendering: 'pixelated', pointerEvents: 'none' });
          button.append(image);
        } else if (state.visitor.nativeAsset) {
          const avatar = document.createElement('span');
          avatar.dataset.ctmNativeVisitorAvatar = 'true';
          avatar.setAttribute('role', 'img');
          avatar.setAttribute('aria-label', state.visitor.name);
          Object.assign(avatar.style, {
            display: 'block', width: '88px', height: '88px', flex: '0 0 88px',
            backgroundRepeat: 'no-repeat', pointerEvents: 'none',
          });
          button.append(avatar);
        } else {
          const avatar = document.createElement('span');
          avatar.textContent = state.visitor.name.slice(0, 1).toUpperCase();
          Object.assign(avatar.style, {
            display: 'grid', placeItems: 'center', width: '72px', height: '72px', borderRadius: '20px',
            color: '#12151a', background: 'linear-gradient(135deg, #73daca, #8aa7ff)', fontSize: '24px', fontWeight: '800',
          });
          button.append(avatar);
        }
        button.title = state.visitor.name + ' · ' + state.visitor.speech;
        button.addEventListener('click', () => {
          localStorage.setItem(sidecarCommandKey, JSON.stringify({
            id: crypto.randomUUID?.() || String(Date.now()),
            action: 'interact',
            interactionAction: '打招呼',
            visitId: state.visitor.visitId,
            at: Date.now(),
          }));
        });
        button.style.justifySelf = 'end';
        satellite.append(button);
        if (animatedVisitor || state.visitor.nativeAsset) startVisitorIdle();
      }
      if (state.notifications > 0 || options.showMarker) {
        const badge = document.createElement('span');
        badge.dataset.ctmNativePetBadge = 'true';
        badge.textContent = state.notifications > 0 ? String(state.notifications) : '';
        Object.assign(badge.style, {
          position: 'absolute', top: '-3px', right: '-3px', display: 'grid', placeItems: 'center',
          minWidth: '14px', height: '14px', padding: state.notifications > 0 ? '0 3px' : '0', borderRadius: '999px',
          border: '2px solid rgba(11, 18, 24, 0.72)', color: '#12151a', background: '#73daca',
          boxSizing: 'border-box', font: '800 8px system-ui, sans-serif', pointerEvents: 'none',
        });
        satellite.append(badge);
      }
    };

    const syncNativeVisitorAvatar = () => {
      const target = satellite.querySelector('[data-ctm-native-visitor-avatar]');
      const source = document.querySelector('[data-testid="codex-avatar"]');
      if (source !== observedNativeAvatar) {
        nativeAvatarObserver?.disconnect();
        observedNativeAvatar = source;
        nativeAvatarObserver = source ? new MutationObserver(schedule) : null;
        nativeAvatarObserver?.observe(source, { attributes: true, attributeFilter: ['data-avatar-state'] });
      }
      if (!target || !source) return;
      const style = getComputedStyle(source);
      target.style.backgroundImage = style.backgroundImage;
      target.style.backgroundSize = style.backgroundSize;
      if (!visitorMotionKey) target.style.backgroundPosition = style.backgroundPosition;
      target.style.backgroundRepeat = style.backgroundRepeat;
      target.style.imageRendering = style.imageRendering;
    };

    const writeCommand = (action, data = {}) => {
      localStorage.setItem(sidecarCommandKey, JSON.stringify({
        id: crypto.randomUUID?.() || String(Date.now()), action, ...data, at: Date.now(),
      }));
    };

    const effectForAction = (action) => {
      if (/合影/.test(action)) return '◇';
      if (/递零食|喂/.test(action)) return '◉';
      if (/追逐/.test(action)) return '≫';
      if (/拥抱/.test(action)) return '♥';
      if (/击掌/.test(action)) return '✦';
      if (/玩/.test(action)) return '♪';
      if (/摸/.test(action)) return '♡';
      return '•ᴗ•';
    };

    const durationForAction = (action) => {
      if (/休息|resting/.test(action)) return 10000;
      if (/追逐/.test(action)) return 8500;
      if (/一起玩|玩耍|play/.test(action)) return 8000;
      if (/想|思考|thinking/.test(action)) return 8000;
      if (/拥抱/.test(action)) return 7500;
      if (/喂|递零食|feed|合影/.test(action)) return 7000;
      if (/摸|pat/.test(action)) return 6500;
      if (/击掌/.test(action)) return 6000;
      if (/打招呼/.test(action)) return 5500;
      if (/挥|庆祝|waving|ready/.test(action)) return 6000;
      return 5000;
    };

    const interactionPlan = (action, towardVisitor) => {
      const d = towardVisitor;
      const frame = (transform, offset) => ({ transform, offset });
      const base = {
        action,
        duration: durationForAction(action),
        contactAt: 0.44,
        effect: effectForAction(action),
        effectColor: /拥抱|摸/.test(action) ? '#ff8fb3' : '#73daca',
        nativeMotion: 'waving',
        visitorMotion: 'waving',
        ownLine: '嗨，来一起待会儿吧',
        visitorLine: '好呀，很高兴见到你',
      };
      if (/击掌/.test(action)) {
        return {
          ...base,
          nativeMotion: 'ready', visitorMotion: 'ready', ownLine: '准备——', visitorLine: '击掌！',
          nativeFrames: [
            frame('translate(0,0) scale(1)', 0),
            frame('translate(' + (d * 9) + 'px,-2px) scale(1.02)', .18),
            frame('translate(' + (d * 17) + 'px,-8px) rotate(' + (d * -4) + 'deg) scale(1.08)', .42),
            frame('translate(' + (d * 13) + 'px,2px) scale(.98)', .52),
            frame('translate(' + (d * 9) + 'px,0) scale(1.02)', .72),
            frame('translate(' + (d * 5) + 'px,0) scale(1)', .84),
            frame('translate(0,0) scale(1)', 1),
          ],
          visitorFrames: [
            frame('translate(0,0) scale(1)', 0),
            frame('translate(0,0) scale(1)', .18),
            frame('translate(' + (d * -17) + 'px,-8px) rotate(' + (d * 4) + 'deg) scale(1.08)', .42),
            frame('translate(' + (d * -13) + 'px,2px) scale(.98)', .52),
            frame('translate(' + (d * -9) + 'px,0) scale(1.02)', .72),
            frame('translate(' + (d * -5) + 'px,0) scale(1)', .84),
            frame('translate(0,0) scale(1)', 1),
          ],
        };
      }
      if (/拥抱/.test(action)) {
        return {
          ...base,
          contactAt: .38, nativeMotion: 'pat', visitorMotion: 'pat',
          ownLine: '欢迎你来', visitorLine: '这里很安心',
          nativeFrames: [
            frame('translate(0,0) scale(1)', 0),
            frame('translate(' + (d * 10) + 'px,0) scale(1.02)', .18),
            frame('translate(' + (d * 23) + 'px,1px) rotate(' + (d * -3) + 'deg) scale(1.06,.97)', .38),
            frame('translate(' + (d * 22) + 'px,2px) scale(1.04,.98)', .7),
            frame('translate(' + (d * 10) + 'px,0) scale(1.01)', .84),
            frame('translate(0,0) scale(1)', 1),
          ],
          visitorFrames: [
            frame('translate(0,0) scale(1)', 0),
            frame('translate(' + (d * -7) + 'px,0) scale(1.01)', .18),
            frame('translate(' + (d * -23) + 'px,1px) rotate(' + (d * 3) + 'deg) scale(1.06,.97)', .38),
            frame('translate(' + (d * -22) + 'px,2px) scale(1.04,.98)', .7),
            frame('translate(' + (d * -10) + 'px,0) scale(1.01)', .84),
            frame('translate(0,0) scale(1)', 1),
          ],
        };
      }
      if (/摸/.test(action)) {
        return {
          ...base,
          contactAt: .4, nativeMotion: 'pat', visitorMotion: 'pat',
          ownLine: '轻轻摸摸', visitorLine: '舒服～',
          nativeFrames: [
            frame('translate(0,0) rotate(0deg)', 0),
            frame('translate(' + (d * 9) + 'px,0) rotate(0deg)', .18),
            frame('translate(' + (d * 16) + 'px,-3px) rotate(' + (d * -7) + 'deg)', .4),
            frame('translate(' + (d * 14) + 'px,0) rotate(' + (d * 3) + 'deg)', .56),
            frame('translate(' + (d * 16) + 'px,-2px) rotate(' + (d * -5) + 'deg)', .7),
            frame('translate(' + (d * 7) + 'px,0) rotate(0deg)', .84),
            frame('translate(0,0) rotate(0deg)', 1),
          ],
          visitorFrames: [
            frame('translate(0,0) scale(1)', 0),
            frame('translate(' + (d * -3) + 'px,0) scale(1)', .3),
            frame('translate(' + (d * -8) + 'px,3px) scale(1.06,.93)', .45),
            frame('translate(' + (d * -8) + 'px,-3px) scale(.98,1.05)', .58),
            frame('translate(' + (d * -8) + 'px,2px) scale(1.04,.96)', .7),
            frame('translate(' + (d * -4) + 'px,0) scale(1)', .84),
            frame('translate(0,0) scale(1)', 1),
          ],
        };
      }
      if (/递零食|喂/.test(action)) {
        return {
          ...base,
          contactAt: .42, nativeMotion: 'feed', visitorMotion: 'feed',
          ownLine: '给你带了零食', visitorLine: '谢谢，我开动啦',
          nativeFrames: [
            frame('translate(0,0) scale(1)', 0),
            frame('translate(' + (d * 10) + 'px,0) scale(1.02)', .2),
            frame('translate(' + (d * 18) + 'px,2px) rotate(' + (d * -4) + 'deg) scale(1.04)', .42),
            frame('translate(' + (d * 17) + 'px,2px) scale(1.02)', .68),
            frame('translate(' + (d * 8) + 'px,0) scale(1)', .84),
            frame('translate(0,0) scale(1)', 1),
          ],
          visitorFrames: [
            frame('translate(0,0) scale(1)', 0),
            frame('translate(' + (d * -4) + 'px,0) scale(1)', .2),
            frame('translate(' + (d * -14) + 'px,-4px) scale(1.04)', .42),
            frame('translate(' + (d * -14) + 'px,2px) scale(1.07,.94)', .52),
            frame('translate(' + (d * -14) + 'px,-3px) scale(.99,1.04)', .64),
            frame('translate(' + (d * -7) + 'px,0) scale(1)', .84),
            frame('translate(0,0) scale(1)', 1),
          ],
        };
      }
      if (/合影/.test(action)) {
        return {
          ...base,
          contactAt: .58, nativeMotion: 'ready', visitorMotion: 'ready',
          ownLine: '靠近一点', visitorLine: '看镜头！',
          nativeFrames: [
            frame('translate(0,0) scale(1)', 0),
            frame('translate(' + (d * 8) + 'px,0) scale(1.01)', .22),
            frame('translate(' + (d * 15) + 'px,0) scale(1.04)', .4),
            frame('translate(' + (d * 15) + 'px,-2px) scale(1.04)', .76),
            frame('translate(' + (d * 6) + 'px,0) scale(1)', .86),
            frame('translate(0,0) scale(1)', 1),
          ],
          visitorFrames: [
            frame('translate(0,0) scale(1)', 0),
            frame('translate(' + (d * -7) + 'px,0) scale(1.01)', .22),
            frame('translate(' + (d * -15) + 'px,0) scale(1.04)', .4),
            frame('translate(' + (d * -15) + 'px,-2px) scale(1.04)', .76),
            frame('translate(' + (d * -6) + 'px,0) scale(1)', .86),
            frame('translate(0,0) scale(1)', 1),
          ],
        };
      }
      if (/追逐/.test(action)) {
        return {
          ...base,
          contactAt: .62, nativeMotion: 'play', visitorMotion: 'play',
          ownLine: '来追我呀', visitorLine: '抓到你了',
          nativeFrames: [
            frame('translate(0,0) scale(1)', 0),
            frame('translate(' + (d * 8) + 'px,-3px) scale(1.02)', .16),
            frame('translate(' + (d * -5) + 'px,-7px) scale(1.04)', .34),
            frame('translate(' + (d * 13) + 'px,0) scale(1.02)', .52),
            frame('translate(' + (d * 4) + 'px,-6px) scale(1.04)', .7),
            frame('translate(' + (d * 6) + 'px,0) scale(1)', .84),
            frame('translate(0,0) scale(1)', 1),
          ],
          visitorFrames: [
            frame('translate(0,0) scale(1)', 0),
            frame('translate(' + (d * -3) + 'px,0) scale(1)', .16),
            frame('translate(' + (d * -13) + 'px,-5px) scale(1.03)', .36),
            frame('translate(' + (d * 4) + 'px,-7px) scale(1.04)', .54),
            frame('translate(' + (d * -12) + 'px,0) scale(1.03)', .7),
            frame('translate(' + (d * -5) + 'px,0) scale(1)', .84),
            frame('translate(0,0) scale(1)', 1),
          ],
        };
      }
      if (/一起玩|玩耍/.test(action)) {
        return {
          ...base,
          contactAt: .48, nativeMotion: 'play', visitorMotion: 'play',
          ownLine: '来玩一会儿', visitorLine: '轮到我啦',
          nativeFrames: [
            frame('translate(0,0) rotate(0deg)', 0),
            frame('translate(' + (d * 8) + 'px,0) rotate(0deg)', .16),
            frame('translate(' + (d * 11) + 'px,-9px) rotate(' + (d * -5) + 'deg)', .34),
            frame('translate(' + (d * 11) + 'px,0) rotate(0deg)', .48),
            frame('translate(' + (d * 8) + 'px,-7px) rotate(' + (d * 4) + 'deg)', .66),
            frame('translate(' + (d * 6) + 'px,0) rotate(0deg)', .84),
            frame('translate(0,0) rotate(0deg)', 1),
          ],
          visitorFrames: [
            frame('translate(0,0) rotate(0deg)', 0),
            frame('translate(' + (d * -5) + 'px,0) rotate(0deg)', .16),
            frame('translate(' + (d * -7) + 'px,0) rotate(0deg)', .34),
            frame('translate(' + (d * -10) + 'px,-8px) rotate(' + (d * 5) + 'deg)', .5),
            frame('translate(' + (d * -9) + 'px,0) rotate(0deg)', .66),
            frame('translate(' + (d * -5) + 'px,0) rotate(0deg)', .84),
            frame('translate(0,0) rotate(0deg)', 1),
          ],
        };
      }
      return {
        ...base,
        nativeFrames: [
          frame('translate(0,0) rotate(0deg)', 0),
          frame('translate(' + (d * 7) + 'px,0) rotate(0deg)', .18),
          frame('translate(' + (d * 10) + 'px,-3px) rotate(' + (d * -5) + 'deg)', .34),
          frame('translate(' + (d * 10) + 'px,0) rotate(' + (d * 4) + 'deg)', .5),
          frame('translate(' + (d * 8) + 'px,-2px) rotate(' + (d * -3) + 'deg)', .7),
          frame('translate(' + (d * 4) + 'px,0) rotate(0deg)', .84),
          frame('translate(0,0) rotate(0deg)', 1),
        ],
        visitorFrames: [
          frame('translate(0,0) rotate(0deg)', 0),
          frame('translate(0,0) rotate(0deg)', .18),
          frame('translate(' + (d * -4) + 'px,0) rotate(0deg)', .34),
          frame('translate(' + (d * -8) + 'px,-3px) rotate(' + (d * 5) + 'deg)', .52),
          frame('translate(' + (d * -8) + 'px,0) rotate(' + (d * -4) + 'deg)', .7),
          frame('translate(' + (d * -4) + 'px,0) rotate(0deg)', .84),
          frame('translate(0,0) rotate(0deg)', 1),
        ],
      };
    };

    const mirrorInteractionFrames = (frames) => frames.map((frame) => ({
      ...frame,
      transform: String(frame.transform || '')
        .replace(/translate\\((-?\\d+(?:\\.\\d+)?)px/g, (_match, value) => 'translate(' + (-Number(value)) + 'px')
        .replace(/rotate\\((-?\\d+(?:\\.\\d+)?)deg/g, (_match, value) => 'rotate(' + (-Number(value)) + 'deg'),
    }));

    const cancelActiveInteraction = ({ resumeVisitor = true } = {}) => {
      if (activeInteraction) {
        for (const timer of activeInteraction.timers) clearTimeout(timer);
        for (const animation of activeInteraction.animations) animation?.cancel?.();
        for (const node of activeInteraction.nodes) node?.remove?.();
        activeInteraction = null;
      }
      delete satellite.dataset.ctmInteractionAction;
      delete satellite.dataset.ctmInteractionPhase;
      delete satellite.dataset.ctmInteractionRole;
      if (resumeVisitor) startVisitorIdle();
    };

    const addInteractionTimer = (controller, callback, delay) => {
      const timer = setTimeout(() => {
        if (activeInteraction !== controller) return;
        callback();
      }, Math.max(0, delay));
      controller.timers.push(timer);
      return timer;
    };

    const showInteractionEffect = (controller, plan, nativeRect, visitorRect) => {
      if (activeInteraction !== controller) return;
      const centerX = ((nativeRect.left + nativeRect.width / 2) + (visitorRect.left + visitorRect.width / 2)) / 2;
      const centerY = Math.min(nativeRect.top, visitorRect.top) + 17;
      const count = /合影/.test(plan.action) ? 1 : 5;
      for (let index = 0; index < count; index += 1) {
        const effect = document.createElement('span');
        effect.dataset.ctmNativeInteractionEffect = 'true';
        effect.textContent = plan.effect;
        Object.assign(effect.style, {
          position: 'fixed', zIndex: '2147483647', left: (centerX - 8) + 'px', top: (centerY - 8) + 'px',
          color: plan.effectColor, pointerEvents: 'none', font: '800 18px system-ui, sans-serif',
          textShadow: '0 4px 14px rgba(0,0,0,.35)',
        });
        document.body.append(effect);
        controller.nodes.push(effect);
        const angle = count === 1 ? 0 : (-110 + index * 55) * Math.PI / 180;
        const distance = count === 1 ? 5 : 22 + index % 2 * 8;
        const animation = effect.animate([
          { opacity: 0, transform: 'translate(0,8px) scale(.55)' },
          { opacity: 1, transform: 'translate(0,0) scale(1.15)', offset: .28 },
          { opacity: 0, transform: 'translate(' + (Math.cos(angle) * distance) + 'px,' + (Math.sin(angle) * distance - 12) + 'px) scale(.78)' },
        ], { duration: /合影/.test(plan.action) ? 520 : 1100, easing: 'cubic-bezier(.2,.8,.25,1)' });
        controller.animations.push(animation);
      }
    };

    const playSidecarGesture = (state) => {
      const gesture = state.gesture;
      if (!gesture?.id || gesture.id === playedGesture) return;
      playedGesture = gesture.id;
      if (!gesture.at || Date.now() - gesture.at > 12000) return;
      const motion = gesture.motion === 'clean' ? 'ready' : gesture.motion;
      playNativeSkinGesture(motion, { durationMs: gesture.durationMs, effectAction: gesture.action });
    };

    const playSyncedInteraction = (state) => {
      const interaction = state.visitor?.lastInteraction;
      if (!state.visitor || !interaction?.at) return;
      const signature = state.visitor.visitId + ':' + interaction.at + ':' + interaction.action;
      if (signature === playedInteraction) return;
      playedInteraction = signature;
      const interactionTime = Date.parse(interaction.at);
      if (Number.isFinite(interactionTime) && Date.now() - interactionTime > 20000) return;
      const action = interaction.action || '打招呼';
      const nativePet = document.querySelector('[data-testid="avatar-mascot-button"]');
      const visitor = satellite.querySelector('[data-ctm-native-visitor]');
      if (!nativePet || !visitor || typeof nativePet.animate !== 'function') return;
      cancelActiveInteraction({ resumeVisitor: false });
      const nativeRect = nativePet.getBoundingClientRect();
      const visitorRect = visitor.getBoundingClientRect();
      const towardVisitor = visitorRect.left + visitorRect.width / 2 < nativeRect.left + nativeRect.width / 2 ? -1 : 1;
      const plan = interactionPlan(action, towardVisitor);
      const initiatedByMe = !interaction.byUserId || !state.selfUserId || interaction.byUserId === state.selfUserId;
      const controller = { signature, action, initiatedByMe, animations: [], timers: [], nodes: [] };
      activeInteraction = controller;
      satellite.dataset.ctmInteractionAction = action;
      satellite.dataset.ctmInteractionPhase = 'approach';
      satellite.dataset.ctmInteractionRole = initiatedByMe ? 'initiator' : 'responder';

      const dialogue = document.createElement('div');
      dialogue.dataset.ctmNativeInteractionDialogue = 'true';
      dialogue.dataset.ctmSpeaker = initiatedByMe ? 'mine' : 'visitor';
      dialogue.textContent = plan.ownLine;
      const combinedCenter = (Math.min(nativeRect.left, visitorRect.left) + Math.max(nativeRect.right, visitorRect.right)) / 2;
      const dialogueWidth = 176;
      const preferredTop = Math.min(nativeRect.top, visitorRect.top) - 42;
      Object.assign(dialogue.style, {
        position: 'fixed', zIndex: '2147483647',
        left: Math.max(8, Math.min(window.innerWidth - dialogueWidth - 8, combinedCenter - dialogueWidth / 2)) + 'px',
        top: (preferredTop >= 8 ? preferredTop : Math.max(nativeRect.bottom, visitorRect.bottom) + 8) + 'px',
        width: dialogueWidth + 'px', minHeight: '30px', padding: '7px 10px', boxSizing: 'border-box',
        border: '1px solid rgba(115,218,202,.28)', borderRadius: '11px', color: '#eef2f5',
        background: 'rgba(18,21,26,.9)', boxShadow: '0 8px 24px rgba(0,0,0,.24)',
        backdropFilter: 'blur(14px)', pointerEvents: 'none', textAlign: 'center',
        font: '650 11px/1.35 system-ui, sans-serif',
      });
      document.body.append(dialogue);
      controller.nodes.push(dialogue);

      const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const roleNativeFrames = initiatedByMe ? plan.nativeFrames : mirrorInteractionFrames(plan.visitorFrames);
      const roleVisitorFrames = initiatedByMe ? plan.visitorFrames : mirrorInteractionFrames(plan.nativeFrames);
      const nativeFrames = reducedMotion
        ? [{ transform: 'none', opacity: 1 }, { transform: 'none', opacity: 1 }]
        : roleNativeFrames;
      const visitorFrames = reducedMotion
        ? [{ transform: 'none', opacity: 1 }, { transform: 'none', opacity: 1 }]
        : roleVisitorFrames;
      controller.animations.push(nativePet.animate(nativeFrames, {
        duration: plan.duration, easing: 'cubic-bezier(.2,.78,.22,1)', fill: 'none',
      }));
      controller.animations.push(visitor.animate(visitorFrames, {
        duration: plan.duration, easing: 'cubic-bezier(.2,.78,.22,1)', fill: 'none',
      }));

      const playMine = () => playNativeSkinGesture(
        initiatedByMe ? plan.nativeMotion : plan.visitorMotion,
        { durationMs: Math.max(5000, initiatedByMe ? plan.duration : plan.duration * .76), effectAction: action },
      );
      const playVisitor = () => {
        playVisitorSpriteSequence(initiatedByMe ? plan.visitorMotion : plan.nativeMotion, {
          gesture: true,
          force: true,
          durationMs: Math.max(5000, initiatedByMe ? plan.duration * .76 : plan.duration),
        });
      };
      if (initiatedByMe) {
        playMine();
        addInteractionTimer(controller, playVisitor, plan.duration * .18);
      } else {
        playVisitor();
        addInteractionTimer(controller, playMine, plan.duration * .18);
      }

      const setPhase = (phase, speaker = null, message = null) => {
        if (activeInteraction !== controller) return;
        satellite.dataset.ctmInteractionPhase = phase;
        if (speaker) dialogue.dataset.ctmSpeaker = speaker;
        if (message) dialogue.textContent = message;
      };
      addInteractionTimer(controller, () => setPhase('initiate'), plan.duration * .2);
      addInteractionTimer(controller, () => {
        const reply = initiatedByMe && /打招呼/.test(action) && state.visitor.speech
          ? state.visitor.speech : plan.visitorLine;
        setPhase('respond', initiatedByMe ? 'visitor' : 'mine', reply);
      }, plan.duration * .45);
      addInteractionTimer(controller, () => setPhase('hold'), plan.duration * .68);
      addInteractionTimer(controller, () => setPhase('return', 'both', '一起待会儿吧'), plan.duration * .84);
      addInteractionTimer(controller, () => showInteractionEffect(controller, plan, nativeRect, visitorRect), plan.duration * plan.contactAt);
      addInteractionTimer(controller, () => cancelActiveInteraction(), plan.duration + 80);
    };

    const closeContextMenu = () => {
      for (const animation of contextMenu.getAnimations()) animation.cancel();
      contextMenu.style.display = 'none';
      contextMenu.replaceChildren();
    };
    const runContextCommand = (command, data = {}) => {
      if (command === 'motion') {
        const motion = data.motion || 'waving';
        playNativeSkinGesture(motion, { durationMs: durationForAction(motion) });
        return;
      }
      writeCommand(command, data);
    };
    const contextAction = (label, command, data = {}) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('role', 'menuitem');
      button.textContent = command === 'submenu'
        ? (data.back ? '‹  ' + label : label + '  ›')
        : label;
      Object.assign(button.style, {
        display: 'block', width: '100%', minHeight: '30px', padding: '7px 10px',
        border: '0', borderRadius: '8px', color: 'inherit', background: 'transparent',
        textAlign: 'left', cursor: 'pointer', font: 'inherit',
      });
      button.addEventListener('pointerenter', () => { button.style.background = 'rgba(115, 218, 202, 0.12)'; });
      button.addEventListener('pointerleave', () => { button.style.background = 'transparent'; });
      button.addEventListener('click', () => {
        if (command === 'submenu') {
          data.render?.();
          return;
        }
        runContextCommand(command, data);
        closeContextMenu();
      });
      return button;
    };

    const contextHeading = (label) => {
      const heading = document.createElement('div');
      heading.textContent = label;
      Object.assign(heading.style, {
        padding: '6px 10px 7px', color: 'rgba(238, 242, 245, .58)',
        font: '700 9px/1 system-ui, sans-serif', letterSpacing: '.08em',
        textTransform: 'uppercase', pointerEvents: 'none',
      });
      return heading;
    };

    const nativeContextMenuItems = (visitorTarget, visitor) => {
      const interactions = [
        { id: 'interact-hello', label: '打招呼' },
        { id: 'interact-high-five', label: '击掌' },
        { id: 'interact-play', label: '一起玩' },
        { id: 'interact-hug', label: '拥抱' },
        { id: 'interact-pat', label: '摸摸' },
        { id: 'interact-snack', label: '递零食' },
        { id: 'interact-photo', label: '合影' },
        { id: 'interact-chase', label: '追逐' },
      ];
      if (visitorTarget && visitor) {
        return [
          ...interactions,
          { id: 'visitor-separator', type: 'separator', label: '' },
          {
            id: 'end-visit',
            label: visitor.direction === 'outgoing' ? '让我的宠物回家' : '送访客回家',
          },
          { id: 'open-care', label: '打开宠物中心' },
        ];
      }
      const items = [
        { id: 'care-pat', label: '摸摸' },
        { id: 'care-feed', label: '喂食' },
        { id: 'care-clean', label: '清洁' },
        { id: 'care-play', label: '自己玩耍' },
        { id: 'care-rest', label: '休息' },
        {
          id: 'motions',
          label: '更多动作',
          submenu: [
            { id: 'motion-jumping', label: '跳一下' },
            { id: 'motion-waving', label: '挥挥手' },
            { id: 'motion-thinking', label: '想一想' },
            { id: 'motion-ready', label: '庆祝' },
          ],
        },
      ];
      if (visitor) items.push({ id: 'interactions', label: '和伙伴互动', submenu: interactions });
      items.push({ id: 'open-care', label: '打开宠物中心' });
      return items;
    };

    const runNativeContextSelection = (id, visitor) => {
      const careActions = {
        'care-pat': 'pat',
        'care-feed': 'feed',
        'care-clean': 'clean',
        'care-play': 'play',
        'care-rest': 'rest',
      };
      const motions = {
        'motion-jumping': 'jumping',
        'motion-waving': 'waving',
        'motion-thinking': 'thinking',
        'motion-ready': 'ready',
      };
      const interactions = {
        'interact-hello': '打招呼',
        'interact-high-five': '击掌',
        'interact-play': '一起玩',
        'interact-hug': '拥抱',
        'interact-pat': '摸摸',
        'interact-snack': '递零食',
        'interact-photo': '合影',
        'interact-chase': '追逐',
      };
      if (careActions[id]) {
        runContextCommand('care', { careAction: careActions[id] });
        return;
      }
      if (motions[id]) {
        runContextCommand('motion', { motion: motions[id] });
        return;
      }
      if (interactions[id] && visitor) {
        runContextCommand('interact', {
          interactionAction: interactions[id],
          visitId: visitor.visitId,
        });
        return;
      }
      if (id === 'end-visit' && visitor) {
        runContextCommand('end-visit', { visitId: visitor.visitId });
        return;
      }
      if (id === 'open-care') runContextCommand('open-care');
    };

    const openContextMenu = async (event, target) => {
      event.preventDefault();
      event.stopPropagation();
      const visitor = latestSidecar.visitor;
      const visitorTarget = Boolean(target?.closest?.('[data-ctm-native-visitor]'));
      if (typeof window.electronBridge?.showContextMenu === 'function') {
        closeContextMenu();
        document.dispatchEvent(new PointerEvent('pointercancel'));
        try {
          const selected = await window.electronBridge.showContextMenu(
            nativeContextMenuItems(visitorTarget, visitor),
          );
          if (selected?.id) runNativeContextSelection(selected.id, visitor);
          return;
        } catch {
          // The HTML menu below remains available when the native host rejects a request.
        }
      }
      const anchor = target.getBoundingClientRect();
      const placeMenu = () => {
        const bounds = contextMenu.getBoundingClientRect();
        const gap = 8;
        const preferredLeft = anchor.left - bounds.width - gap;
        const fallbackLeft = anchor.right + gap;
        const left = Math.max(
          8,
          Math.min(window.innerWidth - bounds.width - 8, preferredLeft >= 8 ? preferredLeft : fallbackLeft),
        );
        const top = Math.max(
          8,
          Math.min(window.innerHeight - bounds.height - 8, anchor.top + anchor.height / 2 - bounds.height / 2),
        );
        contextMenu.style.left = left + 'px';
        contextMenu.style.top = top + 'px';
      };
      const renderPage = (title, items) => {
        contextMenu.replaceChildren(contextHeading(title), ...items);
        placeMenu();
        for (const animation of contextMenu.getAnimations()) animation.cancel();
        contextMenu.animate([
          { opacity: .55, transform: 'translateY(2px) scale(.985)' },
          { opacity: 1, transform: 'translateY(0) scale(1)' },
        ], { duration: 110, easing: 'cubic-bezier(.2,.8,.25,1)' });
        contextMenu.querySelector('button')?.focus({ preventScroll: true });
      };
      const interactionItems = (includeBack = false) => {
        const items = [];
        if (includeBack) items.push(contextAction('返回', 'submenu', { render: renderRoot, back: true }));
        for (const action of ['打招呼', '击掌', '一起玩', '拥抱', '摸摸', '递零食', '合影', '追逐']) {
          items.push(contextAction(action, 'interact', { interactionAction: action, visitId: visitor.visitId }));
        }
        return items;
      };
      const renderMotions = () => renderPage('我的宠物 · 动作', [
        contextAction('返回', 'submenu', { render: renderRoot, back: true }),
        contextAction('跳一下', 'motion', { motion: 'jumping' }),
        contextAction('挥挥手', 'motion', { motion: 'waving' }),
        contextAction('想一想', 'motion', { motion: 'thinking' }),
        contextAction('庆祝', 'motion', { motion: 'ready' }),
      ]);
      const renderInteractions = () => renderPage(
        visitor?.name || '伙伴互动',
        interactionItems(true),
      );
      const renderRoot = () => {
        if (visitorTarget && visitor) {
          renderPage(visitor.name || '伙伴互动', [
            ...interactionItems(),
            contextAction(
              visitor.direction === 'outgoing' ? '让我的宠物回家' : '送访客回家',
              'end-visit',
              { visitId: visitor.visitId },
            ),
            contextAction('打开宠物中心', 'open-care'),
          ]);
          return;
        }
        const items = [
          contextAction('摸摸', 'care', { careAction: 'pat' }),
          contextAction('喂食', 'care', { careAction: 'feed' }),
          contextAction('清洁', 'care', { careAction: 'clean' }),
          contextAction('自己玩耍', 'care', { careAction: 'play' }),
          contextAction('休息', 'care', { careAction: 'rest' }),
          contextAction('更多动作', 'submenu', { render: renderMotions }),
        ];
        if (visitor) items.push(contextAction('和伙伴互动', 'submenu', { render: renderInteractions }));
        items.push(contextAction('打开宠物中心', 'open-care'));
        renderPage('我的宠物', items);
      };
      contextMenu.style.display = 'block';
      renderRoot();
    };

    const positionSatellite = (bounds, state) => {
      const visible = Boolean(state.visitor || state.notifications > 0 || options.showMarker);
      if (!bounds || !visible) {
        satellite.style.display = 'none';
        return null;
      }
      const width = state.visitor ? 88 : 14;
      const height = state.visitor ? 92 : 14;
      const preferredLeft = bounds.left - width - 10;
      const fallbackLeft = bounds.right + 10;
      const left = Math.max(8, Math.min(window.innerWidth - width - 8, preferredLeft >= 8 ? preferredLeft : fallbackLeft));
      const top = Math.max(8, Math.min(window.innerHeight - height - 8, bounds.top + (bounds.height - height) / 2));
      satellite.style.width = width + 'px';
      satellite.style.height = height + 'px';
      satellite.style.left = left + 'px';
      satellite.style.top = top + 'px';
      satellite.style.display = 'grid';
      satellite.style.gap = '0';
      satellite.style.alignContent = 'end';
      return { x: left, y: top, width, height };
    };

    const positionCareStatus = (bounds, state) => {
      if (!bounds || !state.care) {
        careBadge.style.display = 'none';
        return null;
      }
      const width = 116;
      const height = 28;
      const left = Math.max(8, Math.min(window.innerWidth - width - 8, bounds.left + bounds.width / 2 - width / 2));
      const preferredTop = bounds.top - height - 8;
      const top = preferredTop >= 8
        ? preferredTop
        : Math.max(8, Math.min(window.innerHeight - height - 8, bounds.bottom + 8));
      careBadge.style.left = left + 'px';
      careBadge.style.top = top + 'px';
      careBadge.style.display = 'block';
      return { x: left, y: top, width, height };
    };

    const readSnapshot = () => {
      const mascot = document.querySelector('[data-testid="avatar-mascot-button"]');
      const avatar = document.querySelector('[data-testid="codex-avatar"]');
      const activityList = [...document.querySelectorAll('[role="list"]')]
        .find((node) => /动态通知|activity|notifications?/i.test(node.getAttribute('aria-label') || '')) || null;
      const activityItems = activityList ? [...activityList.querySelectorAll('[role="listitem"]')] : [];
      const labels = [...document.querySelectorAll('[role="img"][aria-label]')]
        .map((node) => node.getAttribute('aria-label'))
        .filter(Boolean);
      const bounds = mascot?.getBoundingClientRect() || null;
      const sidecar = readSidecarState();
      latestSidecar = sidecar;
      renderSidecar(sidecar);
      applyNativeSkin(sidecar);
      syncNativeVisitorAvatar();
      const satelliteBounds = positionSatellite(bounds, sidecar);
      const careBounds = positionCareStatus(bounds, sidecar);
      playSidecarGesture(sidecar);
      playSyncedInteraction(sidecar);
      revision += 1;
      return {
        available: true,
        awake: Boolean(mascot && avatar),
        revision,
        updatedAt: Date.now(),
        avatar: bounds ? {
          x: bounds.x,
          y: bounds.y,
          width: bounds.width,
          height: bounds.height,
        } : null,
        activityCount: activityItems.length,
        statuses: [...new Set(labels.map(normalizeStatus).filter((value) => value !== 'unknown'))],
        visitorActive: Boolean(sidecar.visitor),
        notificationCount: sidecar.notifications,
        satellite: satelliteBounds,
        care: careBounds,
        viewport: { width: window.innerWidth, height: window.innerHeight },
      };
    };

    const refresh = () => {
      frame = null;
      latestSnapshot = readSnapshot();
      if (window[bridgeKey]) window[bridgeKey].snapshot = latestSnapshot;
      return latestSnapshot;
    };
    const schedule = () => {
      if (frame !== null) return;
      frame = requestAnimationFrame(refresh);
    };
    const observer = new MutationObserver((records) => {
      if (records.every((record) => record.target === satellite || satellite.contains(record.target))) return;
      schedule();
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-label', 'data-testid', 'class'],
    });
    window.addEventListener('resize', schedule, { passive: true });
    const onStorage = (event) => { if (event.key === sidecarStateKey) schedule(); };
    window.addEventListener('storage', onStorage);
    const sidecarTimer = setInterval(() => {
      const next = localStorage.getItem(sidecarStateKey);
      if (next === sidecarRaw) return;
      sidecarRaw = next;
      schedule();
    }, 180);
    const beginNativeSkinDrag = (event) => {
      if (event.button !== 0 || !event.target?.closest?.('[data-testid="avatar-mascot-button"]')) return;
      skinDragPointer = {
        pointerId: event.pointerId,
        sampleX: Number.isFinite(event.screenX) ? event.screenX : event.clientX,
        sampleY: Number.isFinite(event.screenY) ? event.screenY : event.clientY,
        moved: false,
      };
      skinDragDirection = '';
      skinDragCandidate = '';
      skinDragCandidateCount = 0;
    };
    const moveNativeSkinDrag = (event) => {
      if (!skinDragPointer || skinDragPointer.pointerId !== event.pointerId) return;
      const x = Number.isFinite(event.screenX) ? event.screenX : event.clientX;
      const y = Number.isFinite(event.screenY) ? event.screenY : event.clientY;
      const deltaX = x - skinDragPointer.sampleX;
      const deltaY = y - skinDragPointer.sampleY;
      const nextDirection = resolvePetDragDirection(deltaX, deltaY, skinDragDirection || null);
      if (!nextDirection || (Math.abs(deltaX) < 4 && Math.abs(deltaY) < 4)) return;
      skinDragPointer.sampleX = x;
      skinDragPointer.sampleY = y;
      skinDragPointer.moved = true;
      if (!skinDragDirection) {
        skinDragDirection = nextDirection;
      } else if (nextDirection === skinDragDirection) {
        skinDragCandidate = '';
        skinDragCandidateCount = 0;
      } else {
        if (skinDragCandidate === nextDirection) skinDragCandidateCount += 1;
        else {
          skinDragCandidate = nextDirection;
          skinDragCandidateCount = 1;
        }
        if (skinDragCandidateCount < 2) return;
        skinDragDirection = nextDirection;
        skinDragCandidate = '';
        skinDragCandidateCount = 0;
      }
      skinRestingLocked = false;
      skinRestSourceState = '';
      skinGestureKey = '';
      const image = document.getElementById(nativeSkinId);
      if (image) {
        delete image.dataset.ctmNativePetGesture;
        delete image.dataset.ctmNativePetResting;
        image.dataset.ctmNativePetDrag = skinDragDirection;
        image.dataset.ctmNativePetMotion = 'drag-' + skinDragDirection;
      }
      playNativeSkinSequence('drag-' + skinDragDirection);
    };
    const finishNativeSkinDrag = (event) => {
      if (!skinDragPointer || (event?.pointerId != null && skinDragPointer.pointerId !== event.pointerId)) return;
      const moved = skinDragPointer.moved;
      skinDragPointer = null;
      skinDragDirection = '';
      skinDragCandidate = '';
      skinDragCandidateCount = 0;
      const image = document.getElementById(nativeSkinId);
      if (image) delete image.dataset.ctmNativePetDrag;
      if (moved) skinDragSuppressClickUntil = performance.now() + 180;
      syncNativeSkinMotion(true);
    };
    const onMascotClick = (event) => {
      if (!event.target?.closest?.('[data-testid="avatar-mascot-button"]')) return;
      if (performance.now() < skinDragSuppressClickUntil) return;
      writeCommand('care', { careAction: 'pat' });
    };
    const onContextMenu = (event) => {
      const target = event.target?.closest?.('[data-testid="avatar-mascot-button"], [data-ctm-native-visitor]');
      if (target) void openContextMenu(event, target);
    };
    const onPointerDown = (event) => {
      if (contextMenu.style.display !== 'none' && !contextMenu.contains(event.target)) closeContextMenu();
      beginNativeSkinDrag(event);
    };
    const onPointerMove = (event) => { moveNativeSkinDrag(event); };
    const onPointerUp = (event) => { finishNativeSkinDrag(event); };
    const onKeyDown = (event) => { if (event.key === 'Escape') closeContextMenu(); };
    document.addEventListener('click', onMascotClick, true);
    document.addEventListener('contextmenu', onContextMenu, true);
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('pointermove', onPointerMove, true);
    document.addEventListener('pointerup', onPointerUp, true);
    document.addEventListener('pointercancel', onPointerUp, true);
    document.addEventListener('lostpointercapture', onPointerUp, true);
    document.addEventListener('keydown', onKeyDown, true);

    const bridge = {
      version: 2,
      snapshot: null,
      refresh,
      schedule,
      satellite,
      cleanup() {
        observer.disconnect();
        nativeAvatarObserver?.disconnect();
        restoreNativeSkin();
        stopNativeFallbackGesture();
        cancelActiveInteraction({ resumeVisitor: false });
        stopVisitorSprite();
        window.removeEventListener('resize', schedule);
        window.removeEventListener('storage', onStorage);
        clearInterval(sidecarTimer);
        document.removeEventListener('click', onMascotClick, true);
        document.removeEventListener('contextmenu', onContextMenu, true);
        document.removeEventListener('pointerdown', onPointerDown, true);
        document.removeEventListener('pointermove', onPointerMove, true);
        document.removeEventListener('pointerup', onPointerUp, true);
        document.removeEventListener('pointercancel', onPointerUp, true);
        document.removeEventListener('lostpointercapture', onPointerUp, true);
        document.removeEventListener('keydown', onKeyDown, true);
        if (frame !== null) cancelAnimationFrame(frame);
        satellite.remove();
        careBadge.remove();
        contextMenu.remove();
        if (window[bridgeKey] === bridge) delete window[bridgeKey];
      },
    };
    window[bridgeKey] = bridge;
    latestSnapshot = refresh();
    return {
      installed: true,
      snapshot: latestSnapshot,
      pointerEvents: getComputedStyle(satellite).pointerEvents,
    };
  })()`;
}

export function buildNativePetBridgeSnapshotExpression({ refresh = true } = {}) {
  return `(() => {
    const bridge = window[${JSON.stringify(BRIDGE_KEY)}];
    if (!bridge) return { installed: false, snapshot: null };
    const snapshot = ${refresh ? "bridge.refresh()" : "bridge.snapshot"};
    return {
      installed: true,
      snapshot,
      pointerEvents: getComputedStyle(bridge.satellite).pointerEvents,
      satelliteConnected: bridge.satellite.isConnected,
    };
  })()`;
}

export function buildNativePetBridgeRemoveExpression() {
  return `(() => {
    const bridgeKey = ${JSON.stringify(BRIDGE_KEY)};
    const bridge = window[bridgeKey];
    if (bridge) bridge.cleanup();
    document.getElementById(${JSON.stringify(SATELLITE_ID)})?.remove();
    document.getElementById(${JSON.stringify(CARE_BADGE_ID)})?.remove();
    return {
      removed: true,
      installed: Boolean(window[bridgeKey]),
      satelliteConnected: Boolean(document.getElementById(${JSON.stringify(SATELLITE_ID)})),
    };
  })()`;
}

export class NativePetBridge {
  constructor({ discover = discoverNativePetTargets, evaluate = evaluateTarget } = {}) {
    this.discover = discover;
    this.evaluate = evaluate;
  }

  async findTarget(port) {
    const targets = await this.discover(port);
    return targets[0] ?? null;
  }

  async probe(port) {
    const target = await this.findTarget(port);
    if (!target) return { available: false, awake: false, reason: "native-pet-overlay-not-found" };
    return this.evaluate(target, buildNativePetProbeExpression());
  }

  async install(port, options = {}) {
    const target = await this.findTarget(port);
    if (!target) return { available: false, installed: false, reason: "native-pet-overlay-not-found" };
    return this.evaluate(target, buildNativePetBridgeInstallExpression(options));
  }

  async snapshot(port, options = {}) {
    const target = await this.findTarget(port);
    if (!target) return { available: false, installed: false, reason: "native-pet-overlay-not-found" };
    return this.evaluate(target, buildNativePetBridgeSnapshotExpression(options));
  }

  async remove(port) {
    const target = await this.findTarget(port);
    if (!target) return { available: false, removed: true, reason: "native-pet-overlay-not-found" };
    return this.evaluate(target, buildNativePetBridgeRemoveExpression());
  }
}

export const nativePetBridgeConstants = Object.freeze({
  bridgeKey: BRIDGE_KEY,
  satelliteId: SATELLITE_ID,
  careBadgeId: CARE_BADGE_ID,
  sidecarStateKey: SIDECAR_STATE_KEY,
  sidecarCommandKey: SIDECAR_COMMAND_KEY,
});
