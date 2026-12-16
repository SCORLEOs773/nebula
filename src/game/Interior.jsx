import { useRef, useMemo, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  useGame,
  collectKept,
  openDecision,
  makeChoice,
  finishChapter,
  enterAntechamber,
  enterHall,
  openFarewell,
  makeFarewell,
  finishChapterTwo,
  stairSealedHint,
} from "./store";
import { useControls } from "./useControls";
import { mouse } from "./input";
import { interiorPose, surfacePose } from "./save";
import { SITES } from "./terrain";
import { KEPT } from "./lore";
import { beginEcho, pressPylon, resetEcho } from "./echo";
import { setHum, stepMetal } from "./audio";

const clamp = THREE.MathUtils.clamp;
const SENS = 0.0022;
const EYE = 1.7;

// ---------------- Layout (all in one place) ----------------
const C = { x: 0, z: -62 }; // antechamber centre
const R = 21; // antechamber radius
const H = 16; // antechamber height
const CW = 3.6; // corridor half-width
const PYLON_R = 12;
const PYLON_COLORS = ["#5ad1ff", "#ffb347", "#9fe3b0", "#c8a6ff"];
const PYLON_NAMES = ["VARGA", "OKAFOR", "REYES", "TAM"];
const PYLONS = [0, 1, 2, 3].map((i) => {
  const a = (i + 0.5) * (Math.PI / 2);
  return { a, x: C.x + Math.sin(a) * PYLON_R, z: C.z + Math.cos(a) * PYLON_R };
});
// Same order as KEPT in lore.js: Reyes, Tam, Okafor, Varga
const FIGURES = [
  { x: -9, z: -138 },
  { x: 9, z: -138 },
  { x: -9, z: -154 },
  { x: 12, z: -166 },
];
const VOICE = { x: 0, z: -158 };
const STAIR = { x: 0, z: -176 };
const COL_Z = [-128, -137, -146, -155, -164, -173];
const COL_X = 15;

// Chapter Two: the stair leads down to a landing and a round chamber (the Undercroft).
// It sits 26 m lower, far behind the hall, so it never overlaps the rooms above.
const DEPTH = -26;
const DEEP_Z = -195; // anything south of this is below the stair
const UC = { x: 0, z: -236, r: 20, h: 14 };
const UC_FIGS = [0, 1, 2, 3].map((i) => {
  const a = (i + 0.5) * (Math.PI / 2);
  return { x: UC.x + Math.sin(a) * 11, z: UC.z + Math.cos(a) * 11 };
});
const depthAt = (z) => (z < DEEP_Z ? DEPTH : 0);

const STAIR_BLOCK = { x: STAIR.x, z: STAIR.z, r: 3.6 };

const OBSTACLES = [
  { x: C.x, z: C.z, r: 2.4 },
  ...PYLONS.map((p) => ({ x: p.x, z: p.z, r: 1.3 })),
  ...FIGURES.map((f) => ({ x: f.x, z: f.z, r: 1.0 })),
  { x: VOICE.x, z: VOICE.z, r: 1.4 },
  STAIR_BLOCK,
  { x: UC.x, z: UC.z, r: 1.8 },
  ...UC_FIGS.map((f) => ({ x: f.x, z: f.z, r: 1.0 })),
  ...COL_Z.flatMap((z) => [-COL_X, COL_X].map((x) => ({ x, z, r: 1.0 }))),
];
// Once Control has confessed, the stair is no longer solid
const OBSTACLES_OPEN = OBSTACLES.filter((o) => o !== STAIR_BLOCK);

function walkable(x, z, solved) {
  if (Math.abs(x) < CW - 0.7 && z <= 2.2 && z >= -44) return true; // entry corridor
  if (Math.hypot(x - C.x, z - C.z) < R - 0.9) return true; // antechamber
  if (solved && Math.abs(x) < CW - 0.7 && z <= -80 && z >= -122) return true; // far corridor
  if (Math.abs(x) < 16.2 && z <= -121 && z >= -180.2) return true; // hall
  if (Math.abs(x) < CW - 0.7 && z <= -200 && z >= -217) return true; // landing below the stair
  if (Math.hypot(x - UC.x, z - UC.z) < UC.r - 0.9) return true; // the Undercroft
  return false;
}

// ---------------- Materials ----------------
const WALL = { color: "#3d5068", roughness: 0.85, metalness: 0.1 };
const FLOOR = { color: "#27354a", roughness: 0.7, metalness: 0.2 };
const SEAM = new THREE.Color(0.25, 0.95, 1.35);
const PORTAL = new THREE.Color(1.3, 1.4, 1.5);
const COLS = PYLON_COLORS.map((c) => new THREE.Color(c));

function Seam({ position, size }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshBasicMaterial color={SEAM} toneMapped={false} />
    </mesh>
  );
}

// White-on-clear glyphs, tinted by each pylon's colour
function makeGlyph(i) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.translate(128, 128);
  g.strokeStyle = "#ffffff";
  g.lineWidth = 14;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  if (i === 0) {
    g.arc(0, 0, 78, 0, Math.PI * 2);
    g.moveTo(0, -78);
    g.lineTo(0, 78);
  } else if (i === 1) {
    g.moveTo(0, -84);
    g.lineTo(76, 62);
    g.lineTo(-76, 62);
    g.closePath();
    g.moveTo(14, 24);
    g.arc(0, 24, 14, 0, Math.PI * 2);
  } else if (i === 2) {
    g.arc(0, -24, 64, Math.PI, 0);
    g.moveTo(-64, 56);
    g.arc(0, 56, 64, Math.PI, 0);
  } else {
    g.moveTo(0, -86);
    g.lineTo(72, 0);
    g.lineTo(0, 86);
    g.lineTo(-72, 0);
    g.closePath();
    g.moveTo(12, 0);
    g.arc(0, 0, 12, 0, Math.PI * 2);
  }
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------- Building blocks ----------------
function Corridor({ z0, z1 }) {
  const len = z0 - z1;
  const cz = (z0 + z1) / 2;
  const n = Math.max(1, Math.floor(len / 7));
  return (
    <group position={[0, 0, cz]}>
      <mesh position={[0, -0.25, 0]}>
        <boxGeometry args={[CW * 2 + 1, 0.5, len]} />
        <meshStandardMaterial {...FLOOR} />
      </mesh>
      <mesh position={[0, 7.25, 0]}>
        <boxGeometry args={[CW * 2 + 1, 0.5, len]} />
        <meshStandardMaterial {...WALL} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * (CW + 0.25), 3.5, 0]}>
            <boxGeometry args={[0.5, 7, len]} />
            <meshStandardMaterial {...WALL} />
          </mesh>
          <Seam position={[s * (CW - 0.05), 0.08, 0]} size={[0.1, 0.1, len]} />
          <Seam position={[s * (CW - 0.05), 6.9, 0]} size={[0.1, 0.1, len]} />
        </group>
      ))}
      {Array.from({ length: n }, (_, i) => (
        <Seam
          key={i}
          position={[0, 6.92, -len / 2 + (i + 0.5) * (len / n)]}
          size={[2.4, 0.08, 1.0]}
        />
      ))}
    </group>
  );
}

function EntryPortal() {
  return (
    <mesh position={[0, 3.5, 2.9]}>
      <planeGeometry args={[CW * 2 + 0.4, 7.2]} />
      <meshBasicMaterial
        color={PORTAL}
        toneMapped={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function Pedestal() {
  const orb = useRef();
  useFrame((st) => {
    const S = useGame.getState();
    const t = st.clock.elapsedTime;
    let r = 1.3,
      g = 0.85,
      b = 0.3;
    let k = 0.7 + Math.sin(t * 2) * 0.25;
    if (S.echoStatus === "listen" || S.echoStatus === "wait") {
      r = 1.4;
      g = 1.4;
      b = 1.5;
      k = 1;
    } else if (S.echoStatus === "input") {
      r = 0.3;
      g = 1.2;
      b = 1.5;
      k = 1;
    }
    if (S.echoSolved) {
      r = 0.5;
      g = 1.5;
      b = 0.7;
      k = 0.8;
    }
    orb.current.material.color.setRGB(r * k, g * k, b * k);
    orb.current.position.y = 2.5 + Math.sin(t * 1.4) * 0.15;
    orb.current.rotation.y = t;
  });
  return (
    <group>
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[1.9, 2.2, 1.2, 32]} />
        <meshStandardMaterial color="#1b2536" roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh position={[0, 1.22, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.2, 1.5, 48]} />
        <meshBasicMaterial color={SEAM} toneMapped={false} />
      </mesh>
      <mesh ref={orb} position={[0, 2.5, 0]}>
        <octahedronGeometry args={[0.5, 0]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
    </group>
  );
}

function Pylon({ i, tex }) {
  const p = PYLONS[i];
  const lit = useRef(0);
  const orb = useRef();
  const panel = useRef();
  const beam = useRef();
  const pool = useRef();

  useFrame((_, dt) => {
    const on = useGame.getState().echoLit === i;
    lit.current +=
      ((on ? 1 : 0) - lit.current) * (1 - Math.exp(-(on ? 20 : 3.5) * dt));
    const l = lit.current;
    orb.current.material.color.copy(COLS[i]).multiplyScalar(0.3 + l * 2.6);
    panel.current.material.color.copy(COLS[i]).multiplyScalar(0.4 + l * 2.2);
    beam.current.material.opacity = l * 0.5;
    pool.current.material.opacity = l * 0.4;
  });

  return (
    <group position={[p.x, 0, p.z]} rotation={[0, p.a + Math.PI, 0]}>
      <mesh position={[0, 3, 0]}>
        <boxGeometry args={[1.8, 6, 1.8]} />
        <meshStandardMaterial color="#1b2536" roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[2.6, 0.5, 2.6]} />
        <meshStandardMaterial color="#141c29" roughness={0.7} metalness={0.3} />
      </mesh>
      <mesh ref={panel} position={[0, 3.4, 0.92]}>
        <planeGeometry args={[1.4, 1.4]} />
        <meshBasicMaterial
          map={tex}
          color={PYLON_COLORS[i]}
          transparent
          toneMapped={false}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={orb} position={[0, 7, 0]}>
        <octahedronGeometry args={[0.45, 0]} />
        <meshBasicMaterial color={PYLON_COLORS[i]} toneMapped={false} />
      </mesh>
      <mesh ref={beam} position={[0, 11.5, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 9, 8, 1, true]} />
        <meshBasicMaterial
          color={PYLON_COLORS[i]}
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={pool} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <circleGeometry args={[5, 40]} />
        <meshBasicMaterial
          color={PYLON_COLORS[i]}
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function Antechamber({ tex }) {
  const arc = { side: THREE.DoubleSide, ...WALL };
  return (
    <group>
      <group position={[C.x, 0, C.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[R, 64]} />
          <meshStandardMaterial {...FLOOR} />
        </mesh>
        {[4.6, 9, 16.5].map((r) => (
          <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
            <ringGeometry args={[r, r + 0.14, 96]} />
            <meshBasicMaterial color={SEAM} toneMapped={false} />
          </mesh>
        ))}
        {/* Two wall arcs leave a doorway at each end */}
        <mesh position={[0, H / 2, 0]}>
          <cylinderGeometry
            args={[R, R, H, 48, 1, true, 0.18, Math.PI - 0.36]}
          />
          <meshStandardMaterial {...arc} />
        </mesh>
        <mesh position={[0, H / 2, 0]}>
          <cylinderGeometry
            args={[R, R, H, 48, 1, true, Math.PI + 0.18, Math.PI - 0.36]}
          />
          <meshStandardMaterial {...arc} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, H, 0]}>
          <circleGeometry args={[R, 64]} />
          <meshStandardMaterial
            color="#1c2636"
            side={THREE.DoubleSide}
            roughness={0.9}
          />
        </mesh>
        {[6, 14].map((r) => (
          <mesh
            key={r}
            rotation={[Math.PI / 2, 0, 0]}
            position={[0, H - 0.06, 0]}
          >
            <ringGeometry args={[r, r + 0.18, 96]} />
            <meshBasicMaterial
              color={SEAM}
              toneMapped={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
        <Pedestal />
      </group>
      {/* Fill above each corridor opening */}
      <mesh position={[0, 11.5, C.z + R - 0.3]}>
        <boxGeometry args={[CW * 2 + 0.6, 9, 0.6]} />
        <meshStandardMaterial {...WALL} />
      </mesh>
      <mesh position={[0, 11.5, C.z - R + 0.3]}>
        <boxGeometry args={[CW * 2 + 0.6, 9, 0.6]} />
        <meshStandardMaterial {...WALL} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <Pylon key={i} i={i} tex={tex[i]} />
      ))}
    </group>
  );
}

// Opens after the Echo is solved
function Gate() {
  const g = useRef();
  const y = useRef(0);
  const t0 = useRef(null);
  useFrame((st, dt) => {
    const solved = useGame.getState().echoSolved;
    const now = st.clock.elapsedTime;
    if (solved && t0.current === null) t0.current = now;
    if (!solved) t0.current = null;
    const open = solved && now - t0.current > 1.4;
    y.current +=
      ((open ? 8.5 : 0) - y.current) * (1 - Math.exp(-(open ? 1.6 : 6) * dt));
    g.current.position.y = y.current;
    g.current.visible = y.current < 8.2;
  });
  return (
    <group ref={g} position={[0, 0, C.z - R + 0.4]}>
      <mesh position={[0, 3.6, 0]}>
        <boxGeometry args={[CW * 2 + 0.5, 7.2, 0.7]} />
        <meshStandardMaterial color="#10161f" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, 3.6, 0.38]}>
        <boxGeometry args={[0.16, 6.4, 0.06]} />
        <meshBasicMaterial color={SEAM} toneMapped={false} />
      </mesh>
      <mesh position={[0, 3.6, 0.38]} rotation={[0, 0, Math.PI / 4]}>
        <ringGeometry args={[0.8, 0.95, 4]} />
        <meshBasicMaterial
          color={SEAM}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

function Figure({ k, p }) {
  const body = useRef();
  const heard = useGame((s) => !!s.kept[k.id]);
  useFrame((st) => {
    const t = st.clock.elapsedTime;
    body.current.scale.y = 1 + Math.sin(t * 1.1 + p.x) * 0.012;
    body.current.material.opacity =
      0.4 + Math.sin(t * 0.9 + p.z) * 0.06 + (heard ? 0.12 : 0);
  });
  const color = heard ? "#e8f6ff" : "#9fd8ff";
  return (
    <group position={[p.x, 0, p.z]}>
      <mesh ref={body} position={[0, 0.86, 0]}>
        <capsuleGeometry args={[0.26, 0.9, 4, 12]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.45}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 1.8, 0]}>
        <sphereGeometry args={[0.19, 16, 16]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.55}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[0.7, 0.85, 40]} />
        <meshBasicMaterial
          color={heard ? "#9fe3b0" : SEAM}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function Voice({ at = VOICE }) {
  const rings = useRef([]);
  const core = useRef();
  useFrame((st) => {
    const t = st.clock.elapsedTime;
    rings.current.forEach((r, i) => {
      if (!r) return;
      r.rotation.x = t * 0.3 * (i + 1) + i;
      r.rotation.y = t * 0.35 * (i % 2 ? -1 : 1);
      r.position.y = 4 + i * 2.2 + Math.sin(t + i) * 0.2;
    });
    core.current.material.opacity = 0.5 + Math.sin(t * 2) * 0.12;
  });
  return (
    <group position={[at.x, 0, at.z]}>
      <mesh ref={core} position={[0, 6.5, 0]}>
        <cylinderGeometry args={[0.45, 0.45, 13, 16, 1, true]} />
        <meshBasicMaterial
          color="#ffb347"
          transparent
          opacity={0.5}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          ref={(el) => (rings.current[i] = el)}
          position={[0, 4 + i * 2.2, 0]}
        >
          <torusGeometry args={[1.4 + i * 0.35, 0.04, 8, 64]} />
          <meshBasicMaterial color="#ffb347" toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[2.2, 2.4, 0.3, 32]} />
        <meshStandardMaterial color="#10161f" roughness={0.6} metalness={0.3} />
      </mesh>
    </group>
  );
}

// Sealed until you answer; then it opens into a descending stair of light
function Stair() {
  const choice = useGame((s) => s.choice);
  const open = useGame((s) => s.ch2Stage >= 2);
  const rings = useRef([]);
  useFrame((st) => {
    const t = st.clock.elapsedTime;
    rings.current.forEach((m, i) => {
      if (m) m.material.opacity = 0.9 * (0.5 + 0.5 * Math.sin(t * 2 - i * 0.8));
    });
  });
  return (
    <group position={[STAIR.x, 0.02, STAIR.z]}>
      {!choice && (
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[3.4, 40]} />
          <meshStandardMaterial color="#141b26" roughness={0.7} />
        </mesh>
      )}
      {choice && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 0]}>
            <circleGeometry args={[3.4, 40]} />
            <meshBasicMaterial color="#000000" />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh
              key={i}
              ref={(el) => (rings.current[i] = el)}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, 0.01 + i * 0.001, 0]}
            >
              <ringGeometry args={[3.2 - i * 0.5, 3.35 - i * 0.5, 48]} />
              <meshBasicMaterial
                color="#ffb347"
                transparent
                opacity={0.8}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          ))}
        </>
      )}
      {open && (
        <mesh position={[0, 4, 0]}>
          <cylinderGeometry args={[3.2, 3.2, 8, 32, 1, true]} />
          <meshBasicMaterial
            color="#ffb347"
            transparent
            opacity={0.1}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
    </group>
  );
}

function Hall() {
  const cz = -151;
  const len = 60;
  const W = 34;
  const HH = 14;
  return (
    <group>
      <mesh position={[0, -0.25, cz]}>
        <boxGeometry args={[W + 1, 0.5, len + 1]} />
        <meshStandardMaterial {...FLOOR} />
      </mesh>
      <mesh position={[0, HH + 0.25, cz]}>
        <boxGeometry args={[W + 1, 0.5, len + 1]} />
        <meshStandardMaterial {...WALL} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (W / 2 + 0.25), HH / 2, cz]}>
          <boxGeometry args={[0.5, HH, len + 1]} />
          <meshStandardMaterial {...WALL} />
        </mesh>
      ))}
      <mesh position={[0, HH / 2, -181.25]}>
        <boxGeometry args={[W + 1, HH, 0.5]} />
        <meshStandardMaterial {...WALL} />
      </mesh>
      {/* Near wall, with the doorway */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (CW + (W / 2 - CW) / 2), HH / 2, -121.25]}>
          <boxGeometry args={[W / 2 - CW, HH, 0.5]} />
          <meshStandardMaterial {...WALL} />
        </mesh>
      ))}
      <mesh position={[0, 10.5, -121.25]}>
        <boxGeometry args={[CW * 2 + 0.5, 7, 0.5]} />
        <meshStandardMaterial {...WALL} />
      </mesh>
      {/* Columns */}
      {COL_Z.flatMap((z) =>
        [-1, 1].map((s) => (
          <group key={`${z}${s}`} position={[s * COL_X, 0, z]}>
            <mesh position={[0, HH / 2, 0]}>
              <boxGeometry args={[1.2, HH, 1.2]} />
              <meshStandardMaterial
                color="#1f2b3d"
                roughness={0.7}
                metalness={0.2}
              />
            </mesh>
            <Seam
              position={[-s * 0.65, HH / 2, 0]}
              size={[0.08, HH - 1.5, 0.08]}
            />
          </group>
        )),
      )}
      {/* Floor guide lines and ceiling strips */}
      {[-6, 6].map((x) => (
        <Seam key={x} position={[x, 0.03, cz]} size={[0.1, 0.03, len - 4]} />
      ))}
      {[-126, -146, -166].map((z) => (
        <Seam key={z} position={[0, HH - 0.05, z]} size={[20, 0.1, 0.2]} />
      ))}
      {FIGURES.map((p, i) => (
        <Figure key={KEPT[i].id} k={KEPT[i]} p={p} />
      ))}
      <Voice />
      <Stair />
    </group>
  );
}

// ---------------- Chapter Two: below the stair ----------------
// The chart the stair draws after the farewell: thirty-one dark points and one that is not.
function Chart() {
  const bright = useRef();
  const LIT = 17;
  const pts = useMemo(() => {
    const out = [];
    for (let i = 0; i < 32; i++) {
      const th = Math.PI - 1.05 + (i / 31) * 2.1;
      out.push({
        x: UC.x + Math.sin(th) * (UC.r - 0.7),
        z: UC.z + Math.cos(th) * (UC.r - 0.7),
        y: 3 + ((i * 7) % 11) * 0.75,
      });
    }
    return out;
  }, []);
  useFrame((st) => {
    if (bright.current)
      bright.current.scale.setScalar(
        1 + Math.sin(st.clock.elapsedTime * 2.2) * 0.25,
      );
  });
  return (
    <group>
      {pts.map((p, i) =>
        i === LIT ? (
          <mesh key={i} ref={bright} position={[p.x, p.y, p.z]}>
            <sphereGeometry args={[0.32, 16, 16]} />
            <meshBasicMaterial color="#ffb347" toneMapped={false} />
          </mesh>
        ) : (
          <mesh key={i} position={[p.x, p.y, p.z]}>
            <sphereGeometry args={[0.1, 8, 8]} />
            <meshBasicMaterial color="#3a4a62" toneMapped={false} />
          </mesh>
        ),
      )}
    </group>
  );
}

function Undercroft() {
  const farewell = useGame((s) => s.farewell);
  const arc = { side: THREE.DoubleSide, ...WALL };
  return (
    <group position={[0, DEPTH, 0]}>
      <pointLight
        position={[0, 5.5, -208]}
        color="#7fdcff"
        intensity={3}
        decay={0}
        distance={34}
      />
      <pointLight
        position={[UC.x, 10, UC.z]}
        color="#ffd9a0"
        intensity={3.2}
        decay={0}
        distance={52}
      />
      <Corridor z0={-199.5} z1={-217} />
      <group position={[UC.x, 0, UC.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[UC.r, 64]} />
          <meshStandardMaterial {...FLOOR} />
        </mesh>
        {[6, 12, 18].map((r) => (
          <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
            <ringGeometry args={[r, r + 0.14, 96]} />
            <meshBasicMaterial color={SEAM} toneMapped={false} />
          </mesh>
        ))}
        {/* One wall with a doorway where the landing enters */}
        <mesh position={[0, UC.h / 2, 0]}>
          <cylinderGeometry
            args={[UC.r, UC.r, UC.h, 64, 1, true, 0.2, Math.PI * 2 - 0.4]}
          />
          <meshStandardMaterial {...arc} />
        </mesh>
        <mesh position={[0, UC.h - 3.5, UC.r - 0.3]}>
          <boxGeometry args={[CW * 2 + 0.6, 7, 0.6]} />
          <meshStandardMaterial {...WALL} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, UC.h, 0]}>
          <circleGeometry args={[UC.r, 64]} />
          <meshStandardMaterial
            color="#1c2636"
            side={THREE.DoubleSide}
            roughness={0.9}
          />
        </mesh>
      </group>
      <Voice at={UC} />
      {UC_FIGS.map((p, i) => (
        <Figure key={KEPT[i].id} k={KEPT[i]} p={p} />
      ))}
      {farewell && <Chart />}
    </group>
  );
}

// ---------------- Player (first person) ----------------
function Player() {
  const keys = useControls();
  const { camera } = useThree();
  const st = useRef({
    x: 0,
    z: -4,
    yaw: 0,
    pitch: 0,
    vx: 0,
    vz: 0,
    bob: 0,
    step: 0,
    e: false,
    d1: false,
    d2: false,
    leaving: false,
    fwT: 0,
  });

  useEffect(() => {
    const s = st.current;
    if (interiorPose.valid) {
      s.x = interiorPose.x;
      s.z = interiorPose.z;
      s.yaw = interiorPose.yaw;
    } else {
      s.x = 0;
      s.z = -4;
      s.yaw = 0;
    }
    s.pitch = 0;
    s.leaving = false;
    camera.rotation.order = "YXZ";
    camera.up.set(0, 1, 0);
    camera.near = 0.1;
    camera.fov = 72;
    camera.updateProjectionMatrix();
    camera.position.set(s.x, EYE + depthAt(s.z), s.z);
    camera.rotation.set(0, s.yaw, 0);
    setHum(0.6);
    return () => {
      setHum(0);
      camera.near = 0.5;
      camera.rotation.order = "XYZ";
      camera.updateProjectionMatrix();
      resetEcho();
      useGame.setState({ prompt: null });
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

    const frozen =
      S.decisionOpen || S.farewellOpen || S.chapterEnd || S.ch2End || s.leaving;

    // Decision keys (the first choice, and the farewell below the stair)
    if (S.decisionOpen || S.farewellOpen) {
      const d1 = !!(k.Digit1 || k.Numpad1);
      const d2 = !!(k.Digit2 || k.Numpad2);
      if (d1 && !s.d1) {
        if (S.decisionOpen) makeChoice("answered");
        else makeFarewell("goodbye");
      } else if (d2 && !s.d2) {
        if (S.decisionOpen) makeChoice("silent");
        else makeFarewell("wordless");
      }
      s.d1 = d1;
      s.d2 = d2;
    }

    // Move
    let fx = 0,
      fz = 0;
    if (!frozen) {
      if (k.KeyW) fz += 1;
      if (k.KeyS) fz -= 1;
      if (k.KeyD) fx += 1;
      if (k.KeyA) fx -= 1;
    }
    const len = Math.hypot(fx, fz) || 1;
    const run = !!(k.ShiftLeft || k.ShiftRight);
    const sp = run ? 10 : 5.2;
    const sin = Math.sin(s.yaw),
      cos = Math.cos(s.yaw);
    const tx = ((-sin * fz + cos * fx) / len) * sp;
    const tz = ((-cos * fz - sin * fx) / len) * sp;
    const a = 1 - Math.exp(-10 * dt);
    s.vx += (tx - s.vx) * a;
    s.vz += (tz - s.vz) * a;

    const nx = s.x + s.vx * dt;
    const nz = s.z + s.vz * dt;
    const solved = S.echoSolved;
    if (walkable(nx, nz, solved)) {
      s.x = nx;
      s.z = nz;
    } else if (walkable(nx, s.z, solved)) {
      s.x = nx;
      s.vz *= 0.3;
    } else if (walkable(s.x, nz, solved)) {
      s.z = nz;
      s.vx *= 0.3;
    } else {
      s.vx *= 0.2;
      s.vz *= 0.2;
    }
    const obstacles = S.ch2Stage >= 2 ? OBSTACLES_OPEN : OBSTACLES;
    for (const o of obstacles) {
      const dx = s.x - o.x,
        dz = s.z - o.z;
      const d = Math.hypot(dx, dz);
      if (d < o.r && d > 0.001) {
        s.x = o.x + (dx / d) * o.r;
        s.z = o.z + (dz / d) * o.r;
      }
    }

    // Camera, head bob, footsteps
    const spd = Math.hypot(s.vx, s.vz);
    s.bob += spd * dt * 0.9;
    s.step += spd * dt;
    if (s.step > (run ? 3.4 : 2.4)) {
      s.step = 0;
      stepMetal(run);
    }
    camera.position.set(
      s.x,
      EYE + depthAt(s.z) + Math.sin(s.bob * 2.4) * 0.045 * Math.min(1, spd / 5),
      s.z,
    );
    camera.rotation.set(s.pitch, s.yaw, 0);

    interiorPose.x = s.x;
    interiorPose.z = s.z;
    interiorPose.yaw = s.yaw;
    interiorPose.valid = true;

    // Story zones
    if (s.z < -46 && !S.antechamberSeen) enterAntechamber();
    if (s.z < -125 && !S.hallSeen) enterHall();

    // Leaving through the entrance
    if (!s.leaving && s.z > 1.2) {
      s.leaving = true;
      useGame.setState({ fade: 1, prompt: null });
      setTimeout(() => {
        surfacePose.x = SITES.door.x;
        surfacePose.z = SITES.door.z + 14;
        surfacePose.yaw = Math.PI;
        surfacePose.valid = true;
        interiorPose.valid = false;
        useGame.setState({ mode: "surface", fade: 0 });
      }, 1400);
    }

    // Interaction
    const dist = (x, z) => Math.hypot(s.x - x, s.z - z);
    let prompt = null;
    let action = null;

    if (dist(C.x, C.z) < 5 && !S.echoSolved) {
      if (S.echoStatus === "idle") {
        prompt = "E · TOUCH THE PEDESTAL";
        action = beginEcho;
      } else if (S.echoStatus === "input") {
        prompt = "E · HEAR THE SONG AGAIN";
        action = beginEcho;
      }
    }
    if (S.echoStatus === "input") {
      PYLONS.forEach((p, i) => {
        if (dist(p.x, p.z) < 3.8) {
          prompt = `E · SING · ${PYLON_NAMES[i]}`;
          action = () => pressPylon(i);
        }
      });
    }
    KEPT.forEach((kp, i) => {
      if (!S.kept[kp.id] && dist(FIGURES[i].x, FIGURES[i].z) < 3.8) {
        prompt = `E · LISTEN TO ${kp.name}`;
        action = () => collectKept(kp);
      }
    });
    if (!S.choice && !S.decisionOpen && dist(VOICE.x, VOICE.z) < 6.5) {
      prompt = "E · ANSWER THE LIGHT";
      action = openDecision;
    }
    if (
      S.ch2Stage === 2 &&
      !S.farewell &&
      !S.farewellOpen &&
      s.z < DEEP_Z &&
      dist(UC.x, UC.z) < 7
    ) {
      prompt = "E · LISTEN TO THE STAIR";
      action = openFarewell;
    }
    if (frozen) prompt = null;
    if (prompt !== S.prompt) useGame.setState({ prompt });

    const e = !!k.KeyE;
    if (e && !s.e && action && !frozen) action();
    s.e = e;

    // Chapter Two: down the stair after Control's confession, and back up again
    if (!s.leaving && S.ch2Stage >= 2) {
      const moveTo = (x, z, yaw) => {
        s.leaving = true;
        useGame.setState({ fade: 1, prompt: null });
        setTimeout(() => {
          s.x = x;
          s.z = z;
          s.yaw = yaw;
          s.pitch = 0;
          s.vx = 0;
          s.vz = 0;
          s.leaving = false;
          useGame.setState({ fade: 0 });
        }, 1400);
      };
      if (s.z > DEEP_Z && dist(STAIR.x, STAIR.z) < 2.4) moveTo(0, -207, 0);
      else if (s.z < DEEP_Z && s.z > -201.4) moveTo(0, -170, Math.PI);
    }
    // After the farewell, give the player a moment before the chapter closes
    if (S.farewell && !S.achievements.chapter2) {
      s.fwT += dt;
      if (s.fwT > 24) finishChapterTwo();
    }

    // Chapter One is over and the stair is still sealed: say why, once
    if (
      S.achievements.chapter1 &&
      !S.chapterEnd &&
      S.ch2Stage < 2 &&
      dist(STAIR.x, STAIR.z) < 9
    )
      stairSealedHint();

    // The stair ends chapter one
    if (S.choice && !S.achievements.chapter1 && dist(STAIR.x, STAIR.z) < 8)
      finishChapter();
  });

  return null;
}

export default function Interior() {
  const tex = useMemo(() => [0, 1, 2, 3].map(makeGlyph), []);
  const ch2Stage = useGame((s) => s.ch2Stage);
  return (
    <>
      <color attach="background" args={["#03050a"]} />
      <fog attach="fog" args={["#03050a", 10, 130]} />
      <ambientLight intensity={2.2} color="#8fb0d8" />
      <pointLight
        position={[0, 5.5, -20]}
        color="#7fdcff"
        intensity={3}
        decay={0}
        distance={40}
      />
      <pointLight
        position={[0, 11, C.z]}
        color="#9fe0ff"
        intensity={3.5}
        decay={0}
        distance={52}
      />
      <pointLight
        position={[0, 5.5, -102]}
        color="#7fdcff"
        intensity={3}
        decay={0}
        distance={40}
      />
      <pointLight
        position={[0, 10, -140]}
        color="#9fd8ff"
        intensity={3.2}
        decay={0}
        distance={48}
      />
      <pointLight
        position={[0, 10, -168]}
        color="#ffd9a0"
        intensity={2.4}
        decay={0}
        distance={40}
      />

      <Corridor z0={2.8} z1={-41.5} />
      <EntryPortal />
      <Antechamber tex={tex} />
      <Gate />
      <Corridor z0={-82.4} z1={-122} />
      <Hall />
      {ch2Stage >= 2 && <Undercroft />}
      <Player />
    </>
  );
}
