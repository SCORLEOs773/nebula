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
      text: `Arrival confirmed: ${SYSTEM.title}, uncharted. Primary star ${SYSTEM.star.name}, a ${SYSTEM.star.kind}.`,
      duration: 6000,
    },
    {
      speaker: "SHIP",
      text: "A beacon is transmitting from the third planet. Registry match: survey vessel MERIDIAN, lost 47 years ago.",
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
// One hook per planet index. Every world gives the player a fact or a question.
const PLANET_HOOKS = [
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
    lines: [TYPE_LINE[p.type], PLANET_HOOKS[p.index]],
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
      objective: "Find the structure: follow the beam of light",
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

// ---------- Surface (APPROVED canon) ----------
export const FRAGMENTS = [
  {
    id: "f0",
    title: "NAVIGATOR OKAFOR · DAY 1",
    lines: [
      "We set down by the beacon. The structure predates the crust it stands on. Varga says that is impossible, so I wrote it down twice.",
    ],
  },
  {
    id: "f1",
    title: "ENGINEER REYES · DAY 2",
    lines: [
      "Every system we brought runs perfectly here. No drift, no noise, no faults. It is as if the world is holding its breath so we can work.",
    ],
  },
  {
    id: "f2",
    title: "MEDIC TAM · DAY 3",
    lines: [
      "Nobody has dreamed in three nights, and nobody is complaining. That is what frightens me.",
    ],
  },
  {
    id: "f3",
    title: "NAVIGATOR OKAFOR · DAY 4",
    lines: [
      "Reyes walked to the door at dawn. He said it was calling his name, gently, like a parent. He stepped through, and the door did not close.",
    ],
  },
  {
    id: "f4",
    title: "CAPTAIN VARGA · DAY 6",
    lines: [
      "It promises that nothing will ever be lost again. I think that is the lie. I am sealing the recorder.",
    ],
  },
];

export function fragmentLog(f) {
  return {
    id: f.id,
    title: f.title,
    subtitle: "Crew data fragment",
    lines: f.lines,
  };
}

export function wreckLog() {
  return {
    id: "wreck",
    title: "MERIDIAN · FLIGHT RECORDER",
    subtitle: "Wreck site",
    lines: [
      "The recorder seal opened as you approached. Nothing triggered it.",
      'Captain Varga, final entry: "Whoever opens this, listen. It will use your name. It will sound like someone who loves you. Do not answer it."',
      "The hull shows 47 years of wear. The recorder shows none.",
    ],
  };
}

export function wreckTransmissions(name = "Pilot") {
  return [
    {
      speaker: "SHIP",
      text: "Recorder recovered. Its seal opened by itself as you approached. The last entry is a warning.",
      duration: 7000,
      objective:
        "Reach the structure. Recover crew fragments on the way (optional)",
    },
    {
      speaker: "CONTROL",
      text: `${name}, that warning is in the original MERIDIAN file. Someone removed it from the copy I was given. I am sorry. I did not know.`,
      duration: 8000,
    },
    {
      speaker: "UNKNOWN",
      text: `She was frightened, ${name}. Frightened people say many things. Come and see for yourself.`,
      duration: 6500,
    },
  ];
}

export function archiveTransmissions() {
  return [
    {
      speaker: "SHIP",
      text: "Five crew voices recovered. One pattern in all of them: the door never forced anyone. It asked, and they went.",
      duration: 8000,
    },
  ];
}

export function doorTransmissions(name = "Pilot") {
  return [
    {
      speaker: "SHIP",
      text: "Proximity alert. The structure is responding to you. No power source detected. It is simply awake.",
      duration: 7000,
    },
    {
      speaker: "UNKNOWN",
      text: `There you are, ${name}. Forty-seven years I have waited. Step closer. Nothing here can hurt you.`,
      duration: 7500,
    },
    {
      speaker: "CONTROL",
      text: "Pilot, do not go through. Repeat, do not go through. Return to your ship and we will",
      duration: 6000,
      objective: "The door stands open. Beyond it: to be continued",
    },
  ];
}
