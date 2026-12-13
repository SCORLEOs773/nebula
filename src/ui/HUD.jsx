import { useEffect } from "react";
import { useGame } from "../game/store";
import { SYSTEM, PLANET_TYPES } from "../game/systemGen";
import { toggleMute, toggleBlip, uiClick, uiHover } from "../game/audio";
import { requestMouseCapture } from "../game/input";

const ANCHOR = SYSTEM.planets.find((p) => p.anchor);

export default function HUD() {
  const speed = useGame((s) => s.speed);
  const boosting = useGame((s) => s.boosting);
  const phase = useGame((s) => s.phase);
  const mode = useGame((s) => s.mode);
  const objective = useGame((s) => s.objective);
  const lockedId = useGame((s) => s.lockedId);
  const scanPct = useGame((s) => s.scanPct);
  const scanned = useGame((s) => s.scanned);
  const captured = useGame((s) => s.mouseCaptured);
  const muted = useGame((s) => s.muted);
  const landState = useGame((s) => s.landState);
  const heat = useGame((s) => s.heat);
  const fade = useGame((s) => s.fade);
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

  const flying = mode === "flight";
  const target =
    flying && lockedId ? SYSTEM.planets.find((p) => p.id === lockedId) : null;
  const done = target && scanned[target.id];
  const surveyed = Object.keys(scanned).length;

  const liftOff = () => {
    uiClick();
    requestMouseCapture();
    useGame.setState({ liftoffRequested: true });
  };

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

      {/* Re-entry heat */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at center, rgba(255,120,40,0) 35%, rgba(255,110,30,0.55) 75%, rgba(255,200,120,0.85) 100%)",
          opacity: heat,
        }}
      />

      {mode !== "landed" && (
        <>
          {/* Crosshair */}
          {flying && (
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
          )}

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
            {mode === "descent" && (
              <span
                style={{
                  fontSize: 13,
                  marginLeft: 14,
                  color: "#ffb347",
                  letterSpacing: 4,
                }}
              >
                AUTOPILOT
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
            Mouse aim · W/S thrust · A/D strafe · Q/E roll · Shift boost · F
            scan · G descend · J journal · M {muted ? "unmute" : "mute"} · Esc
            pause
          </div>

          {/* Objective + survey */}
          <div style={{ position: "absolute", top: 60, left: 24 }}>
            {objective && (
              <div style={{ marginBottom: 14 }}>
                <div
                  style={{ fontSize: 11, letterSpacing: 4, color: "#ffb347" }}
                >
                  OBJECTIVE
                </div>
                <div style={{ fontSize: 15, marginTop: 4 }}>{objective}</div>
              </div>
            )}
            <div style={{ fontSize: 11, letterSpacing: 4, opacity: 0.55 }}>
              SYSTEM SURVEY {surveyed} / {SYSTEM.planets.length}
            </div>
          </div>

          {/* Landing prompt */}
          {flying && landState !== "none" && (
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: "64%",
                transform: "translateX(-50%)",
                textAlign: "center",
                padding: "10px 22px",
                background: "rgba(0,4,14,0.72)",
                border: `1px solid ${landState === "ready" ? "#9fe3b0" : "#ffb347"}`,
                fontSize: 13,
                letterSpacing: 4,
                color: landState === "ready" ? "#9fe3b0" : "#ffb347",
              }}
            >
              {landState === "ready"
                ? `PRESS G · BEGIN DESCENT TO ${ANCHOR.name.toUpperCase()}`
                : "LANDING SITE UNKNOWN · SCAN THIS WORLD FIRST"}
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
              <div
                style={{ fontSize: 18, letterSpacing: 3, margin: "6px 0 2px" }}
              >
                {done ? target.name.toUpperCase() : "UNKNOWN WORLD"}
              </div>
              <div style={{ fontSize: 12, opacity: 0.65 }}>
                {done ? PLANET_TYPES[target.type].label : "Unclassified"} ·{" "}
                <span id="lock-dist" />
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
        </>
      )}

      {/* Touchdown screen */}
      {mode === "landed" && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            background: "radial-gradient(circle at 50% 40%, #0b1626, #02040a)",
            pointerEvents: "auto",
          }}
        >
          <div style={{ fontSize: 12, letterSpacing: 8, color: "#9fe3b0" }}>
            TOUCHDOWN
          </div>
          <div
            style={{
              fontSize: "clamp(36px, 6vw, 64px)",
              fontWeight: 200,
              letterSpacing: 14,
              margin: "12px 0 8px",
            }}
          >
            {ANCHOR.name.toUpperCase()}
          </div>
          <div
            style={{
              fontSize: 13,
              opacity: 0.55,
              maxWidth: 420,
              lineHeight: 1.7,
              marginBottom: 34,
            }}
          >
            Surface exploration arrives in Step 6. For now you can return to
            orbit and keep surveying.
          </div>
          <button
            onClick={liftOff}
            onMouseEnter={(e) => {
              uiHover();
              e.currentTarget.style.background = "rgba(90,209,255,0.15)";
            }}
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = "transparent")
            }
            style={{
              background: "transparent",
              color: "#cfe8ff",
              border: "1px solid rgba(90,209,255,0.7)",
              padding: "14px 36px",
              fontSize: 15,
              letterSpacing: 6,
              cursor: "pointer",
              boxShadow: "0 0 20px rgba(90,209,255,0.25)",
            }}
          >
            LIFT OFF
          </button>
        </div>
      )}

      {/* Whiteout (fades in during touchdown, fades out on the landing screen) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "#fff1dc",
          opacity: fade,
          transition: mode === "landed" ? "opacity 1.8s ease" : "none",
        }}
      />

      {/* Mouse capture hint */}
      {!captured && mode !== "landed" && (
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
