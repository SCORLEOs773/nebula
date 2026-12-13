import { useGame } from "../game/store";

export default function HUD() {
  const speed = useGame((s) => s.speed);

  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none" }}>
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
        <b>NEBULA</b> — Flight Test
        <br />
        W/S thrust · A/D yaw · ↑/↓ pitch · Q/E roll · Shift boost
      </div>
    </div>
  );
}
