import { useRef, useMemo, useLayoutEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { mulberry32 } from "./rng";
import { timeRef } from "./systemGen";
import { useGame, jumpTo } from "./store";
import { useControls } from "./useControls";
import { formatLY, JUMP_CLEARANCE } from "./units";
import { startScan, setScanProgress, stopScan } from "./audio";
import {
  SKY_RADIUS,
  GALAXIES,
  NEBULAE,
  BLACK_HOLE,
  PULSAR,
  STARS,
  DESTINATION,
  nearSystemsFor,
  extrasFor,
  skyRotation,
} from "./deepSky";

const TAU = Math.PI * 2;
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const HOT = new THREE.Color(2.2, 1.5, 0.8);
const BEAM_TINT = new THREE.Color(0.5, 0.8, 1.6);

// ---------------- Procedural textures (no asset files) ----------------
function makeCanvas(w, h = w) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
function toTexture(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function hsl(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    return (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255;
  };
  return [f(0), f(8), f(4)];
}

function glowTexture(rgb, size = 128) {
  const c = makeCanvas(size);
  const g = c.getContext("2d");
  const r = g.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2,
  );
  r.addColorStop(0, `rgba(${rgb},1)`);
  r.addColorStop(0.25, `rgba(${rgb},0.35)`);
  r.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = r;
  g.fillRect(0, 0, size, size);
  return toTexture(c);
}

// Opaque at the bottom, clear at the top: tails and pulsar beams fade along their length
let beamTex = null;
function getBeamTexture() {
  if (beamTex) return beamTex;
  const c = makeCanvas(4, 128);
  const g = c.getContext("2d");
  const r = g.createLinearGradient(0, 0, 0, 128);
  r.addColorStop(0, "rgba(255,255,255,0)");
  r.addColorStop(1, "rgba(255,255,255,1)");
  g.fillStyle = r;
  g.fillRect(0, 0, 4, 128);
  beamTex = toTexture(c);
  return beamTex;
}

function galaxyTexture(gx) {
  const S = 512;
  const c = makeCanvas(S);
  const g = c.getContext("2d");
  const rand = mulberry32(gx.seed);
  g.globalCompositeOperation = "lighter";
  const halo = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  halo.addColorStop(0, `hsla(${gx.hue},70%,70%,0.5)`);
  halo.addColorStop(0.2, `hsla(${gx.hue},60%,50%,0.16)`);
  halo.addColorStop(1, `hsla(${gx.hue},60%,40%,0)`);
  g.fillStyle = halo;
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 4500; i++) {
    let x;
    let y;
    if (gx.arms > 0) {
      const arm = Math.floor(rand() * gx.arms);
      const r = Math.pow(rand(), 0.7);
      const th =
        arm * (TAU / gx.arms) +
        r * gx.twist +
        (rand() - 0.5) * 0.55 * (1.2 - r);
      x = S / 2 + Math.cos(th) * r * S * 0.46;
      y = S / 2 + Math.sin(th) * r * S * 0.46;
    } else {
      const r = rand() * rand();
      const th = rand() * TAU;
      x = S / 2 + Math.cos(th) * r * S * 0.42;
      y = S / 2 + Math.sin(th) * r * S * 0.42;
    }
    g.fillStyle = `hsla(${gx.hue + (rand() - 0.5) * 40},70%,${60 + rand() * 25}%,${0.05 + rand() * 0.12})`;
    const s = 0.6 + rand() * 1.8;
    g.fillRect(x, y, s, s);
  }
  const core = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * 0.09);
  core.addColorStop(0, "rgba(255,240,210,0.9)");
  core.addColorStop(1, "rgba(255,220,170,0)");
  g.fillStyle = core;
  g.fillRect(0, 0, S, S);
  return toTexture(c);
}

function makeNoise(seed) {
  const rand = mulberry32(seed);
  const N = 32;
  const grid = new Float32Array(N * N);
  for (let i = 0; i < grid.length; i++) grid[i] = rand();
  const at = (x, y) => grid[(((y % N) + N) % N) * N + (((x % N) + N) % N)];
  const sm = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = sm(x - x0);
    const fy = sm(y - y0);
    const a = at(x0, y0);
    const b = at(x0 + 1, y0);
    const c = at(x0, y0 + 1);
    const d = at(x0 + 1, y0 + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}

function nebulaTexture(nb) {
  const S = 192;
  const c = makeCanvas(S);
  const g = c.getContext("2d");
  const img = g.createImageData(S, S);
  const n1 = makeNoise(nb.seed);
  const n2 = makeNoise(nb.seed + 77);
  const c1 = hsl(nb.hue1, 0.7, 0.5);
  const c2 = hsl(nb.hue2, 0.7, 0.45);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      let f = 0;
      let amp = 0.5;
      let fr = 3;
      for (let o = 0; o < 4; o++) {
        f += n1(u * fr, v * fr) * amp;
        amp *= 0.5;
        fr *= 2.1;
      }
      const rad = Math.hypot(u - 0.5, v - 0.5) * 2;
      let fall = Math.max(0, Math.min(1, 1 - rad));
      fall = fall * fall * (3 - 2 * fall);
      const dens = Math.max(0, Math.min(1, (f - 0.28) * 2.2)) * fall;
      const m = n2(u * 4, v * 4);
      const i = (y * S + x) * 4;
      img.data[i] = c1[0] + (c2[0] - c1[0]) * m;
      img.data[i + 1] = c1[1] + (c2[1] - c1[1]) * m;
      img.data[i + 2] = c1[2] + (c2[2] - c1[2]) * m;
      img.data[i + 3] = dens * 190;
    }
  }
  g.putImageData(img, 0, 0);
  return toTexture(c);
}

function discTexture() {
  const S = 512;
  const c = makeCanvas(S);
  const g = c.getContext("2d");
  const r = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  r.addColorStop(0, "rgba(255,200,120,0)");
  r.addColorStop(0.3, "rgba(255,200,120,0)");
  r.addColorStop(0.36, "rgba(255,240,200,0.95)");
  r.addColorStop(0.55, "rgba(255,150,60,0.55)");
  r.addColorStop(1, "rgba(180,50,20,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, S, S);
  const rand = mulberry32(99);
  g.globalCompositeOperation = "lighter";
  g.lineWidth = 1.2;
  for (let i = 0; i < 260; i++) {
    const rr = S * (0.17 + rand() * 0.3);
    const a0 = rand() * TAU;
    g.strokeStyle = `rgba(255,${150 + rand() * 90},${60 + rand() * 80},${0.05 + rand() * 0.12})`;
    g.beginPath();
    g.arc(S / 2, S / 2, rr, a0, a0 + 0.4 + rand() * 1.4);
    g.stroke();
  }
  return toTexture(c);
}

function formatDist(d) {
  return d >= 1000
    ? (d / 1000).toFixed(2) + " km"
    : Math.max(0, Math.round(d)) + " m";
}
const scaleDir = (dir, k) => [dir[0] * k, dir[1] * k, dir[2] * k];

// ---------------- Backdrop (follows the camera, so it never gets closer) ----------------
function Galaxies() {
  const items = useMemo(
    () => GALAXIES.map((gx) => ({ gx, map: galaxyTexture(gx) })),
    [],
  );
  return items.map(({ gx, map }) => (
    <sprite
      key={gx.id}
      position={scaleDir(gx.dir, SKY_RADIUS)}
      scale={[gx.size, gx.size * gx.squash, 1]}
    >
      <spriteMaterial
        map={map}
        rotation={gx.rot}
        transparent
        opacity={0.9}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
        fog={false}
      />
    </sprite>
  ));
}

function Nebulae() {
  const items = useMemo(
    () => NEBULAE.map((nb) => ({ nb, map: nebulaTexture(nb) })),
    [],
  );
  return items.map(({ nb, map }) => (
    <sprite
      key={nb.id}
      position={scaleDir(nb.dir, SKY_RADIUS * 1.02)}
      scale={[nb.size, nb.size, 1]}
    >
      <spriteMaterial
        map={map}
        rotation={nb.rot}
        transparent
        opacity={0.55}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
        fog={false}
      />
    </sprite>
  ));
}

function DistantStars() {
  const dotTex = useMemo(() => glowTexture("255,255,255", 32), []);
  const story = useGame((s) => s.gameMode === "story");
  const revealed = useGame((s) => s.gameMode === "story" && !!s.farewell);
  const destRef = useRef();
  const data = useMemo(() => {
    const R = SKY_RADIUS * 0.97;
    const aPos = new Float32Array(STARS.alive.length * 3);
    const aCol = new Float32Array(STARS.alive.length * 3);
    STARS.alive.forEach((s, i) => {
      aPos.set(scaleDir(s.dir, R), i * 3);
      aCol.set(s.tint, i * 3);
    });
    const sPos = new Float32Array(STARS.silent.length * 3);
    STARS.silent.forEach((s, i) => sPos.set(scaleDir(s.dir, R), i * 3));
    const dPos = new Float32Array(scaleDir(DESTINATION.dir, R));
    return { aPos, aCol, sPos, dPos };
  }, []);
  useFrame((st) => {
    if (destRef.current)
      destRef.current.material.size =
        7 + Math.sin(st.clock.elapsedTime * 2.2) * 1.6;
  });
  return (
    <>
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[data.aPos, 3]} />
          <bufferAttribute attach="attributes-color" args={[data.aCol, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={dotTex}
          size={3.4}
          sizeAttenuation={false}
          vertexColors
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
          fog={false}
        />
      </points>
      {/* The silent systems: faint, cold, clustered */}
      <points visible={story} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[data.sPos, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={dotTex}
          color="#4a5a74"
          size={2.6}
          sizeAttenuation={false}
          transparent
          opacity={0.6}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
          fog={false}
        />
      </points>
      {revealed && (
        <points ref={destRef} frustumCulled={false}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[data.dPos, 3]}
            />
          </bufferGeometry>
          <pointsMaterial
            map={dotTex}
            color="#ffb347"
            size={7}
            sizeAttenuation={false}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
            fog={false}
          />
        </points>
      )}
    </>
  );
}

function BlackHole() {
  const g = useRef();
  const disc = useRef();
  const tex = useMemo(() => discTexture(), []);
  const halo = useMemo(() => glowTexture("255,170,90", 128), []);
  const R = BLACK_HOLE.radius;
  useFrame(({ camera }, dt) => {
    g.current.lookAt(camera.position);
    disc.current.rotation.z += dt * 0.15;
  });
  return (
    <group ref={g} position={scaleDir(BLACK_HOLE.dir, SKY_RADIUS * 0.92)}>
      <sprite scale={[R * 14, R * 14, 1]}>
        <spriteMaterial
          map={halo}
          transparent
          opacity={0.5}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
          fog={false}
        />
      </sprite>
      <group rotation={[1.15, 0, 0.3]}>
        <mesh ref={disc}>
          <planeGeometry args={[R * 9, R * 9]} />
          <meshBasicMaterial
            map={tex}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
            fog={false}
          />
        </mesh>
      </group>
      <mesh>
        <sphereGeometry args={[R, 32, 32]} />
        <meshBasicMaterial color="#000000" fog={false} />
      </mesh>
      <mesh>
        <torusGeometry args={[R * 1.18, R * 0.025, 8, 96]} />
        <meshBasicMaterial color={HOT} toneMapped={false} fog={false} />
      </mesh>
    </group>
  );
}

function Pulsar() {
  const g = useRef();
  const spin = useRef();
  const glow = useMemo(() => glowTexture("170,210,255", 128), []);
  const beam = getBeamTexture();
  const geo = useMemo(() => {
    const x = new THREE.CylinderGeometry(70, 0, 4200, 16, 1, true);
    x.translate(0, 2100, 0);
    return x;
  }, []);
  useFrame(({ camera }, dt) => {
    g.current.lookAt(camera.position);
    spin.current.rotation.z += (dt * TAU) / PULSAR.period;
  });
  const beamMat = (
    <meshBasicMaterial
      map={beam}
      color={BEAM_TINT}
      transparent
      opacity={0.8}
      blending={THREE.AdditiveBlending}
      depthWrite={false}
      side={THREE.DoubleSide}
      toneMapped={false}
      fog={false}
    />
  );
  return (
    <group ref={g} position={scaleDir(PULSAR.dir, SKY_RADIUS * 0.85)}>
      <sprite scale={[1400, 1400, 1]}>
        <spriteMaterial
          map={glow}
          transparent
          opacity={0.8}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
          fog={false}
        />
      </sprite>
      <mesh>
        <sphereGeometry args={[40, 16, 16]} />
        <meshBasicMaterial color={BEAM_TINT} toneMapped={false} fog={false} />
      </mesh>
      <group rotation={[0.9, 0, 0]}>
        <group ref={spin}>
          <mesh geometry={geo}>{beamMat}</mesh>
          <mesh geometry={geo} rotation={[0, 0, Math.PI]}>
            {beamMat}
          </mesh>
        </group>
      </group>
    </group>
  );
}

function SkyShell({ near }) {
  const ref = useRef();
  const seed = useGame((s) => s.systemSeed);
  const story = useGame((s) => s.gameMode === "story");
  const spin = useMemo(() => skyRotation(seed, story), [seed, story]);
  useFrame(({ camera }) => ref.current.position.copy(camera.position));
  return (
    <group ref={ref} rotation={spin}>
      <Nebulae />
      <Galaxies />
      <DistantStars />
      <BlackHole />
      <Pulsar />
      {near.map((sys) => (
        <NearSystem key={`${seed}-${sys.id}`} sys={sys} />
      ))}
    </group>
  );
}

// ---------------- Real places (world space: you can fly to them) ----------------
// Other stars are light years away, so they live on the sky and never get closer.
// Aim at one and hold G to spool the jump drive.
const SPOOL_TIME = 6; // seconds holding G
const LOCK_ANGLE = 0.04; // radians, about 2.3 degrees around the star
const _w = new THREE.Vector3();
const _aim = new THREE.Vector3();
const _fwd = new THREE.Vector3();

function NearSystem({ sys }) {
  const group = useRef();
  const label = useRef();
  const spool = useRef(0);
  const spooling = useRef(false);
  const keys = useControls();
  const glow = useMemo(() => glowTexture(sys.rgb, 128), [sys]);
  const color = useMemo(() => new THREE.Color(...sys.color), [sys]);
  const title = sys.name ? sys.name.toUpperCase() : "UNCHARTED STAR";
  const R = sys.radius * 2.8;

  useFrame(({ camera }, dt) => {
    const S = useGame.getState();
    const show = S.phase === "playing" && S.mode === "flight";
    if (label.current) label.current.style.opacity = show ? 0.8 : 0;

    // Is the crosshair on this star?
    group.current.getWorldPosition(_w);
    _aim.copy(_w).sub(camera.position).normalize();
    camera.getWorldDirection(_fwd);
    const ang = Math.acos(THREE.MathUtils.clamp(_aim.dot(_fwd), -1, 1));
    const can = sys.reachable && S.gameMode === "adventure" && !S.jumping;
    const target = show && can && ang < LOCK_ANGLE;
    const blocked = camera.position.length() < JUMP_CLEARANCE; // too deep in the star's gravity well
    const cur = !!S.jumpTarget && S.jumpTarget.id === sys.id;

    if (target && (!cur || S.jumpTarget.blocked !== blocked))
      useGame.setState({
        jumpTarget: {
          id: sys.id,
          blocked,
          label: `${title} · ${formatLY(sys.ly)}`,
        },
      });
    if (!target && cur) useGame.setState({ jumpTarget: null, jumpPct: 0 });

    // Hold G to spool the jump drive
    const holding = target && !blocked && !!keys.current.KeyG;
    if (holding && !spooling.current) {
      spooling.current = true;
      startScan();
    }
    if (!holding && spooling.current) {
      spooling.current = false;
      stopScan();
    }
    spool.current = holding
      ? Math.min(1, spool.current + dt / SPOOL_TIME)
      : Math.max(0, spool.current - dt * 0.8);
    if (holding) setScanProgress(spool.current);
    const pct = Math.round(spool.current * 50) * 2;
    if (cur && pct !== S.jumpPct) useGame.setState({ jumpPct: pct });
    if (spool.current >= 1) {
      spool.current = 0;
      spooling.current = false;
      stopScan();
      jumpTo(sys);
    }
  });

  return (
    <group ref={group} position={scaleDir(sys.dir, SKY_RADIUS * 0.94)}>
      <mesh>
        <sphereGeometry args={[R, 24, 24]} />
        <meshBasicMaterial color={color} toneMapped={false} fog={false} />
      </mesh>
      <sprite scale={[R * 9, R * 9, 1]}>
        <spriteMaterial
          map={glow}
          transparent
          opacity={0.8}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
          fog={false}
        />
      </sprite>
      <Html
        position={[0, R * 2.6, 0]}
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
          <div style={{ fontSize: 12, letterSpacing: 4 }}>{title}</div>
          <div style={{ fontSize: 11, opacity: 0.7, marginTop: 2 }}>
            {sys.designation} · {sys.spectral}-type · {formatLY(sys.ly)}
          </div>
        </div>
      </Html>
    </group>
  );
}

function AsteroidBelt({ belt }) {
  const group = useRef();
  const mesh = useRef();
  useLayoutEffect(() => {
    const rand = mulberry32(belt.seed);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    for (let i = 0; i < belt.count; i++) {
      const a = rand() * TAU;
      const r = belt.radius + (rand() + rand() - 1) * belt.width;
      p.set(
        Math.cos(a) * r,
        (rand() + rand() - 1) * belt.height,
        Math.sin(a) * r,
      );
      e.set(rand() * 6, rand() * 6, rand() * 6);
      q.setFromEuler(e);
      const sc =
        belt.minSize + Math.pow(rand(), 3) * (belt.maxSize - belt.minSize);
      s.set(sc, sc * (0.6 + rand() * 0.6), sc * (0.7 + rand() * 0.5));
      m.compose(p, q, s);
      mesh.current.setMatrixAt(i, m);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  }, []);
  useFrame((_, dt) => {
    group.current.rotation.y += dt * 0.0025;
  });
  return (
    <group ref={group} rotation={belt.tilt || [0, 0, 0]}>
      <instancedMesh
        ref={mesh}
        args={[null, null, belt.count]}
        frustumCulled={false}
      >
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#7d7468" roughness={1} flatShading />
      </instancedMesh>
    </group>
  );
}

const _v = new THREE.Vector3();
const _away = new THREE.Vector3();
const _dust = new THREE.Vector3();

function Comet({ c }) {
  const g = useRef();
  const ion = useRef();
  const dust = useRef();
  const beam = getBeamTexture();
  const glow = useMemo(() => glowTexture("200,225,255", 64), []);
  const geo = useMemo(() => {
    const x = new THREE.CylinderGeometry(1, 0.06, 1, 14, 1, true);
    x.translate(0, 0.5, 0);
    return x;
  }, []);
  useFrame((st) => {
    const t = st.clock.elapsedTime + timeRef.offset;
    const M = ((((t / c.period + c.phase) % 1) + 1) % 1) * TAU;
    let E = c.e > 0.8 ? Math.PI : M;
    for (let i = 0; i < 8; i++)
      E -= (E - c.e * Math.sin(E) - M) / (1 - c.e * Math.cos(E));
    const xv = c.a * (Math.cos(E) - c.e);
    const yv = c.a * Math.sqrt(1 - c.e * c.e) * Math.sin(E);
    const cw = Math.cos(c.arg);
    const sw = Math.sin(c.arg);
    const px = xv * cw - yv * sw;
    const pz = xv * sw + yv * cw;
    _v.set(px, pz * Math.sin(c.inc), pz * Math.cos(c.inc));
    g.current.position.copy(_v);

    const d = _v.length();
    _away.copy(_v).normalize();
    const len = THREE.MathUtils.clamp(
      c.tail * Math.pow(1800 / d, 1.1),
      40,
      1100,
    );
    ion.current.quaternion.setFromUnitVectors(AXIS_Y, _away);
    ion.current.scale.set(len * 0.06, len, len * 0.06);
    _dust.copy(_away).applyAxisAngle(AXIS_Y, 0.25);
    dust.current.quaternion.setFromUnitVectors(AXIS_Y, _dust);
    dust.current.scale.set(len * 0.1, len * 0.7, len * 0.1);
    const k = THREE.MathUtils.clamp(1.5 - d / 5500, 0.12, 1);
    ion.current.material.opacity = 0.85 * k;
    dust.current.material.opacity = 0.6 * k;
  });
  const tail = (color) => (
    <meshBasicMaterial
      map={beam}
      color={color}
      transparent
      opacity={0.6}
      blending={THREE.AdditiveBlending}
      depthWrite={false}
      side={THREE.DoubleSide}
      toneMapped={false}
    />
  );
  return (
    <group ref={g}>
      <mesh>
        <sphereGeometry args={[7, 12, 12]} />
        <meshBasicMaterial color="#dfe8f0" toneMapped={false} />
      </mesh>
      <sprite scale={[150, 150, 1]}>
        <spriteMaterial
          map={glow}
          transparent
          opacity={0.7}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>
      <mesh ref={ion} geometry={geo}>
        {tail("#7fb6ff")}
      </mesh>
      <mesh ref={dust} geometry={geo}>
        {tail("#ffdcaa")}
      </mesh>
    </group>
  );
}
export default function DeepSky() {
  const seed = useGame((s) => s.systemSeed);
  const gameMode = useGame((s) => s.gameMode);
  const cameFrom = useGame((s) => s.cameFrom);
  const visited = useGame((s) => s.visited);
  const near = useMemo(
    () => nearSystemsFor(seed, gameMode, cameFrom, visited),
    [seed, gameMode, cameFrom, visited],
  );
  const extras = useMemo(() => extrasFor(seed, gameMode), [seed, gameMode]);
  return (
    <>
      <SkyShell near={near} />
      {extras.belts.map((b, i) => (
        <AsteroidBelt key={`${seed}-b${i}`} belt={b} />
      ))}
      {extras.comets.map((c) => (
        <Comet key={`${seed}-${c.id}`} c={c} />
      ))}
    </>
  );
}
