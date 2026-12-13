-React Three Fiber chosen over raw Three.js for component structure.
-Story text is centralised in lore.js so narrative can be edited without touching code.

- Audio is synthesized with the Web Audio API (src/game/audio.js), so there are no asset files. Replace with recorded music/SFX in the Polish phase.
- Ship aim = mouse (pointer lock), A/D = strafe. Esc or losing pointer lock pauses.
- Transmissions use a queue (store.js) so story beats never cancel each other and never play while paused.
- S key is a brake, not reverse thrust. To go backwards, turn the ship.
- Planet names/types are hidden until scanned, to reward scanning and keep story reveals earned.
- Landing = autopilot cinematic (mode: 'descent') ending in a 'landed' screen. Surface scene arrives in Step 6.
- Game modes live in store.mode ('flight' | 'descent' | 'landed'), separate from store.phase ('menu' | 'playing').
