import { create } from "zustand";

export const useGame = create((set) => ({
  phase: "menu", // 'menu' | 'playing'
  speed: 0,
  boosting: false,
  introPlayed: false,
  transmission: null,
  objective: null,
  setPhase: (phase) => set({ phase }),
  setSpeed: (speed) => set({ speed }),
  setBoosting: (boosting) => set({ boosting }),
}));

// ---- Transmission sequencer ----
let token = 0;

export function playTransmissions(lines) {
  const my = ++token;
  let t = 1500;
  lines.forEach((line, i) => {
    setTimeout(() => {
      if (my !== token) return;
      useGame.setState({ transmission: { ...line, id: `${my}-${i}` } });
      if (line.objective) useGame.setState({ objective: line.objective });
    }, t);
    t += line.duration;
    setTimeout(() => {
      if (my === token) useGame.setState({ transmission: null });
    }, t);
    t += 800;
  });
}
