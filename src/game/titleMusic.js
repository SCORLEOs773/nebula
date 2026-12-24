// Title screen music. Plays public/music/title.mp3 if it exists, otherwise a soft synthesized pad.
import { useGame } from "./store";

export function startTitleMusic() {
  let stopped = false;
  let ctx = null;
  let out = null;
  const track = new Audio("/music/title.mp3");
  track.loop = true;

  const level = () => {
    const s = useGame.getState().settings;
    return s.muted ? 0 : s.volume;
  };
  const apply = () => {
    track.volume = level() * 0.6;
    if (out) out.gain.setTargetAtTime(level() * 0.12, ctx.currentTime, 1.5);
  };

  const pad = () => {
    if (stopped) return;
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = 0;
    const soft = ctx.createBiquadFilter();
    soft.type = "lowpass";
    soft.frequency.value = 700;
    soft.connect(out);
    out.connect(ctx.destination);
    // a slow, open chord; each note swells at its own pace
    [55, 82.4, 110, 164.8, 246.9].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.value = freq;
      osc.detune.value = (i - 2) * 4;
      const gain = ctx.createGain();
      gain.gain.value = 0.18;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.03 + i * 0.017;
      const depth = ctx.createGain();
      depth.gain.value = 0.14;
      lfo.connect(depth).connect(gain.gain);
      osc.connect(gain).connect(soft);
      osc.start();
      lfo.start();
    });
    apply();
  };

  apply();
  track.play().catch(pad);
  const unsubscribe = useGame.subscribe(apply);

  return () => {
    stopped = true;
    unsubscribe();
    track.pause();
    ctx?.close();
  };
}
