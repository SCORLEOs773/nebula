// Creature bodies. Each species (seed + colour) gets one form, so a herd matches.
// Forward is +z. Parts tagged with userData.swing / flap / wave are animated.
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const BALL = new THREE.SphereGeometry(1, 14, 10);
const CONE = new THREE.ConeGeometry(1, 1, 8);
const ROD = new THREE.CylinderGeometry(1, 0.7, 1, 7);

const FORMS = {
  grazer: ["stag", "shellback", "longneck", "tusker"],
  skitter: ["spider", "beetle", "scorpion", "hopper"],
  floater: ["jelly", "ray", "puffer", "serpent"],
  giant: ["strider", "shellback", "longneck", "tusker"],
  flyer: ["bird", "manta", "dragonfly"],
};

function build(c) {
  const forms = FORMS[c.plan] || FORMS.grazer;
  const form = forms[(Math.abs(c.seed) + c.hue) % forms.length];
  const mat = (hue, sat, light, glow) => {
    const color = new THREE.Color().setHSL((hue % 360) / 360, sat, light);
    return new THREE.MeshStandardMaterial({
      color,
      roughness: 0.55,
      emissive: glow ? color : "#000000",
      emissiveIntensity: glow ? 0.8 : 0,
    });
  };
  const skin = mat(c.hue, 0.5, 0.4, c.glow);
  const belly = mat(c.hue + 30, 0.4, 0.65, c.glow);
  const mark = mat(c.hue + 180, 0.6, 0.45, c.glow);
  const dark = mat(c.hue, 0.25, 0.14);
  const eye = new THREE.MeshBasicMaterial({
    color: "#fff2a0",
    toneMapped: false,
  });
  const root = new THREE.Group();

  const add = (geo, m, pos, scale, rot, parent = root) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(...pos);
    mesh.scale.set(...scale);
    if (rot) mesh.rotation.set(...rot);
    parent.add(mesh);
    return mesh;
  };
  const joint = (pos, data, parent = root) => {
    const g = new THREE.Group();
    g.position.set(...pos);
    Object.assign(g.userData, data);
    parent.add(g);
    return g;
  };
  const eyes = (x, y, z, r, parent) =>
    [-x, x].forEach((ex) =>
      add(BALL, eye, [ex, y, z], [r, r, r], null, parent),
    );
  const legs = (xs, zs, hip, thick, m = dark) =>
    zs.forEach((z, i) =>
      [-1, 1].forEach((side) => {
        const g = joint([side * xs, hip, z], {
          swing: (i + (side > 0 ? 1 : 0)) * Math.PI,
        });
        add(ROD, m, [0, -hip / 2, 0], [thick, hip, thick], null, g);
        add(
          BALL,
          dark,
          [0, -hip + 0.05, 0.05],
          [thick * 1.3, 0.07, thick * 1.7],
          null,
          g,
        );
      }),
    );
  const head = (pos, r) => {
    const h = joint(pos, { wave: 0 });
    add(BALL, skin, [0, 0, 0], [r, r * 0.85, r * 1.15], null, h);
    add(
      BALL,
      belly,
      [0, -r * 0.35, r * 0.6],
      [r * 0.55, r * 0.4, r * 0.7],
      null,
      h,
    );
    eyes(r * 0.65, r * 0.25, r * 0.75, r * 0.17, h);
    return h;
  };
  const torso = (y, sx, sy, sz) => {
    add(BALL, skin, [0, y, 0], [sx, sy, sz]);
    add(BALL, belly, [0, y - sy * 0.35, 0], [sx * 0.85, sy * 0.7, sz * 0.9]);
  };

  if (form === "stag") {
    torso(1.15, 0.45, 0.45, 0.8);
    legs(0.3, [0.5, -0.5], 1, 0.1);
    add(ROD, skin, [0, 1.55, 0.7], [0.18, 0.8, 0.18], [0.7, 0, 0]);
    const h = head([0, 1.9, 1], 0.28);
    [-1, 1].forEach((s) => {
      add(
        CONE,
        mark,
        [s * 0.28, 0.45, 0],
        [0.06, 0.8, 0.06],
        [0, 0, -s * 0.5],
        h,
      );
      add(
        CONE,
        mark,
        [s * 0.42, 0.5, 0.1],
        [0.04, 0.45, 0.04],
        [0.6, 0, -s],
        h,
      );
    });
    [-0.4, -0.05, 0.3].forEach((z) =>
      add(BALL, mark, [0, 1.55, z], [0.22, 0.08, 0.1]),
    );
  } else if (form === "shellback") {
    torso(0.75, 0.65, 0.4, 0.85);
    add(BALL, mark, [0, 1.05, -0.05], [0.75, 0.55, 0.9]);
    [
      [0, 1.6, 0],
      [0.4, 1.4, 0.3],
      [-0.4, 1.4, 0.3],
      [0.4, 1.4, -0.35],
      [-0.4, 1.4, -0.35],
    ].forEach((p) => add(CONE, belly, p, [0.14, 0.3, 0.14]));
    legs(0.5, [0.5, -0.5], 0.55, 0.16);
    head([0, 0.75, 1.05], 0.3);
  } else if (form === "longneck") {
    torso(1.4, 0.5, 0.55, 0.85);
    legs(0.32, [0.5, -0.5], 1.25, 0.14);
    const neck = joint([0, 1.6, 0.6], { wave: 1 });
    add(ROD, skin, [0, 0.8, 0.35], [0.17, 1.8, 0.17], [0.4, 0, 0], neck);
    add(BALL, skin, [0, 1.65, 0.8], [0.25, 0.2, 0.4], null, neck);
    eyes(0.16, 1.72, 1.02, 0.05, neck);
    add(CONE, skin, [0, 1.3, -1.2], [0.22, 1.2, 0.22], [-1.9, 0, 0]);
    [0.5, 1, 1.5].forEach((y) =>
      add(BALL, mark, [0, y, y * 0.45 - 0.05], [0.14, 0.1, 0.1], null, neck),
    );
  } else if (form === "tusker") {
    torso(1.05, 0.65, 0.6, 0.85);
    add(BALL, skin, [0, 1.45, 0.35], [0.5, 0.45, 0.5]);
    legs(0.42, [0.45, -0.5], 0.8, 0.2);
    const h = head([0, 1.05, 1], 0.42);
    [-1, 1].forEach((s) =>
      add(
        CONE,
        belly,
        [s * 0.24, -0.25, 0.55],
        [0.08, 0.75, 0.08],
        [1.2, 0, -s * 0.2],
        h,
      ),
    );
    for (let i = 0; i < 6; i++)
      add(
        CONE,
        mark,
        [0, 1.85 - i * 0.08, 0.6 - i * 0.24],
        [0.07, 0.35, 0.07],
        [-0.3, 0, 0],
      );
  } else if (form === "strider") {
    torso(3, 0.55, 0.45, 0.7);
    add(BALL, mark, [0, 3.3, -0.1], [0.4, 0.3, 0.5]);
    legs(0.45, [0.4, -0.4], 2.9, 0.09, skin);
    head([0, 3.15, 0.85], 0.32);
    [-0.3, 0, 0.3].forEach((x) => {
      const t = joint([x, 2.7, 0.2], { wave: x * 9 });
      add(ROD, mark, [0, -0.6, 0], [0.04, 1.2, 0.04], null, t);
    });
  } else if (form === "spider" || form === "scorpion" || form === "beetle") {
    torso(0.55, 0.4, 0.25, 0.5);
    head([0, 0.6, 0.55], 0.22);
    [0.3, 0, -0.3].forEach((z, i) =>
      [-1, 1].forEach((s) => {
        const g = joint([s * 0.3, 0.55, z], {
          swing: (i + (s > 0 ? 1 : 0)) * Math.PI,
        });
        add(
          ROD,
          dark,
          [s * 0.25, 0.1, 0],
          [0.05, 0.6, 0.05],
          [0, 0, -s * 1.1],
          g,
        );
        add(
          ROD,
          skin,
          [s * 0.58, -0.17, 0],
          [0.04, 0.8, 0.04],
          [0, 0, s * 0.35],
          g,
        );
      }),
    );
    if (form === "spider") {
      add(BALL, mark, [0, 0.75, -0.55], [0.42, 0.38, 0.5]);
      eyes(0.06, 0.75, 0.74, 0.04);
    } else if (form === "beetle") {
      [-1, 1].forEach((s) =>
        add(
          BALL,
          mark,
          [s * 0.2, 0.72, -0.12],
          [0.28, 0.24, 0.6],
          [0, s * 0.15, -s * 0.3],
        ),
      );
      add(CONE, dark, [0, 0.85, 0.8], [0.08, 0.6, 0.08], [0.7, 0, 0]);
    } else {
      const tail = joint([0, 0.6, -0.4], { wave: 2 });
      [
        [0, 0.15, -0.3],
        [0, 0.45, -0.5],
        [0, 0.8, -0.45],
        [0, 1.05, -0.2],
      ].forEach((p, i) =>
        add(BALL, skin, p, [0.18 - i * 0.02, 0.18, 0.2], null, tail),
      );
      add(CONE, mark, [0, 1.05, 0.15], [0.09, 0.4, 0.09], [2, 0, 0], tail);
      [-1, 1].forEach((s) =>
        add(
          BALL,
          mark,
          [s * 0.38, 0.5, 0.85],
          [0.14, 0.1, 0.28],
          [0, s * 0.4, 0],
        ),
      );
    }
  } else if (form === "hopper") {
    torso(0.75, 0.3, 0.35, 0.45);
    const h = head([0, 1.15, 0.3], 0.27);
    [-1, 1].forEach((s) =>
      add(
        CONE,
        mark,
        [s * 0.16, 0.48, -0.1],
        [0.08, 0.65, 0.05],
        [-0.3, 0, -s * 0.3],
        h,
      ),
    );
    [-1, 1].forEach((s) => {
      const g = joint([s * 0.28, 0.65, -0.2], { swing: 0 });
      add(BALL, skin, [0, -0.1, 0], [0.14, 0.3, 0.25], null, g);
      add(ROD, dark, [0, -0.45, 0.05], [0.07, 0.45, 0.07], [-0.4, 0, 0], g);
      add(BALL, dark, [0, -0.63, 0.25], [0.1, 0.05, 0.28], null, g);
    });
    add(BALL, belly, [0, 0.85, -0.55], [0.17, 0.17, 0.17]);
  } else if (form === "jelly") {
    const see = skin.clone();
    Object.assign(see, { transparent: true, opacity: 0.6, depthWrite: false });
    add(BALL, see, [0, 0.3, 0], [0.8, 0.6, 0.8]);
    add(BALL, mark, [0, 0.3, 0], [0.3, 0.25, 0.3]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const t = joint([Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5], { wave: i });
      add(ROD, belly, [0, -0.7, 0], [0.035, 1.4, 0.035], null, t);
    }
  } else if (
    form === "ray" ||
    form === "manta" ||
    form === "bird" ||
    form === "dragonfly"
  ) {
    const bird = form === "bird";
    const dragon = form === "dragonfly";
    add(
      BALL,
      skin,
      [0, 0, 0],
      bird ? [0.3, 0.3, 0.7] : dragon ? [0.16, 0.16, 0.45] : [0.5, 0.2, 0.8],
    );
    eyes(bird ? 0.17 : 0.2, 0.1, bird ? 0.75 : 0.55, 0.06);
    [-1, 1].forEach((s) => {
      const w = joint([s * 0.2, 0, 0], { flap: s });
      if (dragon)
        [0.25, -0.2].forEach((z) =>
          add(
            BALL,
            belly,
            [s * 0.9, 0, z],
            [0.9, 0.015, 0.16],
            [0, s * z, 0],
            w,
          ),
        );
      else {
        add(
          BALL,
          mark,
          [s * 0.7, 0, -0.1],
          [0.8, 0.05, bird ? 0.32 : 0.6],
          [0, s * 0.35, 0],
          w,
        );
        add(
          CONE,
          skin,
          [s * 1.6, 0, -0.45],
          [0.16, 0.9, 0.03],
          [-1.57, 0, -s * 1.1],
          w,
        );
      }
    });
    if (bird) {
      head([0, 0.2, 0.65], 0.22);
      add(CONE, dark, [0, 0.14, 1.05], [0.08, 0.35, 0.08], [1.57, 0, 0]);
      add(CONE, mark, [0, 0, -0.9], [0.3, 0.7, 0.04], [1.57, 0, 0]);
    } else
      add(
        CONE,
        dark,
        [0, 0, dragon ? -1.1 : -1.3],
        [0.07, dragon ? 1.4 : 1.2, 0.07],
        [-1.57, 0, 0],
      );
  } else if (form === "puffer") {
    add(BALL, skin, [0, 0, 0], [0.65, 0.65, 0.65]);
    add(BALL, belly, [0, -0.2, 0.1], [0.55, 0.48, 0.55]);
    eyes(0.28, 0.18, 0.56, 0.11);
    for (let i = 0; i < 22; i++) {
      const v = new THREE.Vector3().setFromSphericalCoords(
        0.72,
        Math.acos(1 - (2 * (i + 0.5)) / 22),
        i * 2.4,
      );
      if (v.z > 0.5) continue;
      const spike = add(CONE, mark, v.toArray(), [0.07, 0.32, 0.07]);
      spike.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        v.clone().normalize(),
      );
    }
  } else {
    // serpent: a chain of beads that ripples
    for (let i = 0; i < 10; i++) {
      const seg = joint([0, 0, 0.9 - i * 0.3], { wave: i * 0.6 });
      const r = 0.3 - i * 0.022;
      add(BALL, i % 3 ? skin : mark, [0, 0, 0], [r, r, r * 1.4], null, seg);
      if (!i) eyes(0.17, 0.12, 0.3, 0.06, seg);
    }
  }
  return root;
}

export function Beast({ c }) {
  const model = useMemo(() => build(c), [c]);
  const move = useRef({ x: 0, z: 0, step: 0, speed: 0 });

  useFrame(({ clock }, dt) => {
    const at = model.parent?.parent;
    if (!at || dt <= 0) return;
    const m = move.current;
    const speed = Math.min(
      10,
      Math.hypot(at.position.x - m.x, at.position.z - m.z) / dt,
    );
    m.x = at.position.x;
    m.z = at.position.z;
    m.speed += (speed - m.speed) * 0.15;
    m.step += dt * m.speed * 2.5;
    const t = clock.elapsedTime;
    model.traverse((o) => {
      const d = o.userData;
      if (d.swing !== undefined)
        o.rotation.x = m.speed > 0.2 ? Math.sin(m.step + d.swing) * 0.5 : 0;
      if (d.flap) o.rotation.z = d.flap * Math.sin(t * 7) * 0.5;
      if (d.wave !== undefined) {
        o.rotation.z = Math.sin(t * 1.6 + d.wave) * 0.1;
        o.rotation.y = Math.sin(t * 2.2 - d.wave) * 0.15;
      }
    });
    model.scale.y = 1 + Math.sin(t * 2 + c.seed) * 0.015; // breathing
  });

  return <primitive object={model} />;
}
