// Other ships in DRIFT: a few haulers and survey craft crossing the system, sometimes jumping.
import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGame, playTransmissions, unlock } from "./store";
import { SYSTEM, planetPos } from "./systemGen";
import { mulberry32 } from "./rng";
import { shipHailTransmissions } from "./lore";

const HAIL_RANGE = 250;
const SPOOL = 4; // seconds of charging before a jump
const STREAK = 0.6;
const _goal = new THREE.Vector3();
const _dir = new THREE.Vector3();

function goalFor(index, time, out) {
  const p = SYSTEM.planets[index % SYSTEM.planets.length];
  planetPos(p, time, out);
  out.y += p.radius * 2.5; // pass over the world, not through it
  return out;
}

function Npc({ s }) {
  const g = useRef();
  const glow = useRef();
  const st = useRef(null);

  useFrame(({ clock, camera }, delta) => {
    const S = useGame.getState();
    if (S.phase !== "playing" || S.mode !== "flight") return;
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    const ship = g.current;
    if (!st.current) {
      goalFor(s.from, t, ship.position).lerp(goalFor(s.to, t, _goal), s.start);
      st.current = { to: s.to, mode: "cruise", timer: s.jumpIn };
    }
    const n = st.current;
    n.timer -= dt;

    if (n.mode === "gone") {
      if (n.timer > 0) return;
      // drop out of a jump somewhere ahead of the player
      camera.getWorldDirection(_dir);
      ship.position.copy(camera.position).addScaledVector(_dir, 500);
      ship.position.x += (Math.random() - 0.5) * 300;
      ship.position.y += (Math.random() - 0.5) * 150;
      n.mode = "cruise";
      n.timer = 90 + Math.random() * 120;
      n.to += 1;
      ship.visible = true;
    }

    goalFor(n.to, t, _goal);
    if (ship.position.distanceTo(_goal) < 60) n.to += 1;
    if (n.mode !== "streak") ship.lookAt(_goal); // the model's nose is +z
    ship.translateZ((n.mode === "streak" ? 6000 : s.speed) * dt);

    let charge = 0;
    if (n.mode === "cruise" && n.timer <= 0) {
      n.mode = "spool";
      n.timer = SPOOL;
    } else if (n.mode === "spool") {
      charge = 1 - n.timer / SPOOL;
      if (n.timer <= 0) {
        n.mode = "streak";
        n.timer = STREAK;
      }
    } else if (n.mode === "streak" && n.timer <= 0) {
      n.mode = "gone";
      n.timer = 20 + Math.random() * 30;
      ship.visible = false;
    }
    ship.scale.set(1, 1, n.mode === "streak" ? 12 : 1);
    glow.current.scale.setScalar(1 + charge * 6);

    if (
      !S.achievements.first_contact &&
      ship.position.distanceTo(camera.position) < HAIL_RANGE
    ) {
      unlock("first_contact");
      playTransmissions(shipHailTransmissions(S.playerName || "Pilot"), 500);
    }
  });

  const hauler = s.kind === "hauler";
  return (
    <group ref={g}>
      <mesh>
        <boxGeometry args={hauler ? [7, 5, 22] : [3, 2, 12]} />
        <meshStandardMaterial
          color={s.color}
          metalness={0.6}
          roughness={0.4}
          flatShading
        />
      </mesh>
      <mesh position={[0, hauler ? 3.5 : 1.5, hauler ? 8 : 2]}>
        <boxGeometry args={hauler ? [4, 3, 4] : [1.5, 1, 4]} />
        <meshStandardMaterial color="#2b323b" metalness={0.7} />
      </mesh>
      <mesh>
        <boxGeometry args={hauler ? [16, 0.6, 5] : [14, 0.3, 3]} />
        <meshStandardMaterial color="#59616c" metalness={0.6} />
      </mesh>
      <mesh ref={glow} position={[0, 0, hauler ? -11.5 : -6.5]}>
        <sphereGeometry args={[hauler ? 1.8 : 1, 10, 8]} />
        <meshBasicMaterial color="#7fe0ff" toneMapped={false} />
      </mesh>
    </group>
  );
}

function Fleet({ seed }) {
  const ships = useMemo(() => {
    const rand = mulberry32(seed + 99);
    if (!SYSTEM.planets.length || rand() < 0.25) return []; // some systems are empty
    return Array.from({ length: 1 + Math.floor(rand() * 3) }, (_, i) => ({
      id: i,
      kind: rand() < 0.5 ? "hauler" : "survey",
      color: ["#c7d0da", "#b89a6a", "#8fa8ba"][Math.floor(rand() * 3)],
      from: Math.floor(rand() * 12),
      to: Math.floor(rand() * 12),
      start: rand(),
      speed: 35 + rand() * 45,
      jumpIn: 40 + rand() * 100,
    }));
  }, [seed]);
  return ships.map((s) => <Npc key={s.id} s={s} />);
}

export default function Traffic() {
  const seed = useGame((s) => s.systemSeed);
  const gameMode = useGame((s) => s.gameMode);
  if (gameMode !== "adventure") return null;
  return <Fleet key={seed} seed={seed} />;
}
