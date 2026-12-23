// Builds a landable world from a planet's seed: terrain, colours, resources, plants, finds, creatures.
// Nothing here draws anything. PlanetSurface.jsx does that.
import { fbm2 } from "./terrain";
import { populate } from "./structureData";
import { mulberry32 } from "./rng";
import { PLANET_TYPES, surfaceGravity } from "./systemGen";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// How each kind of world is shaped. amp = height range, ridge = mountain ridges,
// dune = wind ripples, crater = how many, sea = water level (fraction of amp), lava/veins = glowing ground
const SHAPES = {
  rocky: { amp: 150, freq: 0.0035, detail: 6, crater: 10 },
  dwarf: { amp: 90, freq: 0.004, detail: 4, crater: 26 },
  ironcore: { amp: 80, freq: 0.004, detail: 3, crater: 18 },
  carbon: { amp: 140, freq: 0.0035, detail: 6, ridge: 60 },
  obsidian: { amp: 120, freq: 0.0035, detail: 3, ridge: 90 },
  rusted: { amp: 130, freq: 0.003, detail: 5, ridge: 40, crater: 6 },
  desert: { amp: 70, freq: 0.003, detail: 3, dune: 16 },
  chlorine: { amp: 70, freq: 0.003, detail: 3, dune: 14 },
  tholin: { amp: 80, freq: 0.003, detail: 3, dune: 12 },
  salt: { amp: 30, freq: 0.002, detail: 2, dune: 3 },
  toxic: { amp: 100, freq: 0.0035, detail: 5, sea: -0.25 },
  ocean: { amp: 120, freq: 0.0032, detail: 4, sea: 0.02 },
  verdant: { amp: 140, freq: 0.0035, detail: 6, sea: -0.12 },
  ice: { amp: 90, freq: 0.003, detail: 3, ridge: 70 },
  ammonia: { amp: 60, freq: 0.003, detail: 2, ridge: 30 },
  volcanic: { amp: 150, freq: 0.0035, detail: 5, ridge: 80, lava: true },
  magma: { amp: 110, freq: 0.003, detail: 4, ridge: 50, lava: true },
  crystal: { amp: 110, freq: 0.0035, detail: 3, ridge: 100 },
  storm: { amp: 130, freq: 0.0035, detail: 5, dune: 8 },
  veined: { amp: 120, freq: 0.0035, detail: 4, ridge: 50, veins: true },
};
const PROPS = {
  verdant: "tree",
  toxic: "pod",
  chlorine: "pod",
  crystal: "spire",
  veined: "spire",
  obsidian: "spire",
  ice: "icespire",
  ammonia: "icespire",
  volcanic: "vent",
  magma: "vent",
};
const LIFE = {
  verdant: 12,
  ocean: 8,
  toxic: 5,
  veined: 5,
  tholin: 4,
  ice: 4,
  desert: 4,
  ammonia: 3,
  chlorine: 3,
  storm: 3,
  crystal: 3,
  salt: 2,
};
const FIND_NAMES = {
  wreck: "Crashed vessel",
  ruins: "Ancient ruins",
  monolith: "Monolith",
};

const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgbToHex = (c) =>
  "#" +
  c
    .map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0"))
    .join("");
const lerpHex = (a, b, t) => {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex(x.map((v, i) => v + (y[i] - v) * t));
};
function paletteAt(stops, t) {
  for (let i = 1; i < stops.length; i++)
    if (t <= stops[i][0])
      return lerpHex(
        stops[i - 1][1],
        stops[i][1],
        (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0] || 1),
      );
  return stops[stops.length - 1][1];
}

export function buildWorld(p) {
  const def = PLANET_TYPES[p.type];
  const sh = SHAPES[p.type] || SHAPES.rocky;
  const rand = mulberry32(p.seed * 7 + 1);
  const s1 = (Math.abs(p.seed) % 9973) + 11;
  const ang = rand() * Math.PI;
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  const craters = Array.from({ length: sh.crater || 0 }, () => ({
    x: (rand() - 0.5) * 1300,
    z: (rand() - 0.5) * 1300,
    r: 25 + rand() * rand() * 130,
    d: 8 + rand() * 18,
  }));

  const base = (x, z) => {
    let h = (fbm2(x * sh.freq, z * sh.freq, s1, 5) - 0.5) * sh.amp;
    if (sh.ridge) {
      const r =
        1 -
        Math.abs(
          fbm2(x * sh.freq * 1.8, z * sh.freq * 1.8, s1 + 101, 4) * 2 - 1,
        );
      h += r * r * sh.ridge - sh.ridge * 0.3;
    }
    if (sh.dune)
      h +=
        Math.sin(
          (x * ca + z * sa) * 0.045 +
            fbm2(x * 0.008, z * 0.008, s1 + 202, 3) * 7,
        ) * sh.dune;
    h += (fbm2(x * 0.03, z * 0.03, s1 + 303, 3) - 0.5) * sh.detail;
    for (const c of craters) {
      const d = Math.hypot(x - c.x, z - c.z);
      if (d < c.r * 1.4) {
        const u = d / c.r;
        h +=
          (u < 1 ? -c.d * (1 - u * u) : 0) +
          c.d * 0.45 * Math.max(0, 1 - Math.abs(u - 1.05) / 0.3);
      }
    }
    return h + smooth(560, 780, Math.hypot(x, z)) * 160; // mountains ring the play area
  };
  const h0 = base(0, 0);
  const height = (x, z) => {
    const h = base(x, z);
    const w = 1 - smooth(30, 72, Math.hypot(x, z)); // flat ground for the ship
    return w > 0 ? h + (h0 - h) * w : h;
  };
  const seaLevel = sh.sea !== undefined ? h0 + sh.sea * sh.amp : null;
  const dry = (x, z) => seaLevel === null || height(x, z) > seaLevel + 0.8;
  const flat = (x, z) =>
    Math.abs(height(x + 3, z) - height(x, z)) < 1.2 &&
    Math.abs(height(x, z + 3) - height(x, z)) < 1.2;
  const spot = (minD, maxD, tries = 40) => {
    for (let i = 0; i < tries; i++) {
      const a = rand() * Math.PI * 2;
      const d = minD + Math.sqrt(rand()) * (maxD - minD);
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (dry(x, z) && flat(x, z)) return { x, z, y: height(x, z) };
    }
    return null;
  };

  // ---- colours ----
  const airless = def.atmoStrength < 0.35;
  const stops = def.palette;
  const style = {
    ground: [0.08, 0.38, 0.68, 0.95].map((t) => paletteAt(stops, t)),
    rock: lerpHex(paletteAt(stops, 0.3), "#000000", 0.45),
    horizon: airless ? "#14141a" : lerpHex(def.atmo, "#ffffff", 0.25),
    zenith: airless ? "#000000" : lerpHex(def.atmo, "#000000", 0.65),
    airless,
    fogFar: airless
      ? 3000
      : Math.round(1100 - clamp(def.atmoStrength / 1.1, 0, 1) * 700),
    sea: seaLevel === null ? null : lerpHex(stops[0][1], "#2a6a9a", 0.45),
    lava: !!sh.lava,
    veins: !!sh.veins,
  };

  // ---- resources: some worlds are rich in one thing ----
  const ferriteShare =
    {
      ironcore: 0.8,
      rusted: 0.75,
      carbon: 0.6,
      magma: 0.6,
      crystal: 0.25,
      veined: 0.3,
      obsidian: 0.45,
    }[p.type] ?? 0.5;
  const nodes = [];
  const nCount = 14 + Math.floor(rand() * 9);
  for (let i = 0; i < nCount; i++) {
    const s = spot(45, 500);
    if (!s || nodes.some((n) => Math.hypot(n.x - s.x, n.z - s.z) < 22))
      continue;
    const kind = rand() < ferriteShare ? "ferrite" : "lumen";
    nodes.push({
      id: `${p.id}-n${i}`,
      kind,
      ...s,
      amount:
        kind === "ferrite"
          ? 4 + Math.floor(rand() * 5)
          : 3 + Math.floor(rand() * 4),
    });
  }

  // ---- rocks and plants ----
  const rocks = [];
  for (let i = 0; i < 260; i++) {
    const a = rand() * Math.PI * 2;
    const d = 25 + Math.sqrt(rand()) * 680;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    rocks.push({
      x,
      z,
      y: height(x, z),
      s: 0.6 + rand() * rand() * 5,
      ry: rand() * 6.28,
      rx: rand() * 0.5,
    });
  }
  const propKind = PROPS[p.type] || null;
  const props = [];
  if (propKind)
    for (let i = 0; i < 220; i++) {
      const s = spot(26, 560, 12);
      if (s) props.push({ ...s, s: 0.7 + rand() * 1.1, ry: rand() * 6.28 });
    }

  // ---- things to find ----
  const finds = [];
  [
    ["wreck", 0.12],
    ["ruins", 0.08],
    ["monolith", 0.04],
  ].forEach(([kind, chance], i) => {
    if (rand() >= chance) return;
    const s = spot(110, 460);
    if (!s) return;
    const reward =
      kind === "wreck"
        ? {
            ferrite: 12 + Math.floor(rand() * 9),
            lumen: 6 + Math.floor(rand() * 7),
          }
        : kind === "ruins"
          ? { lumen: 10 + Math.floor(rand() * 9) }
          : { lumen: 16 + Math.floor(rand() * 11) };
    finds.push({
      id: `${p.id}-f${i}`,
      kind,
      name: FIND_NAMES[kind],
      planetName: p.name,
      ...s,
      reward,
      seed: p.seed + i,
    });
  });

  // ---- creatures ----
  const lifeN =
    LIFE[p.type] !== undefined ? LIFE[p.type] : rand() < 0.1 ? 2 : 0;
  const creatures = [];
  for (let i = 0; i < lifeN; i++) {
    const s = spot(30, 420);
    if (!s) continue;
    const pr = rand();
    const plan =
      pr < 0.4
        ? "grazer"
        : pr < 0.75
          ? "skitter"
          : pr < 0.92
            ? "floater"
            : "giant";
    const hue = Math.floor(rand() * 360);
    creatures.push({
      id: `${p.id}-c${i}`,
      plan,
      x: s.x,
      z: s.z,
      glow: rand() < 0.15,
      hue,
      planetName: p.name,
      size:
        plan === "giant"
          ? 3.2 + rand()
          : plan === "skitter"
            ? 0.5 + rand() * 0.3
            : plan === "floater"
              ? 1 + rand() * 0.6
              : 1 + rand() * 0.5,
      seed: p.seed * 31 + i,
    });
  }

  populate(p, finds, creatures, spot, rand);

  return {
    planet: p,
    def,
    height,
    seaLevel,
    style,
    nodes,
    rocks,
    props,
    propKind,
    finds,
    creatures,
    gravity: surfaceGravity(p),
    shipSpot: { x: 0, z: 0, y: h0 },
  };
}
