import { create } from "zustand";
import {
  radioOpen,
  radioClose,
  scanComplete,
  achievementChime,
  pickupChime,
  decisionSting,
  choiceSound,
  mineSound,
  salvageSound,
  installSound,
  denySound,
} from "./audio";
import {
  scanLog,
  surveyTransmissions,
  FRAGMENTS,
  wreckLog,
  wreckTransmissions,
  fragmentLog,
  archiveTransmissions,
  doorTransmissions,
  KEPT,
  keptLog,
  keptAllTransmissions,
  interiorTransmissions,
  antechamberTransmissions,
  hallTransmissions,
  decisionTransmissions,
  choiceTransmissions,
  CHAPTER_OBJECTIVE,
  DERELICTS,
  salvageLog,
  salvageTransmissions,
  upgradeTransmissions,
} from "./lore";
import { SYSTEM } from "./systemGen";
import { ACHIEVEMENTS } from "./achievements";
import { NODES } from "./terrain";
import { COSTS, scanReward, SALVAGE_REWARD } from "./upgrades";

export const useGame = create((set) => ({
  phase: "menu", // 'menu' (title or pause) | 'playing'
  mode: "flight", // 'flight' | 'descent' | 'surface' | 'interior'
  playerName: "",
  playSeconds: 0,
  achievements: {},
  toasts: [],
  speed: 0,
  boosting: false,
  introPlayed: false,
  transmission: null,
  objective: null,
  mouseCaptured: false,
  muted: false,
  // scanning
  lockedId: null, // a planet id, 'star', or null
  scanPct: 0,
  scanned: {},
  logs: [],
  logCard: null,
  showJournal: false,
  // landing
  landState: "none", // 'none' | 'locked' (scan first) | 'ready'
  heat: 0,
  fade: 0,
  liftoffRequested: false,
  landedBefore: false,
  // surface
  fragments: {},
  wreckFound: false,
  atDoor: false,
  prompt: null,
  surf: null,
  // interior
  interiorSeen: false,
  antechamberSeen: false,
  hallSeen: false,
  echoStatus: "idle", // 'idle' | 'listen' | 'input' | 'wait' | 'solved'
  echoRound: 0,
  echoStep: 0,
  echoLit: -1,
  echoAttempts: 0,
  echoSolved: false,
  kept: {},
  choice: null, // null | 'answered' | 'silent'
  decisionOpen: false,
  chapterEnd: false,
  // progression
  resources: { ferrite: 0, lumen: 0 },
  upgrades: { engine: 0, scanner: 0, jump: false },
  nodes: {}, // mined surface nodes
  salvaged: {}, // salvaged derelicts
  salvage: null, // id of the derelict currently in salvage range
  gainFeed: null,
  showUpgrades: false,
  setPhase: (phase) => set({ phase }),
  setSpeed: (speed) => set({ speed }),
  setBoosting: (boosting) => set({ boosting }),
}));

// ---------- Transmission queue ----------
// Lines play one after another. New batches wait their turn, and nothing plays while paused.
const queue = [];
let running = false;
let counter = 0;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function playTransmissions(lines, delay = 1500) {
  queue.push({ lines, delay });
  if (!running) run();
}

async function run() {
  running = true;
  while (queue.length) {
    const { lines, delay } = queue.shift();
    await wait(delay);
    for (const line of lines) {
      while (useGame.getState().phase !== "playing") await wait(400);
      useGame.setState({ transmission: { ...line, id: ++counter } });
      radioOpen(line.speaker);
      if (line.objective) useGame.setState({ objective: line.objective });
      await wait(line.duration);
      useGame.setState({ transmission: null });
      radioClose();
      await wait(800);
    }
  }
  running = false;
}

// ---------- Journal entries ----------
function pushLog(entry, header) {
  const e = { ...entry, header };
  useGame.setState((s) => ({ logs: [...s.logs, e], logCard: e }));
  setTimeout(() => {
    if (useGame.getState().logCard?.id === e.id)
      useGame.setState({ logCard: null });
  }, 14000);
}

// ---------- Resources ----------
let feedId = 0;
export function addResources(gain) {
  useGame.setState((s) => ({
    resources: {
      ferrite: s.resources.ferrite + (gain.ferrite || 0),
      lumen: s.resources.lumen + (gain.lumen || 0),
    },
    gainFeed: { id: ++feedId, gain },
  }));
}

export function mineNode(n) {
  const s = useGame.getState();
  if (s.nodes[n.id]) return;
  const nodes = { ...s.nodes, [n.id]: true };
  useGame.setState({ nodes });
  mineSound();
  addResources({ [n.kind]: n.amount });
  unlock("first_mine");
  if (Object.keys(nodes).length >= NODES.length) unlock("prospector");
}

export function salvageDerelict(d) {
  const s = useGame.getState();
  if (s.salvaged[d.id]) return;
  const salvaged = { ...s.salvaged, [d.id]: true };
  useGame.setState({ salvaged, salvage: null });
  salvageSound();
  addResources(SALVAGE_REWARD);
  pushLog(salvageLog(d), "WRECK SALVAGED");
  const n = Object.keys(salvaged).length;
  if (n === DERELICTS.length) unlock("salvager");
  playTransmissions(salvageTransmissions(n, s.playerName || "Pilot"), 2000);
}

export function buyUpgrade(kind) {
  const s = useGame.getState();
  const up = s.upgrades;
  let cost;
  if (kind === "jump") {
    if (up.jump || Object.keys(s.salvaged).length < DERELICTS.length) {
      denySound();
      return false;
    }
    cost = COSTS.jump;
  } else {
    cost = COSTS[kind][up[kind]];
    if (!cost) return false; // already maxed
  }
  if (s.resources.ferrite < cost.ferrite || s.resources.lumen < cost.lumen) {
    denySound();
    return false;
  }
  const upgrades =
    kind === "jump" ? { ...up, jump: true } : { ...up, [kind]: up[kind] + 1 };
  useGame.setState({
    resources: {
      ferrite: s.resources.ferrite - cost.ferrite,
      lumen: s.resources.lumen - cost.lumen,
    },
    upgrades,
  });
  installSound();
  unlock("upgrade1");
  if (kind === "jump") unlock("jump_core");
  playTransmissions(
    upgradeTransmissions(kind, upgrades[kind], s.playerName || "Pilot"),
    1200,
  );
  return true;
}

// ---------- Scan completion ----------
export function completeScan(planet) {
  const s = useGame.getState();
  if (s.scanned[planet.id]) return;
  const entry = scanLog(planet);
  const scanned = { ...s.scanned, [planet.id]: true };

  useGame.setState({ scanned });
  pushLog(entry, "SCAN COMPLETE");
  scanComplete();
  addResources(scanReward(planet));
  unlock("first_scan");
  if (planet.anchor) unlock("signal_found");
  if (Object.keys(scanned).length === SYSTEM.planets.length)
    unlock("cartographer");

  if (entry.transmissions) {
    playTransmissions(entry.transmissions, 2500);
  } else if (s.logs.length === 0) {
    playTransmissions(
      [
        {
          speaker: "SHIP",
          text: "Scan logged to your journal (J). The scan also returned raw material and the fabricator is online. Press U for ship systems.",
          duration: 8500,
        },
      ],
      2500,
    );
  }

  if (Object.keys(scanned).length === SYSTEM.planets.length) {
    playTransmissions(surveyTransmissions(), 4000);
  }
}

// ---------- Surface discoveries ----------
export function collectFragment(f) {
  const s = useGame.getState();
  if (s.fragments[f.id]) return;
  const fragments = { ...s.fragments, [f.id]: true };
  useGame.setState({ fragments });
  pickupChime();
  pushLog(fragmentLog(f), "DATA FRAGMENT RECOVERED");
  if (Object.keys(fragments).length === FRAGMENTS.length) {
    unlock("archivist");
    playTransmissions(archiveTransmissions(), 3000);
  }
}

export function inspectWreck() {
  const s = useGame.getState();
  if (s.wreckFound) return;
  const name = s.playerName || "Pilot";
  useGame.setState({ wreckFound: true });
  unlock("wreck_found");
  pickupChime();
  pushLog(wreckLog(), "RECORDER RECOVERED");
  playTransmissions(wreckTransmissions(name), 2200);
}

export function reachDoor() {
  const s = useGame.getState();
  if (s.atDoor) return;
  useGame.setState({ atDoor: true });
  unlock("threshold");
  playTransmissions(doorTransmissions(s.playerName || "Pilot"), 800);
}

// ---------- Inside the structure ----------
export function enterInterior() {
  const s = useGame.getState();
  useGame.setState({
    mode: "interior",
    fade: 0,
    prompt: null,
    surf: null,
    interiorSeen: true,
  });
  unlock("entered");
  if (!s.interiorSeen)
    playTransmissions(interiorTransmissions(s.playerName || "Pilot"), 1500);
}

export function enterAntechamber() {
  if (useGame.getState().antechamberSeen) return;
  useGame.setState({ antechamberSeen: true });
  playTransmissions(antechamberTransmissions(), 800);
}

export function enterHall() {
  if (useGame.getState().hallSeen) return;
  useGame.setState({ hallSeen: true });
  playTransmissions(hallTransmissions(), 800);
}

export function collectKept(k) {
  const s = useGame.getState();
  if (s.kept[k.id]) return;
  const kept = { ...s.kept, [k.id]: true };
  useGame.setState({ kept });
  pickupChime();
  pushLog(keptLog(k), "VOICE RECORDED");
  if (Object.keys(kept).length === KEPT.length) {
    unlock("kept");
    playTransmissions(keptAllTransmissions(), 3000);
  }
}

export function openDecision() {
  const s = useGame.getState();
  if (s.choice || s.decisionOpen) return;
  useGame.setState({ decisionOpen: true });
  decisionSting();
  playTransmissions(decisionTransmissions(s.playerName || "Pilot"), 200);
}

export function makeChoice(choice) {
  const s = useGame.getState();
  if (s.choice) return;
  useGame.setState({ choice, decisionOpen: false });
  unlock("first_choice");
  choiceSound(choice);
  playTransmissions(choiceTransmissions(choice, s.playerName || "Pilot"), 1200);
}

export function finishChapter() {
  const s = useGame.getState();
  if (s.achievements.chapter1) return;
  unlock("chapter1");
  useGame.setState({ chapterEnd: true, objective: CHAPTER_OBJECTIVE });
}

// ---------- Achievements ----------
export function unlock(id) {
  const s = useGame.getState();
  const a = ACHIEVEMENTS[id];
  if (!a || s.achievements[id]) return;
  useGame.setState({
    achievements: { ...s.achievements, [id]: Date.now() },
    toasts: [...s.toasts, { id, ...a }],
  });
  achievementChime();
}
