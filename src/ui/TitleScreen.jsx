import { useState, useEffect } from "react";
import { useGame } from "../game/store";
import { initAudio, uiClick, uiHover } from "../game/audio";
import { requestMouseCapture } from "../game/input";
import { listSlots, setActiveSlot, loadGame, deleteSave } from "../game/save";
import { SYSTEM } from "../game/systemGen";
import {
  enterSystem,
  freshUniverse,
  homeSeed,
  arrivalPose,
} from "../game/universe";
import { GAME_MODES } from "../game/lore";

const btn = {
  background: "transparent",
  color: "#cfe8ff",
  border: "1px solid rgba(90,209,255,0.7)",
  padding: "12px 28px",
  fontSize: 14,
  letterSpacing: 5,
  cursor: "pointer",
  boxShadow: "0 0 20px rgba(90,209,255,0.25)",
};
const quiet = {
  ...btn,
  borderColor: "rgba(90,209,255,0.3)",
  boxShadow: "none",
  fontSize: 12,
  padding: "12px 20px",
};
const hoverOn = (e) => {
  uiHover();
  e.currentTarget.style.background = "rgba(90,209,255,0.15)";
};
const hoverOff = (e) => (e.currentTarget.style.background = "transparent");

const MODE_IDS = ["story", "adventure"];

export default function TitleScreen({ visible, fade }) {
  const [mode, setMode] = useState(null); // null = choose a journey
  const [slots, setSlots] = useState(() => listSlots());
  const [naming, setNaming] = useState(null); // slot number being started
  const [name, setName] = useState("");
  const [confirm, setConfirm] = useState(null); // "mode-slot" waiting for a second click

  useEffect(() => {
    if (visible) {
      setSlots(listSlots());
      setConfirm(null);
    }
  }, [visible]);

  const begin = () => {
    initAudio();
    uiClick();
    requestMouseCapture();
    useGame.getState().setPhase("playing");
  };

  const pickMode = (m) => {
    uiClick();
    setMode(m);
    setNaming(null);
    setConfirm(null);
  };
  const back = () => {
    uiClick();
    setConfirm(null);
    if (naming !== null) setNaming(null);
    else setMode(null);
  };

  const doContinue = (n) => {
    setActiveSlot(mode, n);
    if (loadGame()) begin();
  };

  const startNew = () => {
    const clean = name.trim().replace(/\s+/g, " ").slice(0, 16);
    if (!clean) return;
    setActiveSlot(mode, naming);
    if (mode === "adventure") {
      const universe = freshUniverse();
      const seed = homeSeed(universe);
      enterSystem(seed);
      useGame.setState({
        playerName: clean,
        gameMode: "adventure",
        universeSeed: universe,
        systemSeed: seed,
        cameFrom: null,
        visited: { [seed]: { name: SYSTEM.name } },
        arrival: arrivalPose(), // checked for safety on the first frame
      });
    } else {
      useGame.setState({ playerName: clean, gameMode: "story" });
    }
    begin();
  };

  const doErase = (n) => {
    const key = `${mode}-${n}`;
    if (confirm !== key) {
      uiClick();
      setConfirm(key);
      return;
    }
    deleteSave(mode, n);
    setSlots(listSlots());
    setConfirm(null);
  };

  const small = { fontSize: 11, letterSpacing: 3, opacity: 0.55 };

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
        ...fade,
        transition: "opacity 1s ease",
      }}
    >
      <div style={{ fontSize: 13, letterSpacing: 8, opacity: 0.6 }}>
        {mode ? GAME_MODES[mode].name : "CHOOSE YOUR JOURNEY"}
      </div>
      <h1
        style={{
          margin: "8px 0 36px",
          fontSize: "clamp(56px, 10vw, 120px)",
          fontWeight: 200,
          letterSpacing: 18,
          textShadow: "0 0 40px rgba(90,209,255,0.6)",
        }}
      >
        NEBULA
      </h1>

      {/* Step 1: pick a journey */}
      {!mode && (
        <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
          {MODE_IDS.map((m) => (
            <button
              key={m}
              onClick={() => pickMode(m)}
              onMouseEnter={hoverOn}
              onMouseLeave={hoverOff}
              style={{
                ...btn,
                width: 290,
                textAlign: "left",
                padding: "18px 22px",
                letterSpacing: 2,
              }}
            >
              <div style={{ fontSize: 10, letterSpacing: 5, opacity: 0.55 }}>
                {GAME_MODES[m].tag}
              </div>
              <div style={{ fontSize: 20, letterSpacing: 6, margin: "8px 0" }}>
                {GAME_MODES[m].name}
              </div>
              <div style={{ fontSize: 12, opacity: 0.65, lineHeight: 1.6 }}>
                {GAME_MODES[m].blurb}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Step 2: pick a slot */}
      {mode && naming === null && (
        <div>
          <div style={{ ...small, marginBottom: 16 }}>
            {GAME_MODES[mode].blurb.toUpperCase()}
          </div>
          {slots[mode].map((s, i) => {
            const n = i + 1;
            const key = `${mode}-${n}`;
            return (
              <div
                key={n}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  marginBottom: 12,
                  flexWrap: "wrap",
                }}
              >
                <div style={{ width: 330 }}>
                  <div style={small}>SLOT {n}</div>
                  <div style={{ fontSize: 17, letterSpacing: 4, marginTop: 3 }}>
                    {s ? s.playerName.toUpperCase() : "EMPTY"}
                  </div>
                  {s && (
                    <div style={{ ...small, marginTop: 3 }}>
                      {s.detail} · ★ {s.stars} · {s.mins} MIN
                    </div>
                  )}
                </div>
                {s ? (
                  <>
                    <button
                      onClick={() => doContinue(n)}
                      onMouseEnter={hoverOn}
                      onMouseLeave={hoverOff}
                      style={btn}
                    >
                      CONTINUE
                    </button>
                    <button
                      onClick={() => doErase(n)}
                      onMouseEnter={hoverOn}
                      onMouseLeave={hoverOff}
                      style={{
                        ...quiet,
                        borderColor:
                          confirm === key ? "#ff6a5a" : "rgba(90,209,255,0.3)",
                        color: confirm === key ? "#ff9a8a" : "#cfe8ff",
                      }}
                    >
                      {confirm === key ? "CONFIRM · ERASES SLOT" : "ERASE"}
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => {
                      uiClick();
                      initAudio();
                      setName("");
                      setNaming(n);
                    }}
                    onMouseEnter={hoverOn}
                    onMouseLeave={hoverOff}
                    style={btn}
                  >
                    BEGIN
                  </button>
                )}
              </div>
            );
          })}
          <button
            onClick={back}
            onMouseEnter={hoverOn}
            onMouseLeave={hoverOff}
            style={{ ...quiet, marginTop: 10 }}
          >
            BACK
          </button>
        </div>
      )}

      {/* Step 3: name the pilot */}
      {mode && naming !== null && (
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
            onKeyDown={(e) => e.key === "Enter" && startNew()}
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
          <div style={{ display: "flex", gap: 14 }}>
            <button
              onClick={startNew}
              onMouseEnter={hoverOn}
              onMouseLeave={hoverOff}
              style={{ ...btn, opacity: name.trim() ? 1 : 0.4 }}
            >
              CONFIRM
            </button>
            <button
              onClick={back}
              onMouseEnter={hoverOn}
              onMouseLeave={hoverOff}
              style={quiet}
            >
              BACK
            </button>
          </div>
        </div>
      )}

      <button
        onClick={() => {
          uiClick();
          useGame.setState({ showSettings: true });
        }}
        onMouseEnter={hoverOn}
        onMouseLeave={hoverOff}
        style={{ ...quiet, marginTop: 26 }}
      >
        SETTINGS
      </button>

      <div
        style={{
          marginTop: 36,
          fontSize: 12,
          opacity: 0.5,
          lineHeight: 1.9,
          letterSpacing: 1,
        }}
      >
        🎧 Headphones recommended · Progress saves automatically
      </div>
    </div>
  );
}
