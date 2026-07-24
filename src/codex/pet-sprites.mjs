import { readFile } from "node:fs/promises";

const STANDARD_MOTIONS = {
  idle: { frames: [0, 0, 0, 0, 0, 1], fps: 3, loop: true },
  working: { frames: [4, 5, 6, 5, 4, 7], fps: 5, loop: true },
  ready: { frames: [10, 3, 10, 0], fps: 6, loop: false, hold: 520, duration: 6_000 },
  blocked: { frames: [14, 3, 14, 0], fps: 3, loop: true },
  resting: { frames: [15], fps: 1, loop: true },
  jumping: { frames: [8, 9, 10, 9, 8, 0], fps: 7, loop: false, hold: 240, duration: 5_000 },
  waving: { frames: [0, 3, 0, 3, 0], fps: 5, loop: false, hold: 260, duration: 6_000 },
  waiting: { frames: [14, 0, 14, 0], fps: 2.5, loop: true },
  thinking: { frames: [14, 0, 14, 0], fps: 3, loop: false, hold: 360, duration: 8_000 },
  review: { frames: [4, 5, 6, 7], fps: 4, loop: false, hold: 420, duration: 7_000 },
  "drag-left": { frames: [8, 11, 8, 0], fps: 7, loop: true },
  "drag-right": { frames: [8, 11, 8, 0], fps: 7, loop: true },
  "drag-up": { frames: [8, 9, 10, 9], fps: 8, loop: true },
  "drag-down": { frames: [11, 8, 11, 0], fps: 6, loop: true },
  feed: { frames: [0, 12, 12, 12, 0], fps: 3, loop: false, hold: 420, duration: 7_000 },
  pat: { frames: [0, 13, 13, 0], fps: 4, loop: false, hold: 420, duration: 6_000 },
  play: { frames: [8, 9, 10, 9, 8, 11, 10, 0], fps: 7, loop: false, hold: 320, duration: 8_000 },
};

function motionSet(overrides = {}) {
  return Object.fromEntries(Object.entries(STANDARD_MOTIONS).map(([name, base]) => {
    const override = overrides[name] ?? {};
    return [name, { ...base, ...override, frames: [...(override.frames ?? base.frames)] }];
  }));
}

function sprite(file, overrides = {}) {
  return {
    file: new URL(`../web/assets/pets/${file}`, import.meta.url),
    columns: 4,
    rows: 4,
    motions: motionSet(overrides),
  };
}

const SPRITE_PRESETS = new Map([
  ["pixel-tanjiro", sprite("pixel-tanjiro-sheet-v4.png")],
  ["pixel-nezuko", sprite("pixel-nezuko-sheet.png")],
  ["pixel-frieren", sprite("pixel-frieren-sheet.png", {
    idle: { fps: 2.4 }, working: { fps: 3.5 }, jumping: { fps: 5 },
    waving: { fps: 3.5 }, thinking: { fps: 2.5 }, play: { fps: 5 },
  })],
  ["pixel-anya", sprite("pixel-anya-sheet.png", {
    idle: { fps: 3.2 }, ready: { fps: 7 }, jumping: { fps: 8 },
    waving: { fps: 7 }, thinking: { fps: 4 }, feed: { fps: 4 }, pat: { fps: 5 }, play: { fps: 8 },
  })],
  ["pixel-turbo-granny", sprite("pixel-turbo-granny-sheet.png", {
    idle: { fps: 4 }, working: { fps: 7 }, ready: { fps: 8 }, jumping: { fps: 10 },
    waving: { fps: 7 }, "drag-left": { fps: 10 }, "drag-right": { fps: 10 },
    "drag-up": { fps: 10 }, "drag-down": { fps: 8 }, feed: { fps: 5 }, pat: { fps: 5 }, play: { fps: 10 },
  })],
  ["pixel-tachikoma", sprite("pixel-tachikoma-sheet.png", {
    idle: { fps: 4 }, working: { fps: 6 }, ready: { fps: 7 }, jumping: { fps: 9 },
    waving: { fps: 6 }, "drag-left": { fps: 9 }, "drag-right": { fps: 9 },
    "drag-up": { fps: 9 }, "drag-down": { fps: 7 }, thinking: { fps: 4 }, play: { fps: 9 },
  })],
  ["pixel-han-li", sprite("pixel-han-li-sheet.png", {
    idle: { fps: 2.2 }, working: { fps: 3.5 }, ready: { frames: [4, 6, 4, 0], fps: 4.5 },
    blocked: { fps: 2.2 }, jumping: { fps: 6 }, waving: { fps: 3 }, waiting: { fps: 2 },
    thinking: { fps: 2.5 }, review: { fps: 3.5 }, feed: { fps: 2.5 }, pat: { fps: 3 }, play: { fps: 5 },
  })],
  ["pixel-igris", sprite("pixel-igris-sheet.png", {
    idle: { fps: 2 }, working: { fps: 3 }, ready: { frames: [4, 6, 4, 0], fps: 4 },
    blocked: { fps: 2 }, jumping: { fps: 6 }, waving: { fps: 3 }, waiting: { fps: 1.8 },
    thinking: { fps: 2 }, review: { fps: 3 }, feed: { fps: 2 }, pat: { fps: 2.5 }, play: { fps: 5 },
  })],
]);

function readPngDimensions(bytes, file) {
  const isPng = bytes.length >= 24
    && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    && bytes.toString("ascii", 12, 16) === "IHDR";
  if (!isPng) throw new Error(`Invalid pet sprite PNG: ${file.pathname}`);
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
  };
}

export async function loadPetSprite(preset) {
  const definition = SPRITE_PRESETS.get(preset);
  if (!definition) return null;
  const bytes = await readFile(definition.file);
  const { width, height } = readPngDimensions(bytes, definition.file);
  if (width % definition.columns !== 0 || height % definition.rows !== 0) {
    throw new Error(
      `Pet sprite sheet ${definition.file.pathname} is ${width}x${height}; `
      + `it must divide evenly into ${definition.columns} columns and ${definition.rows} rows`,
    );
  }
  return {
    kind: "pose-atlas",
    dataUrl: `data:image/png;base64,${bytes.toString("base64")}`,
    columns: definition.columns,
    rows: definition.rows,
    cellWidth: width / definition.columns,
    cellHeight: height / definition.rows,
    motions: structuredClone(definition.motions),
  };
}

export function hasPetSprite(preset) {
  return SPRITE_PRESETS.has(preset);
}
