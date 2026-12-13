## Working

- Main menu, cinematic orbit camera, bloom, boost FOV, engine trail
- Seeded star system "Vesper" (src/game/systemGen.js): sun + 5 procedural planets
- Procedural planet textures (planetTexture.js), atmospheres, rings, orbits, labels w/ distance
- Planet 2 is the story "anchor" (MERIDIAN beacon), marked SIGNAL SOURCE
- Transmission system (store.js playTransmissions, ui/Transmissions.jsx)
- Lore text centralised in src/game/lore.js; LORE.md is the story bible
- Objective shown on HUD
- Mouse aim (input.js), strafing, pointer-lock pause
- Full synthesized audio (audio.js): ambient, engine, boost, UI, radio, scan
- Scanner (Scanner.jsx): lock on planet under crosshair, hold F, 4s scan, logs in lore.js scanLog()
- Journal (J), scan log card (ui/ScanLog.jsx), target panel on HUD
- Transmission queue in store.js

## Next three tasks

1. Approach + landing transition on the anchor planet
2. Save/load (localStorage)
3. Surface exploration (first-person) and the MERIDIAN structure
