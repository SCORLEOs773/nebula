import { useGame, resumeChapterTwo } from "./store";
import { timeRef, SYSTEM, SYSTEM_SEED } from "./systemGen";
import { enterSystem } from "./universe";
import { slotDetail } from "./lore";

// Each mode has its own three slots, so the two modes never touch each other.
const LEGACY_KEY = "nebula-save-v1";
const SLOT_COUNT = 3;
const keyFor = (mode, slot) => `nebula-${mode}-${slot}`;
let activeKey = null;

export function setActiveSlot(mode, slot) {
  activeKey = keyFor(mode, slot);
}

// Ship.jsx writes the live pose here every frame; the saver reads it.
export const shipPose = {
  pos: [0, 0, 0],
  quat: [0, 0, 0, 1],
  t: 0,
  pending: null,
};
// Surface.jsx writes the on-foot position here.
export const surfacePose = { x: 0, z: -14, yaw: 0, valid: false };
// Interior.jsx writes the position inside the structure here.
export const interiorPose = { x: 0, z: -4, yaw: 0, valid: false };

// With no arguments, reads the active slot
export function readSave(mode, slot) {
  const key = mode ? keyFor(mode, slot) : activeKey;
  if (!key) return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export function deleteSave(mode, slot) {
  const key = mode ? keyFor(mode, slot) : activeKey;
  if (!key) return;
  try {
    localStorage.removeItem(key);
  } catch (e) {
    /* storage unavailable */
  }
}

// The old single save moves into the first empty story slot
function migrateLegacy() {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    if (!raw) return;
    for (let n = 1; n <= SLOT_COUNT; n++) {
      if (!localStorage.getItem(keyFor("story", n))) {
        localStorage.setItem(keyFor("story", n), raw);
        localStorage.removeItem(LEGACY_KEY);
        return;
      }
    }
  } catch (e) {
    /* storage unavailable */
  }
}

// Short summaries for the title screen: { story: [..3], adventure: [..3] }
export function listSlots() {
  migrateLegacy();
  const out = { story: [], adventure: [] };
  for (const mode of Object.keys(out)) {
    for (let n = 1; n <= SLOT_COUNT; n++) {
      const d = readSave(mode, n);
      out[mode].push(
        d
          ? {
              slot: n,
              playerName: d.playerName || "Pilot",
              mins: Math.max(1, Math.round((d.playSeconds || 0) / 60)),
              stars: Object.keys(d.achievements || {}).length,
              detail: slotDetail(mode, d),
            }
          : null,
      );
    }
  }
  return out;
}

export function saveGame() {
  const s = useGame.getState();
  // Never save an empty game, and never save mid-descent
  if (!activeKey) return;
  if (!s.playerName || !s.introPlayed || s.mode === "descent") return;
  try {
    localStorage.setItem(
      activeKey,
      JSON.stringify({
        v: 2,
        gameMode: s.gameMode,
        universeSeed: s.universeSeed,
        systemSeed: s.systemSeed,
        cameFrom: s.cameFrom,
        visited: s.visited,
        savedAt: Date.now(),
        playerName: s.playerName,
        scanned: s.scanned,
        logs: s.logs,
        objective: s.objective,
        landedBefore: s.landedBefore,
        achievements: s.achievements,
        playSeconds: s.playSeconds,
        mode: s.mode,
        fragments: s.fragments,
        wreckFound: s.wreckFound,
        atDoor: s.atDoor,
        interiorSeen: s.interiorSeen,
        antechamberSeen: s.antechamberSeen,
        hallSeen: s.hallSeen,
        echoSolved: s.echoSolved,
        kept: s.kept,
        choice: s.choice,
        ch2Stage: s.ch2Stage,
        farewell: s.farewell,
        hull: s.hull,
        landId: s.landId,
        finds: s.finds,
        cosmo: s.cosmo,
        resources: s.resources,
        upgrades: s.upgrades,
        nodes: s.nodes,
        salvaged: s.salvaged,
        artifacts: s.artifacts || {},
        credits: s.credits || 0,
        gear: s.gear || {},
        contracts: s.contracts || [],
        kills: s.kills || 0,
        surface: {
          x: surfacePose.x,
          z: surfacePose.z,
          yaw: surfacePose.yaw,
          valid: surfacePose.valid,
        },
        interior: {
          x: interiorPose.x,
          z: interiorPose.z,
          yaw: interiorPose.yaw,
          valid: interiorPose.valid,
        },
        pose: { pos: shipPose.pos, quat: shipPose.quat },
        universeTime: shipPose.t + timeRef.offset,
      }),
    );
  } catch (e) {
    /* storage full or blocked */
  }
}

export function loadGame() {
  const d = readSave();
  if (!d) return false;

  // Put the planets back where they were
  timeRef.offset = d.universeTime - shipPose.t;
  shipPose.pos = [...d.pose.pos];
  shipPose.quat = [...d.pose.quat];
  shipPose.pending = d.pose;
  if (d.surface) Object.assign(surfacePose, d.surface);
  if (d.interior) Object.assign(interiorPose, d.interior);

  // DRIFT saves live in a generated system: rebuild it before anything reads SYSTEM
  const adventure = d.gameMode === "adventure";
  if (adventure) enterSystem(d.systemSeed);

  useGame.setState({
    gameMode: adventure ? "adventure" : "story",
    universeSeed: d.universeSeed || 0,
    systemSeed: adventure ? d.systemSeed : SYSTEM_SEED,
    cameFrom: d.cameFrom || null,
    visited: d.visited || {},
    jumpTarget: null,
    jumping: false,
    arrival: null,
    playerName: d.playerName,
    scanned: d.scanned || {},
    logs: d.logs || [],
    objective: d.objective || null,
    landedBefore: !!d.landedBefore,
    achievements: d.achievements || {},
    playSeconds: d.playSeconds || 0,
    fragments: d.fragments || {},
    wreckFound: !!d.wreckFound,
    atDoor: !!d.atDoor,
    interiorSeen: !!d.interiorSeen,
    antechamberSeen: !!d.antechamberSeen,
    hallSeen: !!d.hallSeen,
    echoSolved: !!d.echoSolved,
    echoStatus: d.echoSolved ? "solved" : "idle",
    echoRound: 0,
    echoStep: 0,
    echoLit: -1,
    echoAttempts: 0,
    kept: d.kept || {},
    choice: d.choice || null,
    ch2Stage: d.ch2Stage || 0,
    farewell: d.farewell || null,
    farewellOpen: false,
    ch2End: false,
    hull: d.hull ?? 100,
    landId: d.landId || null,
    finds: d.finds || {},
    cosmo: d.cosmo || { items: {} },
    showCosmo: false,
    resources: d.resources || { ferrite: 0, lumen: 0 },
    upgrades: d.upgrades || { engine: 0, scanner: 0, jump: false },
    nodes: d.nodes || {},
    salvaged: d.salvaged || {},
    artifacts: d.artifacts || {},
    credits: d.credits || 0,
    gear: d.gear || {},
    contracts: d.contracts || [],
    kills: d.kills || 0,
    showContracts: false,
    showStation: false,
    salvage: null,
    showUpgrades: false,
    decisionOpen: false,
    chapterEnd: false,
    introPlayed: true,
    // old saves used 'landed' for the touchdown screen
    mode:
      d.mode === "interior"
        ? "interior"
        : d.mode === "surface" || d.mode === "landed"
          ? "surface"
          : "flight",
    landState: "none",
    heat: 0,
    fade: 0,
    liftoffRequested: false,
    lockedId: null,
    scanPct: 0,
    transmission: null,
    logCard: null,
    showJournal: false,
    prompt: null,
    surf: null,
  });

  // A DRIFT save made on a surface needs its world: if it is gone, wait in orbit
  if (
    adventure &&
    useGame.getState().mode === "surface" &&
    !SYSTEM.planets.some((p) => p.id === d.landId)
  )
    useGame.setState({ mode: "flight" });

  // Old saves that already finished Chapter One start Chapter Two here
  resumeChapterTwo();
  return true;
}
