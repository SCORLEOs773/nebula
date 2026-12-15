import { useGame } from "../game/store";
import { SYSTEM } from "../game/systemGen";
import { ACHIEVEMENT_COUNT } from "../game/achievements";
import { RESOURCES } from "../game/upgrades";

export default function Profile() {
  const phase = useGame((s) => s.phase);
  const name = useGame((s) => s.playerName);
  const scanned = useGame((s) => s.scanned);
  const ach = useGame((s) => s.achievements);
  const res = useGame((s) => s.resources);
  if (phase !== "playing" || !name) return null;

  return (
    <div
      style={{
        position: "fixed",
        right: 24,
        bottom: 24,
        display: "flex",
        alignItems: "center",
        gap: 12,
        pointerEvents: "none",
      }}
    >
      <div style={{ textAlign: "right" }}>
        <div style={{ fontSize: 10, letterSpacing: 4, opacity: 0.5 }}>
          PILOT
        </div>
        <div style={{ fontSize: 16, letterSpacing: 3 }}>
          {name.toUpperCase()}
        </div>
        <div style={{ fontSize: 11, opacity: 0.6, marginTop: 2 }}>
          SURVEY {Object.keys(scanned).length}/{SYSTEM.planets.length} ·{" "}
          <span style={{ color: "#ffb347" }}>
            ★ {Object.keys(ach).length}/{ACHIEVEMENT_COUNT}
          </span>
        </div>
        <div style={{ fontSize: 11, marginTop: 3, letterSpacing: 1 }}>
          <span style={{ color: RESOURCES.ferrite.color }}>
            FE {res.ferrite}
          </span>
          {"  "}
          <span style={{ color: RESOURCES.lumen.color }}>LU {res.lumen}</span>
        </div>
      </div>
      <div
        style={{
          width: 42,
          height: 42,
          borderRadius: "50%",
          border: "1px solid rgba(90,209,255,0.7)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 18,
          background: "rgba(0,4,14,0.72)",
          boxShadow: "0 0 14px rgba(90,209,255,0.25)",
        }}
      >
        {name.trim()[0].toUpperCase()}
      </div>
    </div>
  );
}
