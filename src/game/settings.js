// Player settings. Saved on their own, so they carry across every save slot and both modes.
const KEY = "nebula-settings";

export const DEFAULT_SETTINGS = {
  volume: 0.8, // master volume, 0 to 1
  muted: false,
  hazards: true, // heat damage near stars
  mouseSens: 1, // flight mouse sensitivity multiplier
  invertY: false,
  voice: true, // spoken ship callouts
  hostiles: true, // raiders in DRIFT
};

export function loadSettings() {
  try {
    const raw = localStorage.getItem(KEY);
    return { ...DEFAULT_SETTINGS, ...(raw ? JSON.parse(raw) : {}) };
  } catch (e) {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch (e) {
    /* storage unavailable */
  }
}
