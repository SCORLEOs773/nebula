// The universe for DRIFT mode: endless star systems grown from seeds.
// Story mode never calls enterSystem(), so Vesper stays exactly as authored.
import * as THREE from "three";
import { mulberry32 } from "./rng";
import { SYSTEM, SHIP_START } from "./systemGen";

const TAU = Math.PI * 2;
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

// Mix two 32-bit numbers into a new one. Same inputs, same output, always.
export function mix(a, b) {
  let h =
    (Math.imul((a ^ 0x9e3779b9) >>> 0, 0x85ebca6b) ^
      Math.imul((b + 0x7f4a7c15) >>> 0, 0xc2b2ae35)) >>>
    0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d) >>> 0;
  h ^= h >>> 12;
  h = Math.imul(h, 0x297a2d39) >>> 0;
  h ^= h >>> 15;
  return h >>> 0;
}

export function freshUniverse() {
  return (Math.random() * 4294967296) >>> 0 || 1;
}
export const homeSeed = (universe) => mix(universe, 1);

// Star classes: rarer ones are brighter and bigger
const STAR_CLASSES = [
  {
    cls: "M",
    weight: 40,
    kind: "red dwarf",
    hex: "#ff9a6a",
    sunRadius: 220,
    color: [1.4, 0.5, 0.35],
    rgb: "255,140,110",
    radius: 48,
  },
  {
    cls: "K",
    weight: 25,
    kind: "orange dwarf",
    hex: "#ffbf80",
    sunRadius: 260,
    color: [1.35, 0.8, 0.45],
    rgb: "255,190,120",
    radius: 62,
  },
  {
    cls: "G",
    weight: 20,
    kind: "yellow dwarf",
    hex: "#ffd27a",
    sunRadius: 300,
    color: [1.25, 1.05, 0.7],
    rgb: "255,235,190",
    radius: 70,
  },
  {
    cls: "F",
    weight: 10,
    kind: "yellow-white star",
    hex: "#fff1c4",
    sunRadius: 330,
    color: [1.2, 1.2, 1.4],
    rgb: "225,235,255",
    radius: 85,
  },
  {
    cls: "A",
    weight: 5,
    kind: "white star",
    hex: "#d6e6ff",
    sunRadius: 380,
    color: [0.9, 1.1, 1.5],
    rgb: "190,215,255",
    radius: 95,
  },
];
export function starClass(seed) {
  let r = (mix(seed, 3) / 4294967296) * 100;
  for (const c of STAR_CLASSES) {
    if (r < c.weight) return c;
    r -= c.weight;
  }
  return STAR_CLASSES[2];
}

// Names: a few syllables, pronounceable enough
const ONSET = [
  "Ka",
  "Ver",
  "Tho",
  "Mi",
  "Sol",
  "Ar",
  "Ny",
  "Os",
  "Ael",
  "Ki",
  "Ba",
  "Zen",
  "Lur",
  "Cor",
  "Ish",
  "Pel",
  "Dra",
  "Ven",
  "Ul",
  "Hal",
  "Eri",
  "Tav",
  "Oru",
  "Syl",
];
const MID = ["", "ra", "ne", "li", "do", "sa", "mi", "ta", "vo"];
const END = [
  "is",
  "on",
  "a",
  "eth",
  "ar",
  "ium",
  "us",
  "ae",
  "or",
  "ys",
  "ix",
  "ene",
];
function makeName(seed) {
  const r = mulberry32(seed);
  const pick = (a) => a[Math.floor(r() * a.length)];
  return pick(ONSET) + pick(MID) + pick(END);
}
export const systemName = (seed) => makeName(mix(seed, 11));

// Inner worlds are hot, outer worlds are cold. Same rule as Vesper.
function typeOptions(frac) {
  if (frac < 0.2) return ["volcanic", "rocky", "desert"];
  if (frac < 0.5) return ["desert", "rocky", "ocean"];
  if (frac < 0.75) return ["ocean", "rocky", "ice", "gas"];
  return ["gas", "icegiant", "ice"];
}

export function generateExploreSystem(seed) {
  const rand = mulberry32(mix(seed, 1));
  const sp = starClass(seed);
  const starName = systemName(seed);
  const n = 3 + Math.floor(rand() * 4); // 3 to 6 worlds
  const used = new Set([starName]);
  const idPrefix = seed.toString(36);

  const planets = [];
  for (let i = 0; i < n; i++) {
    const options = typeOptions(n > 1 ? i / (n - 1) : 0);
    const type = options[Math.floor(rand() * options.length)];
    const giant = type === "gas" || type === "icegiant";
    const orbit = 1100 + i * 900 + rand() * 250;
    let angle = rand() * TAU;
    if (Math.abs(angle - Math.PI / 2) < 0.5) angle += 1.2; // keep clear of the ship's start
    let name = makeName(mix(seed, 40 + i));
    for (let k = 0; used.has(name); k++)
      name = makeName(mix(seed, 900 + i * 7 + k));
    used.add(name);
    planets.push({
      id: `${idPrefix}-p${i}`,
      index: i,
      name,
      designation: `${starName} ${ROMAN[i]}`,
      type,
      giant,
      radius: giant ? 190 + rand() * 90 : 60 + rand() * 70,
      orbit,
      angle,
      orbitSpeed: 0.004 * Math.pow(1100 / orbit, 1.5),
      spin: 0.03 + rand() * 0.08,
      ring: giant && rand() < 0.65,
      seed: seed * 100 + i,
      anchor: false,
    });
  }

  return {
    name: starName,
    title: `${starName} System`,
    star: {
      name: starName,
      kind: sp.kind,
      spectral: `${sp.cls}${Math.floor(rand() * 9)}V`,
      color: sp.hex,
    },
    seed,
    sunRadius: sp.sunRadius,
    planets,
  };
}

// Overwrite the shared SYSTEM object, so every file that reads it sees the new system
export function enterSystem(seed) {
  Object.assign(SYSTEM, generateExploreSystem(seed));
  return SYSTEM;
}

// Where the ship appears after a jump: the usual start point, facing the star
export function arrivalPose() {
  const m = new THREE.Matrix4().lookAt(
    new THREE.Vector3(...SHIP_START),
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 1, 0),
  );
  const q = new THREE.Quaternion().setFromRotationMatrix(m);
  return { pos: [...SHIP_START], quat: [q.x, q.y, q.z, q.w] };
}
