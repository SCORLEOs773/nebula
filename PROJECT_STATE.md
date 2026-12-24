# Project State (after the DRIFT expansion, December 2026)

## Stack

React + Vite + React Three Fiber + drei + postprocessing + Zustand. Hosted on Cloudflare Workers: https://nebula.mykeyman777.workers.dev/

## Modes

- **THE LAST SIGNAL** (story): Chapters One and Two done. 3 save slots.
- **DRIFT** (`adventure`): open universe. 3 save slots. Current focus.

## Story mode (unchanged by this round, apart from the shared screen, settings and voice)

- Vesper system, scanning, journal, achievements, landing, surface, fragments, resource nodes, the door.
- Interior, Echo puzzle, Hall of the Kept, Voice decision, Chapter Two (confession, Undercroft, farewell).
- Deep Sky backdrop, nearby stars, asteroid belt, comets, derelicts, ship upgrades.

## DRIFT, already there before this round

- Generated systems (1 to 7 stars, many planet kinds, moons, belts, comets, landmarks).
- Aim at a star and hold G to jump. Press G near a scanned rocky planet to land. Moons and gas and ice giants are not landable.
- Star hazards, hull, emergency retreat. Cosmopedia with measured rarity.

## Added in this round

- **Jetpack:** hold Space. Fuel bar, faster flight with Shift, direction arrows to resources, anomalies and life. Confirmed working.
- **Structures and life:** 6 structure families, creature herds, flyers.
- **New screen (first part):** resources top right, button bar and pilot card bottom right, one clickable window for Journal, Cosmopedia and Ship (Tab, J, C, U). The game freezes while it is open.
- **Jump charge field and wingtip thrusters.**
- **Other ships:** 0 to 3 haulers or survey craft per system, some jumping.
- **Combat:** raiders, lasers (left click), homing missiles (right click), Hostile ships setting.
- **Artifacts:** 24 in five rarities, on planets and rarely adrift. Collection under Cosmopedia > Artifacts.
- **Trading stations:** credits, repairs, missiles, artifact buying and selling, hull / shield / jetpack upgrades.
- **Contracts:** three side quests, tracker on the left, own on-screen tab (no keyboard shortcut). Confirmed working.
- **Combat feel:** sparks, camera shake, raider health bars, edge-of-screen arrow.
- **Ship voice:** spoken callouts using the browser's speech, Ship voice setting.
- **Wardens:** hostile beings on some worlds.

## Not yet confirmed in game

All delivered code was syntax-checked only; it was not run by the assistant. The owner has not yet reported on the latest two steps (combat feel and voice, Wardens). Play-test everything.

## Test values to restore

- `Combat.jsx` FIRST_WAIT = 240
- `Artifacts.jsx` PLANET_CHANCE = 0.45, SPACE_CHANCE = 0.12
- `Station.jsx` STATION_CHANCE = 0.5
- `Wardens.jsx` CHANCE = 0.35

## Next (ideas, owner decides)

1. Play-test, fix, balance prices, rewards and enemy frequency
2. Finish the screen redesign: objective, compass, radio messages, pop-ups, pause, settings, title screen
3. Cloud saves; check the live build has the latest changes
4. Caves and ruins to enter, moon landings, random space events, wormholes, 3D artifact previews, music
5. Chapter Three (plan the story first)

## Known issues

- `DeepSky.jsx` and `deepSky.js` differ only by capital letter and extension. Rename the catalog to `deepSkyData.js`.
- Some new interface labels are written inside components instead of lore.js.
- Other ships are scenery: no scanning, shooting or collision.
- The shield only protects against raiders.
- `Profile.jsx`, `ui/Cosmopedia.jsx` and `ShipSystems.jsx` are no longer used and can be deleted.
- Deep Sky had not been checked in the browser at the start of this round.
