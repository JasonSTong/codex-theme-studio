import test from "node:test";
import assert from "node:assert/strict";
import { inflateSync } from "node:zlib";

import { hasPetSprite, loadPetSprite } from "../src/codex/pet-sprites.mjs";

const ANIMATED_PRESETS = [
  "pixel-tanjiro",
  "pixel-nezuko",
  "pixel-frieren",
  "pixel-anya",
  "pixel-turbo-granny",
  "pixel-tachikoma",
  "pixel-han-li",
  "pixel-igris",
];

function paeth(left, up, upperLeft) {
  const estimate = left + up - upperLeft;
  const leftDistance = Math.abs(estimate - left);
  const upDistance = Math.abs(estimate - up);
  const upperLeftDistance = Math.abs(estimate - upperLeft);
  if (leftDistance <= upDistance && leftDistance <= upperLeftDistance) return left;
  if (upDistance <= upperLeftDistance) return up;
  return upperLeft;
}

function decodeRgbaPng(dataUrl) {
  const bytes = Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");
  const idat = [];
  let width;
  let height;
  let offset = 8;
  while (offset < bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString("ascii", offset + 4, offset + 8);
    const chunk = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") {
      width = chunk.readUInt32BE(0);
      height = chunk.readUInt32BE(4);
      assert.equal(chunk[8], 8, "sprite PNG must use 8-bit channels");
      assert.equal(chunk[9], 6, "sprite PNG must use RGBA pixels");
      assert.equal(chunk[12], 0, "sprite PNG must not be interlaced");
    } else if (type === "IDAT") {
      idat.push(chunk);
    } else if (type === "IEND") {
      break;
    }
    offset += length + 12;
  }

  const filtered = inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  const pixels = Buffer.alloc(stride * height);
  let inputOffset = 0;
  for (let y = 0; y < height; y += 1) {
    const filter = filtered[inputOffset];
    inputOffset += 1;
    const rowOffset = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const value = filtered[inputOffset + x];
      const left = x >= 4 ? pixels[rowOffset + x - 4] : 0;
      const up = y > 0 ? pixels[rowOffset - stride + x] : 0;
      const upperLeft = y > 0 && x >= 4 ? pixels[rowOffset - stride + x - 4] : 0;
      if (filter === 0) pixels[rowOffset + x] = value;
      else if (filter === 1) pixels[rowOffset + x] = value + left;
      else if (filter === 2) pixels[rowOffset + x] = value + up;
      else if (filter === 3) pixels[rowOffset + x] = value + Math.floor((left + up) / 2);
      else if (filter === 4) pixels[rowOffset + x] = value + paeth(left, up, upperLeft);
      else assert.fail(`unsupported PNG filter ${filter}`);
    }
    inputOffset += stride;
  }
  return { pixels, width, height };
}

function assertTransparentFrameMargins(sprite, preset, margin = 12) {
  const { pixels, width, height } = decodeRgbaPng(sprite.dataUrl);
  const cellWidth = width / sprite.columns;
  const cellHeight = height / sprite.rows;
  for (let row = 0; row < sprite.rows; row += 1) {
    for (let column = 0; column < sprite.columns; column += 1) {
      const frame = row * sprite.columns + column;
      for (let y = 0; y < cellHeight; y += 1) {
        for (let x = 0; x < cellWidth; x += 1) {
          if (
            x >= margin
            && x < cellWidth - margin
            && y >= margin
            && y < cellHeight - margin
          ) continue;
          const sourceX = column * cellWidth + x;
          const sourceY = row * cellHeight + y;
          assert.equal(
            pixels[(sourceY * width + sourceX) * 4 + 3],
            0,
            `${preset} frame ${frame} crosses its transparent safety margin at ${x},${y}`,
          );
        }
      }
    }
  }
}

test("loads the animated pixel pet sheet and motion map", async () => {
  assert.equal(hasPetSprite("pixel-tanjiro"), true);
  assert.equal(hasPetSprite("pixel-nezuko"), true);
  for (const preset of ["pixel-frieren", "pixel-anya", "pixel-turbo-granny", "pixel-tachikoma", "pixel-han-li", "pixel-igris"]) {
    assert.equal(hasPetSprite(preset), true);
  }
  assert.equal(hasPetSprite("native"), false);
  assert.equal(await loadPetSprite("native"), null);

  const sprite = await loadPetSprite("pixel-tanjiro");
  assert.match(sprite.dataUrl, /^data:image\/png;base64,/);
  assert.equal(sprite.kind, "pose-atlas");
  assert.equal(sprite.columns, 4);
  assert.equal(sprite.rows, 4);
  assert.equal(sprite.cellWidth, 320);
  assert.equal(sprite.cellHeight, 320);
  assert.deepEqual(sprite.motions.idle.frames, [0, 0, 0, 0, 0, 1]);
  assert.deepEqual(sprite.motions.working.frames, [4, 5, 6, 5, 4, 7]);
  assert.equal(sprite.motions.working.loop, true);
  assert.equal(sprite.motions.working.fps, 5);
  assert.deepEqual(sprite.motions["drag-left"].frames, [8, 11, 8, 0]);
  assert.deepEqual(sprite.motions["drag-right"].frames, [8, 11, 8, 0]);
  assert.deepEqual(sprite.motions["drag-up"].frames, [8, 9, 10, 9]);
  assert.deepEqual(sprite.motions["drag-down"].frames, [11, 8, 11, 0]);
  assert.deepEqual(sprite.motions.jumping.frames, [8, 9, 10, 9, 8, 0]);
  assert.deepEqual(sprite.motions.waving.frames, [0, 3, 0, 3, 0]);
  assert.deepEqual(sprite.motions.thinking.frames, [14, 0, 14, 0]);
  assert.deepEqual(sprite.motions.play.frames, [8, 9, 10, 9, 8, 11, 10, 0]);
  assert.deepEqual(sprite.motions.feed.frames, [0, 12, 12, 12, 0]);
  assert.deepEqual(sprite.motions.pat.frames, [0, 13, 13, 0]);
  assert.deepEqual(sprite.motions.resting.frames, [15]);
  assert.equal(sprite.motions.ready.duration, 6000);
  assert.equal(sprite.motions.feed.duration, 7000);
  assert.equal(sprite.motions.pat.duration, 6000);
  assert.equal(sprite.motions.play.duration, 8000);

  const nezuko = await loadPetSprite("pixel-nezuko");
  assert.match(nezuko.dataUrl, /^data:image\/png;base64,/);
  assert.equal(nezuko.columns, 4);
  assert.equal(nezuko.rows, 4);
  assert.deepEqual(nezuko.motions.feed.frames, [0, 12, 12, 12, 0]);

  const anya = await loadPetSprite("pixel-anya");
  assert.equal(anya.motions.play.fps, 8);
  assert.deepEqual(anya.motions.pat.frames, [0, 13, 13, 0]);

  const tachikoma = await loadPetSprite("pixel-tachikoma");
  assert.equal(tachikoma.motions["drag-up"].fps, 9);

  const hanLi = await loadPetSprite("pixel-han-li");
  assert.deepEqual(hanLi.motions.ready.frames, [4, 6, 4, 0]);

  const igris = await loadPetSprite("pixel-igris");
  assert.equal(igris.motions.idle.fps, 2);
});

test("all animated pet sheets use exact cells with transparent frame margins", async () => {
  for (const preset of ANIMATED_PRESETS) {
    const sprite = await loadPetSprite(preset);
    assert.equal(sprite.cellWidth, 320, `${preset} cell width`);
    assert.equal(sprite.cellHeight, 320, `${preset} cell height`);
    assertTransparentFrameMargins(sprite, preset);
  }
});
