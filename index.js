/**
 * @lczment/dsh-theme-endfield — Host half.
 *
 * 1. Persists theme settings to `<DSH_HOME>/endfield-theme.json` via
 *    `GET` / `POST` / `PUT /endfield-theme/config`.
 * 2. Serves curated Endfield fonts, UI textures, AnimationClip JSONs, and
 *    UI sound effects under `/endfield-theme/assets/*` with strict path-traversal
 *    protection.
 */
import { mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ASSETS_ROOT = resolve(__dirname, "assets");
const MAX_BODY_BYTES = 16 * 1024;

export const DEFAULT_CONFIG = Object.freeze({
  enabled: true,
  preset: "follow", // "follow" | "light" | "dark"
  chamfer: "full", // "full" | "subtle" | "off"
  hudChrome: true,
  gridCanvas: true,
  gridOpacity: 0.55,
  motion: "extreme", // "extreme" | "standard" | "reduced"
  bootIntro: true,
  fonts: "full", // "full" | "system"
  sfxEnabled: true,
  sfxVolume: 0.45,
  radialSettings: true,
  heroStage: true,
  clickRipple: true,
});

const PRESETS = new Set(["follow", "light", "dark"]);
const CHAMFERS = new Set(["full", "subtle", "off"]);
const MOTIONS = new Set(["extreme", "standard", "reduced"]);
const FONTS = new Set(["full", "system"]);

const MIME_TYPES = {
  ".woff2": "font/woff2",
  ".otf": "font/otf",
  ".ttf": "font/ttf",
  ".png": "image/png",
  ".svg": "image/svg+xml; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".json": "application/json; charset=utf-8",
};

export const name = "dsh-theme-endfield";
export const inject = ["webServer"];

export function resolveConfigPath(env = process.env) {
  const home = env.DSH_HOME && env.DSH_HOME.trim() !== "" ? env.DSH_HOME : join(homedir(), ".dsh");
  return join(home, "endfield-theme.json");
}

export function sanitizeConfig(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const clamp = (n, min, max, fb) =>
    typeof n === "number" && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fb;
  return {
    enabled: typeof src.enabled === "boolean" ? src.enabled : DEFAULT_CONFIG.enabled,
    preset: PRESETS.has(src.preset) ? src.preset : DEFAULT_CONFIG.preset,
    chamfer: CHAMFERS.has(src.chamfer) ? src.chamfer : DEFAULT_CONFIG.chamfer,
    hudChrome: typeof src.hudChrome === "boolean" ? src.hudChrome : DEFAULT_CONFIG.hudChrome,
    gridCanvas: typeof src.gridCanvas === "boolean" ? src.gridCanvas : DEFAULT_CONFIG.gridCanvas,
    gridOpacity: Number(clamp(src.gridOpacity, 0, 1, DEFAULT_CONFIG.gridOpacity).toFixed(2)),
    motion: MOTIONS.has(src.motion) ? src.motion : DEFAULT_CONFIG.motion,
    bootIntro: typeof src.bootIntro === "boolean" ? src.bootIntro : DEFAULT_CONFIG.bootIntro,
    fonts: FONTS.has(src.fonts) ? src.fonts : DEFAULT_CONFIG.fonts,
    sfxEnabled: typeof src.sfxEnabled === "boolean" ? src.sfxEnabled : DEFAULT_CONFIG.sfxEnabled,
    sfxVolume: Number(clamp(src.sfxVolume, 0, 1, DEFAULT_CONFIG.sfxVolume).toFixed(2)),
    radialSettings: typeof src.radialSettings === "boolean" ? src.radialSettings : DEFAULT_CONFIG.radialSettings,
    heroStage: typeof src.heroStage === "boolean" ? src.heroStage : DEFAULT_CONFIG.heroStage,
    clickRipple: typeof src.clickRipple === "boolean" ? src.clickRipple : DEFAULT_CONFIG.clickRipple,
  };
}

async function readConfig(env = process.env) {
  try {
    const raw = await readFile(resolveConfigPath(env), "utf8");
    return sanitizeConfig(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

async function writeConfig(next, env = process.env) {
  const clean = sanitizeConfig(next);
  const file = resolveConfigPath(env);
  await mkdir(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmp, `${JSON.stringify(clean, null, 2)}\n`, "utf8");
  await rename(tmp, file);
  return clean;
}

function sendJson(response, status, value) {
  const body = JSON.stringify(value);
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "content-length": Buffer.byteLength(body),
  });
  response.end(body);
}

async function readJsonBody(request) {
  const chunks = [];
  let total = 0;
  for await (const chunk of request) {
    total += chunk.length;
    if (total > MAX_BODY_BYTES) throw new Error("request body too large");
    chunks.push(chunk);
  }
  if (chunks.length === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export function resolveSafeAssetPath(urlPathname) {
  const prefix = "/endfield-theme/assets/";
  if (!urlPathname || !urlPathname.startsWith(prefix)) return null;
  let rel;
  try {
    rel = decodeURIComponent(urlPathname.slice(prefix.length));
  } catch {
    return null;
  }
  if (!rel || rel.includes("\0") || rel.startsWith("/") || rel.startsWith("\\") || rel.includes(":")) {
    return null;
  }
  const normalizedParts = rel.replace(/\\/g, "/").split("/");
  if (normalizedParts.some((p) => p === "" || p === "." || p === "..")) return null;
  const target = resolve(ASSETS_ROOT, ...normalizedParts);
  if (!target.startsWith(ASSETS_ROOT + sep)) return null;
  return target;
}

export function apply(ctx) {
  const server = ctx.webServer;

  ctx.effect(() =>
    server.register({
      kind: "exact",
      path: "/endfield-theme/config",
      handler: async (request, response) => {
        try {
          if (request.method === "GET") {
            sendJson(response, 200, { config: await readConfig() });
            return;
          }
          if (request.method === "POST" || request.method === "PUT") {
            const current = await readConfig();
            const patch = await readJsonBody(request);
            const saved = await writeConfig({ ...current, ...(patch && typeof patch === "object" ? patch : {}) });
            sendJson(response, 200, { config: saved });
            return;
          }
          sendJson(response, 405, { error: "Method not allowed" });
        } catch (err) {
          sendJson(response, 400, { error: String((err && err.message) || err) });
        }
      },
    }),
  );

  ctx.effect(() =>
    server.register({
      kind: "exact",
      path: "/endfield-theme/health",
      handler: (request, response) => {
        if (request.method !== "GET") {
          sendJson(response, 405, { error: "Method not allowed" });
          return;
        }
        sendJson(response, 200, { ok: true, version: "2.0.0", assetsRoot: true });
      },
    }),
  );

  ctx.effect(() =>
    server.register({
      kind: "prefix",
      path: "/endfield-theme/assets",
      handler: async (request, response) => {
        if (request.method !== "GET" && request.method !== "HEAD") {
          sendJson(response, 405, { error: "Method not allowed" });
          return;
        }
        const urlPath = (request.url || "").split("?")[0];
        const filePath = resolveSafeAssetPath(urlPath);
        if (!filePath) {
          sendJson(response, 403, { error: "Forbidden asset path" });
          return;
        }
        try {
          const st = await stat(filePath);
          if (!st.isFile()) {
            sendJson(response, 404, { error: "Not found" });
            return;
          }
          const ext = extname(filePath).toLowerCase();
          const mime = MIME_TYPES[ext] || "application/octet-stream";
          const data = request.method === "HEAD" ? null : await readFile(filePath);
          response.writeHead(200, {
            "content-type": mime,
            "content-length": st.size,
            "cache-control": "public, max-age=3600",
          });
          response.end(data);
        } catch {
          sendJson(response, 404, { error: "Asset not found" });
        }
      },
    }),
  );
}
