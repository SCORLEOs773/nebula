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
  confessionSound,
  farewellSound,
  systemJumpSound,
  setMasterVolume,
  setMuted,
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
  CH2_OBJECTIVES,
  chapterTwoTransmissions,
  confessionLog,
  confessionTransmissions,
  farewellTransmissions,
  farewellResultTransmissions,
  stairSealedTransmissions,
  driftScanLog,
  driftSurveyTransmissions,
  driftArrivalTransmissions,
  driftObjective,
  retreatTransmissions,
  cosmoTransmissions,
  driftLandingTransmissions,
  jetpackTransmissions,
  findLog,
  creatureLog,
  speciesName,
} from "./lore";
import { SYSTEM, SYSTEM_SEED } from "./systemGen";
import { enterSystem, arrivalPose } from "./universe";
import { loadSettings, saveSettings } from "./settings";
import {
  describePlanet,
  describeStar,
  describeStructure,
  describeSystem,
  describeFind,
  describeCreature,
  TIER_LABEL,
  oneIn,
} from "./cosmopedia";
import { ACHIEVEMENTS } from "./achievements";
import { NODES } from "./terrain";
import { COSTS, scanReward, SALVAGE_REWARD } from "./upgrades";

// Settings are read once at start-up, so the very first sound already respects them
const INITIAL_SETTINGS = loadSettings();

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
  muted: INITIAL_SETTINGS.muted,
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
  // chapter two: 0 not started | 1 waiting for the jump core | 2 confession heard | 3 complete
  ch2Stage: 0,
  farewell: null, // null | 'goodbye' | 'wordless'
  farewellOpen: false,
  ch2End: false,
  // game mode and systems
  gameMode: "story", // 'story' | 'adventure' (DRIFT)
  universeSeed: 0, // DRIFT only: one per save
  systemSeed: SYSTEM_SEED, // which system is loaded
  cameFrom: null, // DRIFT: the system we last jumped from
  visited: {}, // DRIFT: system seed -> { name }
  jumpTarget: null, // { id, label } while a star is in jump range
  jumping: false,
  arrival: null, // pose handed to Ship.jsx after a jump
  // settings, hull and hazards
  settings: INITIAL_SETTINGS,
  showSettings: false,
  hull: 100, // percent
  hazard: null, // { level: 1 | 2 } while close to a star
  jumpPct: 0, // jump drive spool, 0 to 100
  // landing and the Cosmopedia (DRIFT)
  landId: null, // the planet being landed on
  finds: {}, // surface finds investigated, worlds landed on
  cosmo: { items: {} }, // everything discovered
  showCosmo: false,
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

// Apply the saved audio settings before anything plays
setMasterVolume(INITIAL_SETTINGS.volume);
setMuted(INITIAL_SETTINGS.muted);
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
      // onPlay (optional) runs the moment this line starts, for effects tied to it
      const { onPlay, ...shown } = line;
      useGame.setState({ transmission: { ...shown, id: ++counter } });
      radioOpen(line.speaker);
      if (line.objective) useGame.setState({ objective: line.objective });
      if (onPlay) onPlay();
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
  if (s.gameMode === "story" && Object.keys(nodes).length >= NODES.length)
    unlock("prospector");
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
  if (kind === "jump") confess();
  return true;
}

// ---------- Scan completion ----------
export function completeScan(planet) {
  const s = useGame.getState();
  if (s.scanned[planet.id]) return;
  const adventure = s.gameMode === "adventure";
  const entry = adventure ? driftScanLog(planet) : scanLog(planet);
  if (adventure) {
    const found = discoverScanned(planet); // adds it to the Cosmopedia
    if (found) entry.lines = [...entry.lines, found];
  }
  const scanned = { ...s.scanned, [planet.id]: true };

  useGame.setState({ scanned });
  pushLog(entry, "SCAN COMPLETE");
  scanComplete();
  addResources(scanReward(planet));
  unlock("first_scan");
  if (planet.anchor) unlock("signal_found");
  const here = SYSTEM.planets.filter((p) => scanned[p.id]).length;
  const allHere = here === SYSTEM.planets.length;
  if (allHere) unlock(adventure ? "drift_survey" : "cartographer");
  if (adventure) useGame.setState({ objective: driftObjective(here) });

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

  if (allHere) {
    playTransmissions(
      adventure ? driftSurveyTransmissions() : surveyTransmissions(),
      4000,
    );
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

// ---------- Chapter Two: The Way Out ----------
let confessing = false;

// Called when the Chapter One overlay is dismissed (and for old saves, see resumeChapterTwo)
export function startChapterTwo() {
  const s = useGame.getState();
  if (s.ch2Stage > 0) return;
  const built = !!s.upgrades.jump;
  const objective =
    s.upgrades.scanner < 1
      ? CH2_OBJECTIVES.scanner
      : Object.keys(s.salvaged).length >= DERELICTS.length
        ? CH2_OBJECTIVES.build
        : CH2_OBJECTIVES.salvage;
  const lines = chapterTwoTransmissions(
    s.choice,
    s.playerName || "Pilot",
    built,
  );
  useGame.setState({ ch2Stage: 1 });
  playTransmissions(
    lines.map((l, i) =>
      i === lines.length - 1 && !built ? { ...l, objective } : l,
    ),
    1500,
  );
  if (built) confess();
}

// Control's confession. Queued behind whatever is already playing.
function confess() {
  const s = useGame.getState();
  if (s.ch2Stage !== 1 || confessing) return;
  confessing = true;
  const lines = confessionTransmissions(s.playerName || "Pilot");
  const last = lines.length - 1;
  playTransmissions(
    lines.map((l, i) => {
      if (i === 0)
        return {
          ...l,
          onPlay: () => {
            unlock("confession");
            pushLog(confessionLog(), "AUTHORITY CORRECTION");
            confessionSound();
          },
        };
      if (i === last)
        return {
          ...l,
          onPlay: () => {
            useGame.setState({ ch2Stage: 2 });
            confessing = false;
          },
        };
      return l;
    }),
    3000,
  );
}

// After loading a save: start Chapter Two for old saves, or finish an interrupted confession
export function resumeChapterTwo() {
  const s = useGame.getState();
  if (!s.achievements.chapter1) return;
  if (s.ch2Stage === 0) startChapterTwo();
  else if (s.ch2Stage === 1 && s.upgrades.jump) confess();
  else if (s.ch2Stage === 2 && s.farewell) finishChapterTwo();
}

// The farewell decision (below the stair)
export function openFarewell() {
  const s = useGame.getState();
  if (s.ch2Stage !== 2 || s.farewell || s.farewellOpen) return;
  useGame.setState({ farewellOpen: true });
  decisionSting();
  playTransmissions(
    farewellTransmissions(s.choice, s.playerName || "Pilot"),
    200,
  );
}

export function makeFarewell(farewell) {
  const s = useGame.getState();
  if (s.farewell || !s.farewellOpen) return;
  useGame.setState({ farewell, farewellOpen: false });
  unlock("farewell");
  farewellSound(farewell);
  playTransmissions(
    farewellResultTransmissions(farewell, s.playerName || "Pilot"),
    1200,
  );
}

export function finishChapterTwo() {
  const s = useGame.getState();
  if (!s.farewell || s.achievements.chapter2) return;
  unlock("chapter2");
  useGame.setState({
    ch2Stage: 3,
    ch2End: true,
    objective: CH2_OBJECTIVES.done,
  });
}

// Said once per session when the player walks up to the stair before it is open
let sealedHinted = false;
export function stairSealedHint() {
  if (sealedHinted || useGame.getState().ch2Stage >= 2) return;
  sealedHinted = true;
  playTransmissions(stairSealedTransmissions(), 500);
}

// ---------- The Cosmopedia (DRIFT) ----------
// Records a discovery once. Rare finds earn achievements and a line from the ship.
export function discover(e) {
  const s = useGame.getState();
  if (s.cosmo.items[e.id]) return null;
  const items = { ...s.cosmo.items, [e.id]: { ...e, at: Date.now() } };
  useGame.setState({ cosmo: { ...s.cosmo, items } });
  unlock("cosmo_first");
  if (e.tier >= 2) unlock("cosmo_rare");
  if (e.tier >= 3) unlock("cosmo_epic");
  if (e.tier >= 4) unlock("cosmo_legend");
  const n = Object.keys(items).length;
  if (n >= 25) unlock("cosmo_25");
  if (n >= 100) unlock("cosmo_100");
  if (e.tier >= 2) playTransmissions(cosmoTransmissions(e), 2200);
  return `Cosmopedia · ${TIER_LABEL[e.tier]} · ${e.reason} · about 1 in ${oneIn(e.p)}`;
}

export function discoverScanned(t) {
  if (t.starIndex !== undefined)
    return discover(describeStar(SYSTEM.stars[t.starIndex]));
  if (t.structure) return discover(describeStructure(t));
  return discover(describePlanet(t));
}

// Reaching a system is enough to discover it
export function discoverSystem() {
  if (SYSTEM.stars) discover(describeSystem(SYSTEM));
}

// ---------- Landing on any world (DRIFT) ----------
export function announceLanding(p, world) {
  const s = useGame.getState();
  const key = "land-" + p.id;
  if (s.finds[key]) return;
  const finds = { ...s.finds, [key]: true };
  useGame.setState({ finds });
  if (Object.keys(finds).filter((k) => k.startsWith("land-")).length >= 5)
    unlock("drift_land5");
  playTransmissions(
    driftLandingTransmissions(
      p,
      world.gravity,
      world.creatures.length,
      s.playerName || "Pilot",
    ),
    1500,
  );
}

export function recordFlight() {
  const s = useGame.getState();
  if (s.achievements.first_flight) return;
  unlock("first_flight");
  playTransmissions(jetpackTransmissions(s.playerName || "Pilot"), 800);
}

export function investigateFind(f) {
  const s = useGame.getState();
  if (s.finds[f.id]) return;
  useGame.setState({ finds: { ...s.finds, [f.id]: true } });
  pickupChime();
  addResources(f.reward);
  if (/-s\d+$/.test(f.id)) unlock("first_structure");
  const line = discover(describeFind(f));
  pushLog(findLog(f, line), "SURFACE FIND");
}

export function scanCreature(c) {
  const s = useGame.getState();
  if (s.scanned[c.id]) return;
  useGame.setState({ scanned: { ...s.scanned, [c.id]: true } });
  scanComplete();
  const named = { ...c, species: speciesName(c) };
  const line = discover(describeCreature(named));
  unlock("first_life");
  addResources({ lumen: 2 });
  pushLog(creatureLog(named, line), "LIFE FORM RECORDED");
}

// ---------- Settings and hull ----------
export function setSetting(key, value) {
  const settings = { ...useGame.getState().settings, [key]: value };
  useGame.setState({ settings, ...(key === "muted" ? { muted: value } : {}) });
  saveSettings(settings);
  if (key === "volume") setMasterVolume(value);
  if (key === "muted") setMuted(value);
}

// The hull failed: the ship jumps itself to safety, minus some cargo
export function emergencyRetreat() {
  const s = useGame.getState();
  if (s.jumping) return;
  useGame.setState({ jumping: true, fade: 1, jumpTarget: null, jumpPct: 0 });
  setTimeout(() => {
    const c = useGame.getState();
    useGame.setState({
      hull: 40,
      hazard: null,
      resources: {
        ferrite: Math.floor(c.resources.ferrite * 0.7),
        lumen: Math.floor(c.resources.lumen * 0.7),
      },
      arrival: arrivalPose(),
      jumping: false,
      fade: 0,
      speed: 0,
    });
    playTransmissions(retreatTransmissions(c.playerName || "Pilot"), 500);
  }, 1600);
}

// ---------- DRIFT: jumping between systems ----------
export function jumpTo(sys) {
  const s = useGame.getState();
  if (s.jumping || s.gameMode !== "adventure") return;
  useGame.setState({ jumping: true, fade: 1, jumpTarget: null, jumpPct: 0 });
  systemJumpSound();
  setTimeout(() => {
    const cur = useGame.getState();
    enterSystem(sys.seed); // swaps the shared SYSTEM object
    const firstVisit = !cur.visited[sys.seed];
    const visited = firstVisit
      ? { ...cur.visited, [sys.seed]: { name: SYSTEM.name } }
      : cur.visited;
    const here = SYSTEM.planets.filter((p) => cur.scanned[p.id]).length;
    useGame.setState({
      systemSeed: sys.seed,
      cameFrom: cur.systemSeed,
      visited,
      arrival: arrivalPose(),
      jumping: false,
      fade: 0,
      lockedId: null,
      scanPct: 0,
      speed: 0,
    });
    unlock("drift_jump");
    discoverSystem();
    if (Object.keys(visited).length >= 5) unlock("drift_five");
    playTransmissions(driftArrivalTransmissions(firstVisit, here), 800);
  }, 1600);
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
