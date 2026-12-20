import { Engine, SOUNDS, subCount } from "./engine.js";
import {
  BPM_MAX,
  BPM_MIN,
  MAX_BEATS,
  PRESETS,
  PULSES,
  SUBS,
  defaults,
  fromQuery,
  load,
  matchPreset,
  sanitize,
  save,
  tempoName,
  toQuery,
} from "./state.js";

const $ = (id) => document.getElementById(id);
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

// ---- state -------------------------------------------------------------

const stored = load();
const state = fromQuery(location.search, stored || defaults()) || stored || defaults();
const engine = new Engine(state);

let running = false;
let startBpm = state.bpm; // restored after a speed-trainer session
let sessionStart = 0; // performance.now() at start
let wakeLock = null;
let lastBeatTotal = -1;
let timerEnded = false;

// ---- element refs ------------------------------------------------------

const el = {
  body: document.body,
  flash: $("flash"),
  bpm: $("bpm"),
  range: $("bpm-range"),
  name: $("tempo-name"),
  pulseSym: $("pulse-sym"),
  pads: $("pads"),
  status: $("status"),
  toggle: $("toggle"),
  toggleLabel: $("toggle-label"),
  tap: $("tap"),
  tapCount: $("tap-count"),
  presets: $("presets"),
  pulses: $("pulses"),
  beatsOut: $("beats-out"),
  subs: $("subs"),
  subHint: $("sub-hint"),
  sounds: $("sounds"),
  volume: $("volume"),
  volumeOut: $("volume-out"),
  flashToggle: $("flash-toggle"),
  rod: $("rod"),
  weight: $("weight"),
  share: $("share"),
  shareLabel: $("share-label"),
};

// ---- pendulum geometry -------------------------------------------------

const PIVOT_Y = 300;
const MAX_SWING = 26; // degrees each side
const weightY = (bpm) => {
  const t = clamp((bpm - BPM_MIN) / (BPM_MAX - BPM_MIN), 0, 1);
  return PIVOT_Y - (232 - t * 170); // slow = high on the rod, fast = low
};

function buildScale() {
  const g = $("scale");
  const marks = [40, 60, 80, 100, 120, 140, 160, 180, 200, 240, 280];
  const ns = "http://www.w3.org/2000/svg";
  marks.forEach((bpm) => {
    const y = weightY(bpm);
    const l = document.createElementNS(ns, "line");
    l.setAttribute("x1", "134");
    l.setAttribute("x2", "142");
    l.setAttribute("y1", y);
    l.setAttribute("y2", y);
    l.setAttribute("class", "tick");
    g.appendChild(l);
    const major = bpm % 40 === 0;
    if (major) {
      const t = document.createElementNS(ns, "text");
      t.setAttribute("x", "126");
      t.setAttribute("y", y + 3.5);
      t.setAttribute("text-anchor", "end");
      t.setAttribute("class", "tick-label");
      t.textContent = bpm;
      g.appendChild(t);
    }
  });
}

// ---- render: static controls ------------------------------------------

function buildStatic() {
  buildScale();

  el.presets.innerHTML = "";
  PRESETS.forEach((p) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.dataset.id = p.id;
    b.textContent = p.id;
    b.addEventListener("click", () => applyPreset(p));
    el.presets.appendChild(b);
  });
  const custom = document.createElement("span");
  custom.className = "chip chip-custom";
  custom.id = "chip-custom";
  custom.textContent = "Custom";
  el.presets.appendChild(custom);

  el.pulses.innerHTML = "";
  Object.entries(PULSES).forEach(([id, p]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.id = id;
    b.title = p.name;
    b.setAttribute("aria-label", p.name);
    b.textContent = p.label;
    b.addEventListener("click", () => {
      state.pulse = id;
      changed();
    });
    el.pulses.appendChild(b);
  });

  el.subs.innerHTML = "";
  SUBS.forEach((s) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.id = String(s.id);
    b.textContent = s.label;
    b.addEventListener("click", () => {
      state.sub = s.id;
      changed();
    });
    el.subs.appendChild(b);
  });

  el.sounds.innerHTML = "";
  SOUNDS.forEach((s) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.id = s.id;
    b.textContent = s.label;
    b.addEventListener("click", () => {
      state.sound = s.id;
      changed();
      engine.preview(3);
    });
    el.sounds.appendChild(b);
  });
}

// ---- render: state -> UI ----------------------------------------------

let padsKey = "";
function renderPads() {
  const key = state.beats + ":" + state.accents.join("");
  if (key === padsKey && el.pads.children.length === state.beats) return;
  padsKey = key;
  const cols = state.beats > 8 ? Math.ceil(state.beats / 2) : state.beats;
  el.pads.style.setProperty("--cols", cols);
  el.pads.classList.toggle("dense", state.beats > 8);
  const prevActive = [...el.pads.children].findIndex((c) => c.classList.contains("on"));
  el.pads.innerHTML = "";
  const names = ["silent", "soft", "medium", "strong"];
  state.accents.forEach((lvl, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "pad";
    b.dataset.level = lvl;
    b.setAttribute("aria-label", `Beat ${i + 1}: ${names[lvl]}`);
    b.innerHTML = `<span class="pad-blocks" aria-hidden="true"><i></i><i></i><i></i></span><span class="pad-num">${i + 1}</span>`;
    b.addEventListener("click", () => {
      state.accents[i] = (state.accents[i] + 3) % 4; // 3 -> 2 -> 1 -> 0 -> 3
      changed();
      engine.preview(state.accents[i] || 1);
    });
    if (i === prevActive && running) b.classList.add("on");
    el.pads.appendChild(b);
  });
}

function render() {
  const bpm = state.bpm;
  if (document.activeElement !== el.bpm) el.bpm.value = bpm;
  el.range.value = bpm;
  el.name.textContent = tempoName(bpm);
  el.pulseSym.textContent = PULSES[state.pulse].label;
  el.weight.style.transform = `translateY(${weightY(bpm)}px)`;

  renderPads();

  const pre = matchPreset(state);
  [...el.presets.querySelectorAll(".chip[data-id]")].forEach((c) => {
    c.setAttribute("aria-pressed", String(!!pre && pre.id === c.dataset.id));
  });
  $("chip-custom").classList.toggle("active", !pre);
  el.beatsOut.textContent = state.beats;
  $("beats-down").disabled = state.beats <= 1;
  $("beats-up").disabled = state.beats >= MAX_BEATS;
  [...el.pulses.children].forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === state.pulse)));
  [...el.subs.children].forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === String(state.sub))));
  const sub = SUBS.find((s) => s.id === state.sub);
  el.subHint.textContent = sub ? `${sub.hint}${subCount(state.sub) > 1 ? " \u00B7 softer clicks between beats" : ""}` : "";
  [...el.sounds.children].forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === state.sound)));

  el.volume.value = Math.round(state.volume * 100);
  el.volumeOut.textContent = Math.round(state.volume * 100);
  el.flashToggle.checked = state.flash;

  syncTool("trainer", state.trainer, ["step", "bars", "max"]);
  syncTool("gap", state.gap, ["play", "mute"]);
  syncTool("timer", state.timer, ["min"]);

  if (running) {
    document.title = `${bpm} BPM \u00B7 Metronome`;
  } else {
    document.title = "Metronome";
  }
}

function syncTool(name, obj, fields) {
  const on = $(`${name}-on`);
  on.checked = obj.on;
  $(`tool-${name}`).classList.toggle("is-on", obj.on);
  fields.forEach((f) => {
    const input = $(`${name}-${f}`);
    if (document.activeElement !== input) input.value = obj[f];
  });
}

let saveTimer = 0;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    save(state);
    try {
      history.replaceState(null, "", "?" + toQuery(state));
    } catch {
      /* file:// or sandbox: ignore */
    }
  }, 250);
}

function changed() {
  if (!running) el.status.textContent = "Ready";
  render();
  persist();
}

// ---- tempo -------------------------------------------------------------

function setBpm(v, { fromUser = true } = {}) {
  const n = clamp(Math.round(Number(v)) || state.bpm, BPM_MIN, BPM_MAX);
  state.bpm = n;
  if (fromUser) startBpm = n;
  changed();
}

function nudge(delta) {
  setBpm(state.bpm + delta);
}

function holdRepeat(btn, delta) {
  let t1 = 0;
  let t2 = 0;
  const stop = () => {
    clearTimeout(t1);
    clearInterval(t2);
  };
  btn.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    nudge(delta);
    let step = 0;
    t1 = setTimeout(() => {
      t2 = setInterval(() => {
        step++;
        nudge(step > 12 ? delta * 5 : delta);
      }, 70);
    }, 380);
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => btn.addEventListener(ev, stop));
  btn.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      nudge(delta);
    }
  });
}

// tap tempo
let taps = [];
let tapReset = 0;
function tap() {
  const now = performance.now();
  if (taps.length && now - taps[taps.length - 1] > 2200) taps = [];
  taps.push(now);
  if (taps.length > 8) taps.shift();
  clearTimeout(tapReset);
  tapReset = setTimeout(() => {
    taps = [];
    el.tapCount.textContent = "tempo";
  }, 2300);
  el.tap.classList.remove("hit");
  void el.tap.offsetWidth;
  el.tap.classList.add("hit");
  if (taps.length >= 2) {
    const intervals = [];
    for (let i = 1; i < taps.length; i++) intervals.push(taps[i] - taps[i - 1]);
    const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    setBpm(60000 / avg);
    el.tapCount.textContent = `${taps.length} taps`;
  } else {
    el.tapCount.textContent = "again\u2026";
  }
}

// ---- presets / beats ---------------------------------------------------

function applyPreset(p) {
  state.beats = p.beats;
  state.pulse = p.pulse;
  state.accents = p.accents.slice();
  state.sub = p.sub;
  changed();
}

function setBeats(n) {
  n = clamp(n, 1, MAX_BEATS);
  const acc = state.accents.slice(0, n);
  while (acc.length < n) acc.push(2);
  state.beats = n;
  state.accents = acc;
  changed();
}

// ---- transport ---------------------------------------------------------

async function start() {
  if (running) return;
  startBpm = state.bpm;
  timerEnded = false;
  lastBeatTotal = -1;
  try {
    await engine.start();
  } catch (err) {
    el.status.textContent = "Couldn\u2019t start audio. Tap Start again.";
    return;
  }
  running = true;
  sessionStart = performance.now();
  el.body.dataset.state = "running";
  el.toggle.setAttribute("aria-pressed", "true");
  el.toggleLabel.textContent = "Stop";
  el.rod.classList.remove("settle");
  acquireWakeLock();
  render();
  clearInterval(timerWatch);
  timerWatch = setInterval(watchTimer, 300);
  requestAnimationFrame(frame);
}

function stop({ chime = false } = {}) {
  if (!running) return;
  running = false;
  engine.stop();
  el.body.dataset.state = "idle";
  el.toggle.setAttribute("aria-pressed", "false");
  el.toggleLabel.textContent = "Start";
  [...el.pads.children].forEach((p) => p.classList.remove("on"));
  el.pads.classList.remove("silent-bar");
  el.rod.classList.add("settle");
  el.rod.style.setProperty("--a", "0deg");
  releaseWakeLock();
  clearInterval(timerWatch);

  let msg = chime ? "Session complete" : "Stopped";
  if (state.trainer.on && state.bpm !== startBpm) {
    msg += ` \u00B7 back to ${startBpm} BPM`;
    state.bpm = startBpm;
    changed();
  } else {
    render();
  }
  el.status.textContent = msg;
  if (chime) engine.chime();
}

function toggle() {
  running ? stop() : start();
}

async function acquireWakeLock() {
  try {
    if ("wakeLock" in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", () => {
        wakeLock = null;
      });
    }
  } catch {
    /* not available or denied */
  }
}
function releaseWakeLock() {
  if (wakeLock) wakeLock.release().catch(() => {});
  wakeLock = null;
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && running) acquireWakeLock();
});

engine.onBpm = () => {
  // Speed trainer bumped the tempo (called from the scheduler).
  render();
  persist();
};

// The session timer is checked on its own clock so it still ends when the tab is hidden.
let timerWatch = 0;
function watchTimer() {
  if (!running || !state.timer.on || timerEnded) return;
  if (performance.now() - sessionStart >= state.timer.min * 60000) {
    timerEnded = true;
    stop({ chime: true });
  }
}

// ---- animation loop ----------------------------------------------------

const fmt = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

let flashTimer = 0;
function pulseFlash(level) {
  const f = el.flash;
  f.style.opacity = level === 3 ? "0.55" : level === 2 ? "0.3" : "0.16";
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => (f.style.opacity = "0"), 70);
}

function frame() {
  if (!running) return;

  // beats that just became audible
  const due = engine.poll();
  for (const ev of due) {
    const pads = el.pads.children;
    for (let i = 0; i < pads.length; i++) pads[i].classList.toggle("on", i === ev.beat);
    el.pads.classList.toggle("silent-bar", ev.silent);
    lastBeatTotal = ev.total;
    if (state.flash && !ev.silent && ev.level > 0) pulseFlash(ev.level);
    el.status.dataset.bar = ev.bar + 1;
  }

  // pendulum
  const ph = engine.phase();
  if (ph) {
    const side = ph.ev.total % 2 === 0 ? 1 : -1;
    const a = side * MAX_SWING * Math.cos(Math.PI * ph.p);
    el.rod.style.setProperty("--a", a.toFixed(2) + "deg");
  }

  // status line
  const elapsed = performance.now() - sessionStart;
  const bar = el.status.dataset.bar || 1;
  let line = `Bar ${bar} \u00B7 ${fmt(elapsed)}`;
  if (state.gap.on && el.pads.classList.contains("silent-bar")) line = `Silent bar \u00B7 keep time \u00B7 ${fmt(elapsed)}`;
  if (state.timer.on) {
    const left = state.timer.min * 60000 - elapsed;
    line += ` \u00B7 ${fmt(left + 999)} left`;
  }
  if (el.status.textContent !== line) el.status.textContent = line;

  requestAnimationFrame(frame);
}

// ---- wiring ------------------------------------------------------------

function bind() {
  el.toggle.addEventListener("click", toggle);
  el.tap.addEventListener("click", tap);

  holdRepeat($("bpm-down"), -1);
  holdRepeat($("bpm-up"), 1);

  el.range.addEventListener("input", () => setBpm(el.range.value));
  el.bpm.addEventListener("input", () => {
    const v = Number(el.bpm.value);
    if (v >= BPM_MIN && v <= BPM_MAX) setBpm(v);
  });
  el.bpm.addEventListener("blur", () => {
    setBpm(el.bpm.value);
    el.bpm.value = state.bpm;
  });
  el.bpm.addEventListener("keydown", (e) => {
    if (e.key === "Enter") el.bpm.blur();
  });
  el.bpm.addEventListener("focus", () => el.bpm.select());

  $("beats-down").addEventListener("click", () => setBeats(state.beats - 1));
  $("beats-up").addEventListener("click", () => setBeats(state.beats + 1));

  el.volume.addEventListener("input", () => {
    state.volume = Number(el.volume.value) / 100;
    engine.setVolume(state.volume);
    changed();
  });
  el.volume.addEventListener("change", () => engine.preview(3));
  el.flashToggle.addEventListener("change", () => {
    state.flash = el.flashToggle.checked;
    changed();
  });

  // practice tools
  const tool = (name, obj, fields) => {
    $(`${name}-on`).addEventListener("change", (e) => {
      obj.on = e.target.checked;
      changed();
    });
    fields.forEach((f) => {
      const input = $(`${name}-${f}`);
      const commit = () => {
        const clean = sanitize({ ...state, [name]: { ...obj, [f]: input.value } })[name];
        Object.assign(obj, clean);
        changed();
      };
      input.addEventListener("input", () => {
        if (input.value !== "") commit();
      });
      input.addEventListener("blur", () => {
        commit();
        input.value = obj[f];
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") input.blur();
      });
    });
  };
  tool("trainer", state.trainer, ["step", "bars", "max"]);
  tool("gap", state.gap, ["play", "mute"]);
  tool("timer", state.timer, ["min"]);

  // share
  el.share.addEventListener("click", async () => {
    const url = `${location.origin}${location.pathname}?${toQuery(state)}`;
    let ok = false;
    try {
      await navigator.clipboard.writeText(url);
      ok = true;
    } catch {
      /* fall through */
    }
    el.shareLabel.textContent = ok ? "Link copied" : "Copy from address bar";
    if (!ok) {
      try {
        history.replaceState(null, "", "?" + toQuery(state));
      } catch {
        /* ignore */
      }
    }
    setTimeout(() => (el.shareLabel.textContent = "Share"), 1800);
  });

  // keyboard
  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target.tagName || "").toLowerCase();
    const typing = tag === "input" && e.target.type !== "range" && e.target.type !== "checkbox";
    if (typing || tag === "select" || tag === "textarea") return;
    const big = e.shiftKey;
    switch (e.key) {
      case " ":
        if (tag === "button" || tag === "summary" || tag === "input") return;
        e.preventDefault();
        toggle();
        break;
      case "t":
      case "T":
        tap();
        break;
      case "ArrowLeft":
        if (tag === "input") return;
        e.preventDefault();
        nudge(big ? -10 : -1);
        break;
      case "ArrowRight":
        if (tag === "input") return;
        e.preventDefault();
        nudge(big ? 10 : 1);
        break;
      case "ArrowUp":
        if (tag === "input") return;
        e.preventDefault();
        nudge(big ? 10 : 5);
        break;
      case "ArrowDown":
        if (tag === "input") return;
        e.preventDefault();
        nudge(big ? -10 : -5);
        break;
      default:
    }
  });
}

buildStatic();
bind();
render();
el.rod.classList.add("settle");
