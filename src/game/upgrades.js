// Progression data. Story text lives in lore.js.
export const ENGINE = [
  { name: "Mk I", max: 120, boost: 400 },
  { name: "Mk II", max: 160, boost: 560 },
  { name: "Mk III", max: 200, boost: 720 },
];
export const SCANNER = [
  { name: "Mk I", range: 1600, time: 4 },
  { name: "Mk II", range: 2600, time: 2.5 },
  { name: "Mk III", range: 4000, time: 1.5 },
];
// Cost to reach the NEXT level (index = current level)
export const COSTS = {
  engine: [
    { ferrite: 25, lumen: 10 },
    { ferrite: 55, lumen: 25 },
  ],
  scanner: [
    { ferrite: 15, lumen: 15 },
    { ferrite: 35, lumen: 35 },
  ],
  jump: { ferrite: 50, lumen: 40 },
};
export const RESOURCES = {
  ferrite: { label: "FERRITE", color: "#ff9a5a" },
  lumen: { label: "LUMEN", color: "#6fe0ff" },
};
export const SALVAGE_REWARD = { ferrite: 15, lumen: 10 };

// Scanning a planet pays out raw material (outer worlds pay more)
export function scanReward(p) {
  return { ferrite: 8 + p.index * 4, lumen: 4 + p.index * 3 };
}
