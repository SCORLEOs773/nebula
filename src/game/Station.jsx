// Trading stations in DRIFT: the floating station, and the shop you see when docked.
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { useGame, playTransmissions, unlock } from "./store";
import { SYSTEM } from "./systemGen";
import { ARTIFACTS, stationTransmissions } from "./lore";
import { TIER_LABEL, TIER_COLOR } from "./cosmopedia";
import { mulberry32 } from "./rng";
import { pickupChime } from "./audio";
import { saveGame } from "./save";

const STATION_CHANCE = 0.5; // per star system
const DOCK = 120;
const SELL = [20, 50, 140, 400, 1500]; // credits by rarity
const MISSILE_PRICE = 40;
const GEAR = [
  ["hull", "Hull plating", "15% less damage per level"],
  [
    "shield",
    "Shield",
    "Absorbs 10 damage per level in a fight, then recharges",
  ],
  ["jet", "Jetpack tank", "4 more seconds of flight per level"],
];
const COST = [
  { ferrite: 40, lumen: 30 },
  { ferrite: 80, lumen: 60 },
  { ferrite: 150, lumen: 120 },
];

function Dock({ seed }) {
  const ring = useRef();
  const label = useRef();
  const armed = useRef(true);
  const pos = useMemo(() => {
    const rand = mulberry32(seed + 777);
    if (rand() >= STATION_CHANCE || !SYSTEM.planets.length) return null;
    const p = SYSTEM.planets[Math.floor(rand() * SYSTEM.planets.length)];
    const r = (p.orbit || 1500) * 1.15;
    const a = rand() * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * r, 90, Math.sin(a) * r);
  }, [seed]);

  useFrame(({ camera }, dt) => {
    const S = useGame.getState();
    if (!pos || S.phase !== "playing") return;
    ring.current.rotation.z += dt * 0.15;
    const d = camera.position.distanceTo(pos);
    if (label.current)
      label.current.textContent = `⬡ Trading station · ${Math.round(d)} m`;
    if (d > DOCK * 2) armed.current = true;
    if (d < DOCK && armed.current && !S.fight?.count) {
      armed.current = false;
      useGame.setState({
        showJournal: false,
        showCosmo: false,
        showUpgrades: false,
        showStation: true,
      });
      playTransmissions(stationTransmissions(), 100);
    }
  });

  if (!pos) return null;
  return (
    <group position={pos}>
      <group ref={ring}>
        <mesh>
          <torusGeometry args={[34, 4, 8, 40]} />
          <meshStandardMaterial
            color="#9aa8b8"
            metalness={0.7}
            roughness={0.4}
            flatShading
          />
        </mesh>
        {[0, Math.PI / 2].map((a) => (
          <mesh key={a} rotation={[0, 0, a]}>
            <boxGeometry args={[68, 2.5, 2.5]} />
            <meshStandardMaterial color="#59616c" metalness={0.7} />
          </mesh>
        ))}
      </group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[9, 9, 26, 10]} />
        <meshStandardMaterial color="#c7d0da" metalness={0.6} flatShading />
      </mesh>
      <mesh position={[0, 0, 14]}>
        <sphereGeometry args={[3, 12, 10]} />
        <meshBasicMaterial color="#ffb347" toneMapped={false} />
      </mesh>
      <Html
        center
        position={[0, 50, 0]}
        zIndexRange={[0, 0]}
        style={{ pointerEvents: "none" }}
      >
        <div
          ref={label}
          style={{
            whiteSpace: "nowrap",
            fontSize: 12,
            letterSpacing: 2,
            color: "#ffb347",
          }}
        />
      </Html>
    </group>
  );
}

export function SpaceStation() {
  const seed = useGame((s) => s.systemSeed);
  const show = useGame(
    (s) => s.gameMode === "adventure" && s.mode === "flight",
  );
  return show ? <Dock key={seed} seed={seed} /> : null;
}

function trade(patch) {
  useGame.setState(patch);
  pickupChime();
  unlock("first_trade");
  saveGame();
}

function Line({ title, note, color, button, disabled, onClick }) {
  return (
    <div
      className="card"
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
        borderColor: color,
      }}
    >
      <div>
        <div>{title}</div>
        <div className="dim">{note}</div>
      </div>
      <button className="btn" disabled={disabled} onClick={onClick}>
        {button}
      </button>
    </div>
  );
}

export function Shop() {
  const s = useGame();
  const credits = s.credits || 0;
  const owned = s.artifacts || {};
  const gear = s.gear || {};
  const rand = mulberry32(s.systemSeed + 888);
  const forSale = ARTIFACTS.filter((a) => a.tier < 4);
  const stock =
    rand() < 0.5 ? forSale[Math.floor(rand() * forSale.length)] : null;
  const stockKey = "shop-" + s.systemSeed;
  const repair = Math.ceil((100 - s.hull) / 2);
  const mine = ARTIFACTS.filter((a) => owned[a.id] > 0);

  return (
    <>
      <div style={{ color: "#ffb347", fontSize: 18, marginBottom: 12 }}>
        {credits} credits
      </div>
      <Line
        title="Repair hull"
        note={`Hull at ${s.hull}%`}
        button={`${repair} cr`}
        disabled={!repair || credits < repair}
        onClick={() => trade({ hull: 100, credits: credits - repair })}
      />
      <Line
        title="Restock missiles"
        note="Fills your rack"
        button={`${MISSILE_PRICE} cr`}
        disabled={credits < MISSILE_PRICE}
        onClick={() =>
          trade({ resupply: true, credits: credits - MISSILE_PRICE })
        }
      />
      {stock && !s.finds[stockKey] && (
        <Line
          title={`For sale: ${stock.name}`}
          note={`${TIER_LABEL[stock.tier]} artifact`}
          color={TIER_COLOR[stock.tier]}
          button={`${SELL[stock.tier] * 3} cr`}
          disabled={credits < SELL[stock.tier] * 3}
          onClick={() =>
            trade({
              credits: credits - SELL[stock.tier] * 3,
              finds: { ...s.finds, [stockKey]: true },
              artifacts: { ...owned, [stock.id]: (owned[stock.id] || 0) + 1 },
            })
          }
        />
      )}
      <h4>Upgrades</h4>
      {GEAR.map(([k, name, note]) => {
        const lvl = gear[k] || 0;
        const c = COST[lvl];
        const can =
          c && s.resources.ferrite >= c.ferrite && s.resources.lumen >= c.lumen;
        return (
          <Line
            key={k}
            title={`${name} ${lvl}/3`}
            note={c ? `${note}. Ferrite ${c.ferrite}, Lumen ${c.lumen}` : note}
            button={c ? "Install" : "Maxed"}
            disabled={!can}
            onClick={() =>
              trade({
                gear: { ...gear, [k]: lvl + 1 },
                resources: {
                  ferrite: s.resources.ferrite - c.ferrite,
                  lumen: s.resources.lumen - c.lumen,
                },
              })
            }
          />
        );
      })}
      <h4>Sell artifacts</h4>
      {!mine.length && <div className="dim">You have none to sell.</div>}
      {mine.map((a) => (
        <Line
          key={a.id}
          title={`${a.name} ×${owned[a.id]}`}
          note={
            TIER_LABEL[a.tier] + (owned[a.id] === 1 ? ", your only one" : "")
          }
          color={TIER_COLOR[a.tier]}
          button={`Sell ${SELL[a.tier]} cr`}
          onClick={() =>
            trade({
              credits: credits + SELL[a.tier],
              artifacts: { ...owned, [a.id]: owned[a.id] - 1 },
            })
          }
        />
      ))}
    </>
  );
}
