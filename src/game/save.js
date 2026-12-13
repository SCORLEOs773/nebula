import { useGame } from "./store";
import { timeRef } from "./systemGen";

const KEY = "nebula-save-v1";

// Ship.jsx writes the live pose here every frame; the saver reads it.
export const shipPose = {
  pos: [0, 0, 0],
  quat: [0, 0, 0, 1],
  t: 0,
  pending: null,
};

export function readSave() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export function deleteSave() {
  try {
    localStorage.removeItem(KEY);
  } catch (e) {
    /* storage unavailable */
  }
}

export function saveGame() {
  const s = useGame.getState();
  // Never save an empty game, and never save mid-descent
  if (!s.playerName || !s.introPlayed || s.mode === "descent") return;
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        v: 1,
        savedAt: Date.now(),
        playerName: s.playerName,
        scanned: s.scanned,
        logs: s.logs,
        objective: s.objective,
        landedBefore: s.landedBefore,
        achievements: s.achievements,
        playSeconds: s.playSeconds,
        mode: s.mode,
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

  useGame.setState({
    playerName: d.playerName,
    scanned: d.scanned || {},
    logs: d.logs || [],
    objective: d.objective || null,
    landedBefore: !!d.landedBefore,
    achievements: d.achievements || {},
    playSeconds: d.playSeconds || 0,
    introPlayed: true,
    mode: d.mode === "landed" ? "landed" : "flight",
    landState: "none",
    heat: 0,
    fade: 0,
    liftoffRequested: false,
    lockedId: null,
    scanPct: 0,
    transmission: null,
    logCard: null,
    showJournal: false,
  });
  return true;
}
