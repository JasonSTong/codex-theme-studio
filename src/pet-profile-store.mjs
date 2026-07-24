import { mkdir, readFile } from "node:fs/promises";
import { dirname } from "node:path";

import { atomicJson, decodeImageDataUrl } from "./theme-store.mjs";
import { defaultPetProfile, validatePetProfile } from "./theme-schema.mjs";

function canonicalDataUrl(image) {
  return image ? `data:${image.mime};base64,${image.bytes.toString("base64")}` : null;
}

export class PetProfileStore {
  constructor(path) {
    this.path = path;
  }

  async initialize() {
    await mkdir(dirname(this.path), { recursive: true, mode: 0o700 });
    try {
      await readFile(this.path, "utf8");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      await this.save(defaultPetProfile());
    }
  }

  async read() {
    try {
      const stored = JSON.parse(await readFile(this.path, "utf8"));
      const input = stored?.pet ?? stored ?? {};
      const pet = validatePetProfile({
        ...input,
        image: null,
        buddy: { ...(input.buddy ?? {}), image: null },
      });
      return {
        ...pet,
        imageDataUrl: stored?.imageDataUrl ?? null,
        buddy: { ...pet.buddy, imageDataUrl: stored?.buddyImageDataUrl ?? null },
      };
    } catch (error) {
      if (error.code === "ENOENT") return { ...defaultPetProfile(), imageDataUrl: null };
      throw error;
    }
  }

  async save(input = {}) {
    const primaryImage = await decodeImageDataUrl(input.imageDataUrl ?? null);
    const buddyImage = await decodeImageDataUrl(input.buddy?.imageDataUrl ?? null);
    const pet = validatePetProfile({
      ...input,
      image: null,
      buddy: { ...(input.buddy ?? {}), image: null },
    });
    const value = {
      version: 1,
      pet,
      imageDataUrl: canonicalDataUrl(primaryImage),
      buddyImageDataUrl: canonicalDataUrl(buddyImage),
      updatedAt: new Date().toISOString(),
    };
    await mkdir(dirname(this.path), { recursive: true, mode: 0o700 });
    await atomicJson(this.path, value);
    return {
      ...pet,
      imageDataUrl: value.imageDataUrl,
      buddy: { ...pet.buddy, imageDataUrl: value.buddyImageDataUrl },
    };
  }
}
