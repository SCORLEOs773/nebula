import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { SYSTEM, planetPos } from "./systemGen";
import { useGame, salvageDerelict } from "./store";
import { useControls } from "./useControls";
import { DERELICTS } from "./lore";

const HOST = SYSTEM.planets[3]; // the world whose scan mentions Authority debris
const DIRS = [
  [0.9, 0.15, 0.4],
  [-0.7, -0.2, 0.7],
  [0.1, 0.3, -1],
];
const OFFSETS = DIRS.map((d) =>
  new THREE.Vector3(...d).normalize().multiplyScalar(HOST.radius * 3.4),
);
const RANGE = 130;
const _p = new THREE.Vector3();

function formatDist(d) {
  return d >= 1000 ? (d / 1000).toFixed(2) + " km" : Math.round(d) + " m";
}

function Derelict({ d, i }) {
  const group = useRef();
  const hull = useRef();
  const beacon = useRef();
  const label = useRef();
  const distRef = useRef();
  const prevR = useRef(false);
  const keys = useControls();
  const done = useGame((s) => !!s.salvaged[d.id]);

  useFrame((state, dt) => {
    const S = useGame.getState();
    planetPos(HOST, state.clock.elapsedTime, _p).add(OFFSETS[i]);
    group.current.position.copy(_p);
    hull.current.rotation.y += dt * 0.04;
    hull.current.rotation.z += dt * 0.02;

    const inSpace = S.mode === "flight" || S.mode === "descent";
    const revealed =
      inSpace && S.gameMode === "story" && S.upgrades.scanner >= 1; // Scanner Mk II reveals them
    group.current.visible = revealed;

    const dist = _p.distanceTo(state.camera.position);
    if (distRef.current) distRef.current.textContent = formatDist(dist);
    const show = revealed && S.mode === "flight" && S.phase === "playing";
    if (label.current) label.current.style.opacity = show ? 1 : 0;
    beacon.current.visible =
      !done && Math.sin(state.clock.elapsedTime * 3 + i) > -0.3;

    const near = show && !done && dist < RANGE;
    if (near && S.salvage !== d.id) useGame.setState({ salvage: d.id });
    if (!near && S.salvage === d.id) useGame.setState({ salvage: null });

    const r = !!keys.current.KeyR;
    if (near && r && !prevR.current) salvageDerelict(d);
    prevR.current = r;
  });

  const metal = { color: "#6b7480", metalness: 0.6, roughness: 0.65 };
  return (
    <group ref={group}>
      <group ref={hull}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[6, 6, 38, 12]} />
          <meshStandardMaterial {...metal} />
        </mesh>
        <mesh position={[20, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[6, 10, 12]} />
          <meshStandardMaterial {...metal} color="#59616c" />
        </mesh>
        <mesh position={[-12, 2, 10]} rotation={[0.3, 0.2, 0.4]}>
          <boxGeometry args={[18, 1, 10]} />
          <meshStandardMaterial {...metal} color="#4a525d" />
        </mesh>
        <mesh position={[-19, -3, -6]} rotation={[0.8, 0.5, 0.2]}>
          <boxGeometry args={[8, 1, 6]} />
          <meshStandardMaterial {...metal} color="#3d444d" />
        </mesh>
      </group>
      <mesh ref={beacon} position={[0, 10, 0]}>
        <sphereGeometry args={[2.2, 12, 12]} />
        <meshBasicMaterial color="#ffb347" toneMapped={false} />
      </mesh>
      <Html
        position={[0, 26, 0]}
        center
        zIndexRange={[0, 0]}
        style={{ pointerEvents: "none" }}
      >
        <div
          ref={label}
          style={{
            textAlign: "center",
            whiteSpace: "nowrap",
            color: "#ffb347",
            transition: "opacity 0.5s",
          }}
        >
          <div style={{ fontSize: 12, letterSpacing: 4 }}>
            {done ? d.title : "ANOMALY"}
          </div>
          <div style={{ fontSize: 11, opacity: 0.7, marginTop: 2 }}>
            {done ? "Salvaged" : "Authority hull coating"} ·{" "}
            <span ref={distRef} />
          </div>
        </div>
      </Html>
    </group>
  );
}

export default function Derelicts() {
  return DERELICTS.map((d, i) => <Derelict key={d.id} d={d} i={i} />);
}
