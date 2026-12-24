// Hit sparks, camera shake, raider health bars and the edge-of-screen marker.
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { useGame } from "./store";
import { foes } from "./Combat";

const N = 60;
const _v = new THREE.Vector3();

export default function CombatFx() {
  const sparks = useRef(
    Array.from({ length: N }, () => ({ life: 0, vel: new THREE.Vector3() })),
  );
  const meshes = useRef([]);
  const bars = useRef([]);
  const fills = useRef([]);
  const st = useRef({ shake: 0, hull: 100, next: 0, edge: 0 });

  const burst = (at, color) => {
    for (let i = 0; i < 12; i++) {
      const k = st.current.next++ % N;
      const m = meshes.current[k];
      if (!m) return;
      m.position.copy(at);
      m.material.color.set(color);
      sparks.current[k].life = 0.45;
      sparks.current[k].vel
        .randomDirection()
        .multiplyScalar(40 + Math.random() * 60);
    }
  };

  useFrame(({ camera }, delta) => {
    const S = useGame.getState();
    if (S.phase !== "playing") return;
    const dt = Math.min(delta, 0.05);
    const s = st.current;
    const list = S.fight?.count ? foes.list : [];

    if (list.length && S.hull < s.hull) {
      s.shake = 0.5;
      burst(
        _v
          .set(0, 0, -5)
          .applyQuaternion(camera.quaternion)
          .add(camera.position),
        "#ff6a4a",
      );
    }
    s.hull = S.hull;
    if (s.shake > 0) {
      s.shake -= dt;
      const a = Math.max(0, s.shake) * 0.9;
      camera.position.x += (Math.random() - 0.5) * a;
      camera.position.y += (Math.random() - 0.5) * a;
    }

    bars.current.forEach((g, i) => {
      const e = list[i];
      if (fills.current[i])
        fills.current[i].parentElement.style.display = e ? "block" : "none";
      if (!e || !g) return;
      g.position.copy(e.pos);
      e.max ??= e.hp;
      if (e.hp < (e.seen ?? e.hp)) burst(e.pos, "#ffd27a");
      e.seen = e.hp;
      if (fills.current[i])
        fills.current[i].style.width = `${Math.max(0, (e.hp / e.max) * 100)}%`;
    });

    sparks.current.forEach((p, i) => {
      const m = meshes.current[i];
      if (!m) return;
      p.life -= dt;
      m.visible = p.life > 0;
      if (m.visible) m.position.addScaledVector(p.vel, dt);
    });

    s.edge -= dt;
    if (s.edge > 0) return;
    s.edge = 0.08;
    let edge = null;
    if (list.length) {
      _v.copy(list[0].pos).project(camera);
      const behind = _v.z > 1;
      if (behind || Math.abs(_v.x) > 0.95 || Math.abs(_v.y) > 0.95) {
        const a = Math.atan2(behind ? -_v.y : _v.y, behind ? -_v.x : _v.x);
        edge = { x: 50 + Math.cos(a) * 46, y: 50 - Math.sin(a) * 44, a };
      }
    }
    if (edge || S.edge) useGame.setState({ edge });
  });

  return (
    <group>
      {Array.from({ length: N }, (_, i) => (
        <mesh
          key={i}
          ref={(el) => el && (meshes.current[i] = el)}
          visible={false}
        >
          <boxGeometry args={[0.8, 0.8, 0.8]} />
          <meshBasicMaterial toneMapped={false} />
        </mesh>
      ))}
      {[0, 1].map((i) => (
        <group key={i} ref={(el) => el && (bars.current[i] = el)}>
          <Html
            center
            position={[0, 18, 0]}
            zIndexRange={[0, 0]}
            style={{ pointerEvents: "none" }}
          >
            <div
              style={{
                display: "none",
                width: 60,
                height: 5,
                border: "1px solid #ff6a6a",
              }}
            >
              <div
                ref={(el) => el && (fills.current[i] = el)}
                style={{ height: "100%", background: "#ff6a6a" }}
              />
            </div>
          </Html>
        </group>
      ))}
    </group>
  );
}
