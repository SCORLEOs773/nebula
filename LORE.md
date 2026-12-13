# NEBULA — Lore Bible (DRAFT, owner approves changes)

Tone: lonely, quiet, uneasy. Restraint over spectacle. The universe is not empty — something made it silent.

## Canon so far

- Humanity can travel between star systems. (Method not yet named.)
- Systems have been going silent one by one: "the Silence". 31 so far.
- A mysterious transmission reached the Exploration Authority containing:
  1. Coordinates to an uncharted system (Vesper)
  2. A recording from survey vessel MERIDIAN, lost 47 years ago
  3. A message addressed to the player specifically
- The player is the pilot sent to investigate.
- Vesper system: 1 sun, 5 planets. The MERIDIAN beacon broadcasts from planet index 2 (the "anchor").
- An unknown voice tells the player: "Do not trust the quiet."
- The MERIDIAN beacon's timestamp reads TODAY, though MERIDIAN vanished 47 years ago.
- The beacon originates from a non-human structure on the anchor planet.
- Authority records say MERIDIAN's recorder was sealed, so the recording should not exist. Control is surprised, but may be hiding more.
- The unknown voice: "It was never a distress call. It is a door."
- Vesper planet hooks: geometric scoring in the crust (older than the climate); a dead-radio world; debris with Authority hull coatings from 3 UNLISTED vessels (the Authority is hiding losses); a pulse every 47 seconds from below a planet.
- The number 47 is a recurring motif. Use it sparingly.
- Planet names are unknown until scanned. The beacon planet is only announced as "the third planet" until its scan.
- On touchdown the ship reports that nothing else is transmitting anywhere. The unknown voice: "The door is open, pilot. Take your time. It has waited longer."
- Completing the survey of all five worlds: Control says every world carries a fragment of one story, and that something was here long before MERIDIAN.
- The player has a name (chosen at New Game). The unknown voice addresses them by name. This reinforces "a message addressed specifically to the player". Use sparingly for maximum effect.

## The central question

Not only WHAT happened, but WHY, and whether it SHOULD be reversed.

## OPEN QUESTIONS (decide before Phase 3, story phase)

- Who/what sent the transmission, and why the player?
- What happened to MERIDIAN's crew?
- What is the Silence, really? Who benefits from it?
- What would "reversing" it cost?

## Delivery rules (how the story reaches the player)

1. Four channels: TRANSMISSIONS (radio), SCANS (planet logs), ENVIRONMENT (ruins, wrecks), DECISIONS (consequences).
2. Every planet gives the player at least one fact or question. No empty worlds.
3. Max 2 sentences per transmission. Never dump exposition.
4. The current objective is ALWAYS visible on the HUD.
5. Reveals are paced in layers: surface mystery -> MERIDIAN's fate -> the ancient civilization -> the Silence's cause -> the moral choice.
6. At least one reveal must reframe an earlier event.
7. All in-game text lives in src/game/lore.js. Never hardcode story text in components.

## Delivery channel status

| Channel                    | Status         |
| -------------------------- | -------------- |
| Transmissions              | Built (Step 3) |
| Objective HUD              | Built (Step 3) |
| Planet scan logs           | Next (Step 4)  |
| Environmental storytelling | Phase 2/3      |
| Decisions/consequences     | Phase 3        |
