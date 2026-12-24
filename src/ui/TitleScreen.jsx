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
import { GAME_MODES, TITLE } from "../game/lore";
import { startTitleMusic } from "../game/titleMusic";
import "./deck.css";
import "./title.css";

const MODE_IDS = ["story", "adventure"];

export default function TitleScreen({ visible, fade }) {
  const [started, setStarted] = useState(false); // false = only the Play button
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

  // music begins on Play (browsers need a click first) and stops when the game starts
  useEffect(() => {
    if (started && visible) return startTitleMusic();
  }, [started, visible]);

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

  const hover = { onMouseEnter: uiHover };
  const small = { fontSize: 11, letterSpacing: 3, opacity: 0.6 };

  return (
    <div className="title" style={{ ...fade, transition: "opacity 1s ease" }}>
      <div className="kicker">{TITLE.kicker}</div>
      <h1 className="logo">{TITLE.name}</h1>
      <div className="byline">{TITLE.byline}</div>

      {!started && (
        <button
          className="btn play"
          autoFocus
          {...hover}
          onClick={() => {
            initAudio();
            uiClick();
            setStarted(true);
          }}
        >
          PLAY
        </button>
      )}

      {started && !mode && (
        <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
          {MODE_IDS.map((m) => (
            <button
              key={m}
              className="btn journey"
              {...hover}
              onClick={() => pickMode(m)}
            >
              <div style={small}>{GAME_MODES[m].tag}</div>
              <div style={{ fontSize: 22, letterSpacing: 6, margin: "8px 0" }}>
                {GAME_MODES[m].name}
              </div>
              <div style={{ fontSize: 12, opacity: 0.7, letterSpacing: 1 }}>
                {GAME_MODES[m].blurb}
              </div>
            </button>
          ))}
        </div>
      )}

      {mode && naming === null && (
        <div>
          <div style={{ ...small, marginBottom: 14 }}>
            {GAME_MODES[mode].name}
          </div>
          {slots[mode].map((s, i) => {
            const n = i + 1;
            const armed = confirm === `${mode}-${n}`;
            return (
              <div key={n} className="slot">
                <div className="card" style={{ width: 320, margin: 0 }}>
                  <div style={small}>SLOT {n}</div>
                  <div style={{ fontSize: 17, letterSpacing: 3 }}>
                    {s ? s.playerName.toUpperCase() : "EMPTY"}
                  </div>
                  {s && (
                    <div className="dim">
                      {s.detail} · ★ {s.stars} · {s.mins} MIN
                    </div>
                  )}
                </div>
                {s ? (
                  <>
                    <button
                      className="btn"
                      {...hover}
                      onClick={() => doContinue(n)}
                    >
                      CONTINUE
                    </button>
                    <button
                      className="btn"
                      {...hover}
                      onClick={() => doErase(n)}
                      style={
                        armed
                          ? { borderColor: "#ff6a5a", color: "#ff9a8a" }
                          : null
                      }
                    >
                      {armed ? "CONFIRM · ERASES SLOT" : "ERASE"}
                    </button>
                  </>
                ) : (
                  <button
                    className="btn"
                    {...hover}
                    onClick={() => {
                      uiClick();
                      setName("");
                      setNaming(n);
                    }}
                  >
                    BEGIN
                  </button>
                )}
              </div>
            );
          })}
          <button className="btn" {...hover} onClick={back}>
            BACK
          </button>
        </div>
      )}

      {mode && naming !== null && (
        <div>
          <div style={{ ...small, marginBottom: 14 }}>
            IDENTIFY YOURSELF, PILOT
          </div>
          <input
            autoFocus
            value={name}
            maxLength={16}
            placeholder="Callsign"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && startNew()}
            className="btn"
            style={{
              display: "block",
              width: 300,
              marginBottom: 16,
              fontSize: 18,
              cursor: "text",
            }}
          />
          <div style={{ display: "flex", gap: 12 }}>
            <button
              className="btn"
              {...hover}
              onClick={startNew}
              disabled={!name.trim()}
            >
              CONFIRM
            </button>
            <button className="btn" {...hover} onClick={back}>
              BACK
            </button>
          </div>
        </div>
      )}

      <div className="foot">
        <button
          className="btn"
          {...hover}
          onClick={() => {
            uiClick();
            useGame.setState({ showSettings: true });
          }}
        >
          SETTINGS
        </button>
        <div>Headphones recommended · Progress saves automatically</div>
        <div>{TITLE.copyright}</div>
      </div>
    </div>
  );
}
