## Working

- Main menu, cinematic orbit camera, bloom, boost FOV, engine trail
- Seeded star system "Vesper" (src/game/systemGen.js): sun + 5 procedural planets
- Procedural planet textures (planetTexture.js), atmospheres, rings, orbits, labels w/ distance
- Planet 2 is the story "anchor" (MERIDIAN beacon), marked SIGNAL SOURCE
- Transmission system (store.js playTransmissions, ui/Transmissions.jsx)
- Lore text centralised in src/game/lore.js; LORE.md is the story bible
- Objective shown on HUD

## Next three tasks

1. Planet scanning (target lock, scan progress, scan logs delivering lore)
2. Approach + landing transition
3. Save/load (localStorage first)
