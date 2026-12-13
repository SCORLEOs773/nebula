import { useEffect } from "react";
import { useGame } from "../game/store";

export default function Toast() {
  const phase = useGame((s) => s.phase);
  const toasts = useGame((s) => s.toasts);
  const t = toasts[0];

  useEffect(() => {
    if (!t || phase !== "playing") return;
    const id = setTimeout(() => {
      useGame.setState((s) => ({
        toasts: s.toasts.filter((x) => x.id !== t.id),
      }));
    }, 5200);
    return () => clearTimeout(id);
  }, [t?.id, phase]);

  if (phase !== "playing" || !t) return null;

  return (
    <>
      <style>{`@keyframes toastin{from{opacity:0;transform:translate(-50%,-14px)}to{opacity:1;transform:translate(-50%,0)}}`}</style>
      <div
        key={t.id}
        style={{
          position: "fixed",
          top: 28,
          left: "50%",
          transform: "translateX(-50%)",
          padding: "12px 28px",
          textAlign: "center",
          background: "rgba(14,10,0,0.82)",
          border: "1px solid #ffb347",
          boxShadow: "0 0 30px rgba(255,179,71,0.3)",
          pointerEvents: "none",
          animation: "toastin 0.6s ease",
        }}
      >
        <div style={{ fontSize: 10, letterSpacing: 6, color: "#ffb347" }}>
          ★ ACHIEVEMENT
        </div>
        <div style={{ fontSize: 18, letterSpacing: 5, margin: "6px 0 2px" }}>
          {t.title}
        </div>
        <div style={{ fontSize: 12, opacity: 0.7 }}>{t.text}</div>
      </div>
    </>
  );
}
