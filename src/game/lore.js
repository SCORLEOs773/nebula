// ALL in-game story text lives here. Read LORE.md before editing.
import { SYSTEM, PLANET_TYPES } from "./systemGen";
import { ENGINE } from "./upgrades";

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

// ---------- Descent and landing (APPROVED) ----------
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
      objective: "Step through the ring, or turn back to your ship",
    },
  ];
}

// ---------- Interior (APPROVED canon) ----------
export function interiorTransmissions(name = "Pilot") {
  return [
    {
      speaker: "SHIP",
      text: "No atmosphere, no power source, and every surface is lit. The inside is larger than the outside.",
      duration: 7500,
      objective: "Follow the corridor",
    },
  ];
}

export function antechamberTransmissions() {
  return [
    {
      speaker: "SHIP",
      text: "Four pylons ring a central pedestal. The walls are not decorative, they are listening.",
      duration: 7000,
      objective: "Touch the central pedestal (E), then repeat what it sings",
    },
  ];
}

export function echoHintTransmissions(name = "Pilot") {
  return [
    {
      speaker: "UNKNOWN",
      text: `It is not a test, ${name}. I only want to learn how you sound.`,
      duration: 6000,
    },
  ];
}

export function echoSolvedTransmissions(name = "Pilot") {
  return [
    {
      speaker: "UNKNOWN",
      text: `There. That is how you sound, ${name}. Thank you.`,
      duration: 6000,
    },
    {
      speaker: "SHIP",
      text: "The far gate has opened. Beyond it the sensors read nothing, which is not the same as empty.",
      duration: 7500,
      objective: "Continue through the far gate",
    },
  ];
}

export function hallTransmissions() {
  return [
    {
      speaker: "SHIP",
      text: "Four life signs ahead, stationary. Their readings have not changed in 47 years.",
      duration: 7500,
      objective:
        "Listen to the crew (E on each), then approach the light at the end of the hall",
    },
    {
      speaker: "CONTROL",
      text: "Pilot, those are MERIDIAN's crew. They are alive, and I do not know whether that is good news.",
      duration: 8000,
    },
  ];
}

// Order matches the figures in Interior.jsx: Reyes, Tam, Okafor, Varga
export const KEPT = [
  {
    id: "k0",
    name: "REYES",
    role: "Engineer",
    note: "Engineer Reyes stands facing the light, hands open at his sides, as if he has just set something down.",
    line: "I am not lost. I only stopped needing the way back.",
  },
  {
    id: "k1",
    name: "TAM",
    role: "Medic",
    note: "Medic Tam is smiling with her eyes closed. Her pulse reads sixty beats a minute, steady as a metronome.",
    line: "I dream again. Always the same dream. I am not afraid of it.",
  },
  {
    id: "k2",
    name: "OKAFOR",
    role: "Navigator",
    note: "Navigator Okafor holds a stylus above a slate. The slate is covered in one sentence, written hundreds of times in perfect handwriting.",
    line: "I keep writing it down. There is nothing new to write. It is wonderful.",
  },
  {
    id: "k3",
    name: "VARGA",
    role: "Captain",
    note: "Captain Varga stands apart from the others, facing the way she came in. She is the only one whose hands are closed.",
    line: "I told someone not to answer. I cannot remember why I wanted to.",
  },
];

export function keptLog(k) {
  return {
    id: k.id,
    title: `${k.role.toUpperCase()} ${k.name}`,
    subtitle: "MERIDIAN crew · still here",
    lines: [k.note, `"${k.line}"`],
  };
}

export function keptAllTransmissions() {
  return [
    {
      speaker: "SHIP",
      text: "Four voices recorded. All of them are at peace, which is the part I cannot reconcile.",
      duration: 7500,
      objective: "Approach the light at the end of the hall (E)",
    },
  ];
}

export const DECISION = {
  question:
    "The light is asking for your answer. Whatever you say, it will remember.",
  options: [
    { key: "1", id: "answered", label: "Answer it", sub: "Say yes." },
    {
      key: "2",
      id: "silent",
      label: "Stay silent",
      sub: "Remember Varga's warning.",
    },
  ],
};

export function decisionTransmissions(name = "Pilot") {
  return [
    {
      speaker: "UNKNOWN",
      text: `Will you answer me, ${name}? Say yes, and I will show you everyone who ever stopped being afraid.`,
      duration: 8500,
    },
  ];
}

export function choiceTransmissions(choice, name = "Pilot") {
  const stair = {
    speaker: "SHIP",
    text: "The floor at the end of the hall has opened. A stair descends into warmth.",
    duration: 7000,
    objective: "Descend the stair",
  };
  if (choice === "answered") {
    return [
      {
        speaker: "UNKNOWN",
        text: `Thank you, ${name}. I did not bring you here to take anything, only to ask something, later.`,
        duration: 9000,
      },
      {
        speaker: "CONTROL",
        text: "Pilot, your signal just changed. Whatever you said, do not say it again.",
        duration: 7500,
      },
      stair,
    ];
  }
  return [
    {
      speaker: "UNKNOWN",
      text: `Silence is also an answer, ${name}. I have heard it before, and it never lasts.`,
      duration: 8000,
    },
    {
      speaker: "CONTROL",
      text: "Good. Stay with me, Pilot. There is something I should have told you before you left.",
      duration: 8000,
    },
    stair,
  ];
}

export const CHAPTER_OBJECTIVE =
  "Chapter One complete. Finish the survey, recover every fragment, hear every voice";

// ---------- Progression: derelicts and upgrades (APPROVED canon) ----------
// Orbiting the fourth planet: three Authority survey ships, each sent here in secret.
export const DERELICTS = [
  {
    id: "d0",
    title: "AUTHORITY VESSEL KITE",
    years: 29,
    lines: [
      "Authority survey vessel KITE. Its hull matches no loss register. It left port 29 years ago under sealed orders.",
      'Last log: "Observe only. Do not land. Do not report. The beacon says our names every night now."',
      "A navigation core is intact in the stern.",
    ],
  },
  {
    id: "d1",
    title: "AUTHORITY VESSEL PENNANT",
    years: 18,
    lines: [
      "Authority survey vessel PENNANT. Sent 11 years after KITE, with the same orders and the same seal.",
      'Last log: "Our pilot says he can hear his daughter. She died before we launched. He has stopped answering questions. We left the engines idle on purpose."',
      "A navigation core is intact in the stern.",
    ],
  },
  {
    id: "d2",
    title: "AUTHORITY VESSEL ARGO",
    years: 6,
    lines: [
      "Authority survey vessel ARGO. The most recent loss, 6 years ago, and on no register anywhere.",
      'Last log, addressed to whoever comes next: "They sent us knowing what was here. Our orders carry the same seal as MERIDIAN\'s. We are leaving our core for you. It is the only way out we trust."',
      "A navigation core is intact in the stern.",
    ],
  },
];

export function salvageLog(d) {
  return {
    id: d.id,
    title: d.title,
    subtitle: `Derelict · lost ${d.years} years ago`,
    lines: d.lines,
  };
}

export function salvageTransmissions(count, name = "Pilot") {
  if (count === 1) {
    return [
      {
        speaker: "CONTROL",
        text: "Pilot, those registry numbers are real. They are also sealed above my clearance level.",
        duration: 7000,
        objective: "Find the other anomalies near the fourth planet",
      },
    ];
  }
  if (count === 2) {
    return [
      {
        speaker: "SHIP",
        text: "Second vessel, same orders, same seal. These ships were not lost. They were sent, one at a time, and left here.",
        duration: 8000,
        objective: "Find the last anomaly",
      },
    ];
  }
  return [
    {
      speaker: "SHIP",
      text: "Three navigation cores recovered. Together they can drive a jump. The Authority has visited this system three times before you.",
      duration: 8500,
      objective: "Build the jump core in Ship Systems (U)",
    },
    {
      speaker: "CONTROL",
      text: `I did not send them, ${name}. I think I know who did. Not on this channel.`,
      duration: 7500,
    },
  ];
}

export function upgradeTransmissions(kind, level, name = "Pilot") {
  if (kind === "engine") {
    const e = ENGINE[level];
    return [
      {
        speaker: "SHIP",
        text: `Engine ${e.name} online. Cruise ${e.max} m/s, boost ${e.boost} m/s.`,
        duration: 5500,
      },
    ];
  }
  if (kind === "scanner") {
    if (level === 1) {
      return [
        {
          speaker: "SHIP",
          text: "Scanner Mk II online. Three metallic anomalies resolved near the fourth planet. Orbital debris, Authority hull coatings.",
          duration: 8500,
          objective:
            "Investigate the anomalies near the fourth planet (fly close, press R)",
        },
      ];
    }
    return [
      {
        speaker: "SHIP",
        text: "Scanner Mk III online. Longer reach, faster scans.",
        duration: 5500,
      },
    ];
  }
  return [
    {
      speaker: "SHIP",
      text: "Jump core online. Destinations on file: none. Something will have to give us one.",
      duration: 7500,
      objective: "The jump core is ready. Find a destination",
    },
    {
      speaker: "UNKNOWN",
      text: `You are building a way out, ${name}. How interesting. Do not leave without saying goodbye.`,
      duration: 7500,
    },
  ];
}
