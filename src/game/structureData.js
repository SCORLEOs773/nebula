// Structures and extra life for DRIFT worlds. Added after everything else is generated,
// so existing worlds keep their old rocks, finds and creatures.
export const STRUCTURES = {
  dome: { name: "Frozen dome", types: ["ice", "ammonia", "dwarf"] },
  pillars: {
    name: "Buried colonnade",
    types: ["desert", "salt", "tholin", "chlorine"],
  },
  arch: { name: "Overgrown arch", types: ["verdant", "ocean", "toxic"] },
  forge: { name: "Basalt forge", types: ["volcanic", "magma", "obsidian"] },
  lattice: { name: "Singing lattice", types: ["crystal", "veined"] },
  mast: {
    name: "Relay mast",
    types: ["rocky", "rusted", "ironcore", "carbon", "storm"],
  },
};

export function populate(p, finds, creatures, spot, rand) {
  const kind = Object.keys(STRUCTURES).find((k) =>
    STRUCTURES[k].types.includes(p.type),
  );
  if (kind) {
    const n = 1 + Math.floor(rand() * 3);
    for (let i = 0; i < n; i++) {
      const s = spot(90, 500);
      if (!s || finds.some((f) => Math.hypot(f.x - s.x, f.z - s.z) < 60))
        continue;
      finds.push({
        id: `${p.id}-s${i}`,
        kind,
        name: STRUCTURES[kind].name,
        planetName: p.name,
        ...s,
        reward: { lumen: 4 + Math.floor(rand() * 5) },
        seed: p.seed + i,
      });
    }
  }
  if (!creatures.length) return;
  // herds: each animal brings one or two of its own kind
  [...creatures].forEach((c) => {
    if (c.plan === "giant") return;
    const n = 1 + Math.floor(rand() * 2);
    for (let i = 0; i < n; i++)
      creatures.push({
        ...c,
        id: `${c.id}h${i}`,
        sp: c.id, // one Cosmopedia entry per herd
        x: c.x + (rand() - 0.5) * 24,
        z: c.z + (rand() - 0.5) * 24,
        size: c.size * (0.6 + rand() * 0.3),
      });
  });
  for (let i = 0; i < 4; i++) {
    const s = spot(40, 350);
    if (!s) continue;
    creatures.push({
      id: `${p.id}-y${i}`,
      sp: `${p.id}-y`,
      plan: "flyer",
      x: s.x,
      z: s.z,
      glow: false,
      hue: (p.seed * 47) % 360,
      size: 1,
      planetName: p.name,
      seed: p.seed * 17,
    });
  }
}
