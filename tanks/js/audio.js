/* Tanks - Synthesized Web Audio API SFX (zero external media files). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.TankAudio = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  let ctx = null;
  let muted = false;
  let noiseBuf = null;

  function ensureCtx() {
    if (muted) return null;
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function getNoise(c) {
    if (noiseBuf && noiseBuf.sampleRate === c.sampleRate) return noiseBuf;
    const len = Math.floor(c.sampleRate * 0.6);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    noiseBuf = buf;
    return buf;
  }

  function osc(c, type, f1, f2, dur, gain, delay = 0) {
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, t);
    if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  function noiseBurst(c, dur, gain, freq, q = 1, delay = 0) {
    const t = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = getNoise(c);
    const filt = c.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.setValueAtTime(freq, t);
    filt.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filt).connect(g).connect(c.destination);
    src.start(t);
    src.stop(t + dur + 0.03);
  }

  const sfx = {
    unlock() {
      ensureCtx();
    },
    isMuted() {
      return muted;
    },
    setMuted(v) {
      muted = !!v;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    join() {
      const c = ensureCtx();
      if (!c) return;
      osc(c, "triangle", 520, 520, 0.11, 0.14, 0);
      osc(c, "triangle", 780, 780, 0.15, 0.14, 0.08);
    },
    fire(weapon) {
      const c = ensureCtx();
      if (!c) return;
      if (weapon === "rail") {
        osc(c, "sawtooth", 1100, 180, 0.19, 0.15);
        noiseBurst(c, 0.09, 0.12, 2400, 1.5);
      } else if (weapon === "mega") {
        osc(c, "triangle", 160, 42, 0.28, 0.26);
        noiseBurst(c, 0.2, 0.22, 320, 0.9);
      } else {
        osc(c, "triangle", 220, 62, 0.14, 0.2);
        noiseBurst(c, 0.09, 0.16, 700, 1.1);
      }
    },
    ricochet() {
      const c = ensureCtx();
      if (!c) return;
      const base = 980 + Math.random() * 420;
      osc(c, "sine", base, base * 1.45, 0.1, 0.1);
    },
    crateHit() {
      const c = ensureCtx();
      if (!c) return;
      noiseBurst(c, 0.08, 0.15, 480, 1.4);
    },
    crateBreak() {
      const c = ensureCtx();
      if (!c) return;
      noiseBurst(c, 0.22, 0.22, 420, 0.8);
      osc(c, "square", 150, 55, 0.14, 0.12);
    },
    hit() {
      const c = ensureCtx();
      if (!c) return;
      osc(c, "sawtooth", 290, 95, 0.14, 0.18);
      noiseBurst(c, 0.12, 0.18, 950, 1.2);
    },
    shieldBreak() {
      const c = ensureCtx();
      if (!c) return;
      osc(c, "sine", 880, 260, 0.22, 0.18);
      osc(c, "triangle", 1200, 440, 0.18, 0.1, 0.03);
    },
    explosion() {
      const c = ensureCtx();
      if (!c) return;
      osc(c, "sawtooth", 120, 28, 0.45, 0.28);
      noiseBurst(c, 0.48, 0.34, 260, 0.7);
      noiseBurst(c, 0.25, 0.18, 1200, 0.9, 0.02);
    },
    dash() {
      const c = ensureCtx();
      if (!c) return;
      noiseBurst(c, 0.15, 0.14, 1400, 1.3);
      osc(c, "sine", 240, 520, 0.12, 0.09);
    },
    pickup() {
      const c = ensureCtx();
      if (!c) return;
      [523, 659, 880].forEach((f, i) => osc(c, "triangle", f, f, 0.12, 0.14, i * 0.055));
    },
    countdown(sec) {
      const c = ensureCtx();
      if (!c) return;
      osc(c, "triangle", sec === 1 ? 660 : 520, sec === 1 ? 660 : 520, 0.14, 0.16);
    },
    go() {
      const c = ensureCtx();
      if (!c) return;
      osc(c, "triangle", 880, 1046, 0.26, 0.22);
    },
    roundWin() {
      const c = ensureCtx();
      if (!c) return;
      [523, 659, 784, 1047].forEach((f, i) => osc(c, "triangle", f, f, 0.22, 0.18, i * 0.09));
    },
    matchWin() {
      const c = ensureCtx();
      if (!c) return;
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => osc(c, "triangle", f, f, 0.28, 0.2, i * 0.11));
    },
  };

  return sfx;
});
