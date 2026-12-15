import { useRef, useMemo, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  useGame,
  collectFragment,
  inspectWreck,
  reachDoor,
  enterInterior,
  mineNode,
} from "./store";
import { SYSTEM, surfaceGravity } from "./systemGen";
import {
  heightAt,
  fbm2,
  SITES,
  FRAGMENT_SPOTS,
  SURFACE_LIMIT,
  SURFACE_SIZE,
  makeRocks,
  styleFor,
  NODES,
} from "./terrain";
import { useControls } from "./useControls";
import { mouse } from "./input";
import { surfacePose, interiorPose } from "./save";
import { FRAGMENTS } from "./lore";
import { setWind, footstep, doorPulse, jumpSound, landThud } from "./audio";
import Atmosphere from "./Atmosphere";

const ANCHOR = SYSTEM.planets.find((p) => p.anchor);
const SUN_DIR = new THREE.Vector3(0.55, 0.38, 0.45).normalize();
const SENS = 0.0022;
const GRAVITY = surfaceGravity(ANCHOR); // m/s², from the planet's size
const JUMP_V = 5.6; // jump takeoff speed; height = v² / (2g)
const clamp = THREE.MathUtils.clamp;

// ---------------- Terrain ----------------
function Terrain({ style }) {
  const geo = useMemo(() => {
    const seg = 230;
    const g = new THREE.PlaneGeometry(SURFACE_SIZE, SURFACE_SIZE, seg, seg);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++)
      pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
    g.computeVertexNormals();
    const nor = g.attributes.normal;
    const stops = style.ground.map((c) => new THREE.Color(c));
    const c = new THREE.Color();
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i);
      const t = clamp((pos.getY(i) + 30) / 120, 0, 1);
      const f = t * (stops.length - 1);
      const i0 = Math.floor(f);
      const i1 = Math.min(stops.length - 1, i0 + 1);
      c.copy(stops[i0]).lerp(stops[i1], f - i0);
      const slope = 1 - nor.getY(i);
      const dark = 1 - Math.min(0.55, slope * 1.6);
      const grain = 0.88 + 0.24 * fbm2(x * 0.05, z * 0.05, 5, 3);
      c.multiplyScalar(dark * grain);
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    return g;
  }, [style]);

  return (
    <mesh geometry={geo}>
      <meshStandardMaterial vertexColors roughness={1} metalness={0} />
    </mesh>
  );
}

function Rocks({ style }) {
  const ref = useRef();
  const rocks = useMemo(() => makeRocks(320), []);
  useEffect(() => {
    const o = new THREE.Object3D();
    rocks.forEach((r, i) => {
      o.position.set(r.x, r.y + r.s * 0.25, r.z);
      o.rotation.set(r.rx, r.ry, 0);
      o.scale.set(r.s, r.s * 0.7, r.s * 1.1);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [rocks]);
  return (
    <instancedMesh ref={ref} args={[null, null, rocks.length]}>
      <icosahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color={style.rock} roughness={1} flatShading />
    </instancedMesh>
  );
}

// ---------------- Sky, sun, dust ----------------
const skyVert = `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const skyFrag = `uniform vec3 top; uniform vec3 bottom; varying vec3 vP;
void main(){ float h = clamp(normalize(vP).y, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, pow(h, 0.5)), 1.0); }`;

function Sky({ style }) {
  const group = useRef();
  const uniforms = useMemo(
    () => ({
      top: { value: new THREE.Color(style.zenith) },
      bottom: { value: new THREE.Color(style.horizon) },
    }),
    [style],
  );
  useFrame(({ camera }) => group.current.position.copy(camera.position));
  const sunPos = SUN_DIR.clone().multiplyScalar(3000).toArray();
  return (
    <group ref={group}>
      <mesh renderOrder={-10}>
        <sphereGeometry args={[4000, 32, 16]} />
        <shaderMaterial
          side={THREE.BackSide}
          depthWrite={false}
          uniforms={uniforms}
          vertexShader={skyVert}
          fragmentShader={skyFrag}
        />
      </mesh>
      <group position={sunPos}>
        <mesh>
          <sphereGeometry args={[110, 24, 24]} />
          <meshBasicMaterial color={style.sun} toneMapped={false} fog={false} />
        </mesh>
        <Atmosphere radius={190} color={style.sun} strength={1.1} />
      </group>
    </group>
  );
}

function Dust({ color }) {
  const ref = useRef();
  const N = 500;
  const pos = useMemo(() => {
    const a = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      a[i * 3] = (Math.random() - 0.5) * 80;
      a[i * 3 + 1] = Math.random() * 20;
      a[i * 3 + 2] = (Math.random() - 0.5) * 80 - 14;
    }
    return a;
  }, []);
  useFrame(({ camera }, dt) => {
    const arr = ref.current.geometry.attributes.position.array;
    for (let i = 0; i < N; i++) {
      arr[i * 3] += dt * 2.4;
      arr[i * 3 + 1] += Math.sin(i + arr[i * 3]) * dt * 0.2;
      const dx = arr[i * 3] - camera.position.x;
      const dy = arr[i * 3 + 1] - camera.position.y;
      const dz = arr[i * 3 + 2] - camera.position.z;
      if (dx > 40) arr[i * 3] -= 80;
      else if (dx < -40) arr[i * 3] += 80;
      if (dy > 12) arr[i * 3 + 1] -= 24;
      else if (dy < -12) arr[i * 3 + 1] += 24;
      if (dz > 40) arr[i * 3 + 2] -= 80;
      else if (dz < -40) arr[i * 3 + 2] += 80;
    }
    ref.current.geometry.attributes.position.needsUpdate = true;
  });
  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.14}
        color={color}
        transparent
        opacity={0.55}
        depthWrite={false}
      />
    </points>
  );
}

// ---------------- Set pieces ----------------
function ParkedShip() {
  const y = SITES.ship.h;
  return (
    <group
      position={[SITES.ship.x, y + 3, SITES.ship.z]}
      scale={3}
      rotation={[0.04, 0, 0]}
    >
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.8, 4, 8]} />
        <meshStandardMaterial color="#9fb4c8" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.8]}>
        <boxGeometry args={[4, 0.12, 1.4]} />
        <meshStandardMaterial color="#5b7289" metalness={0.7} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 2.1]}>
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshBasicMaterial color="#2a6a80" toneMapped={false} />
      </mesh>
      {[
        [-0.9, 0.6],
        [0.9, 0.6],
        [0, -1.0],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, -0.75, z]}>
          <cylinderGeometry args={[0.05, 0.07, 0.5, 8]} />
          <meshStandardMaterial
            color="#2c3744"
            metalness={0.6}
            roughness={0.5}
          />
        </mesh>
      ))}
    </group>
  );
}

function Wreck() {
  const { x, z, h } = SITES.wreck;
  const found = useGame((s) => s.wreckFound);
  const beam = useRef();
  const lamp = useRef();
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (beam.current)
      beam.current.material.opacity = found ? 0 : 0.14 + 0.08 * Math.sin(t * 3);
    if (lamp.current) lamp.current.visible = !found && Math.sin(t * 3) > -0.2;
  });
  const metal = { color: "#5c6470", metalness: 0.7, roughness: 0.65 };
  return (
    <group position={[x, h, z]}>
      <group position={[0, 1.4, 0]} rotation={[0.1, 0.6, 0.18]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[3, 3, 20, 16]} />
          <meshStandardMaterial {...metal} />
        </mesh>
        <mesh position={[10, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[3.15, 3.15, 1.2, 16]} />
          <meshStandardMaterial color="#2c2724" roughness={1} />
        </mesh>
        <mesh position={[-2, -0.8, 5]} rotation={[0.2, 0.3, -0.4]}>
          <boxGeometry args={[12, 0.4, 6]} />
          <meshStandardMaterial {...metal} color="#4a525d" />
        </mesh>
        <mesh position={[-13, -1.2, 7]} rotation={[0.3, 1.0, 1.2]}>
          <coneGeometry args={[2.6, 6, 10]} />
          <meshStandardMaterial {...metal} color="#6a7380" />
        </mesh>
      </group>
      {[
        [8, 3],
        [-9, -6],
        [12, -5],
        [-4, 9],
        [5, -10],
        [-14, 4],
      ].map(([dx, dz], i) => (
        <mesh key={i} position={[dx, 0.4, dz]} rotation={[i, i * 1.3, i * 0.4]}>
          <boxGeometry args={[1 + (i % 3), 0.5, 0.8 + (i % 2)]} />
          <meshStandardMaterial {...metal} color="#4a4540" />
        </mesh>
      ))}
      <mesh ref={beam} position={[0, 22, 0]}>
        <cylinderGeometry args={[0.35, 0.35, 44, 8, 1, true]} />
        <meshBasicMaterial
          color="#ffb347"
          transparent
          opacity={0.15}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
          fog={false}
        />
      </mesh>
      <mesh ref={lamp} position={[0, 4.6, 0]}>
        <sphereGeometry args={[0.35, 12, 12]} />
        <meshBasicMaterial color="#ffb347" toneMapped={false} />
      </mesh>
    </group>
  );
}

function Fragments() {
  const got = useGame((s) => s.fragments);
  const refs = useRef([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    refs.current.forEach((m, i) => {
      if (!m) return;
      m.rotation.y = t * 1.2 + i;
      m.position.y = FRAGMENT_SPOTS[i].y + 1.5 + Math.sin(t * 1.6 + i) * 0.25;
    });
  });
  return FRAGMENT_SPOTS.map((s, i) =>
    got[FRAGMENTS[i].id] ? null : (
      <group key={i} position={[s.x, 0, s.z]}>
        <mesh ref={(el) => (refs.current[i] = el)} position={[0, s.y + 1.5, 0]}>
          <octahedronGeometry args={[0.55, 0]} />
          <meshBasicMaterial color="#8fe8ff" toneMapped={false} />
        </mesh>
        <mesh position={[0, s.y + 8, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 16, 6, 1, true]} />
          <meshBasicMaterial
            color="#5ad1ff"
            transparent
            opacity={0.4}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
            fog={false}
          />
        </mesh>
      </group>
    ),
  );
}

const RING_Y = 14; // ring centre height: the lower half is buried, leaving a walkable opening

function Nodes() {
  const got = useGame((s) => s.nodes);
  const refs = useRef([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    refs.current.forEach((g, i) => {
      if (g) g.children[1].scale.setScalar(1 + Math.sin(t * 2 + i) * 0.18);
    });
  });
  return NODES.map((n, i) =>
    got[n.id] ? null : (
      <group
        key={n.id}
        ref={(el) => (refs.current[i] = el)}
        position={[n.x, n.y, n.z]}
      >
        {n.kind === "ferrite" ? (
          <mesh position={[0, 0.6, 0]} rotation={[0.3, i, 0.2]}>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#5a3c2c" roughness={0.9} flatShading />
          </mesh>
        ) : (
          <group position={[0, 0.7, 0]} rotation={[0.1, i, 0]}>
            <mesh position={[0, 0, 0]} rotation={[0, 0, 0.15]}>
              <octahedronGeometry args={[0.7, 0]} />
              <meshBasicMaterial color="#6fe0ff" toneMapped={false} />
            </mesh>
            <mesh
              position={[0.7, -0.2, 0.2]}
              rotation={[0, 0, -0.5]}
              scale={[0.5, 0.9, 0.5]}
            >
              <octahedronGeometry args={[0.7, 0]} />
              <meshBasicMaterial color="#4fb8e0" toneMapped={false} />
            </mesh>
          </group>
        )}
        <mesh position={[0, 1.8, 0]}>
          <sphereGeometry args={[0.2, 10, 10]} />
          <meshBasicMaterial
            color={n.kind === "ferrite" ? "#ff9a5a" : "#bff4ff"}
            toneMapped={false}
          />
        </mesh>
      </group>
    ),
  );
}

function Door() {
  const { x, z, h } = SITES.door;
  const ringMat = useRef();
  const discMat = useRef();
  const lastPulse = useRef(-1);
  const glyphMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#ffb347", toneMapped: false }),
    [],
  );
  const glyphs = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        return { x: Math.cos(a) * 22, y: RING_Y + Math.sin(a) * 22, rot: a };
      }),
    [],
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const ph = t % 47; // the 47-second pulse
    const pulse = ph < 4 ? Math.sin((ph / 4) * Math.PI) : 0;
    const k = 1 + pulse * 2.2 + Math.sin(t * 1.3) * 0.1;
    ringMat.current.color.setRGB(0.35 * k, 0.82 * k, 1 * k);
    glyphMat.color.setRGB(1 * k, 0.7 * k, 0.28 * k);
    discMat.current.opacity = 0.07 + pulse * 0.28 + Math.sin(t * 0.8) * 0.01;

    const idx = Math.floor(t / 47);
    if (ph < 0.3 && lastPulse.current !== idx) {
      lastPulse.current = idx;
      if (useGame.getState().phase === "playing") {
        const d = state.camera.position.distanceTo(new THREE.Vector3(x, h, z));
        doorPulse(clamp(1 - d / 700, 0.15, 1));
      }
    }
  });

  const dark = { color: "#10141c", metalness: 0.9, roughness: 0.35 };
  return (
    <group position={[x, h, z]}>
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[40, 44, 0.3, 48]} />
        <meshStandardMaterial color="#0d1118" metalness={0.6} roughness={0.5} />
      </mesh>
      <mesh position={[0, RING_Y, 0]}>
        <torusGeometry args={[22, 3, 20, 96]} />
        <meshStandardMaterial {...dark} />
      </mesh>
      <mesh position={[0, RING_Y, 0.3]}>
        <torusGeometry args={[19.2, 0.35, 12, 96]} />
        <meshBasicMaterial ref={ringMat} color="#5ad1ff" toneMapped={false} />
      </mesh>
      {glyphs.map((g, i) => (
        <mesh
          key={i}
          position={[g.x, g.y, 3.15]}
          rotation={[0, 0, g.rot + Math.PI / 2]}
          material={glyphMat}
        >
          <boxGeometry args={[1.0, 3.0, 0.4]} />
        </mesh>
      ))}
      <mesh position={[0, RING_Y, 0.2]}>
        <circleGeometry args={[19, 64]} />
        <meshBasicMaterial
          ref={discMat}
          color="#5ad1ff"
          transparent
          opacity={0.08}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
          fog={false}
        />
      </mesh>
      {[-46, 46].map((mx, i) => (
        <mesh
          key={i}
          position={[mx, 21, -6]}
          rotation={[0, 0, mx > 0 ? 0.04 : -0.04]}
        >
          <boxGeometry args={[5, 42, 5]} />
          <meshStandardMaterial {...dark} />
        </mesh>
      ))}
      {/* Beam: visible from anywhere on the plain */}
      <mesh position={[0, 476, 0]}>
        <cylinderGeometry args={[1.1, 1.1, 900, 12, 1, true]} />
        <meshBasicMaterial
          color="#5ad1ff"
          transparent
          opacity={0.16}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
          fog={false}
        />
      </mesh>
      <pointLight
        position={[0, 20, 8]}
        color="#5ad1ff"
        intensity={1.2}
        decay={0}
        distance={140}
      />
    </group>
  );
}

// ---------------- Player (first person) ----------------
function Player() {
  const keys = useControls();
  const { camera } = useThree();
  const st = useRef({
    x: 0,
    z: -14,
    yaw: 0,
    pitch: 0,
    y: 0,
    vx: 0,
    vz: 0,
    vy: 0,
    air: false,
    bob: 0,
    step: 0,
    e: false,
    hudT: 0,
    lifting: false,
  });

  useEffect(() => {
    const s = st.current;
    if (surfacePose.valid) {
      s.x = surfacePose.x;
      s.z = surfacePose.z;
      s.yaw = surfacePose.yaw;
    } else {
      s.x = 0;
      s.z = -14;
      s.yaw = 0;
    }
    s.y = heightAt(s.x, s.z) + 1.75;
    camera.rotation.order = "YXZ";
    camera.up.set(0, 1, 0);
    camera.fov = 72;
    camera.updateProjectionMatrix();
    camera.position.set(s.x, s.y, s.z);
    return () => {
      setWind(0);
      camera.rotation.order = "XYZ";
      useGame.setState({ prompt: null, surf: null });
    };
  }, [camera]);

  useFrame((state, delta) => {
    const S = useGame.getState();
    if (S.phase !== "playing") return;
    const dt = Math.min(delta, 0.05);
    const s = st.current;
    const k = keys.current;

    // Look
    s.yaw -= clamp(mouse.dx, -200, 200) * SENS;
    s.pitch = clamp(s.pitch - clamp(mouse.dy, -200, 200) * SENS, -1.45, 1.45);
    mouse.dx = 0;
    mouse.dy = 0;

    // Move
    let fx = 0,
      fz = 0;
    if (!s.lifting) {
      if (k.KeyW) fz += 1;
      if (k.KeyS) fz -= 1;
      if (k.KeyD) fx += 1;
      if (k.KeyA) fx -= 1;
    }
    const len = Math.hypot(fx, fz) || 1;
    const run = !!(k.ShiftLeft || k.ShiftRight);
    const sp = run ? 13 : 6.5;
    const sin = Math.sin(s.yaw),
      cos = Math.cos(s.yaw);
    const tx = ((-sin * fz + cos * fx) / len) * sp;
    const tz = ((-cos * fz - sin * fx) / len) * sp;
    const a = 1 - Math.exp(-10 * dt);
    s.vx += (tx - s.vx) * a;
    s.vz += (tz - s.vz) * a;

    const nx = s.x + s.vx * dt;
    const nz = s.z + s.vz * dt;
    const dist = Math.hypot(nx - s.x, nz - s.z);
    if (dist > 1e-4 && (heightAt(nx, nz) - heightAt(s.x, s.z)) / dist > 1.0) {
      s.vx *= 0.2; // too steep
      s.vz *= 0.2;
    } else {
      s.x = nx;
      s.z = nz;
    }
    const r = Math.hypot(s.x, s.z);
    if (r > SURFACE_LIMIT) {
      s.x *= SURFACE_LIMIT / r;
      s.z *= SURFACE_LIMIT / r;
    }
    // Solid: the ship, the door, the wreck
    const push = (cx, cz, rad) => {
      const dx = s.x - cx,
        dz = s.z - cz;
      const d = Math.hypot(dx, dz);
      if (d < rad && d > 0.001) {
        s.x = cx + (dx / d) * rad;
        s.z = cz + (dz / d) * rad;
      }
    };
    push(SITES.ship.x, SITES.ship.z, 6);
    push(SITES.wreck.x, SITES.wreck.z, 8);
    const D = SITES.door;
    // The ring's legs are solid, but the opening between them is a way in
    const adx = Math.abs(s.x - D.x);
    if (adx > 14 && adx < 27 && Math.abs(s.z - D.z) < 5)
      s.z = s.z > D.z ? D.z + 5 : D.z - 5;
    if (!s.lifting && adx < 13 && s.z < D.z + 1.5 && s.z > D.z - 10) {
      s.lifting = true;
      interiorPose.valid = false;
      useGame.setState({ fade: 1, prompt: null });
      setTimeout(() => enterInterior(), 1400);
    }

    // Ground, jumping (gravity depends on the planet), head bob, footsteps
    const ground = heightAt(s.x, s.z) + 1.75;
    if (s.air) {
      s.vy -= GRAVITY * dt;
      s.y += s.vy * dt;
      if (s.y <= ground) {
        landThud(-s.vy / 6);
        s.y = ground;
        s.vy = 0;
        s.air = false;
      }
    } else {
      s.y += (ground - s.y) * (1 - Math.exp(-14 * dt));
      if (k.Space && !s.lifting) {
        s.vy = JUMP_V;
        s.air = true;
        jumpSound();
      }
    }
    const spd = Math.hypot(s.vx, s.vz);
    if (!s.air) {
      s.bob += spd * dt * 0.9;
      s.step += spd * dt;
      if (s.step > (run ? 3.4 : 2.4)) {
        s.step = 0;
        footstep(run);
      }
    }
    const bobAmp = s.air ? 0 : 0.05 * Math.min(1, spd / 6);
    camera.position.set(s.x, s.y + Math.sin(s.bob * 2.4) * bobAmp, s.z);
    camera.rotation.set(s.pitch, s.yaw, 0);
    camera.fov += ((spd > 8 ? 78 : 72) - camera.fov) * (1 - Math.exp(-5 * dt));
    camera.updateProjectionMatrix();
    setWind(0.5);

    surfacePose.x = s.x;
    surfacePose.z = s.z;
    surfacePose.yaw = s.yaw;
    surfacePose.valid = true;

    // Interaction
    const near = (ax, az) => Math.hypot(s.x - ax, s.z - az);
    let prompt = null;
    let action = null;
    if (near(SITES.ship.x, SITES.ship.z) < 11) {
      prompt = "E · BOARD SHIP AND LIFT OFF";
      action = () => {
        s.lifting = true;
        useGame.setState({ fade: 1, prompt: null });
        setTimeout(() => useGame.setState({ liftoffRequested: true }), 1500);
      };
    }
    if (!S.wreckFound && near(SITES.wreck.x, SITES.wreck.z) < 13) {
      prompt = "E · INSPECT THE WRECKAGE";
      action = inspectWreck;
    }
    let fragDist = null;
    FRAGMENTS.forEach((f, i) => {
      if (S.fragments[f.id]) return;
      const d = near(FRAGMENT_SPOTS[i].x, FRAGMENT_SPOTS[i].z);
      if (fragDist === null || d < fragDist) fragDist = d;
      if (d < 4.5) {
        prompt = "E · RECOVER DATA FRAGMENT";
        action = () => collectFragment(f);
      }
    });
    let nodeDist = null;
    NODES.forEach((n) => {
      if (S.nodes[n.id]) return;
      const d = near(n.x, n.z);
      if (nodeDist === null || d < nodeDist) nodeDist = d;
      if (d < 4.2) {
        prompt = `E · EXTRACT ${n.kind.toUpperCase()} (+${n.amount})`;
        action = () => mineNode(n);
      }
    });
    if (s.lifting) prompt = null;
    if (prompt !== S.prompt) useGame.setState({ prompt });
    const e = !!k.KeyE;
    if (e && !s.e && action && !s.lifting) action();
    s.e = e;

    if (near(D.x, D.z) < 42) reachDoor();

    // HUD info, 10x per second
    s.hudT -= dt;
    if (s.hudT <= 0) {
      s.hudT = 0.1;
      const dx = D.x - s.x,
        dz = D.z - s.z;
      let rel = Math.atan2(-dx, -dz) - s.yaw;
      rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      useGame.setState({
        surf: {
          door: Math.round(Math.hypot(dx, dz)),
          rel,
          frag: fragDist === null ? null : Math.round(fragDist),
          node: nodeDist === null ? null : Math.round(nodeDist),
        },
      });
    }
  });

  return null;
}

export default function Surface() {
  const style = styleFor(ANCHOR.type);
  return (
    <>
      <color attach="background" args={[style.horizon]} />
      <fog attach="fog" args={[style.horizon, 50, 900]} />
      <hemisphereLight args={[style.horizon, style.rock, 0.8]} />
      <directionalLight
        position={SUN_DIR.clone().multiplyScalar(500).toArray()}
        intensity={2.4}
        color={style.sun}
      />
      <Sky style={style} />
      <Terrain style={style} />
      <Rocks style={style} />
      <Dust color={style.horizon} />
      <ParkedShip />
      <Wreck />
      <Fragments />
      <Nodes />
      <Door />
      <Player />
    </>
  );
}
