import { mkdir, readFile } from "node:fs/promises";
import { dirname } from "node:path";

import { atomicJson } from "./theme-store.mjs";

export class RuntimeState {
  constructor(path) {
    this.path = path;
  }

  async read() {
    try {
      const value = JSON.parse(await readFile(this.path, "utf8"));
      return value && typeof value === "object" ? value : {};
    } catch (error) {
      if (error.code === "ENOENT" || error instanceof SyntaxError) return {};
      throw error;
    }
  }

  async write(patch) {
    const value = { ...(await this.read()), ...patch, updatedAt: new Date().toISOString() };
    await mkdir(dirname(this.path), { recursive: true, mode: 0o700 });
    await atomicJson(this.path, value);
    return value;
  }
}
