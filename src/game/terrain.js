import { mulberry32 } from "./rng";

export const SURFACE_SIZE = 1700;
export const SURFACE_LIMIT = 720;

// ---- 2D value noise ----
function hash(x, y, s) {
  let h =
    Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 144665);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const sm = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function noise2(x, y, s) {
  const xi = Math.floor(x),
    yi = Math.floor(y);
  const fx = sm(x - xi),
    fy = sm(y - yi);
  return lerp(
    lerp(hash(xi, yi, s), hash(xi + 1, yi, s), fx),
    lerp(hash(xi, yi + 1, s), hash(xi + 1, yi + 1, s), fx),
    fy,
  );
}

// returns roughly 0..1
export function fbm2(x, y, s, oct = 5) {
  let v = 0,
    a = 0.5,
    f = 1,
    n = 0;
  for (let i = 0; i < oct; i++) {
    v += a * noise2(x * f, y * f, s + i * 17);
    n += a;
    f *= 2;
    a *= 0.5;
  }
  return v / n;
}

function baseHeight(x, z) {
  const hills = (fbm2(x * 0.0035, z * 0.0035, 11, 5) - 0.5) * 150;
  const detail = (fbm2(x * 0.03, z * 0.03, 23, 3) - 0.5) * 6;
  const wall = smoothstep(560, 780, Math.hypot(x, z)) * 160; // mountains ring the play area
  return hills + detail + wall;
}

// Flat areas around the places that matter
export const SITES = {
  ship: { x: 0, z: 0, r: 28 },
  wreck: { x: -100, z: -230, r: 26 },
  door: { x: 70, z: -470, r: 70 },
};
const SITE_LIST = Object.values(SITES);
SITE_LIST.forEach((s) => (s.h = baseHeight(s.x, s.z)));

export function heightAt(x, z) {
  let h = baseHeight(x, z);
  for (const s of SITE_LIST) {
    const w = 1 - smoothstep(s.r, s.r * 2.4, Math.hypot(x - s.x, z - s.z));
    if (w > 0) h += (s.h - h) * w;
  }
  return h;
}

export const FRAGMENT_SPOTS = [
  [-40, -120],
  [120, -200],
  [-190, -330],
  [160, -380],
  [-30, -430],
].map(([x, z]) => ({ x, z, y: heightAt(x, z) }));

// Resource nodes: 16 ferrite + 14 lumen, spread over the plain
export const NODES = (() => {
  const rand = mulberry32(913);
  const out = [];
  let tries = 0;
  while (out.length < 30 && tries < 900) {
    tries++;
    const a = rand() * Math.PI * 2;
    const d = 45 + Math.sqrt(rand()) * 470;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const amtRoll = rand();
    if (SITE_LIST.some((s) => Math.hypot(x - s.x, z - s.z) < s.r + 12))
      continue;
    if (FRAGMENT_SPOTS.some((f) => Math.hypot(x - f.x, z - f.z) < 10)) continue;
    if (out.some((n) => Math.hypot(n.x - x, n.z - z) < 24)) continue;
    const y = heightAt(x, z);
    if (
      Math.abs(heightAt(x + 3, z) - y) > 1.2 ||
      Math.abs(heightAt(x, z + 3) - y) > 1.2
    )
      continue;
    const i = out.length;
    const kind = i % 15 < 8 ? "ferrite" : "lumen";
    out.push({
      id: `n${i}`,
      kind,
      x,
      z,
      y,
      amount:
        kind === "ferrite"
          ? 4 + Math.floor(amtRoll * 5)
          : 3 + Math.floor(amtRoll * 4),
    });
  }
  return out;
})();

export function makeRocks(n, seed = 77) {
  const rand = mulberry32(seed);
  const out = [];
  let tries = 0;
  while (out.length < n && tries < n * 6) {
    tries++;
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * 700;
    const x = Math.cos(a) * d,
      z = Math.sin(a) * d;
    if (SITE_LIST.some((s) => Math.hypot(x - s.x, z - s.z) < s.r + 8)) continue;
    if (FRAGMENT_SPOTS.some((f) => Math.hypot(x - f.x, z - f.z) < 8)) continue;
    out.push({
      x,
      z,
      y: heightAt(x, z),
      s: 0.6 + rand() * rand() * 5,
      ry: rand() * 6.28,
      rx: rand() * 0.5,
    });
  }
  return out;
}

// Look of the surface, by planet type (the signal planet can be any of these)
export const SURFACE_STYLE = {
  rocky: {
    ground: ["#3b2f2a", "#5f5043", "#8d7a67", "#b5a38c"],
    rock: "#4a4038",
    horizon: "#8d939c",
    zenith: "#232b3a",
    sun: "#fff0dc",
  },
  desert: {
    ground: ["#8a5a2c", "#c28a4a", "#e3b872", "#f2d6a0"],
    rock: "#8a5a38",
    horizon: "#f0c99a",
    zenith: "#5f84b8",
    sun: "#fff3d6",
  },
  ocean: {
    ground: ["#c9b37a", "#5a8f45", "#3e7d3a", "#7a7a5a"],
    rock: "#6a6a60",
    horizon: "#b4d6ee",
    zenith: "#2c68b0",
    sun: "#fff8e8",
  },
  ice: {
    ground: ["#a9c8e8", "#dcecf8", "#f4fbff", "#c4dcf0"],
    rock: "#8fa8c0",
    horizon: "#d7eaf8",
    zenith: "#6a9ccf",
    sun: "#ffffff",
  },
};
export const styleFor = (type) => SURFACE_STYLE[type] || SURFACE_STYLE.rocky;
