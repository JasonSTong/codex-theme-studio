import { randomBytes } from "node:crypto";
import {
  copyFile,
  lstat,
  mkdir,
  readFile,
  readdir,
  realpath,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { extname, isAbsolute, join, relative, resolve, sep } from "node:path";

import { MAX_IMAGE_BYTES } from "./config.mjs";
import { slug, validateTheme } from "./theme-schema.mjs";

const DATA_URL = /^data:(image\/(?:png|jpeg|webp));base64,([a-z0-9+/=]+)$/i;
const EXTENSION_BY_MIME = new Map([
  ["image/png", ".png"],
  ["image/jpeg", ".jpg"],
  ["image/webp", ".webp"],
]);

function inside(root, candidate) {
  const path = relative(root, candidate);
  return path === "" || (!path.startsWith(`..${sep}`) && path !== ".." && !isAbsolute(path));
}

async function atomicJson(path, value) {
  const temporary = `${path}.tmp-${process.pid}-${randomBytes(4).toString("hex")}`;
  await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, { mode: 0o600 });
  await rename(temporary, path);
}

async function decodeImageDataUrl(value) {
  if (value == null) return null;
  if (typeof value !== "string") throw new TypeError("图片数据格式无效");
  const match = DATA_URL.exec(value);
  if (!match) throw new TypeError("图片必须是 PNG、JPEG 或 WebP Data URL");
  const mime = match[1].toLowerCase();
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length === 0 || bytes.length > MAX_IMAGE_BYTES) {
    throw new TypeError(`图片大小必须在 1 字节到 ${MAX_IMAGE_BYTES} 字节之间`);
  }
  const validSignature = mime === "image/png"
    ? bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    : mime === "image/jpeg"
      ? bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
      : bytes.length >= 12 && bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP";
  if (!validSignature) throw new TypeError("图片内容与声明的格式不一致");
  return { bytes, extension: EXTENSION_BY_MIME.get(mime), mime };
}

export class ThemeStore {
  constructor({ userRoot, bundledRoot }) {
    this.userRoot = resolve(userRoot);
    this.bundledRoot = resolve(bundledRoot);
  }

  async initialize() {
    await mkdir(this.userRoot, { recursive: true, mode: 0o700 });
  }

  async scanRoot(root, source) {
    let entries;
    try {
      entries = await readdir(root, { withFileTypes: true });
    } catch (error) {
      if (error.code === "ENOENT") return [];
      throw error;
    }
    const themes = [];
    for (const entry of entries) {
      if (!entry.isDirectory() || !/^[a-z0-9-]+$/.test(entry.name)) continue;
      const directory = join(root, entry.name);
      try {
        const manifest = validateTheme(JSON.parse(await readFile(join(directory, "theme.json"), "utf8")), {
          expectedId: entry.name,
        });
        if (manifest.hero) {
          const candidate = join(directory, manifest.hero);
          const [realDirectory, realCandidate] = await Promise.all([realpath(directory), realpath(candidate)]);
          if (!inside(realDirectory, realCandidate)) continue;
          const info = await lstat(realCandidate);
          if (!info.isFile() || info.size < 1 || info.size > MAX_IMAGE_BYTES) continue;
        }
        themes.push({ ...manifest, source, directory });
      } catch {
        // A malformed or half-written theme is omitted from the workspace.
      }
    }
    return themes;
  }

  async list() {
    const [bundled, user] = await Promise.all([
      this.scanRoot(this.bundledRoot, "bundled"),
      this.scanRoot(this.userRoot, "user"),
    ]);
    return [...bundled, ...user]
      .sort((left, right) => left.name.localeCompare(right.name, "zh-CN"))
      .map(({ directory, ...theme }) => ({ ...theme, hasHero: Boolean(theme.hero) }));
  }

  async load(id) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new TypeError("主题 ID 无效");
    const candidates = [
      { root: this.userRoot, source: "user" },
      { root: this.bundledRoot, source: "bundled" },
    ];
    for (const candidate of candidates) {
      const directory = join(candidate.root, id);
      try {
        const manifest = validateTheme(JSON.parse(await readFile(join(directory, "theme.json"), "utf8")), { expectedId: id });
        return { ...manifest, source: candidate.source, directory };
      } catch (error) {
        if (error.code === "ENOENT") continue;
        throw error;
      }
    }
    const error = new Error(`找不到主题：${id}`);
    error.code = "THEME_NOT_FOUND";
    throw error;
  }

  async create({ name, imageDataUrl, palette, material, composition, copy, welcome, sidebar }) {
    const image = await decodeImageDataUrl(imageDataUrl);
    const id = `${slug(name)}-${randomBytes(4).toString("hex")}`;
    const hero = image ? `hero${image.extension}` : null;
    const manifest = validateTheme({
      schemaVersion: 1,
      id,
      name,
      palette,
      material,
      composition,
      copy,
      welcome,
      sidebar,
      hero,
    });
    await this.initialize();
    const destination = join(this.userRoot, id);
    const temporary = `${destination}.tmp-${process.pid}-${randomBytes(3).toString("hex")}`;
    await mkdir(temporary, { recursive: true, mode: 0o700 });
    try {
      if (image) await writeFile(join(temporary, hero), image.bytes, { mode: 0o600 });
      await writeFile(join(temporary, "theme.json"), `${JSON.stringify(manifest, null, 2)}\n`, { mode: 0o600 });
      await rename(temporary, destination);
    } catch (error) {
      await rm(temporary, { recursive: true, force: true });
      throw error;
    }
    return { ...manifest, source: "user", hasHero: Boolean(hero) };
  }

  async duplicate(id, overrides = {}) {
    const source = await this.load(id);
    let imageDataUrl = null;
    if (source.hero) {
      const bytes = await readFile(join(source.directory, source.hero));
      const extension = extname(source.hero).toLowerCase();
      const mime = extension === ".png" ? "image/png" : extension === ".webp" ? "image/webp" : "image/jpeg";
      imageDataUrl = `data:${mime};base64,${bytes.toString("base64")}`;
    }
    return this.create({ ...source, ...overrides, imageDataUrl });
  }

  async delete(id) {
    const theme = await this.load(id);
    if (theme.source !== "user") throw new Error("内置主题不能删除");
    const target = resolve(this.userRoot, id);
    if (!inside(this.userRoot, target) || target === this.userRoot) throw new Error("拒绝删除主题目录之外的路径");
    await rm(target, { recursive: true, force: true });
    return { deleted: id };
  }

  async heroBytes(theme) {
    if (!theme.hero) return null;
    const candidate = join(theme.directory, theme.hero);
    const info = await stat(candidate);
    if (!info.isFile() || info.size > MAX_IMAGE_BYTES) throw new Error("主题图片无效");
    return readFile(candidate);
  }

  async exportHero(id) {
    const theme = await this.load(id);
    if (!theme.hero) return null;
    return {
      bytes: await this.heroBytes(theme),
      extension: extname(theme.hero).toLowerCase(),
    };
  }

  async importFile({ name, imagePath, palette, material, composition, copy, welcome, sidebar }) {
    const info = await stat(imagePath);
    if (!info.isFile() || info.size < 1 || info.size > MAX_IMAGE_BYTES) throw new Error("主题图片无效");
    const extension = extname(imagePath).toLowerCase();
    const mime = extension === ".png" ? "image/png" : extension === ".webp" ? "image/webp" : "image/jpeg";
    const bytes = await readFile(imagePath);
    return this.create({
      name,
      imageDataUrl: `data:${mime};base64,${bytes.toString("base64")}`,
      palette,
      material,
      composition,
      copy,
      welcome,
      sidebar,
    });
  }
}

export { atomicJson };
