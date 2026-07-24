import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const PRODUCT_NAME = "Codex Theme Studio";
export const PRODUCT_ID = "codex-theme-studio";
export const THEME_SCHEMA_VERSION = 1;
export const DEFAULT_THEME_ID = "studio-night";
export const LOOPBACK_HOST = "127.0.0.1";
export const MAX_JSON_BYTES = 12 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export const sourceRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

export function resolvePaths({ home = homedir() } = {}) {
  const dataRoot = join(home, "Library", "Application Support", "CodexThemeStudio");
  return {
    dataRoot,
    themesRoot: join(dataRoot, "themes"),
    petProfilePath: join(dataRoot, "pet-profile.json"),
    statePath: join(dataRoot, "state.json"),
    runtimePath: join(dataRoot, "runtime.json"),
    diagnosticsPath: join(dataRoot, "diagnostics.log"),
    bundledThemesRoot: join(sourceRoot, "themes"),
    webRoot: join(sourceRoot, "src", "web"),
  };
}
