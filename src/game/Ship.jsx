import { useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useControls } from "./useControls";
import { useGame, playTransmissions, unlock } from "./store";
import { SHIP_START, SYSTEM, planetPos } from "./systemGen";
import { mouse } from "./input";
import { shipPose, surfacePose } from "./save";
import {
  setEngine,
  boostWhoosh,
  setReentry,
  descentStart,
  touchdown,
} from "./audio";
import { descentTransmissions, landingTransmissions } from "./lore";
import EngineTrail from "./EngineTrail";
import ShipModel from "./ShipModel";
import ShipFx from "./ShipFx";
import { ENGINE } from "./upgrades";
import { safeArrival } from "./universe";

const ANCHOR = SYSTEM.planets.find((p) => p.anchor);
// The world being landed on: the signal planet in the story, the chosen world in DRIFT
const landPlanet = (S) =>
  S.gameMode === "adventure"
    ? SYSTEM.planets.find((p) => p.id === S.landId) || ANCHOR
    : ANCHOR;
const LAND_RANGE = 450; // metres from the planet's surface

const CAM_OFFSET = new THREE.Vector3(0, 2.2, 9);
const _desired = new THREE.Vector3();
const _look = new THREE.Vector3();
const _up = new THREE.Vector3();
const _pos = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const Y = new THREE.Vector3(0, 1, 0);

let MAX_SPEED = 120;
let BOOST_SPEED = 400;
const BASE_FOV = 70;
const BOOST_FOV = 88;
const MOUSE_SENS = 0.0022; // raise for faster turning
const INVERT_Y = false; // true = mouse up pitches nose down (flight-stick style)
const STRAFE_SPEED = 35;

function chaseCam(cam, ship, dt, rate = 6) {
  ship.updateMatrixWorld();
  _desired.copy(CAM_OFFSET);
  ship.localToWorld(_desired);
  cam.position.lerp(_desired, 1 - Math.exp(-rate * dt));
  _up.set(0, 1, 0).applyQuaternion(ship.quaternion);
  cam.up.copy(_up);
  _look.set(0, 0, -20);
  ship.localToWorld(_look);
  cam.lookAt(_look);
}

export default function Ship() {
  const ref = useRef();
  const plasma = useRef();
  const speed = useRef(0);
  const wasBoost = useRef(false);
  const lastHeat = useRef(0);
  const lastFade = useRef(0);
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

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const ship = ref.current;
    const cam = state.camera;
    const S = useGame.getState();
    const k = keys.current;
    const onSurface = S.mode === "surface" || S.mode === "interior";
    MAX_SPEED = ENGINE[S.upgrades.engine].max;
    BOOST_SPEED = ENGINE[S.upgrades.engine].boost;

    // Mouse movement belongs to the player on foot, so only flight reads it here
    let mdx = 0;
    let mdy = 0;
    if (!onSurface) {
      mdx = Math.max(-200, Math.min(200, mouse.dx));
      mdy = Math.max(-200, Math.min(200, mouse.dy));
      mouse.dx = 0;
      mouse.dy = 0;
    }

    // A jump hands the ship its arrival pose
    if (S.arrival) {
      shipPose.pending = safeArrival(S.arrival, state.clock.elapsedTime);
      useGame.setState({ arrival: null });
    }

    // A loaded save moves the ship to where you left it
    if (shipPose.pending) {
      const p = shipPose.pending;
      ship.position.fromArray(p.pos);
      ship.quaternion.fromArray(p.quat);
      ship.updateMatrixWorld();
      speed.current = 0;
      _desired.copy(CAM_OFFSET);
      ship.localToWorld(_desired);
      cam.position.copy(_desired);
      shipPose.pending = null;
    }
    // Record the live pose for the autosave
    shipPose.t = state.clock.elapsedTime;
    ship.position.toArray(shipPose.pos);
    ship.quaternion.toArray(shipPose.quat);

    ship.visible = !onSurface;

    // ---------- MENU / PAUSED ----------
    if (S.phase === "menu") {
      S.setBoosting(false);
      setEngine(0, false, false);
      setReentry(0);
      wasBoost.current = false;
      if (onSurface) return; // the surface scene keeps its own frozen camera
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
      return;
    }

    // ---------- ON THE SURFACE: Surface.jsx runs the camera ----------
    if (onSurface) {
      setEngine(0, false, false);
      setReentry(0);
      if (S.liftoffRequested) {
        const LP = landPlanet(S);
        planetPos(LP, state.clock.elapsedTime, _pos);
        _dir.set(0.5, 0.45, 0.74).normalize();
        ship.position.copy(_pos).addScaledVector(_dir, LP.radius + 180);
        _m.lookAt(ship.position, _pos, Y);
        ship.quaternion.setFromRotationMatrix(_m);
        ship.updateMatrixWorld();
        speed.current = 0;
        _desired.copy(CAM_OFFSET);
        ship.localToWorld(_desired);
        cam.position.copy(_desired);
        cam.fov = BASE_FOV;
        cam.updateProjectionMatrix();
        surfacePose.valid = false;
        useGame.setState({
          mode: "flight",
          liftoffRequested: false,
          heat: 0,
          fade: 0,
          speed: 0,
          prompt: null,
          surf: null,
        });
      }
      return;
    }

    // ---------- DESCENT: autopilot to the surface ----------
    if (S.mode === "descent") {
      const LP = landPlanet(S);
      planetPos(LP, state.clock.elapsedTime, _pos);
      _dir.copy(_pos).sub(ship.position);
      const surf = _dir.length() - LP.radius;
      _dir.normalize();

      _m.lookAt(ship.position, _pos, Y);
      _q.setFromRotationMatrix(_m);
      ship.quaternion.slerp(_q, 1 - Math.exp(-2.5 * dt));

      const target = Math.max(9, surf * 0.35);
      speed.current += (target - speed.current) * (1 - Math.exp(-1.5 * dt));
      speed.current = Math.min(speed.current, Math.max(9, surf * 0.8));
      ship.position.addScaledVector(_dir, speed.current * dt);

      const heat = THREE.MathUtils.smoothstep(120 - surf, 0, 110);
      const fade = THREE.MathUtils.smoothstep(18 - surf, 0, 12);

      setReentry(heat);
      setEngine(0.15 + heat * 0.2, false, true);
      S.setSpeed(Math.round(speed.current));

      if (plasma.current) {
        plasma.current.material.opacity = heat * 0.75;
        plasma.current.scale.setScalar(1 + heat * 0.7);
      }

      const h = Math.round(heat * 50) / 50;
      if (h !== lastHeat.current) {
        lastHeat.current = h;
        useGame.setState({ heat: h });
      }
      const f = Math.round(fade * 50) / 50;
      if (f !== lastFade.current) {
        lastFade.current = f;
        useGame.setState({ fade: f });
      }

      chaseCam(cam, ship, dt, 8);
      cam.position.x += (Math.random() - 0.5) * 0.35 * heat;
      cam.position.y += (Math.random() - 0.5) * 0.35 * heat;
      cam.position.z += (Math.random() - 0.5) * 0.35 * heat;
      cam.fov = THREE.MathUtils.lerp(
        cam.fov,
        BASE_FOV + 14 * heat,
        1 - Math.exp(-4 * dt),
      );
      cam.updateProjectionMatrix();

      // Touchdown: step out onto the surface
      if (surf <= 6) {
        speed.current = 0;
        if (plasma.current) plasma.current.material.opacity = 0;
        lastHeat.current = 0;
        lastFade.current = 0;
        setReentry(0);
        touchdown();
        unlock("touchdown");
        const first = !S.landedBefore;
        surfacePose.valid = false;
        useGame.setState({
          mode: "surface",
          fade: 0,
          heat: 0,
          speed: 0,
          landedBefore: true,
        });
        if (first && S.gameMode === "story")
          playTransmissions(
            landingTransmissions(ANCHOR, S.playerName || "Pilot"),
            2500,
          );
      }
      return;
    }

    // ---------- FLIGHT ----------
    const sens = MOUSE_SENS * S.settings.mouseSens;
    ship.rotateY(-mdx * sens);
    ship.rotateX(-mdy * sens * (S.settings.invertY ? -1 : 1));

    const turn = 1.3 * dt;
    if (k.KeyQ) ship.rotateZ(turn);
    if (k.KeyE) ship.rotateZ(-turn);
    if (k.ArrowLeft) ship.rotateY(turn);
    if (k.ArrowRight) ship.rotateY(-turn);
    if (k.ArrowUp) ship.rotateX(turn);
    if (k.ArrowDown) ship.rotateX(-turn);

    if (k.KeyA) ship.translateX(-STRAFE_SPEED * dt);
    if (k.KeyD) ship.translateX(STRAFE_SPEED * dt);

    const shift = k.ShiftLeft || k.ShiftRight;
    const max = shift ? BOOST_SPEED : MAX_SPEED;
    if (k.KeyW) speed.current += (shift ? 140 : 50) * dt;
    if (k.KeyS) speed.current -= 60 * dt;
    if (!k.KeyW && !k.KeyS) speed.current *= 1 - 0.15 * dt;
    speed.current = THREE.MathUtils.clamp(speed.current, 0, max);

    ship.translateZ(-speed.current * dt);
    S.setSpeed(Math.round(speed.current));
    if (speed.current > 380) unlock("boost");

    const boostingNow = !!shift && !!k.KeyW && speed.current > MAX_SPEED;
    S.setBoosting(boostingNow);
    if (boostingNow && !wasBoost.current) boostWhoosh();
    wasBoost.current = boostingNow;
    setEngine(speed.current / BOOST_SPEED, boostingNow, true);
    setReentry(0);

    // Landing availability: the signal planet in the story, any rocky world in DRIFT
    let land = null;
    let landSurf = Infinity;
    if (S.gameMode === "story") {
      planetPos(ANCHOR, state.clock.elapsedTime, _pos);
      landSurf = ship.position.distanceTo(_pos) - ANCHOR.radius;
      if (landSurf < LAND_RANGE) land = ANCHOR;
    } else {
      for (const p of SYSTEM.planets) {
        if (p.giant) continue; // gas and ice giants have no surface
        planetPos(p, state.clock.elapsedTime, _pos);
        const d = ship.position.distanceTo(_pos) - p.radius;
        if (d < LAND_RANGE && d < landSurf) {
          land = p;
          landSurf = d;
        }
      }
    }
    const next = !land ? "none" : S.scanned[land.id] ? "ready" : "locked";
    const nextId = land ? land.id : null;
    if (next !== S.landState || nextId !== S.landId)
      useGame.setState({ landState: next, landId: nextId });

    if (k.KeyG && next === "ready") {
      useGame.setState({ mode: "descent", landState: "none" });
      descentStart();
      playTransmissions(descentTransmissions(), 300);
      return;
    }

    chaseCam(cam, ship, dt, 6);

    const targetFov = speed.current > MAX_SPEED ? BOOST_FOV : BASE_FOV;
    cam.fov = THREE.MathUtils.lerp(cam.fov, targetFov, 1 - Math.exp(-4 * dt));
    cam.updateProjectionMatrix();
  });

  return (
    <>
      <group ref={ref} position={SHIP_START}>
        <ShipModel />
        <ShipFx />
        {/* Re-entry plasma shell */}
        <mesh ref={plasma} position={[0, 0, -2.2]}>
          <sphereGeometry args={[1.6, 24, 24]} />
          <meshBasicMaterial
            color="#ff7a2a"
            transparent
            opacity={0}
            toneMapped={false}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>
      <EngineTrail target={ref} speedRef={speed} />
    </>
  );
}
