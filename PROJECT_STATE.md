# Project State (after Step 10: Chapter Two)

## Stack

React + Vite + React Three Fiber + drei + postprocessing + Zustand. Hosting plan: Cloudflare Pages (+ Workers later).

## Working

- DRIFT structures (6 families, structureData.js + Structures.jsx), creature herds and flyers (added, awaiting in-game test)

- DRIFT jetpack: hold Space to fly, 8 s of fuel that refills on the ground, fuel bar, direction arrows to resources, anomalies and life (added, awaiting in-game test)

- Space flight (mouse aim), boost, engine trail, bloom, synthesized audio (audio.js)
- Seeded system "Vesper" (star Vesper G2V, 5 planets), unknown until scanned; star is always known
- Scanning, journal (paged), survey tracker, transmissions queue, achievements (21), toasts
- Player name, profile, autosave/continue/new game, pause screen
- Landing cinematic -> surface (terrain, first-person, jump with planet gravity, wreck, 5 fragments, 30 resource nodes, door)
- Interior: corridor, antechamber, Echo puzzle, Hall of the Kept, Voice decision (1/2), Chapter One end overlay
- Chapter Two, The Way Out: aftermath transmissions (branch on the first choice), Control's confession when the jump core is built, the stair opens into the Undercroft, the farewell decision (goodbye / wordless), chapter-end overlay with the jump destination. Old saves that finished Chapter One start it on load
- Deep Sky: seeded backdrop (7 galaxies, 6 nebulae, a black hole, a pulsar, 150 stars plus 31 silent ones clustered in one patch of sky, the thirty-second system appears after the farewell), 5 nearby uncharted stars you can fly toward, an asteroid belt between planets III and IV, 2 comets
- Chapter Two checklist under the objective, so the jump-core chain is spelled out in game
- DRIFT systems are now varied (universe.js): 1 to 7 stars in hierarchies, circumbinary and single-star orbits, black hole, neutron star, white dwarf, brown dwarf and red giant systems, 1 to 12 planets of 27 kinds on tilted oval orbits, ring planes at any angle, 0 to 50 moons, 0 to 3 belts, 0 to 4 comets, and rare landmarks: Dyson swarm, orbital ring, ringworld, chandelier rig, stellar lift, rift, beacon, hulk. Rocky planets are landable (see below); moons and gas and ice giants are not
- Landing on any rocky world in DRIFT (PlanetSurface.jsx, worldgen.js): terrain shaped per planet type, seas, sky with every sun above the horizon, plants, resource nodes, surface finds (crashed vessel, ancient ruins, monolith), and creatures (grazer, skitter, floater, giant) that can be scanned. Gas and ice giants have no surface
- Cosmopedia (C, DRIFT only): systems, stars, planets, anomalies and life, with measured rarity (Common to Legendary), a collection grid per section and achievements. Stars are scannable now
- Scale: planets and stars are measured in AU (1 unit = 150,000 km), speed in multiples of light speed (120 units/s is about 60 c). Other stars are light years away: aim at one and hold G to spool a jump (blocked inside 1.2 AU of the local star)
- Star hazards: warning, then hull damage near a star, hull bar, emergency retreat that costs 30% of resources. Toggle in Settings
- Settings screen (title and pause): sound, volume, hazards, mouse sensitivity, invert Y. M no longer mutes
- New ship model (buildShip.js)
- Two game modes picked on the title screen, each with 3 independent save slots: THE LAST SIGNAL (story) and DRIFT (open universe: endless seeded systems, scan worlds, jump between stars with G, land on rocky planets with G; landing still needs polish). Old saves move into story slot 1
- Progression: Ferrite/Lumen, Ship Systems (U): Engine Mk I-III, Scanner Mk I-III, Jump Core; 3 Authority derelicts (R to salvage)

## Next

1. DRIFT: more things on the ground (caves, bases, hostile life), moons you can land on, wormholes, random events, trading
2. Chapter Three: a second star system (the thirty-second system), the jump itself; read store.choice and store.farewell
3. Surface hazards / threats, more upgrade uses (hull, shields)

## Known issues

Chapter Two and Deep Sky are syntax-checked (the Deep Sky catalog is also tested in Node) but Deep Sky has not been seen in the browser yet. Test: finish Chapter One, press Enter, salvage/build the jump core, hear the confession, walk into the stair, press E in the Undercroft, press 1 or 2, wait for the overlay.
