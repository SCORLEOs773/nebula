# Architecture

## Files (src/)

- App.jsx: Canvas + UI composition, autosave, intro trigger
- game/store.js: ALL game state (Zustand) + gameplay actions (completeScan, mineNode, salvageDerelict, buyUpgrade, unlock, playTransmissions...)
- game/lore.js: ALL story text. game/achievements.js: milestone list. game/upgrades.js: progression numbers
- game/save.js: save/load (localStorage "nebula-save-v1"). Anything that must persist is added to saveGame()/loadGame()
- game/systemGen.js (seeded system, planetPos, surfaceGravity), terrain.js (heightfield, sites, resource NODES), planetTexture.js, rng.js
- game/Ship.jsx (flight, descent), Scanner.jsx, World.jsx, Planet.jsx, Derelicts.jsx, Surface.jsx (on foot), Interior.jsx (structure), echo.js (puzzle logic)
- game/audio.js: all sound (Web Audio, no assets). input.js: pointer lock
- game/deepSky.js: catalog of everything beyond Vesper. game/DeepSky.jsx renders it (mounted in World.jsx)
- ui/: HUD, Menu (title + pause), Transmissions, ScanLog (journal), Toast, Profile, ShipSystems

## Conventions

- store.mode: 'flight' | 'descent' | 'surface' | 'interior'. store.phase: 'menu' (title/pause) | 'playing'
- Only one scene's camera logic runs per mode. Space world stays mounted but hidden on the surface.
- New feature checklist: (1) state in store.js (2) persist in save.js (3) text in lore.js (4) sound in audio.js (5) achievement? (6) HUD/Menu keys list
