import { create } from "zustand";

export const useGame = create((set) => ({
  phase: "menu", // 'menu' | 'playing'
  speed: 0,
  boosting: false,
  setPhase: (phase) => set({ phase }),
  setSpeed: (speed) => set({ speed }),
  setBoosting: (boosting) => set({ boosting }),
}));
