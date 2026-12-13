import { create } from "zustand";

export const useGame = create((set) => ({
  speed: 0,
  setSpeed: (speed) => set({ speed }),
}));
