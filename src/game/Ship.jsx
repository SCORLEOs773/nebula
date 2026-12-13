import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useControls } from "./useControls";
import { useGame } from "./store";

const CAM_OFFSET = new THREE.Vector3(0, 2.2, 9);
const _desired = new THREE.Vector3();
const _look = new THREE.Vector3();
const _up = new THREE.Vector3();

const MAX_SPEED = 80;
const BOOST_SPEED = 220;

export default function Ship() {
  const ref = useRef();
  const speed = useRef(0);
  const keys = useControls();
  const setSpeed = useGame((s) => s.setSpeed);

  useFrame((state, dt) => {
    const ship = ref.current;
    const k = keys.current;
    const turn = 1.3 * dt;

    // Rotation
    if (k.KeyA) ship.rotateY(turn);
    if (k.KeyD) ship.rotateY(-turn);
    if (k.ArrowUp) ship.rotateX(turn);
    if (k.ArrowDown) ship.rotateX(-turn);
    if (k.KeyQ) ship.rotateZ(turn);
    if (k.KeyE) ship.rotateZ(-turn);

    // Thrust
    const max = k.ShiftLeft || k.ShiftRight ? BOOST_SPEED : MAX_SPEED;
    if (k.KeyW) speed.current += 40 * dt;
    if (k.KeyS) speed.current -= 60 * dt;
    if (!k.KeyW && !k.KeyS) speed.current *= 1 - 0.15 * dt;
    speed.current = THREE.MathUtils.clamp(speed.current, 0, max);

    ship.translateZ(-speed.current * dt);
    setSpeed(Math.round(speed.current));

    // Chase camera
    _desired.copy(CAM_OFFSET);
    ship.localToWorld(_desired);
    const cam = state.camera;
    cam.position.lerp(_desired, 1 - Math.exp(-6 * dt));
    _up.set(0, 1, 0).applyQuaternion(ship.quaternion);
    cam.up.copy(_up);
    _look.set(0, 0, -20);
    ship.localToWorld(_look);
    cam.lookAt(_look);
  });

  return (
    <group ref={ref} position={[0, 0, 600]}>
      {/* Hull */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.8, 4, 8]} />
        <meshStandardMaterial color="#9fb4c8" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* Wings */}
      <mesh position={[0, 0, 0.8]}>
        <boxGeometry args={[4, 0.12, 1.4]} />
        <meshStandardMaterial color="#5b7289" metalness={0.7} roughness={0.4} />
      </mesh>
      {/* Engine glow */}
      <mesh position={[0, 0, 2.1]}>
        <sphereGeometry args={[0.35, 16, 16]} />
        <meshBasicMaterial color="#5ad1ff" />
      </mesh>
      <pointLight
        position={[0, 0, 2.5]}
        color="#5ad1ff"
        intensity={8}
        distance={12}
      />
    </group>
  );
}
