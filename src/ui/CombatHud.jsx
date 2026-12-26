import { useGame } from "../game/store";
import NavArrow from "./NavArrow";

export default function CombatHud() {
  const fight = useGame((s) => s.fight);
  const edge = useGame((s) => s.edge);
  const show = useGame(
    (s) =>
      s.phase === "playing" &&
      s.mode === "flight" &&
      !s.showJournal &&
      !s.showCosmo &&
      !s.showUpgrades,
  );
  if (!show || !fight) return null;
  const red = "#ff6a6a";
  const ring = fight.lock ? red : "rgba(159,227,255,0.7)";

  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "44.6%",
          width: 26,
          height: 26,
          margin: -13,
          border: `1px solid ${ring}`,
          borderRadius: "50%",
        }}
      />
      {fight.count > 0 && edge && (
        <div
          style={{
            position: "absolute",
            left: `${edge.x}%`,
            top: `${edge.y}%`,
            color: red,
            fontSize: 30,
            transform: `translate(-50%,-50%) rotate(${-edge.a}rad)`,
          }}
        >
          ➤
        </div>
      )}
      {fight.count > 0 && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "16%",
            transform: "translateX(-50%)",
            textAlign: "center",
            color: red,
            letterSpacing: 2,
          }}
        >
          <div style={{ fontSize: 22, transform: `rotate(${fight.angle}rad)` }}>
            <NavArrow size={28} />
          </div>
          <div style={{ fontSize: 13 }}>
            Hostile {fight.dist} m{fight.lock ? ", locked" : ""}
          </div>
          <div style={{ fontSize: 12, marginTop: 4, color: "#cfe8ff" }}>
            Left click lasers · Right click missile ({fight.missiles})
          </div>
        </div>
      )}
    </div>
  );
}
