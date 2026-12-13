import { useGame } from "../game/store";

export default function ScanLog() {
  const phase = useGame((s) => s.phase);
  const card = useGame((s) => s.logCard);
  const logs = useGame((s) => s.logs);
  const showJournal = useGame((s) => s.showJournal);
  if (phase !== "playing") return null;

  return (
    <>
      <style>{`@keyframes slidein{from{opacity:0;transform:translateX(30px)}to{opacity:1;transform:none}}`}</style>

      {card && !showJournal && (
        <div
          key={card.id}
          style={{
            position: "fixed",
            right: 24,
            top: 200,
            width: "min(340px, 80vw)",
            padding: "14px 18px",
            background: "rgba(0,4,14,0.78)",
            borderLeft: "2px solid #9fe3b0",
            pointerEvents: "none",
            animation: "slidein 0.6s ease",
          }}
        >
          <div style={{ fontSize: 11, letterSpacing: 4, color: "#9fe3b0" }}>
            SCAN COMPLETE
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

      {showJournal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(0,2,8,0.7)",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              width: "min(660px, 90vw)",
              maxHeight: "84vh",
              overflow: "hidden",
              padding: "22px 28px",
              background: "rgba(0,6,18,0.92)",
              border: "1px solid rgba(90,209,255,0.35)",
            }}
          >
            <div
              style={{
                fontSize: 12,
                letterSpacing: 6,
                color: "#5ad1ff",
                marginBottom: 14,
              }}
            >
              JOURNAL <span style={{ opacity: 0.5 }}>· J to close</span>
            </div>
            {logs.length === 0 && (
              <div style={{ opacity: 0.6, fontSize: 14 }}>
                No entries yet. Aim at a planet and hold F to scan it.
              </div>
            )}
            {logs.slice(-5).map((l) => (
              <div key={l.id} style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 14, letterSpacing: 3 }}>
                  {l.title}{" "}
                  <span
                    style={{ opacity: 0.5, fontSize: 11, letterSpacing: 1 }}
                  >
                    · {l.subtitle}
                  </span>
                </div>
                {l.lines.map((t, i) => (
                  <div
                    key={i}
                    style={{
                      fontSize: 13,
                      lineHeight: 1.55,
                      opacity: 0.85,
                      marginTop: 3,
                    }}
                  >
                    {t}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
