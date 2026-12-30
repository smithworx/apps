// Synthesized 8-bit arcade sound effects using Web Audio API (no external audio files)

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone({
    type = 'square',
    freq = 440,
    endFreq = null,
    duration = 0.1,
    volume = 0.11,
    delay = 0,
  }) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  function noise({ duration = 0.12, volume = 0.12, delay = 0, lowpass = 1200 }) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + delay;
    const len = Math.max(1, Math.floor(c.sampleRate * duration));
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = c.createBufferSource();
    src.buffer = buffer;

    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(lowpass, now);

    const gain = c.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  const handlers = {
    jump() {
      tone({ type: 'square', freq: 210, endFreq: 560, duration: 0.12, volume: 0.09 });
    },
    bump() {
      tone({ type: 'triangle', freq: 160, endFreq: 68, duration: 0.08, volume: 0.15 });
    },
    flip() {
      tone({ type: 'square', freq: 260, endFreq: 620, duration: 0.09, volume: 0.09 });
      tone({ type: 'square', freq: 520, endFreq: 780, duration: 0.08, delay: 0.05, volume: 0.08 });
    },
    unflip() {
      tone({ type: 'square', freq: 380, endFreq: 210, duration: 0.1, volume: 0.07 });
    },
    grab() {
      tone({ type: 'square', freq: 340, endFreq: 480, duration: 0.06, volume: 0.08 });
    },
    kick() {
      tone({ type: 'square', freq: 190, endFreq: 520, duration: 0.09, volume: 0.11 });
      noise({ duration: 0.06, volume: 0.08, lowpass: 1800 });
    },
    coin() {
      tone({ type: 'square', freq: 987.77, duration: 0.065, volume: 0.1 }); // B5
      tone({ type: 'square', freq: 1318.51, duration: 0.19, delay: 0.065, volume: 0.1 }); // E6
    },
    pow() {
      noise({ duration: 0.28, volume: 0.18, lowpass: 650 });
      tone({ type: 'sawtooth', freq: 180, endFreq: 42, duration: 0.28, volume: 0.14 });
      tone({ type: 'square', freq: 440, endFreq: 110, duration: 0.18, delay: 0.04, volume: 0.08 });
    },
    powRegen() {
      tone({ type: 'square', freq: 440, duration: 0.07, volume: 0.08 });
      tone({ type: 'square', freq: 659, duration: 0.09, delay: 0.07, volume: 0.08 });
    },
    stomp() {
      tone({ type: 'square', freq: 320, endFreq: 140, duration: 0.09, volume: 0.12 });
      tone({ type: 'square', freq: 480, endFreq: 680, duration: 0.09, delay: 0.06, volume: 0.08 });
    },
    stompShell() {
      tone({ type: 'triangle', freq: 420, endFreq: 180, duration: 0.09, volume: 0.13 });
    },
    bumpPlayer() {
      tone({ type: 'square', freq: 240, endFreq: 480, duration: 0.09, volume: 0.11 });
    },
    shellHitEnemy(ev) {
      const pitch = Math.min(1100, 440 + (ev.combo || 1) * 110);
      tone({ type: 'square', freq: pitch, endFreq: pitch * 1.45, duration: 0.1, volume: 0.1 });
    },
    shellClash() {
      noise({ duration: 0.14, volume: 0.13, lowpass: 2400 });
      tone({ type: 'square', freq: 680, endFreq: 220, duration: 0.15, volume: 0.1 });
    },
    pipeWarp(ev) {
      if (ev.isShell) {
        tone({ type: 'square', freq: 520, endFreq: 240, duration: 0.11, volume: 0.07 });
      }
    },
    ko() {
      noise({ duration: 0.18, volume: 0.14, lowpass: 900 });
      const notes = [523, 466, 392, 311, 233];
      notes.forEach((f, idx) => {
        tone({ type: 'square', freq: f, duration: 0.085, delay: idx * 0.065, volume: 0.11 });
      });
    },
    respawn() {
      tone({ type: 'triangle', freq: 330, duration: 0.06, volume: 0.09 });
      tone({ type: 'triangle', freq: 494, duration: 0.08, delay: 0.06, volume: 0.09 });
    },
    countdown() {
      tone({ type: 'square', freq: 440, duration: 0.08, volume: 0.09 });
    },
    go() {
      tone({ type: 'square', freq: 660, duration: 0.08, volume: 0.1 });
      tone({ type: 'square', freq: 880, duration: 0.12, delay: 0.07, volume: 0.1 });
    },
    shrink() {
      tone({ type: 'square', freq: 360, endFreq: 140, duration: 0.16, volume: 0.1 });
    },
    mushroom() {
      tone({ type: 'square', freq: 392, duration: 0.07, volume: 0.09 });
      tone({ type: 'square', freq: 523, duration: 0.07, delay: 0.06, volume: 0.09 });
      tone({ type: 'square', freq: 659, duration: 0.1, delay: 0.12, volume: 0.1 });
    },
    turtleBump() {
      tone({ type: 'square', freq: 180, endFreq: 90, duration: 0.1, volume: 0.1 });
    },
    start() {
      const notes = [392, 523.25, 659.25, 783.99];
      notes.forEach((f, idx) => {
        tone({ type: 'square', freq: f, duration: 0.09, delay: idx * 0.075, volume: 0.1 });
      });
    },
    gameover() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      const times = [0, 0.09, 0.18, 0.28, 0.42, 0.52];
      const durs = [0.08, 0.08, 0.09, 0.13, 0.09, 0.34];
      notes.forEach((f, idx) => {
        tone({ type: 'square', freq: f, duration: durs[idx], delay: times[idx], volume: 0.11 });
      });
    },
  };

  return {
    unlock() {
      ensureContext();
    },
    setMuted(next) {
      muted = Boolean(next);
    },
    isMuted() {
      return muted;
    },
    play(type, payload = {}) {
      if (muted) return;
      const fn = handlers[type];
      if (fn) fn(payload);
    },
    playEvents(events) {
      if (muted || !events || events.length === 0) return;
      for (const ev of events) {
        const fn = handlers[ev.type];
        if (fn) fn(ev);
      }
    },
  };
}
