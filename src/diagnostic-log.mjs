import { appendFile, mkdir, rename, rm, stat } from "node:fs/promises";
import { dirname } from "node:path";

const DEFAULT_MAX_BYTES = 2 * 1024 * 1024;

export class DiagnosticLog {
  constructor(path, { maxBytes = DEFAULT_MAX_BYTES } = {}) {
    this.path = path;
    this.maxBytes = maxBytes;
    this.pending = Promise.resolve();
  }

  write(event, details = {}) {
    const entry = `${JSON.stringify({ at: new Date().toISOString(), event, ...details })}\n`;
    const append = async () => {
      await mkdir(dirname(this.path), { recursive: true, mode: 0o700 });
      const size = await stat(this.path).then((value) => value.size, () => 0);
      if (size + Buffer.byteLength(entry) > this.maxBytes) {
        const rotated = `${this.path}.1`;
        await rm(rotated, { force: true });
        await rename(this.path, rotated).catch((error) => {
          if (error.code !== "ENOENT") throw error;
        });
      }
      await appendFile(this.path, entry, { encoding: "utf8", mode: 0o600 });
    };
    this.pending = this.pending.then(append, append);
    return this.pending;
  }
}
