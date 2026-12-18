// Deep Sky: the catalog of everything beyond the Vesper system. Pure data, no rendering.
// Everything is seeded, so the sky is the same on every load and every device.
import { mulberry32 } from "./rng";
import { SYSTEM, SYSTEM_SEED } from "./systemGen";
import { mix, starClass } from "./universe";

export const SKY_RADIUS = 22000; // the backdrop shell, which follows the camera
const TAU = Math.PI * 2;
const rand = mulberry32(SYSTEM_SEED * 31 + 7);

function unit() {
  const z = rand() * 2 - 1;
  const p = rand() * TAU;
  const r = Math.sqrt(1 - z * z);
  return [r * Math.cos(p), z, r * Math.sin(p)];
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
function unitWithin(center, min, max) {
  for (;;) {
    const d = unit();
    const a = angle(d, center);
    if (a >= min && a <= max) return d;
  }
}

// ---------- Backdrop: far too distant to ever reach ----------
const GALAXY_HUES = [210, 28, 275, 190, 340, 45, 240];
export const GALAXIES = GALAXY_HUES.map((hue, i) => ({
  id: `gx${i}`,
  dir: unit(),
  size: 2600 + rand() * 2800,
  squash: 0.28 + rand() * 0.62, // how edge-on it looks
  rot: rand() * Math.PI,
  hue,
  arms: i % 3 === 2 ? 0 : 2 + (i % 2), // 0 = elliptical
  twist: 5 + rand() * 4,
  seed: SYSTEM_SEED + 101 * (i + 1),
}));

const NEBULA_HUES = [
  [330, 20],
  [200, 260],
  [140, 190],
  [20, 50],
  [270, 320],
  [170, 230],
];
export const NEBULAE = NEBULA_HUES.map(([hue1, hue2], i) => ({
  id: `nb${i}`,
  dir: unit(),
  size: 7000 + rand() * 5000,
  rot: rand() * TAU,
  hue1,
  hue2,
  seed: SYSTEM_SEED + 503 * (i + 1),
}));

export const BLACK_HOLE = { id: "bh0", dir: unit(), radius: 220 };
// A pulsar spins fast. The 47-second beat belongs to the door, not to the sky.
export const PULSAR = { id: "ps0", dir: unit(), period: 6 };

// ---------- Stars: 31 silent, one that is not, and the rest alive ----------
// The silent stars cluster in one patch of sky, as if the Silence is spreading from somewhere.
const SILENT_CENTER = unit();
const SILENT_CONE = 0.95; // radians
export const SILENT_COUNT = 31;
const TINTS = [
  [0.82, 0.88, 1],
  [1, 1, 1],
  [1, 0.95, 0.84],
  [1, 0.85, 0.63],
  [1, 0.72, 0.63],
];
export const STARS = {
  alive: Array.from({ length: 150 }, () => ({
    dir: unitWithin(SILENT_CENTER, SILENT_CONE, Math.PI),
    tint: TINTS[Math.floor(rand() * TINTS.length)],
  })),
  silent: Array.from({ length: SILENT_COUNT }, () => ({
    dir: unitWithin(SILENT_CENTER, 0, SILENT_CONE),
  })),
};
// The thirty-second system, the jump destination. It only appears after the farewell.
export const DESTINATION = {
  id: "thirty-second",
  dir: unitWithin(SILENT_CENTER, 0.8, SILENT_CONE),
};

// ---------- Nearby: real places you can fly toward ----------
// Each one is a seed for a full system later. reachable stays false until
// the Exploration systems exist, then these become the first destinations.

// A neighbouring star as seen from here: a direction on the sky and a distance in light years
function skyPlace(th, d, rand) {
  const pos = [Math.cos(th) * d, (rand() - 0.5) * 2000, Math.sin(th) * d];
  const len = Math.hypot(...pos);
  return {
    pos,
    dir: pos.map((v) => v / len),
    ly: Math.round((2.5 + rand() * 11) * 10) / 10,
  };
}

const SPECTRA = [
  { cls: "G", color: [1.25, 1.05, 0.7], rgb: "255,235,190", radius: 70 },
  { cls: "K", color: [1.35, 0.8, 0.45], rgb: "255,190,120", radius: 62 },
  { cls: "M", color: [1.4, 0.5, 0.35], rgb: "255,140,110", radius: 48 },
  { cls: "F", color: [1.2, 1.2, 1.4], rgb: "225,235,255", radius: 85 },
  { cls: "A", color: [0.9, 1.1, 1.5], rgb: "190,215,255", radius: 95 },
];
export const NEAR_SYSTEMS = SPECTRA.map((sp, i) => {
  const th = (i / SPECTRA.length) * TAU + 0.4 + (rand() - 0.5) * 0.6;
  const d = 6500 + rand() * 3000;
  return {
    id: `near${i}`,
    designation: `${SYSTEM.star.name.toUpperCase()}-N${i + 1}`,
    spectral: sp.cls,
    color: sp.color,
    rgb: sp.rgb,
    radius: sp.radius,
    ...skyPlace(th, d, rand),
    seed: SYSTEM_SEED + 1000 + i,
    reachable: false,
  };
});

// ---------- Inside Vesper: also real, also flyable ----------
// Planet orbits sit near 1100, 2000, 2900, 3800 and 4700, so the belt fits between the third and fourth.
export const BELT = {
  seed: SYSTEM_SEED + 9,
  radius: 3450,
  width: 130,
  height: 35,
  count: 2600,
  minSize: 4,
  maxSize: 26,
};
export const COMETS = [
  {
    id: "c1",
    a: 4800,
    e: 0.86,
    inc: 0.45,
    arg: 1.2,
    period: 2400,
    phase: 0.15,
    tail: 520,
  },
  {
    id: "c2",
    a: 6200,
    e: 0.9,
    inc: -0.7,
    arg: 4.0,
    period: 3600,
    phase: 0.6,
    tail: 420,
  },
];

// ---------- Per-system sky (DRIFT) ----------
// Story mode keeps the hand-placed sky above. DRIFT builds one from the system's seed.
export function nearSystemsFor(seed, gameMode, cameFrom, visited = {}) {
  if (gameMode !== "adventure") return NEAR_SYSTEMS;
  const r = mulberry32(mix(seed, 77));
  const out = [];
  for (let i = 0; i < 5; i++) {
    // Slot 0 is the way back, so you can always return to where you came from
    const nSeed = i === 0 && cameFrom ? cameFrom : mix(seed, 101 + i);
    const sp = starClass(nSeed);
    const th = (i / 5) * TAU + 0.4 + (r() - 0.5) * 0.6;
    const d = 6500 + r() * 3000;
    out.push({
      id: `n${i}`,
      seed: nSeed,
      name: visited[nSeed] ? visited[nSeed].name : null,
      designation: `SC-${String(nSeed % 100000).padStart(5, "0")}`,
      spectral: sp.cls,
      color: sp.color,
      rgb: sp.rgb,
      radius: sp.radius,
      ...skyPlace(th, d, r),
      reachable: true,
    });
  }
  return out;
}

// Asteroid belt and comets. Call after the system has been swapped in.
export function extrasFor(seed, gameMode) {
  if (gameMode !== "adventure") return { belt: BELT, comets: COMETS };
  const r = mulberry32(mix(seed, 303));
  const ps = SYSTEM.planets;
  let belt = null;
  if (ps.length > 2 && r() < 0.55) {
    const k = Math.floor(r() * (ps.length - 1));
    const a = ps[k].orbit;
    const b = ps[k + 1].orbit;
    belt = {
      seed: mix(seed, 9),
      radius: (a + b) / 2,
      width: Math.min(150, (b - a) * 0.18),
      height: 35,
      count: 2200,
      minSize: 4,
      maxSize: 26,
    };
  }
  const comets = [];
  const n = Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const a = 4000 + r() * 3000;
    const eMax = 1 - (SYSTEM.sunRadius * 2.4) / a; // keep clear of the star
    comets.push({
      id: `c${i}`,
      a,
      e: Math.min(0.82 + r() * 0.1, eMax),
      inc: (r() - 0.5) * 1.8,
      arg: r() * TAU,
      period: 2000 + r() * 2000,
      phase: r(),
      tail: 350 + r() * 200,
    });
  }
  return { belt, comets };
}

// Each DRIFT system sees the backdrop from a different angle
export function skyRotation(seed, story) {
  if (story) return [0, 0, 0];
  const r = mulberry32(mix(seed, 555));
  return [r() * TAU, r() * TAU, r() * TAU];
}
