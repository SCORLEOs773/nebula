import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Stars, Line, Html } from "@react-three/drei";
import * as THREE from "three";
import { SYSTEM } from "./systemGen";
import Planet from "./Planet";
import Atmosphere from "./Atmosphere";
import DeepSky from "./DeepSky.jsx";
import { SystemStars, OrbitPath, Moons } from "./SystemBodies";
import Megastructures from "./Megastructures";
import Traffic from "./Traffic";
import Combat from "./Combat";
import CombatFx from "./CombatFx";
import { SpaceArtifact } from "./Artifacts";
import { SpaceStation } from "./Station";
import { useGame } from "./store";

// Stars stay centered on the camera so they always look infinitely far away.
function StarField() {
  const ref = useRef();
  useFrame(({ camera }) => ref.current.position.copy(camera.position));
  return (
    <group ref={ref}>
      <Stars
        radius={9000}
        depth={600}
        count={9000}
        factor={22}
        saturation={0.3}
        fade
        speed={0.5}
      />
    </group>
  );
}

function Sun({ radius }) {
  const labelRef = useRef();
  useFrame(() => {
    if (!labelRef.current) return;
    const S = useGame.getState();
    labelRef.current.style.opacity =
      S.phase === "playing" && S.mode === "flight" ? 1 : 0;
  });
  return (
    <group>
      <mesh>
        <sphereGeometry args={[radius, 64, 64]} />
        <meshBasicMaterial
          color={SYSTEM.star.color || "#ffd27a"}
          toneMapped={false}
        />
      </mesh>
      <Atmosphere radius={radius * 1.18} color="#ffb84d" strength={1.6} />
      <pointLight intensity={2.5} distance={0} decay={0} color="#fff1d6" />
      <Html
        position={[0, radius * 1.5, 0]}
        center
        zIndexRange={[0, 0]}
        style={{ pointerEvents: "none" }}
      >
        <div
          ref={labelRef}
          style={{
            textAlign: "center",
            whiteSpace: "nowrap",
            color: "#ffe2a8",
            transition: "opacity 0.6s",
          }}
        >
          <div style={{ fontSize: 15, letterSpacing: 6 }}>
            {SYSTEM.star.name.toUpperCase()}
          </div>
          <div style={{ fontSize: 11, opacity: 0.7, marginTop: 2 }}>
            {SYSTEM.star.kind} · {SYSTEM.title}
          </div>
        </div>
      </Html>
    </group>
  );
}

function OrbitLine({ radius, highlight }) {
  const pts = useMemo(() => {
    const a = [];
    for (let i = 0; i <= 128; i++) {
      const t = (i / 128) * Math.PI * 2;
      a.push([Math.cos(t) * radius, 0, Math.sin(t) * radius]);
    }
    return a;
  }, [radius]);
  return (
    <Line
      points={pts}
      color={highlight ? "#ffb347" : "#5ad1ff"}
      lineWidth={1}
      transparent
      opacity={highlight ? 0.22 : 0.1}
      depthWrite={false}
    />
  );
}

export default function World() {
  const mode = useGame((s) => s.mode);
  useGame((s) => s.systemSeed); // redraw when the system changes
  const inSpace = mode === "flight" || mode === "descent";
  return (
    <>
      {inSpace && <color attach="background" args={["#02030a"]} />}
      {/* Kept mounted (just hidden) while on the surface, so planet textures aren't rebuilt */}
      <group visible={inSpace}>
        <ambientLight intensity={0.15} />
        <StarField />
        <DeepSky />
        <Megastructures />
        <Traffic />
        <Combat />
        <CombatFx />
        <SpaceArtifact />
        <SpaceStation />
        {SYSTEM.stars ? <SystemStars /> : <Sun radius={SYSTEM.sunRadius} />}
        {SYSTEM.planets.map((p) => (
          <group key={p.id}>
            {p.inc === undefined ? (
              <OrbitLine radius={p.orbit} highlight={p.anchor} />
            ) : (
              <OrbitPath planet={p} />
            )}
            <Planet planet={p} />
            <Moons planet={p} />
          </group>
        ))}
      </group>
    </>
  );
}
