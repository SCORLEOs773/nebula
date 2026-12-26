// Ice, desert and jungle worlds each get their own rule, weather and hazards or helpers.
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGame, playTransmissions, addResources } from "./store";
import { biomeTransmissions } from "./lore";
import { mulberry32 } from "./rng";
import { pickupChime } from "./audio";

// the player's movement reads these
export const biome = {
  grip: 1,
  drag: 1,
  windX: 0,
  windZ: 0,
  launch: 0,
  loud: false,
};
const calm = { grip: 1, drag: 1, windX: 0, windZ: 0, launch: 0 };

const KINDS = {
  ice: "ice",
  ammonia: "ice",
  desert: "desert",
  tholin: "desert",
  chlorine: "desert",
  verdant: "jungle",
};
const N = 700; // particles
const BOX = 60;

export function Biome({ world }) {
  const kind = KINDS[world.planet.type];
  const pts = useRef();
  const pads = useRef([]);
  const cacheMesh = useRef();
  const st = useRef({ timer: 25, storm: 0, cache: null, count: 0 });

  const { positions, spots } = useMemo(() => {
    const rand = mulberry32(world.planet.seed * 41 + 5);
    const positions = new Float32Array(N * 3).map(
      () => (Math.random() - 0.5) * BOX,
    );
    const spots = [];
    for (let i = 0; i < 90 && kind && kind !== "desert"; i++) {
      const a = rand() * Math.PI * 2;
      const d = 30 + rand() * 450;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      spots.push({
        x,
        z,
        y: world.height(x, z),
        s: 0.6 + rand(),
        launch: i < 30,
      });
    }
    return { positions, spots };
  }, [world]);

  useEffect(() => {
    Object.assign(biome, calm);
    if (kind) playTransmissions(biomeTransmissions(kind), 1500);
    return () => {
      Object.assign(biome, calm);
      useGame.setState({ weather: null });
    };
  }, [world]);

  useFrame(({ camera, scene, clock }, delta) => {
    const S = useGame.getState();
    if (!kind || S.phase !== "playing") return;
    const dt = Math.min(delta, 0.05);
    const s = st.current;
    const t = clock.elapsedTime;

    // ---- storms: whiteout on ice, sandstorm in the desert ----
    if (kind !== "jungle") {
      s.timer -= dt;
      if (s.timer <= 0) {
        s.storm = !s.storm;
        s.timer = s.storm ? 18 : 55 + Math.random() * 45;
        useGame.setState({ weather: s.storm ? kind : null });
        // the desert wind uncovers something when it drops
        if (!s.storm && kind === "desert" && !s.cache && s.count < 3) {
          const a = Math.random() * Math.PI * 2;
          const x = camera.position.x + Math.cos(a) * 60;
          const z = camera.position.z + Math.sin(a) * 60;
          s.cache = { x, z, y: world.height(x, z) };
          s.count += 1;
          playTransmissions(biomeTransmissions("uncovered"), 500);
        }
      }
    }
    biome.grip = kind === "ice" ? 0.12 : 1;
    biome.drag = kind === "desert" && s.storm ? 0.65 : 1;
    biome.windX = kind === "desert" && s.storm ? 3.5 : 0;
    biome.windZ = kind === "desert" && s.storm ? 1.5 : 0;

    const far = s.storm ? 45 : kind === "jungle" ? 230 : world.style.fogFar;
    scene.fog.far += (far - scene.fog.far) * (1 - Math.exp(-1.2 * dt));
    scene.fog.near = Math.min(50, scene.fog.far * 0.1);

    // ---- snow, sand or pollen around you ----
    const vx = s.storm ? 22 : 0.5;
    const vy = kind === "ice" ? -3 : kind === "jungle" ? 0.4 : -0.3;
    for (let i = 0; i < N * 3; i += 3) {
      positions[i] += vx * dt;
      positions[i + 1] += (vy + Math.sin(t + i) * 0.3) * dt;
      for (let j = 0; j < 3; j++) {
        if (positions[i + j] > BOX / 2) positions[i + j] -= BOX;
        if (positions[i + j] < -BOX / 2) positions[i + j] += BOX;
      }
    }
    pts.current.position.copy(camera.position);
    pts.current.geometry.attributes.position.needsUpdate = true;

    // ---- geysers (ice) and bounce blooms (jungle) ----
    spots.forEach((p, i) => {
      if (!p.launch) return;
      const up = kind === "jungle" || (t + i * 1.7) % 7 < 1.6; // geysers come and go
      const m = pads.current[i];
      if (m && kind === "ice") m.scale.y = up ? p.s * 6 : p.s * 0.2;
      const near =
        Math.hypot(camera.position.x - p.x, camera.position.z - p.z) < 2.6;
      if (up && near && camera.position.y - p.y < 3)
        biome.launch = kind === "ice" ? 14 : 11;
    });

    // ---- uncovered cache ----
    const c = s.cache;
    cacheMesh.current.visible = !!c;
    if (c) {
      cacheMesh.current.position.set(c.x, c.y, c.z);
      if (Math.hypot(camera.position.x - c.x, camera.position.z - c.z) < 4) {
        addResources({ ferrite: 8, lumen: 12 });
        pickupChime();
        s.cache = null;
      }
    }
  });

  if (!kind) return null;
  const color =
    kind === "ice" ? "#ffffff" : kind === "desert" ? "#e0b878" : "#b6ff8a";
  return (
    <>
      <points ref={pts} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color={color}
          size={kind === "jungle" ? 0.12 : 0.18}
          transparent
          opacity={0.8}
          depthWrite={false}
        />
      </points>
      {spots.map((p, i) =>
        p.launch ? (
          <group key={i} position={[p.x, p.y, p.z]}>
            <mesh ref={(el) => (pads.current[i] = el)} scale={[1, p.s, 1]}>
              <cylinderGeometry
                args={kind === "ice" ? [0.5, 1.4, 1, 8] : [2.2, 0.4, 0.8, 10]}
              />
              <meshStandardMaterial
                color={kind === "ice" ? "#cfefff" : "#ff5ab0"}
                emissive={kind === "ice" ? "#2a6a80" : "#80104a"}
                transparent
                opacity={0.85}
              />
            </mesh>
          </group>
        ) : kind === "jungle" ? (
          // giant glowing caps that close in the view
          <group key={i} position={[p.x, p.y, p.z]} scale={p.s * 2}>
            <mesh position={[0, 3, 0]}>
              <cylinderGeometry args={[0.35, 0.6, 6, 6]} />
              <meshStandardMaterial color="#2d4a34" />
            </mesh>
            <mesh position={[0, 6, 0]}>
              <sphereGeometry
                args={[3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]}
              />
              <meshStandardMaterial
                color="#1f7a5a"
                emissive="#0c5a46"
                flatShading
              />
            </mesh>
          </group>
        ) : (
          <mesh
            key={i}
            position={[p.x, p.y, p.z]}
            scale={[p.s, p.s * 4, p.s]}
            rotation={[0.1, i, 0.12]}
          >
            <octahedronGeometry args={[1.4, 0]} />
            <meshStandardMaterial
              color="#bfe8ff"
              emissive="#153a52"
              transparent
              opacity={0.8}
              flatShading
            />
          </mesh>
        ),
      )}
      <group ref={cacheMesh} visible={false}>
        <mesh position={[0, 0.7, 0]}>
          <boxGeometry args={[1.8, 1.4, 1.2]} />
          <meshStandardMaterial color="#8a6a3a" emissive="#5a3a10" />
        </mesh>
        <mesh position={[0, 20, 0]}>
          <cylinderGeometry args={[0.15, 0.15, 36, 6, 1, true]} />
          <meshBasicMaterial
            color="#ffd070"
            transparent
            opacity={0.5}
            depthWrite={false}
          />
        </mesh>
      </group>
    </>
  );
}
