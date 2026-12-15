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
- Named star (Vesper) + system title, planet designations
- Pause screen (Menu.jsx) separate from title; Enter resumes; Save & Exit to Title
- Surface exploration (Surface.jsx, terrain.js): first-person walking, terrain, sky, dust, wind, footsteps
- Set pieces: parked ship (E to lift off), MERIDIAN wreck (recorder), 5 crew fragments, the door (beam + 47s pulse)
- Journal is paged (, and . keys); log entries have headers
- New achievements: wreck_found, archivist, threshold
- Save includes fragments, wreckFound, atDoor, surface position
- Walk-through door (ring half-buried), interior scene (Interior.jsx): corridor, antechamber, far gate, hall
- Echo puzzle (echo.js), 4 pylons with glyphs, pedestal, seeded melody
- 4 Kept crew figures with journal entries, the Voice, first decision (1/2), chapter-one end overlay
- New achievements: entered, echo_solved, kept, first_choice, chapter1 (13 total)
- Save includes interior pose, puzzle state, kept, choice

## Next three tasks

1. Chapter Two: the stair (new location), consequences of the first choice (Control and the Voice react differently)
2. Resources and ship upgrades (progression loop): collectibles on surfaces, upgrade bench
3. Second system / jump drive: first reason to leave Vesper
