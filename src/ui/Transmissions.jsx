import { useEffect, useState } from "react";
import { useGame } from "../game/store";
import { SPEAKERS } from "../game/lore";
import { typeTick } from "../game/audio";

function Typed({ text }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    let i = 0;
    const id = setInterval(() => {
      i++;
      setN(i);
      if (i % 2 === 0) typeTick();
      if (i >= text.length) clearInterval(id);
    }, 28);
    return () => clearInterval(id);
  }, [text]);
  return <>{text.slice(0, n)}</>;
}

export default function Transmissions() {
  const phase = useGame((s) => s.phase);
  const tx = useGame((s) => s.transmission);
  if (phase !== "playing" || !tx) return null;
  const sp = SPEAKERS[tx.speaker];

  return (
    <>
      <style>{`@keyframes flick{0%,90%,100%{opacity:1}92%{opacity:.3}94%{opacity:1}97%{opacity:.5}}`}</style>
      <div
        key={tx.id}
        style={{
          position: "fixed",
          left: "50%",
          bottom: 90,
          transform: "translateX(-50%)",
          width: "min(680px, 86vw)",
          padding: "14px 20px",
          background: "rgba(0,4,14,0.72)",
          borderLeft: `2px solid ${sp.color}`,
          pointerEvents: "none",
          animation: sp.glitch ? "flick 2.4s infinite" : "none",
        }}
      >
        <div
          style={{
            fontSize: 11,
            letterSpacing: 4,
            color: sp.color,
            marginBottom: 6,
          }}
        >
          {sp.label}
        </div>
        <div style={{ fontSize: 16, lineHeight: 1.6 }}>
          <Typed text={tx.text} />
        </div>
      </div>
    </>
  );
}
