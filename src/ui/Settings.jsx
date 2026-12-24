import { useEffect } from "react";
import { useGame, setSetting } from "../game/store";
import { uiClick, uiHover } from "../game/audio";

const panel = {
  width: "min(520px, 92vw)",
  padding: "26px 32px",
  background: "rgba(0,6,18,0.96)",
  border: "1px solid rgba(90,209,255,0.35)",
};

function Row({ title, hint, children }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 20,
        padding: "12px 0",
        borderBottom: "1px solid rgba(207,232,255,0.08)",
      }}
    >
      <div>
        <div style={{ fontSize: 13, letterSpacing: 3 }}>{title}</div>
        {hint && (
          <div style={{ fontSize: 11, opacity: 0.5, marginTop: 4 }}>{hint}</div>
        )}
      </div>
      {children}
    </div>
  );
}

function Toggle({ on, onChange }) {
  return (
    <button
      onClick={() => {
        uiClick();
        onChange(!on);
      }}
      onMouseEnter={uiHover}
      style={{
        minWidth: 70,
        padding: "8px 14px",
        background: on ? "rgba(159,227,176,0.15)" : "transparent",
        color: on ? "#9fe3b0" : "#cfe8ff",
        border: `1px solid ${on ? "#9fe3b0" : "rgba(90,209,255,0.35)"}`,
        letterSpacing: 3,
        fontSize: 12,
        cursor: "pointer",
      }}
    >
      {on ? "ON" : "OFF"}
    </button>
  );
}

function Slider({ value, min, max, step, onChange, show }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{ width: 170, accentColor: "#5ad1ff" }}
      />
      <span style={{ width: 48, textAlign: "right", fontSize: 12 }}>
        {show(value)}
      </span>
    </div>
  );
}

export default function Settings() {
  const open = useGame((s) => s.showSettings);
  const st = useGame((s) => s.settings);

  const close = () => useGame.setState({ showSettings: false });

  // Esc closes. Enter is swallowed so it cannot resume the game from behind this panel.
  useEffect(() => {
    if (!open) return;
    const on = (e) => {
      if (e.code === "Escape") {
        e.stopPropagation();
        close();
      }
      if (e.code === "Enter") e.stopPropagation();
    };
    window.addEventListener("keydown", on, true);
    return () => window.removeEventListener("keydown", on, true);
  }, [open]);

  if (!open) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(0,3,10,0.78)",
        backdropFilter: "blur(6px)",
      }}
    >
      <div style={panel}>
        <div style={{ fontSize: 12, letterSpacing: 8, color: "#5ad1ff" }}>
          SETTINGS
        </div>

        <Row title="SOUND" hint="Switch every sound and the engine hum off">
          <Toggle on={!st.muted} onChange={(on) => setSetting("muted", !on)} />
        </Row>
        <Row title="MASTER VOLUME">
          <Slider
            value={st.volume}
            min={0}
            max={1}
            step={0.05}
            onChange={(v) => setSetting("volume", v)}
            show={(v) => `${Math.round(v * 100)}%`}
          />
        </Row>
        <Row
          title="STELLAR HAZARDS"
          hint="Heat damage when you fly too close to a star"
        >
          <Toggle on={st.hazards} onChange={(v) => setSetting("hazards", v)} />
        </Row>
        <Row title="SHIP VOICE" hint="Spoken warnings and reports">
          <Toggle
            on={st.voice !== false}
            onChange={(v) => setSetting("voice", v)}
          />
        </Row>
        <Row title="HOSTILE SHIPS" hint="Rare raiders in DRIFT">
          <Toggle
            on={st.hostiles}
            onChange={(v) => setSetting("hostiles", v)}
          />
        </Row>
        <Row title="MOUSE SENSITIVITY" hint="Flight controls">
          <Slider
            value={st.mouseSens}
            min={0.4}
            max={2}
            step={0.1}
            onChange={(v) => setSetting("mouseSens", v)}
            show={(v) => `${v.toFixed(1)}x`}
          />
        </Row>
        <Row title="INVERT MOUSE Y" hint="Mouse up pitches the nose down">
          <Toggle on={st.invertY} onChange={(v) => setSetting("invertY", v)} />
        </Row>

        <button
          onClick={() => {
            uiClick();
            close();
          }}
          onMouseEnter={uiHover}
          style={{
            marginTop: 22,
            padding: "12px 30px",
            background: "transparent",
            color: "#cfe8ff",
            border: "1px solid rgba(90,209,255,0.7)",
            letterSpacing: 5,
            fontSize: 13,
            cursor: "pointer",
          }}
        >
          CLOSE
        </button>
        <div
          style={{
            marginTop: 12,
            fontSize: 11,
            opacity: 0.4,
            letterSpacing: 2,
          }}
        >
          SETTINGS ARE KEPT FOR EVERY SAVE · ESC CLOSES
        </div>
      </div>
    </div>
  );
}
