// Ground combat: your blaster (every DRIFT world) and the Wardens (some of them).
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGame, playTransmissions, unlock, addResources } from "./store";
import { wardenTransmissions } from "./lore";
import { mulberry32 } from "./rng";
import { laserSound, boomSound } from "./audio";
import { hurtSuit } from "./suit";

const CHANCE = 0.35; // share of rocky worlds with Wardens
const NOTICE = 60;
const GIVE_UP = 120;
const SPEED = 8; // you run at 13
const DAMAGE = 9; // suit lost per orb; orbs can be dodged
const HITS = 4;
const POOL = 24;
const v = () => new THREE.Vector3();
const _dir = v(),
  _to = v();

function Sentinel() {
  const dark = (
    <meshStandardMaterial
      color="#14101f"
      metalness={0.8}
      roughness={0.25}
      flatShading
    />
  );
  const plate = (
    <meshStandardMaterial
      color="#4a3a66"
      metalness={0.7}
      roughness={0.3}
      flatShading
    />
  );
  const glow = <meshBasicMaterial color="#ff3a7a" toneMapped={false} />;
  return (
    <>
      <mesh position={[0, -0.5, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.75, 2.4, 7]} />
        {dark}
      </mesh>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.85, 0.45, 0.9, 7]} />
        {plate}
      </mesh>
      <mesh position={[0, 0.9, 0.62]} name="core">
        <octahedronGeometry args={[0.28, 0]} />
        {glow}
      </mesh>
      <mesh position={[0, 1.85, 0]} scale={[0.8, 1.2, 0.8]}>
        <octahedronGeometry args={[0.55, 0]} />
        {dark}
      </mesh>
      <mesh position={[0, 1.9, 0.42]}>
        <boxGeometry args={[0.45, 0.09, 0.08]} />
        {glow}
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 1.05, 1.25, 0]} rotation={[0, 0, -s * 0.6]}>
            <coneGeometry args={[0.35, 0.9, 4]} />
            {plate}
          </mesh>
          <mesh
            position={[s * 1.35, 0.1, 0.2]}
            rotation={[Math.PI, 0, s * 0.15]}
          >
            <coneGeometry args={[0.18, 1.9, 4]} />
            {plate}
          </mesh>
          <mesh position={[s * 0.35, 2.6, 0]} rotation={[0, 0, -s * 0.4]}>
            <coneGeometry args={[0.1, 0.8, 4]} />
            {glow}
          </mesh>
        </group>
      ))}
      <mesh name="halo" position={[0, 1.6, -0.5]}>
        <torusGeometry args={[1.1, 0.05, 6, 28]} />
        {glow}
      </mesh>
    </>
  );
}

export function Wardens({ world }) {
  const planet = world.planet;
  const key = "war-" + planet.id;
  const groups = useRef([]);
  const shots = useRef([]);
  const pool = useRef(
    Array.from({ length: POOL }, () => ({
      life: 0,
      pos: v(),
      vel: v(),
      mine: true,
    })),
  );
  const st = useRef({ held: false, fire: 0, calm: 0, warned: false });
  const list = useMemo(() => {
    const rand = mulberry32(planet.seed * 23 + 9);
    if (rand() >= CHANCE || useGame.getState().finds[key]) return [];
    const a = rand() * Math.PI * 2;
    const d = 160 + rand() * 220;
    return Array.from({ length: 2 + Math.floor(rand() * 3) }, () => ({
      pos: v().set(
        Math.cos(a) * d + (rand() - 0.5) * 30,
        0,
        Math.sin(a) * d + (rand() - 0.5) * 30,
      ),
      hp: HITS,
      cool: 1 + rand(),
      angry: false,
    }));
  }, [planet]);

  useEffect(() => {
    useGame.setState({ suit: 100 });
    const set = (on) => (e) => {
      if (e.button === 0) st.current.held = on && !!document.pointerLockElement;
    };
    const down = set(true);
    const up = set(false);
    window.addEventListener("mousedown", down);
    window.addEventListener("mouseup", up);
    return () => {
      window.removeEventListener("mousedown", down);
      window.removeEventListener("mouseup", up);
      useGame.setState({ ground: null, suit: 100 });
    };
  }, []);

  const launch = (from, dir, speed, mine) => {
    const b = pool.current.find((x) => x.life <= 0);
    if (!b) return;
    b.life = mine ? 0.8 : 4;
    b.mine = mine;
    b.pos.copy(from);
    b.vel.copy(dir).multiplyScalar(speed);
  };

  useFrame(({ camera, clock }, delta) => {
    const S = useGame.getState();
    const s = st.current;
    if (S.phase !== "playing") return;
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    const hostile = S.settings.hostiles;
    const alive = hostile ? list.filter((w) => w.hp > 0) : [];
    s.fire -= dt;
    s.calm += dt;

    // your blaster
    if (s.held && s.fire <= 0) {
      s.fire = 0.25;
      camera.getWorldDirection(_dir);
      const from = v()
        .set(0.35, -0.3, -1)
        .applyQuaternion(camera.quaternion)
        .add(camera.position);
      const aim = v()
        .copy(camera.position)
        .addScaledVector(_dir, 40)
        .sub(from)
        .normalize();
      launch(from, aim, 110, true);
      laserSound();
    }

    list.forEach((w, i) => {
      const g = groups.current[i];
      if (g) g.visible = hostile && w.hp > 0;
      if (!hostile || w.hp <= 0) return;
      const d = w.pos.distanceTo(camera.position);
      if (d < NOTICE && !w.angry) {
        w.angry = true;
        if (!s.warned) playTransmissions(wardenTransmissions(), 300);
        s.warned = true;
      }
      if (d > GIVE_UP) w.angry = false;
      if (w.angry) {
        _to.copy(camera.position).sub(w.pos).setY(0);
        if (_to.length() > 14)
          w.pos.addScaledVector(_to.normalize(), SPEED * dt);
        w.cool -= dt;
        if (w.cool <= 0 && d < 45) {
          w.cool = 2.2;
          const from = v().copy(w.pos);
          from.y += 0.9;
          launch(
            from,
            v().copy(camera.position).sub(from).normalize(),
            22,
            false,
          );
        }
      }
      w.pos.y = world.height(w.pos.x, w.pos.z) + 2 + Math.sin(t * 2 + i) * 0.3;
      if (!g) return;
      g.position.copy(w.pos);
      g.lookAt(camera.position.x, w.pos.y, camera.position.z);
      g.getObjectByName("halo").rotation.z = t * 1.5;
      // the core swells just before it fires
      g.getObjectByName("core").scale.setScalar(
        w.angry && w.cool < 0.6 ? 2.2 - w.cool : 1,
      );
    });

    // everything in the air
    pool.current.forEach((b, i) => {
      const m = shots.current[i];
      if (b.life > 0) {
        b.life -= dt;
        b.pos.addScaledVector(b.vel, dt);
        if (b.mine) {
          const hit = alive.find(
            (w) =>
              _to
                .copy(w.pos)
                .setY(w.pos.y + 0.6)
                .distanceTo(b.pos) < 2.2,
          );
          if (hit) {
            b.life = 0;
            hit.hp -= 1;
            hit.angry = true;
            if (hit.hp <= 0) {
              boomSound();
              addResources({ lumen: 8 });
              unlock("first_warden");
              if (alive.length === 1)
                useGame.setState({ finds: { ...S.finds, [key]: true } });
            }
          }
        } else if (b.pos.distanceTo(camera.position) < 1.3) {
          b.life = 0;
          s.calm = 0;
          hurtSuit(DAMAGE);
        }
        if (b.pos.y < world.height(b.pos.x, b.pos.z)) b.life = 0;
      }
      if (!m) return;
      m.visible = b.life > 0;
      m.position.copy(b.pos);
      m.scale.setScalar(b.mine ? 0.14 : 0.55);
      m.material.color.set(b.mine ? "#7fffd0" : "#ff3a7a");
    });

    // suit repair, or recall to orbit when it fails
    const suit = useGame.getState().suit ?? 100;
    if (suit <= 0) {
      const r = S.resources;
      useGame.setState({
        suit: 100,
        liftoffRequested: true,
        resources: {
          ferrite: Math.floor(r.ferrite * 0.8),
          lumen: Math.floor(r.lumen * 0.8),
        },
      });
    } else if (s.calm > 6 && suit < 100)
      useGame.setState({ suit: Math.min(100, suit + 6 * dt) });

    const angry = alive.some((w) => w.angry);
    if (!S.ground || S.ground.angry !== angry || S.ground.left !== alive.length)
      useGame.setState({ ground: { angry, left: alive.length } });
  });

  return (
    <>
      {list.map((w, i) => (
        <group key={i} ref={(el) => (groups.current[i] = el)}>
          <Sentinel />
        </group>
      ))}
      {Array.from({ length: POOL }, (_, i) => (
        <mesh key={i} ref={(el) => (shots.current[i] = el)} visible={false}>
          <sphereGeometry args={[1, 8, 8]} />
          <meshBasicMaterial toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

export function GroundHud() {
  const s = useGame();
  if (
    s.phase !== "playing" ||
    s.mode !== "surface" ||
    s.gameMode !== "adventure"
  )
    return null;
  const suit = Math.round(s.suit ?? 100);
  const red = "#ff6a6a";
  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none" }}>
      <style>{`@keyframes hurt{from{opacity:1}to{opacity:0}}`}</style>
      {s.suitHit && Date.now() - s.suitHit < 700 && (
        <div
          key={s.suitHit}
          style={{
            position: "absolute",
            inset: 0,
            boxShadow: "inset 0 0 160px 40px rgba(255,30,30,.7)",
            animation: "hurt .7s forwards",
          }}
        />
      )}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: 14,
          height: 14,
          margin: -7,
          border: "1px solid #9fe3ff",
          borderRadius: "50%",
        }}
      />
      {(suit < 100 || s.ground?.angry) && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "16%",
            transform: "translateX(-50%)",
            width: 220,
            textAlign: "center",
            fontSize: 13,
            letterSpacing: 2,
            color: suit < 35 ? red : "#cfe8ff",
          }}
        >
          SUIT {suit}%
          <div
            style={{
              height: 6,
              marginTop: 4,
              background: "rgba(207,232,255,.2)",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${suit}%`,
                background: suit < 35 ? red : "#9fe3b0",
              }}
            />
          </div>
          {s.ground?.angry && (
            <div style={{ marginTop: 6, color: red, whiteSpace: "nowrap" }}>
              Wardens attacking. Dodge the orbs.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
