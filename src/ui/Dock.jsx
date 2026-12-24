import { useEffect, useState } from "react";
import { useGame } from "../game/store";
import { ACHIEVEMENT_COUNT } from "../game/achievements";
import { RESOURCES } from "../game/upgrades";
import { openPanel } from "./DataDeck";
import "./deck.css";

export default function Dock() {
  const s = useGame();
  const [seen, setSeen] = useState(null);
  useEffect(() => {
    if (s.showJournal || seen === null) setSeen(s.logs.length);
  }, [s.showJournal, s.phase]);
  if (s.phase !== "playing" || !s.playerName) return null;
  const fresh = Math.max(0, s.logs.length - (seen ?? s.logs.length));
  const walking = s.mode === "surface";
  const ship = walking || s.mode === "flight";

  return (
    <>
      <div
        className="glass"
        style={{
          position: "fixed",
          top: 16,
          right: 24,
          padding: "9px 20px",
          display: "flex",
          gap: 20,
          fontSize: 14,
          letterSpacing: 2,
        }}
      >
        {Object.keys(RESOURCES).map((k) => (
          <span key={k} style={{ color: RESOURCES[k].color }}>
            ◆ {RESOURCES[k].label} {s.resources[k]}
          </span>
        ))}
      </div>
      <div
        style={{ position: "fixed", right: 24, bottom: 20, textAlign: "right" }}
      >
        <div
          style={{
            display: "flex",
            gap: 6,
            justifyContent: "flex-end",
            marginBottom: 8,
          }}
        >
          <button className="btn" onClick={() => openPanel("showJournal")}>
            Journal (J)
            {fresh > 0 && <b style={{ color: "#ffb347" }}> +{fresh}</b>}
          </button>
          {s.gameMode === "adventure" && ship && (
            <button className="btn" onClick={() => openPanel("showContracts")}>
              Contracts
            </button>
          )}
          {s.gameMode === "adventure" && ship && (
            <button className="btn" onClick={() => openPanel("showCosmo")}>
              Cosmopedia (C)
            </button>
          )}
          {ship && (
            <button className="btn" onClick={() => openPanel("showUpgrades")}>
              Ship (U)
            </button>
          )}
        </div>
        <div
          className="glass"
          style={{
            display: "inline-flex",
            gap: 12,
            alignItems: "center",
            padding: "8px 16px",
          }}
        >
          <div>
            <div style={{ fontSize: 15, letterSpacing: 2 }}>{s.playerName}</div>
            <div style={{ fontSize: 11, color: "#ffb347" }}>
              ★ {Object.keys(s.achievements).length}/{ACHIEVEMENT_COUNT}{" "}
              achievements
            </div>
          </div>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: "50%",
              border: "2px solid #5ad1ff",
              display: "grid",
              placeItems: "center",
            }}
          >
            {s.playerName.trim()[0]?.toUpperCase()}
          </div>
        </div>
      </div>
    </>
  );
}
