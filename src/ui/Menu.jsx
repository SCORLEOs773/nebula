import { useState, useEffect } from "react";
import { useGame } from "../game/store";
import { initAudio, uiClick, uiHover } from "../game/audio";
import { requestMouseCapture } from "../game/input";
import { readSave, loadGame, deleteSave } from "../game/save";
import { SYSTEM } from "../game/systemGen";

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
const hoverOn = (e) => {
  uiHover();
  e.currentTarget.style.background = "rgba(90,209,255,0.15)";
};
const hoverOff = (e) => (e.currentTarget.style.background = "transparent");

export default function Menu() {
  const phase = useGame((s) => s.phase);
  const introPlayed = useGame((s) => s.introPlayed);
  const playerName = useGame((s) => s.playerName);
  const setPhase = useGame((s) => s.setPhase);
  const visible = phase === "menu";

  const [view, setView] = useState("main"); // 'main' | 'name'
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
    if (useGame.getState().mode !== "landed") requestMouseCapture();
    setPhase("playing");
  };

  const submitName = () => {
    const clean = name.trim().replace(/\s+/g, " ").slice(0, 16);
    if (!clean) return;
    useGame.setState({ playerName: clean });
    start();
  };

  const sessionActive = introPlayed && playerName;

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

  const mins = save ? Math.max(1, Math.round((save.playSeconds || 0) / 60)) : 0;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "flex-start",
        padding: "0 8vw",
        background:
          "linear-gradient(90deg, rgba(0,0,10,0.85) 0%, rgba(0,0,10,0) 65%)",
        opacity: visible ? 1 : 0,
        pointerEvents: visible ? "auto" : "none",
        transition: "opacity 1s ease",
      }}
    >
      <div style={{ fontSize: 13, letterSpacing: 8, opacity: 0.6 }}>
        THE LAST SIGNAL
      </div>
      <h1
        style={{
          margin: "8px 0 40px",
          fontSize: "clamp(56px, 10vw, 120px)",
          fontWeight: 200,
          letterSpacing: 18,
          textShadow: "0 0 40px rgba(90,209,255,0.6)",
        }}
      >
        NEBULA
      </h1>

      {view === "name" ? (
        <div>
          <div
            style={{
              fontSize: 12,
              letterSpacing: 6,
              opacity: 0.7,
              marginBottom: 14,
            }}
          >
            IDENTIFY YOURSELF, PILOT
          </div>
          <input
            autoFocus
            value={name}
            maxLength={16}
            placeholder="Callsign"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submitName()}
            style={{
              display: "block",
              width: 300,
              marginBottom: 18,
              padding: "12px 14px",
              background: "rgba(0,4,14,0.7)",
              border: "1px solid rgba(90,209,255,0.5)",
              color: "#cfe8ff",
              fontSize: 18,
              letterSpacing: 4,
              outline: "none",
            }}
          />
          <button
            onClick={submitName}
            onMouseEnter={hoverOn}
            onMouseLeave={hoverOff}
            style={{ ...btn, opacity: name.trim() ? 1 : 0.4 }}
          >
            CONFIRM
          </button>
        </div>
      ) : sessionActive ? (
        <button
          onClick={start}
          onMouseEnter={hoverOn}
          onMouseLeave={hoverOff}
          style={btn}
        >
          RESUME
        </button>
      ) : save ? (
        <div>
          <div
            style={{
              fontSize: 12,
              letterSpacing: 3,
              opacity: 0.65,
              marginBottom: 16,
              lineHeight: 1.8,
            }}
          >
            PILOT {save.playerName.toUpperCase()} · SURVEY{" "}
            {Object.keys(save.scanned || {}).length}/{SYSTEM.planets.length} · ★{" "}
            {Object.keys(save.achievements || {}).length} · {mins} MIN
          </div>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            <button
              onClick={doContinue}
              onMouseEnter={hoverOn}
              onMouseLeave={hoverOff}
              style={btn}
            >
              CONTINUE
            </button>
            <button
              onClick={doNew}
              onMouseEnter={hoverOn}
              onMouseLeave={hoverOff}
              style={{
                ...btn,
                borderColor: confirmNew ? "#ff6a5a" : "rgba(90,209,255,0.35)",
                color: confirmNew ? "#ff9a8a" : "#cfe8ff",
                boxShadow: "none",
              }}
            >
              {confirmNew ? "CONFIRM · ERASES SAVE" : "NEW GAME"}
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => {
            uiClick();
            initAudio();
            setView("name");
          }}
          onMouseEnter={hoverOn}
          onMouseLeave={hoverOff}
          style={btn}
        >
          BEGIN TRANSMISSION
        </button>
      )}

      <div
        style={{
          marginTop: 36,
          fontSize: 12,
          opacity: 0.5,
          lineHeight: 1.9,
          letterSpacing: 1,
        }}
      >
        Mouse aim · W/S thrust · A/D strafe · Q/E roll · Shift boost
        <br />
        F scan · G descend · J journal · M mute · Esc pause
        <br />
        🎧 Headphones recommended · Progress saves automatically
      </div>
    </div>
  );
}
