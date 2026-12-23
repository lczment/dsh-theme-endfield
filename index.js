/**
 * @lczment/dsh-theme-endfield — Host half.
 *
 * 1. Persists theme settings to `<DSH_HOME>/endfield-theme.json` via
 *    `GET` / `POST` / `PUT /endfield-theme/config`.
 * 2. Serves curated Endfield fonts, UI textures, AnimationClip JSONs, and
 *    UI sound effects under `/endfield-theme/assets/*` with strict path-traversal
 *    protection.
 * 3. Stores and serves user-uploaded custom images/backgrounds under
 *    `<DSH_HOME>/endfield-theme-media/` via `/endfield-theme/media`.
 */
import { mkdir, readdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ASSETS_ROOT = resolve(__dirname, "assets");
const MAX_BODY_BYTES = 16 * 1024;
const MAX_MEDIA_BYTES = 12 * 1024 * 1024;

export const DEFAULT_CONFIG = Object.freeze({
  enabled: true,
  preset: "follow", // "follow" | "light" | "dark"
  chamfer: "full", // "full" | "subtle" | "off"
  nativeRadius: false,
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
  settingsPlate: "industrial",
  operatorName: "",
  cardArt: "standard",
  watchKeys: ["new", "agent", "palette", "market"],
  customWatchBg: "",
  customLandingBg: "",
  landingOverlay: "",
  landingMusic: "",
  sceneMotion: true,
  customLandingTitle: "自定义场景",
  customLandingLabel: "CUSTOM",
  customAvatar: "",
  assistantName: "PRTS",
  customAssistantAvatar: "",
});

const PRESETS = new Set(["follow", "light", "dark"]);
const CHAMFERS = new Set(["full", "subtle", "off"]);
const MOTIONS = new Set(["extreme", "standard", "reduced"]);
const FONTS = new Set(["full", "system"]);

const MEDIA_SLOT_TO_KEY = Object.freeze({
  watchBg: "customWatchBg",
  landingBg: "customLandingBg", overlay: "landingOverlay", music: "landingMusic",
  avatar: "customAvatar",
  assistantAvatar: "customAssistantAvatar",
});
const ALLOWED_MEDIA_SLOTS = new Set(Object.keys(MEDIA_SLOT_TO_KEY));

const MEDIA_MIME_TO_EXT = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const MIME_TYPES = {
  ".woff2": "font/woff2",
  ".otf": "font/otf",
  ".ttf": "font/ttf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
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

export function resolveMediaDir(env = process.env) {
  return resolve(dirname(resolveConfigPath(env)), "endfield-theme-media");
}

function sanitizeMediaUrl(val) {
  if (typeof val !== "string") return "";
  const s = val.trim();
  if (!s || s.length > 512 || s.includes("\0") || s.includes("..")) return "";
  if (s.startsWith("/endfield-theme/media/") || s.startsWith("https://") || s.startsWith("http://")) {
    return s;
  }
  return "";
}

export function sanitizeConfig(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const clamp = (n, min, max, fb) =>
    typeof n === "number" && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fb;
  return {
    enabled: typeof src.enabled === "boolean" ? src.enabled : DEFAULT_CONFIG.enabled,
    preset: PRESETS.has(src.preset) ? src.preset : DEFAULT_CONFIG.preset,
    chamfer: CHAMFERS.has(src.chamfer) ? src.chamfer : DEFAULT_CONFIG.chamfer,
    nativeRadius: typeof src.nativeRadius === "boolean" ? src.nativeRadius : DEFAULT_CONFIG.nativeRadius,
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
    settingsPlate: ["industrial", "scene", "plain"].includes(src.settingsPlate) ? src.settingsPlate : "industrial",
    operatorName: typeof src.operatorName === "string" ? src.operatorName.replace(/[\x00-\x1f\x7f]/g, "").trim().slice(0, 24) : "",
    cardArt: ["standard", "ridge", "relay"].includes(src.cardArt) ? src.cardArt : "standard",
    watchKeys: DEFAULT_CONFIG.watchKeys.map((fallback, i) => {
      const key = src.watchKeys?.[i];
      return ["new","agent","palette","market","model","archive","workspace","theme","account"].includes(key) ? key : fallback;
    }),
    customWatchBg: sanitizeMediaUrl(src.customWatchBg),
    landingOverlay: sanitizeMediaUrl(src.landingOverlay),
    landingMusic: typeof src.landingMusic === "string" && /^\/endfield-theme\/media\/music\.mp3(?:\?v=\d+)?$/.test(src.landingMusic) ? src.landingMusic : "",
    sceneMotion: src.sceneMotion !== false,
    customLandingBg: sanitizeMediaUrl(src.customLandingBg),
    customLandingTitle: typeof src.customLandingTitle === "string" ? src.customLandingTitle.replace(/[\x00-\x1f\x7f]/g, "").trim().slice(0, 24) || "自定义场景" : "自定义场景",
    customLandingLabel: typeof src.customLandingLabel === "string" ? src.customLandingLabel.replace(/[\x00-\x1f\x7f]/g, "").trim().slice(0, 28) || "CUSTOM" : "CUSTOM",
    customAvatar: sanitizeMediaUrl(src.customAvatar),
    assistantName: typeof src.assistantName === "string" ? src.assistantName.replace(/[\x00-\x1f\x7f]/g, "").trim().slice(0, 24) || "PRTS" : "PRTS",
    customAssistantAvatar: sanitizeMediaUrl(src.customAssistantAvatar),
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

async function readBinaryBody(request, maxBytes) {
  const chunks = [];
  let total = 0;
  for await (const chunk of request) {
    total += chunk.length;
    if (total > maxBytes) throw new Error("media file too large (max 12 MB)");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

// An ID3 tag alone is not audio. Require a Layer III frame before
// replacing a previously playable track, even for direct media uploads.
function hasAudioFrame(buf) {
  let start = 0;
  if (buf.length >= 10 && buf.toString("ascii",0,3) === "ID3") {
    start = 10 + ((buf[6]&127)<<21) + ((buf[7]&127)<<14) + ((buf[8]&127)<<7) + (buf[9]&127);
  }
  const end = Math.min(buf.length - 24,start + 4096);
  for (let i = start; i < end; i++) {
    if (buf[i] !== 255 || (buf[i+1] & 0xe6) !== 0xe2 || (buf[i+1]&24) === 8) continue;
    const bitrate = buf[i+2] >> 4;
    if (bitrate > 0 && bitrate < 15 && (buf[i+2]&12) !== 12) return true;
  }
  return false;
}

function detectImageExt(buf, contentType) {
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return ".png";
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return ".jpg";
  }
  if (
    buf.length >= 12 &&
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    return ".webp";
  }
  if (buf.length >= 6 && (buf.toString("ascii", 0, 6) === "GIF89a" || buf.toString("ascii", 0, 6) === "GIF87a")) {
    return ".gif";
  }
  const ct = String(contentType || "").split(";")[0].trim().toLowerCase();
  return MEDIA_MIME_TO_EXT[ct] || null;
}

async function clearSlotFiles(mediaDir, slot) {
  try {
    const entries = await readdir(mediaDir);
    for (const f of entries) {
      if (f.startsWith(`${slot}.`)) {
        await unlink(join(mediaDir, f)).catch(() => {});
      }
    }
  } catch {}
}

function resolveSafeUnderRoot(rootDir, prefix, urlPathname) {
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
  const target = resolve(rootDir, ...normalizedParts);
  if (!target.startsWith(rootDir + sep)) return null;
  return target;
}

export function resolveSafeAssetPath(urlPathname) {
  return resolveSafeUnderRoot(ASSETS_ROOT, "/endfield-theme/assets/", urlPathname);
}

export function resolveSafeMediaPath(urlPathname, env = process.env) {
  return resolveSafeUnderRoot(resolveMediaDir(env), "/endfield-theme/media/", urlPathname);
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
      kind: "exact",
      path: "/endfield-theme/media",
      handler: async (request, response) => {
        try {
          const parsed = new URL(request.url || "", "http://127.0.0.1");
          const slot = parsed.searchParams.get("slot") || "";
          if (!ALLOWED_MEDIA_SLOTS.has(slot)) {
            sendJson(response, 400, { error: "Invalid media slot" });
            return;
          }
          const cfgKey = MEDIA_SLOT_TO_KEY[slot];
          const mediaDir = resolveMediaDir();

          if (request.method === "POST" || request.method === "PUT") {
            const buf = await readBinaryBody(request, MAX_MEDIA_BYTES);
            if (!buf.length) {
              sendJson(response, 400, { error: "Empty image body" });
              return;
            }
            const ext = slot === "music" ? (hasAudioFrame(buf) ? ".mp3" : null) : detectImageExt(buf, request.headers?.["content-type"]);
            if (!ext) {
              sendJson(response, 400, { error: slot === "music" ? "Expected MP3 audio" : "Unsupported image format" });
              return;
            }
            await mkdir(mediaDir, { recursive: true });
            await clearSlotFiles(mediaDir, slot);
            const filename = `${slot}${ext}`;
            const target = join(mediaDir, filename);
            const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
            await writeFile(tmp, buf);
            await rename(tmp, target);

            const url = `/endfield-theme/media/${filename}?v=${Date.now()}`;
            const current = await readConfig();
            const saved = await writeConfig({ ...current, [cfgKey]: url });
            sendJson(response, 200, { ok: true, url, config: saved });
            return;
          }

          if (request.method === "DELETE") {
            await clearSlotFiles(mediaDir, slot);
            const current = await readConfig();
            const saved = await writeConfig({ ...current, [cfgKey]: "" });
            sendJson(response, 200, { ok: true, url: "", config: saved });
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
      kind: "prefix",
      path: "/endfield-theme/media",
      handler: async (request, response) => {
        if (request.method !== "GET" && request.method !== "HEAD") {
          sendJson(response, 405, { error: "Method not allowed" });
          return;
        }
        const urlPath = (request.url || "").split("?")[0];
        const filePath = resolveSafeMediaPath(urlPath);
        if (!filePath) {
          sendJson(response, 403, { error: "Forbidden media path" });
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
          sendJson(response, 404, { error: "Media not found" });
        }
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
