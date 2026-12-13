import { useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useControls } from "./useControls";
import { useGame } from "./store";
import EngineTrail from "./EngineTrail";
import { SHIP_START } from "./systemGen";

const CAM_OFFSET = new THREE.Vector3(0, 2.2, 9);
const _desired = new THREE.Vector3();
const _look = new THREE.Vector3();
const _up = new THREE.Vector3();

const MAX_SPEED = 120;
const BOOST_SPEED = 400;
const BASE_FOV = 70;
const BOOST_FOV = 88;

export default function Ship() {
  const ref = useRef();
  const speed = useRef(0);
  const keys = useControls();
  // Start by facing the sun
  useEffect(() => {
    const m = new THREE.Matrix4().lookAt(
      new THREE.Vector3(...SHIP_START),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 1, 0),
    );
    ref.current.quaternion.setFromRotationMatrix(m);
  }, []);

  useFrame((state, dt) => {
    const ship = ref.current;
    const cam = state.camera;
    const { phase, setSpeed, setBoosting } = useGame.getState();
    const k = keys.current;

    // ---------- MENU: slow cinematic orbit around the ship ----------
    if (phase === "menu") {
      const t = state.clock.elapsedTime * 0.12;
      _desired.set(
        ship.position.x + Math.sin(t) * 10,
        ship.position.y + 2.5,
        ship.position.z + Math.cos(t) * 10,
      );
      cam.position.lerp(_desired, 1 - Math.exp(-3 * dt));
      cam.up.set(0, 1, 0);
      cam.lookAt(ship.position);
      cam.fov = THREE.MathUtils.lerp(cam.fov, BASE_FOV, 1 - Math.exp(-4 * dt));
      cam.updateProjectionMatrix();
      setBoosting(false);
      return;
    }

    // ---------- PLAYING ----------
    const turn = 1.3 * dt;
    if (k.KeyA) ship.rotateY(turn);
    if (k.KeyD) ship.rotateY(-turn);
    if (k.ArrowUp) ship.rotateX(turn);
    if (k.ArrowDown) ship.rotateX(-turn);
    if (k.KeyQ) ship.rotateZ(turn);
    if (k.KeyE) ship.rotateZ(-turn);

    const shift = k.ShiftLeft || k.ShiftRight;
    const max = shift ? BOOST_SPEED : MAX_SPEED;
    if (k.KeyW) speed.current += (shift ? 140 : 50) * dt;
    if (k.KeyS) speed.current -= 60 * dt;
    if (!k.KeyW && !k.KeyS) speed.current *= 1 - 0.15 * dt;
    speed.current = THREE.MathUtils.clamp(speed.current, 0, max);

    ship.translateZ(-speed.current * dt);
    setSpeed(Math.round(speed.current));
    setBoosting(!!shift && !!k.KeyW && speed.current > MAX_SPEED);

    // Chase camera
    _desired.copy(CAM_OFFSET);
    ship.localToWorld(_desired);
    cam.position.lerp(_desired, 1 - Math.exp(-6 * dt));
    _up.set(0, 1, 0).applyQuaternion(ship.quaternion);
    cam.up.copy(_up);
    _look.set(0, 0, -20);
    ship.localToWorld(_look);
    cam.lookAt(_look);

    // FOV kick when boosting
    const targetFov = speed.current > MAX_SPEED ? BOOST_FOV : BASE_FOV;
    cam.fov = THREE.MathUtils.lerp(cam.fov, targetFov, 1 - Math.exp(-4 * dt));
    cam.updateProjectionMatrix();
  });

  return (
    <>
      <group ref={ref} position={SHIP_START}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.8, 4, 8]} />
          <meshStandardMaterial
            color="#9fb4c8"
            metalness={0.8}
            roughness={0.3}
          />
        </mesh>
        <mesh position={[0, 0, 0.8]}>
          <boxGeometry args={[4, 0.12, 1.4]} />
          <meshStandardMaterial
            color="#5b7289"
            metalness={0.7}
            roughness={0.4}
          />
        </mesh>
        <mesh position={[0, 0, 2.1]}>
          <sphereGeometry args={[0.35, 16, 16]} />
          <meshBasicMaterial color="#5ad1ff" toneMapped={false} />
        </mesh>
        <pointLight
          position={[0, 0, 2.5]}
          color="#5ad1ff"
          intensity={8}
          distance={12}
        />
      </group>
      <EngineTrail target={ref} speedRef={speed} />
    </>
  );
}
