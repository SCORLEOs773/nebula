// The player's ship, built from plain three.js shapes (no asset files).
// Nose points to -z, engines to +z, wings span x. About 6.2 wide and 5.9 long.
import * as THREE from "three";

const mat = (color, metalness = 0.6, roughness = 0.35, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });

export function buildShip() {
  const hull = mat("#c7d0da", 0.65, 0.32);
  const dark = mat("#2b323b", 0.7, 0.45);
  const wingMat = mat("#8d9aa8", 0.7, 0.4, { side: THREE.DoubleSide });
  const accent = mat("#ffb347", 0.4, 0.5);
  const canopy = mat("#0b1b2e", 0.9, 0.08, {
    emissive: "#1c4a73",
    emissiveIntensity: 0.7,
  });
  const glow = new THREE.MeshBasicMaterial({
    color: "#5ad1ff",
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const red = new THREE.MeshBasicMaterial({
    color: "#ff4a4a",
    toneMapped: false,
  });
  const green = new THREE.MeshBasicMaterial({
    color: "#4aff8a",
    toneMapped: false,
  });

  const g = new THREE.Group();
  const add = (mesh, x = 0, y = 0, z = 0) => {
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };

  // Fuselage: a lathe profile, flattened so it is wider than it is tall
  const profile = [
    [0, -2.75],
    [0.1, -2.6],
    [0.26, -2.2],
    [0.44, -1.6],
    [0.58, -0.8],
    [0.66, 0],
    [0.68, 0.7],
    [0.62, 1.4],
    [0.5, 1.9],
    [0.42, 2.15],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 28), hull);
  body.rotation.x = Math.PI / 2; // lathe axis (y) becomes the ship's z axis
  body.scale.set(1.2, 1, 0.62); // x = width, local z = height after the rotation
  add(body);

  // Cockpit canopy and sensor probe
  const can = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), canopy);
  can.scale.set(0.34, 0.26, 0.85);
  add(can, 0, 0.3, -0.95);
  add(
    new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.03, 0.7, 8), dark),
    0,
    0,
    -3.0,
  ).rotation.x = Math.PI / 2;

  // Swept wings
  for (const side of [1, -1]) {
    const s = new THREE.Shape();
    s.moveTo(0.4, -0.7);
    s.lineTo(3.1, 1.15);
    s.lineTo(3.1, 1.6);
    s.lineTo(0.4, 1.55);
    s.closePath();
    const w = new THREE.Mesh(
      new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false }),
      wingMat,
    );
    w.rotation.x = Math.PI / 2; // shape y becomes z, depth becomes thickness
    w.scale.x = side;
    add(w, 0, 0.04, 0);

    // Wingtip fin, nav light and an amber stripe along the wing root
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.55), dark);
    fin.rotation.z = side * -0.18;
    add(fin, side * 3.05, 0.22, 1.35);
    add(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 8, 8),
        side > 0 ? green : red,
      ),
      side * 3.1,
      0.05,
      1.0,
    );
    // (rotated to follow the wing's leading edge, which sweeps back as it goes out)
    add(
      new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.02, 0.07), accent),
      side * 1.4,
      0.075,
      0.2,
    ).rotation.y = -side * 0.6;

    // Engine nacelle, pylon, nozzle and glow
    const nac = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.3, 2.1, 16),
      hull,
    );
    nac.rotation.x = Math.PI / 2;
    add(nac, side * 1.1, -0.03, 1.35);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.55, 16), hull);
    nose.rotation.x = -Math.PI / 2; // apex points forward
    add(nose, side * 1.1, -0.03, 0.03);
    add(
      new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.09, 0.9), dark),
      side * 0.85,
      -0.02,
      1.15,
    );
    const noz = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.22, 0.35, 16),
      dark,
    );
    noz.rotation.x = Math.PI / 2;
    add(noz, side * 1.1, -0.03, 2.5);
    add(
      new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), glow),
      side * 1.1,
      -0.03,
      2.69,
    );
  }

  // Centre engine, belly sensor pod, dorsal spine and fin
  const cn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.26, 0.4, 16),
    dark,
  );
  cn.rotation.x = Math.PI / 2;
  add(cn, 0, 0, 2.3);
  add(new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), glow), 0, 0, 2.51);
  add(
    new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.18, 0.9), dark),
    0,
    -0.33,
    -0.3,
  );
  add(
    new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 1.3), dark),
    0,
    0.36,
    0.95,
  );
  add(
    new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.55, 0.75), hull),
    0,
    0.6,
    1.55,
  );
  add(
    new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.06), accent),
    0,
    0.37,
    0.4,
  );

  const light = new THREE.PointLight("#5ad1ff", 8, 12);
  light.position.set(0, 0, 2.9);
  g.add(light);
  return g;
}
