-React Three Fiber chosen over raw Three.js for component structure.
-Story text is centralised in lore.js so narrative can be edited without touching code.

- Audio is synthesized with the Web Audio API (src/game/audio.js), so there are no asset files. Replace with recorded music/SFX in the Polish phase.
- Ship aim = mouse (pointer lock), A/D = strafe. Esc or losing pointer lock pauses.
- Transmissions use a queue (store.js) so story beats never cancel each other and never play while paused.
