# 🌌 NEBULA

_A quiet, uneasy space exploration game that runs in your browser._

**▶ Play: https://nebula.mykeyman777.workers.dev/**

Fly between stars, land on strange worlds, collect artifacts, trade, fight off raiders, and find out why thirty-one star systems went silent. Best played on a desktop with a keyboard and mouse.

---

## Contents

- [Two ways to play](#two-ways-to-play)
- [Features](#features)
- [Controls](#controls)
- [Lore](#lore)
- [Tech](#tech)
- [Development](#development)
- [Architecture](#architecture)
- [Design decisions](#design-decisions)
- [Challenges so far](#challenges-so-far)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

## Two ways to play

Each mode has three independent save slots.

| Mode                | What it is                                                                  |
| ------------------- | --------------------------------------------------------------------------- |
| **THE LAST SIGNAL** | The authored story in the Vesper system. Chapters One and Two are playable. |
| **DRIFT**           | An open universe of generated star systems with no story rails.             |

## Features

### Space

- Mouse-aimed flight with boost, strafing thrusters and light-speed readouts
- Systems with 1 to 7 stars, including black holes, neutron stars, white and brown dwarfs and red giants
- Many planet kinds on tilted, oval orbits, with rings, moons, belts and comets
- Rare landmarks: Dyson swarms, ringworlds, stellar lifts, spatial rifts and more
- Light-year jumps with a charging energy field
- Star heat damage and emergency retreat

### Planets (DRIFT)

- Land on rocky worlds. Gas giants, ice giants and moons are not landable yet
- Terrain shaped by planet type, seas, skies with every visible sun
- Jetpack travel with direction markers
- Six structure families: frozen domes, buried colonnades, overgrown arches, basalt forges, singing lattices and relay masts
- Creatures, herds and flyers
- **Wardens:** hostile intelligent beings on some worlds

### Economy and collecting (DRIFT)

- **Artifacts:** 24 across five rarities, on planets or adrift in space
- **Trading stations:** sell artifacts, repair, restock missiles, buy upgrades
- **Contracts:** three side quests at a time
- **Cosmopedia:** every discovery, with rarity odds measured from 6,000 generated systems
- Ferrite and Lumen for upgrades; credits for trade

### Ships and combat (DRIFT)

- Haulers and survey craft that cross systems and jump away
- Rare raiders, lasers, homing missiles, hit effects and health bars
- Hostiles can be switched off in Settings

### Presentation

- Clickable Journal, Cosmopedia, Ship Systems, Station and Contracts panels
- Spoken ship computer callouts
- Sound synthesized live, with no audio files
- Achievements and autosave

## Controls

| Action                       | Key / mouse                   |
| ---------------------------- | ----------------------------- |
| Aim                          | Mouse                         |
| Thrust / brake               | W / S                         |
| Strafe                       | A / D                         |
| Roll                         | Q / E                         |
| Boost, or run and fly faster | Shift                         |
| Scan                         | F (hold)                      |
| Jump to a star               | Aim and hold G                |
| Land                         | G near a scanned rocky planet |
| Lasers / missile             | Left click / right click      |
| Walk                         | WASD                          |
| Jump / jetpack               | Space (tap / hold)            |
| Interact                     | E                             |
| Journal / Cosmopedia / Ship  | J / C / U                     |
| Open the panel window        | Tab                           |
| Pause                        | Esc                           |

Voice callouts use your browser's built-in speech, so they sound different on each device.

## Lore

> Systems have been going silent, one by one. Thirty-one so far.

A transmission reaches the Exploration Authority. It holds the coordinates of an uncharted system, a recording from the survey vessel **MERIDIAN**, lost 47 years ago, and a message addressed to you. An unknown voice says: _"Do not trust the quiet."_

The tone is lonely, quiet and uneasy. The universe is not empty. Something made it silent.

<details>
<summary><b>⚠️ Spoilers: Chapters One and Two</b></summary>

- The MERIDIAN beacon is timestamped _today_. It comes from a non-human structure: a half-buried ring with an open doorway.
- Captain Varga, Navigator Okafor, Engineer Reyes and Medic Tam are still inside, unchanged and at peace. The price of that peace is that they no longer want anything.
- The Voice learns how you sound, then asks you to answer it. You decide whether to.
- Three Authority survey ships were secretly sent before you and left there.
- Control removed Varga's warning, believing no pilot would enter if they had read it.
- You build a jump core to leave, then choose whether to say goodbye. A chart shows thirty-one dark points and one that is not.

</details>

**Still unanswered:** who sent the transmission, what the Silence is, and whether it should be reversed. DRIFT has its own open threads, such as who built the structures and what the Wardens guard.

## Tech

- **React** and **Vite**
- **Three.js** through **React Three Fiber**, **drei** and **postprocessing** (bloom)
- **Zustand** for game state
- **Web Audio API** for synthesized sound, **Web Speech API** for the ship voice
- **localStorage** for saves and settings
- Hosted on **Cloudflare Workers**

Models, terrain and sound are generated in code.

## Development

For the project owner and people with written permission.

```bash
npm install
npm run dev
npm run build
```

## Architecture

```
src/
├── App.jsx              Canvas, UI layers, autosave
├── game/                Simulation and 3D
│   ├── store.js         All game state and actions
│   ├── save.js          Save slots, save and load
│   ├── lore.js          Game text and story
│   ├── systemGen.js     Story system and orbit maths
│   ├── universe.js      DRIFT system generator
│   ├── worldgen.js      Planet surface generator
│   ├── Ship.jsx         Flight, descent, lift-off
│   ├── PlanetSurface.jsx / Surface.jsx / Interior.jsx
│   ├── Combat.jsx, Traffic.jsx, Wardens.jsx
│   ├── Artifacts.jsx, Station.jsx, structureData.js
│   └── audio.js, voice.js
└── ui/                  HUD, menus, DataDeck, Dock, Contracts
```

**How it fits together**

- `store.mode` is `flight`, `descent`, `surface` or `interior`; `store.gameMode` is `story` or `adventure`.
- The current system lives in a shared mutable `SYSTEM` object that is rewritten on each jump.
- Worlds come from seeds, so the same planet is rebuilt the same way.
- Opening a panel frees the mouse and freezes the frame loop.

More detail is in `ARCHITECTURE.md`, `DECISIONS.md`, `LORE.md` and `PROJECT_STATE.md`.

## Design decisions

- **Jetpack over rover:** it works on rough ground with no vehicle physics.
- **Planet names stay hidden until scanned**, so curiosity is rewarded.
- **DRIFT gets the company and the combat**, so the story keeps its solitude.
- **Raiders are rare and escapable.**
- **Story is written; only short system warnings are spoken.**

## Challenges so far

| Challenge                                                         | How it was handled                         |
| ----------------------------------------------------------------- | ------------------------------------------ |
| Planets were too large to cross on foot                           | Added the jetpack and direction arrows     |
| Worlds felt barren                                                | Added structures, herds and flyers         |
| Keyboard-only menus felt dated                                    | Built clickable panels that free the mouse |
| The new resource bar covered the target panel                     | Moved the target panel down                |
| Raiders were hard to see in space                                 | Scaled them up with a matching hit area    |
| A missing line blacked out the screen when opening the Cosmopedia | Restored the variable definition           |
| Story notes contradicted themselves on who removed the warning    | Corrected the lore bible                   |
| `DeepSky.jsx` and `deepSky.js` differ only by case and extension  | **Open:** rename the data file             |

## Roadmap

| Phase                                                          | Status                       |
| -------------------------------------------------------------- | ---------------------------- |
| 1. Foundation: flight, systems, landing, saves                 | ✅ Done                      |
| 2. Gameplay: resources, upgrades, creatures, combat, contracts | 🟢 Largely built             |
| 3. Narrative                                                   | 🟡 Chapters One and Two done |
| 4. Living universe: traffic, trading, artifacts                | 🟡 Started                   |
| 5. Polish                                                      | 🟡 Started                   |

**Next up**

- [ ] Playtesting and balancing
- [ ] Finish the screen redesign (objective, compass, radio, menus, title)
- [ ] Caves and ruins to enter
- [ ] Moon landings
- [ ] Random events and wormholes
- [ ] 3D artifact previews
- [ ] Adaptive music
- [ ] Cloud saves
- [ ] Chapter Three: the thirty-second system

## Contributing

This is a personal project and is not accepting outside contributions. Bug reports and feedback are welcome.

## License

**Copyright © 2026 SUKHAD SHARMA. All rights reserved.**

NEBULA is **not open source**. You may play it, but you may not copy, modify, redistribute, host, sell or build on its code, design, story or other content without written permission. See [LICENSE](LICENSE). Third-party libraries keep their own licenses.
