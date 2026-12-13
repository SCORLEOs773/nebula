import { useEffect } from "react";
import { useGame } from "../game/store";

export default function HUD() {
  const speed = useGame((s) => s.speed);
  const boosting = useGame((s) => s.boosting);
  const phase = useGame((s) => s.phase);
  const setPhase = useGame((s) => s.setPhase);

  useEffect(() => {
    const onKey = (e) => {
      if (e.code === "Escape") setPhase("menu");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setPhase]);

  if (phase !== "playing") return null;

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
      <div
        style={{
          position: "absolute",
          top: 20,
          left: 24,
          fontSize: 13,
          opacity: 0.6,
          lineHeight: 1.7,
        }}
      >
        W/S thrust · A/D yaw · ↑/↓ pitch · Q/E roll · Shift boost · Esc menu
      </div>
    </div>
  );
}
