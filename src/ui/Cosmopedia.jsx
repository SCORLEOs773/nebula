import { useEffect, useState } from "react";
import { useGame } from "../game/store";
import { COLLECTION, TIER_LABEL, TIER_COLOR, oneIn } from "../game/cosmopedia";
import { toggleBlip } from "../game/audio";

const TABS = [
  ["systems", "STAR SYSTEMS"],
  ["stars", "STARS"],
  ["planets", "PLANETS"],
  ["anomalies", "ANOMALIES"],
  ["life", "LIFE"],
];
const PER = 6;

export default function Cosmopedia() {
  const phase = useGame((s) => s.phase);
  const open = useGame((s) => s.showCosmo);
  const gameMode = useGame((s) => s.gameMode);
  const items = useGame((s) => s.cosmo.items);
  const [tab, setTab] = useState(0);
  const [page, setPage] = useState(0);
  const cat = TABS[tab][0];
  const mine = Object.values(items)
    .filter((e) => e.cat === cat)
    .sort((a, b) => b.tier - a.tier || b.at - a.at);
  const pages = 1 + Math.max(1, Math.ceil(mine.length / PER));

  // C opens it, 1 to 5 pick a section, comma and full stop turn pages
  useEffect(() => {
    const on = (e) => {
      if (e.repeat) return;
      const st = useGame.getState();
      if (st.phase !== "playing" || st.gameMode !== "adventure") return;
      if (
        e.code === "KeyC" &&
        (st.mode === "flight" || st.mode === "surface")
      ) {
        toggleBlip();
        useGame.setState({ showCosmo: !st.showCosmo });
        return;
      }
      if (!st.showCosmo) return;
      const n = parseInt(e.code.replace("Digit", ""), 10);
      if (n >= 1 && n <= 5) {
        setTab(n - 1);
        setPage(0);
      }
      if (e.code === "Comma") setPage((p) => Math.max(0, p - 1));
      if (e.code === "Period") setPage((p) => p + 1);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  if (phase !== "playing" || !open || gameMode !== "adventure") return null;

  const found = new Set();
  mine.forEach((e) => e.slots.forEach((k) => found.add(k)));
  const slots = COLLECTION[cat];
  const done = slots.filter((s) => found.has(s.key)).length;
  const p = Math.min(page, pages - 1);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(0,2,8,0.75)",
        pointerEvents: "none",
        zIndex: 40,
      }}
    >
      <div
        style={{
          width: "min(760px, 94vw)",
          minHeight: 430,
          padding: "22px 28px",
          background: "rgba(0,6,18,0.95)",
          border: "1px solid rgba(90,209,255,0.35)",
        }}
      >
        <div style={{ fontSize: 12, letterSpacing: 7, color: "#5ad1ff" }}>
          COSMOPEDIA{" "}
          <span style={{ opacity: 0.5, letterSpacing: 2 }}>
            · {Object.keys(items).length} entries · C closes
          </span>
        </div>
        <div
          style={{
            display: "flex",
            gap: 6,
            margin: "14px 0 16px",
            flexWrap: "wrap",
          }}
        >
          {TABS.map(([k, label], i) => (
            <div
              key={k}
              style={{
                padding: "6px 12px",
                fontSize: 11,
                letterSpacing: 3,
                border: `1px solid ${i === tab ? "#5ad1ff" : "rgba(207,232,255,0.15)"}`,
                color: i === tab ? "#5ad1ff" : "#cfe8ff",
                opacity: i === tab ? 1 : 0.55,
              }}
            >
              {i + 1} · {label}
            </div>
          ))}
        </div>
        <div
          style={{
            fontSize: 11,
            letterSpacing: 3,
            opacity: 0.6,
            marginBottom: 12,
          }}
        >
          {TABS[tab][1]} · {done}/{slots.length} KINDS FOUND · PAGE {p + 1}/
          {pages} · , AND . TURN PAGES
        </div>

        {p === 0 ? (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(215px, 1fr))",
              gap: 8,
            }}
          >
            {slots.map((s) => {
              const has = found.has(s.key);
              return (
                <div
                  key={s.key}
                  style={{
                    padding: "8px 10px",
                    border: `1px solid ${has ? TIER_COLOR[s.tier] : "rgba(207,232,255,0.12)"}`,
                    opacity: has ? 1 : 0.55,
                  }}
                >
                  <div style={{ fontSize: 12, letterSpacing: 2 }}>
                    {has ? s.label : "???"}
                  </div>
                  <div
                    style={{
                      fontSize: 10,
                      letterSpacing: 2,
                      marginTop: 3,
                      color: TIER_COLOR[s.tier],
                    }}
                  >
                    {TIER_LABEL[s.tier]} · 1 IN {oneIn(s.p)}
                  </div>
                </div>
              );
            })}
          </div>
        ) : mine.length === 0 ? (
          <div style={{ opacity: 0.6, fontSize: 14 }}>
            Nothing recorded here yet. Scan it, find it, or fly to it.
          </div>
        ) : (
          mine.slice((p - 1) * PER, p * PER).map((e) => (
            <div
              key={e.id}
              style={{
                marginBottom: 12,
                paddingLeft: 12,
                borderLeft: `2px solid ${TIER_COLOR[e.tier]}`,
              }}
            >
              <div style={{ fontSize: 14, letterSpacing: 3 }}>
                {e.name.toUpperCase()}{" "}
                <span
                  style={{
                    fontSize: 10,
                    letterSpacing: 3,
                    color: TIER_COLOR[e.tier],
                  }}
                >
                  · {TIER_LABEL[e.tier]} · 1 IN {oneIn(e.p)}
                </span>
              </div>
              <div style={{ fontSize: 11, opacity: 0.6, marginTop: 2 }}>
                {e.sub}
              </div>
              <div style={{ fontSize: 12, opacity: 0.85, marginTop: 3 }}>
                {e.reason}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
