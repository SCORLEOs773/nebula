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
- Unscanned planets show as UNKNOWN WORLD (Planet.jsx, HUD target panel)
- System survey counter on HUD, survey-complete transmission
- Landing: G near scanned signal planet -> autopilot descent (Ship.jsx), plasma shell, heat vignette, re-entry audio, whiteout, touchdown screen with LIFT OFF
- store.mode: 'flight' | 'descent' | 'landed'
- Player name entry (Menu.jsx), shown in corner profile (ui/Profile.jsx) and used by lore
- Save/load (save.js): autosave, Continue / New Game, restores orbits and ship pose
- Achievements (achievements.js, store.unlock, ui/Toast.jsx): first_scan, boost, signal_found, touchdown, cartographer

## Next three tasks

1. Surface scene on the signal planet: terrain, first-person walking, ship parked behind you
2. The MERIDIAN structure: first story location, first physical lore (wreck, logs)
3. Surface scanning/collecting, then ship upgrades (progression loop)
