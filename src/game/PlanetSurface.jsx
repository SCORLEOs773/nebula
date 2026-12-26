import { useRef, useMemo, useEffect, useLayoutEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import * as THREE from "three";
import {
  useGame,
  mineNode,
  investigateFind,
  scanCreature,
  announceLanding,
  recordFlight,
} from "./store";
import { SYSTEM, starPos, planetPos } from "./systemGen";
import { SURFACE_SIZE, SURFACE_LIMIT, fbm2 } from "./terrain";
import { buildWorld } from "./worldgen";
import { useControls } from "./useControls";
import { mouse } from "./input";
import { surfacePose, shipPose } from "./save";
import { setWind, setJet, footstep, jumpSound, landThud } from "./audio";
import Atmosphere from "./Atmosphere";
import { Structure, Flyer } from "./Structures";
import { SurfaceArtifact } from "./Artifacts";
import { Wardens } from "./Wardens";
import { Biome, biome } from "./Biomes";
import { temper } from "./temperament";
import { Realm } from "./Realms";
import { Beast } from "./CreatureArt";
import { ShipBeacon } from "./ShipBeacon";
import { LandedShip } from "./LandedShip";

const SENS = 0.0022;
const JUMP_V = 5.6; // takeoff speed; height = v² / (2g), so low-gravity worlds throw you higher
// jetpack
const FUEL_SECONDS = 8; // flight time on a full tank
const REFILL_SECONDS = 3; // time to refill, standing on the ground
const CLIMB_V = 9;
const CEILING = 40; // metres above the ground
const FLY_SPEED = 24;
const FLY_BOOST = 40; // with Shift
const clamp = THREE.MathUtils.clamp;
const live = {}; // where each creature is right now, so the player can find it

// ---------------- suns: one for every star that is above the horizon ----------------
function computeSuns(planet) {
  const stars = SYSTEM.stars || [];
  const t = shipPose.t;
  const pp = new THREE.Vector3();
  const sp = new THREE.Vector3();
  planetPos(planet, t, pp);
  return stars.slice(0, 4).map((s, i) => {
    starPos(s, t, sp);
    const d = sp.clone().sub(pp);
    const dist = Math.max(200, d.length());
    const az = Math.atan2(d.z, d.x);
    const elev =
      i === 0
        ? 0.3 + ((Math.abs(planet.seed) % 7) / 7) * 0.3
        : -0.1 + (((Math.abs(planet.seed) * (i + 3)) % 11) / 11) * 0.6;
    const dir = new THREE.Vector3(
      Math.cos(az) * Math.cos(elev),
      Math.sin(elev),
      Math.sin(az) * Math.cos(elev),
    );
    return {
      dir,
      color: s.color,
      above: elev > 0.02,
      disc: clamp(3000 * (s.radius / dist) * 0.45, 40, 420),
      power:
        (s.light || 1) *
        clamp(Math.pow(1100 / dist, 0.8), 0.5, 1.6) *
        (i === 0 ? 1 : 0.7),
    };
  });
}

// ---------------- terrain ----------------
function Terrain({ world }) {
  const geo = useMemo(() => {
    const seg = 230;
    const g = new THREE.PlaneGeometry(SURFACE_SIZE, SURFACE_SIZE, seg, seg);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const h = world.height(pos.getX(i), pos.getZ(i));
      pos.setY(i, h);
      if (h < lo) lo = h;
      if (h > hi) hi = h;
    }
    g.computeVertexNormals();
    const nor = g.attributes.normal;
    const st = world.style;
    const stops = st.ground.map((c) => new THREE.Color(c));
    const lava = new THREE.Color("#ff5a1a");
    const vein = new THREE.Color("#20e0ff");
    const c = new THREE.Color();
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const t = clamp((pos.getY(i) - lo) / (hi - lo || 1), 0, 1);
      const f = t * (stops.length - 1);
      const i0 = Math.floor(f);
      c.copy(stops[i0]).lerp(stops[Math.min(stops.length - 1, i0 + 1)], f - i0);
      c.multiplyScalar(
        (1 - Math.min(0.55, (1 - nor.getY(i)) * 1.6)) *
          (0.88 + 0.24 * fbm2(x * 0.05, z * 0.05, 5, 3)),
      );
      if (st.lava && t < 0.26)
        c.lerp(lava, (0.26 - t) / 0.26).multiplyScalar(1 + (0.26 - t) * 3);
      if (
        st.veins &&
        1 - Math.abs(fbm2(x * 0.02, z * 0.02, 9, 3) * 2 - 1) > 0.93
      )
        c.lerp(vein, 0.85);
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    return g;
  }, [world]);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial vertexColors roughness={1} metalness={0} />
    </mesh>
  );
}

function Water({ world }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, world.seaLevel, 0]}>
      <planeGeometry args={[3000, 3000]} />
      <meshStandardMaterial
        color={world.style.sea}
        transparent
        opacity={0.75}
        roughness={0.15}
        metalness={0.1}
        depthWrite={false}
      />
    </mesh>
  );
}

function Rocks({ world }) {
  const ref = useRef();
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    world.rocks.forEach((r, i) => {
      o.position.set(r.x, r.y + r.s * 0.25, r.z);
      o.rotation.set(r.rx, r.ry, 0);
      o.scale.set(r.s, r.s * 0.7, r.s * 1.1);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [world]);
  return (
    <instancedMesh ref={ref} args={[null, null, world.rocks.length]}>
      <icosahedronGeometry args={[1, 0]} />
      <meshStandardMaterial
        color={world.style.rock}
        roughness={1}
        flatShading
      />
    </instancedMesh>
  );
}

// ---------------- sky, with every sun ----------------
const skyVert = `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const skyFrag = `uniform vec3 top; uniform vec3 bottom; varying vec3 vP;
void main(){ float h = clamp(normalize(vP).y, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, pow(h, 0.5)), 1.0); }`;
function Sky({ world, suns }) {
  const group = useRef();
  const st = world.style;
  const uniforms = useMemo(
    () => ({
      top: { value: new THREE.Color(st.zenith) },
      bottom: { value: new THREE.Color(st.horizon) },
    }),
    [st],
  );
  useFrame(({ camera }) => group.current.position.copy(camera.position));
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
      {st.airless && (
        <Stars radius={3500} depth={50} count={3000} factor={6} fade />
      )}
      {suns.map((s, i) => (
        <group key={i} position={s.dir.clone().multiplyScalar(3000).toArray()}>
          <mesh>
            <sphereGeometry args={[s.disc, 24, 24]} />
            <meshBasicMaterial color={s.color} toneMapped={false} fog={false} />
          </mesh>
          <Atmosphere radius={s.disc * 1.7} color={s.color} strength={1.1} />
        </group>
      ))}
    </group>
  );
}

// ---------------- plants and other props ----------------
function Props({ world }) {
  const a = useRef();
  const b = useRef();
  const kind = world.propKind;
  useLayoutEffect(() => {
    if (!kind) return;
    const o = new THREE.Object3D();
    world.props.forEach((p, i) => {
      o.rotation.set(0, p.ry, 0);
      const put = (mesh, y, sx, sy, sz) => {
        o.position.set(p.x, p.y + y * p.s, p.z);
        o.scale.set(sx * p.s, sy * p.s, sz * p.s);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      };
      if (kind === "tree") {
        put(a.current, 2.6, 1.6, 3, 1.6);
        put(b.current, 1.1, 0.25, 2.2, 0.25);
      } else if (kind === "pod") {
        put(a.current, 0.9, 0.9, 1.2, 0.9);
        put(b.current, 0.4, 0.12, 0.8, 0.12);
      } else if (kind === "spire") put(a.current, 1.6, 0.7, 3.5, 0.7);
      else if (kind === "icespire") put(a.current, 1.3, 0.6, 2.8, 0.6);
      else if (kind === "vent") {
        put(a.current, 0.7, 1.4, 1.6, 1.4);
        put(b.current, 1.7, 0.6, 0.6, 0.6);
      }
    });
    [a, b].forEach(
      (m) => m.current && (m.current.instanceMatrix.needsUpdate = true),
    );
  }, [world, kind]);
  if (!kind) return null;
  const n = world.props.length;
  const spireColor =
    world.planet.type === "crystal"
      ? ["#9a8cff", "#5a4bd0"]
      : world.planet.type === "veined"
        ? ["#20c0e0", "#108aa0"]
        : ["#1a2230", "#000000"];
  return (
    <>
      <instancedMesh ref={a} args={[null, null, n]}>
        {kind === "tree" && (
          <>
            <coneGeometry args={[1, 1, 7]} />
            <meshStandardMaterial color="#2a6a3a" roughness={1} />
          </>
        )}
        {kind === "pod" && (
          <>
            <sphereGeometry args={[1, 10, 10]} />
            <meshBasicMaterial color="#c6e84a" toneMapped={false} />
          </>
        )}
        {kind === "spire" && (
          <>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={spireColor[0]}
              emissive={spireColor[1]}
              emissiveIntensity={0.7}
              roughness={0.2}
              metalness={0.4}
            />
          </>
        )}
        {kind === "icespire" && (
          <>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color="#dff0ff"
              emissive="#8ac0e8"
              emissiveIntensity={0.25}
              roughness={0.15}
              transparent
              opacity={0.85}
            />
          </>
        )}
        {kind === "vent" && (
          <>
            <coneGeometry args={[1, 1, 8]} />
            <meshStandardMaterial color="#2a1a14" roughness={1} />
          </>
        )}
      </instancedMesh>
      {(kind === "tree" || kind === "pod" || kind === "vent") && (
        <instancedMesh ref={b} args={[null, null, n]}>
          {kind === "tree" && (
            <>
              <cylinderGeometry args={[1, 1, 1, 6]} />
              <meshStandardMaterial color="#4a3524" roughness={1} />
            </>
          )}
          {kind === "pod" && (
            <>
              <cylinderGeometry args={[1, 1, 1, 6]} />
              <meshStandardMaterial color="#3a4a1a" roughness={1} />
            </>
          )}
          {kind === "vent" && (
            <>
              <sphereGeometry args={[1, 10, 10]} />
              <meshBasicMaterial color="#ff6a20" toneMapped={false} />
            </>
          )}
        </instancedMesh>
      )}
    </>
  );
}

// ---------------- resource nodes ----------------
function Nodes({ world }) {
  const ref = useRef();
  const mined = useGame((s) => s.nodes);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    world.nodes.forEach((n, i) => {
      o.position.set(n.x, n.y + 0.9, n.z);
      o.rotation.set(0, i, 0);
      o.scale.setScalar(mined[n.id] ? 0.0001 : 0.9);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
      ref.current.setColorAt(
        i,
        c.set(n.kind === "ferrite" ? "#ff9a5a" : "#6fe0ff"),
      );
    });
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [world, mined]);
  return (
    <instancedMesh
      ref={ref}
      args={[null, null, Math.max(1, world.nodes.length)]}
      frustumCulled={false}
    >
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

// ---------------- things to find ----------------
function Find({ f }) {
  const done = useGame((s) => !!s.finds[f.id]);
  const mat = { color: "#59616c", metalness: 0.6, roughness: 0.7 };
  return (
    <group position={[f.x, f.y, f.z]}>
      {f.kind === "monolith" && (
        <mesh position={[0, 7, 0]}>
          <boxGeometry args={[3, 14, 1.2]} />
          <meshStandardMaterial
            color="#0a0c10"
            metalness={0.9}
            roughness={0.12}
            emissive="#102838"
            emissiveIntensity={0.6}
          />
        </mesh>
      )}
      {f.kind === "ruins" && (
        <>
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2;
            const h = 3 + ((f.seed + i * 5) % 4);
            return (
              <mesh
                key={i}
                position={[Math.cos(a) * 9, h / 2, Math.sin(a) * 9]}
                rotation={[0, a, i % 3 === 0 ? 0.25 : 0]}
              >
                <cylinderGeometry args={[0.7, 0.9, h, 8]} />
                <meshStandardMaterial color="#8a8478" roughness={1} />
              </mesh>
            );
          })}
          <mesh position={[0, 0.4, 0]}>
            <cylinderGeometry args={[3, 3.4, 0.8, 12]} />
            <meshStandardMaterial color="#6a665c" roughness={1} />
          </mesh>
        </>
      )}
      {f.kind === "wreck" && (
        <group rotation={[0.2, f.seed, 0.3]}>
          <mesh position={[0, 2, 0]}>
            <boxGeometry args={[14, 3, 5]} />
            <meshStandardMaterial {...mat} />
          </mesh>
          <mesh position={[8, 1.4, 0]} rotation={[0, 0, -0.4]}>
            <coneGeometry args={[2.4, 5, 6]} />
            <meshStandardMaterial {...mat} color="#4a525d" />
          </mesh>
          <mesh position={[-3, 3.2, 3.5]} rotation={[0.3, 0.2, 0.4]}>
            <boxGeometry args={[7, 0.3, 4]} />
            <meshStandardMaterial {...mat} color="#3d444d" />
          </mesh>
        </group>
      )}
      <Structure f={f} />
      {!done && (
        <mesh position={[0, 30, 0]}>
          <cylinderGeometry args={[0.5, 0.5, 60, 8, 1, true]} />
          <meshBasicMaterial
            color="#ffb347"
            transparent
            opacity={0.3}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
}
function Finds({ world }) {
  return world.finds.map((f) => <Find key={f.id} f={f} />);
}

// ---------------- creatures ----------------
function Creature({ c, world }) {
  const g = useRef();
  const legs = useRef([]);
  const st = useRef({
    x: c.x,
    z: c.z,
    tx: c.x,
    tz: c.z,
    wait: Math.random() * 3,
    yaw: Math.random() * 6,
    t: 0,
  });
  const color = useMemo(
    () =>
      new THREE.Color().setHSL(
        c.hue / 360,
        c.glow ? 0.9 : 0.45,
        c.glow ? 0.55 : 0.38,
      ),
    [c],
  );
  const wander = { grazer: 1.6, skitter: 3.2, floater: 1.0, giant: 0.9 }[
    c.plan
  ];
  const legPositions =
    c.plan === "skitter"
      ? [
          [-0.3, 0.3],
          [0.3, 0.3],
          [-0.3, 0],
          [0.3, 0],
          [-0.3, -0.3],
          [0.3, -0.3],
        ]
      : c.plan === "floater"
        ? []
        : [
            [-0.35, 0.5],
            [0.35, 0.5],
            [-0.35, -0.5],
            [0.35, -0.5],
          ];

  useFrame((state, dt) => {
    const s = st.current;
    s.t += dt;
    const dx = surfacePose.x - s.x;
    const dz = surfacePose.z - s.z;
    const dp = Math.hypot(dx, dz) || 1;
    let speed = 0;
    const mood = temper(c);
    s.hit = (s.hit || 0) - dt;
    if (mood === "territorial" && dp < 18) {
      s.tx = surfacePose.x;
      s.tz = surfacePose.z;
      speed = dp > 2.5 ? 10 : 0;
      if (dp < 3 && s.hit <= 0) {
        s.hit = 2;
        const hull = useGame.getState().hull;
        useGame.setState({ hull: Math.max(5, hull - 4) });
        landThud(1);
      }
    } else if (mood === "curious" && dp < 45) {
      s.tx = surfacePose.x;
      s.tz = surfacePose.z;
      speed = dp > 5 ? 3 : 0;
    } else if (mood === "shy" && dp < (biome.loud ? 35 : 9)) {
      s.tx = s.x - (dx / dp) * 40;
      s.tz = s.z - (dz / dp) * 40;
      speed = 9;
      s.wait = 0;
    } else if (c.plan === "floater" && dp > 12 && dp < 80) {
      s.tx = surfacePose.x;
      s.tz = surfacePose.z;
      speed = 1.5;
    } else {
      const d = Math.hypot(s.tx - s.x, s.tz - s.z);
      if (d < 2) {
        s.wait -= dt;
        if (s.wait <= 0) {
          const a = Math.random() * Math.PI * 2;
          s.tx = clamp(s.x + Math.cos(a) * 60, -520, 520);
          s.tz = clamp(s.z + Math.sin(a) * 60, -520, 520);
          s.wait = 2 + Math.random() * 5;
        }
      } else speed = wander;
    }
    if (speed > 0) {
      const d = Math.hypot(s.tx - s.x, s.tz - s.z) || 1;
      const nx = s.x + ((s.tx - s.x) / d) * speed * dt;
      const nz = s.z + ((s.tz - s.z) / d) * speed * dt;
      const wet =
        world.seaLevel !== null && world.height(nx, nz) < world.seaLevel + 0.3;
      if (!wet || c.plan === "floater") {
        s.x = nx;
        s.z = nz;
        s.yaw +=
          (Math.atan2(s.tx - s.x, s.tz - s.z) - s.yaw) *
          (1 - Math.exp(-4 * dt));
      } else s.wait = 0;
    }
    const y =
      world.height(s.x, s.z) +
      (c.plan === "floater" ? 3.5 + Math.sin(s.t * 1.5) * 0.6 : 0);
    g.current.position.set(s.x, y, s.z);
    g.current.rotation.y = s.yaw;
    legs.current.forEach(
      (l, i) =>
        l &&
        (l.rotation.x =
          speed > 0 ? Math.sin(s.t * speed * 3 + i * 1.6) * 0.6 : 0),
    );
    live[c.id] = { x: s.x, z: s.z };
  });

  return (
    <group ref={g}>
      <group scale={c.size}>
        <Beast c={c} />
      </group>
    </group>
  );

  const body = (
    <meshStandardMaterial
      color={color}
      roughness={0.8}
      emissive={c.glow ? color : "#000000"}
      emissiveIntensity={c.glow ? 0.9 : 0}
    />
  );
  return (
    <group ref={g} scale={c.size}>
      {c.plan === "floater" ? (
        <>
          <mesh position={[0, 1, 0]} scale={[1, 0.65, 1]}>
            <sphereGeometry args={[0.8, 14, 10]} />
            <meshStandardMaterial
              color={color}
              transparent
              opacity={0.7}
              emissive={color}
              emissiveIntensity={c.glow ? 1.2 : 0.35}
            />
          </mesh>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh
              key={i}
              position={[
                Math.cos(i * 1.26) * 0.4,
                0.2,
                Math.sin(i * 1.26) * 0.4,
              ]}
            >
              <cylinderGeometry args={[0.03, 0.02, 1.4, 5]} />
              {body}
            </mesh>
          ))}
        </>
      ) : (
        <>
          <mesh
            position={[0, c.plan === "skitter" ? 0.5 : 1, 0]}
            scale={c.plan === "skitter" ? [0.5, 0.3, 0.7] : [0.7, 0.5, 1.1]}
          >
            <sphereGeometry args={[1, 14, 10]} />
            {body}
          </mesh>
          <mesh
            position={[
              0,
              c.plan === "skitter" ? 0.6 : 1.25,
              c.plan === "skitter" ? 0.7 : 1.1,
            ]}
          >
            <sphereGeometry args={[c.plan === "skitter" ? 0.2 : 0.3, 10, 8]} />
            {body}
          </mesh>
          {legPositions.map(([lx, lz], i) => (
            <group
              key={i}
              ref={(el) => (legs.current[i] = el)}
              position={[
                lx,
                c.plan === "skitter" ? 0.4 : 0.9,
                lz * (c.plan === "skitter" ? 1.5 : 1),
              ]}
            >
              <mesh position={[0, c.plan === "skitter" ? -0.2 : -0.45, 0]}>
                <cylinderGeometry
                  args={[0.06, 0.05, c.plan === "skitter" ? 0.4 : 0.9, 5]}
                />
                {body}
              </mesh>
            </group>
          ))}
        </>
      )}
    </group>
  );
}
function Creatures({ world }) {
  return world.creatures.map((c) =>
    c.plan === "flyer" ? (
      <Flyer key={c.id} c={c} world={world} live={live} />
    ) : (
      <Creature key={c.id} c={c} world={world} />
    ),
  );
}

function ParkedShip({ world }) {
  const metal = { color: "#9fb4c8", metalness: 0.8, roughness: 0.3 };
  return (
    <group position={[0, world.shipSpot.y, 0]}>
      <mesh
        position={[0, 1.7, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[1.2, 1, 0.6]}
      >
        <coneGeometry args={[0.9, 5, 12]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <mesh position={[0, 1.6, 1.2]}>
        <boxGeometry args={[6, 0.14, 1.8]} />
        <meshStandardMaterial {...metal} color="#5b7289" />
      </mesh>
      <mesh position={[0, 2.1, -0.9]} scale={[0.4, 0.3, 0.9]}>
        <sphereGeometry args={[1, 14, 10]} />
        <meshStandardMaterial
          color="#0b1b2e"
          metalness={0.9}
          roughness={0.1}
          emissive="#1c4a73"
          emissiveIntensity={0.7}
        />
      </mesh>
      {[
        [-1.2, 0.6],
        [1.2, 0.6],
        [0, -1.6],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.55, z]}>
          <cylinderGeometry args={[0.07, 0.12, 1.1, 6]} />
          <meshStandardMaterial {...metal} color="#4a525d" />
        </mesh>
      ))}
    </group>
  );
}

// ---------------- the player on foot ----------------
function Player({ world, planet }) {
  const keys = useControls();
  const { camera } = useThree();
  const GRAVITY = world.gravity;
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
    fuel: 1,
    airT: 0,
    released: false,
    flew: false,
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
    s.y = world.height(s.x, s.z) + 1.75;
    camera.rotation.order = "YXZ";
    camera.up.set(0, 1, 0);
    camera.fov = 72;
    camera.updateProjectionMatrix();
    camera.position.set(s.x, s.y, s.z);
    announceLanding(planet, world);
    return () => {
      setWind(0);
      setJet(0);
      camera.rotation.order = "XYZ";
      useGame.setState({ prompt: null, surf: null });
    };
  }, [camera, world, planet]);

  useFrame((state, delta) => {
    const S = useGame.getState();
    if (S.phase !== "playing") {
      setJet(0);
      return;
    }
    const dt = Math.min(delta, 0.05);
    const s = st.current;
    const k = keys.current;
    const frozen = S.showCosmo;

    s.yaw -= clamp(mouse.dx, -200, 200) * SENS * S.settings.mouseSens;
    s.pitch = clamp(
      s.pitch -
        clamp(mouse.dy, -200, 200) *
          SENS *
          S.settings.mouseSens *
          (S.settings.invertY ? -1 : 1),
      -1.45,
      1.45,
    );
    mouse.dx = 0;
    mouse.dy = 0;

    let fx = 0;
    let fz = 0;
    if (!s.lifting) {
      if (k.KeyW) fz += 1;
      if (k.KeyS) fz -= 1;
      if (k.KeyD) fx += 1;
      if (k.KeyA) fx -= 1;
    }
    const len = Math.hypot(fx, fz) || 1;
    const run = !!(k.ShiftLeft || k.ShiftRight);
    const inWater =
      !s.air &&
      world.seaLevel !== null &&
      world.height(s.x, s.z) < world.seaLevel;
    const sp =
      s.air && s.flew
        ? run
          ? FLY_BOOST
          : FLY_SPEED
        : (run ? 13 : 6.5) * (inWater ? 0.6 : 1) * biome.drag;
    const sin = Math.sin(s.yaw);
    const cos = Math.cos(s.yaw);
    biome.loud = !!run;
    const a = 1 - Math.exp(-10 * (s.air ? 1 : biome.grip) * dt);
    if (biome.launch && !s.air) {
      s.vy = biome.launch;
      s.air = true;
      s.airT = 0;
      s.released = false;
    }
    biome.launch = 0;
    s.vx += (((-sin * fz + cos * fx) / len) * sp - s.vx) * a;
    s.vz += (((-cos * fz - sin * fx) / len) * sp - s.vz) * a;

    const nx = s.x + (s.vx + biome.windX) * dt;
    const nz = s.z + (s.vz + biome.windZ) * dt;
    const dist = Math.hypot(nx - s.x, nz - s.z);
    const blocked = s.air
      ? world.height(nx, nz) + 1.75 > s.y + 0.4 // in the air: only ground above you stops you
      : dist > 1e-4 &&
        (world.height(nx, nz) - world.height(s.x, s.z)) / dist > 1.0;
    if (blocked) {
      s.vx *= 0.2;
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
    // the ship is solid
    const dx0 = s.x;
    const dz0 = s.z;
    const d0 = Math.hypot(dx0, dz0);
    if (d0 < 6 && d0 > 0.001 && s.y - world.height(s.x, s.z) < 6) {
      s.x = (dx0 / d0) * 6;
      s.z = (dz0 / d0) * 6;
    }

    const ground = world.height(s.x, s.z) + 1.75;
    let thrust = false;
    if (s.air) {
      s.airT += dt;
      if (!k.Space) s.released = true;
      // hold Space after a jump (or press it again) to fire the jetpack
      thrust =
        !!k.Space &&
        (s.released || s.airT > 0.18) &&
        s.fuel > 0 &&
        !biome.noJet &&
        !s.lifting &&
        !frozen;
      if (thrust) {
        const climb = s.y - ground < CEILING ? CLIMB_V : 0;
        s.vy += (climb - s.vy) * (1 - Math.exp(-4 * dt));
        s.fuel = Math.max(
          0,
          s.fuel -
            dt / (FUEL_SECONDS + 4 * (useGame.getState().gear?.jet || 0)),
        );
        if (!s.flew) {
          s.flew = true;
          recordFlight();
        }
      } else s.vy -= GRAVITY * dt;
      s.y += s.vy * dt;
      if (s.y <= ground) {
        s.y = ground;
        if (s.vy <= 0) {
          landThud(-s.vy / 6);
          s.vy = 0;
          s.air = false;
          s.flew = false;
        }
      }
    } else {
      s.fuel = Math.min(1, s.fuel + dt / REFILL_SECONDS);
      s.y += (ground - s.y) * (1 - Math.exp(-14 * dt));
      if (k.Space && !s.lifting) {
        s.vy = JUMP_V;
        s.air = true;
        s.airT = 0;
        s.released = false;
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
    camera.position.set(
      s.x,
      s.y + Math.sin(s.bob * 2.4) * (s.air ? 0 : 0.05 * Math.min(1, spd / 6)),
      s.z,
    );
    camera.rotation.set(s.pitch, s.yaw, 0);
    camera.fov += ((spd > 8 ? 78 : 72) - camera.fov) * (1 - Math.exp(-5 * dt));
    camera.updateProjectionMatrix();
    setWind(world.style.airless ? 0 : 0.5);
    setJet(thrust ? 1 : 0);

    surfacePose.x = s.x;
    surfacePose.z = s.z;
    surfacePose.yaw = s.yaw;
    surfacePose.valid = true;

    // ---- interaction ----
    const near = (ax, az) => Math.hypot(s.x - ax, s.z - az);
    let prompt = null;
    let action = null;
    const low = s.y - world.height(s.x, s.z) < 4; // no using things from high up
    if (near(0, 0) < 11) {
      prompt = "E · BOARD SHIP AND LIFT OFF";
      action = () => {
        s.lifting = true;
        useGame.setState({ fade: 1, prompt: null });
        setTimeout(() => useGame.setState({ liftoffRequested: true }), 1500);
      };
    }
    let poiDist = null;
    let poiAt = null;
    world.finds.forEach((f) => {
      if (S.finds[f.id]) return;
      const d = near(f.x, f.z);
      if (poiDist === null || d < poiDist) {
        poiDist = d;
        poiAt = f;
      }
      if (d < 10) {
        prompt = `E · INVESTIGATE ${f.name.toUpperCase()}`;
        action = () => investigateFind(f);
      }
    });
    let lifeDist = null;
    let lifeAt = null;
    world.creatures.forEach((c) => {
      if (S.scanned[c.id] || !live[c.id]) return;
      const d = near(live[c.id].x, live[c.id].z);
      if (lifeDist === null || d < lifeDist) {
        lifeDist = d;
        lifeAt = live[c.id];
      }
      if (d < (c.plan === "flyer" ? 14 : 7)) {
        prompt = "E · SCAN CREATURE";
        action = () => scanCreature(c);
      }
    });
    let nodeDist = null;
    let nodeAt = null;
    world.nodes.forEach((n) => {
      if (S.nodes[n.id]) return;
      const d = near(n.x, n.z);
      if (nodeDist === null || d < nodeDist) {
        nodeDist = d;
        nodeAt = n;
      }
      if (d < 4.2) {
        prompt = `E · EXTRACT ${n.kind.toUpperCase()} (+${n.amount})`;
        action = () => mineNode(n);
      }
    });
    if (!low) {
      prompt = null;
      action = null;
    }
    if (s.lifting || frozen) prompt = null;
    if (prompt !== S.prompt) useGame.setState({ prompt });
    const e = !!k.KeyE;
    if (e && !s.e && action && !s.lifting && !frozen) action();
    s.e = e;

    s.hudT -= dt;
    if (s.hudT <= 0) {
      s.hudT = 0.1;
      let rel = Math.atan2(s.x, s.z) - s.yaw; // bearing back to the ship at the origin
      rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      const bearing = (p) =>
        p ? Math.atan2(s.x - p.x, s.z - p.z) - s.yaw : null;
      useGame.setState({
        surf: {
          door: Math.round(Math.hypot(s.x, s.z)),
          rel,
          label: "SHIP",
          g: GRAVITY,
          frag: null,
          fuel: s.fuel,
          range: 250,
          nodeRel: bearing(nodeAt),
          poiRel: bearing(poiAt),
          lifeRel: bearing(lifeAt),
          node: nodeDist === null ? null : Math.round(nodeDist),
          poi: poiDist === null || poiDist > 400 ? null : Math.round(poiDist),
          life:
            lifeDist === null || lifeDist > 150 ? null : Math.round(lifeDist),
        },
      });
    }
  });
  return null;
}

export default function PlanetSurface() {
  const landId = useGame((s) => s.landId);
  const planet = SYSTEM.planets.find((p) => p.id === landId);
  const world = useMemo(() => (planet ? buildWorld(planet) : null), [planet]);
  const suns = useMemo(() => (planet ? computeSuns(planet) : []), [planet]);
  useEffect(() => {
    if (!planet) useGame.setState({ mode: "flight", liftoffRequested: false });
  }, [planet]);
  if (!world) return null;
  const st = world.style;
  const lit = suns.filter((s) => s.above).slice(0, 3);
  return (
    <>
      <color attach="background" args={[st.horizon]} />
      <fog attach="fog" args={[st.horizon, 50, st.fogFar]} />
      <hemisphereLight args={[st.horizon, st.rock, st.airless ? 0.25 : 0.8]} />
      {lit.map((s, i) => (
        <directionalLight
          key={i}
          position={s.dir.clone().multiplyScalar(500).toArray()}
          intensity={2.4 * s.power}
          color={s.color}
        />
      ))}
      <Sky world={world} suns={lit} />
      <Terrain world={world} />
      {world.seaLevel !== null && <Water world={world} />}
      <Rocks world={world} />
      <Props world={world} />
      <Finds world={world} />
      <Nodes world={world} />
      <Creatures world={world} />
      <LandedShip world={world} />
      <ShipBeacon world={world} />
      <SurfaceArtifact world={world} />
      <Wardens world={world} />
      <Biome world={world} />
      <Realm world={world} />
      <Player world={world} planet={planet} />
    </>
  );
}
