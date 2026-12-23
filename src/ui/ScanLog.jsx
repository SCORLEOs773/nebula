import { useGame } from "../game/store";

export default function ScanLog() {
  const phase = useGame((s) => s.phase);
  const card = useGame((s) => s.logCard);
  if (phase !== "playing") return null;

  return (
    <>
      <style>{`@keyframes slidein{from{opacity:0;transform:translateX(30px)}to{opacity:1;transform:none}}`}</style>

      {card && (
        <div
          key={card.id}
          style={{
            position: "fixed",
            right: 24,
            top: 260,
            width: "min(340px, 80vw)",
            padding: "14px 18px",
            background: "rgba(0,4,14,0.78)",
            borderLeft: "2px solid #9fe3b0",
            pointerEvents: "none",
            animation: "slidein 0.6s ease",
          }}
        >
          <div style={{ fontSize: 11, letterSpacing: 4, color: "#9fe3b0" }}>
            {card.header || "SCAN COMPLETE"}
          </div>
          <div style={{ fontSize: 16, letterSpacing: 3, margin: "6px 0 2px" }}>
            {card.title}
          </div>
          <div style={{ fontSize: 11, opacity: 0.6, marginBottom: 8 }}>
            {card.subtitle}
          </div>
          {card.lines.map((l, i) => (
            <div
              key={i}
              style={{
                fontSize: 13,
                lineHeight: 1.55,
                marginBottom: 6,
                opacity: 0.9,
              }}
            >
              {l}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
