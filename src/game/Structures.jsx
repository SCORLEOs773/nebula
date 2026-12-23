import { useRef } from "react";
import { useFrame } from "@react-three/fiber";

const part = (key, pos, geo, color, glow, rot) => (
  <mesh key={key} position={pos} rotation={rot}>
    {geo}
    <meshStandardMaterial
      color={color}
      emissive={glow || "#000000"}
      roughness={0.8}
      flatShading
    />
  </mesh>
);
const box = (x, y, z) => <boxGeometry args={[x, y, z]} />;
const tube = (a, b, h, n = 8) => <cylinderGeometry args={[a, b, h, n]} />;

export function Structure({ f }) {
  const ring = (n, fn) =>
    Array.from({ length: n }, (_, i) => fn(i, (i / n) * Math.PI * 2));
  switch (f.kind) {
    case "dome":
      return (
        <>
          {part(
            "d",
            [0, 0, 0],
            <sphereGeometry
              args={[7, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]}
            />,
            "#cfe6f5",
            "#14303f",
          )}
          {part("t", [7.5, 1.5, 0], box(4, 3, 3), "#8fa8ba")}
        </>
      );
    case "pillars":
      return ring(10, (i) =>
        part(
          i,
          [(i % 5) * 5 - 10, 1 + ((f.seed + i) % 4), i < 5 ? -5 : 5],
          tube(1, 1.2, 3 + ((f.seed + i) % 4) * 2),
          "#b89a6a",
        ),
      );
    case "arch":
      return (
        <>
          {part(
            "a",
            [0, 0, 0],
            <torusGeometry args={[8, 1.3, 8, 20, Math.PI]} />,
            "#6f7a5a",
          )}
          {ring(6, (i, a) =>
            part(
              i,
              [Math.cos(a) * 9, 0.6, Math.sin(a) * 4],
              <icosahedronGeometry args={[1.4, 0]} />,
              "#2f6a3a",
            ),
          )}
        </>
      );
    case "forge":
      return (
        <>
          {part("b", [0, 2, 0], tube(5, 7, 4, 6), "#1c1614")}
          {part("g", [0, 4.2, 0], tube(3, 3, 0.5, 6), "#ff6a20", "#ff4a10")}
          {ring(4, (i, a) =>
            part(
              i,
              [Math.cos(a) * 8, 4, Math.sin(a) * 8],
              box(1.4, 8, 1.4),
              "#1c1614",
            ),
          )}
        </>
      );
    case "lattice":
      return ring(7, (i, a) =>
        part(
          i,
          [Math.cos(a) * 6, 3 + (i % 3), Math.sin(a) * 6],
          <octahedronGeometry args={[2, 0]} />,
          "#9a8cff",
          "#3a2a90",
          [0.3, a, 0.3],
        ),
      );
    case "mast":
      return (
        <>
          {part("m", [0, 9, 0], tube(0.3, 0.9, 18, 5), "#7a828c")}
          {part(
            "r",
            [0, 14, 1.5],
            tube(3.5, 0.5, 1, 14),
            "#9aa4b0",
            null,
            [1.1, 0, 0],
          )}
          {part("h", [4, 1.5, 0], box(4, 3, 4), "#59616c")}
        </>
      );
    default:
      return null;
  }
}

export function Flyer({ c, world, live }) {
  const g = useRef();
  const l = useRef();
  const r = useRef();
  const phase = Number(c.id.slice(-1)) * 1.6;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.35 + phase;
    const x = c.x + Math.cos(t) * 22;
    const z = c.z + Math.sin(t) * 22;
    const sea = world.seaLevel ?? -Infinity;
    g.current.position.set(
      x,
      Math.max(sea, world.height(x, z)) + 9 + Math.sin(t * 3),
      z,
    );
    g.current.rotation.y = -t;
    const flap = Math.sin(t * 18) * 0.6;
    l.current.rotation.z = flap;
    r.current.rotation.z = -flap;
    live[c.id] = { x, z };
  });
  const color = `hsl(${c.hue}, 45%, 55%)`;
  return (
    <group ref={g}>
      <mesh scale={[0.4, 0.3, 1.2]}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {[
        [l, -1.3],
        [r, 1.3],
      ].map(([ref, x]) => (
        <group key={x} ref={ref}>
          <mesh position={[x, 0, 0]}>
            <boxGeometry args={[2.2, 0.06, 0.7]} />
            <meshStandardMaterial color={color} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
