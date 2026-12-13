import { Stars } from "@react-three/drei";

export default function World() {
  return (
    <>
      <color attach="background" args={["#02030a"]} />
      <ambientLight intensity={0.15} />
      <Stars
        radius={3000}
        depth={200}
        count={9000}
        factor={8}
        saturation={0.3}
        fade
        speed={0.5}
      />

      {/* Sun */}
      <group position={[-1800, 400, -2500]}>
        <mesh>
          <sphereGeometry args={[250, 48, 48]} />
          <meshBasicMaterial color="#ffd27a" toneMapped={false} />
        </mesh>
        <pointLight intensity={3} distance={0} decay={0} color="#fff1d6" />
      </group>
      <directionalLight
        position={[-1800, 400, -2500]}
        intensity={2.2}
        color="#fff1d6"
      />

      {/* Planet */}
      <group position={[300, 0, -300]}>
        <mesh>
          <sphereGeometry args={[220, 64, 64]} />
          <meshStandardMaterial color="#3c6e8f" roughness={0.9} />
        </mesh>
        {/* Atmosphere */}
        <mesh>
          <sphereGeometry args={[232, 64, 64]} />
          <meshBasicMaterial color="#7fc4ff" transparent opacity={0.12} />
        </mesh>
      </group>
    </>
  );
}
