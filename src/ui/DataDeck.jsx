import { useEffect, useState } from "react";
import { useGame, buyUpgrade } from "../game/store";
import { ENGINE, SCANNER, COSTS, RESOURCES } from "../game/upgrades";
import { COLLECTION, TIER_LABEL, TIER_COLOR, oneIn } from "../game/cosmopedia";
import { DERELICTS } from "../game/lore";
import { formatSpeed, formatDistance } from "../game/units";
import { toggleBlip } from "../game/audio";
import { requestMouseCapture } from "../game/input";
import "./deck.css";
import { ArtifactGrid } from "../game/Artifacts";
import { Shop } from "../game/Station";
import { ContractList } from "./Contracts";

const FLAGS = [
  "showJournal",
  "showCosmo",
  "showUpgrades",
  "showStation",
  "showContracts",
];
const CLOSED = {
  showJournal: false,
  showCosmo: false,
  showUpgrades: false,
  showStation: false,
  showContracts: false,
};
const CATS = ["systems", "stars", "planets", "anomalies", "life", "artifacts"];

export const openPanel = (flag) => {
  toggleBlip();
  useGame.setState({ ...CLOSED, [flag]: true });
};
const close = () => useGame.setState(CLOSED);

function Journal() {
  const logs = useGame((s) => s.logs);
  if (!logs.length)
    return (
      <div className="dim">
        No entries yet. Aim at a planet and hold F to scan it.
      </div>
    );
  return [...logs].reverse().map((l) => (
    <div className="card" key={l.id}>
      <div style={{ letterSpacing: 2 }}>{l.title}</div>
      <div className="dim">{l.subtitle}</div>
      {l.lines.map((t, i) => (
        <div key={i} style={{ fontSize: 13, lineHeight: 1.55, marginTop: 6 }}>
          {t}
        </div>
      ))}
    </div>
  ));
}

function Cosmos() {
  const items = useGame((s) => s.cosmo.items);
  const [cat, setCat] = useState("systems");
  const mine = Object.values(items)
    .filter((e) => e.cat === cat)
    .sort((a, b) => b.tier - a.tier || b.at - a.at);
  const found = new Set(mine.flatMap((e) => e.slots));
  const slots = COLLECTION[cat] || [];
  {
    slots.length > 0 &&
      `${slots.filter((s) => found.has(s.key)).length} of ${slots.length} kinds found`;
  }
  return (
    <>
      <div
        style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}
      >
        {CATS.map((c) => (
          <button
            key={c}
            className={"btn" + (c === cat ? " on" : "")}
            onClick={() => setCat(c)}
          >
            {c[0].toUpperCase() + c.slice(1)}
          </button>
        ))}
      </div>
      <div className="dim" style={{ marginBottom: 8 }}>
        {slots.filter((s) => found.has(s.key)).length} of {slots.length} kinds
        found
      </div>
      {cat === "artifacts" && <ArtifactGrid />}
      <div className="grid">
        {slots.map((s) => (
          <div
            key={s.key}
            className="card"
            style={{
              margin: 0,
              borderColor: TIER_COLOR[s.tier],
              opacity: found.has(s.key) ? 1 : 0.45,
            }}
          >
            <div style={{ fontSize: 13 }}>
              {found.has(s.key) ? s.label : "???"}
            </div>
            <div className="dim" style={{ color: TIER_COLOR[s.tier] }}>
              {TIER_LABEL[s.tier]}, 1 in {oneIn(s.p)}
            </div>
          </div>
        ))}
      </div>
      {mine.map((e) => (
        <div
          className="card"
          key={e.id}
          style={{ borderColor: TIER_COLOR[e.tier] }}
        >
          <div>{e.name}</div>
          <div className="dim">{e.sub}</div>
          <div className="dim">{e.reason}</div>
        </div>
      ))}
    </>
  );
}

function Ship() {
  const res = useGame((s) => s.resources);
  const up = useGame((s) => s.upgrades);
  const cores = useGame((s) => Object.keys(s.salvaged).length);
  const e = up.engine;
  const s = up.scanner;
  const nextE = ENGINE[e + 1];
  const nextS = SCANNER[s + 1];
  const rows = [
    [
      "engine",
      `Engine ${ENGINE[e].name}`,
      `Cruise ${formatSpeed(ENGINE[e].max)}, boost ${formatSpeed(ENGINE[e].boost)}`,
      nextE && COSTS.engine[e],
      "Maxed",
    ],
    [
      "scanner",
      `Scanner ${SCANNER[s].name}`,
      `Range ${formatDistance(SCANNER[s].range)}, scan time ${SCANNER[s].time} s`,
      nextS && COSTS.scanner[s],
      "Maxed",
    ],
    [
      "jump",
      "Jump core",
      `Authority navigation cores ${cores}/${DERELICTS.length}${s === 0 && !cores ? ". Find them with Scanner Mk II." : ""}`,
      !up.jump && COSTS.jump,
      "Installed",
    ],
  ];
  return rows.map(([kind, title, text, cost, done]) => (
    <div className="card" key={kind}>
      <div style={{ letterSpacing: 2 }}>{title}</div>
      <div className="dim">{text}</div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginTop: 8,
        }}
      >
        <span style={{ fontSize: 12 }}>
          {cost &&
            Object.keys(cost).map((k) => (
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
        <button
          className="btn"
          disabled={!cost}
          onClick={() => buyUpgrade(kind)}
        >
          {cost ? "Install" : done}
        </button>
      </div>
    </div>
  ));
}

export default function DataDeck() {
  const s = useGame();
  const open = FLAGS.find((f) => s[f]);

  // free the cursor while a panel is open, take it back when it closes
  useEffect(
    () =>
      useGame.subscribe((n, p) => {
        const now = FLAGS.filter((f) => n[f]);
        const before = FLAGS.some((f) => p[f]);
        if (now.length > 1) {
          const newest = now.find((f) => !p[f]);
          useGame.setState({ ...CLOSED, [newest]: true });
        } else if (now.length && !before) document.exitPointerLock();
        else if (!now.length && before && n.phase === "playing")
          requestMouseCapture();
      }),
    [],
  );

  useEffect(() => {
    const key = (e) => {
      const st = useGame.getState();
      if (e.repeat || st.phase !== "playing") return;
      const isOpen = FLAGS.some((f) => st[f]);
      const ship = st.mode === "flight" || st.mode === "surface";
      if (e.code === "Tab") {
        e.preventDefault();
        isOpen ? close() : openPanel("showJournal");
      }
      if (e.code === "Escape" && isOpen) close();
      if (e.code === "KeyC" && ship && st.gameMode === "adventure")
        st.showCosmo ? close() : openPanel("showCosmo");
      if (e.code === "KeyU" && ship)
        st.showUpgrades ? close() : openPanel("showUpgrades");
    };
    // clicking the game view takes the mouse back
    const click = (e) => {
      const st = useGame.getState();
      if (
        e.target.tagName === "CANVAS" &&
        st.phase === "playing" &&
        !FLAGS.some((f) => st[f])
      )
        requestMouseCapture();
    };
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", click);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", click);
    };
  }, []);

  if (s.phase !== "playing" || !open) return null;
  const ship = s.mode === "flight" || s.mode === "surface";
  const tabs = [
    ["showJournal", "Journal", true],
    ["showCosmo", "Cosmopedia", ship && s.gameMode === "adventure"],
    ["showUpgrades", "Ship systems", ship],
    ["showStation", "Trading station", open === "showStation"],
    ["showContracts", "Contracts", ship && s.gameMode === "adventure"],
  ];
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        display: "grid",
        placeItems: "center",
        background: "rgba(0,2,8,.6)",
        zIndex: 40,
      }}
    >
      <div
        className="glass"
        style={{
          width: "min(760px,94vw)",
          height: "min(600px,88vh)",
          display: "flex",
          flexDirection: "column",
          padding: 20,
        }}
      >
        <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
          {tabs
            .filter((t) => t[2])
            .map(([f, label]) => (
              <button
                key={f}
                className={"btn" + (f === open ? " on" : "")}
                onClick={() => openPanel(f)}
              >
                {label}
              </button>
            ))}
          <button
            className="btn"
            style={{ marginLeft: "auto" }}
            onClick={close}
          >
            Close ✕
          </button>
        </div>
        <div style={{ overflowY: "auto", flex: 1, paddingRight: 6 }}>
          {open === "showContracts" ? (
            <ContractList />
          ) : open === "showStation" ? (
            <Shop />
          ) : open === "showJournal" ? (
            <Journal />
          ) : open === "showCosmo" ? (
            <Cosmos />
          ) : (
            <Ship />
          )}
        </div>
      </div>
    </div>
  );
}
