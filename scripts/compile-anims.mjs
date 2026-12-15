import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const EXTRACTED_MAIN_DIR =
  "D:\\antigravity workspace\\endfield-extracted\\ui_animations_watch_settings\\clips\\main";
const OUT_PATH = join(ROOT, "assets", "anims", "endfield-clips.json");

function round4(n) {
  return Math.round(n * 10000) / 10000;
}

function quatToDegZ(x, y, z, w) {
  const n = Math.hypot(x, y, z, w) || 1;
  const nx = x / n;
  const ny = y / n;
  const nz = z / n;
  const nw = w / n;
  return (Math.atan2(2 * (nw * nz + nx * ny), 1 - 2 * (ny * ny + nz * nz)) * 180) / Math.PI;
}

function unwrapAngles(angles) {
  if (angles.length === 0) return [];
  const out = [angles[0]];
  for (let i = 1; i < angles.length; i++) {
    let d = angles[i] - angles[i - 1];
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    out.push(out[i - 1] + d);
  }
  return out;
}

function douglasPeuckerIndices(points, tol) {
  const n = points.length;
  if (n <= 2) return points.map((_, i) => i);

  const keep = new Uint8Array(n);
  keep[0] = 1;
  keep[n - 1] = 1;

  const stack = [[0, n - 1]];
  while (stack.length > 0) {
    const [start, end] = stack.pop();
    if (end - start <= 1) continue;
    const p0 = points[start];
    const p1 = points[end];
    const dt = p1.t - p0.t;
    let maxErr = -1;
    let maxIdx = -1;
    for (let i = start + 1; i < end; i++) {
      const u = dt > 1e-8 ? (points[i].t - p0.t) / dt : 0;
      const interp = p0.v + (p1.v - p0.v) * u;
      const err = Math.abs(points[i].v - interp);
      if (err > maxErr) {
        maxErr = err;
        maxIdx = i;
      }
    }
    if (maxErr > tol && maxIdx !== -1) {
      keep[maxIdx] = 1;
      stack.push([start, maxIdx], [maxIdx, end]);
    }
  }

  const indices = [];
  for (let i = 0; i < n; i++) {
    if (keep[i]) indices.push(i);
  }
  return indices;
}

function isConstantKeyframes(kfs) {
  if (!kfs || kfs.length <= 1) return true;
  const v0 = kfs[0].v;
  for (let i = 1; i < kfs.length; i++) {
    if (Math.abs(kfs[i].v - v0) > 1e-4) return false;
  }
  return true;
}

function compactKeyframes(kfs) {
  if (!kfs || kfs.length === 0) return [];
  return kfs.map((k) => ({
    t: round4(k.t),
    v: round4(k.v),
    inSlope: round4(k.inSlope || 0),
    outSlope: round4(k.outSlope || 0),
  }));
}

function compileWatchLoop(rawClip) {
  const byPath = new Map();
  for (const tr of rawClip.tracks || []) {
    if (!byPath.has(tr.path)) byPath.set(tr.path, {});
    byPath.get(tr.path)[tr.property] = tr.keyframes || [];
  }

  const tracks = [];
  for (const [path, props] of byPath.entries()) {
    const kx = props["m_LocalRotation.x"] || [];
    const ky = props["m_LocalRotation.y"] || [];
    const kz = props["m_LocalRotation.z"] || [];
    const kw = props["m_LocalRotation.w"] || [];
    const count = Math.min(kx.length, ky.length, kz.length, kw.length);
    if (count === 0) continue;

    const rawAngles = [];
    for (let i = 0; i < count; i++) {
      rawAngles.push(quatToDegZ(kx[i].v, ky[i].v, kz[i].v, kw[i].v));
    }
    const unwrapped = unwrapAngles(rawAngles);
    const points = unwrapped.map((v, i) => ({ t: kz[i].t, v }));
    const keptIdx = douglasPeuckerIndices(points, 0.04);

    const keyframes = keptIdx.map((idx, pos) => {
      const cur = points[idx];
      let slope = 0;
      if (pos > 0 && pos < keptIdx.length - 1) {
        const prev = points[keptIdx[pos - 1]];
        const next = points[keptIdx[pos + 1]];
        const isExtremum =
          (cur.v >= prev.v && cur.v >= next.v) ||
          (cur.v <= prev.v && cur.v <= next.v);
        if (!isExtremum) {
          const dt = next.t - prev.t;
          if (dt > 1e-6) slope = (next.v - prev.v) / dt;
        }
      }
      return {
        t: round4(cur.t),
        v: round4(cur.v),
        inSlope: round4(slope),
        outSlope: round4(slope),
      };
    });

    tracks.push({
      path: path || "<root>",
      property: "localEulerAnglesRaw.z",
      keyframes,
    });
  }

  return {
    duration: round4(rawClip.duration),
    sampleRate: rawClip.sampleRate || 60,
    loopTime: true,
    tracks,
  };
}

function compileStandardClip(rawClip, options = {}) {
  const dropConstantExtras = !!options.dropConstantExtras;
  const tracks = [];
  for (const tr of rawClip.tracks || []) {
    const kfs = tr.keyframes || [];
    const prop = tr.property;
    const isExtraProp =
      prop === "material._MainTex_ST.x" ||
      prop === "material._MainTex_ST.z" ||
      prop === "material._MainTex_ST.w" ||
      prop === "m_LocalScale.z";

    if (dropConstantExtras && isExtraProp && isConstantKeyframes(kfs)) {
      continue;
    }

    const out = {
      path: tr.path || "<root>",
      property: prop,
    };
    if (typeof tr.constantValue === "number") {
      out.constantValue = round4(tr.constantValue);
    }
    if (kfs.length > 0) {
      out.keyframes = compactKeyframes(kfs);
    } else {
      out.keyframes = [];
    }
    tracks.push(out);
  }

  return {
    duration: round4(rawClip.duration),
    sampleRate: rawClip.sampleRate || 30,
    loopTime: !!rawClip.loopTime,
    tracks,
  };
}

function run() {
  const existing = existsSync(OUT_PATH)
    ? JSON.parse(readFileSync(OUT_PATH, "utf8"))
    : {};

  const compiled = {};
  const preserveKeys = [
    "commondecoline_in",
    "btncommon_hover",
    "loginalertdialog_in",
    "loginalertdialog_out",
    "loadingicon_loop",
    "reddot_loop",
  ];
  for (const key of preserveKeys) {
    if (existing[key]) compiled[key] = existing[key];
  }

  const mainClipSpecs = [
    { name: "watch_in01", file: "watch_in01.json", dropConstantExtras: true },
    { name: "watch_loop", file: "watch_loop.json", mode: "watch_loop" },
    { name: "watch_out", file: "watch_out.json", dropConstantExtras: true },
    { name: "watch_exploreroot_loop", file: "watch_exploreroot_loop.json" },
    { name: "gamesetting_in", file: "gamesetting_in.json", dropConstantExtras: true },
    { name: "gamesetting_out", file: "gamesetting_out.json", dropConstantExtras: true },
    { name: "gamesetting_change", file: "gamesetting_change.json", dropConstantExtras: true },
    { name: "gamesetting_cell_in", file: "gamesetting_cell_in.json", dropConstantExtras: true },
    { name: "common_toggle_to_left01", file: "common_toggle_to_left01.json" },
    { name: "common_toggle_to_right01", file: "common_toggle_to_right01.json" },
  ];

  for (const spec of mainClipSpecs) {
    const fp = join(EXTRACTED_MAIN_DIR, spec.file);
    if (!existsSync(fp)) {
      throw new Error(`Missing extracted clip: ${fp}`);
    }
    const raw = JSON.parse(readFileSync(fp, "utf8"));
    compiled[spec.name] =
      spec.mode === "watch_loop"
        ? compileWatchLoop(raw)
        : compileStandardClip(raw, { dropConstantExtras: spec.dropConstantExtras });
  }

  // Keep the native PRTS left/right reveal together with its authored curves.
  const prtsDir = join(EXTRACTED_MAIN_DIR, "..", "..", "..", "ui_animations", "clips", "prts");
  for (const file of ["prtsdocument_in", "Prts_in"]) {
    const raw = JSON.parse(readFileSync(join(prtsDir, file + ".json"), "utf8"));
    compiled[file.toLowerCase()] = compileStandardClip(raw);
  }

  const outJson = JSON.stringify(compiled);
  writeFileSync(OUT_PATH, outJson, "utf8");
  const sizeKb = (Buffer.byteLength(outJson, "utf8") / 1024).toFixed(1);
  console.log(`Compiled ${Object.keys(compiled).length} clips -> ${OUT_PATH} (${sizeKb} KB)`);
  console.log("watch_loop tracks:", compiled.watch_loop.tracks.map((t) => `${t.path}(${t.keyframes.length} keys)`));
}

run();
