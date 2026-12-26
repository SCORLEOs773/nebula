// Makes your parked ship easy to find: a tall light column and a floating distance label.
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";

export function ShipBeacon({ world }) {
  const label = useRef();
  const beam = useRef();
  const y = world.shipSpot.y;
  useFrame(({ camera }) => {
    const d = Math.hypot(camera.position.x, camera.position.z);
    if (beam.current) beam.current.visible = d > 15; // out of your way when you are beside it
    if (label.current)
      label.current.textContent =
        d > 15 ? `▼ YOUR SHIP · ${Math.round(d)} m` : "";
  });
  return (
    <group position={[0, y, 0]}>
      <mesh ref={beam} position={[0, 134, 0]}>
        <cylinderGeometry args={[0.8, 0.8, 250, 10, 1, true]} />
        <meshBasicMaterial
          color="#5ad1ff"
          transparent
          opacity={0.55}
          depthWrite={false}
          fog={false}
          toneMapped={false}
        />
      </mesh>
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
            color: "#9fe3ff",
            textShadow: "0 0 6px #000",
          }}
        />
      </Html>
    </group>
  );
}
