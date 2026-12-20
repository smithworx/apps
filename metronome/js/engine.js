// Web Audio metronome engine: look-ahead scheduler + synthesized voices.
// Reads live settings from the shared `state` object, so UI changes apply on the next beat.

const LOOKAHEAD = 0.14; // seconds scheduled ahead of the audio clock
const TICK_MS = 25; // scheduler wake-up interval
const LEVEL_GAIN = [0, 0.38, 0.68, 1];

export const SOUNDS = [
  { id: "click", label: "Wood" },
  { id: "beep", label: "Beep" },
  { id: "tick", label: "Hat" },
  { id: "bell", label: "Bell" },
  { id: "kit", label: "Kit" },
];

export function subCount(sub) {
  return sub === "swing" ? 2 : Number(sub) || 1;
}

// A worker timer keeps ticking when the tab is in the background (main-thread timers get throttled).
function makeTimer(fn, ms) {
  try {
    const src = `let t=null;onmessage=e=>{if(e.data==='start'){clearInterval(t);t=setInterval(()=>postMessage(0),${ms})}else{clearInterval(t)}}`;
    const url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
    const w = new Worker(url);
    URL.revokeObjectURL(url);
    w.onmessage = fn;
    return { start: () => w.postMessage("start"), stop: () => w.postMessage("stop") };
  } catch {
    let id = null;
    return {
      start: () => {
        clearInterval(id);
        id = setInterval(fn, ms);
      },
      stop: () => clearInterval(id),
    };
  }
}

export class Engine {
  constructor(state) {
    this.s = state;
    this.ctx = null;
    this.master = null;
    this.noise = null;
    this.running = false;
    this.events = []; // beat events, oldest first
    this.cursor = 0; // next event to hand to the UI
    this.onBpm = null; // called when the speed trainer changes the tempo
    this.timer = makeTimer(() => this.tick(), TICK_MS);
  }

  ensureContext() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC({ latencyHint: "interactive" });
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.knee.value = 12;
    comp.ratio.value = 6;
    this.master = this.ctx.createGain();
    this.master.connect(comp);
    comp.connect(this.ctx.destination);
    const len = this.ctx.sampleRate; // 1s of noise
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return this.ctx;
  }

  get latency() {
    if (!this.ctx) return 0;
    return (this.ctx.outputLatency || 0) + (this.ctx.baseLatency || 0);
  }

  get now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  async start() {
    const ctx = this.ensureContext();
    if (ctx.state !== "running") await ctx.resume();
    this.master.gain.value = this.s.volume;
    this.running = true;
    this.events = [];
    this.cursor = 0;
    this.beatIdx = 0;
    this.bar = 0;
    this.barsSinceRamp = 0;
    this.beatTotal = 0;
    this.nextTime = ctx.currentTime + 0.08;
    this.startedAt = this.nextTime;
    this.tick();
    this.timer.start();
  }

  stop() {
    this.running = false;
    this.timer.stop();
  }

  setVolume(v) {
    if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.015);
  }

  tick() {
    if (!this.running) return;
    const horizon = this.ctx.currentTime + LOOKAHEAD;
    while (this.nextTime < horizon) this.scheduleBeat();
    if (this.events.length > 256) {
      // Trim history (also bounds memory when the tab is hidden and the UI isn't polling).
      this.events.splice(0, 200);
      this.cursor = Math.max(0, this.cursor - 200);
    }
  }

  scheduleBeat() {
    const s = this.s;
    const beats = s.beats;
    const idx = this.beatIdx % beats;
    const dur = 60 / s.bpm;
    const t = this.nextTime;

    const gap = s.gap.on ? s.gap : null;
    const cycle = gap ? gap.play + gap.mute : 0;
    const silent = !!gap && cycle > 0 && this.bar % cycle >= gap.play;
    const level = s.accents[idx] ?? 2;

    if (!silent) {
      if (level > 0) this.voice(t, level, false);
      const n = subCount(s.sub);
      for (let k = 1; k < n; k++) {
        const off = s.sub === "swing" ? (dur * 2) / 3 : (dur * k) / n;
        this.voice(t + off, 1, true);
      }
    }

    this.events.push({ time: t, dur, beat: idx, bar: this.bar, level, silent, total: this.beatTotal });
    this.beatTotal++;
    this.nextTime = t + dur;
    this.beatIdx++;

    if (idx === beats - 1) {
      this.bar++;
      const tr = s.trainer;
      if (tr.on) {
        this.barsSinceRamp++;
        if (this.barsSinceRamp >= tr.bars) {
          this.barsSinceRamp = 0;
          const next = Math.min(tr.max, s.bpm + tr.step);
          if (next !== s.bpm) {
            s.bpm = next;
            if (this.onBpm) this.onBpm(next);
          }
        }
      }
    }
  }

  // Events whose audible moment has arrived (latency-adjusted). Returns the newest, plus all newly due.
  poll() {
    const due = [];
    if (!this.ctx) return due;
    const now = this.ctx.currentTime - this.latency;
    while (this.cursor < this.events.length && this.events[this.cursor].time <= now) {
      due.push(this.events[this.cursor++]);
    }
    return due;
  }

  // Phase (0..1) through the current beat, for the pendulum.
  phase() {
    if (!this.ctx || this.cursor === 0) return null;
    const ev = this.events[this.cursor - 1];
    const now = this.ctx.currentTime - this.latency;
    return { ev, p: Math.min(1, Math.max(0, (now - ev.time) / ev.dur)) };
  }

  // ---- voices ----------------------------------------------------------

  preview(level = 3) {
    const ctx = this.ensureContext();
    if (ctx.state !== "running") ctx.resume();
    if (!this.running) this.master.gain.value = this.s.volume;
    this.voice(ctx.currentTime + 0.01, Math.max(1, level), false);
  }

  chime() {
    const ctx = this.ensureContext();
    if (ctx.state !== "running") ctx.resume();
    this.master.gain.value = this.s.volume;
    [659.25, 987.77, 1318.5].forEach((f, i) => {
      const t = ctx.currentTime + 0.02 + i * 0.16;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.5, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + 0.75);
    });
  }

  voice(t, level, isSub) {
    const amp = LEVEL_GAIN[level] * (isSub ? 0.55 : 1);
    if (amp <= 0) return;
    switch (this.s.sound) {
      case "beep":
        return this.vBeep(t, level, isSub, amp);
      case "tick":
        return this.vTick(t, level, isSub, amp);
      case "bell":
        return this.vBell(t, level, isSub, amp);
      case "kit":
        return this.vKit(t, level, isSub, amp);
      default:
        return this.vWood(t, level, isSub, amp);
    }
  }

  env(t, peak, decay, attack = 0.002) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    g.connect(this.master);
    return g;
  }

  vWood(t, level, isSub, amp) {
    const ctx = this.ctx;
    const f = isSub ? 1050 : [0, 920, 1250, 1750][level];
    const g = this.env(t, amp * 0.9, 0.055);
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(f * 1.25, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.012);
    o.connect(g);
    o.start(t);
    o.stop(t + 0.08);
    const g2 = this.env(t, amp * 0.35, 0.025);
    const o2 = ctx.createOscillator();
    o2.type = "triangle";
    o2.frequency.value = f * 2.4;
    o2.connect(g2);
    o2.start(t);
    o2.stop(t + 0.05);
  }

  vBeep(t, level, isSub, amp) {
    const f = isSub ? 700 : [0, 660, 880, 1320][level];
    const g = this.env(t, amp * 0.6, 0.07, 0.004);
    const o = this.ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = f;
    o.connect(g);
    o.start(t);
    o.stop(t + 0.1);
  }

  noiseBurst(t, { type, freq, q = 1, peak, decay }) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filt = this.ctx.createBiquadFilter();
    filt.type = type;
    filt.frequency.value = freq;
    filt.Q.value = q;
    const g = this.env(t, peak, decay, 0.001);
    src.connect(filt).connect(g);
    src.start(t, Math.random() * 0.5);
    src.stop(t + decay + 0.03);
  }

  vTick(t, level, isSub, amp) {
    const decay = isSub ? 0.025 : [0, 0.03, 0.045, 0.07][level];
    this.noiseBurst(t, { type: "highpass", freq: isSub ? 7500 : 6000, peak: amp * 0.9, decay });
    if (!isSub && level === 3) this.noiseBurst(t, { type: "bandpass", freq: 9500, q: 2, peak: amp * 0.5, decay: 0.09 });
  }

  vBell(t, level, isSub, amp) {
    const ctx = this.ctx;
    const base = isSub ? 800 : [0, 540, 620, 740][level];
    const g = this.env(t, amp * 0.35, isSub ? 0.1 : 0.22, 0.002);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = base * 1.6;
    bp.Q.value = 0.8;
    bp.connect(g);
    [1, 1.5, 2.76].forEach((m) => {
      const o = ctx.createOscillator();
      o.type = "square";
      o.frequency.value = base * m;
      o.connect(bp);
      o.start(t);
      o.stop(t + 0.3);
    });
  }

  vKit(t, level, isSub, amp) {
    const ctx = this.ctx;
    if (isSub || level === 1) {
      this.noiseBurst(t, { type: "highpass", freq: 7000, peak: amp * 0.7, decay: 0.035 });
    } else if (level === 3) {
      const g = this.env(t, amp * 1.3, 0.2, 0.002);
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(170, t);
      o.frequency.exponentialRampToValueAtTime(48, t + 0.14);
      o.connect(g);
      o.start(t);
      o.stop(t + 0.25);
      this.noiseBurst(t, { type: "lowpass", freq: 2500, peak: amp * 0.25, decay: 0.02 });
    } else {
      this.noiseBurst(t, { type: "bandpass", freq: 1900, q: 0.9, peak: amp * 0.8, decay: 0.12 });
      const g = this.env(t, amp * 0.35, 0.09, 0.002);
      const o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.value = 200;
      o.connect(g);
      o.start(t);
      o.stop(t + 0.12);
    }
  }
}
