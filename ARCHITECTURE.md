# Architecture

React + Vite + React Three Fiber + Zustand. Hosting plan: Cloudflare Pages. Everything under `src/`.

## Two game modes (chosen on the title screen, saved independently)

- **THE LAST SIGNAL** (`store.gameMode === "story"`): the authored story. System is Vesper (seed 4721). Chapters One and Two exist.
- **DRIFT** (`gameMode === "adventure"`): endless generated systems. Scan, land, jump, Cosmopedia. No story.
- Each mode has 3 save slots: localStorage keys `nebula-story-1..3`, `nebula-adventure-1..3`. Old single save (`nebula-save-v1`) migrates into story slot 1. Settings live separately in `nebula-settings`.
- Switching mode always reloads the page (Save & Exit already does), so a page session only ever holds one mode.

## Files

### Core

- `App.jsx`: Canvas + UI composition, autosave, intro trigger. Picks `Surface` (story) or `PlanetSurface` (DRIFT) when `mode === "surface"`.
- `game/store.js`: ALL game state (Zustand) and actions. Story: completeScan, mineNode, salvageDerelict, buyUpgrade, chapter actions. DRIFT: jumpTo, setSetting, emergencyRetreat, discover\*, announceLanding, investigateFind, scanCreature.
- `game/save.js`: slots, `setActiveSlot`, `listSlots`, `saveGame`, `loadGame`, pose objects (`shipPose`, `surfacePose`, `interiorPose`). Anything that must persist is added to BOTH saveGame() and loadGame().
- `game/settings.js`: player settings (volume, mute, hazards, mouse sensitivity, invert Y).
- `game/lore.js`: ALL in-game text (story and DRIFT). `game/achievements.js`: milestones. `game/upgrades.js`: progression numbers.
- `game/units.js`: display scale only (1 world unit = 150,000 km; AU, c, light years).

### Systems and orbits

- `game/systemGen.js`: Vesper (story system) plus the shared mutable `SYSTEM` object, `PLANET_TYPES`, and ALL orbit maths: `planetPos`, `starPos`, `orbitAt`, `orbitPoints`, `timeRef`. Bodies without `inc/ecc/parentStar/host` fields keep the old flat circular orbit (all of Vesper).
- `game/planetTypes.js`: 20 extra planet types plus stand-in types `structure`, `anomaly`, `star` (so the HUD can label scan targets).
- `game/universe.js`: the DRIFT generator. `generateExploreSystem(seed)` (1-7 stars, black holes, neutron stars, planets, moons, belts, comets, landmarks), `enterSystem(seed)` (overwrites SYSTEM in place), `arrivalPose`, `safeArrival`, `mix`, `starClass`.
- `game/hazardMath.js` + `game/Hazards.jsx`: star heat damage, hull, emergency retreat.

### Rendering (space)

- `game/World.jsx`: mounts sun/stars, orbit lines, planets, moons, megastructures, DeepSky.
- `game/Planet.jsx`, `Atmosphere.jsx`, `planetTexture.js`: a planet. `game/SystemBodies.jsx`: stars of every kind, orbit paths, moons. `game/Megastructures.jsx`: Dyson swarm, rings, ringworld, chandelier, stellar lift, rift, beacon, hulk.
- `game/DeepSky.jsx` (renderer) and `game/deepSky.js` (catalog). **Warning: these two names differ only by capital letter and extension. World.jsx must import `"./DeepSky.jsx"` with the extension, or rename the catalog to `deepSkyData.js`.**
- `game/Ship.jsx` (flight, descent, lift-off), `ShipModel.jsx` + `buildShip.js` (the ship's look), `EngineTrail.jsx`, `Scanner.jsx`, `Derelicts.jsx` (story wrecks).

### Surfaces

- Story: `Surface.jsx`, `terrain.js` (heightfield, sites, nodes), `Interior.jsx` (the structure, the Undercroft), `echo.js`.
- DRIFT: `PlanetSurface.jsx` (scene and player) built from `worldgen.js` (terrain per planet type, nodes, plants, finds, creatures). Gas and ice giants are not landable.

### Cosmopedia (DRIFT)

- `game/cosmopedia.js`: rarity tiers and MEASURED odds (from 6,000 generated systems), describe\* functions, collection lists. If generator odds change, re-measure and update the tables.
- Screen: the Cosmopedia tab inside `ui/DataDeck.jsx` (C key). Data lives in `store.cosmo.items`.

### Other

- `game/audio.js` (all sound, Web Audio, no assets), `input.js` (pointer lock), `useControls.js` (keys), `rng.js` (seeded random).
- `ui/`: HUD, Menu (pause), TitleScreen (mode and slot picker), Settings, DataDeck (the clickable window), Dock (resources, buttons, pilot card), deck.css, CombatHud, Contracts, ScanLog (scan card only), Transmissions, Toast.

## DRIFT features (files in `game/` unless noted)

- `structureData.js` (structure families, herds, flyers), `Structures.jsx` (their shapes).
- `ShipFx.jsx`: jump charge field and wingtip thrusters, inside the ship group.
- `Traffic.jsx`: other ships. `Combat.jsx` (raiders, weapons, tuning numbers at top), `CombatFx.jsx`, `ui/CombatHud.jsx`.
- `Artifacts.jsx`: planet and space artifacts and the collection grid. Artifact names and stories are in lore.js.
- `Station.jsx`: stations and the shop. `ui/Contracts.jsx`: contracts, tracker and list.
- `voice.js`: spoken callouts (lines in `VOICE` in lore.js). `Wardens.jsx`: ground enemies and their HUD.

## Screen panels

Flags `showJournal`, `showCosmo`, `showUpgrades`, `showStation`, `showContracts`. Only one is open at a time (DataDeck.jsx). A new panel must be added to DataDeck (FLAGS, CLOSED, tabs), input.js (so freeing the mouse does not pause) and App.jsx (`panelOpen`, which stops the frame loop).

## Saved values added

`artifacts`, `credits`, `gear {hull, shield, jet}`, `contracts`, `kills`.

## Conventions

- `store.mode`: `flight | descent | surface | interior`. `store.phase`: `menu | playing`. `store.gameMode`: `story | adventure`.
- `SYSTEM` is a shared mutable object. In DRIFT, `enterSystem()` overwrites its contents, so code must read `SYSTEM` at runtime. Module-level caches (Ship `ANCHOR`, Derelicts `HOST`) are story-only.
- Scan targets: `SYSTEM.scanTargets` (planets, landmarks, stars) when present, else `SYSTEM.planets`. IDs are unique per system.
- Anything new that must persist goes in save.js. All story text goes in lore.js. New sounds in audio.js. New achievements in achievements.js.
- Transmissions are queued; lines may carry `objective` and `onPlay`.
- Only one scene's camera logic runs per mode. Space world stays mounted but hidden on a surface.
