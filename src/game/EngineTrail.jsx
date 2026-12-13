import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const COUNT = 300;
const _p = new THREE.Vector3();

export default function EngineTrail({ target, speedRef }) {
  const geoRef = useRef();
  const head = useRef(0);

  const { positions, colors, life } = useMemo(
    () => ({
      positions: new Float32Array(COUNT * 3),
      colors: new Float32Array(COUNT * 3),
      life: new Float32Array(COUNT),
    }),
    [],
  );

  useFrame((_, dt) => {
    const ship = target.current;
    if (!ship) return;

    // Spawn particles at the engine, in world space
    const spawn = Math.min(6, Math.ceil(speedRef.current / 20));
    for (let i = 0; i < spawn; i++) {
      _p.set((Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.25, 2.3);
      ship.localToWorld(_p);
      const h = head.current;
      positions[h * 3] = _p.x;
      positions[h * 3 + 1] = _p.y;
      positions[h * 3 + 2] = _p.z;
      life[h] = 1;
      head.current = (h + 1) % COUNT;
    }

    // Age and fade (additive blending: darker = more transparent)
    for (let i = 0; i < COUNT; i++) {
      life[i] = Math.max(0, life[i] - dt * 1.4);
      const l = life[i];
      colors[i * 3] = 0.35 * l;
      colors[i * 3 + 1] = 0.8 * l;
      colors[i * 3 + 2] = 1.0 * l;
    }

    const g = geoRef.current;
    g.attributes.position.needsUpdate = true;
    g.attributes.color.needsUpdate = true;
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry ref={geoRef}>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.45}
        vertexColors
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}
