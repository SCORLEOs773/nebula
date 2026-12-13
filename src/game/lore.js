// ALL in-game story text lives here. Read LORE.md before editing.
import { SYSTEM } from "./systemGen";

export const SPEAKERS = {
  CONTROL: { label: "EXPLORATION AUTHORITY", color: "#5ad1ff" },
  SHIP: { label: "SHIP SYSTEMS", color: "#9fe3b0" },
  UNKNOWN: { label: "▒ UNKNOWN SIGNAL ▒", color: "#ffb347", glitch: true },
};

export function introTransmissions() {
  const anchor = SYSTEM.planets.find((p) => p.anchor);
  return [
    {
      speaker: "CONTROL",
      text: "Pilot, you are clear to proceed. Thirty-one systems have gone silent. You are the first to follow a signal instead of fleeing it.",
      duration: 7000,
    },
    {
      speaker: "CONTROL",
      text: "These coordinates were on no chart. No beacons. No traffic. Whatever is out there, we have no data.",
      duration: 6000,
    },
    {
      speaker: "SHIP",
      text: `Arrival confirmed: ${SYSTEM.name} system, uncharted. A beacon is transmitting from ${anchor.name}. Registry match: survey vessel MERIDIAN, lost 47 years ago.`,
      duration: 7500,
      objective: `Investigate the signal source: ${anchor.name}`,
    },
    {
      speaker: "UNKNOWN",
      text: "Pilot. We have been waiting for you. Do not trust the quiet.",
      duration: 6000,
    },
  ];
}
