import { useRef, useMemo, useLayoutEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { SYSTEM, planetPos } from "./systemGen";
import { mulberry32 } from "./rng";
import { useGame } from "./store";
import { formatDistance } from "./units";

const TAU = Math.PI * 2;
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const ADD = THREE.AdditiveBlending;

function canvas(w, h = w) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
function tex(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function ringTexture(seed) {
  const c = canvas(1024, 64);
  const g = c.getContext("2d");
  const rand = mulberry32(seed);
  g.fillStyle = "#274a3a";
  g.fillRect(0, 0, 1024, 64);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = ["#3a6a48", "#2a5a7a", "#6a7a4a", "#4a3a2a", "#8aa8b8"][
      Math.floor(rand() * 5)
    ];
    g.globalAlpha = 0.5;
    g.fillRect(rand() * 1024, rand() * 64, 20 + rand() * 120, 4 + rand() * 18);
  }
  g.globalAlpha = 1;
  g.fillStyle = "#ffe8a0";
  for (let i = 0; i < 500; i++)
    g.fillRect(rand() * 1024, rand() * 64, 1.5, 1.5);
  const t = tex(c);
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  return t;
}
function riftTexture() {
  const S = 256;
  const c = canvas(S);
  const g = c.getContext("2d");
  const r = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  r.addColorStop(0, "rgba(0,0,0,0)");
  r.addColorStop(0.35, "rgba(150,110,255,0.6)");
  r.addColorStop(0.6, "rgba(80,220,255,0.35)");
  r.addColorStop(1, "rgba(80,220,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, S, S);
  g.strokeStyle = "rgba(200,180,255,0.35)";
  g.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    g.beginPath();
    g.arc(S / 2, S / 2, 40 + i * 6, i, i + 1.6);
    g.stroke();
  }
  return tex(c);
}
let beamMap = null;
function beamTexture() {
  if (beamMap) return beamMap;
  const c = canvas(4, 128);
  const g = c.getContext("2d");
  const r = g.createLinearGradient(0, 0, 0, 128);
  r.addColorStop(0, "rgba(255,255,255,0)");
  r.addColorStop(1, "rgba(255,255,255,1)");
  g.fillStyle = r;
  g.fillRect(0, 0, 4, 128);
  beamMap = tex(c);
  return beamMap;
}

// A shell of loose panels, each facing outward and turned a random amount
function fillShell(mesh, count, radius, size, seed) {
  const rand = mulberry32(seed);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const qs = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const sc = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const u = rand() * 2 - 1;
    const th = rand() * TAU;
    const rr = Math.sqrt(1 - u * u);
    n.set(rr * Math.cos(th), u, rr * Math.sin(th));
    p.copy(n).multiplyScalar(radius * (0.97 + rand() * 0.06));
    q.setFromUnitVectors(Z, n);
    q.multiply(qs.setFromAxisAngle(Z, rand() * TAU));
    const s = size * (0.7 + rand() * 0.6);
    sc.set(s, s * (0.6 + rand() * 0.6), 1);
    m.compose(p, q, sc);
    mesh.setMatrixAt(i, m);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

// ---------------- the structures ----------------
function Dyson({ s }) {
  const a = useRef();
  const b = useRef();
  const ma = useRef();
  const mb = useRef();
  useLayoutEffect(() => {
    fillShell(ma.current, 700, s.size, s.size * 0.05, s.seed);
    fillShell(mb.current, 500, s.size * 1.05, s.size * 0.045, s.seed + 1);
  }, [s]);
  useFrame((_, dt) => {
    a.current.rotation.y += dt * 0.03;
    b.current.rotation.x += dt * 0.022;
  });
  return (
    <group rotation={s.tilt}>
      <group ref={a}>
        <instancedMesh ref={ma} args={[null, null, 700]} frustumCulled={false}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            color="#3b5a9a"
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </instancedMesh>
      </group>
      <group ref={b}>
        <instancedMesh ref={mb} args={[null, null, 500]} frustumCulled={false}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            color="#c89a3a"
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </instancedMesh>
      </group>
    </group>
  );
}

function OrbitalRing({ s }) {
  const g = useRef();
  const lights = useRef();
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const sc = new THREE.Vector3(s.size * 0.02, s.size * 0.012, s.size * 0.02);
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * TAU;
      p.set(Math.cos(a) * s.size, 0, Math.sin(a) * s.size);
      q.setFromAxisAngle(Y, -a);
      m.compose(p, q, sc);
      lights.current.setMatrixAt(i, m);
    }
    lights.current.instanceMatrix.needsUpdate = true;
  }, [s]);
  useFrame((_, dt) => {
    g.current.rotation.y += dt * 0.05;
  });
  return (
    <group rotation={s.tilt}>
      <group ref={g}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[s.size, s.size * 0.008, 8, 160]} />
          <meshStandardMaterial
            color="#8a94a0"
            metalness={0.7}
            roughness={0.4}
          />
        </mesh>
        <instancedMesh
          ref={lights}
          args={[null, null, 72]}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial color="#ffd080" toneMapped={false} />
        </instancedMesh>
      </group>
    </group>
  );
}

function Ringworld({ s }) {
  const g = useRef();
  const map = useMemo(() => ringTexture(s.seed), [s]);
  const H = s.size * 0.07;
  useFrame((_, dt) => {
    g.current.rotation.y += dt * 0.02;
  });
  return (
    <group rotation={s.tilt}>
      <group ref={g}>
        <mesh>
          <cylinderGeometry args={[s.size, s.size, H, 160, 1, true]} />
          <meshBasicMaterial
            map={map}
            side={THREE.BackSide}
            toneMapped={false}
          />
        </mesh>
        <mesh>
          <cylinderGeometry
            args={[s.size * 1.01, s.size * 1.01, H, 160, 1, true]}
          />
          <meshStandardMaterial
            color="#2a3038"
            metalness={0.6}
            roughness={0.6}
          />
        </mesh>
        {[H / 2, -H / 2].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[s.size, H * 0.08, 6, 160]} />
            <meshStandardMaterial
              color="#6a7480"
              metalness={0.7}
              roughness={0.5}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Chandelier({ s }) {
  const g = useRef();
  const r = s.size;
  useFrame((_, dt) => {
    g.current.rotation.y += dt * 0.15;
  });
  const tiers = [0.34, 0.26, 0.19, 0.13, 0.08];
  return (
    <group rotation={s.tilt}>
      <group position={[0, r, 0]}>
        <mesh position={[0, r * 0.65, 0]}>
          <cylinderGeometry args={[r * 0.012, r * 0.02, r * 1.3, 8]} />
          <meshStandardMaterial
            color="#9aa4b0"
            metalness={0.8}
            roughness={0.4}
          />
        </mesh>
        <group ref={g}>
          {tiers.map((k, i) => (
            <group key={i} position={[0, r * (0.25 + i * 0.22), 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[r * k, r * 0.012, 6, 64]} />
                <meshStandardMaterial
                  color="#b8c0ca"
                  metalness={0.8}
                  roughness={0.35}
                />
              </mesh>
              {Array.from({ length: 10 }, (_, j) => {
                const a = (j / 10) * TAU;
                return (
                  <mesh
                    key={j}
                    position={[
                      Math.cos(a) * r * k,
                      -r * 0.02,
                      Math.sin(a) * r * k,
                    ]}
                  >
                    <sphereGeometry args={[r * 0.018, 8, 8]} />
                    <meshBasicMaterial color="#ffd080" toneMapped={false} />
                  </mesh>
                );
              })}
            </group>
          ))}
        </group>
        <mesh position={[0, r * 1.35, 0]}>
          <sphereGeometry args={[r * 0.05, 12, 12]} />
          <meshBasicMaterial color="#ff9a4a" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function Lift({ s }) {
  const R = s.size;
  const tube = useRef();
  const geo = useMemo(() => {
    const dir = new THREE.Vector3(1, 0, 0);
    const side = new THREE.Vector3(0, 0, 1);
    const curve = new THREE.CatmullRomCurve3([
      dir.clone().multiplyScalar(R * 0.98),
      dir
        .clone()
        .multiplyScalar(R * 1.8)
        .addScaledVector(side, R * 0.55),
      dir
        .clone()
        .multiplyScalar(R * 2.6)
        .addScaledVector(side, -R * 0.2),
      dir.clone().multiplyScalar(R * 3.2),
    ]);
    return new THREE.TubeGeometry(curve, 48, R * 0.045, 10, false);
  }, [R]);
  useFrame((st) => {
    tube.current.material.opacity =
      0.55 + Math.sin(st.clock.elapsedTime * 2) * 0.15;
  });
  return (
    <group rotation={s.tilt}>
      <mesh ref={tube} geometry={geo}>
        <meshBasicMaterial
          color="#ff7a30"
          transparent
          opacity={0.6}
          blending={ADD}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <group position={[R * 3.2, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh>
          <torusGeometry args={[R * 0.35, R * 0.035, 8, 48]} />
          <meshBasicMaterial color="#ffb060" toneMapped={false} />
        </mesh>
        {Array.from({ length: 8 }, (_, j) => {
          const a = (j / 8) * TAU;
          return (
            <mesh
              key={j}
              position={[Math.cos(a) * R * 0.35, Math.sin(a) * R * 0.35, 0]}
            >
              <boxGeometry args={[R * 0.03, R * 0.03, R * 0.14]} />
              <meshStandardMaterial
                color="#8a7a6a"
                metalness={0.7}
                roughness={0.5}
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

function Rift({ s }) {
  const a = useRef();
  const b = useRef();
  const map = useMemo(() => riftTexture(), []);
  useFrame((_, dt) => {
    a.current.rotation.z += dt * 0.6;
    b.current.rotation.z -= dt * 0.9;
  });
  const mat = (
    <meshBasicMaterial
      map={map}
      transparent
      blending={ADD}
      depthWrite={false}
      side={THREE.DoubleSide}
      toneMapped={false}
    />
  );
  return (
    <group rotation={s.tilt}>
      <mesh>
        <circleGeometry args={[s.size * 0.8, 48]} />
        <meshBasicMaterial color="#000000" side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={a}>
        <planeGeometry args={[s.size * 3, s.size * 3]} />
        {mat}
      </mesh>
      <mesh ref={b} scale={0.7}>
        <planeGeometry args={[s.size * 3, s.size * 3]} />
        {mat}
      </mesh>
      <mesh>
        <torusGeometry args={[s.size * 0.85, s.size * 0.04, 8, 64]} />
        <meshBasicMaterial color="#9a7aff" toneMapped={false} />
      </mesh>
    </group>
  );
}

function Beacon({ s }) {
  const top = useRef();
  useFrame((st) => {
    top.current.scale.setScalar(1 + Math.sin(st.clock.elapsedTime * 3) * 0.3);
  });
  return (
    <group rotation={s.tilt}>
      <mesh position={[0, s.size / 2, 0]}>
        <cylinderGeometry args={[s.size * 0.008, s.size * 0.012, s.size, 8]} />
        <meshStandardMaterial color="#9aa4b0" metalness={0.8} roughness={0.4} />
      </mesh>
      <mesh position={[0, s.size / 2, 0]}>
        <cylinderGeometry
          args={[s.size * 0.03, s.size * 0.03, s.size, 12, 1, true]}
        />
        <meshBasicMaterial
          color="#7fe8ff"
          transparent
          opacity={0.25}
          blending={ADD}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={top} position={[0, s.size, 0]}>
        <sphereGeometry args={[s.size * 0.03, 16, 16]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
    </group>
  );
}

function Hulk({ s }) {
  const g = useRef();
  useFrame((_, dt) => {
    g.current.rotation.x += dt * 0.05;
    g.current.rotation.y += dt * 0.03;
  });
  const m = { color: "#59616c", metalness: 0.6, roughness: 0.7 };
  const L = s.size;
  return (
    <group ref={g}>
      <mesh>
        <boxGeometry args={[L * 1.6, L * 0.28, L * 0.4]} />
        <meshStandardMaterial {...m} />
      </mesh>
      <mesh position={[L * 0.9, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[L * 0.2, L * 0.4, 6]} />
        <meshStandardMaterial {...m} color="#4a525d" />
      </mesh>
      <mesh
        position={[-L * 0.3, L * 0.22, L * 0.35]}
        rotation={[0.3, 0.2, 0.5]}
      >
        <boxGeometry args={[L * 0.8, L * 0.04, L * 0.5]} />
        <meshStandardMaterial {...m} color="#3d444d" />
      </mesh>
      <mesh
        position={[-L * 0.5, -L * 0.1, -L * 0.3]}
        rotation={[0.8, 0.5, 0.2]}
      >
        <boxGeometry args={[L * 0.5, L * 0.04, L * 0.3]} />
        <meshStandardMaterial {...m} color="#3d444d" />
      </mesh>
    </group>
  );
}

const KINDS = {
  dyson: Dyson,
  ring: OrbitalRing,
  ringworld: Ringworld,
  chandelier: Chandelier,
  lift: Lift,
  rift: Rift,
  beacon: Beacon,
  hulk: Hulk,
};

// Follows its host, and carries a label like a planet does
function Struct({ s, children }) {
  const group = useRef();
  const label = useRef();
  const dist = useRef();
  const scanned = useGame((st) => !!st.scanned[s.id]);
  useFrame((state) => {
    planetPos(s, state.clock.elapsedTime, group.current.position);
    const S = useGame.getState();
    const d =
      state.camera.position.distanceTo(group.current.position) - s.radius;
    if (dist.current) dist.current.textContent = formatDistance(d);
    if (label.current)
      label.current.style.opacity =
        S.phase === "playing" && S.mode === "flight" ? 1 : 0;
  });
  return (
    <group ref={group}>
      {children}
      <Html
        position={[0, s.radius * 1.15, 0]}
        center
        zIndexRange={[0, 0]}
        style={{ pointerEvents: "none" }}
      >
        <div
          ref={label}
          style={{
            textAlign: "center",
            whiteSpace: "nowrap",
            color: "#cfe8ff",
            transition: "opacity 0.6s",
          }}
        >
          <div
            style={{
              fontSize: 13,
              letterSpacing: 4,
              color: s.anomaly ? "#c8a8ff" : "#cfe8ff",
            }}
          >
            {scanned
              ? s.name.toUpperCase()
              : s.anomaly
                ? "ANOMALY"
                : "UNKNOWN STRUCTURE"}
          </div>
          <div style={{ fontSize: 11, opacity: 0.65, marginTop: 2 }}>
            {scanned ? (s.anomaly ? "Anomaly" : "Megastructure") : "Unscanned"}{" "}
            · <span ref={dist} />
          </div>
        </div>
      </Html>
    </group>
  );
}

export default function Megastructures() {
  useGame((st) => st.systemSeed); // redraw when the system changes
  return (SYSTEM.structures || []).map((s) => {
    const Kind = KINDS[s.structure];
    return (
      <Struct key={s.id} s={s}>
        <Kind s={s} />
      </Struct>
    );
  });
}
