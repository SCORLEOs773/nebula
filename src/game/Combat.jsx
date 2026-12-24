// DRIFT combat: rare raiders, lasers (left click), homing missiles (right click).
import { useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  useGame,
  playTransmissions,
  unlock,
  addResources,
  emergencyRetreat,
} from "./store";
import { shipPose } from "./save";
import { raiderTransmissions, raiderDownTransmissions } from "./lore";
import { laserSound, missileSound, boomSound, hitSound } from "./audio";

// ---- tuning ----
const FIRST_WAIT = 240; // seconds of flight before the first raider can appear
const GAP = [360, 720]; // quiet time after a fight
const ESCAPE = 2500; // get this far away and they give up
const RAIDER_HP = 60;
const RAIDER_SPEED = 90;
const RAIDER_HIT = 5; // hull lost per hit (keep it 2 or more)
const MAX_MISSILES = 4;
const RELOAD = 20; // seconds per missile

const POOL = 40;
const v = () => new THREE.Vector3();
const _ship = v(),
  _fwd = v(),
  _to = v(),
  _q = new THREE.Quaternion(),
  _inv = new THREE.Quaternion();

export const foes = { list: [] }; // read by CombatFx

export default function Combat() {
  const enemies = useRef([]);
  const shots = useRef(
    Array.from({ length: POOL }, () => ({ life: 0, pos: v(), vel: v() })),
  );
  const foeMesh = useRef([]);
  const shotMesh = useRef([]);
  const boom = useRef();
  const g = useRef({
    wait: FIRST_WAIT,
    fire: 0,
    missiles: MAX_MISSILES,
    reload: 0,
    hud: 0,
    boomT: 0,
    left: false,
    right: false,
    side: 1,
    seed: null,
  });

  useEffect(() => {
    const s = g.current;
    const down = (e) => {
      if (!document.pointerLockElement) return;
      if (e.button === 0) s.left = true;
      if (e.button === 2) s.right = true;
    };
    const up = (e) => {
      if (e.button === 0) s.left = false;
    };
    const lost = () => (s.left = s.right = false);
    const menu = (e) => e.preventDefault();
    const events = [
      ["mousedown", down],
      ["mouseup", up],
      ["contextmenu", menu],
    ];
    events.forEach(([n, f]) => window.addEventListener(n, f));
    document.addEventListener("pointerlockchange", lost);
    return () => {
      events.forEach(([n, f]) => window.removeEventListener(n, f));
      document.removeEventListener("pointerlockchange", lost);
    };
  }, []);

  const shoot = (kind, from, dir, speed, target) => {
    const b = shots.current.find((x) => x.life <= 0);
    if (!b) return;
    b.kind = kind;
    b.target = target;
    b.speed = speed;
    b.life = kind === "missile" ? 5 : 1.4;
    b.pos.copy(from);
    b.vel.copy(dir).multiplyScalar(speed);
  };
  const explode = (at) => {
    boom.current.position.copy(at);
    g.current.boomT = 0.6;
    boomSound();
  };
  const clear = () => {
    enemies.current = [];
    shots.current.forEach((b) => (b.life = 0));
  };
  const quiet = () => {
    g.current.wait = GAP[0] + Math.random() * (GAP[1] - GAP[0]);
  };

  useFrame((_, delta) => {
    const S = useGame.getState();
    const s = g.current;
    const dt = Math.min(delta, 0.05);
    const active =
      S.gameMode === "adventure" && S.mode === "flight" && !S.jumping;
    if (S.phase !== "playing") return;
    if (!active || !S.settings.hostiles || s.seed !== S.systemSeed) {
      s.seed = S.systemSeed;
      if (enemies.current.length) quiet();
      clear();
      s.right = false;
      if (S.fight) useGame.setState({ fight: null });
      if (!active) {
        [...foeMesh.current, ...shotMesh.current].forEach(
          (m) => m && (m.visible = false),
        );
        return;
      }
    }
    _ship.fromArray(shipPose.pos);
    _q.fromArray(shipPose.quat);
    _fwd.set(0, 0, -1).applyQuaternion(_q);
    const list = enemies.current;

    // ---- arrivals ----
    if (S.settings.hostiles && !list.length) {
      s.wait -= dt;
      if (s.wait <= 0) {
        const n = Math.random() < 0.3 ? 2 : 1;
        for (let i = 0; i < n; i++) {
          const pos = v().copy(_ship).addScaledVector(_fwd, 600);
          pos.x += (i ? 1 : -1) * 120;
          list.push({ pos, hp: RAIDER_HP, cool: 3 + i, phase: i * 3 });
        }
        playTransmissions(raiderTransmissions(S.playerName || "Pilot"), 200);
      }
    }

    // what is under the crosshair
    let lock = null;
    let best = 0.94;
    list.forEach((e) => {
      _to.copy(e.pos).sub(_ship);
      if (_to.length() > 1200) return;
      const dot = _to.normalize().dot(_fwd);
      if (dot > best) {
        best = dot;
        lock = e;
      }
    });

    // ---- your weapons ----
    s.fire -= dt;
    if (s.left && s.fire <= 0) {
      s.fire = 0.18;
      s.side *= -1;
      const from = v()
        .set(s.side * 3, 0, -1)
        .applyQuaternion(_q)
        .add(_ship);
      const aimed = lock && best > 0.995; // a little aim help
      const dir = aimed ? v().copy(lock.pos).sub(from).normalize() : _fwd;
      shoot("laser", from, dir, 1600);
      laserSound();
    }
    if (s.right) {
      s.right = false;
      if (lock && s.missiles > 0) {
        s.missiles -= 1;
        shoot("missile", _ship, _fwd, 800, lock);
        missileSound();
      }
    }
    if (S.resupply) {
      s.missiles = MAX_MISSILES;
      useGame.setState({ resupply: false });
    }
    if (s.missiles < MAX_MISSILES) {
      s.reload += dt;
      if (s.reload >= RELOAD) {
        s.reload = 0;
        s.missiles += 1;
      }
    }

    // ---- raiders ----
    let damage = 0;
    list.forEach((e) => {
      e.phase += dt * 0.6;
      _to.copy(_ship).sub(e.pos);
      const d = _to.length();
      // close in, then weave around the player
      const goal = v()
        .set(
          Math.cos(e.phase) * 130,
          Math.sin(e.phase * 1.3) * 60,
          Math.sin(e.phase) * 130,
        )
        .add(_ship);
      e.pos.addScaledVector(goal.sub(e.pos).normalize(), RAIDER_SPEED * dt);
      e.cool -= dt;
      if (e.cool <= 0 && d < 500) {
        e.cool = 1.6;
        const hit = Math.random() < 0.55;
        const aim = v().copy(_ship);
        if (!hit) aim.x += 25;
        shoot("enemy", e.pos, aim.sub(e.pos).normalize(), d / 0.35);
        shots.current.forEach(
          (b) => b.kind === "enemy" && (b.life = Math.min(b.life, 0.4)),
        );
        if (hit) damage += RAIDER_HIT;
      }
    });

    // ---- shots in the air ----
    shots.current.forEach((b) => {
      if (b.life <= 0) return;
      b.life -= dt;
      if (b.kind === "missile" && list.includes(b.target))
        b.vel.copy(b.target.pos).sub(b.pos).normalize().multiplyScalar(b.speed);
      const step = b.speed * dt;
      b.pos.addScaledVector(b.vel, dt);
      if (b.kind === "enemy") return;
      const e = list.find(
        (x) => x.pos.distanceTo(b.pos) < Math.max(24, step * 0.6),
      );
      if (!e) return;
      e.hp -= b.kind === "missile" ? 100 : 8;
      b.life = 0;
      if (e.hp <= 0) {
        list.splice(list.indexOf(e), 1);
        explode(e.pos);
        addResources({ ferrite: 12, lumen: 8 });
        unlock("first_victory");
        useGame.setState((st) => ({ kills: (st.kills || 0) + 1 }));
        if (!list.length) {
          quiet();
          playTransmissions(raiderDownTransmissions(), 800);
        }
      }
    });

    // ---- damage and escape ----
    s.calm = damage ? 0 : (s.calm || 0) + dt;
    if (s.calm > 6 || s.shield === undefined)
      s.shield = 10 * (S.gear?.shield || 0);
    if (damage) {
      hitSound();
      damage *= 1 - 0.15 * (S.gear?.hull || 0);
      const soak = Math.min(s.shield, damage);
      s.shield -= soak;
      const hull = Math.max(0, Math.round(S.hull - (damage - soak)));
      useGame.setState({ hull });
      if (hull <= 0) {
        clear();
        quiet();
        emergencyRetreat();
      }
    }
    if (list.length && list.every((e) => e.pos.distanceTo(_ship) > ESCAPE)) {
      clear();
      quiet();
    }

    // ---- drawing ----
    foes.list = enemies.current;
    foeMesh.current.forEach((m, i) => {
      const e = enemies.current[i];
      m.visible = !!e;
      if (e) {
        m.position.copy(e.pos);
        m.lookAt(_ship);
      }
    });
    shotMesh.current.forEach((m, i) => {
      const b = shots.current[i];
      m.visible = b.life > 0;
      if (!m.visible) return;
      m.position.copy(b.pos);
      m.lookAt(_to.copy(b.pos).add(b.vel));
      m.material.color.set(
        b.kind === "enemy"
          ? "#ff5a5a"
          : b.kind === "missile"
            ? "#ffb347"
            : "#7fffd0",
      );
    });
    s.boomT = Math.max(0, s.boomT - dt);
    boom.current.visible = s.boomT > 0;
    boom.current.scale.setScalar(4 + (0.6 - s.boomT) * 60);
    boom.current.material.opacity = s.boomT / 0.6;

    // ---- readout ----
    s.hud -= dt;
    if (s.hud <= 0) {
      s.hud = 0.1;
      let dist = null;
      let angle = 0;
      list.forEach((e) => {
        const d = e.pos.distanceTo(_ship);
        if (dist !== null && d >= dist) return;
        dist = Math.round(d);
        _to.copy(e.pos).sub(_ship).applyQuaternion(_inv.copy(_q).invert());
        angle = Math.atan2(_to.x, _to.y);
      });
      useGame.setState({
        fight: {
          missiles: s.missiles,
          count: list.length,
          dist,
          angle,
          lock: !!lock,
        },
      });
    }
  });

  return (
    <group>
      {[0, 1].map((i) => (
        <group
          key={i}
          ref={(el) => el && (foeMesh.current[i] = el)}
          visible={false}
          scale={3}
        >
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[3, 14, 4]} />
            <meshStandardMaterial
              color="#5a2028"
              metalness={0.7}
              roughness={0.35}
              flatShading
            />
          </mesh>
          <mesh position={[0, 0, -3]}>
            <boxGeometry args={[16, 0.5, 3]} />
            <meshStandardMaterial color="#2a1216" metalness={0.7} />
          </mesh>
          <mesh position={[0, 0, -7]}>
            <sphereGeometry args={[1.3, 10, 8]} />
            <meshBasicMaterial color="#ff4a4a" toneMapped={false} />
          </mesh>
        </group>
      ))}
      {Array.from({ length: POOL }, (_, i) => (
        <mesh
          key={i}
          ref={(el) => el && (shotMesh.current[i] = el)}
          visible={false}
        >
          <boxGeometry args={[0.25, 0.25, 7]} />
          <meshBasicMaterial toneMapped={false} />
        </mesh>
      ))}
      <mesh ref={boom} visible={false}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshBasicMaterial
          color="#ffb347"
          transparent
          toneMapped={false}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
