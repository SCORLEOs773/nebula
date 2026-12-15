import { mulberry32 } from "./rng";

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

// Shared by Planet rendering and the scanner, so both agree where a planet is.
export function planetPos(p, t, out) {
  const a = p.angle + (t + timeRef.offset) * p.orbitSpeed;
  return out.set(Math.cos(a) * p.orbit, 0, Math.sin(a) * p.orbit);
}

// Surface gravity in m/s². Bigger worlds pull harder. Used for jumping.
export function surfaceGravity(p) {
  return Math.round((5 + p.radius * 0.08) * 10) / 10;
}
