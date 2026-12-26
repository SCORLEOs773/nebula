// How a species behaves. Based on its colour, so a whole herd agrees.
const MOODS = ["shy", "curious", "territorial", "calm"];
export const temper = (c) => MOODS[c.hue % 4];
