import { create } from "zustand";
import {
  radioOpen,
  radioClose,
  scanComplete,
  achievementChime,
  pickupChime,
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
} from "./lore";
import { SYSTEM } from "./systemGen";
import { ACHIEVEMENTS } from "./achievements";

export const useGame = create((set) => ({
  phase: "menu", // 'menu' (title or pause) | 'playing'
  mode: "flight", // 'flight' | 'descent' | 'surface'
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
  lockedId: null,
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

// ---------- Scan completion ----------
export function completeScan(planet) {
  const s = useGame.getState();
  if (s.scanned[planet.id]) return;
  const entry = scanLog(planet);
  const scanned = { ...s.scanned, [planet.id]: true };

  useGame.setState({ scanned });
  pushLog(entry, "SCAN COMPLETE");
  scanComplete();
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
          text: "Scan logged to your journal. Press J to review it at any time.",
          duration: 5000,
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
