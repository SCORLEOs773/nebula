import { useGame, unlock, playTransmissions } from "./store";
import { mulberry32 } from "./rng";
import {
  echoTone,
  echoWrong,
  echoRoundUp,
  echoSolvedSound,
  gateOpenSound,
} from "./audio";
import { echoHintTransmissions, echoSolvedTransmissions } from "./lore";

// The song is fixed (seeded), so every player hears the same one.
const rand = mulberry32(47);
export const MASTER = (() => {
  const out = [];
  while (out.length < 6) {
    const n = Math.floor(rand() * 4);
    if (out.length && out[out.length - 1] === n) continue;
    out.push(n);
  }
  return out;
})();
export const ROUNDS = [3, 4, 6]; // notes per round

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let token = 0;

export function resetEcho() {
  token++;
  const solved = useGame.getState().echoSolved;
  useGame.setState({
    echoLit: -1,
    echoStep: 0,
    echoRound: solved ? ROUNDS.length - 1 : 0,
    echoStatus: solved ? "solved" : "idle",
  });
}

async function showSequence(round) {
  const my = ++token;
  useGame.setState({ echoStatus: "listen", echoStep: 0, echoLit: -1 });
  await wait(900);
  for (let i = 0; i < ROUNDS[round]; i++) {
    if (my !== token) return;
    while (useGame.getState().phase !== "playing") {
      await wait(300);
      if (my !== token) return;
    }
    const p = MASTER[i];
    useGame.setState({ echoLit: p });
    echoTone(p);
    await wait(650);
    if (my !== token) return;
    useGame.setState({ echoLit: -1 });
    await wait(280);
  }
  if (my === token) useGame.setState({ echoStatus: "input", echoStep: 0 });
}

// Pedestal: start the puzzle, or hear the current round again
export function beginEcho() {
  const s = useGame.getState();
  if (s.echoSolved) return;
  if (s.echoStatus === "idle") {
    useGame.setState({ echoRound: 0 });
    showSequence(0);
  } else if (s.echoStatus === "input") {
    showSequence(s.echoRound);
  }
}

// Pylon: sing a note
export function pressPylon(i) {
  const s = useGame.getState();
  if (s.echoStatus !== "input") return;
  useGame.setState({ echoLit: i });
  echoTone(i);
  setTimeout(() => {
    if (useGame.getState().echoLit === i) useGame.setState({ echoLit: -1 });
  }, 450);

  // Wrong note: the structure plays the round again
  if (i !== MASTER[s.echoStep]) {
    const my = ++token;
    echoWrong();
    useGame.setState({ echoStatus: "wait", echoAttempts: s.echoAttempts + 1 });
    if (s.echoAttempts === 0)
      playTransmissions(echoHintTransmissions(s.playerName || "Pilot"), 600);
    setTimeout(() => {
      if (my === token) showSequence(s.echoRound);
    }, 1400);
    return;
  }

  const step = s.echoStep + 1;
  if (step < ROUNDS[s.echoRound]) {
    useGame.setState({ echoStep: step });
    return;
  }

  // Round complete
  if (s.echoRound + 1 < ROUNDS.length) {
    const my = ++token;
    echoRoundUp();
    useGame.setState({
      echoStatus: "wait",
      echoRound: s.echoRound + 1,
      echoStep: 0,
    });
    setTimeout(() => {
      if (my === token) showSequence(s.echoRound + 1);
    }, 1500);
    return;
  }

  // Solved
  token++;
  useGame.setState({ echoStatus: "solved", echoSolved: true, echoLit: -1 });
  unlock("echo_solved");
  echoSolvedSound();
  setTimeout(gateOpenSound, 1400);
  playTransmissions(echoSolvedTransmissions(s.playerName || "Pilot"), 2600);
}
