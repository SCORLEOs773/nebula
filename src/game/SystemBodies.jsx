import { useRef, useMemo, useLayoutEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, Line } from "@react-three/drei";
import * as THREE from "three";
import { SYSTEM, starPos, planetPos, orbitPoints, timeRef } from "./systemGen";
import Atmosphere from "./Atmosphere";
import { useGame } from "./store";

const TAU = Math.PI * 2;
const HOT = new THREE.Color(2.2, 1.5, 0.8);
const BEAM = new THREE.Color(0.5, 0.8, 1.6);

// ---------------- little procedural textures ----------------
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
function glowTex(rgb) {
  const c = canvas(128);
  const g = c.getContext("2d");
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, `rgba(${rgb},1)`);
  r.addColorStop(0.25, `rgba(${rgb},0.35)`);
  r.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return tex(c);
}
function beamTex() {
  const c = canvas(4, 128);
  const g = c.getContext("2d");
  const r = g.createLinearGradient(0, 0, 0, 128);
  r.addColorStop(0, "rgba(255,255,255,0)");
  r.addColorStop(1, "rgba(255,255,255,1)");
  g.fillStyle = r;
  g.fillRect(0, 0, 4, 128);
  return tex(c);
}
function discTex() {
  const S = 512;
  const c = canvas(S);
  const g = c.getContext("2d");
  const r = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  r.addColorStop(0, "rgba(255,200,120,0)");
  r.addColorStop(0.3, "rgba(255,200,120,0)");
  r.addColorStop(0.36, "rgba(255,240,200,0.95)");
  r.addColorStop(0.55, "rgba(255,150,60,0.55)");
  r.addColorStop(1, "rgba(180,50,20,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, S, S);
  return tex(c);
}

// ---------------- stars of every kind ----------------
function StarBody({ star }) {
  const group = useRef();
  const label = useRef();
  const beams = useRef();
  const disc = useRef();
  const glow = useMemo(() => glowTex(star.rgb), [star]);
  const beamMap = useMemo(
    () => (star.kind === "neutron" ? beamTex() : null),
    [star],
  );
  const discMap = useMemo(
    () => (star.kind === "blackhole" ? discTex() : null),
    [star],
  );
  const beamGeo = useMemo(() => {
    if (star.kind !== "neutron") return null;
    const g = new THREE.CylinderGeometry(70, 0, 2800, 12, 1, true);
    g.translate(0, 1400, 0);
    return g;
  }, [star]);
  const R = star.radius;
  const bh = star.kind === "blackhole";

  useFrame((state, dt) => {
    starPos(star, state.clock.elapsedTime, group.current.position);
    if (beams.current) beams.current.rotation.z += dt * 7;
    if (disc.current) disc.current.rotation.z += dt * 0.25;
    if (label.current) {
      const S = useGame.getState();
      label.current.style.opacity =
        S.phase === "playing" && S.mode === "flight" ? 1 : 0;
    }
  });

  const lightColor =
    star.kind === "neutron" ? "#bcd4ff" : bh ? "#ffb070" : "#fff1d6";
  const beamMat = (
    <meshBasicMaterial
      map={beamMap}
      color={BEAM}
      transparent
      opacity={0.8}
      blending={THREE.AdditiveBlending}
      depthWrite={false}
      side={THREE.DoubleSide}
      toneMapped={false}
    />
  );
  return (
    <group ref={group}>
      <pointLight
        intensity={2.5 * star.light}
        distance={0}
        decay={0}
        color={lightColor}
      />
      {bh ? (
        <>
          <sprite scale={[R * 14, R * 14, 1]}>
            <spriteMaterial
              map={glow}
              transparent
              opacity={0.5}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </sprite>
          <group rotation={[1.15, 0, 0.3]}>
            <mesh ref={disc}>
              <planeGeometry args={[R * 9, R * 9]} />
              <meshBasicMaterial
                map={discMap}
                transparent
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                side={THREE.DoubleSide}
                toneMapped={false}
              />
            </mesh>
          </group>
          <mesh>
            <sphereGeometry args={[R, 48, 48]} />
            <meshBasicMaterial color="#000000" />
          </mesh>
          <mesh>
            <torusGeometry args={[R * 1.18, R * 0.025, 8, 96]} />
            <meshBasicMaterial color={HOT} toneMapped={false} />
          </mesh>
        </>
      ) : (
        <>
          <mesh>
            <sphereGeometry args={[R, 64, 64]} />
            <meshBasicMaterial color={star.color} toneMapped={false} />
          </mesh>
          <Atmosphere
            radius={R * (star.kind === "neutron" ? 3.5 : 1.18)}
            color={star.color}
            strength={star.kind === "browndwarf" ? 0.5 : 1.6}
          />
        </>
      )}
      {star.kind === "neutron" && (
        <group rotation={[0.6, 0, 0.3]}>
          <group ref={beams}>
            <mesh geometry={beamGeo}>{beamMat}</mesh>
            <mesh geometry={beamGeo} rotation={[0, 0, Math.PI]}>
              {beamMat}
            </mesh>
          </group>
        </group>
      )}
      <Html
        position={[0, R * (bh ? 4 : 1.7), 0]}
        center
        zIndexRange={[0, 0]}
        style={{ pointerEvents: "none" }}
      >
        <div
          ref={label}
          style={{
            textAlign: "center",
            whiteSpace: "nowrap",
            color: "#ffe2a8",
            transition: "opacity 0.6s",
          }}
        >
          <div style={{ fontSize: 14, letterSpacing: 5 }}>
            {star.name.toUpperCase()}
          </div>
          <div style={{ fontSize: 11, opacity: 0.7, marginTop: 2 }}>
            {star.label}
          </div>
        </div>
      </Html>
    </group>
  );
}

// ---------------- orbit paths (oval, tilted, and following their star) ----------------
export function OrbitPath({ planet: p }) {
  const g = useRef();
  const pts = useMemo(
    () => orbitPoints(p, 160).map((v) => [v.x, v.y, v.z]),
    [p],
  );
  const isStar = p.kind !== undefined && p.type === undefined;
  const parent = isStar ? p.parent : p.parentStar;
  useFrame((state) => {
    if (parent > 0)
      starPos(
        SYSTEM.stars[parent],
        state.clock.elapsedTime,
        g.current.position,
      );
  });
  return (
    <group ref={g}>
      <Line
        points={pts}
        color={p.anchor || isStar ? "#ffb347" : "#5ad1ff"}
        lineWidth={1}
        transparent
        opacity={p.anchor || isStar ? 0.22 : 0.1}
        depthWrite={false}
      />
    </group>
  );
}

// ---------------- every star in the system ----------------
export function SystemStars() {
  useGame((s) => s.systemSeed); // redraw when the system changes
  return (
    <>
      {SYSTEM.stars.map((s) => (
        <StarBody key={s.id} star={s} />
      ))}
      {SYSTEM.stars
        .filter((s) => s.index > 0)
        .map((s) => (
          <OrbitPath key={`o-${s.id}`} planet={s} />
        ))}
    </>
  );
}

// ---------------- moons: one draw call per planet, up to 50 moons ----------------
const _p = new THREE.Vector3();
const _o = new THREE.Object3D();
const _c = new THREE.Color();
export function Moons({ planet: p }) {
  const mesh = useRef();
  const n = p.moons ? p.moons.length : 0;
  useLayoutEffect(() => {
    if (!n) return;
    p.moons.forEach((m, i) => {
      const k = 0.35 + m.shade * 0.5;
      mesh.current.setColorAt(i, _c.setRGB(k, k * 0.96, k * 0.9));
    });
    mesh.current.instanceColor.needsUpdate = true;
  }, [p, n]);
  useFrame((state) => {
    if (!n) return;
    planetPos(p, state.clock.elapsedTime, _p);
    const T = state.clock.elapsedTime + timeRef.offset;
    for (let i = 0; i < n; i++) {
      const m = p.moons[i];
      const a = m.angle + T * m.speed;
      const x = Math.cos(a) * m.orbit;
      const z = Math.sin(a) * m.orbit;
      const y = z * Math.sin(m.inc);
      const z2 = z * Math.cos(m.inc);
      const cn = Math.cos(m.node);
      const sn = Math.sin(m.node);
      _o.position.set(
        _p.x + x * cn + z2 * sn,
        _p.y + y,
        _p.z - x * sn + z2 * cn,
      );
      _o.scale.setScalar(m.r);
      _o.updateMatrix();
      mesh.current.setMatrixAt(i, _o.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  if (!n) return null;
  return (
    <instancedMesh ref={mesh} args={[null, null, n]} frustumCulled={false}>
      <icosahedronGeometry args={[1, 1]} />
      <meshStandardMaterial roughness={1} />
    </instancedMesh>
  );
}
