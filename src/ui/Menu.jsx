import { useState, useEffect } from "react";
import { useGame } from "../game/store";
import { initAudio, uiClick, uiHover } from "../game/audio";
import { requestMouseCapture } from "../game/input";
import { readSave, loadGame, deleteSave, saveGame } from "../game/save";
import { SYSTEM } from "../game/systemGen";
import { ACHIEVEMENT_COUNT } from "../game/achievements";
import { FRAGMENTS } from "../game/lore";
import TitleScreen from "./TitleScreen";

const btn = {
  background: "transparent",
  color: "#cfe8ff",
  border: "1px solid rgba(90,209,255,0.7)",
  padding: "14px 36px",
  fontSize: 15,
  letterSpacing: 6,
  cursor: "pointer",
  boxShadow: "0 0 20px rgba(90,209,255,0.25)",
};
const quiet = {
  ...btn,
  borderColor: "rgba(90,209,255,0.3)",
  boxShadow: "none",
  fontSize: 13,
  padding: "14px 24px",
};
const hoverOn = (e) => {
  uiHover();
  e.currentTarget.style.background = "rgba(90,209,255,0.15)";
};
const hoverOff = (e) => (e.currentTarget.style.background = "transparent");

const FLIGHT_KEYS = [
  ["Mouse", "Aim"],
  ["W / S", "Thrust / brake"],
  ["A / D", "Strafe"],
  ["Q / E", "Roll"],
  ["Shift", "Boost"],
  ["F", "Scan target"],
  ["G", "Descend"],
  ["R", "Salvage"],
  ["U", "Ship systems"],
  ["J", "Journal"],
  ["M", "Mute"],
];
const SURFACE_KEYS = [
  ["Mouse", "Look"],
  ["W A S D", "Walk"],
  ["Shift", "Run"],
  ["E", "Interact"],
  ["1 / 2", "Choose"],
  ["U", "Ship systems"],
  ["J", "Journal"],
  ["M", "Mute"],
];

export default function Menu() {
  const phase = useGame((s) => s.phase);
  const introPlayed = useGame((s) => s.introPlayed);
  const playerName = useGame((s) => s.playerName);
  const mode = useGame((s) => s.mode);
  const gameMode = useGame((s) => s.gameMode);
  const objective = useGame((s) => s.objective);
  const scanned = useGame((s) => s.scanned);
  const ach = useGame((s) => s.achievements);
  const frags = useGame((s) => s.fragments);
  const secs = useGame((s) => s.playSeconds);
  const setPhase = useGame((s) => s.setPhase);
  const visible = phase === "menu";
  const sessionActive = introPlayed && !!playerName;
  const landId = useGame((s) => s.landId);

  const [view, setView] = useState("main"); // title screen only: 'main' | 'name'
  const [name, setName] = useState("");
  const [save, setSave] = useState(() => readSave());
  const [confirmNew, setConfirmNew] = useState(false);

  useEffect(() => {
    if (visible) {
      setSave(readSave());
      setConfirmNew(false);
    }
  }, [visible]);

  const start = () => {
    initAudio();
    uiClick();
    requestMouseCapture();
    setView("main");
    setPhase("playing");
  };

  // Enter resumes from the pause screen
  useEffect(() => {
    if (!visible || !sessionActive) return;
    const on = (e) => {
      if (e.code === "Enter") start();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [visible, sessionActive]);

  const submitName = () => {
    const clean = name.trim().replace(/\s+/g, " ").slice(0, 16);
    if (!clean) return;
    useGame.setState({ playerName: clean });
    start();
  };

  const doContinue = () => {
    if (loadGame()) start();
  };

  const doNew = () => {
    if (!confirmNew) {
      uiClick();
      setConfirmNew(true);
      return;
    }
    deleteSave();
    window.location.reload();
  };

  const exitToTitle = () => {
    uiClick();
    saveGame();
    window.location.reload();
  };

  const fade = {
    opacity: visible ? 1 : 0,
    pointerEvents: visible ? "auto" : "none",
    transition: "opacity 0.5s ease",
  };

  // ---------------- PAUSE SCREEN ----------------
  if (sessionActive) {
    const where =
      mode === "interior"
        ? "INSIDE THE STRUCTURE"
        : mode === "surface"
          ? `ON THE SURFACE · ${(SYSTEM.planets.find((p) => p.id === landId)?.name || "UNKNOWN WORLD").toUpperCase()}`
          : mode === "descent"
            ? "DESCENDING"
            : `IN ORBIT · ${SYSTEM.title.toUpperCase()}`;
    const baseKeys =
      mode === "surface"
        ? [...SURFACE_KEYS, ["Space", "Jump"]]
        : mode === "interior"
          ? SURFACE_KEYS
          : FLIGHT_KEYS;
    const keys =
      gameMode === "adventure" ? [...baseKeys, ["C", "Cosmopedia"]] : baseKeys;
    const stat = (label, value) => (
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 10, letterSpacing: 3, opacity: 0.5 }}>
          {label}
        </div>
        <div style={{ fontSize: 17, marginTop: 4 }}>{value}</div>
      </div>
    );
    return (
      <div
        style={{
          position: "fixed",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "rgba(0,3,10,0.66)",
          backdropFilter: "blur(6px)",
          ...fade,
        }}
      >
        <div
          style={{
            width: "min(560px, 92vw)",
            padding: "30px 36px",
            background: "rgba(0,6,18,0.92)",
            border: "1px solid rgba(90,209,255,0.3)",
          }}
        >
          <div style={{ fontSize: 12, letterSpacing: 8, color: "#5ad1ff" }}>
            PAUSED
          </div>
          <div style={{ fontSize: 28, letterSpacing: 6, margin: "12px 0 4px" }}>
            {playerName.toUpperCase()}
          </div>
          <div style={{ fontSize: 12, letterSpacing: 3, opacity: 0.6 }}>
            {where}
          </div>

          {objective && (
            <div
              style={{
                margin: "20px 0 0",
                padding: "10px 14px",
                borderLeft: "2px solid #ffb347",
                background: "rgba(255,179,71,0.06)",
              }}
            >
              <div style={{ fontSize: 10, letterSpacing: 4, color: "#ffb347" }}>
                OBJECTIVE
              </div>
              <div style={{ fontSize: 14, marginTop: 4 }}>{objective}</div>
            </div>
          )}

          <div style={{ display: "flex", gap: 12, margin: "22px 0" }}>
            {stat(
              "SURVEY",
              `${SYSTEM.planets.filter((p) => scanned[p.id]).length}/${SYSTEM.planets.length}`,
            )}
            {stat(
              "FRAGMENTS",
              `${Object.keys(frags).length}/${FRAGMENTS.length}`,
            )}
            {stat("★", `${Object.keys(ach).length}/${ACHIEVEMENT_COUNT}`)}
            {stat("TIME", `${Math.max(1, Math.round(secs / 60))} MIN`)}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "6px 28px",
              fontSize: 12,
              marginBottom: 26,
            }}
          >
            {keys.map(([a, b]) => (
              <div
                key={a}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderBottom: "1px solid rgba(207,232,255,0.08)",
                  padding: "3px 0",
                }}
              >
                <span style={{ letterSpacing: 2, color: "#9fd8ff" }}>{a}</span>
                <span style={{ opacity: 0.65 }}>{b}</span>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
            <button
              onClick={start}
              onMouseEnter={hoverOn}
              onMouseLeave={hoverOff}
              style={btn}
            >
              RESUME
            </button>
            <button
              onClick={() => useGame.setState({ showSettings: true })}
              onMouseEnter={hoverOn}
              onMouseLeave={hoverOff}
              style={quiet}
            >
              SETTINGS
            </button>
            <button
              onClick={exitToTitle}
              onMouseEnter={hoverOn}
              onMouseLeave={hoverOff}
              style={quiet}
            >
              SAVE & EXIT TO TITLE
            </button>
          </div>
          <div
            style={{
              marginTop: 16,
              fontSize: 11,
              opacity: 0.4,
              letterSpacing: 2,
            }}
          >
            ENTER TO RESUME · PROGRESS SAVES AUTOMATICALLY
          </div>
        </div>
      </div>
    );
  }

  // ---------------- TITLE SCREEN ----------------
  return <TitleScreen visible={visible} fade={fade} />;
}
