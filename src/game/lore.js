// ALL in-game story text lives here. Read LORE.md before editing.
import { SYSTEM, PLANET_TYPES } from "./systemGen";

export const SPEAKERS = {
  CONTROL: { label: "EXPLORATION AUTHORITY", color: "#5ad1ff" },
  SHIP: { label: "SHIP SYSTEMS", color: "#9fe3b0" },
  UNKNOWN: { label: "▒ UNKNOWN SIGNAL ▒", color: "#ffb347", glitch: true },
};

export function introTransmissions(name = "Pilot") {
  return [
    {
      speaker: "CONTROL",
      text: `Pilot ${name}, you are clear to proceed. Thirty-one systems have gone silent. You are the first to follow a signal instead of fleeing it.`,
      duration: 7000,
    },
    {
      speaker: "CONTROL",
      text: "These coordinates were on no chart. No beacons. No traffic. Whatever is out there, we have no data.",
      duration: 6000,
    },
    {
      speaker: "SHIP",
      text: `Arrival confirmed: ${SYSTEM.name} system, uncharted. A beacon is transmitting from the third planet. Registry match: survey vessel MERIDIAN, lost 47 years ago.`,
      duration: 7500,
      objective: "Investigate the signal source (marked in amber)",
    },
    {
      speaker: "UNKNOWN",
      text: `${name}. We have been waiting for you. Do not trust the quiet.`,
      duration: 6000,
    },
  ];
}

// ---------- Scan logs (lore channel #2) ----------
const TYPE_LINE = {
  rocky: "Barren crust under a thin dust atmosphere. No surface water.",
  desert:
    "Arid surface of windblown silicates. Air breathable only under filtration.",
  ocean:
    "Global ocean with scattered landmasses. Nitrogen-oxygen atmosphere. Near-habitable.",
  ice: "Frozen surface, sublimating near the equator. Liquid water detected below the ice.",
  volcanic: "Active volcanism. Surface temperature exceeds 400 C.",
  gas: "Hydrogen-helium envelope with banded storm systems.",
  icegiant: "Methane-rich envelope. Extreme winds. No solid surface.",
};

// One hook per planet index. Every world gives the player a fact or a question.
const FRAGMENTS = [
  "Geometric scoring detected in the crust. Too regular to be natural, and older than the current climate.",
  "Every radio frequency here is dead. Not jammed. Absent, as if the noise itself had been removed.",
  null, // index 2 is the anchor planet, handled separately
  "Orbital debris carries Authority hull coatings. Three vessels. None appear on any loss register.",
  "A faint, regular pulse from deep below. One beat every 47 seconds.",
];

export function scanLog(p) {
  const def = PLANET_TYPES[p.type];

  if (p.anchor) {
    return {
      id: p.id,
      title: p.name.toUpperCase(),
      subtitle: `${def.label} · SIGNAL SOURCE`,
      lines: [
        "Beacon carrier identified: survey vessel MERIDIAN.",
        "The transmission timestamp reads today. MERIDIAN has been gone for 47 years.",
        "Signal origin resolved to a structure on the surface. Not human-built.",
      ],
      transmissions: [
        {
          speaker: "SHIP",
          text: "Source resolved: a structure on the surface. Its timestamp reads today. MERIDIAN has been gone for 47 years.",
          duration: 8000,
          objective: `Descend to ${p.name}: fly close, then press G`,
        },
        {
          speaker: "CONTROL",
          text: "Pilot, MERIDIAN's recorder was sealed when it was lost. That recording should not exist.",
          duration: 6500,
        },
        {
          speaker: "UNKNOWN",
          text: "It was never a distress call. It is a door.",
          duration: 5500,
        },
      ],
    };
  }

  return {
    id: p.id,
    title: p.name.toUpperCase(),
    subtitle: def.label,
    lines: [TYPE_LINE[p.type], FRAGMENTS[p.index]],
  };
}

// ---------- Descent and landing (DRAFT) ----------
export function descentTransmissions() {
  return [
    {
      speaker: "SHIP",
      text: "Autopilot engaged. Entering the atmosphere. Hold on.",
      duration: 4500,
    },
  ];
}

export function landingTransmissions(p, name = "Pilot") {
  return [
    {
      speaker: "SHIP",
      text: `Touchdown on ${p.name}. The beacon is strong here. Nothing else is transmitting. Nothing.`,
      duration: 7000,
      objective: "Find the structure broadcasting the signal",
    },
    {
      speaker: "UNKNOWN",
      text: `The door is open, ${name}. Take your time. It has waited longer.`,
      duration: 6000,
    },
  ];
}

export function surveyTransmissions() {
  return [
    {
      speaker: "CONTROL",
      text: "Pilot, your full survey just reached us. Every world in Vesper carries a fragment of the same story. Something was here long before MERIDIAN.",
      duration: 8000,
    },
  ];
}
