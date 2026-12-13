import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Stars, Line } from "@react-three/drei";
import * as THREE from "three";
import { SYSTEM } from "./systemGen";
import Planet from "./Planet";
import Atmosphere from "./Atmosphere";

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
  return (
    <group>
      <mesh>
        <sphereGeometry args={[radius, 64, 64]} />
        <meshBasicMaterial color="#ffd27a" toneMapped={false} />
      </mesh>
      <Atmosphere radius={radius * 1.18} color="#ffb84d" strength={1.6} />
      <pointLight intensity={2.5} distance={0} decay={0} color="#fff1d6" />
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
  return (
    <>
      <color attach="background" args={["#02030a"]} />
      <ambientLight intensity={0.15} />
      <StarField />
      <Sun radius={SYSTEM.sunRadius} />
      {SYSTEM.planets.map((p) => (
        <group key={p.id}>
          <OrbitLine radius={p.orbit} highlight={p.anchor} />
          <Planet planet={p} />
        </group>
      ))}
    </>
  );
}
