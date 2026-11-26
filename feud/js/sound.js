(function () {
  "use strict";

  const MUTE_KEY = "feud:muted";
  let ctx = null;
  let master = null;
  let muted = localStorage.getItem(MUTE_KEY) === "1";

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.8;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
  }

  function ready() {
    return ctx && ctx.state === "running" && !muted;
  }

  function tone({ freq, type = "sine", start = 0, dur = 0.5, gain = 0.3, attack = 0.005, endFreq = null, filter = null }) {
    const t0 = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let node = osc;
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = filter;
      osc.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  const sounds = {
    ding() {
      tone({ freq: 1318.5, dur: 1.4, gain: 0.32 });
      tone({ freq: 2637, dur: 0.9, gain: 0.08 });
      tone({ freq: 1975.5, start: 0.12, dur: 1.5, gain: 0.26 });
      tone({ freq: 3951, start: 0.12, dur: 0.7, gain: 0.05 });
    },
    buzz() {
      tone({ freq: 110, type: "sawtooth", dur: 0.85, gain: 0.35, attack: 0.01, filter: 1400 });
      tone({ freq: 116.5, type: "square", dur: 0.85, gain: 0.22, attack: 0.01, filter: 1100 });
      tone({ freq: 55, type: "sawtooth", dur: 0.85, gain: 0.2, attack: 0.01, filter: 600 });
    },
    fanfare() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => tone({ freq: f, type: "triangle", start: i * 0.11, dur: 0.35, gain: 0.25 }));
      [1046.5, 1318.5, 1568].forEach((f) => tone({ freq: f, type: "triangle", start: 0.48, dur: 1.2, gain: 0.16 }));
      tone({ freq: 261.6, type: "sawtooth", start: 0.48, dur: 1.2, gain: 0.08, filter: 1200 });
    },
    intro() {
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
        tone({ freq: f, type: "square", start: i * 0.07, dur: 0.22, gain: 0.08, filter: 2600 })
      );
      tone({ freq: 200, type: "sawtooth", dur: 0.5, gain: 0.06, endFreq: 1600, filter: 3000 });
    },
    whoosh() {
      tone({ freq: 300, type: "sawtooth", dur: 0.35, gain: 0.07, endFreq: 1200, filter: 2200 });
    },
    tick() {
      tone({ freq: 1600, type: "square", dur: 0.06, gain: 0.08, filter: 4000 });
    },
    timeUp() {
      tone({ freq: 880, type: "square", dur: 0.25, gain: 0.15, filter: 3000 });
      tone({ freq: 660, type: "square", start: 0.28, dur: 0.6, gain: 0.15, filter: 3000 });
    },
  };

  function play(name) {
    if (!ready() || !sounds[name]) return;
    sounds[name]();
  }

  function setMuted(value) {
    muted = value;
    localStorage.setItem(MUTE_KEY, value ? "1" : "0");
    if (master) master.gain.value = value ? 0 : 0.8;
  }

  window.FeudSound = {
    unlock,
    play,
    setMuted,
    isMuted: () => muted,
    isUnlocked: () => !!ctx && ctx.state === "running",
  };
})();
