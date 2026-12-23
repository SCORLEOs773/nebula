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

## Workflow rules

- Before building anything large, explain the plan and the files it touches, and wait for confirmation.
- For existing files: do NOT paste whole files. Give targeted find/replace edits, each tested against a scratch copy so every "Find" text matches exactly once, delivered as a PATCH*GUIDE*\*.md. Give full files only for new files, or when a file changes so much that patching is impractical.
- Syntax-check everything (esbuild) and cross-check imports against exports before delivering. Test pure logic in Node where possible.
- Never declare a name twice in a file. Never let two files differ only by capitalisation or extension (Windows and macOS ignore case, and imports resolve to the wrong file).
- Project files use Windows line endings (CRLF). Pasting is fine.
- The user is not an experienced developer: say exactly which file each change goes in.
- Keep PROJECT_STATE.md, DECISIONS.md and ARCHITECTURE.md current after each feature. They are the project's memory between chats.
- Keep chat context small: read only the files a task needs, ask the user for those files, and avoid re-printing large files.
