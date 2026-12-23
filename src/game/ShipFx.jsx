// Jump energy field and wingtip thrusters. Lives inside the ship's group, next to ShipModel.
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGame } from "./store";
import { useControls } from "./useControls";
import { setCharge } from "./audio";

const TIP_X = 3.15; // wingtip position
const TIP_Z = 1.4;

export default function ShipFx() {
  const keys = useControls();
  const field = useRef();
  const shell = useRef();
  const light = useRef();
  const flames = useRef([]);
  const level = useRef(0);

  useFrame(({ clock }, dt) => {
    const S = useGame.getState();
    const flying = S.phase === "playing" && S.mode === "flight";
    const want = flying ? S.jumpPct / 100 : 0;
    level.current += (want - level.current) * (1 - Math.exp(-8 * dt));
    const c = level.current < 0.01 ? 0 : level.current;
    const t = clock.elapsedTime;

    field.current.visible = c > 0;
    field.current.scale.setScalar(
      1.25 - c * 0.25 + Math.sin(t * 30) * 0.02 * c,
    );
    field.current.rotation.z = t * (1 + c * 4);
    field.current.children[0].material.opacity = c * 0.7;
    shell.current.material.opacity = c * c * 0.25;
    light.current.intensity = c * 60;
    setCharge(c);

    // A pushes the ship left, so the right wingtip fires; D is the mirror image
    const on = [flying && keys.current.KeyD, flying && keys.current.KeyA];
    flames.current.forEach((f, i) => {
      f.visible = !!on[i];
      f.scale.x = 0.8 + Math.random() * 0.4;
    });
  });

  const glow = {
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.AdditiveBlending,
  };
  return (
    <>
      <group ref={field} visible={false}>
        <mesh scale={[4, 1.7, 4]}>
          <icosahedronGeometry args={[1, 2]} />
          <meshBasicMaterial color="#7fe0ff" wireframe {...glow} />
        </mesh>
        <mesh ref={shell} scale={[4, 1.7, 4]}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshBasicMaterial color="#8a7cff" {...glow} />
        </mesh>
      </group>
      <pointLight ref={light} color="#7fe0ff" intensity={0} distance={14} />
      {[-1, 1].map((side, i) => (
        <group key={side} position={[side * TIP_X, 0.03, TIP_Z]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.09, 0.09, 0.22, 10]} />
            <meshStandardMaterial color="#2b323b" metalness={0.7} />
          </mesh>
          {/* flame points outward from the tip */}
          <group ref={(el) => (flames.current[i] = el)} visible={false}>
            <mesh
              position={[side * 0.55, 0, 0]}
              rotation={[0, 0, -side * (Math.PI / 2)]}
            >
              <coneGeometry args={[0.13, 0.9, 10, 1, true]} />
              <meshBasicMaterial color="#5ad1ff" opacity={0.85} {...glow} />
            </mesh>
          </group>
        </group>
      ))}
    </>
  );
}
