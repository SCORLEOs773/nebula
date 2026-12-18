import { useEffect } from "react";
import { useGame, buyUpgrade } from "../game/store";
import { ENGINE, SCANNER, COSTS, RESOURCES } from "../game/upgrades";
import { DERELICTS } from "../game/lore";
import { toggleBlip } from "../game/audio";
import { formatSpeed, formatDistance } from "../game/units";

function Cost({ cost, res }) {
  return (
    <span>
      {Object.keys(cost).map((k) => (
        <span
          key={k}
          style={{
            marginRight: 12,
            color: res[k] >= cost[k] ? RESOURCES[k].color : "#ff7a6a",
          }}
        >
          {RESOURCES[k].label} {cost[k]}
        </span>
      ))}
    </span>
  );
}

function Row({ k, title, lines, cost, res, state }) {
  return (
    <div
      style={{
        margin: "12px 0",
        padding: "12px 16px",
        border: "1px solid rgba(207,232,255,0.2)",
      }}
    >
      <div style={{ fontSize: 14, letterSpacing: 3 }}>
        <span style={{ color: "#ffb347" }}>[{k}]</span> {title}
        {state && (
          <span
            style={{
              marginLeft: 12,
              fontSize: 11,
              color: "#9fe3b0",
              letterSpacing: 3,
            }}
          >
            {state}
          </span>
        )}
      </div>
      {lines.map((l, i) => (
        <div key={i} style={{ fontSize: 12, opacity: 0.7, marginTop: 4 }}>
          {l}
        </div>
      ))}
      {cost && (
        <div style={{ fontSize: 12, letterSpacing: 2, marginTop: 8 }}>
          <Cost cost={cost} res={res} />
        </div>
      )}
    </div>
  );
}

export default function ShipSystems() {
  const phase = useGame((s) => s.phase);
  const show = useGame((s) => s.showUpgrades);
  const res = useGame((s) => s.resources);
  const up = useGame((s) => s.upgrades);
  const salvaged = useGame((s) => s.salvaged);

  useEffect(() => {
    const on = (e) => {
      if (e.repeat) return;
      const st = useGame.getState();
      if (st.phase !== "playing") return;
      if (
        e.code === "KeyU" &&
        (st.mode === "flight" || st.mode === "surface")
      ) {
        toggleBlip();
        useGame.setState({ showUpgrades: !st.showUpgrades });
      }
      if (!st.showUpgrades) return;
      if (e.code === "Digit1") buyUpgrade("engine");
      if (e.code === "Digit2") buyUpgrade("scanner");
      if (e.code === "Digit3") buyUpgrade("jump");
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  if (phase !== "playing" || !show) return null;

  const e = up.engine;
  const s = up.scanner;
  const cores = Object.keys(salvaged).length;

  return (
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
          width: "min(620px, 92vw)",
          padding: "22px 28px",
          background: "rgba(0,6,18,0.94)",
          border: "1px solid rgba(90,209,255,0.35)",
        }}
      >
        <div style={{ fontSize: 12, letterSpacing: 6, color: "#5ad1ff" }}>
          SHIP SYSTEMS <span style={{ opacity: 0.5 }}>· U closes</span>
        </div>
        <div style={{ fontSize: 13, letterSpacing: 3, margin: "12px 0 6px" }}>
          {Object.keys(RESOURCES).map((k) => (
            <span
              key={k}
              style={{ marginRight: 20, color: RESOURCES[k].color }}
            >
              {RESOURCES[k].label} {res[k]}
            </span>
          ))}
        </div>

        <Row
          k="1"
          title={`ENGINE ${ENGINE[e].name}`}
          state={e >= ENGINE.length - 1 ? "MAXED" : ""}
          lines={[
            `Cruise ${formatSpeed(ENGINE[e].max)} · boost ${formatSpeed(ENGINE[e].boost)}`,
            ...(e < ENGINE.length - 1
              ? [
                  `Next: ${ENGINE[e + 1].name} · ${formatSpeed(ENGINE[e + 1].max)} / ${formatSpeed(ENGINE[e + 1].boost)}`,
                ]
              : []),
          ]}
          cost={e < ENGINE.length - 1 ? COSTS.engine[e] : null}
          res={res}
        />
        <Row
          k="2"
          title={`SCANNER ${SCANNER[s].name}`}
          state={s >= SCANNER.length - 1 ? "MAXED" : ""}
          lines={[
            `Range ${formatDistance(SCANNER[s].range)} · scan time ${SCANNER[s].time} s`,
            ...(s < SCANNER.length - 1
              ? [
                  `Next: ${SCANNER[s + 1].name} · ${formatDistance(SCANNER[s + 1].range)} · ${SCANNER[s + 1].time} s`,
                ]
              : []),
            ...(s === 0 ? ["Mk II also resolves distant anomalies."] : []),
          ]}
          cost={s < SCANNER.length - 1 ? COSTS.scanner[s] : null}
          res={res}
        />
        <Row
          k="3"
          title="JUMP CORE"
          state={up.jump ? "INSTALLED" : ""}
          lines={[
            `Authority navigation cores ${cores}/${DERELICTS.length}${s === 0 && cores === 0 ? " · find them with Scanner Mk II" : ""}`,
            "Drives a jump between star systems.",
          ]}
          cost={up.jump ? null : COSTS.jump}
          res={res}
        />
        <div
          style={{
            marginTop: 10,
            fontSize: 11,
            letterSpacing: 3,
            opacity: 0.45,
          }}
        >
          PRESS 1 · 2 · 3 TO INSTALL
        </div>
      </div>
    </div>
  );
}
