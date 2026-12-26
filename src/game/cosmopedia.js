// The Cosmopedia: what the player has found, and how rare it is.
// The odds below were measured by generating 6,000 systems (23,000 planets, 12,000 stars),
// so "1 in 40" really means about one in forty.
import { SYSTEM, PLANET_TYPES } from "./systemGen";
import { STRUCTURES } from "./structureData";
import { temper } from "./temperament";

export const TIER_LABEL = ["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY"];
export const TIER_COLOR = [
  "#9fb4c8",
  "#9fe3b0",
  "#5ad1ff",
  "#c8a8ff",
  "#ffb347",
];

// p at or above each number gives that tier, the rest is Legendary
const THRESHOLDS = {
  planets: [0.04, 0.012, 0.004, 0.001],
  stars: [0.15, 0.06, 0.02, 0.008],
  systems: [0.25, 0.08, 0.03, 0.008],
  anomalies: [0.05, 0.025, 0.015, 0.008],
  finds: [0.1, 0.06, 0.03, 0.01],
  life: [0.2, 0.1, 0.04, 0.012],
};
export function tierOf(cat, p) {
  const t = THRESHOLDS[cat];
  for (let i = 0; i < 4; i++) if (p >= t[i]) return i;
  return 4;
}
export const oneIn = (p) => Math.max(2, Math.round(1 / p));

// ---------------- measured odds ----------------
const PLANET_TYPE = {
  rocky: 0.1089,
  dwarf: 0.0641,
  volcanic: 0.058,
  ice: 0.0572,
  icegiant: 0.0539,
  carbon: 0.0528,
  gas: 0.0494,
  ocean: 0.0477,
  desert: 0.046,
  magma: 0.0401,
  obsidian: 0.0386,
  rusted: 0.038,
  tholin: 0.0378,
  crystal: 0.035,
  verdant: 0.033,
  ironcore: 0.0304,
  frostgiant: 0.0275,
  toxic: 0.023,
  ammonia: 0.0224,
  hotjupiter: 0.0223,
  greengas: 0.0215,
  violetgas: 0.021,
  salt: 0.0171,
  storm: 0.0162,
  chlorine: 0.0134,
  sulfurgas: 0.0133,
  veined: 0.0115,
};
const PLANET_FEATURE = {
  companionHost: 0.3059,
  circum: 0.1252,
  exoticHost: 0.1232,
  ring: 0.1061,
  moonRich: 0.0786,
  retro: 0.0389,
  highEcc: 0.0275,
  megaMoons: 0.0197,
  steep: 0.0088,
  ringRocky: 0.0087,
};
const STAR = {
  M: 0.3205,
  K: 0.2027,
  G: 0.1559,
  F: 0.0842,
  whitedwarf: 0.0738,
  browndwarf: 0.0676,
  A: 0.0438,
  redgiant: 0.0155,
  blackhole: 0.0155,
  neutron: 0.0135,
  B: 0.007,
};
const SYSTEM_COUNT = {
  1: 0.4658,
  2: 0.2842,
  3: 0.102,
  4: 0.0648,
  5: 0.0467,
  6: 0.023,
  7: 0.0135,
};
const SYSTEM_CENTRE = {
  browndwarf: 0.0382,
  whitedwarf: 0.0367,
  redgiant: 0.032,
  blackhole: 0.032,
  neutron: 0.0278,
};
const SYSTEM_FEATURE = {
  circumbinary: 0.1912,
  dimCompanion: 0.1803,
  landmark: 0.0692,
  lonely: 0.0665,
  belts3: 0.0602,
  anomaly: 0.056,
  comets4: 0.0373,
  crowded: 0.0188,
};
const STRUCTURE = {
  ring: 0.0277,
  rift: 0.024,
  beacon: 0.0188,
  dyson: 0.015,
  hulk: 0.0132,
  lift: 0.011,
  chandelier: 0.0097,
  ringworld: 0.0058,
};
// Surface finds and creatures are set by design
const FIND = { wreck: 0.12, ruins: 0.08, monolith: 0.04 };
// structures: the share of landable worlds that belong to each family
const LANDABLE = Object.values(STRUCTURES).flatMap((s) => s.types);
const share = (types) => types.reduce((n, t) => n + (PLANET_TYPE[t] || 0), 0);
Object.entries(STRUCTURES).forEach(([k, s]) => {
  FIND[k] = share(s.types) / share(LANDABLE);
});
const PLAN = {
  grazer: 0.4,
  skitter: 0.35,
  floater: 0.17,
  giant: 0.08,
  flyer: 0.12,
};
const GLOW = 0.15;

// ---------------- the collection: every kind there is to find ----------------
const COUNT_NAME = [
  "",
  "Single star",
  "Binary",
  "Trinary",
  "Quadruple",
  "Quintuple",
  "Sextuple",
  "Septuple",
];
const CENTRE_NAME = {
  blackhole: "Black hole",
  neutron: "Neutron star",
  whitedwarf: "White dwarf",
  browndwarf: "Brown dwarf",
  redgiant: "Red giant",
};
const STAR_NAME = {
  M: "Red dwarf (M)",
  K: "Orange dwarf (K)",
  G: "Yellow dwarf (G)",
  F: "Yellow-white (F)",
  A: "White star (A)",
  B: "Blue-white giant (B)",
  redgiant: "Red giant",
  whitedwarf: "White dwarf",
  browndwarf: "Brown dwarf",
  neutron: "Neutron star",
  blackhole: "Black hole",
};
const STRUCT_NAME = {
  ring: "Orbital ring",
  rift: "Spatial rift",
  beacon: "Lone beacon",
  dyson: "Dyson swarm",
  hulk: "Drifting hulk",
  lift: "Stellar lift",
  chandelier: "Chandelier rig",
  ringworld: "Ringworld",
  wreck: "Crashed vessel",
  ruins: "Ancient ruins",
  monolith: "Monolith",
};
Object.entries(STRUCTURES).forEach(([k, s]) => {
  STRUCT_NAME[k] = s.name;
});
const PLAN_NAME = {
  grazer: "Grazer",
  skitter: "Skitter",
  floater: "Floater",
  giant: "Giant",
  flyer: "Flyer",
};

function slotList(cat, entries) {
  return entries.map(([key, label, p]) => ({
    key,
    label,
    p,
    tier: tierOf(cat, p),
  }));
}
export const COLLECTION = {
  systems: slotList("systems", [
    ...Object.keys(SYSTEM_COUNT).map((n) => [
      "n" + n,
      COUNT_NAME[n],
      SYSTEM_COUNT[n],
    ]),
    ...Object.keys(SYSTEM_CENTRE).map((k) => [
      "c-" + k,
      CENTRE_NAME[k] + " system",
      SYSTEM_CENTRE[k],
    ]),
  ]),
  stars: slotList(
    "stars",
    Object.keys(STAR).map((k) => [k, STAR_NAME[k], STAR[k]]),
  ),
  planets: slotList(
    "planets",
    Object.keys(PLANET_TYPE).map((k) => [
      k,
      PLANET_TYPES[k].label,
      PLANET_TYPE[k],
    ]),
  ),
  anomalies: slotList("anomalies", [
    ...Object.keys(STRUCTURE).map((k) => [k, STRUCT_NAME[k], STRUCTURE[k]]),
    ...Object.keys(FIND).map((k) => [k, STRUCT_NAME[k], FIND[k]]),
  ]),
  life: slotList(
    "life",
    Object.keys(PLAN).map((k) => [k, PLAN_NAME[k], PLAN[k]]),
  ),
};

function entry(cat, id, key, name, sub, p, reason, slots) {
  return {
    id,
    cat,
    key,
    name,
    sub,
    p,
    tier: tierOf(cat, p),
    reason,
    slots: slots || [key],
  };
}

// ---------------- describing what was found ----------------
export function describePlanet(p) {
  const def = PLANET_TYPES[p.type];
  const host = SYSTEM.stars && SYSTEM.stars[p.parentStar];
  const notes = [];
  let prob = PLANET_TYPE[p.type] || 0.02;
  const add = (label, fp) => {
    notes.push(label);
    prob *= fp;
  };
  if (p.ring)
    add(
      p.giant ? "ringed" : "ringed rocky world",
      p.giant ? PLANET_FEATURE.ring : PLANET_FEATURE.ringRocky,
    );
  const nm = p.moons ? p.moons.length : 0;
  if (nm >= 34) add(`${nm} moons`, PLANET_FEATURE.megaMoons);
  else if (nm >= 13) add(`${nm} moons`, PLANET_FEATURE.moonRich);
  if (p.orbitSpeed < 0) add("orbits backwards", PLANET_FEATURE.retro);
  if (p.ecc > 0.35) add("extremely oval orbit", PLANET_FEATURE.highEcc);
  if (Math.abs(p.inc || 0) > 1)
    add("steeply tilted orbit", PLANET_FEATURE.steep);
  if (p.circumbinary) add("circles two suns", PLANET_FEATURE.circum);
  if (host && ["neutron", "blackhole", "whitedwarf"].includes(host.kind))
    add(`orbits a ${host.label}`, PLANET_FEATURE.exoticHost);
  const reason = notes.length
    ? `${def.label.toLowerCase()}, ${notes.join(", ")}`
    : def.label.toLowerCase();
  return entry(
    "planets",
    p.id,
    p.type,
    p.name,
    `${def.label} · ${SYSTEM.title}`,
    prob,
    reason,
  );
}

export function describeStar(star) {
  const key = star.kind === "ms" ? star.spectral[0] : star.kind;
  return entry(
    "stars",
    star.id,
    key,
    star.name,
    `${star.label} · ${SYSTEM.title}`,
    STAR[key] || 0.01,
    star.label,
  );
}

export function describeStructure(s) {
  return entry(
    "anomalies",
    s.id,
    s.structure,
    s.name,
    `${s.anomaly ? "Anomaly" : "Megastructure"} · ${SYSTEM.title}`,
    STRUCTURE[s.structure] || 0.01,
    s.name.toLowerCase(),
  );
}

export function describeSystem(sys) {
  const n = sys.stars.length;
  const centre = sys.stars[0].kind;
  const notes = [];
  let p = n >= 3 ? SYSTEM_COUNT[n] : 1;
  if (n >= 3) notes.push(COUNT_NAME[n].toLowerCase());
  const slots = ["n" + n];
  if (centre !== "ms") {
    p *= SYSTEM_CENTRE[centre];
    notes.push(
      `${centre === "redgiant" ? "red giant" : CENTRE_NAME[centre].toLowerCase()} at the centre`,
    );
    slots.push("c-" + centre);
  }
  const has = (f) => sys.planets.some((x) => x[f]);
  if (has("circumbinary")) {
    p *= SYSTEM_FEATURE.circumbinary;
    notes.push("circumbinary worlds");
  }
  if (sys.structures.some((x) => !x.anomaly)) {
    p *= SYSTEM_FEATURE.landmark;
    notes.push("a megastructure");
  }
  if (sys.structures.some((x) => x.anomaly)) {
    p *= SYSTEM_FEATURE.anomaly;
    notes.push("an anomaly");
  }
  if (sys.belts.length >= 3) {
    p *= SYSTEM_FEATURE.belts3;
    notes.push("three belts");
  }
  if (sys.planets.length >= 10) {
    p *= SYSTEM_FEATURE.crowded;
    notes.push("ten or more worlds");
  }
  if (!notes.length) {
    p = SYSTEM_COUNT[n] || 0.3;
    notes.push(COUNT_NAME[n].toLowerCase());
  }
  return entry(
    "systems",
    "sys-" + sys.seed,
    "n" + n,
    sys.name,
    sys.summary,
    p,
    notes.join(", "),
    slots,
  );
}

export function describeFind(f) {
  return entry(
    "anomalies",
    f.id,
    f.kind,
    f.name,
    `Surface find · ${f.planetName}`,
    FIND[f.kind],
    f.name.toLowerCase(),
  );
}

export function describeCreature(c) {
  const p = PLAN[c.plan] * (c.glow ? GLOW : 1 - GLOW);
  return entry(
    "life",
    c.sp || c.id,
    c.plan,
    c.species,
    `${c.glow ? "Luminous " : ""}${PLAN_NAME[c.plan].toLowerCase()} · ${c.planetName}`,
    p,
    `${c.glow ? "luminous " : ""}${PLAN_NAME[c.plan].toLowerCase()}, ${temper(c)}`,
  );
}
