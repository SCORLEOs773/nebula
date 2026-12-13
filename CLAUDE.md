# NEBULA — Instructions for AI assistants

Story-driven space exploration RPG. React + Vite + React Three Fiber + Zustand.
Hosted on Cloudflare Pages (backend, if any, on Workers).

## Development Guidelines

- Never rewrite working systems without a specific reason.
- Prefer small, incremental changes.
- Reuse existing components and utilities.
- Do not modify unrelated files.
- Do not regenerate entire files when a targeted edit is sufficient.
- Preserve existing functionality.
- Inspect dependencies before modifying shared systems.
- Explain architectural changes before implementing them.
- Update PROJECT_STATE.md after completing significant features.
- The user is not an experienced developer: give full file paths and complete
  copy-paste code, and say exactly where each file goes.
- LORE: Read LORE.md before writing any story content. Never contradict canon.
  All in-game story text goes in src/game/lore.js, never hardcoded in components.
  Every new feature should ask: how does this deliver story to the player?
- PLAYER EXPERIENCE: Every feature must give the player a reason to continue: a visible
  goal, a reward moment (sound + toast/log), or a new question. Add milestones to
  src/game/achievements.js. Lore is APPROVED (no more DRAFT status) unless the owner says otherwise.
- SAVE: Anything new that must persist goes into saveGame()/loadGame() in src/game/save.js.
