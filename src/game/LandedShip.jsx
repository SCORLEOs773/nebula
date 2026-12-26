// The parked ship on a DRIFT world: the same model you fly, standing on landing legs.
import ShipModel from "./ShipModel";

export function LandedShip({ world }) {
  return (
    <group position={[0, world.shipSpot.y, 0]}>
      <group position={[0, 1.75, 0]} scale={1.3}>
        <ShipModel />
        {/* wingtip thruster nozzles, as in flight */}
        {[-3.15, 3.15].map((x) => (
          <mesh
            key={x}
            position={[x, 0.03, 1.4]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.09, 0.09, 0.22, 10]} />
            <meshStandardMaterial color="#2b323b" metalness={0.7} />
          </mesh>
        ))}
      </group>
      {[
        [-1.45, 1.8],
        [1.45, 1.8],
        [0, -1.8],
      ].map(([x, z]) => (
        <group key={`${x},${z}`} position={[x, 0, z]}>
          <mesh position={[0, 0.7, 0]}>
            <cylinderGeometry args={[0.08, 0.11, 1.4, 8]} />
            <meshStandardMaterial
              color="#4a525d"
              metalness={0.7}
              roughness={0.4}
            />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.28, 0.34, 0.12, 10]} />
            <meshStandardMaterial color="#2b323b" metalness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
