// The universe for DRIFT mode: endless star systems grown from seeds.
// Story mode never calls enterSystem(), so Vesper stays exactly as authored.
import * as THREE from "three";
import { mulberry32 } from "./rng";
import { SYSTEM, SHIP_START, starPos, planetPos } from "./systemGen";
import { isGiantType } from "./planetTypes";

const TAU = Math.PI * 2;
const ROMAN = [
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
  "XII",
];
const LETTERS = ["A", "B", "C", "D", "E", "F", "G"];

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

// ---------------------------------------------------------------- stars
// power = how hard it burns a ship, light = how bright it lights the system
const STAR_CLASSES = [
  {
    cls: "M",
    weight: 40,
    kind: "red dwarf",
    hex: "#ff9a6a",
    sunRadius: 220,
    power: 0.5,
    light: 0.7,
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
    power: 0.8,
    light: 0.9,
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
    power: 1,
    light: 1,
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
    power: 1.3,
    light: 1.2,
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
    power: 1.8,
    light: 1.5,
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

const REMNANTS = {
  whitedwarf: {
    label: "white dwarf",
    spectral: "DA",
    color: "#d6e6ff",
    rgb: "214,230,255",
    radius: 70,
    hazardRadius: 140,
    power: 0.7,
    light: 1.0,
  },
  neutron: {
    label: "neutron star",
    spectral: "PSR",
    color: "#a8c8ff",
    rgb: "168,200,255",
    radius: 40,
    hazardRadius: 260,
    power: 3,
    light: 0.9,
  },
  blackhole: {
    label: "black hole",
    spectral: "BH",
    color: "#ff9a4a",
    rgb: "255,154,74",
    radius: 160,
    hazardRadius: 330,
    power: 4,
    light: 0.5,
  },
  browndwarf: {
    label: "brown dwarf",
    spectral: "T",
    color: "#a8506a",
    rgb: "168,80,106",
    radius: 120,
    hazardRadius: 130,
    power: 0.15,
    light: 0.25,
  },
  redgiant: {
    label: "red giant",
    spectral: "K3III",
    color: "#ff8a4a",
    rgb: "255,138,74",
    radius: 600,
    hazardRadius: 600,
    power: 1.3,
    light: 1.4,
  },
};

function buildStar(kind, sd, allowHot) {
  if (kind !== "ms") return { kind, ...REMNANTS[kind] };
  if (allowHot && mix(sd, 17) % 100 < 2)
    return {
      kind: "ms",
      label: "B-type blue-white giant",
      spectral: "B2V",
      color: "#a9c4ff",
      rgb: "169,196,255",
      radius: 450,
      hazardRadius: 450,
      power: 2.6,
      light: 1.8,
    };
  const c = starClass(sd);
  return {
    kind: "ms",
    label: `${c.cls}-type ${c.kind}`,
    spectral: `${c.cls}${mix(sd, 7) % 10}V`,
    color: c.hex,
    rgb: c.rgb,
    radius: c.sunRadius,
    hazardRadius: c.sunRadius,
    power: c.power,
    light: c.light,
  };
}

// ---------------------------------------------------------------- names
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

// ---------------------------------------------------------------- tables
function weighted(r, list) {
  let total = 0;
  for (const [, w] of list) total += w;
  let x = r() * total;
  for (const [v, w] of list) if ((x -= w) < 0) return v;
  return list[list.length - 1][0];
}
const HOT = [
  ["volcanic", 3],
  ["magma", 2],
  ["rocky", 2],
  ["carbon", 2],
  ["rusted", 2],
  ["crystal", 1],
  ["hotjupiter", 1],
  ["dwarf", 1],
];
const TEMP = [
  ["ocean", 3],
  ["desert", 3],
  ["verdant", 2],
  ["rocky", 2],
  ["toxic", 1.5],
  ["salt", 1],
  ["storm", 1],
  ["ironcore", 1],
  ["obsidian", 1],
  ["tholin", 1],
  ["crystal", 1],
  ["veined", 0.5],
  ["dwarf", 0.5],
];
const COLD = [
  ["ice", 3],
  ["ammonia", 1.5],
  ["tholin", 1.5],
  ["dwarf", 1.5],
  ["chlorine", 1],
  ["gas", 3],
  ["icegiant", 3],
  ["violetgas", 1.5],
  ["greengas", 1.5],
  ["sulfurgas", 1],
  ["frostgiant", 1.5],
  ["rocky", 1],
  ["obsidian", 0.5],
];
const DEAD = [
  ["rocky", 3],
  ["carbon", 2],
  ["ice", 2],
  ["obsidian", 2],
  ["dwarf", 2],
  ["ironcore", 2],
  ["frostgiant", 1],
  ["gas", 1],
  ["icegiant", 1],
  ["veined", 0.5],
  ["hotjupiter", 0.5],
];

const STRUCT_NAMES = {
  dyson: "Dyson Swarm",
  lift: "Stellar Lift",
  ringworld: "Ringworld",
  ring: "Orbital Ring",
  chandelier: "Chandelier Rig",
  rift: "Spatial Rift",
  beacon: "Lone Beacon",
  hulk: "Drifting Hulk",
};

function makeMoons(r, radius, giant, type, orbit) {
  let n;
  if (giant)
    n = weighted(r, [
      [0, 8],
      [1, 10],
      [2, 10],
      [3, 8],
      [5, 12],
      [8, 14],
      [13, 16],
      [22, 12],
      [34, 6],
      [50, 4],
    ]);
  else if (type === "dwarf") n = r() < 0.7 ? 0 : 1;
  else
    n = weighted(r, [
      [0, 55],
      [1, 25],
      [2, 12],
      [3, 5],
      [4, 2],
      [5, 1],
    ]);
  const lo = radius * 1.8;
  const hi = Math.max(radius * 2.6, Math.min(orbit * 0.3, radius * 14));
  const moons = [];
  for (let i = 0; i < n; i++) {
    const big = i < 3;
    const orb = lo + (hi - lo) * ((i + r() * 0.8) / n);
    moons.push({
      r: +Math.max(
        0.8,
        radius * (big ? 0.05 + r() * 0.12 : 0.01 + r() * 0.03),
      ).toFixed(1),
      orbit: Math.round(orb),
      angle: r() * TAU,
      speed: +(
        0.4 *
        Math.pow(radius / orb, 1.5) *
        (r() < 0.08 ? -1 : 1)
      ).toFixed(4),
      inc: (r() - 0.5) * (big ? 0.25 : 1.6),
      node: r() * TAU,
      shade: r(),
    });
  }
  return moons;
}

// Every star can be scanned, so it can go in the Cosmopedia
function starTarget(s) {
  return {
    id: s.id,
    index: 3,
    name: s.name,
    designation: s.label,
    type: "star",
    starIndex: s.index,
    radius: Math.max(60, s.radius * 1.25),
    host: { kind: "star", index: s.index },
    giant: false,
    anchor: false,
    orbit: 0,
    angle: 0,
    orbitSpeed: 0,
  };
}

// ---------------------------------------------------------------- the generator
export function generateExploreSystem(seed) {
  const r = mulberry32(mix(seed, 1));
  const prefix = seed.toString(36);
  const name = systemName(seed);

  // ---- stars: 1 to 7, in a hierarchy, or a remnant at the centre ----
  const pr = r();
  const pk =
    pr < 0.83
      ? "ms"
      : pr < 0.87
        ? "whitedwarf"
        : pr < 0.9
          ? "neutron"
          : pr < 0.93
            ? "blackhole"
            : pr < 0.97
              ? "browndwarf"
              : "redgiant";
  const nComp =
    pk === "ms"
      ? weighted(r, [
          [0, 42],
          [1, 28],
          [2, 13],
          [3, 7],
          [4, 5],
          [5, 3],
          [6, 2],
        ])
      : r() < 0.3
        ? 1
        : 0;
  const stars = [
    {
      ...buildStar(pk, seed, true),
      id: `${prefix}-st0`,
      index: 0,
      name: nComp ? `${name} A` : name,
      parent: -1,
      orbit: 0,
      angle: 0,
      orbitSpeed: 0,
      ecc: 0,
      inc: 0,
      node: 0,
      argPeri: 0,
    },
  ];
  let wide = 2800 + r() * 1500;
  for (let i = 1; i <= nComp; i++) {
    const kr = r();
    const kind = kr < 0.8 ? "ms" : kr < 0.9 ? "browndwarf" : "whitedwarf";
    const base = buildStar(kind, mix(seed, 60 + i), false);
    const parent = i > 1 && r() < 0.35 ? 1 + Math.floor(r() * (i - 1)) : 0;
    let orbit;
    if (parent === 0) {
      const tight = i === 1 && r() < 0.35;
      if (tight) orbit = stars[0].radius + base.radius + 250 + r() * 450;
      else {
        wide += 1500 + r() * 2500;
        orbit = wide;
      }
    } else orbit = stars[parent].radius + base.radius + 200 + r() * 500;
    stars.push({
      ...base,
      id: `${prefix}-st${i}`,
      index: i,
      name: `${name} ${LETTERS[i]}`,
      parent,
      orbit,
      angle: r() * TAU,
      orbitSpeed: 0.0035 * Math.pow(1100 / orbit, 1.5) * 0.7,
      ecc: parent === 0 && orbit > 2000 ? r() * 0.3 : r() * 0.12,
      inc: (r() - 0.5) * (orbit > 2000 ? 0.6 : 0.4),
      node: r() * TAU,
      argPeri: r() * TAU,
    });
  }
  const primary = stars[0];
  const hazIn = (s) => 3.7 * (s.hazardRadius || s.radius) + 200;

  // ---- which star do planets circle? ----
  const comps0 = stars.filter((s) => s.index > 0 && s.parent === 0);
  const tight = comps0.find((s) => s.orbit < 1400);
  const hosts = [];
  if (tight)
    hosts.push({
      star: 0,
      inner: Math.max(2.7 * tight.orbit + 500, hazIn(primary)),
      outer: 9000,
      kind: "circumbinary",
      max: 7,
    });
  else {
    const nearest = comps0.length
      ? Math.min(...comps0.map((s) => s.orbit * (1 - s.ecc)))
      : Infinity;
    hosts.push({
      star: 0,
      inner: Math.max(650, hazIn(primary)),
      outer: Math.min(9000, 0.36 * nearest),
      kind: "single",
      max: 10,
    });
  }
  for (const s of comps0)
    if (s !== tight)
      hosts.push({
        star: s.index,
        inner: Math.max(550, hazIn(s)),
        outer: Math.min(2400, 0.36 * s.orbit * (1 - s.ecc)),
        kind: "s-type",
        max: 4,
      });

  // ---- a rare megastructure around a star decides some radii before the planets do ----
  let structKind = null;
  if (r() < 0.07)
    structKind = weighted(r, [
      ["dyson", 22],
      ["ring", 25],
      ["ringworld", 12],
      ["chandelier", 22],
      ["lift", 19],
    ]);
  const burners = stars.filter((s) => s.kind === "ms" || s.kind === "redgiant");
  if (
    structKind === "ringworld" &&
    !(hosts[0].kind === "single" && primary.kind === "ms")
  )
    structKind = "dyson";
  if ((structKind === "dyson" || structKind === "lift") && !burners.length)
    structKind = "ring";
  const ringworldR = 4.2 * primary.hazardRadius;
  if (structKind === "ringworld")
    hosts[0].inner = Math.max(hosts[0].inner, ringworldR * 1.4 + 300);

  // ---- planets ----
  const planets = [];
  const hostNames = {};
  for (const host of hosts) {
    const star = stars[host.star];
    const count = Math.min(
      host.max,
      weighted(r, [
        [1, 8],
        [2, 12],
        [3, 14],
        [4, 16],
        [5, 14],
        [6, 11],
        [7, 8],
        [8, 6],
        [9, 4],
        [10, 3],
      ]),
    );
    const ratio = 1.28 + r() * 0.6;
    // Zones follow where a planet sits in this host's range of orbits, so every system gets some of each
    const span = Math.log(
      Math.max(2, Math.min(host.outer, host.inner * 8) / host.inner),
    );
    const shift = Math.max(-0.1, Math.min(0.15, (star.power - 1) * 0.1));
    let a = host.inner * (1 + r() * 0.2);
    for (let i = 0; i < count && a <= host.outer && planets.length < 12; i++) {
      const exotic =
        star.kind === "neutron" ||
        star.kind === "blackhole" ||
        star.kind === "whitedwarf";
      const zt = Math.log(a / host.inner) / span - shift;
      const zone = exotic ? DEAD : zt < 0.18 ? HOT : zt < 0.55 ? TEMP : COLD;
      const type = weighted(
        r,
        star.kind === "browndwarf" && zone === HOT ? COLD : zone,
      );
      const giant = isGiantType(type);
      let radius = giant
        ? type === "hotjupiter"
          ? 170 + r() * 90
          : 180 + r() * 120
        : type === "dwarf"
          ? 25 + r() * 20
          : type === "ironcore" || type === "ocean"
            ? 90 + r() * 60
            : 55 + r() * 70;
      radius = Math.max(22, Math.min(radius, a * (giant ? 0.2 : 0.12)));
      const er = r();
      let ecc =
        er < 0.7
          ? r() * 0.08
          : er < 0.95
            ? 0.08 + r() * 0.27
            : 0.35 + r() * 0.25;
      ecc = Math.max(0, Math.min(ecc, 1 - hazIn(star) / a));
      const ir = r();
      const inc =
        ir < 0.6
          ? (r() - 0.5) * 0.12
          : ir < 0.9
            ? (r() - 0.5) * 0.7
            : (r() - 0.5) * 2.2;
      const ringChance = giant
        ? type === "hotjupiter"
          ? 0.2
          : 0.55
        : type === "rocky" || type === "ice"
          ? 0.06
          : 0;
      const ring = r() < ringChance;
      const pal = ring
        ? ["#cdb89a", "#b8a285", "#9a8aa8", "#a8b8c0", "#c8a890", "#d8d0c0"]
        : null;
      const idx = planets.length;
      hostNames[host.star] = (hostNames[host.star] || 0) + 1;
      let pname = makeName(mix(seed, 40 + idx));
      for (
        let k = 0;
        planets.some((p) => p.name === pname) || pname === name;
        k++
      )
        pname = makeName(mix(seed, 900 + idx * 7 + k));
      planets.push({
        id: `${prefix}-p${idx}`,
        index: idx,
        name: pname,
        designation: `${star.name} ${ROMAN[hostNames[host.star] - 1] || hostNames[host.star]}`,
        type,
        giant,
        radius,
        orbit: a,
        angle: r() * TAU,
        orbitSpeed: 0.004 * Math.pow(1100 / a, 1.5) * (r() < 0.04 ? -1 : 1),
        spin: 0.03 + r() * 0.08,
        ring,
        seed: seed * 100 + idx,
        anchor: false,
        parentStar: host.star,
        circumbinary: host.kind === "circumbinary",
        ecc,
        inc,
        node: r() * TAU,
        argPeri: r() * TAU,
        axialTilt: r() * 1.5,
        ringTilt: ring
          ? [Math.PI / 2 + (r() - 0.5) * 2.2, (r() - 0.5) * 1.6]
          : null,
        ringColors: ring
          ? [
              pal[Math.floor(r() * pal.length)],
              pal[Math.floor(r() * pal.length)],
            ]
          : null,
        moons: makeMoons(r, radius, giant, type, a),
      });
      a *= ratio * (0.92 + r() * 0.16);
    }
  }
  if (!planets.length) {
    const type = weighted(r, DEAD);
    planets.push({
      id: `${prefix}-p0`,
      index: 0,
      name: makeName(mix(seed, 40)),
      designation: `${primary.name} I`,
      type,
      giant: isGiantType(type),
      radius: 60 + r() * 40,
      orbit: hosts[0].inner * 1.3,
      angle: r() * TAU,
      orbitSpeed: 0.003,
      spin: 0.05,
      ring: false,
      seed: seed * 100,
      anchor: false,
      parentStar: 0,
      circumbinary: false,
      ecc: 0.02,
      inc: 0.02,
      node: r() * TAU,
      argPeri: 0,
      axialTilt: 0.3,
      ringTilt: null,
      ringColors: null,
      moons: [],
    });
  }

  // ---- belts and comets: sometimes, not always ----
  const belts = [];
  const around = planets.filter((p) => p.parentStar === 0);
  const nb = weighted(r, [
    [0, 45],
    [1, 33],
    [2, 15],
    [3, 7],
  ]);
  for (let b = 0; b < nb && around.length; b++) {
    if (r() < 0.35 || around.length < 2) {
      const last = around[around.length - 1].orbit;
      belts.push({
        seed: mix(seed, 90 + b),
        radius: last * (1.4 + r() * 0.3),
        width: 300 + r() * 250,
        height: 60,
        count: 3200,
        minSize: 4,
        maxSize: 26,
        tilt: [(r() - 0.5) * 0.9, (r() - 0.5) * 0.9],
      });
    } else {
      const k = Math.floor(r() * (around.length - 1));
      const lo = around[k].orbit;
      const hi = around[k + 1].orbit;
      if (hi - lo > 400)
        belts.push({
          seed: mix(seed, 90 + b),
          radius: (lo + hi) / 2,
          width: Math.min(150, (hi - lo) * 0.18),
          height: 35,
          count: 2200,
          minSize: 4,
          maxSize: 26,
          tilt: [(r() - 0.5) * 0.2, (r() - 0.5) * 0.2],
        });
    }
  }
  const comets = [];
  const nc = weighted(r, [
    [0, 55],
    [1, 20],
    [2, 13],
    [3, 8],
    [4, 4],
  ]);
  for (let i = 0; i < nc; i++) {
    const a = 3500 + r() * 5500;
    comets.push({
      id: `c${i}`,
      a,
      e: Math.min(0.8 + r() * 0.12, 1 - (2.6 * primary.hazardRadius) / a),
      inc: (r() - 0.5) * 2.2,
      arg: r() * TAU,
      period: 2000 + r() * 2500,
      phase: r(),
      tail: 350 + r() * 200,
    });
  }

  // ---- landmarks ----
  const structures = [];
  const addStruct = (kind, host, size, radius, anomaly, orbitFields) => {
    const i = structures.length;
    structures.push({
      id: `${prefix}-s${i}`,
      index: 5,
      name: STRUCT_NAMES[kind],
      designation: "UNCATALOGUED",
      type: anomaly ? "anomaly" : "structure",
      structure: kind,
      anomaly,
      radius,
      size,
      host,
      tilt: [r() * Math.PI, r() * Math.PI],
      seed: mix(seed, 300 + i),
      anchor: false,
      giant: false,
      orbit: 0,
      angle: 0,
      orbitSpeed: 0,
      ...orbitFields,
    });
  };
  if (structKind) {
    const star = burners.length
      ? burners[Math.floor(r() * burners.length)]
      : primary;
    if (structKind === "dyson")
      addStruct(
        "dyson",
        { kind: "star", index: star.index },
        2.6 * star.hazardRadius,
        2.7 * star.hazardRadius,
        false,
      );
    else if (structKind === "lift")
      addStruct(
        "lift",
        { kind: "star", index: star.index },
        star.radius,
        3.4 * star.radius,
        false,
      );
    else if (structKind === "ringworld")
      addStruct(
        "ringworld",
        { kind: "star", index: 0 },
        ringworldR,
        ringworldR * 1.1,
        false,
      );
    else if (structKind === "ring") {
      const p = planets[Math.floor(r() * planets.length)];
      addStruct(
        "ring",
        { kind: "planet", index: p.index },
        p.radius * 1.7,
        p.radius * 1.9,
        false,
      );
    } else if (structKind === "chandelier") {
      const gs = planets.filter((p) => p.giant);
      if (gs.length) {
        const p = gs[Math.floor(r() * gs.length)];
        addStruct(
          "chandelier",
          { kind: "planet", index: p.index },
          p.radius,
          p.radius * 2.2,
          false,
        );
      } else {
        const p = planets[Math.floor(r() * planets.length)];
        addStruct(
          "ring",
          { kind: "planet", index: p.index },
          p.radius * 1.7,
          p.radius * 1.9,
          false,
        );
      }
    }
  }
  if (r() < 0.06) {
    const kind = weighted(r, [
      ["rift", 40],
      ["beacon", 35],
      ["hulk", 25],
    ]);
    const outermost = Math.max(...planets.map((p) => p.orbit));
    const size = kind === "rift" ? 140 : kind === "beacon" ? 400 : 150;
    const orbit = Math.max(1800, outermost * (0.6 + r() * 0.9));
    addStruct(
      kind,
      null,
      size,
      kind === "beacon" ? 450 : kind === "rift" ? 180 : 150,
      true,
      {
        orbit,
        angle: r() * TAU,
        orbitSpeed: 0.0025 * Math.pow(1100 / orbit, 1.5),
        ecc: r() * 0.15,
        inc: (r() - 0.5) * 0.8,
        node: r() * TAU,
        argPeri: r() * TAU,
        parentStar: 0,
      },
    );
  }

  // ---- a line to say what this place is ----
  const count = [
    "Single star",
    "Binary",
    "Trinary",
    "Quadruple",
    "Quintuple",
    "Sextuple",
    "Septuple",
  ][stars.length - 1];
  const arch =
    pk === "ms"
      ? `${count} system`
      : `${primary.label[0].toUpperCase()}${primary.label.slice(1)} system${stars.length > 1 ? ` with ${stars.length - 1} companion${stars.length > 2 ? "s" : ""}` : ""}`;
  const bits = [
    arch,
    `${planets.length} ${planets.length === 1 ? "world" : "worlds"}`,
  ];
  if (hosts[0].kind === "circumbinary") bits.push("circumbinary orbits");
  if (structures.length)
    bits.push(
      `${structures.length} landmark${structures.length > 1 ? "s" : ""}`,
    );

  return {
    name,
    title: `${name} System`,
    star: {
      name: primary.name,
      kind: primary.label,
      spectral: primary.spectral,
      color: primary.color,
    },
    seed,
    sunRadius: primary.radius,
    stars,
    planets,
    structures,
    scanTargets: [...planets, ...structures, ...stars.map(starTarget)],
    belts,
    comets,
    summary: bits.join(", "),
  };
}

// Overwrite the shared SYSTEM object, so every file that reads it sees the new system
export function enterSystem(seed) {
  Object.assign(SYSTEM, generateExploreSystem(seed));
  return SYSTEM;
}

// ---------------------------------------------------------------- arriving
function poseAt(x, y, z) {
  const m = new THREE.Matrix4().lookAt(
    new THREE.Vector3(x, y, z),
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 1, 0),
  );
  const q = new THREE.Quaternion().setFromRotationMatrix(m);
  return { pos: [x, y, z], quat: [q.x, q.y, q.z, q.w] };
}
export const arrivalPose = () => poseAt(...SHIP_START);

// The usual arrival point, moved along a circle if a star or planet happens to be there
const _t = new THREE.Vector3();
export function safeArrival(a, t) {
  const R0 = Math.hypot(a.pos[0], a.pos[2]) || 2600;
  const bodies = [];
  if (SYSTEM.stars)
    for (const s of SYSTEM.stars) {
      starPos(s, t, _t);
      bodies.push([_t.x, _t.y, _t.z, 4.2 * (s.hazardRadius || s.radius) + 100]);
    }
  else bodies.push([0, 0, 0, 4.2 * SYSTEM.sunRadius + 100]);
  for (const p of SYSTEM.planets) {
    planetPos(p, t, _t);
    bodies.push([_t.x, _t.y, _t.z, 2.8 * p.radius + 400]);
  }
  for (const s of SYSTEM.structures || []) {
    planetPos(s, t, _t);
    bodies.push([_t.x, _t.y, _t.z, s.radius * 1.3 + 200]);
  }
  for (let ring = 0; ring < 8; ring++)
    for (let k = 0; k < 16; k++) {
      const ang = Math.PI / 2 + (k * TAU) / 16;
      const rr = R0 + ring * 700;
      const x = Math.cos(ang) * rr;
      const z = Math.sin(ang) * rr;
      if (
        bodies.every((b) => Math.hypot(x - b[0], 150 - b[1], z - b[2]) > b[3])
      )
        return poseAt(x, 150, z);
    }
  return a;
}
