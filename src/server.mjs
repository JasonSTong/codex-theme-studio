import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { LOOPBACK_HOST, MAX_JSON_BYTES, resolvePaths } from "./config.mjs";
import { ThemeStore } from "./theme-store.mjs";
import { PetProfileStore } from "./pet-profile-store.mjs";
import { RuntimeState } from "./runtime-state.mjs";
import { DiagnosticLog } from "./diagnostic-log.mjs";
import { CodexAppController } from "./codex/app-controller.mjs";
import { ThemeSupervisor } from "./codex/supervisor.mjs";
import { NativePetBridge } from "./codex/native-pet-bridge.mjs";
import { PetSocialBridge } from "./codex/pet-social-bridge.mjs";
import { authorizeRequest, createAccessToken, SECURITY_HEADERS } from "./security.mjs";

const runFile = promisify(execFile);
const PET_ASSET_FILES = [
  "pixel-tanjiro.png",
  "pixel-tanjiro-sheet-v4.png",
  "pixel-nezuko.png",
  "pixel-nezuko-sheet.png",
  "pixel-hunter-fox.png",
  "pixel-cloud-qilin.png",
  "pixel-cyber-cat.png",
  "pixel-star-owl.png",
  "pixel-frieren.png",
  "pixel-frieren-sheet.png",
  "pixel-anya.png",
  "pixel-anya-sheet.png",
  "pixel-turbo-granny.png",
  "pixel-turbo-granny-sheet.png",
  "pixel-tachikoma.png",
  "pixel-tachikoma-sheet.png",
  "pixel-han-li.png",
  "pixel-han-li-sheet.png",
  "pixel-igris.png",
  "pixel-igris-sheet.png",
];
const STATIC_FILES = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/app.js", ["app.js", "text/javascript; charset=utf-8"]],
  ["/styles.css", ["styles.css", "text/css; charset=utf-8"]],
  ["/favicon.svg", ["favicon.svg", "image/svg+xml"]],
  ...PET_ASSET_FILES.map((file) => [`/assets/pets/${file}`, [`assets/pets/${file}`, "image/png"]]),
]);

function write(response, status, body, headers = {}) {
  response.writeHead(status, { ...SECURITY_HEADERS, ...headers });
  response.end(body);
}

function json(response, status, value) {
  write(response, status, JSON.stringify(value), { "Content-Type": "application/json; charset=utf-8" });
}

async function readJson(request) {
  const contentType = request.headers["content-type"] ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    const error = new Error("请求必须使用 application/json");
    error.status = 415;
    throw error;
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_JSON_BYTES) {
      const error = new Error("请求内容过大");
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    const error = new Error("JSON 格式无效");
    error.status = 400;
    throw error;
  }
}

function routeId(pathname, suffix = "") {
  const escaped = suffix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`^/api/themes/([a-z0-9-]+)${escaped}$`).exec(pathname);
  return match?.[1] ?? null;
}

function widgetImageRoute(pathname) {
  const match = /^\/api\/themes\/([a-z0-9-]+)\/widgets\/([a-z0-9-]+)\/image$/.exec(pathname);
  return match ? { themeId: match[1], widgetId: match[2] } : null;
}

function petImageRoute(pathname) {
  const match = /^\/api\/themes\/([a-z0-9-]+)\/pets\/(primary|buddy)\/image$/.exec(pathname);
  return match ? { themeId: match[1], slot: match[2] } : null;
}

function imageMime(extension) {
  if (extension === ".png") return "image/png";
  if (extension === ".webp") return "image/webp";
  return "image/jpeg";
}

export async function createApplication({ home, dependencies = {} } = {}) {
  const paths = resolvePaths({ home });
  const runtimeState = dependencies.runtimeState ?? new RuntimeState(paths.runtimePath);
  const diagnostics = dependencies.diagnostics ?? new DiagnosticLog(paths.diagnosticsPath);
  const themeStore = dependencies.themeStore ?? new ThemeStore({
    userRoot: paths.themesRoot,
    bundledRoot: paths.bundledThemesRoot,
  });
  await themeStore.initialize();
  const petProfileStore = dependencies.petProfileStore ?? new PetProfileStore(paths.petProfilePath);
  await petProfileStore.initialize();
  const appController = dependencies.appController ?? new CodexAppController({ runtimeState, diagnostics });
  const nativePetBridge = dependencies.nativePetBridge ?? new NativePetBridge();
  const petSocialBridge = dependencies.petSocialBridge ?? new PetSocialBridge();
  const supervisor = dependencies.supervisor ?? new ThemeSupervisor({ themeStore, petProfileStore, appController, runtimeState, diagnostics, diagnosticsPath: paths.diagnosticsPath, nativePetBridge, petSocialBridge });
  await supervisor.initialize();
  return { paths, runtimeState, themeStore, petProfileStore, diagnostics, appController, nativePetBridge, petSocialBridge, supervisor };
}

export async function startServer({ port = 0, home, openBrowser = true, token = createAccessToken(), dependencies = {} } = {}) {
  const application = await createApplication({ home, dependencies });
  const { paths, themeStore, petProfileStore, supervisor } = application;

  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, `http://${request.headers.host ?? "127.0.0.1"}`);
      const staticFile = STATIC_FILES.get(url.pathname);
      if (request.method === "GET" && staticFile) {
        const [file, contentType] = staticFile;
        write(response, 200, await readFile(join(paths.webRoot, file)), { "Content-Type": contentType });
        return;
      }

      if (!url.pathname.startsWith("/api/")) {
        json(response, 404, { error: "Not found" });
        return;
      }

      const authorization = authorizeRequest(request, { token, port: server.address().port });
      if (!authorization.ok) {
        json(response, authorization.status, { error: authorization.message });
        return;
      }

      if (request.method === "GET" && url.pathname === "/api/bootstrap") {
        const [themes, petProfile, status] = await Promise.all([themeStore.list(), petProfileStore.read(), supervisor.status()]);
        json(response, 200, { themes, petProfile, status });
        return;
      }

      if (request.method === "GET" && url.pathname === "/api/status") {
        json(response, 200, await supervisor.status());
        return;
      }

      if (request.method === "GET" && url.pathname === "/api/pet-profile") {
        json(response, 200, await petProfileStore.read());
        return;
      }

      if (request.method === "PUT" && url.pathname === "/api/pet-profile") {
        json(response, 200, await petProfileStore.save(await readJson(request)));
        return;
      }

      if (request.method === "POST" && url.pathname === "/api/pet/apply") {
        const input = await readJson(request);
        json(response, 200, await supervisor.applyPetProfile({ forceRestart: input.forceRestart === true }));
        return;
      }

      if (request.method === "POST" && url.pathname === "/api/themes") {
        const created = await themeStore.create(await readJson(request));
        json(response, 201, created);
        return;
      }

      const updateId = routeId(url.pathname);
      if (request.method === "PUT" && updateId) {
        json(response, 200, await themeStore.update(updateId, await readJson(request)));
        return;
      }

      const imageId = routeId(url.pathname, "/image");
      if (request.method === "GET" && imageId) {
        const image = await themeStore.exportHero(imageId);
        if (!image) {
          json(response, 404, { error: "主题没有背景图片" });
          return;
        }
        write(response, 200, image.bytes, { "Content-Type": imageMime(image.extension) });
        return;
      }

      const widgetImage = widgetImageRoute(url.pathname);
      if (request.method === "GET" && widgetImage) {
        const image = await themeStore.exportWidget(widgetImage.themeId, widgetImage.widgetId);
        if (!image) {
          json(response, 404, { error: "找不到图片组件" });
          return;
        }
        write(response, 200, image.bytes, { "Content-Type": imageMime(image.extension) });
        return;
      }

      const petImageId = routeId(url.pathname, "/pet/image");
      if (request.method === "GET" && petImageId) {
        const image = await themeStore.exportPet(petImageId);
        if (!image) {
          json(response, 404, { error: "主题没有宠物图片" });
          return;
        }
        write(response, 200, image.bytes, { "Content-Type": imageMime(image.extension) });
        return;
      }

      const petImage = petImageRoute(url.pathname);
      if (request.method === "GET" && petImage) {
        const image = await themeStore.exportPet(petImage.themeId, petImage.slot);
        if (!image) {
          json(response, 404, { error: "主题没有宠物图片" });
          return;
        }
        write(response, 200, image.bytes, { "Content-Type": imageMime(image.extension) });
        return;
      }

      const applyId = routeId(url.pathname, "/apply");
      if (request.method === "POST" && applyId) {
        const input = await readJson(request);
        json(response, 200, await supervisor.apply(applyId, { forceRestart: input.forceRestart === true }));
        return;
      }

      const deleteId = routeId(url.pathname);
      if (request.method === "DELETE" && deleteId) {
        if (deleteId === supervisor.activeThemeId) await supervisor.pause();
        json(response, 200, await themeStore.delete(deleteId));
        return;
      }

      if (request.method === "POST" && url.pathname === "/api/pause") {
        await readJson(request);
        json(response, 200, await supervisor.pause());
        return;
      }

      json(response, 404, { error: "Not found" });
    } catch (error) {
      json(response, error.status ?? (error.code === "THEME_NOT_FOUND" ? 404 : 500), {
        error: error.message ?? "服务器错误",
      });
    }
  });

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, LOOPBACK_HOST, resolve);
  });
  const actualPort = server.address().port;
  const url = `http://${LOOPBACK_HOST}:${actualPort}/?token=${encodeURIComponent(token)}`;
  await supervisor.refreshActiveRuntime?.();
  if (openBrowser) await runFile("/usr/bin/open", [url]);

  return {
    ...application,
    server,
    token,
    port: actualPort,
    url,
    async close() {
      supervisor.close();
      await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    },
  };
}
