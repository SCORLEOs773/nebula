import { useEffect } from "react";
import { useGame } from "../game/store";
import { SYSTEM, PLANET_TYPES } from "../game/systemGen";
import { toggleMute, toggleBlip } from "../game/audio";
import { requestMouseCapture } from "../game/input";

export default function HUD() {
  const speed = useGame((s) => s.speed);
  const boosting = useGame((s) => s.boosting);
  const phase = useGame((s) => s.phase);
  const objective = useGame((s) => s.objective);
  const lockedId = useGame((s) => s.lockedId);
  const scanPct = useGame((s) => s.scanPct);
  const scanned = useGame((s) => s.scanned);
  const captured = useGame((s) => s.mouseCaptured);
  const muted = useGame((s) => s.muted);
  const setPhase = useGame((s) => s.setPhase);

  useEffect(() => {
    const onKey = (e) => {
      if (e.code === "Escape") {
        if (document.pointerLockElement) document.exitPointerLock();
        setPhase("menu");
      }
      if (useGame.getState().phase !== "playing") return;
      if (e.code === "KeyJ") {
        toggleBlip();
        useGame.setState((s) => ({ showJournal: !s.showJournal }));
      }
      if (e.code === "KeyM") {
        useGame.setState({ muted: toggleMute() });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setPhase]);

  if (phase !== "playing") return null;

  const target = lockedId
    ? SYSTEM.planets.find((p) => p.id === lockedId)
    : null;
  const done = target && scanned[target.id];

  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none" }}>
      {/* Boost vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at center, transparent 55%, rgba(90,209,255,0.28) 100%)",
          opacity: boosting ? 1 : 0,
          transition: "opacity 0.4s",
        }}
      />

      {/* Crosshair */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: target ? 34 : 18,
          height: target ? 34 : 18,
          transform: "translate(-50%,-50%)",
          border: `1px solid ${target ? "#ffb347" : "rgba(207,232,255,0.55)"}`,
          borderRadius: "50%",
          transition: "all 0.2s",
        }}
      />

      {/* Speed */}
      <div
        style={{
          position: "absolute",
          bottom: 24,
          left: 24,
          fontSize: 28,
          letterSpacing: 2,
        }}
      >
        {speed} <span style={{ fontSize: 14, opacity: 0.6 }}>m/s</span>
        {boosting && (
          <span
            style={{
              fontSize: 13,
              marginLeft: 14,
              color: "#5ad1ff",
              letterSpacing: 4,
            }}
          >
            BOOST
          </span>
        )}
      </div>

      {/* Controls hint */}
      <div
        style={{
          position: "absolute",
          top: 20,
          left: 24,
          fontSize: 12,
          opacity: 0.5,
          lineHeight: 1.7,
        }}
      >
        Mouse aim · W/S thrust · A/D strafe · Q/E roll · Shift boost · F scan ·
        J journal · M {muted ? "unmute" : "mute"} · Esc pause
      </div>

      {/* Objective */}
      {objective && (
        <div style={{ position: "absolute", top: 60, left: 24 }}>
          <div style={{ fontSize: 11, letterSpacing: 4, color: "#ffb347" }}>
            OBJECTIVE
          </div>
          <div style={{ fontSize: 15, marginTop: 4 }}>{objective}</div>
        </div>
      )}

      {/* Target panel */}
      {target && (
        <div
          style={{
            position: "absolute",
            top: 20,
            right: 24,
            width: 260,
            padding: "12px 16px",
            background: "rgba(0,4,14,0.72)",
            borderRight: "2px solid #ffb347",
          }}
        >
          <div style={{ fontSize: 11, letterSpacing: 4, color: "#ffb347" }}>
            TARGET LOCKED
          </div>
          <div style={{ fontSize: 18, letterSpacing: 3, margin: "6px 0 2px" }}>
            {target.name.toUpperCase()}
          </div>
          <div style={{ fontSize: 12, opacity: 0.65 }}>
            {PLANET_TYPES[target.type].label} · <span id="lock-dist" />
          </div>
          {done ? (
            <div
              style={{
                fontSize: 12,
                letterSpacing: 3,
                marginTop: 10,
                color: "#9fe3b0",
              }}
            >
              ✓ SCANNED · J for journal
            </div>
          ) : (
            <>
              <div
                style={{
                  height: 4,
                  background: "rgba(255,255,255,0.12)",
                  marginTop: 12,
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${scanPct}%`,
                    background: "#9fe3b0",
                  }}
                />
              </div>
              <div
                style={{
                  fontSize: 11,
                  letterSpacing: 3,
                  marginTop: 8,
                  opacity: 0.7,
                }}
              >
                {scanPct > 0 ? `SCANNING ${scanPct}%` : "HOLD F TO SCAN"}
              </div>
            </>
          )}
        </div>
      )}

      {/* Mouse capture hint (shown if the browser did not grant pointer lock) */}
      {!captured && (
        <div
          onClick={requestMouseCapture}
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(0,0,10,0.5)",
            pointerEvents: "auto",
            cursor: "pointer",
            letterSpacing: 6,
            fontSize: 14,
          }}
        >
          CLICK TO TAKE CONTROL
        </div>
      )}
    </div>
  );
}
