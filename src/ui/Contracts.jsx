// DRIFT side quests: three at a time. Progress is read from what the game already records.
import { useEffect } from "react";
import { useGame, playTransmissions, unlock } from "../game/store";
import { CONTRACT_TEXT, contractDoneTransmissions } from "../game/lore";
import { pickupChime } from "../game/audio";
import { saveGame } from "../game/save";

const keys = (o) => Object.keys(o || {});
const cosmo = (s, cat) =>
  Object.values(s.cosmo.items).filter((e) => e.cat === cat).length;

// type: how to count it, how many to ask for (min, max), credits per one
const TYPES = {
  scan: { count: (s) => keys(s.scanned).length, need: [2, 4], pay: 30 },
  life: { count: (s) => cosmo(s, "life"), need: [1, 3], pay: 60 },
  mine: { count: (s) => keys(s.nodes).length, need: [5, 10], pay: 12 },
  structure: {
    count: (s) => keys(s.finds).filter((k) => /-s\d+$/.test(k)).length,
    need: [1, 2],
    pay: 90,
  },
  artifact: {
    count: (s) => keys(s.finds).filter((k) => k.startsWith("art-")).length,
    need: [1, 1],
    pay: 200,
  },
  jump: { count: (s) => keys(s.visited).length, need: [1, 3], pay: 70 },
  raider: { count: (s) => s.kills || 0, need: [1, 1], pay: 250 },
};

function make(s, taken) {
  const pool = keys(TYPES).filter(
    (t) => !taken.includes(t) && (t !== "raider" || s.settings.hostiles),
  );
  const type = pool[Math.floor(Math.random() * pool.length)];
  const [a, b] = TYPES[type].need;
  const need = a + Math.floor(Math.random() * (b - a + 1));
  return {
    id: `${type}-${Date.now()}-${Math.floor(Math.random() * 1e4)}`,
    type,
    need,
    base: TYPES[type].count(s),
    reward: need * TYPES[type].pay,
  };
}
const progress = (s, c) =>
  Math.max(0, Math.min(c.need, TYPES[c.type].count(s) - c.base));

// keeps three contracts open and pays out finished ones
function update() {
  const s = useGame.getState();
  if (s.phase !== "playing" || s.gameMode !== "adventure" || !s.playerName)
    return;
  const list = [...(s.contracts || [])];
  const done = list.findIndex((c) => progress(s, c) >= c.need);
  if (done >= 0) {
    const [c] = list.splice(done, 1);
    list.push(make(s, [...list.map((x) => x.type), c.type]));
    useGame.setState({ contracts: list, credits: (s.credits || 0) + c.reward });
    pickupChime();
    unlock("first_contract");
    playTransmissions(contractDoneTransmissions(c.reward), 400);
    saveGame();
  } else if (list.length < 3) {
    list.push(
      make(
        s,
        list.map((x) => x.type),
      ),
    );
    useGame.setState({ contracts: list });
  }
}

export function ContractTracker() {
  const s = useGame();
  useEffect(() => {
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);
  if (
    s.phase !== "playing" ||
    s.gameMode !== "adventure" ||
    !["flight", "surface"].includes(s.mode)
  )
    return null;
  return (
    <div
      style={{
        position: "fixed",
        left: 24,
        top: "42%",
        width: 210,
        pointerEvents: "none",
        fontSize: 12,
      }}
    >
      {(s.contracts || []).map((c) => (
        <div
          key={c.id}
          style={{
            marginBottom: 8,
            paddingLeft: 8,
            borderLeft: "2px solid #ffb347",
          }}
        >
          <div>{CONTRACT_TEXT[c.type](c.need)}</div>
          <div style={{ opacity: 0.6 }}>
            {progress(s, c)}/{c.need}
          </div>
        </div>
      ))}
    </div>
  );
}

export function ContractList() {
  const s = useGame();
  const replace = (c) => {
    const rest = s.contracts.filter((x) => x.id !== c.id);
    useGame.setState({
      contracts: [...rest, make(s, [...rest.map((x) => x.type), c.type])],
    });
    saveGame();
  };
  return (
    <>
      <div style={{ color: "#ffb347", marginBottom: 10 }}>
        {s.credits || 0} credits
      </div>
      {(s.contracts || []).map((c) => (
        <div className="card" key={c.id}>
          <div>{CONTRACT_TEXT[c.type](c.need)}</div>
          <div className="dim">
            Progress {progress(s, c)}/{c.need} · pays {c.reward} credits
          </div>
          <div
            style={{
              height: 4,
              margin: "8px 0",
              background: "rgba(90,209,255,.18)",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${(progress(s, c) / c.need) * 100}%`,
                background: "#ffb347",
              }}
            />
          </div>
          <button className="btn" onClick={() => replace(c)}>
            Swap for another
          </button>
        </div>
      ))}
    </>
  );
}
