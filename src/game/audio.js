// All sound is synthesized with the Web Audio API. No audio files needed.
let ctx = null,
  master = null,
  sfx = null,
  reverbSend = null;
let engine = null,
  scanVoice = null,
  muted = false,
  masterVol = 0.8;
let noiseWhite = null,
  noiseBrown = null;

function makeNoise(brown) {
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    } else d[i] = w;
  }
  return buf;
}

function makeImpulse(seconds, decay) {
  const len = ctx.sampleRate * seconds;
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++)
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

export function initAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();

  const comp = ctx.createDynamicsCompressor();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : masterVol;
  master.connect(comp);
  comp.connect(ctx.destination);

  sfx = ctx.createGain();
  sfx.connect(master);

  const conv = ctx.createConvolver();
  conv.buffer = makeImpulse(3.2, 2.6);
  reverbSend = ctx.createGain();
  const rvOut = ctx.createGain();
  rvOut.gain.value = 0.7;
  reverbSend.connect(conv);
  conv.connect(rvOut);
  rvOut.connect(master);

  noiseWhite = makeNoise(false);
  noiseBrown = makeNoise(true);

  buildEngine();
  buildDrone();
  startPads();
}

// ---------- Ambient ----------
function buildDrone() {
  const out = ctx.createGain();
  out.gain.value = 0;
  out.gain.linearRampToValueAtTime(0.09, ctx.currentTime + 4);
  out.connect(master);
  out.connect(reverbSend);

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 500;
  lp.connect(out);
  [
    [55, "sine"],
    [55.25, "sine"],
    [82.5, "triangle"],
  ].forEach(([f, type]) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.connect(lp);
    o.start();
  });

  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.05;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 220;
  lfo.connect(lfoGain);
  lfoGain.connect(lp.frequency);
  lfo.start();
}

const CHORDS = [
  [220, 261.63, 329.63], // Am
  [174.61, 220, 261.63], // F
  [196, 246.94, 293.66], // G
  [164.81, 196, 246.94], // Em
];

function pad(freqs) {
  const t = ctx.currentTime;
  freqs.forEach((f) => {
    [-6, 6].forEach((det) => {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f / 2;
      o.detune.value = det;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 600;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.012, t + 3);
      g.gain.linearRampToValueAtTime(0.0001, t + 9);
      o.connect(lp);
      lp.connect(g);
      g.connect(master);
      g.connect(reverbSend);
      o.start(t);
      o.stop(t + 10);
    });
  });
}

function startPads() {
  let i = 0;
  const play = () => pad(CHORDS[i++ % CHORDS.length]);
  play();
  setInterval(play, 9000);
}

// ---------- Engine ----------
function buildEngine() {
  const out = ctx.createGain();
  out.gain.value = 0;
  out.connect(master);

  const src = ctx.createBufferSource();
  src.buffer = noiseBrown;
  src.loop = true;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 150;
  const g1 = ctx.createGain();
  g1.gain.value = 1.4;
  src.connect(lp);
  lp.connect(g1);
  g1.connect(out);

  const osc = ctx.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.value = 48;
  const oLp = ctx.createBiquadFilter();
  oLp.type = "lowpass";
  oLp.frequency.value = 180;
  const g2 = ctx.createGain();
  g2.gain.value = 0.18;
  osc.connect(oLp);
  oLp.connect(g2);
  g2.connect(out);

  const hiss = ctx.createBufferSource();
  hiss.buffer = noiseWhite;
  hiss.loop = true;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 2500;
  bp.Q.value = 0.6;
  const g3 = ctx.createGain();
  g3.gain.value = 0;
  hiss.connect(bp);
  bp.connect(g3);
  g3.connect(out);

  src.start();
  osc.start();
  hiss.start();
  engine = { out, lp, osc, oLp, g3 };
}

export function setEngine(norm, boosting, active) {
  if (!engine) return;
  const t = ctx.currentTime;
  const n = Math.min(1.2, Math.max(0, norm));
  engine.out.gain.setTargetAtTime(active ? 0.1 + n * 0.28 : 0.04, t, 0.15);
  engine.lp.frequency.setTargetAtTime(120 + n * 900, t, 0.15);
  engine.osc.frequency.setTargetAtTime(44 + n * 70, t, 0.2);
  engine.oLp.frequency.setTargetAtTime(160 + n * 500, t, 0.2);
  engine.g3.gain.setTargetAtTime(
    boosting ? 0.35 : active ? n * 0.06 : 0,
    t,
    0.25,
  );
}

// ---------- SFX helpers ----------
function blip(freq, dur, o = {}) {
  if (!ctx) return;
  const {
    type = "sine",
    gain = 0.1,
    slideTo = null,
    delay = 0,
    rev = false,
  } = o;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g);
  g.connect(sfx);
  if (rev) g.connect(reverbSend);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function burst(dur, freq, q, gain, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseWhite;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = freq;
  bp.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(bp);
  bp.connect(g);
  g.connect(sfx);
  src.start(t, Math.random());
  src.stop(t + dur + 0.05);
}

// ---------- UI ----------
export const uiHover = () => blip(1200, 0.05, { gain: 0.03 });
export function uiClick() {
  blip(500, 0.14, { type: "triangle", gain: 0.12, slideTo: 900 });
  burst(0.08, 3000, 1, 0.05);
}
export const toggleBlip = () => blip(760, 0.08, { gain: 0.07 });

// ---------- Radio ----------
export function radioOpen(speaker) {
  burst(0.18, 1800, 1.2, 0.1);
  if (speaker === "UNKNOWN") {
    blip(90, 0.6, { type: "sawtooth", gain: 0.1, slideTo: 55, rev: true });
    burst(0.5, 400, 3, 0.12, 0.05);
  } else if (speaker === "SHIP") {
    blip(880, 0.08, { gain: 0.07, delay: 0.08 });
    blip(1320, 0.08, { gain: 0.07, delay: 0.17 });
  } else {
    blip(1400, 0.07, { gain: 0.06, delay: 0.08 });
  }
}
export const radioClose = () => burst(0.12, 2200, 1, 0.07);
export const typeTick = () =>
  blip(1700 + Math.random() * 400, 0.02, { type: "square", gain: 0.012 });

// ---------- Boost ----------
export function boostWhoosh() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseWhite;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = 1.2;
  bp.frequency.setValueAtTime(300, t);
  bp.frequency.exponentialRampToValueAtTime(3200, t + 0.7);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.35, t + 0.15);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
  src.connect(bp);
  bp.connect(g);
  g.connect(sfx);
  src.start(t, Math.random());
  src.stop(t + 0.9);
}

// ---------- Scanning ----------
export function lockOn() {
  blip(900, 0.07, { gain: 0.08 });
  blip(1350, 0.09, { gain: 0.08, delay: 0.08 });
}

export function startScan() {
  if (!ctx || scanVoice) return;
  const o = ctx.createOscillator();
  o.type = "sine";
  o.frequency.value = 300;
  const g = ctx.createGain();
  g.gain.value = 0.0001;
  g.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 0.15);
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 10;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.03;
  lfo.connect(lfoGain);
  lfoGain.connect(g.gain);
  o.connect(g);
  g.connect(sfx);
  g.connect(reverbSend);
  o.start();
  lfo.start();
  scanVoice = { o, g, lfo };
}

export function setScanProgress(p) {
  if (!scanVoice) return;
  const t = ctx.currentTime;
  scanVoice.o.frequency.setTargetAtTime(300 + p * 900, t, 0.05);
  scanVoice.lfo.frequency.setTargetAtTime(10 + p * 20, t, 0.05);
}

export function stopScan() {
  if (!scanVoice) return;
  const { o, g, lfo } = scanVoice;
  const t = ctx.currentTime;
  g.gain.cancelScheduledValues(t);
  g.gain.setTargetAtTime(0.0001, t, 0.05);
  o.stop(t + 0.3);
  lfo.stop(t + 0.3);
  scanVoice = null;
}

export function scanComplete() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
    blip(f, 0.5, { gain: 0.1, delay: i * 0.1, rev: true }),
  );
  blip(130.8, 1.2, { type: "triangle", gain: 0.1, rev: true });
}

// ---------- Mute ----------
function applyMaster() {
  if (master)
    master.gain.setTargetAtTime(muted ? 0 : masterVol, ctx.currentTime, 0.05);
}
export function setMasterVolume(v) {
  masterVol = Math.max(0, Math.min(1, v));
  applyMaster();
}
export function setMuted(m) {
  muted = !!m;
  applyMaster();
}
export function toggleMute() {
  setMuted(!muted);
  return muted;
}

// ---------- Atmospheric entry ----------
let reentry = null;

function buildReentry() {
  const out = ctx.createGain();
  out.gain.value = 0;
  out.connect(master);
  out.connect(reverbSend);

  const w = ctx.createBufferSource();
  w.buffer = noiseWhite;
  w.loop = true;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 800;
  bp.Q.value = 0.5;
  w.connect(bp);
  bp.connect(out);

  const b = ctx.createBufferSource();
  b.buffer = noiseBrown;
  b.loop = true;
  const g = ctx.createGain();
  g.gain.value = 1.6;
  b.connect(g);
  g.connect(out);

  w.start();
  b.start();
  reentry = { out, bp };
}

export function setReentry(level) {
  if (!ctx) return;
  if (!reentry) {
    if (level <= 0) return;
    buildReentry();
  }
  const t = ctx.currentTime;
  reentry.out.gain.setTargetAtTime(level * 0.35, t, 0.1);
  reentry.bp.frequency.setTargetAtTime(500 + level * 2500, t, 0.1);
}

export function descentStart() {
  blip(660, 0.1, { gain: 0.08 });
  blip(520, 0.1, { gain: 0.08, delay: 0.12 });
  blip(330, 0.5, { gain: 0.1, delay: 0.26, rev: true });
}

export function touchdown() {
  blip(55, 1.4, { gain: 0.25, slideTo: 30, rev: true });
  burst(0.5, 200, 0.8, 0.25);
  blip(261.63, 1.6, { type: "triangle", gain: 0.06, delay: 0.6, rev: true });
}

// ---------- Achievements ----------
export function achievementChime() {
  [659.25, 783.99, 987.77, 1318.5].forEach((f, i) =>
    blip(f, 0.6, { gain: 0.07, delay: 0.5 + i * 0.09, rev: true }),
  );
  blip(196, 1.5, { type: "triangle", gain: 0.07, delay: 0.5, rev: true });
}

// ---------- Surface ----------
let charge = null;

export function setCharge(level) {
  if (!ctx) return;
  if (!charge) {
    if (level <= 0) return;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(sfx);
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 900;
    osc.connect(lp);
    lp.connect(out);
    osc.start();
    charge = { out, osc };
  }
  charge.out.gain.setTargetAtTime(level * 0.09, ctx.currentTime, 0.08);
  charge.osc.frequency.setTargetAtTime(70 + level * 420, ctx.currentTime, 0.08);
}

export function laserSound() {
  blip(900, 0.12, { type: "square", gain: 0.035, slideTo: 250 });
}
export function missileSound() {
  burst(0.5, 600, 0.8, 0.14);
}
export function boomSound() {
  burst(0.7, 120, 0.7, 0.35);
  blip(55, 0.6, { gain: 0.2, slideTo: 30 });
}
export function hitSound() {
  burst(0.15, 300, 1, 0.2);
}

export function chime(i) {
  blip([330, 415, 494, 660][i], 0.7, { gain: 0.14 });
}

let wind = null;
let jet = null;

export function setJet(level) {
  if (!ctx) return;
  if (!jet) {
    if (level <= 0) return;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(sfx);
    const src = ctx.createBufferSource();
    src.buffer = noiseBrown;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 900;
    src.connect(lp);
    lp.connect(out);
    src.start();
    jet = { out };
  }
  jet.out.gain.setTargetAtTime(level * 0.3, ctx.currentTime, 0.08);
}

function buildWind() {
  const out = ctx.createGain();
  out.gain.value = 0;
  out.connect(master);
  const src = ctx.createBufferSource();
  src.buffer = noiseWhite;
  src.loop = true;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 420;
  bp.Q.value = 0.7;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.08;
  const lg = ctx.createGain();
  lg.gain.value = 220;
  lfo.connect(lg);
  lg.connect(bp.frequency);
  src.connect(bp);
  bp.connect(out);
  src.start();
  lfo.start();
  wind = { out };
}

export function setWind(level) {
  if (!ctx) return;
  if (!wind) {
    if (level <= 0) return;
    buildWind();
  }
  wind.out.gain.setTargetAtTime(level * 0.22, ctx.currentTime, 0.4);
}

export function footstep(run) {
  burst(0.09, 180 + Math.random() * 80, 1.2, run ? 0.16 : 0.11);
  blip(70 + Math.random() * 20, 0.08, { gain: 0.05 });
}

export function pickupChime() {
  [880, 1174.66, 1568].forEach((f, i) =>
    blip(f, 0.45, { gain: 0.07, delay: i * 0.08, rev: true }),
  );
  blip(220, 0.8, { type: "triangle", gain: 0.06, rev: true });
}

export function doorPulse(vol = 1) {
  blip(48, 2.2, { gain: 0.28 * vol, slideTo: 32, rev: true });
  blip(96, 1.8, { type: "triangle", gain: 0.08 * vol, delay: 0.1, rev: true });
}

// ---------- Interior ----------
let hum = null;

export function setHum(level) {
  if (!ctx) return;
  if (!hum) {
    if (level <= 0) return;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(master);
    out.connect(reverbSend);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 260;
    lp.connect(out);
    [
      [73.4, "sine"],
      [73.9, "sine"],
      [110.2, "triangle"],
    ].forEach(([f, type]) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.connect(lp);
      o.start();
    });
    hum = { out };
  }
  hum.out.gain.setTargetAtTime(level * 0.12, ctx.currentTime, 0.6);
}

export function stepMetal(run) {
  burst(0.07, 900 + Math.random() * 300, 3, run ? 0.1 : 0.07);
  blip(140 + Math.random() * 30, 0.06, { gain: 0.04 });
}

// The Echo: one tone per pylon
const ECHO_NOTES = [261.63, 329.63, 392.0, 523.25];
export function echoTone(i) {
  const f = ECHO_NOTES[i];
  blip(f, 1.1, { gain: 0.11, rev: true });
  blip(f * 2, 0.8, { type: "triangle", gain: 0.04, rev: true });
  blip(f / 2, 1.4, { gain: 0.05, rev: true });
}
export function echoWrong() {
  blip(110, 0.5, { type: "sawtooth", gain: 0.1, slideTo: 70, rev: true });
  burst(0.3, 300, 2, 0.1);
}
export function echoRoundUp() {
  [392, 523.25, 659.25].forEach((f, i) =>
    blip(f, 0.5, { gain: 0.08, delay: i * 0.09, rev: true }),
  );
}
export function echoSolvedSound() {
  [130.81, 196, 261.63, 329.63, 392, 523.25].forEach((f, i) =>
    blip(f, 2.8, { gain: 0.07, delay: i * 0.12, rev: true }),
  );
  blip(45, 3, { gain: 0.25, slideTo: 30, rev: true });
}
export function gateOpenSound() {
  burst(1.4, 150, 0.8, 0.3);
  blip(60, 2.2, { gain: 0.2, slideTo: 38, rev: true });
}

// The decision
export function decisionSting() {
  blip(65, 2.4, { type: "sawtooth", gain: 0.1, slideTo: 98, rev: true });
  blip(98, 2.4, { type: "triangle", gain: 0.06, delay: 0.2, rev: true });
}
export function choiceSound(kind) {
  if (kind === "answered") {
    [261.63, 329.63, 392, 523.25].forEach((f, i) =>
      blip(f, 2.4, { gain: 0.06, delay: i * 0.15, rev: true }),
    );
    blip(55, 2.5, { gain: 0.2, slideTo: 41, rev: true });
  } else {
    blip(49, 1.8, { gain: 0.22, slideTo: 34, rev: true });
    burst(0.6, 180, 1, 0.18);
  }
}

// ---------- Progression ----------
export function jumpSound() {
  burst(0.08, 260, 1, 0.06);
  blip(120, 0.12, { gain: 0.04, slideTo: 220 });
}
export function landThud(power = 1) {
  const p = Math.min(1.6, Math.max(0.3, power));
  burst(0.1, 140, 1, 0.1 * p);
  blip(60, 0.14, { gain: 0.07 * p });
}
export function mineSound() {
  burst(0.25, 700, 2, 0.14);
  blip(180, 0.3, { type: "sawtooth", gain: 0.05, slideTo: 90 });
  blip(880, 0.25, { gain: 0.05, delay: 0.15, rev: true });
}
export function salvageSound() {
  burst(0.5, 400, 1.5, 0.15);
  [330, 440, 587].forEach((f, i) =>
    blip(f, 0.5, { gain: 0.07, delay: 0.2 + i * 0.1, rev: true }),
  );
}
export function installSound() {
  [261.63, 392, 523.25, 783.99].forEach((f, i) =>
    blip(f, 0.7, { gain: 0.07, delay: i * 0.08, rev: true }),
  );
  blip(80, 0.5, { gain: 0.15, slideTo: 160 });
}
export function denySound() {
  blip(160, 0.2, { type: "square", gain: 0.05, slideTo: 110 });
}

// ---------- Chapter Two ----------
export function confessionSound() {
  blip(110, 2, { type: "triangle", gain: 0.09, slideTo: 82, rev: true });
  blip(164.81, 2.4, { gain: 0.05, delay: 0.3, rev: true });
  burst(0.5, 300, 1, 0.05, 0.1);
}
export function farewellSound(kind) {
  if (kind === "goodbye") {
    [523.25, 392, 329.63, 261.63].forEach((f, i) =>
      blip(f, 2.2, { gain: 0.055, delay: i * 0.25, rev: true }),
    );
    blip(55, 3, { gain: 0.16, slideTo: 41, rev: true });
  } else {
    blip(392, 3, { gain: 0.05, rev: true });
    blip(49, 2.4, { gain: 0.18, slideTo: 36, rev: true });
    burst(0.4, 220, 1, 0.12, 0.2);
  }
}

// ---------- Jumping between systems ----------
export function systemJumpSound() {
  blip(60, 2.4, { gain: 0.2, slideTo: 900, rev: true });
  blip(120, 2.4, { type: "triangle", gain: 0.08, slideTo: 1400, delay: 0.2 });
  burst(1.6, 600, 1, 0.12, 0.4);
  blip(392, 2, { gain: 0.05, delay: 1.5, rev: true });
}
