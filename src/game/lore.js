// ALL in-game story text lives here. Read LORE.md before editing.
import { SYSTEM, PLANET_TYPES, surfaceGravity } from "./systemGen";
import { planetRadiusKm } from "./units";
import { TIER_LABEL, oneIn } from "./cosmopedia";
import { ENGINE, COSTS } from "./upgrades";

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

// ---------- Chapter overlays (text moved out of HUD.jsx) ----------
export const CHAPTER_ONE_END = {
  label: "CHAPTER ONE",
  title: "THE LAST SIGNAL",
  status: "COMPLETE",
  answered: "YOU ANSWERED THE VOICE",
  silent: "YOU STAYED SILENT",
  body: "The stair continues down, and so does the story. Anything you missed is still out there.",
  prompt: "PRESS ENTER · KEEP EXPLORING",
};

// ---------- Chapter Two: The Way Out (new canon, owner approved) ----------
// Canon: Control removed Varga's warning itself. It believed no pilot would walk
// through the door if they had read it. It still does not know who is above it.
export const CH2_OBJECTIVES = {
  scanner:
    "Install Scanner Mk II in Ship Systems (U). It reveals the Authority wrecks near the fourth planet",
  salvage:
    "Salvage the Authority wrecks around the fourth planet: fly within 130 m and press R",
  build: "Build the jump core in Ship Systems (U)",
  confessed: "Return to the structure and take the stair down",
  done: "Chapter Two complete. The jump core now holds a destination",
};

// Plays when the Chapter One overlay is dismissed. Branches on the first choice.
export function chapterTwoTransmissions(choice, name = "Pilot", built = false) {
  const lines = chapterTwoVoices(choice, name, built);
  if (built) return lines;
  // Spell out how to get there, once
  return [
    ...lines,
    {
      speaker: "SHIP",
      text: `The jump core needs three Authority navigation cores, ${COSTS.jump.ferrite} ferrite and ${COSTS.jump.lumen} lumen. Scanner Mk II will show where the cores are.`,
      duration: 10000,
    },
  ];
}

function chapterTwoVoices(choice, name = "Pilot", built = false) {
  if (choice === "answered") {
    return [
      {
        speaker: "UNKNOWN",
        text: `I am still here, ${name}. You gave me your answer, and I have been keeping it warm.`,
        duration: 7000,
      },
      {
        speaker: "CONTROL",
        text: built
          ? "Pilot, that signal is still on our channel and I cannot make it leave. I owe you the truth, and you have earned it."
          : "Pilot, that signal is still on our channel and I cannot make it leave. I owe you the truth, and I will give it once your jump core is built.",
        duration: 10000,
      },
    ];
  }
  return [
    {
      speaker: "UNKNOWN",
      text: `Still quiet, ${name}? It will not last. It never does.`,
      duration: 5500,
    },
    {
      speaker: "CONTROL",
      text: built
        ? "Pilot, I said there was something I should have told you. You built the core, so I will."
        : "Pilot, I said there was something I should have told you. Build the jump core, and I will tell you all of it.",
      duration: 8500,
    },
  ];
}

export function confessionLog() {
  return {
    id: "ch2_correction",
    title: "EXPLORATION AUTHORITY · CONTROL",
    subtitle: "A correction",
    lines: [
      "At the MERIDIAN wreck, Control said it did not know who removed Varga's warning.",
      "Control removed it. It believed no pilot would walk through the door if they had read it.",
      "Control still does not know who sent KITE, PENNANT or ARGO, or who sits above its clearance.",
    ],
  };
}

// Control's confession. Plays when the jump core is built.
export function confessionTransmissions(name = "Pilot") {
  return [
    {
      speaker: "CONTROL",
      text: "Pilot, at the wreck I said I did not know who removed Varga's warning. That was a lie: I removed it.",
      duration: 8500,
    },
    {
      speaker: "CONTROL",
      text: `I believed no pilot would walk through that door if they had read it, ${name}. Thirty-one systems have gone silent, and I wanted the answer more than I wanted you safe.`,
      duration: 12000,
    },
    {
      speaker: "CONTROL",
      text: "I do not know who sent KITE, PENNANT or ARGO, and I never gave the order. I only know that I stopped asking who did.",
      duration: 9500,
    },
    {
      speaker: "CONTROL",
      text: "Go back to the door if you must, Pilot. Go knowing everything I knew.",
      duration: 6000,
    },
    {
      speaker: "UNKNOWN",
      text: `So someone hid her warning from you, ${name}. Come back to the stair and say goodbye.`,
      duration: 7000,
      objective: CH2_OBJECTIVES.confessed,
    },
  ];
}

// The farewell: second decision, below the stair. Reads the first choice.
export const FAREWELL = {
  header: "▒ THE VOICE WAITS ▒",
  question:
    "Everyone who leaves is asked to say goodbye. What you say, or do not say, it will keep.",
  options: [
    {
      key: "1",
      id: "goodbye",
      label: "Say goodbye",
      sub: "Tell it you are leaving. Mean it.",
    },
    {
      key: "2",
      id: "wordless",
      label: "Leave without a word",
      sub: "Some doors should not be thanked.",
    },
  ],
};

export function farewellTransmissions(choice, name = "Pilot") {
  return [
    {
      speaker: "SHIP",
      text: "The stair is singing. Four voices, very soft, all of them asking the same thing.",
      duration: 7000,
    },
    {
      speaker: "UNKNOWN",
      text:
        choice === "answered"
          ? `You answered me once, ${name}, so I will ask what I kept. Will you stay?`
          : `You gave me no answer, ${name}, and I learned you anyway. Will you stay?`,
      duration: 8000,
    },
  ];
}

export function farewellResultTransmissions(farewell, name = "Pilot") {
  const chart = {
    speaker: "SHIP",
    text: "The stair walls have drawn a chart: thirty-one dark points and one that is not. A destination has been added to the jump core.",
    duration: 9500,
  };
  if (farewell === "goodbye") {
    return [
      {
        speaker: "UNKNOWN",
        text: `Goodbye, ${name}. I will remember how you sound.`,
        duration: 6000,
      },
      chart,
      {
        speaker: "CONTROL",
        text: "Pilot, I see it too. Go if you must, and this time I will be listening.",
        duration: 7000,
      },
    ];
  }
  return [
    {
      speaker: "UNKNOWN",
      text: `Even without a word, ${name}, I heard you leave. That is also a way of saying it.`,
      duration: 7500,
    },
    chart,
    {
      speaker: "CONTROL",
      text: "Pilot, you walked away without a word. I think Varga would have approved.",
      duration: 7000,
    },
  ];
}

export const CHAPTER_TWO_END = {
  label: "CHAPTER TWO",
  title: "THE WAY OUT",
  status: "COMPLETE",
  goodbye: "YOU SAID GOODBYE",
  wordless: "YOU LEFT WITHOUT A WORD",
  destinationLabel: "JUMP DESTINATION",
  destination: "THE THIRTY-SECOND SYSTEM",
  note: "Thirty-one systems have gone silent. One has not, yet.",
  body: "The jump itself waits for Chapter Three. Until then, Vesper is yours to finish.",
  prompt: "PRESS ENTER · KEEP EXPLORING",
};

// Shown under the objective while Chapter Two waits for the jump core
export const CH2_CHECKLIST = {
  title: "TO OPEN THE STAIR",
  scanner: "Scanner Mk II installed",
  scannerHint: "Ship Systems (U). Without it the wrecks stay invisible",
  wrecks: "Authority wrecks salvaged",
  wrecksHint: "Orbiting the fourth planet. Within 130 m, press R",
  core: "Jump core built",
  coreHint: (c) =>
    `Ship Systems (U). Needs all three navigation cores, ${c.ferrite} ferrite, ${c.lumen} lumen`,
};

// The stair stays sealed until the jump core exists and Control has confessed
export function stairSealedTransmissions() {
  return [
    {
      speaker: "SHIP",
      text: "The stair does not respond. The structure seems to be waiting until you have a way out.",
      duration: 7500,
    },
  ];
}

// ---------- Game modes and DRIFT, the open universe ----------
export const GAME_MODES = {
  story: {
    name: "THE LAST SIGNAL",
    tag: "STORY",
    blurb:
      "A lost survey ship. A beacon that should not exist. Follow the signal.",
  },
  adventure: {
    name: "DRIFT",
    tag: "OPEN UNIVERSE",
    blurb:
      "No signal. No orders. An endless dark of strange suns. Go where you like.",
  },
};

// Short line shown on a save slot
export function slotDetail(mode, d) {
  if (mode === "adventure") {
    const n = Object.keys(d.visited || {}).length;
    return `${n} ${n === 1 ? "SYSTEM" : "SYSTEMS"} VISITED`;
  }
  const a = d.achievements || {};
  return a.chapter2
    ? "CHAPTER TWO COMPLETE"
    : a.chapter1
      ? "CHAPTER TWO"
      : "CHAPTER ONE";
}

export function driftObjective(scannedHere) {
  const n = SYSTEM.planets.length;
  if (scannedHere >= n)
    return `${SYSTEM.title} surveyed. Fly to another star and press G to jump`;
  return `Survey ${SYSTEM.title}: ${scannedHere}/${n} worlds scanned (aim, hold F)`;
}

export function driftIntroTransmissions(name = "Pilot") {
  return [
    {
      speaker: "SHIP",
      text: `Systems nominal, ${name}. No orders, no signal, no destination. Everything out here is yours to find.`,
      duration: 9000,
    },
    {
      speaker: "SHIP",
      text: "Aim at a world and hold F to scan it. Fly close to any star and press G to jump. U is ship systems, J is your journal.",
      duration: 11000,
      objective: driftObjective(0),
    },
  ];
}

export function driftArrivalTransmissions(firstVisit, scannedHere) {
  const n = SYSTEM.planets.length;
  return [
    {
      speaker: "SHIP",
      text: firstVisit
        ? `Jump complete. ${SYSTEM.title}: ${SYSTEM.summary || `${SYSTEM.star.kind}, ${n} worlds`}. No traffic on any band.`
        : `Back in ${SYSTEM.title}. Nothing has changed. Nothing ever does out here.`,
      duration: 8000,
      objective: driftObjective(scannedHere),
    },
  ];
}

export function driftSurveyTransmissions() {
  return [
    {
      speaker: "SHIP",
      text: `Every world in ${SYSTEM.title} is logged. The nearest unmapped star is a short flight away.`,
      duration: 7500,
      objective: driftObjective(SYSTEM.planets.length),
    },
  ];
}

const DRIFT_HOOKS = [
  "Old impact scars, worn smooth. Nothing has disturbed them in a very long time.",
  "A faint regular tone in the crust. It stops when the scanner looks at it.",
  "Straight lines in the terrain, too long to be rivers and too old to be roads.",
  "The night side is perfectly dark. No lights, no fires, no signal.",
  "Salt flats the colour of bone, in patterns that repeat.",
  "Radio silence across every band. Not quiet: silent.",
  "A single column of vapour rises from the pole and never changes.",
  "The magnetic field flips on a schedule the scanner cannot explain.",
  "Ice in a shape that looks, from orbit, like a handprint.",
  "In the lee of one mountain the dust lies in perfect rows.",
  "The surface returns the scanner's pulse a moment too early.",
  "No sign of life. No sign there ever was. Only the feeling of being looked at.",
];
const DRIFT_GIANT_HOOKS = [
  "A storm older than any record. It has not moved in all the time anyone has watched.",
  "Deep in the cloud, a slow regular glow. Lightning, probably.",
  "The bands align too neatly. Probably chance.",
  "Something large orbited here once. Only a thin grit of it remains.",
  "The upper atmosphere hums at a frequency the ship does not like.",
];

const STRUCTURE_LOGS = {
  dyson: [
    "A shell of ten million panels, each catching starlight and sending it somewhere else.",
    "Nothing aboard answers a hail. The panels turn to follow the star, slowly, like flowers.",
  ],
  ring: [
    "A ring of alloy around the world, lit all the way round.",
    "The lights are on. Nothing has docked here in a very long time.",
  ],
  ringworld: [
    "A band wider than any planet's orbit, turning to hold a sky of its own on the inside.",
    "Rivers. Cloud. Cities that are dark. Whatever it was built for has not come back.",
  ],
  chandelier: [
    "A mast rising out of the cloud tops, hung with rings of lamps. Each ring is a collector.",
    "It is drawing the atmosphere up and away, and has been for longer than the planet has had a name.",
  ],
  lift: [
    "A thread of plasma lifted from the star's surface into a collector ring.",
    "The star is being slowly emptied. The collector is nearly full, and no ship has come to take it.",
  ],
  rift: [
    "A hole in the dark that the scanner cannot put a size on. It turns, or something around it does.",
    "The stars behind it do not line up with the stars beside it.",
  ],
  beacon: [
    "A single pillar of light on a lonely orbit, pulsing at a rhythm that almost repeats.",
    "It is not addressed to anyone. It has not been answered.",
  ],
  hulk: [
    "A hull the size of a city, tumbling. Its markings match no registry the ship holds.",
    "Every airlock is open. Every light is off.",
  ],
};

const STAR_LINES = {
  ms: "It lights everything here and does not care.",
  redgiant:
    "A swollen red giant. It is dying slowly, and everything near it with it.",
  whitedwarf:
    "The bare core of a dead star, no bigger than a world and brighter than it has any right to be.",
  neutron:
    "A mountain's mass in a city's width, spinning, sweeping its beams across the dark.",
  blackhole: "The scanner reports a mass and then stops reporting.",
  browndwarf:
    "Too small to be a star, too large to be a world. It glows a dull maroon, barely.",
};

export function driftScanLog(p) {
  if (p.starIndex !== undefined) {
    const st = SYSTEM.stars[p.starIndex];
    return {
      id: p.id,
      title: st.name.toUpperCase(),
      subtitle: `${st.label} · ${SYSTEM.title}`,
      lines: [
        `A ${st.label}. Spectral class ${st.spectral}.`,
        STAR_LINES[st.kind] || STAR_LINES.ms,
        ...(st.index > 0
          ? [
              "A companion: it circles the rest of the system and is circled in turn.",
            ]
          : []),
      ],
    };
  }
  if (p.structure) {
    return {
      id: p.id,
      title: p.name.toUpperCase(),
      subtitle: `${p.anomaly ? "Anomaly" : "Megastructure"} · ${SYSTEM.title}`,
      lines: STRUCTURE_LOGS[p.structure],
    };
  }
  const def = PLANET_TYPES[p.type];
  const pool = p.giant ? DRIFT_GIANT_HOOKS : DRIFT_HOOKS;
  const lines = [
    TYPE_LINE[p.type] || def.blurb,
    `Radius ${planetRadiusKm(p).toLocaleString("en-US")} km · gravity ${surfaceGravity(p)} m/s²${p.ring ? ". A ring system circles it" : ""}.`,
  ];
  if (p.moons && p.moons.length)
    lines.push(
      `${p.moons.length} ${p.moons.length === 1 ? "moon" : "moons"} in orbit.`,
    );
  const stars = SYSTEM.stars;
  if (stars && stars.length > 1)
    lines.push(
      p.circumbinary
        ? "It circles the whole group of suns at once."
        : `It orbits ${stars[p.parentStar].name}, a ${stars[p.parentStar].label}.`,
    );
  else if (stars && stars[0].kind !== "ms")
    lines.push(
      `Its sun is a ${stars[0].label}. Nothing about that is comfortable.`,
    );
  if (Math.abs(p.inc || 0) > 0.5)
    lines.push("Its orbit is steeply tilted against the rest of the system.");
  lines.push(pool[Math.abs(p.seed) % pool.length]);
  return {
    id: p.id,
    title: p.name.toUpperCase(),
    subtitle: `${def.label} · ${p.designation}`,
    lines,
  };
}

// ---------- Stars are dangerous ----------
export const HAZARD_TEXT = {
  1: "STAR PROXIMITY · TURN AWAY",
  2: "HULL OVERHEATING · LEAVE NOW",
};

export function hazardTransmissions(level) {
  return [
    level === 2
      ? {
          speaker: "SHIP",
          text: "Hull plating is failing. Get out of the star's glare, now.",
          duration: 6500,
        }
      : {
          speaker: "SHIP",
          text: "Hull temperature is climbing. The star is too close: turn away.",
          duration: 7000,
        },
  ];
}

export function retreatTransmissions(name = "Pilot") {
  return [
    {
      speaker: "SHIP",
      text: `Hull breach, ${name}. Emergency jump engaged. Some cargo was lost in the dump.`,
      duration: 8000,
    },
  ];
}

// ---------- Landing, surface finds and creatures (DRIFT) ----------
export function driftLandingTransmissions(p, g, creatures, name = "Pilot") {
  const def = PLANET_TYPES[p.type];
  const lines = [
    {
      speaker: "SHIP",
      text: `Touchdown on ${p.name}, ${name}. Gravity ${(g / 9.81).toFixed(2)} g. ${TYPE_LINE[p.type] || def.blurb}`,
      duration: 11000,
    },
  ];
  if (creatures > 0)
    lines.push({
      speaker: "SHIP",
      text: "Something out there is moving. Keep your distance, or do not.",
      duration: 6500,
    });
  return lines;
}

const FIND_TEXT = {
  dome: [
    "A dome of pale shell under the frost, sealed from the inside.",
    "The air trapped in it is older than the ice.",
  ],
  pillars: [
    "Two rows of columns, drowned to their shoulders.",
    "The wind has not worn the side that faces inward.",
  ],
  arch: [
    "An arch that the growth has wrapped but not broken.",
    "Nothing roots on the inner curve.",
  ],
  forge: [
    "A furnace of fitted basalt, still warm at the centre.",
    "There is no fuel anywhere, and no ash.",
  ],
  lattice: [
    "Crystals standing in a circle, too even to have grown.",
    "When you step close, they hum, then stop.",
  ],
  mast: [
    "A relay mast, its dish turned to an empty patch of sky.",
    "It has no power. It is still aimed.",
  ],
  wreck: [
    "A hull older than any registry the ship holds, half sunk into the ground.",
    "The cargo bay is open and mostly empty. What was left, you take.",
  ],
  ruins: [
    "A ring of worked stone, much older than the dust in its joints.",
    "The carvings are not a language. They are a pattern, repeated, and it feels as if the pattern is looking back.",
  ],
  monolith: [
    "A black slab, perfectly flat and perfectly cold.",
    "The scanner finds nothing inside it, and nothing that made it. Your reflection does not quite move with you.",
  ],
};
export function findLog(f, line) {
  return {
    id: f.id,
    title: f.name.toUpperCase(),
    subtitle: `Surface find · ${f.planetName}`,
    lines: [...FIND_TEXT[f.kind], ...(line ? [line] : [])],
  };
}

const PLAN_TEXT = {
  flyer: [
    "Long thin wings, riding the air in slow circles.",
    "The flock turns together, with no leader you can find.",
  ],
  grazer: [
    "A broad, slow animal grazing on something the ground grows.",
    "It watches you for a long time before deciding to leave.",
  ],
  skitter: [
    "Quick, low and many-legged. It is gone before the scanner finishes.",
    "Its trail is a line of tiny, regular footprints.",
  ],
  floater: [
    "A pale dome drifting a few metres off the ground, trailing fine threads.",
    "It follows you at a distance, and stops when you stop.",
  ],
  giant: [
    "A mountain with legs. It does not notice you, or does not mind.",
    "The ground feels it before you hear it.",
  ],
};
export function speciesName(c) {
  const a = [
    "Vel",
    "Orr",
    "Kes",
    "Thal",
    "Nim",
    "Ur",
    "Sev",
    "Ilo",
    "Rha",
    "Qua",
  ];
  const b = ["ine", "ax", "oth", "ia", "un", "ell", "ar", "ixi"];
  const s = Math.abs(c.seed);
  return `${a[s % a.length]}${b[(s >> 3) % b.length]} ${c.plan}`;
}
export function creatureLog(c, line) {
  return {
    id: c.id,
    title: c.species.toUpperCase(),
    subtitle: `${c.glow ? "Luminous " : ""}life form · ${c.planetName}`,
    lines: [
      ...PLAN_TEXT[c.plan],
      ...(c.glow
        ? ["It glows, softly, in a pattern that almost repeats."]
        : []),
      ...(line ? [line] : []),
    ],
  };
}

export function jetpackTransmissions(name = "Pilot") {
  return [
    {
      speaker: "SHIP",
      text: `Jetpack online, ${name}. From up there you can see how much of this world nobody has walked.`,
      duration: 7000,
    },
  ];
}

export function shipHailTransmissions(name = "Pilot") {
  return [
    {
      speaker: "SHIP",
      text: `Another vessel, ${name}. It does not answer, but it dips its lights as it passes.`,
      duration: 7500,
    },
  ];
}

export function raiderTransmissions(name = "Pilot") {
  return [
    {
      speaker: "SHIP",
      text: `Weapons signature, ${name}. Left click to fire, right click for a missile, or run.`,
      duration: 6500,
    },
  ];
}
export function raiderDownTransmissions() {
  return [
    {
      speaker: "SHIP",
      text: "Raider down. I am taking what is left of it aboard.",
      duration: 5500,
    },
  ];
}

export const ARTIFACTS = [
  {
    id: "a0",
    tier: 0,
    name: "Glass Tooth",
    shape: "shard",
    color: "#9fd8ff",
    text: "Too smooth to be natural, too worn to be new.",
  },
  {
    id: "a1",
    tier: 0,
    name: "Tally Stone",
    shape: "cube",
    color: "#c8b090",
    text: "Forty marks on one face. The forty-first was started.",
  },
  {
    id: "a2",
    tier: 0,
    name: "Copper Seed",
    shape: "orb",
    color: "#e0905a",
    text: "It is warm on one side only.",
  },
  {
    id: "a3",
    tier: 0,
    name: "Folded Wire",
    shape: "knot",
    color: "#b0b8c0",
    text: "Bend it, and it slowly bends back.",
  },
  {
    id: "a4",
    tier: 0,
    name: "Blind Lens",
    shape: "ring",
    color: "#8fe0c0",
    text: "Nothing shows through it, not even light you hold behind it.",
  },
  {
    id: "a5",
    tier: 0,
    name: "Salt Idol",
    shape: "spindle",
    color: "#f0e8d8",
    text: "Someone small made this for someone smaller.",
  },
  {
    id: "a6",
    tier: 0,
    name: "Cold Bead",
    shape: "core",
    color: "#70a0ff",
    text: "Frost forms on it in a warm cabin.",
  },
  {
    id: "a7",
    tier: 1,
    name: "Humming Prism",
    shape: "prism",
    color: "#c080ff",
    text: "It sounds one note when a sun rises.",
  },
  {
    id: "a8",
    tier: 1,
    name: "Navigator's Ring",
    shape: "ring",
    color: "#ffd070",
    text: "Its inner face is a star chart with one star scratched out.",
  },
  {
    id: "a9",
    tier: 1,
    name: "Sleeping Core",
    shape: "core",
    color: "#60ffb0",
    text: "Something inside turns over about once an hour.",
  },
  {
    id: "a10",
    tier: 1,
    name: "Ink Shard",
    shape: "shard",
    color: "#6060a0",
    text: "Its shadow falls toward the light.",
  },
  {
    id: "a11",
    tier: 1,
    name: "Choir Spindle",
    shape: "spindle",
    color: "#ff90c0",
    text: "Two of them would harmonise. You have only one.",
  },
  {
    id: "a12",
    tier: 1,
    name: "Weightless Cube",
    shape: "cube",
    color: "#d0f0ff",
    text: "Let go, and it stays where you left it.",
  },
  {
    id: "a13",
    tier: 2,
    name: "Map That Moves",
    shape: "knot",
    color: "#40e0ff",
    text: "The coastlines on it change while you are not looking.",
  },
  {
    id: "a14",
    tier: 2,
    name: "Ember Heart",
    shape: "orb",
    color: "#ff6030",
    text: "Still burning. There is nothing to burn.",
  },
  {
    id: "a15",
    tier: 2,
    name: "Second Shadow",
    shape: "prism",
    color: "#a050ff",
    text: "Holding it, you cast two.",
  },
  {
    id: "a16",
    tier: 2,
    name: "Listener's Coil",
    shape: "ring",
    color: "#50ffd0",
    text: "It repeats the last thing you said, much later.",
  },
  {
    id: "a17",
    tier: 2,
    name: "Red Meridian",
    shape: "spindle",
    color: "#ff4060",
    text: "A needle that always points away from home.",
  },
  {
    id: "a18",
    tier: 3,
    name: "Crown of Hours",
    shape: "ring",
    color: "#ffe060",
    text: "Clocks near it agree with each other and no one else.",
  },
  {
    id: "a19",
    tier: 3,
    name: "Unopened Door",
    shape: "cube",
    color: "#ffffff",
    text: "A box with a hinge and no seam.",
  },
  {
    id: "a20",
    tier: 3,
    name: "Star Ovum",
    shape: "orb",
    color: "#ffb040",
    text: "A very small sun, not yet hatched.",
  },
  {
    id: "a21",
    tier: 3,
    name: "Echo Skull",
    shape: "core",
    color: "#b0ffe0",
    text: "Put your ear to it and you hear your own ship.",
  },
  {
    id: "a22",
    tier: 4,
    name: "The First Word",
    shape: "knot",
    color: "#ffd040",
    text: "Every scanner reads it as a name. No two agree which.",
  },
  {
    id: "a23",
    tier: 4,
    name: "Quiet Itself",
    shape: "shard",
    color: "#e8e8ff",
    text: "All sound stops an arm's length from it.",
  },
];
export function artifactTransmissions(name, rarity) {
  return [
    {
      speaker: "SHIP",
      text: `Artifact aboard: ${name}. Rarity: ${rarity.toLowerCase()}.`,
      duration: 5500,
    },
  ];
}

export function stationTransmissions() {
  return [
    {
      speaker: "SHIP",
      text: "Docked. They do not ask where you found things.",
      duration: 5000,
    },
  ];
}

const many = (n, one, more) => (n === 1 ? one : `${n} ${more}`);
export const CONTRACT_TEXT = {
  scan: (n) => `Survey ${many(n, "a new world", "new worlds")}`,
  life: (n) => `Record ${many(n, "a new life form", "new life forms")}`,
  mine: (n) => `Extract ${n} resource nodes`,
  structure: (n) => `Investigate ${many(n, "a structure", "structures")}`,
  artifact: () => "Recover an artifact",
  jump: (n) => `Reach ${many(n, "a new star", "new stars")}`,
  raider: () => "Drive off a raider",
};
export function contractDoneTransmissions(credits) {
  return [
    {
      speaker: "SHIP",
      text: `Contract complete. ${credits} credits received.`,
      duration: 5000,
    },
  ];
}

// spoken by the ship computer (voice.js)
export const VOICE = {
  suitLow: "Warning. Suit integrity low.",
  whiteout: "Warning. Whiteout conditions.",
  sandstorm: "Warning. Sandstorm inbound. Visibility failing.",
  wardens: "Warning. Hostile intelligence approaching.",
  arrival: "Jump complete. New system on sensors.",
  blackhole: "Warning. Singularity detected. Gravitational shear ahead.",
  neutron: "Caution. Neutron star in range. Radiation levels elevated.",
  anomaly: "Anomalous signature detected.",
  hostile: "Alert. Hostile contact. Weapons are free.",
  kill: "Target neutralised.",
  missiles: "Missile rack depleted.",
  hullHalf: "Caution. Hull integrity at fifty percent.",
  hullCritical: "Critical damage. Hull failure imminent.",
  proximity: "Caution. Stellar proximity alert.",
  burning: "Warning. Thermal limit exceeded. Hull degradation in progress.",
  charging: "Jump drive spooling.",
  approach: "Surface approach available.",
  entry: "Entering atmosphere. Brace.",
  touchdown: "Touchdown confirmed.",
  fuel: "Thruster reserves low.",
  artifact: "Unknown artifact secured.",
  docked: "Docking clamps engaged.",
  contract: "Contract fulfilled. Payment received.",
  scan: "Scan complete.",
};

export function wardenTransmissions() {
  return [
    {
      speaker: "SHIP",
      text: "Those are not animals. They are guarding something, and they have seen you.",
      duration: 6500,
    },
  ];
}

export const TITLE = {
  kicker: "PROJECT",
  name: "NEBULA",
  byline: "Thirty-one systems have gone silent. Go and listen.",
  copyright: "© 2026 · All rights reserved",
};

export function biomeTransmissions(kind) {
  const text = {
    ice: "The ground is glass here, so brake early. The vents will throw you if you stand on them.",
    desert: "The storms here move the sand. Watch what they leave uncovered.",
    jungle:
      "The blooms spring back hard if you step on them. Walk softly if you want the animals to stay.",
    uncovered: "The wind has uncovered something close by.",
    rocky: "Debris is falling from orbit. A ring on the ground means move.",
    storm: "Lightning is hunting high ground. Leave any ring that appears.",
    volcanic: "The mountain is throwing rock. Watch the ground for rings.",
    magma: "Eruptions everywhere. Do not stand still.",
    toxic: "Those green clouds will eat through your suit. Go around.",
    ironcore: "Magnetic fields here will drag you in.",
    rusted:
      "The red fields kill the jetpack. There is salvage if you walk for it.",
    dwarf: "Ore is drifting high above the ground. You will need the jetpack.",
    carbon: "There are diamonds scattered out there.",
    salt: "Do not trust every glint. Some of what you see is not there.",
    obsidian: "No light carries here. Follow whatever shines.",
    ocean: "Something very large is moving under the water.",
    crystal:
      "A vault is singing. Listen from outside the stones, then repeat it with your feet.",
    veined:
      "The veins carry a melody to a sealed vault. Repeat it on the stones.",
    vault: "The vault is open. It was waiting for someone who listens.",
  }[kind];
  return [{ speaker: "SHIP", text, duration: 6500 }];
}

export function cosmoTransmissions(e) {
  return [
    {
      speaker: "SHIP",
      text: `Cosmopedia entry: ${e.name}. ${TIER_LABEL[e.tier]}: ${e.reason}. About one in ${oneIn(e.p)}.`,
      duration: 9500,
    },
  ];
}
