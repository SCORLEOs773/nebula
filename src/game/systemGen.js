import { mulberry32 } from "./rng";
import { EXTRA_TYPES } from "./planetTypes";

export const SYSTEM_SEED = 4721;
export const SHIP_START = [0, 150, 2600];

// palette = [position 0..1, color]. Close-together stops make sharp edges (coastlines, lava veins).
export const PLANET_TYPES = {
  rocky: {
    label: "Barren world",
    atmo: "#9aa3ad",
    atmoStrength: 0.35,
    rough: 0.95,
    caps: false,
    palette: [
      [0, "#3b2f2a"],
      [0.4, "#6b5a4c"],
      [0.7, "#9a8571"],
      [1, "#c9b8a3"],
    ],
  },
  desert: {
    label: "Desert world",
    atmo: "#ffb070",
    atmoStrength: 0.7,
    rough: 0.95,
    caps: false,
    palette: [
      [0, "#7a4a24"],
      [0.5, "#c28a4a"],
      [0.8, "#e3b872"],
      [1, "#f2d6a0"],
    ],
  },
  ocean: {
    label: "Ocean world",
    atmo: "#5aa8ff",
    atmoStrength: 1.0,
    rough: 0.55,
    caps: true,
    palette: [
      [0, "#0b2a5c"],
      [0.42, "#1b5aa8"],
      [0.46, "#c9b37a"],
      [0.5, "#3e7d3a"],
      [0.75, "#6b6a4a"],
      [1, "#e8e8e8"],
    ],
  },
  ice: {
    label: "Frozen world",
    atmo: "#bfe0ff",
    atmoStrength: 0.6,
    rough: 0.7,
    caps: true,
    palette: [
      [0, "#a9c8e8"],
      [0.5, "#dcecf8"],
      [0.8, "#ffffff"],
      [1, "#c4dcf0"],
    ],
  },
  volcanic: {
    label: "Volcanic world",
    atmo: "#ff6a30",
    atmoStrength: 0.8,
    rough: 0.9,
    caps: false,
    palette: [
      [0, "#120808"],
      [0.42, "#2a1510"],
      [0.5, "#ff5a1a"],
      [0.56, "#2a1510"],
      [1, "#4a2a20"],
    ],
  },
  gas: {
    label: "Gas giant",
    atmo: "#ffd9a0",
    atmoStrength: 0.8,
    rough: 0.6,
    caps: false,
    palette: [
      [0, "#8a5a3a"],
      [0.3, "#d9a56b"],
      [0.55, "#f0d9b0"],
      [0.8, "#b5703f"],
      [1, "#7a4a2e"],
    ],
  },
  icegiant: {
    label: "Ice giant",
    atmo: "#7fb8ff",
    atmoStrength: 0.9,
    rough: 0.6,
    caps: false,
    palette: [
      [0, "#2a4a8a"],
      [0.5, "#4f86d0"],
      [1, "#9fd0f0"],
    ],
  },
};

Object.assign(PLANET_TYPES, EXTRA_TYPES); // more kinds of world live in planetTypes.js

const NAMES = [
  "Halcyon",
  "Oriel",
  "Tethys",
  "Marrow",
  "Solace",
  "Kestrel",
  "Ember",
  "Lethe",
  "Argent",
  "Vigil",
  "Cinder",
  "Nocturne",
];

// Inner planets are hot, outer planets are cold.
const PLAN = [
  ["volcanic", "rocky"],
  ["desert", "rocky", "ocean"],
  ["ocean", "desert", "rocky", "ice"],
  ["gas", "icegiant"],
  ["ice", "icegiant"],
];

const ANCHOR_INDEX = 2; // the planet where the lost vessel's beacon is

const STAR = { name: "Vesper", kind: "G-type yellow dwarf", spectral: "G2V" };
const ROMAN = ["I", "II", "III", "IV", "V"];

function generateSystem(seed) {
  const rand = mulberry32(seed);
  const pool = [...NAMES];

  const planets = PLAN.map((options, i) => {
    const type = options[Math.floor(rand() * options.length)];
    const giant = type === "gas" || type === "icegiant";
    const orbit = 1100 + i * 900 + rand() * 250;
    let angle = rand() * Math.PI * 2;
    if (Math.abs(angle - Math.PI / 2) < 0.5) angle += 1.2; // keep clear of the ship's start
    const name = pool.splice(Math.floor(rand() * pool.length), 1)[0];

    return {
      id: `p${i}`,
      index: i,
      name,
      designation: `${STAR.name} ${ROMAN[i]}`,
      type,
      giant,
      radius: giant ? 190 + rand() * 90 : 60 + rand() * 70,
      orbit,
      angle,
      orbitSpeed: 0.004 * Math.pow(1100 / orbit, 1.5), // rad/s, outer planets slower
      spin: 0.03 + rand() * 0.08,
      ring: giant && rand() < 0.65,
      seed: seed * 100 + i,
      anchor: i === ANCHOR_INDEX,
    };
  });

  return {
    name: STAR.name,
    title: `${STAR.name} System`,
    star: STAR,
    seed,
    sunRadius: 300,
    planets,
  };
}

export const SYSTEM = generateSystem(SYSTEM_SEED);

// Lets a loaded save put the planets back where they were.
export const timeRef = { offset: 0 };

// ---------- Orbits ----------
// Anything without `inc`, `ecc`, `parentStar` or `host` fields (every Vesper planet) keeps
// its classic flat circular orbit around the origin. Everything else uses the general case:
// oval, tilted, and possibly circling a companion star or a planet.
const TAU = Math.PI * 2;
const _a = { x: 0, y: 0, z: 0 };
const _b = { x: 0, y: 0, z: 0 };

// Position on an orbit for eccentric anomaly E, relative to whatever it circles
export function orbitAt(b, E, o) {
  const e = b.ecc || 0;
  const x = b.orbit * (Math.cos(E) - e);
  const z = b.orbit * Math.sqrt(1 - e * e) * Math.sin(E);
  const cw = Math.cos(b.argPeri || 0);
  const sw = Math.sin(b.argPeri || 0);
  const x1 = x * cw - z * sw;
  const z1 = x * sw + z * cw;
  const inc = b.inc || 0;
  const y2 = z1 * Math.sin(inc);
  const z2 = z1 * Math.cos(inc);
  const cn = Math.cos(b.node || 0);
  const sn = Math.sin(b.node || 0);
  o.x = x1 * cn + z2 * sn;
  o.y = y2;
  o.z = -x1 * sn + z2 * cn;
  return o;
}

function solveKepler(M, e) {
  M = ((M % TAU) + TAU) % TAU;
  let E = e > 0.8 ? Math.PI : M;
  for (let i = 0; i < 7; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  return E;
}

// Points along an orbit, for drawing its path
export function orbitPoints(b, n = 160) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const o = orbitAt(b, (i / n) * TAU, { x: 0, y: 0, z: 0 });
    pts.push(o);
  }
  return pts;
}

// Stars: the primary sits at the origin, companions orbit it (or each other)
export function starPos(star, t, out) {
  if (!star || star.parent === undefined || star.parent < 0) return out.set(0, 0, 0);
  const T = t + timeRef.offset;
  orbitAt(star, solveKepler(star.angle + T * star.orbitSpeed, star.ecc || 0), _a);
  const ox = _a.x;
  const oy = _a.y;
  const oz = _a.z;
  starPos(SYSTEM.stars[star.parent], t, out);
  return out.set(out.x + ox, out.y + oy, out.z + oz);
}

// Shared by Planet rendering, the scanner and the hazards, so everything agrees where a body is.
export function planetPos(p, t, out) {
  if (p.host) {
    // landmarks that ride on a star or a planet
    return p.host.kind === "star"
      ? starPos(SYSTEM.stars[p.host.index], t, out)
      : planetPos(SYSTEM.planets[p.host.index], t, out);
  }
  const T = t + timeRef.offset;
  if (p.inc === undefined && p.ecc === undefined && !p.parentStar) {
    const a = p.angle + T * p.orbitSpeed;
    return out.set(Math.cos(a) * p.orbit, 0, Math.sin(a) * p.orbit);
  }
  orbitAt(p, solveKepler(p.angle + T * p.orbitSpeed, p.ecc || 0), _b);
  const ox = _b.x;
  const oy = _b.y;
  const oz = _b.z;
  if (p.parentStar) {
    starPos(SYSTEM.stars[p.parentStar], t, out);
    return out.set(out.x + ox, out.y + oy, out.z + oz);
  }
  return out.set(ox, oy, oz);
}

// Surface gravity in m/s². Bigger worlds pull harder. Used for jumping.
export function surfaceGravity(p) {
  return Math.round((5 + p.radius * 0.08) * 10) / 10;
}
