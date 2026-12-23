// Artifacts: hidden on some DRIFT worlds, rarely adrift in space. Walk or fly into one to take it.
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { useGame, playTransmissions, unlock } from "./store";
import { ARTIFACTS, artifactTransmissions } from "./lore";
import { TIER_LABEL, TIER_COLOR } from "./cosmopedia";
import { mulberry32 } from "./rng";
import { pickupChime } from "./audio";
import { saveGame } from "./save";

const WEIGHT = [45, 28, 17, 8, 2]; // chance of each rarity, in percent
const PLANET_CHANCE = 0.45;
const SPACE_CHANCE = 0.12; // per star system

function pick(rand) {
  let r = rand() * 100;
  let tier = 0;
  while (tier < 4 && r >= WEIGHT[tier]) r -= WEIGHT[tier++];
  const pool = ARTIFACTS.filter((a) => a.tier === tier);
  return pool[Math.floor(rand() * pool.length)];
}

function collect(key, a, where) {
  const s = useGame.getState();
  if (s.finds[key]) return;
  const artifacts = s.artifacts || {};
  useGame.setState({
    finds: { ...s.finds, [key]: true },
    artifacts: { ...artifacts, [a.id]: (artifacts[a.id] || 0) + 1 },
    logs: [
      ...s.logs,
      {
        id: key,
        title: a.name.toUpperCase(),
        subtitle: `${TIER_LABEL[a.tier]} artifact · ${where}`,
        lines: [a.text],
      },
    ],
  });
  pickupChime();
  unlock("first_artifact");
  if (a.tier === 4) unlock("legend_artifact");
  playTransmissions(artifactTransmissions(a.name, TIER_LABEL[a.tier]), 300);
  saveGame();
}

const SHAPES = {
  shard: <octahedronGeometry args={[0.8, 0]} />,
  prism: <tetrahedronGeometry args={[0.9, 0]} />,
  orb: <icosahedronGeometry args={[0.7, 1]} />,
  ring: <torusGeometry args={[0.65, 0.18, 8, 24]} />,
  knot: <torusKnotGeometry args={[0.5, 0.15, 64, 8]} />,
  cube: <boxGeometry args={[0.95, 0.95, 0.95]} />,
  spindle: <cylinderGeometry args={[0, 0.45, 1.6, 6]} />,
  core: <dodecahedronGeometry args={[0.75, 0]} />,
};

function Relic({ a }) {
  const g = useRef();
  const halo = useRef();
  useFrame(({ clock }) => {
    g.current.rotation.y = clock.elapsedTime * 0.8;
    g.current.rotation.x = Math.sin(clock.elapsedTime * 0.5) * 0.4;
    if (halo.current) halo.current.rotation.x = clock.elapsedTime * 1.6;
  });
  return (
    <group>
      <group ref={g}>
        <mesh>
          {SHAPES[a.shape]}
          <meshStandardMaterial
            color={a.color}
            emissive={a.color}
            emissiveIntensity={0.8}
            metalness={0.7}
            roughness={0.2}
            flatShading
          />
        </mesh>
      </group>
      {a.tier >= 3 && (
        <mesh ref={halo}>
          <torusGeometry args={[1.5, 0.04, 6, 48]} />
          <meshBasicMaterial color={TIER_COLOR[a.tier]} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

export function SurfaceArtifact({ world }) {
  const planet = world.planet;
  const key = "art-" + planet.id;
  const taken = useGame((s) => !!s.finds[key]);
  const spot = useMemo(() => {
    const rand = mulberry32(planet.seed * 17 + 3);
    if (rand() >= PLANET_CHANCE) return null;
    const a = pick(rand);
    for (let i = 0; i < 40; i++) {
      const ang = rand() * Math.PI * 2;
      const d = 120 + rand() * 330;
      const x = Math.cos(ang) * d;
      const z = Math.sin(ang) * d;
      const y = world.height(x, z);
      if (world.seaLevel === null || y > world.seaLevel + 1)
        return { a, pos: new THREE.Vector3(x, y + 1.6, z) };
    }
    return null;
  }, [world, planet]);

  useFrame(({ camera }) => {
    if (!spot || taken || useGame.getState().phase !== "playing") return;
    if (camera.position.distanceTo(spot.pos) < 4)
      collect(key, spot.a, planet.name);
  });

  if (!spot || taken) return null;
  return (
    <group position={spot.pos}>
      <Relic a={spot.a} />
      <mesh position={[0, 40, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 76, 8, 1, true]} />
        <meshBasicMaterial
          color={TIER_COLOR[spot.a.tier]}
          transparent
          opacity={0.45}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function Drifting({ seed }) {
  const key = "art-space-" + seed;
  const taken = useGame((s) => !!s.finds[key]);
  const label = useRef();
  const spot = useMemo(() => {
    const rand = mulberry32(seed + 555);
    if (rand() >= SPACE_CHANCE) return null;
    const a = pick(rand);
    const ang = rand() * Math.PI * 2;
    const r = 900 + rand() * 2000;
    return {
      a,
      pos: new THREE.Vector3(
        Math.cos(ang) * r,
        (rand() - 0.5) * 300,
        Math.sin(ang) * r,
      ),
    };
  }, [seed]);

  useFrame(({ camera }) => {
    if (!spot || taken || useGame.getState().phase !== "playing") return;
    const d = camera.position.distanceTo(spot.pos);
    if (label.current)
      label.current.textContent = `◇ Unknown object · ${Math.round(d)} m`;
    if (d < 40) collect(key, spot.a, "adrift in space");
  });

  if (!spot || taken) return null;
  return (
    <group position={spot.pos}>
      <group scale={6}>
        <Relic a={spot.a} />
      </group>
      <Html
        center
        position={[0, 14, 0]}
        zIndexRange={[0, 0]}
        style={{ pointerEvents: "none" }}
      >
        <div
          ref={label}
          style={{
            whiteSpace: "nowrap",
            fontSize: 12,
            letterSpacing: 2,
            color: TIER_COLOR[spot.a.tier],
          }}
        />
      </Html>
    </group>
  );
}

export function SpaceArtifact() {
  const seed = useGame((s) => s.systemSeed);
  const show = useGame(
    (s) => s.gameMode === "adventure" && s.mode === "flight",
  );
  return show ? <Drifting key={seed} seed={seed} /> : null;
}

export function ArtifactGrid() {
  const owned = useGame((s) => s.artifacts) || {};
  return (
    <>
      <div className="dim" style={{ marginBottom: 8 }}>
        {ARTIFACTS.filter((a) => owned[a.id]).length} of {ARTIFACTS.length}{" "}
        artifacts found
      </div>
      <div className="grid">
        {ARTIFACTS.map((a) => (
          <div
            key={a.id}
            className="card"
            style={{
              margin: 0,
              borderColor: TIER_COLOR[a.tier],
              opacity: owned[a.id] ? 1 : 0.45,
            }}
          >
            <div
              style={{ fontSize: 22, color: owned[a.id] ? a.color : "#59616c" }}
            >
              ◆
            </div>
            <div style={{ fontSize: 13 }}>
              {owned[a.id] ? a.name : "???"}
              {owned[a.id] > 1 ? ` ×${owned[a.id]}` : ""}
            </div>
            <div className="dim" style={{ color: TIER_COLOR[a.tier] }}>
              {TIER_LABEL[a.tier]}
            </div>
            {owned[a.id] > 0 && <div className="dim">{a.text}</div>}
          </div>
        ))}
      </div>
    </>
  );
}
