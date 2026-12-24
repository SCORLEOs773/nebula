// Wardens: intelligent, hostile beings guarding ground on some DRIFT worlds.
// Shoot with left click, or get away. They never guard the landing site.
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGame, playTransmissions, unlock, addResources } from "./store";
import { wardenTransmissions } from "./lore";
import { mulberry32 } from "./rng";
import { laserSound, hitSound, boomSound } from "./audio";

const CHANCE = 0.35; // share of rocky worlds with Wardens
const NOTICE = 60;
const GIVE_UP = 120;
const SPEED = 8; // you run at 13, so you can always get away
const DAMAGE = 6;
const HITS = 4; // shots to bring one down
const _dir = new THREE.Vector3();
const _to = new THREE.Vector3();

export function Wardens({ world }) {
  const planet = world.planet;
  const key = "war-" + planet.id;
  const groups = useRef([]);
  const beam = useRef();
  const st = useRef({ flash: 0, fire: 0, calm: 0, click: false });
  const list = useMemo(() => {
    const rand = mulberry32(planet.seed * 23 + 9);
    if (rand() >= CHANCE || useGame.getState().finds[key]) return [];
    const a = rand() * Math.PI * 2;
    const d = 160 + rand() * 220;
    return Array.from({ length: 2 + Math.floor(rand() * 3) }, () => ({
      pos: new THREE.Vector3(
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
    const down = (e) => {
      if (e.button === 0 && document.pointerLockElement)
        st.current.click = true;
    };
    window.addEventListener("mousedown", down);
    return () => {
      window.removeEventListener("mousedown", down);
      useGame.setState({ ground: null });
    };
  }, []);

  useFrame(({ camera, clock }, delta) => {
    const S = useGame.getState();
    const s = st.current;
    const click = s.click;
    s.click = false;
    const on = S.phase === "playing" && S.settings.hostiles;
    groups.current.forEach(
      (g, i) => g && (g.visible = S.settings.hostiles && list[i]?.hp > 0),
    );
    if (!on || !list.length) return;
    const dt = Math.min(delta, 0.05);
    const alive = list.filter((w) => w.hp > 0);
    camera.getWorldDirection(_dir);
    s.fire -= dt;
    s.flash -= dt;
    s.calm += dt;

    if (click && s.fire <= 0) {
      s.fire = 0.3;
      s.flash = 0.08;
      laserSound();
      const hit = alive.find((w) => {
        _to.copy(w.pos).sub(camera.position);
        return _to.length() < 60 && _to.normalize().dot(_dir) > 0.97;
      });
      if (hit) {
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
    }

    let damage = 0;
    list.forEach((w, i) => {
      if (w.hp <= 0) return;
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
        if (w.cool <= 0 && d < 40) {
          w.cool = 2;
          if (Math.random() < 0.6) damage += DAMAGE;
        }
      }
      w.pos.y =
        world.height(w.pos.x, w.pos.z) +
        2.2 +
        Math.sin(clock.elapsedTime * 2 + i) * 0.3;
      const g = groups.current[i];
      if (g) {
        g.position.copy(w.pos);
        g.lookAt(camera.position);
      }
    });

    let hull = S.hull;
    if (damage) {
      s.calm = 0;
      hitSound();
      hull = Math.max(
        0,
        Math.round(hull - damage * (1 - 0.15 * (S.gear?.hull || 0))),
      );
    } else if (s.calm > 8 && hull < 100) {
      s.regen = (s.regen || 0) + dt;
      if (s.regen > 1) {
        s.regen = 0;
        hull += 1;
      }
    }
    if (hull <= 0) {
      // the ship pulls you out, and some of what you carried stays behind
      const r = S.resources;
      useGame.setState({
        hull: 30,
        liftoffRequested: true,
        resources: {
          ferrite: Math.floor(r.ferrite * 0.8),
          lumen: Math.floor(r.lumen * 0.8),
        },
      });
    } else if (hull !== S.hull) useGame.setState({ hull });

    beam.current.visible = s.flash > 0;
    beam.current.position.copy(camera.position).addScaledVector(_dir, 12).y -=
      0.3;
    beam.current.quaternion.copy(camera.quaternion);

    const angry = alive.some((w) => w.angry);
    if (!S.ground || S.ground.angry !== angry || S.ground.left !== alive.length)
      useGame.setState({ ground: { angry, left: alive.length } });
  });

  return (
    <>
      {list.map((w, i) => (
        <group key={i} ref={(el) => (groups.current[i] = el)}>
          <mesh>
            <coneGeometry args={[0.8, 3, 6]} />
            <meshStandardMaterial
              color="#1a1424"
              metalness={0.6}
              roughness={0.3}
              flatShading
            />
          </mesh>
          <mesh position={[0, 2, 0]}>
            <octahedronGeometry args={[0.55, 0]} />
            <meshStandardMaterial
              color="#2a1a36"
              emissive="#40105a"
              flatShading
            />
          </mesh>
          <mesh position={[0, 2, 0.5]}>
            <sphereGeometry args={[0.16, 8, 8]} />
            <meshBasicMaterial color="#ff3a6a" toneMapped={false} />
          </mesh>
        </group>
      ))}
      <mesh ref={beam} visible={false}>
        <boxGeometry args={[0.05, 0.05, 20]} />
        <meshBasicMaterial color="#7fffd0" toneMapped={false} />
      </mesh>
    </>
  );
}

export function GroundHud() {
  const ground = useGame((s) => s.ground);
  const hull = useGame((s) => s.hull);
  const show = useGame((s) => s.phase === "playing" && s.mode === "surface");
  if (!show || !ground || (!ground.angry && hull >= 100)) return null;
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        color: "#ff6a6a",
        textAlign: "center",
        letterSpacing: 2,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: 18,
          height: 18,
          margin: -9,
          border: "1px solid #9fe3ff",
          borderRadius: "50%",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: "16%",
          fontSize: 13,
        }}
      >
        Hull {hull}%
        {ground.angry
          ? " · Wardens attacking. Left click to fire, or fly away."
          : ""}
      </div>
    </div>
  );
}
