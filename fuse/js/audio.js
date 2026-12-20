/* Short Fuse - synthesized sound effects (Web Audio). No audio files. */
window.SFX = (function () {
  let ctx = null;
  let master = null;
  let noiseBuf = null;
  let muted = false;
  let flip = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.85;
      master.connect(ctx.destination);
      const len = ctx.sampleRate * 1.5;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") ctx.resume();
    return true;
  }

  function tone(freq, dur, o = {}) {
    if (!ensure()) return;
    const t = ctx.currentTime + (o.at || 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    const vol = o.gain == null ? 0.2 : o.gain;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, o = {}) {
    if (!ensure()) return;
    const t = ctx.currentTime + (o.at || 0);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = o.type || "lowpass";
    f.frequency.setValueAtTime(o.from || 3000, t);
    f.frequency.exponentialRampToValueAtTime(o.to || 120, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(o.gain == null ? 0.8 : o.gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  function vibrate(p) {
    try {
      if (!muted && navigator.vibrate) navigator.vibrate(p);
    } catch (e) {}
  }

  return {
    unlock: ensure,
    setMuted(m) {
      muted = !!m;
      if (master) master.gain.value = muted ? 0 : 0.85;
    },
    isMuted: () => muted,
    tick(heat) {
      flip = !flip;
      const base = flip ? 880 : 660;
      tone(base + heat * 500, 0.05, { type: "square", gain: 0.05 + heat * 0.05 });
    },
    pass() {
      tone(520, 0.12, { type: "triangle", to: 860, gain: 0.22 });
      vibrate(12);
    },
    nope() {
      tone(200, 0.28, { type: "sawtooth", to: 80, gain: 0.25 });
      vibrate([40, 30, 40]);
    },
    twist() {
      [523, 659, 784].forEach((f, i) => tone(f, 0.14, { type: "triangle", gain: 0.18, at: i * 0.07 }));
    },
    freeze() {
      [1318, 1568, 2093].forEach((f, i) => tone(f, 0.3, { gain: 0.1, at: i * 0.08 }));
    },
    beep(go) {
      tone(go ? 880 : 440, go ? 0.35 : 0.14, { type: "square", gain: 0.12 });
    },
    boom() {
      noise(1.3, { from: 5000, to: 80, gain: 1 });
      tone(120, 0.9, { type: "sine", to: 28, gain: 0.7 });
      noise(0.25, { type: "highpass", from: 8000, to: 1500, gain: 0.5 });
      vibrate([260, 60, 160, 60, 80]);
    },
    out() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.25, { type: "sawtooth", gain: 0.12, at: 0.35 + i * 0.16 }));
    },
    win() {
      [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
        tone(f, 0.28, { type: "triangle", gain: 0.2, at: i * 0.13 })
      );
      tone(1568, 0.7, { gain: 0.12, at: 0.8 });
    },
    click() {
      tone(700, 0.04, { type: "triangle", gain: 0.12 });
    },
  };
})();
