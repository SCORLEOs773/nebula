import { useGame } from "../game/store";
import { initAudio, uiClick, uiHover } from "../game/audio";
import { requestMouseCapture } from "../game/input";

export default function Menu() {
  const phase = useGame((s) => s.phase);
  const introPlayed = useGame((s) => s.introPlayed);
  const setPhase = useGame((s) => s.setPhase);
  const visible = phase === "menu";

  const start = () => {
    initAudio();
    uiClick();
    if (useGame.getState().mode !== "landed") requestMouseCapture();
    setPhase("playing");
  };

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
      <button
        onClick={start}
        onMouseEnter={(e) => {
          uiHover();
          e.currentTarget.style.background = "rgba(90,209,255,0.15)";
        }}
        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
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
        {introPlayed ? "RESUME" : "BEGIN TRANSMISSION"}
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
        Mouse aim · W/S thrust · A/D strafe · Q/E roll · Shift boost
        <br />
        F scan · G descend · J journal · M mute · Esc pause
        <br />
        🎧 Headphones recommended
      </div>
    </div>
  );
}
