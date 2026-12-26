// The ship computer's spoken callouts. Uses the browser's built-in speech, so there are no audio files.
import { useGame } from "./store";
import { SYSTEM } from "./systemGen";
import { VOICE } from "./lore";
import { uiHover } from "./audio";

const PREFER = [
  "Sonia",
  "Libby",
  "Google UK English Female",
  "Samantha",
  "Zira",
  "Female",
];
const last = {};

function say(key, urgent = false) {
  const synth = window.speechSynthesis;
  const s = useGame.getState().settings;
  if (!synth || s.muted || s.voice === false) return;
  if (Date.now() - (last[key] || 0) < 15000) return; // never nag
  if (synth.speaking && !urgent) return;
  last[key] = Date.now();
  if (urgent) synth.cancel();
  const u = new SpeechSynthesisUtterance(VOICE[key]);
  const all = synth.getVoices().filter((v) => v.lang.startsWith("en"));
  const voice =
    PREFER.map((n) => all.find((v) => v.name.includes(n))).find(Boolean) ||
    all[0];
  if (voice) u.voice = voice;
  u.pitch = 0.85;
  u.rate = 0.98;
  u.volume = s.volume;
  uiHover(); // a small chirp before the computer speaks
  synth.speak(u);
}

const count = (o) => Object.keys(o || {}).length;
const crossed = (a, b, line) => a > line && b <= line;

function react(n, p) {
  if (n.phase !== "playing") {
    if (p.phase === "playing") window.speechSynthesis?.cancel();
    return;
  }
  if (p.phase !== "playing") return; // loading a save is not news

  if (n.systemSeed !== p.systemSeed) {
    const kind = SYSTEM.stars?.[0]?.kind;
    say(
      kind === "blackhole"
        ? "blackhole"
        : kind === "neutron"
          ? "neutron"
          : SYSTEM.structures?.length
            ? "anomaly"
            : "arrival",
      true,
    );
  }
  if (n.fight?.count && !p.fight?.count) say("hostile", true);
  if (n.ground?.angry && !p.ground?.angry) say("wardens", true);
  if (crossed(p.suit, n.suit, 35)) say("suitLow", true);
  if (n.weather && !p.weather)
    say(n.weather === "ice" ? "whiteout" : "sandstorm", true);
  if ((n.kills || 0) > (p.kills || 0)) say("kill", true);
  if (n.fight && n.fight.missiles === 0 && p.fight?.missiles > 0)
    say("missiles");
  if (crossed(p.hull, n.hull, 25)) say("hullCritical", true);
  else if (crossed(p.hull, n.hull, 50)) say("hullHalf", true);
  if ((n.hazard?.level || 0) > (p.hazard?.level || 0))
    say(n.hazard.level === 2 ? "burning" : "proximity", true);
  if (n.jumpPct > 0 && !p.jumpPct) say("charging");
  if (n.landState === "ready" && p.landState !== "ready") say("approach");
  if (n.mode === "descent" && p.mode !== "descent") say("entry", true);
  if (n.mode === "surface" && p.mode === "descent") say("touchdown", true);
  if (n.surf?.fuel < 0.2 && p.surf?.fuel >= 0.2) say("fuel");
  if (count(n.artifacts) && n.artifacts !== p.artifacts && !n.showStation)
    say("artifact", true);
  if (n.showStation && !p.showStation) say("docked", true);
  if (n.contracts !== p.contracts && n.credits > p.credits) say("contract");
  if (count(n.scanned) > count(p.scanned)) say("scan");
}

export function startVoice() {
  window.speechSynthesis?.getVoices(); // browsers load the list lazily
  return useGame.subscribe(react);
}
