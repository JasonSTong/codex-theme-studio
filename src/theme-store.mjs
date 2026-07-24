import { randomBytes } from "node:crypto";
import {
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

export async function decodeImageDataUrl(value) {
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

function themeManifest(id, input, hero, widgets = [], pet = input.pet) {
  return validateTheme({
    schemaVersion: 1,
    id,
    name: input.name,
    palette: input.palette,
    material: input.material,
    composition: input.composition,
    copy: input.copy,
    welcome: input.welcome,
    sidebar: input.sidebar,
    composer: input.composer,
    shell: input.shell,
    responsive: input.responsive,
    rightSidebar: input.rightSidebar,
    pet,
    surfaces: input.surfaces,
    typography: input.typography,
    widgets,
    hero,
  });
}

async function stageTheme(directory, manifest, image, widgetImages = [], petImages = []) {
  await mkdir(directory, { recursive: true, mode: 0o700 });
  if (image) await writeFile(join(directory, manifest.hero), image.bytes, { mode: 0o600 });
  await Promise.all(widgetImages.map(({ filename, image: widgetImage }) =>
    writeFile(join(directory, filename), widgetImage.bytes, { mode: 0o600 })));
  await Promise.all(petImages.map(({ filename, image: petImage }) =>
    writeFile(join(directory, filename), petImage.bytes, { mode: 0o600 })));
  await writeFile(join(directory, "theme.json"), `${JSON.stringify(manifest, null, 2)}\n`, { mode: 0o600 });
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
        let widgetAssetsValid = true;
        for (const widget of manifest.widgets) {
          if (!widget.image) continue;
          const candidate = join(directory, widget.image);
          const [realDirectory, realCandidate] = await Promise.all([realpath(directory), realpath(candidate)]);
          const info = await lstat(realCandidate);
          if (!inside(realDirectory, realCandidate) || !info.isFile() || info.size < 1 || info.size > MAX_IMAGE_BYTES) {
            widgetAssetsValid = false;
            break;
          }
        }
        if (!widgetAssetsValid) continue;
        let petAssetsValid = true;
        for (const petImage of [manifest.pet.image, manifest.pet.buddy?.image]) {
          if (!petImage) continue;
          const candidate = join(directory, petImage);
          const [realDirectory, realCandidate] = await Promise.all([realpath(directory), realpath(candidate)]);
          const info = await lstat(realCandidate);
          if (!inside(realDirectory, realCandidate) || !info.isFile() || info.size < 1 || info.size > MAX_IMAGE_BYTES) {
            petAssetsValid = false;
            break;
          }
        }
        if (!petAssetsValid) continue;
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

  async prepareWidgets(rawWidgets = [], current = null) {
    if (!Array.isArray(rawWidgets) || rawWidgets.length > 8) throw new TypeError("widgets 必须包含 0 到 8 个组件");
    const widgets = [];
    const images = [];
    const seen = new Set();
    for (const [index, rawWidget] of rawWidgets.entries()) {
      if (!rawWidget || typeof rawWidget !== "object" || Array.isArray(rawWidget)) throw new TypeError(`widgets[${index}] 必须是对象`);
      const id = rawWidget.id;
      if (typeof id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || id.length > 48 || seen.has(id)) {
        throw new TypeError("组件 ID 必须唯一且只能包含小写字母、数字和连字符");
      }
      seen.add(id);
      const type = rawWidget.type === "text" ? "text" : "image";
      let image = null;
      if (type === "image" && Object.hasOwn(rawWidget, "imageDataUrl") && rawWidget.imageDataUrl != null) {
        image = await decodeImageDataUrl(rawWidget.imageDataUrl);
      } else if (type === "image") {
        const currentWidget = current?.widgets?.find((candidate) => candidate.id === id);
        if (currentWidget?.image) {
          const extension = extname(currentWidget.image).toLowerCase();
          image = { bytes: await this.widgetBytes(current, id), extension };
        }
      }
      if (type === "image" && !image) throw new TypeError(`图片组件 ${id} 缺少图片数据`);
      const filename = image ? `widget-${id}${image.extension}` : null;
      widgets.push({
        id,
        type,
        name: rawWidget.name,
        image: filename,
        text: type === "text" ? rawWidget.text : null,
        orientation: rawWidget.orientation,
        attachment: type === "image" ? rawWidget.attachment : "free",
        anchor: rawWidget.anchor,
        depth: rawWidget.depth,
        blur: rawWidget.blur,
        parallax: rawWidget.parallax,
        rotation: rawWidget.rotation,
        positionX: rawWidget.positionX,
        positionY: rawWidget.positionY,
        width: rawWidget.width,
        opacity: rawWidget.opacity,
        fit: rawWidget.fit,
      });
      if (image) images.push({ filename, image });
    }
    return { widgets, images };
  }

  async preparePet(rawPet = {}, current = null) {
    if (!rawPet || typeof rawPet !== "object" || Array.isArray(rawPet)) throw new TypeError("pet 必须是对象");
    const preparePetImage = async (raw, currentPet, basename) => {
      if (Object.hasOwn(raw, "imageDataUrl")) {
        const image = await decodeImageDataUrl(raw.imageDataUrl);
        return image ? { image, filename: `${basename}${image.extension}` } : null;
      }
      if (currentPet?.image) {
        const extension = extname(currentPet.image).toLowerCase();
        return { image: { bytes: await this.petBytes(current, currentPet === current?.pet ? "primary" : "buddy"), extension }, filename: `${basename}${extension}` };
      }
      return null;
    };
    if (rawPet.buddy != null && (typeof rawPet.buddy !== "object" || Array.isArray(rawPet.buddy))) {
      throw new TypeError("pet.buddy 必须是对象");
    }
    const rawBuddy = rawPet.buddy ?? {};
    const primary = await preparePetImage(rawPet, current?.pet, "pet-primary");
    const buddy = await preparePetImage(rawBuddy, current?.pet?.buddy, "pet-buddy");
    const images = [primary, buddy].filter(Boolean);
    return {
      pet: {
        ...rawPet,
        image: primary?.filename ?? null,
        buddy: {
          ...rawBuddy,
          image: buddy?.filename ?? null,
        },
      },
      images,
    };
  }

  async create({ name, imageDataUrl, palette, material, composition, copy, welcome, sidebar, composer, shell, responsive, rightSidebar, pet, surfaces, typography, widgets = [] }) {
    const image = await decodeImageDataUrl(imageDataUrl);
    const id = `${slug(name)}-${randomBytes(4).toString("hex")}`;
    const hero = image ? `hero${image.extension}` : null;
    const widgetAssets = await this.prepareWidgets(widgets);
    const petAsset = await this.preparePet(pet);
    const manifest = themeManifest(id, { name, palette, material, composition, copy, welcome, sidebar, composer, shell, responsive, rightSidebar, pet, surfaces, typography }, hero, widgetAssets.widgets, petAsset.pet);
    await this.initialize();
    const destination = join(this.userRoot, id);
    const temporary = `${destination}.tmp-${process.pid}-${randomBytes(3).toString("hex")}`;
    try {
      await stageTheme(temporary, manifest, image, widgetAssets.images, petAsset.images);
      await rename(temporary, destination);
    } catch (error) {
      await rm(temporary, { recursive: true, force: true });
      throw error;
    }
    return { ...manifest, source: "user", hasHero: Boolean(hero) };
  }

  async update(id, changes) {
    const current = await this.load(id);
    if (current.source !== "user") throw new Error("内置主题不能修改");

    const input = { ...current, ...changes };
    let image = null;
    if (Object.hasOwn(changes, "imageDataUrl")) {
      image = await decodeImageDataUrl(changes.imageDataUrl);
    } else if (current.hero) {
      const extension = extname(current.hero).toLowerCase();
      image = { bytes: await this.heroBytes(current), extension };
    }
    const hero = image ? `hero${image.extension}` : null;
    const widgetAssets = await this.prepareWidgets(input.widgets ?? [], current);
    const petAsset = await this.preparePet(input.pet, current);
    const manifest = themeManifest(id, input, hero, widgetAssets.widgets, petAsset.pet);
    const destination = resolve(this.userRoot, id);
    if (!inside(this.userRoot, destination) || destination === this.userRoot) throw new Error("拒绝修改主题目录之外的路径");

    const nonce = `${process.pid}-${randomBytes(3).toString("hex")}`;
    const temporary = `${destination}.tmp-${nonce}`;
    const backup = `${destination}.backup-${nonce}`;
    let originalMoved = false;
    try {
      await stageTheme(temporary, manifest, image, widgetAssets.images, petAsset.images);
      await rename(destination, backup);
      originalMoved = true;
      await rename(temporary, destination);
      await rm(backup, { recursive: true, force: true }).catch(() => {});
    } catch (error) {
      await rm(temporary, { recursive: true, force: true });
      if (originalMoved) {
        try {
          await rename(backup, destination);
        } catch (restoreError) {
          error.cause = restoreError;
        }
      }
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
    const widgets = await Promise.all(source.widgets.map(async (widget) => {
      if (!widget.image) return { ...widget };
      const bytes = await this.widgetBytes(source, widget.id);
      const extension = extname(widget.image).toLowerCase();
      const mime = extension === ".png" ? "image/png" : extension === ".webp" ? "image/webp" : "image/jpeg";
      return { ...widget, imageDataUrl: `data:${mime};base64,${bytes.toString("base64")}` };
    }));
    let pet = { ...source.pet };
    if (source.pet.image) {
      const bytes = await this.petBytes(source, "primary");
      const extension = extname(source.pet.image).toLowerCase();
      const mime = extension === ".png" ? "image/png" : extension === ".webp" ? "image/webp" : "image/jpeg";
      pet.imageDataUrl = `data:${mime};base64,${bytes.toString("base64")}`;
    }
    if (source.pet.buddy?.image) {
      const bytes = await this.petBytes(source, "buddy");
      const extension = extname(source.pet.buddy.image).toLowerCase();
      const mime = extension === ".png" ? "image/png" : extension === ".webp" ? "image/webp" : "image/jpeg";
      pet = {
        ...pet,
        buddy: {
          ...source.pet.buddy,
          imageDataUrl: `data:${mime};base64,${bytes.toString("base64")}`,
        },
      };
    }
    return this.create({ ...source, ...overrides, imageDataUrl, widgets: overrides.widgets ?? widgets, pet: overrides.pet ?? pet });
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

  async widgetBytes(theme, widgetId) {
    const widget = theme.widgets.find((candidate) => candidate.id === widgetId);
    if (!widget?.image) return null;
    const candidate = join(theme.directory, widget.image);
    const [realDirectory, realCandidate] = await Promise.all([realpath(theme.directory), realpath(candidate)]);
    if (!inside(realDirectory, realCandidate)) throw new Error("图片组件路径无效");
    const info = await stat(realCandidate);
    if (!info.isFile() || info.size < 1 || info.size > MAX_IMAGE_BYTES) throw new Error("图片组件无效");
    return readFile(realCandidate);
  }

  async exportWidget(id, widgetId) {
    const theme = await this.load(id);
    const widget = theme.widgets.find((candidate) => candidate.id === widgetId);
    if (!widget?.image) return null;
    return {
      bytes: await this.widgetBytes(theme, widgetId),
      extension: extname(widget.image).toLowerCase(),
    };
  }

  async petBytes(theme, slot = "primary") {
    const pet = slot === "buddy" ? theme.pet?.buddy : theme.pet;
    if (!pet?.image) return null;
    const candidate = join(theme.directory, pet.image);
    const [realDirectory, realCandidate] = await Promise.all([realpath(theme.directory), realpath(candidate)]);
    if (!inside(realDirectory, realCandidate)) throw new Error("宠物图片路径无效");
    const info = await stat(realCandidate);
    if (!info.isFile() || info.size < 1 || info.size > MAX_IMAGE_BYTES) throw new Error("宠物图片无效");
    return readFile(realCandidate);
  }

  async exportPet(id, slot = "primary") {
    const theme = await this.load(id);
    const pet = slot === "buddy" ? theme.pet?.buddy : theme.pet;
    if (!pet?.image) return null;
    return {
      bytes: await this.petBytes(theme, slot),
      extension: extname(pet.image).toLowerCase(),
    };
  }

  async importFile({ name, imagePath, palette, material, composition, copy, welcome, sidebar, composer, widgets }) {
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
      composer,
      widgets,
    });
  }
}

export { atomicJson };
