import test from "node:test";
import assert from "node:assert/strict";

import {
  NativePetBridge,
  buildNativePetBridgeInstallExpression,
  buildNativePetBridgeRemoveExpression,
  buildNativePetBridgeSnapshotExpression,
  buildNativePetProbeExpression,
  nativePetBridgeConstants,
  resolvePetDragDirection,
} from "../src/codex/native-pet-bridge.mjs";

test("resolves four drag directions with a dead zone and axis bias", () => {
  assert.equal(resolvePetDragDirection(3, 0), null);
  assert.equal(resolvePetDragDirection(8, 1), "right");
  assert.equal(resolvePetDragDirection(-8, 1), "left");
  assert.equal(resolvePetDragDirection(1, -8), "up");
  assert.equal(resolvePetDragDirection(1, 8), "down");
  assert.equal(resolvePetDragDirection(5, 5, "left"), "left");
});

test("builds parseable, semantic-selector native pet expressions", () => {
  const expressions = [
    buildNativePetProbeExpression(),
    buildNativePetBridgeInstallExpression({
      showMarker: true,
      visitorSkin: {
        preset: "pixel-frieren",
        name: "官方伙伴",
        imageDataUrl: "data:image/png;base64,AAAA",
        sprite: {
          kind: "pose-atlas",
          dataUrl: "data:image/png;base64,BBBB",
          columns: 4,
          rows: 4,
          motions: { idle: { frames: [0, 1], fps: 4, loop: true } },
        },
      },
    }),
    buildNativePetBridgeSnapshotExpression(),
    buildNativePetBridgeRemoveExpression(),
  ];
  for (const expression of expressions) assert.doesNotThrow(() => new Function(`return ${expression};`));

  const install = expressions[1];
  assert.match(install, /avatar-mascot-button/);
  assert.match(install, /codex-avatar/);
  assert.match(install, /MutationObserver/);
  assert.match(install, /pointerEvents: 'none'/);
  assert.match(install, /activityCount/);
  assert.match(install, /needs-input/);
  assert.match(install, /native-pet-sidecar:v1/);
  assert.match(install, /native-pet-command:v1/);
  assert.match(install, /ctmNativeVisitor/);
  assert.match(install, /ctmNativeVisitorSprite/);
  assert.match(install, /playVisitorSpriteSequence/);
  assert.match(install, /setVisitorSpriteFrame/);
  assert.match(install, /ctmNativeVisitorMotion/);
  assert.match(install, /ctmNativeVisitorFrame/);
  assert.match(install, /ctmNativeVisitorResting/);
  assert.match(install, /ctmNativeVisitorFrame = 'locked'/);
  assert.match(install, /pixel-frieren/);
  assert.match(install, /ctm-native-pet-skin/);
  assert.match(install, /bridgeOwner/);
  assert.match(install, /ctmNativePetSkinOwner/);
  assert.match(install, /ownsBridgeDom/);
  assert.match(install, /skinSequenceEpoch/);
  assert.match(install, /visitorSequenceEpoch/);
  assert.match(install, /applyNativeSkin/);
  assert.match(install, /restoreNativeSkin/);
  assert.match(install, /syncNativeSkinMotion/);
  assert.match(install, /playNativeSkinGesture/);
  assert.match(install, /playNativeSkinSequence/);
  assert.match(install, /poseAtlasFrame/);
  assert.match(install, /poseAtlasGestureFrames/);
  assert.match(install, /isPoseAtlasSprite/);
  assert.match(install, /sprite\.kind === 'pose-atlas'/);
  assert.match(install, /ctmNativePetSpriteKind/);
  assert.match(install, /playNativeFallbackGesture/);
  assert.match(install, /nativeFallbackFrames/);
  assert.match(install, /ctmNativePetNativeGesture/);
  assert.match(install, /ctm-native-pet-native-effect/);
  assert.match(install, /locked-action/);
  assert.doesNotMatch(install, /ctm-native-pet-native-gesture/);
  assert.doesNotMatch(install, /iterations: Infinity/);
  assert.match(install, /setNativeSkinFrame/);
  assert.match(install, /ctmNativePetMotion/);
  assert.match(install, /ctmNativePetGesture/);
  assert.match(install, /ctmNativePetFrame/);
  assert.match(install, /ctmNativePetAnimated/);
  assert.match(install, /skinRestingLocked/);
  assert.match(install, /ctmNativePetResting/);
  assert.match(install, /sprite\.columns \* 100/);
  assert.match(install, /resolvePetDragDirection/);
  assert.match(install, /drag-left/);
  assert.match(install, /drag-right/);
  assert.match(install, /ctmNativePetDrag/);
  assert.match(install, /ctmNativePetDirection/);
  assert.match(install, /skinDragCandidateCount/);
  assert.match(install, /document\.addEventListener\('pointermove'/);
  assert.match(install, /document\.removeEventListener\('pointercancel'/);
  assert.doesNotMatch(install, /skinMotionAnimation/);
  assert.match(install, /ctmNativeVisitorAvatar/);
  assert.match(install, /backgroundPosition/);
  assert.match(install, /data-avatar-state/);
  assert.match(install, /ctmNativePetCare/);
  assert.match(install, /ctm-native-pet-care-status/);
  assert.match(install, /positionCareStatus/);
  assert.match(install, /打开我的宠物成长面板/);
  assert.match(install, /careAction: 'pat'/);
  assert.match(install, /careAction: 'clean'/);
  assert.match(install, /motion: 'jumping'/);
  assert.match(install, /motion: 'waving'/);
  assert.match(install, /motion: 'thinking'/);
  assert.match(install, /command === 'motion'/);
  assert.match(install, /durationForAction/);
  assert.match(install, /playSidecarGesture/);
  assert.match(install, /durationMs/);
  assert.match(install, /background: 'transparent'/);
  assert.match(install, /open-care/);
  assert.match(install, /window\.addEventListener\('storage'/);
  assert.match(install, /sidecarTimer = setInterval/);
  assert.match(install, /clearInterval\(sidecarTimer\)/);
  assert.doesNotMatch(install, /\.click\(/);
  assert.match(install, /contextmenu/);
  assert.match(install, /maxHeight: 'calc\(100vh - 16px\)'/);
  assert.match(install, /electronBridge\?\.showContextMenu/);
  assert.match(install, /nativeContextMenuItems/);
  assert.match(install, /runNativeContextSelection/);
  assert.match(install, /document\.dispatchEvent\(new PointerEvent\('pointercancel'\)\)/);
  assert.match(install, /submenu: interactions/);
  assert.match(install, /'care-feed': 'feed'/);
  assert.match(install, /'motion-waving': 'waving'/);
  assert.match(install, /'interact-high-five': '击掌'/);
  assert.match(install, /更多动作/);
  assert.match(install, /和伙伴互动/);
  assert.match(install, /renderMotions/);
  assert.match(install, /renderInteractions/);
  assert.match(install, /preventDefault/);
  assert.match(install, /interactionAction/);
  assert.match(install, /playSyncedInteraction/);
  assert.match(install, /interactionPlan/);
  assert.match(install, /cancelActiveInteraction/);
  assert.match(install, /mirrorInteractionFrames/);
  assert.match(install, /ctmInteractionPhase/);
  assert.match(install, /ctmInteractionRole/);
  assert.match(install, /initiatedByMe/);
  assert.match(install, /'approach'/);
  assert.match(install, /'initiate'/);
  assert.match(install, /'respond'/);
  assert.match(install, /'hold'/);
  assert.match(install, /'return'/);
  assert.match(install, /击掌/);
  assert.match(install, /拥抱/);
  assert.match(install, /递零食/);
  assert.match(install, /合影/);
  assert.match(install, /追逐/);
  assert.doesNotMatch(install, /cycleDuration/);
  assert.match(install, /imageRendering: 'pixelated'/);
  assert.match(expressions[3], /cleanup/);
});

test("native pet bridge controller targets only discovered overlay", async () => {
  const target = {
    id: "pet",
    url: "app://-/index.html?initialRoute=%2Favatar-overlay",
    webSocketDebuggerUrl: "ws://127.0.0.1:9341/devtools/page/pet",
  };
  const calls = [];
  const bridge = new NativePetBridge({
    discover: async (port) => {
      assert.equal(port, 9341);
      return [target];
    },
    evaluate: async (selected, expression) => {
      calls.push({ selected, expression });
      return { ok: true };
    },
  });

  await bridge.probe(9341);
  await bridge.install(9341, { showMarker: true });
  await bridge.snapshot(9341, { refresh: false });
  await bridge.remove(9341);

  assert.equal(calls.length, 4);
  assert.ok(calls.every(({ selected }) => selected === target));
  assert.match(calls[1].expression, new RegExp(nativePetBridgeConstants.bridgeKey));
  assert.match(calls[1].expression, new RegExp(nativePetBridgeConstants.satelliteId));
  assert.match(calls[2].expression, /bridge\.snapshot/);
  assert.match(calls[3].expression, /satelliteConnected/);
});

test("native pet bridge reports a tucked-away overlay without evaluating", async () => {
  let evaluated = false;
  const bridge = new NativePetBridge({
    discover: async () => [],
    evaluate: async () => {
      evaluated = true;
    },
  });

  assert.deepEqual(await bridge.install(9341), {
    available: false,
    installed: false,
    reason: "native-pet-overlay-not-found",
  });
  assert.equal(evaluated, false);
});
