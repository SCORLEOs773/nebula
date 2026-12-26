// Your suit's health on foot. The ship's hull is separate.
import { useGame } from "./store";
import { hitSound } from "./audio";

export function hurtSuit(amount, floor = 0) {
  const suit = useGame.getState().suit ?? 100;
  useGame.setState({
    suit: Math.max(floor, suit - amount),
    suitHit: Date.now(),
  });
  hitSound();
}
