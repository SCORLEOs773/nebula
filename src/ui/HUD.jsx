import { useEffect } from "react";
import { useGame, startChapterTwo } from "../game/store";
import { SYSTEM, PLANET_TYPES, surfaceGravity } from "../game/systemGen";
import { toggleBlip } from "../game/audio";
import { formatC, formatDistance, JUMP_CLEARANCE } from "../game/units";
import { requestMouseCapture } from "../game/input";
import {
  FRAGMENTS,
  KEPT,
  DECISION,
  DERELICTS,
  CHAPTER_ONE_END,
  CHAPTER_TWO_END,
  FAREWELL,
  CH2_CHECKLIST,
  HAZARD_TEXT,
} from "../game/lore";
import { ROUNDS } from "../game/echo";
import { ACHIEVEMENT_COUNT } from "../game/achievements";
import { RESOURCES, COSTS } from "../game/upgrades";
import NavArrow from "./NavArrow";

const ANCHOR = SYSTEM.planets.find((p) => p.anchor);
const GRAVITY = surfaceGravity(ANCHOR);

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
  const landId = useGame((s) => s.landId);
  const heat = useGame((s) => s.heat);
  const fade = useGame((s) => s.fade);
  const prompt = useGame((s) => s.prompt);
  const surf = useGame((s) => s.surf);
  const fragments = useGame((s) => s.fragments);
  const kept = useGame((s) => s.kept);
  const echoStatus = useGame((s) => s.echoStatus);
  const echoRound = useGame((s) => s.echoRound);
  const echoStep = useGame((s) => s.echoStep);
  const decisionOpen = useGame((s) => s.decisionOpen);
  const chapterEnd = useGame((s) => s.chapterEnd);
  const farewellOpen = useGame((s) => s.farewellOpen);
  const ch2End = useGame((s) => s.ch2End);
  const farewell = useGame((s) => s.farewell);
  const choice = useGame((s) => s.choice);
  const ach = useGame((s) => s.achievements);
  const secs = useGame((s) => s.playSeconds);
  const salvage = useGame((s) => s.salvage);
  const upgrades = useGame((s) => s.upgrades);
  const salvaged = useGame((s) => s.salvaged);
  const ch2Stage = useGame((s) => s.ch2Stage);
  const jumpTarget = useGame((s) => s.jumpTarget);
  const jumpPct = useGame((s) => s.jumpPct);
  const hull = useGame((s) => s.hull);
  const hazard = useGame((s) => s.hazard);
  useGame((s) => s.systemSeed); // redraw when the system changes
  const gainFeed = useGame((s) => s.gainFeed);
  const setPhase = useGame((s) => s.setPhase);

  useEffect(() => {
    const onKey = (e) => {
      if (e.code === "Escape") {
        if (document.pointerLockElement) document.exitPointerLock();
        setPhase("menu");
      }
      const st = useGame.getState();
      if (st.phase !== "playing") return;
      if (e.code === "Enter" && st.chapterEnd) {
        useGame.setState({ chapterEnd: false });
        startChapterTwo();
      }
      if (e.code === "Enter" && st.ch2End) useGame.setState({ ch2End: false });
      if (e.code === "KeyJ") {
        toggleBlip();
        useGame.setState((s) => ({ showJournal: !s.showJournal }));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setPhase]);

  if (phase !== "playing") return null;

  const flying = mode === "flight";
  const onFoot = mode === "surface" || mode === "interior";
  const target =
    flying && lockedId && lockedId !== "star"
      ? (SYSTEM.scanTargets || SYSTEM.planets).find((p) => p.id === lockedId)
      : null;
  const starTarget = flying && lockedId === "star";
  const done = target && scanned[target.id];
  const surveyed = SYSTEM.planets.filter((p) => scanned[p.id]).length;
  const fragCount = Object.keys(fragments).length;
  const keptCount = Object.keys(kept).length;
  const derelict = salvage ? DERELICTS.find((d) => d.id === salvage) : null;

  const hint =
    mode === "surface"
      ? `Mouse look · WASD walk · Shift run · Space jump${surf?.fuel != null ? " · hold Space to fly" : ""} · E interact · U systems · J journal · Esc pause`
      : mode === "interior"
        ? `Mouse look · WASD walk · Shift run · E interact · J journal · Esc pause`
        : `Mouse aim · W/S thrust · A/D strafe · Q/E roll · Shift boost · F scan · G descend / hold G at a star to jump · R salvage · U systems · J journal · Esc pause`;

  const stat = (label, value) => (
    <div>
      <div style={{ fontSize: 10, letterSpacing: 4, opacity: 0.5 }}>
        {label}
      </div>
      <div style={{ fontSize: 22, marginTop: 6 }}>{value}</div>
    </div>
  );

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

      {/* Crosshair */}
      {flying && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            width: target || starTarget ? 34 : 18,
            height: target || starTarget ? 34 : 18,
            transform: "translate(-50%,-50%)",
            border: `1px solid ${starTarget ? "#ffd27a" : target ? "#ffb347" : "rgba(207,232,255,0.55)"}`,
            borderRadius: "50%",
            transition: "all 0.2s",
          }}
        />
      )}
      {onFoot && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            width: 4,
            height: 4,
            transform: "translate(-50%,-50%)",
            borderRadius: "50%",
            background: "rgba(255,255,255,0.7)",
          }}
        />
      )}

      {/* Speed (space) */}
      {!onFoot && (
        <div
          style={{
            position: "absolute",
            bottom: 24,
            left: 24,
            fontSize: 28,
            letterSpacing: 2,
          }}
        >
          {formatC(speed)} <span style={{ fontSize: 14, opacity: 0.6 }}>c</span>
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
      )}

      {/* Waypoint to the structure (surface) */}
      {mode === "surface" && surf && (
        <div
          style={{
            position: "absolute",
            bottom: 24,
            left: 24,
            display: "flex",
            alignItems: "center",
            gap: 14,
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: "50%",
              border: "1px solid rgba(90,209,255,0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "rgba(0,4,14,0.6)",
            }}
          >
            <div
              style={{
                transform: `rotate(${-surf.rel}rad)`,
                color: "#5ad1ff",
                fontSize: 16,
              }}
            >
              <NavArrow size={28} />
            </div>
          </div>
          <div>
            <div style={{ fontSize: 10, letterSpacing: 4, opacity: 0.55 }}>
              {surf.label || "STRUCTURE"} · GRAVITY{" "}
              {((surf.g || GRAVITY) / 9.81).toFixed(2)} g
            </div>
            <div style={{ fontSize: 22, letterSpacing: 2 }}>
              {surf.door} <span style={{ fontSize: 13, opacity: 0.6 }}>m</span>
            </div>
            {surf.fuel != null && (
              <div
                style={{
                  width: 140,
                  height: 4,
                  marginTop: 6,
                  background: "rgba(90,209,255,0.18)",
                }}
              >
                <div
                  style={{
                    width: `${surf.fuel * 100}%`,
                    height: "100%",
                    background: surf.fuel < 0.25 ? "#ff9a5a" : "#5ad1ff",
                  }}
                />
              </div>
            )}
            {surf.frag !== null && surf.frag < 90 && (
              <div
                style={{
                  fontSize: 11,
                  letterSpacing: 3,
                  color: "#8fe8ff",
                  marginTop: 4,
                }}
              >
                ◆ FRAGMENT SIGNAL · {Math.round(surf.frag / 5) * 5} m
              </div>
            )}
            {surf.node !== null &&
              surf.node !== undefined &&
              surf.node < (surf.range || 80) && (
                <div
                  style={{
                    fontSize: 11,
                    letterSpacing: 3,
                    color: "#ff9a5a",
                    marginTop: 4,
                  }}
                >
                  <span
                    style={{
                      display: "inline-block",
                      transform: `rotate(${-(surf.nodeRel ?? 0)}rad)`,
                    }}
                  >
                    {surf.nodeRel == null ? "◆" : <NavArrow />}
                  </span>{" "}
                  RESOURCE SIGNAL · {Math.round(surf.node / 5) * 5} m
                </div>
              )}
            {surf.poi != null && (
              <div
                style={{
                  fontSize: 11,
                  letterSpacing: 3,
                  color: "#ffb347",
                  marginTop: 4,
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    transform: `rotate(${-(surf.poiRel ?? 0)}rad)`,
                  }}
                >
                  {surf.poiRel == null ? "◆" : <NavArrow />}
                </span>{" "}
                ANOMALY SIGNAL · {Math.round(surf.poi / 5) * 5} m
              </div>
            )}
            {surf.life != null && (
              <div
                style={{
                  fontSize: 11,
                  letterSpacing: 3,
                  color: "#9fe3b0",
                  marginTop: 4,
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    transform: `rotate(${-(surf.lifeRel ?? 0)}rad)`,
                  }}
                >
                  {surf.lifeRel == null ? "◆" : <NavArrow />}
                </span>{" "}
                LIFE SIGN · {Math.round(surf.life / 5) * 5} m
              </div>
            )}
          </div>
        </div>
      )}

      {/* The Echo puzzle */}
      {mode === "interior" &&
        (echoStatus === "listen" ||
          echoStatus === "input" ||
          echoStatus === "wait") && (
          <div style={{ position: "absolute", bottom: 24, left: 24 }}>
            <div style={{ fontSize: 10, letterSpacing: 4, opacity: 0.55 }}>
              THE ECHO · ROUND {echoRound + 1}/{ROUNDS.length}
            </div>
            <div
              style={{
                fontSize: 22,
                letterSpacing: 6,
                marginTop: 4,
                color: echoStatus === "input" ? "#9fe3b0" : "#ffb347",
              }}
            >
              {echoStatus === "input"
                ? "REPEAT IT"
                : echoStatus === "listen"
                  ? "LISTEN"
                  : ". . ."}
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              {Array.from({ length: ROUNDS[echoRound] }).map((_, i) => (
                <div
                  key={i}
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: "50%",
                    border: "1px solid #5ad1ff",
                    background: i < echoStep ? "#5ad1ff" : "transparent",
                  }}
                />
              ))}
            </div>
          </div>
        )}

      {/* Controls hint */}
      <div
        style={{
          position: "absolute",
          top: 20,
          left: 24,
          fontSize: 12,
          opacity: 0.5,
          lineHeight: 1.7,
          maxWidth: "70vw",
        }}
      >
        {hint}
      </div>

      {/* Objective + progress */}
      <div style={{ position: "absolute", top: 76, left: 24 }}>
        {objective && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 11, letterSpacing: 4, color: "#ffb347" }}>
              OBJECTIVE
            </div>
            <div style={{ fontSize: 15, marginTop: 4, maxWidth: 420 }}>
              {objective}
            </div>
          </div>
        )}
        {ch2Stage === 1 && (
          <div style={{ marginBottom: 14, maxWidth: 420 }}>
            <div style={{ fontSize: 11, letterSpacing: 4, color: "#ffb347" }}>
              {CH2_CHECKLIST.title}
            </div>
            {[
              [
                upgrades.scanner >= 1,
                CH2_CHECKLIST.scanner,
                CH2_CHECKLIST.scannerHint,
              ],
              [
                Object.keys(salvaged).length >= DERELICTS.length,
                `${CH2_CHECKLIST.wrecks} ${Object.keys(salvaged).length}/${DERELICTS.length}`,
                CH2_CHECKLIST.wrecksHint,
              ],
              [
                !!upgrades.jump,
                CH2_CHECKLIST.core,
                CH2_CHECKLIST.coreHint(COSTS.jump),
              ],
            ].map(([done, label, hint]) => (
              <div
                key={label}
                style={{ marginTop: 8, fontSize: 13, opacity: done ? 0.45 : 1 }}
              >
                <span style={{ color: done ? "#9fe3b0" : "#ffb347" }}>
                  {done ? "✓" : "○"}
                </span>{" "}
                {label}
                <div style={{ fontSize: 11, opacity: 0.6, marginLeft: 18 }}>
                  {hint}
                </div>
              </div>
            ))}
          </div>
        )}
        <div style={{ fontSize: 11, letterSpacing: 4, opacity: 0.55 }}>
          SYSTEM SURVEY {surveyed} / {SYSTEM.planets.length}
        </div>
        {onFoot && (
          <div
            style={{
              fontSize: 11,
              letterSpacing: 4,
              opacity: 0.55,
              marginTop: 6,
            }}
          >
            CREW FRAGMENTS {fragCount} / {FRAGMENTS.length}
          </div>
        )}
        {mode === "interior" && (
          <div
            style={{
              fontSize: 11,
              letterSpacing: 4,
              opacity: 0.55,
              marginTop: 6,
            }}
          >
            VOICES HEARD {keptCount} / {KEPT.length}
          </div>
        )}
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
            ? `PRESS G · BEGIN DESCENT TO ${(SYSTEM.planets.find((p) => p.id === landId) || ANCHOR).name.toUpperCase()}`
            : "LANDING SITE UNKNOWN · SCAN THIS WORLD FIRST"}
        </div>
      )}

      {/* Hull and star warning */}
      {flying && (hazard || hull < 100) && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "13%",
            transform: "translateX(-50%)",
            textAlign: "center",
            minWidth: 280,
          }}
        >
          {hazard && (
            <div
              style={{
                fontSize: 13,
                letterSpacing: 5,
                marginBottom: 8,
                color: hazard.level === 2 ? "#ff6a5a" : "#ffb347",
              }}
            >
              {HAZARD_TEXT[hazard.level]}
            </div>
          )}
          <div style={{ fontSize: 10, letterSpacing: 4, opacity: 0.6 }}>
            HULL {hull}%
          </div>
          <div
            style={{
              height: 4,
              background: "rgba(207,232,255,0.15)",
              marginTop: 4,
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${hull}%`,
                background:
                  hull > 50 ? "#9fe3b0" : hull > 25 ? "#ffb347" : "#ff6a5a",
                transition: "width 0.3s",
              }}
            />
          </div>
        </div>
      )}

      {/* Jump prompt (DRIFT): aim at a star, hold G */}
      {flying && jumpTarget && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "58%",
            transform: "translateX(-50%)",
            textAlign: "center",
            padding: "10px 22px",
            background: "rgba(0,4,14,0.75)",
            border: `1px solid ${jumpTarget.blocked ? "#ffb347" : "#9fe3b0"}`,
            fontSize: 13,
            letterSpacing: 4,
            color: jumpTarget.blocked ? "#ffb347" : "#9fe3b0",
          }}
        >
          {jumpTarget.blocked
            ? `GRAVITY WELL · GET BEYOND ${formatDistance(JUMP_CLEARANCE)} FROM THE STAR TO JUMP`
            : `HOLD G · JUMP TO ${jumpTarget.label}`}
          {!jumpTarget.blocked && jumpPct > 0 && (
            <div
              style={{
                height: 3,
                background: "rgba(159,227,176,0.2)",
                marginTop: 8,
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${jumpPct}%`,
                  background: "#9fe3b0",
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Salvage prompt */}
      {flying && derelict && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "58%",
            transform: "translateX(-50%)",
            textAlign: "center",
            padding: "10px 22px",
            background: "rgba(0,4,14,0.75)",
            border: "1px solid #ffb347",
            fontSize: 13,
            letterSpacing: 4,
            color: "#ffb347",
          }}
        >
          PRESS R · SALVAGE {derelict.title}
        </div>
      )}

      {/* Interaction prompt (on foot) */}
      {onFoot && prompt && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "62%",
            transform: "translateX(-50%)",
            padding: "10px 24px",
            background: "rgba(0,4,14,0.75)",
            border: "1px solid #9fe3b0",
            fontSize: 13,
            letterSpacing: 4,
            color: "#9fe3b0",
          }}
        >
          {prompt}
        </div>
      )}

      {/* Resource gain feed */}
      {gainFeed && (
        <>
          <style>{`@keyframes gainup{0%{opacity:0;transform:translate(-50%,10px)}15%{opacity:1;transform:translate(-50%,0)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-14px)}}`}</style>
          <div
            key={gainFeed.id}
            style={{
              position: "absolute",
              left: "50%",
              top: "72%",
              textAlign: "center",
              fontSize: 14,
              letterSpacing: 4,
              animation: "gainup 3s ease forwards",
            }}
          >
            {Object.keys(RESOURCES).map((k) =>
              gainFeed.gain[k] > 0 ? (
                <span
                  key={k}
                  style={{ color: RESOURCES[k].color, margin: "0 10px" }}
                >
                  +{gainFeed.gain[k]} {RESOURCES[k].label}
                </span>
              ) : null,
            )}
          </div>
        </>
      )}

      {/* Star panel: always known */}
      {starTarget && (
        <div
          style={{
            position: "absolute",
            top: 76,
            right: 24,
            width: 260,
            padding: "12px 16px",
            background: "rgba(0,4,14,0.72)",
            borderRight: "2px solid #ffd27a",
          }}
        >
          <div style={{ fontSize: 11, letterSpacing: 4, color: "#ffd27a" }}>
            STAR · KNOWN
          </div>
          <div style={{ fontSize: 18, letterSpacing: 3, margin: "6px 0 2px" }}>
            {SYSTEM.star.name.toUpperCase()}
          </div>
          <div style={{ fontSize: 12, opacity: 0.65 }}>
            {SYSTEM.star.kind} · <span id="lock-dist" />
          </div>
          <div style={{ fontSize: 12, opacity: 0.65, marginTop: 4 }}>
            {SYSTEM.title} · class {SYSTEM.star.spectral}
          </div>
          <div
            style={{
              fontSize: 12,
              letterSpacing: 3,
              marginTop: 10,
              color: "#9fe3b0",
            }}
          >
            ✓ CATALOGUED · NO SCAN NEEDED
          </div>
        </div>
      )}

      {/* Planet target panel */}
      {target && (
        <div
          style={{
            position: "absolute",
            top: 76,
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
            {done
              ? target.name.toUpperCase()
              : target.starIndex !== undefined
                ? "UNKNOWN STAR"
                : target.structure
                  ? "UNKNOWN STRUCTURE"
                  : "UNKNOWN WORLD"}
          </div>
          <div style={{ fontSize: 12, opacity: 0.65 }}>
            {done
              ? `${target.designation} · ${PLANET_TYPES[target.type].label}`
              : "Unclassified"}{" "}
            · <span id="lock-dist" />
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

      {/* Decision */}
      {decisionOpen && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(0,3,10,0.55)",
          }}
        >
          <div
            style={{
              width: "min(520px, 90vw)",
              padding: "28px 34px",
              background: "rgba(0,6,18,0.94)",
              border: "1px solid #ffb347",
              textAlign: "center",
              boxShadow: "0 0 40px rgba(255,179,71,0.2)",
            }}
          >
            <div style={{ fontSize: 11, letterSpacing: 6, color: "#ffb347" }}>
              ▒ THE VOICE WAITS ▒
            </div>
            <div
              style={{ fontSize: 17, margin: "16px 0 26px", lineHeight: 1.6 }}
            >
              {DECISION.question}
            </div>
            {DECISION.options.map((o) => (
              <div
                key={o.id}
                style={{
                  margin: "10px 0",
                  padding: "12px 16px",
                  border: "1px solid rgba(207,232,255,0.25)",
                  textAlign: "left",
                }}
              >
                <span style={{ color: "#ffb347", letterSpacing: 3 }}>
                  [{o.key}]
                </span>{" "}
                <span style={{ letterSpacing: 3 }}>
                  {o.label.toUpperCase()}
                </span>
                <div style={{ fontSize: 12, opacity: 0.6, marginTop: 4 }}>
                  {o.sub}
                </div>
              </div>
            ))}
            <div
              style={{
                marginTop: 14,
                fontSize: 11,
                letterSpacing: 3,
                opacity: 0.45,
              }}
            >
              PRESS 1 OR 2
            </div>
          </div>
        </div>
      )}

      {/* Chapter complete */}
      {chapterEnd && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            background:
              "radial-gradient(circle at 50% 40%, rgba(10,22,40,0.95), rgba(2,4,10,0.98))",
          }}
        >
          <div style={{ fontSize: 12, letterSpacing: 10, color: "#ffb347" }}>
            {CHAPTER_ONE_END.label}
          </div>
          <div
            style={{
              fontSize: "clamp(34px, 6vw, 64px)",
              fontWeight: 200,
              letterSpacing: 14,
              margin: "14px 0 6px",
            }}
          >
            {CHAPTER_ONE_END.title}
          </div>
          <div style={{ fontSize: 12, letterSpacing: 6, opacity: 0.6 }}>
            {CHAPTER_ONE_END.status}
          </div>
          <div
            style={{
              display: "flex",
              gap: 34,
              margin: "38px 0",
              flexWrap: "wrap",
              justifyContent: "center",
            }}
          >
            {stat("SURVEY", `${surveyed}/${SYSTEM.planets.length}`)}
            {stat("FRAGMENTS", `${fragCount}/${FRAGMENTS.length}`)}
            {stat("VOICES", `${keptCount}/${KEPT.length}`)}
            {stat("★", `${Object.keys(ach).length}/${ACHIEVEMENT_COUNT}`)}
            {stat("TIME", `${Math.max(1, Math.round(secs / 60))} MIN`)}
          </div>
          <div
            style={{
              fontSize: 13,
              letterSpacing: 3,
              color: "#ffb347",
              marginBottom: 18,
            }}
          >
            {choice === "answered"
              ? CHAPTER_ONE_END.answered
              : CHAPTER_ONE_END.silent}
          </div>
          <div
            style={{
              fontSize: 13,
              opacity: 0.6,
              maxWidth: 460,
              lineHeight: 1.8,
            }}
          >
            {CHAPTER_ONE_END.body}
          </div>
          <div
            style={{
              marginTop: 34,
              fontSize: 12,
              letterSpacing: 5,
              color: "#9fe3b0",
            }}
          >
            {CHAPTER_ONE_END.prompt}
          </div>
        </div>
      )}

      {/* Farewell decision */}
      {farewellOpen && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(0,3,10,0.55)",
          }}
        >
          <div
            style={{
              width: "min(520px, 90vw)",
              padding: "28px 34px",
              background: "rgba(0,6,18,0.94)",
              border: "1px solid #ffb347",
              textAlign: "center",
              boxShadow: "0 0 40px rgba(255,179,71,0.2)",
            }}
          >
            <div style={{ fontSize: 11, letterSpacing: 6, color: "#ffb347" }}>
              {FAREWELL.header}
            </div>
            <div
              style={{ fontSize: 17, margin: "16px 0 26px", lineHeight: 1.6 }}
            >
              {FAREWELL.question}
            </div>
            {FAREWELL.options.map((o) => (
              <div
                key={o.id}
                style={{
                  margin: "10px 0",
                  padding: "12px 16px",
                  border: "1px solid rgba(207,232,255,0.25)",
                  textAlign: "left",
                }}
              >
                <span style={{ color: "#ffb347", letterSpacing: 3 }}>
                  [{o.key}]
                </span>{" "}
                <span style={{ letterSpacing: 3 }}>
                  {o.label.toUpperCase()}
                </span>
                <div style={{ fontSize: 12, opacity: 0.6, marginTop: 4 }}>
                  {o.sub}
                </div>
              </div>
            ))}
            <div
              style={{
                marginTop: 14,
                fontSize: 11,
                letterSpacing: 3,
                opacity: 0.45,
              }}
            >
              PRESS 1 OR 2
            </div>
          </div>
        </div>
      )}

      {/* Chapter two complete */}
      {ch2End && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            background:
              "radial-gradient(circle at 50% 40%, rgba(10,22,40,0.95), rgba(2,4,10,0.98))",
          }}
        >
          <div style={{ fontSize: 12, letterSpacing: 10, color: "#ffb347" }}>
            {CHAPTER_TWO_END.label}
          </div>
          <div
            style={{
              fontSize: "clamp(34px, 6vw, 64px)",
              fontWeight: 200,
              letterSpacing: 14,
              margin: "14px 0 6px",
            }}
          >
            {CHAPTER_TWO_END.title}
          </div>
          <div style={{ fontSize: 12, letterSpacing: 6, opacity: 0.6 }}>
            {CHAPTER_TWO_END.status}
          </div>
          <div
            style={{
              display: "flex",
              gap: 34,
              margin: "38px 0",
              flexWrap: "wrap",
              justifyContent: "center",
            }}
          >
            {stat("SURVEY", `${surveyed}/${SYSTEM.planets.length}`)}
            {stat("FRAGMENTS", `${fragCount}/${FRAGMENTS.length}`)}
            {stat("VOICES", `${keptCount}/${KEPT.length}`)}
            {stat("★", `${Object.keys(ach).length}/${ACHIEVEMENT_COUNT}`)}
            {stat("TIME", `${Math.max(1, Math.round(secs / 60))} MIN`)}
          </div>
          <div
            style={{
              fontSize: 13,
              letterSpacing: 3,
              color: "#ffb347",
              marginBottom: 18,
            }}
          >
            {farewell === "goodbye"
              ? CHAPTER_TWO_END.goodbye
              : CHAPTER_TWO_END.wordless}
          </div>
          <div
            style={{
              padding: "14px 28px",
              border: "1px solid rgba(90,209,255,0.45)",
              marginBottom: 18,
            }}
          >
            <div style={{ fontSize: 10, letterSpacing: 5, opacity: 0.55 }}>
              {CHAPTER_TWO_END.destinationLabel}
            </div>
            <div style={{ fontSize: 20, letterSpacing: 6, marginTop: 6 }}>
              {CHAPTER_TWO_END.destination}
            </div>
            <div style={{ fontSize: 12, opacity: 0.6, marginTop: 8 }}>
              {CHAPTER_TWO_END.note}
            </div>
          </div>
          <div
            style={{
              fontSize: 13,
              opacity: 0.6,
              maxWidth: 460,
              lineHeight: 1.8,
            }}
          >
            {CHAPTER_TWO_END.body}
          </div>
          <div
            style={{
              marginTop: 34,
              fontSize: 12,
              letterSpacing: 5,
              color: "#9fe3b0",
            }}
          >
            {CHAPTER_TWO_END.prompt}
          </div>
        </div>
      )}

      {/* Whiteout */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "#fff1dc",
          opacity: fade,
          transition: mode === "descent" ? "none" : "opacity 1.5s ease",
        }}
      />

      {/* Mouse capture hint */}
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
