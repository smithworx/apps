/* Flip 7 — Synthesized Web Audio sound effects (no external audio files). */

let ctx = null;
let master = null;
let noiseBuf = null;
let muted = false;

function ensure() {
  if (muted) return false;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.7;
    master.connect(ctx.destination);

    const len = Math.floor(ctx.sampleRate * 0.4);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return true;
}

function tone(freq, dur, opts = {}) {
  if (!ensure()) return;
  const t = ctx.currentTime + (opts.at || 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = opts.type || "sine";
  osc.frequency.setValueAtTime(freq, t);
  if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t + dur);

  const vol = opts.gain ?? 0.16;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, opts = {}) {
  if (!ensure() || !noiseBuf) return;
  const t = ctx.currentTime + (opts.at || 0);
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const filter = ctx.createBiquadFilter();
  filter.type = opts.type || "bandpass";
  filter.frequency.setValueAtTime(opts.freq || 1800, t);
  if (opts.to) filter.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
  filter.Q.value = opts.q || 1.2;

  const g = ctx.createGain();
  const vol = opts.gain ?? 0.18;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

  src.connect(filter).connect(g).connect(master);
  src.start(t);
  src.stop(t + dur + 0.02);
}

export function setMuted(val) {
  muted = Boolean(val);
  if (master && ctx) {
    master.gain.setTargetAtTime(muted ? 0 : 0.7, ctx.currentTime, 0.02);
  }
}

export function isMuted() {
  return muted;
}

export function playDeal() {
  noise(0.055, { freq: 2400, to: 1100, gain: 0.14 });
  tone(320, 0.04, { type: "triangle", to: 420, gain: 0.06 });
}

export function playNumber(cardCount = 1) {
  noise(0.06, { freq: 2200, to: 900, gain: 0.14 });
  // Rising pitch as player builds toward 7 unique cards!
  const scale = [392, 440, 493.88, 523.25, 587.33, 659.25, 783.99];
  const f = scale[Math.min(Math.max(cardCount - 1, 0), scale.length - 1)];
  tone(f, 0.14, { type: "triangle", gain: 0.14, at: 0.015 });
}

export function playModifier() {
  noise(0.05, { freq: 2600, gain: 0.1 });
  tone(523.25, 0.11, { type: "triangle", gain: 0.14 });
  tone(783.99, 0.18, { type: "triangle", gain: 0.14, at: 0.07 });
}

export function playStay() {
  tone(440, 0.12, { type: "sine", gain: 0.13 });
  tone(554.37, 0.16, { type: "sine", gain: 0.13, at: 0.07 });
}

export function playFreeze() {
  // Crystalline high chime
  tone(1318.5, 0.18, { type: "sine", gain: 0.11 });
  tone(1760, 0.22, { type: "sine", gain: 0.1, at: 0.05 });
  tone(2093, 0.28, { type: "triangle", gain: 0.09, at: 0.11 });
}

export function playFlip3() {
  tone(440, 0.09, { type: "sawtooth", gain: 0.07 });
  tone(554.37, 0.09, { type: "sawtooth", gain: 0.07, at: 0.07 });
  tone(659.25, 0.14, { type: "sawtooth", gain: 0.08, at: 0.14 });
}

export function playSecondChance() {
  // Warm heart/shield save chord
  tone(523.25, 0.16, { type: "triangle", gain: 0.14 });
  tone(659.25, 0.18, { type: "triangle", gain: 0.14, at: 0.06 });
  tone(783.99, 0.26, { type: "sine", gain: 0.15, at: 0.12 });
}

export function playBust() {
  // Low descending womp + thud
  tone(220, 0.22, { type: "sawtooth", to: 110, gain: 0.15 });
  tone(146.83, 0.32, { type: "triangle", to: 65, gain: 0.18, at: 0.12 });
  noise(0.16, { type: "lowpass", freq: 600, to: 120, gain: 0.2, at: 0.02 });
}

export function playFlip7() {
  // Celebratory arpeggio fanfare
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  notes.forEach((f, i) => {
    tone(f, 0.28, { type: "triangle", gain: 0.15, at: i * 0.075 });
  });
}

export function playVictory() {
  const melody = [
    [523.25, 0],
    [659.25, 0.09],
    [783.99, 0.18],
    [1046.5, 0.28],
    [783.99, 0.4],
    [1046.5, 0.5],
  ];
  for (const [f, at] of melody) {
    tone(f, 0.32, { type: "triangle", gain: 0.16, at });
  }
}

export function playVengeancePenalty() {
  tone(311.13, 0.14, { type: "sawtooth", to: 220, gain: 0.11 });
  tone(207.65, 0.22, { type: "triangle", to: 155, gain: 0.12, at: 0.08 });
}

export function playSwapSteal() {
  tone(392, 0.09, { type: "triangle", to: 587.33, gain: 0.12 });
  tone(587.33, 0.12, { type: "triangle", to: 440, gain: 0.11, at: 0.08 });
}

export function playUnlucky7() {
  noise(0.18, { type: "bandpass", freq: 1400, to: 260, gain: 0.2 });
  tone(293.66, 0.18, { type: "sawtooth", to: 146.83, gain: 0.13 });
  tone(196, 0.28, { type: "triangle", to: 98, gain: 0.14, at: 0.1 });
}

export function playLucky13() {
  tone(587.33, 0.12, { type: "triangle", gain: 0.13 });
  tone(783.99, 0.14, { type: "triangle", gain: 0.13, at: 0.06 });
  tone(1174.66, 0.24, { type: "sine", gain: 0.14, at: 0.12 });
}
