import { detectPitch, frequencyToNote, guessTargetString } from "./pitch.js";
import { INSTRUMENTS } from "./instruments.js";

const IN_TUNE_CENTS = 5;
const SMOOTHING = 0.28;

const els = {
  micToggle: document.getElementById("mic-toggle"),
  micLabel: document.getElementById("mic-label"),
  micToggleWrap: document.querySelector(".mic-toggle"),
  note: document.getElementById("note"),
  octave: document.getElementById("octave"),
  cents: document.getElementById("cents"),
  direction: document.getElementById("direction"),
  needle: document.getElementById("needle"),
  dial: document.getElementById("dial"),
  hz: document.getElementById("hz"),
  stringHint: document.getElementById("string-hint"),
  instrumentTabs: document.getElementById("instrument-tabs"),
  stringRow: document.getElementById("string-row"),
  wave: document.getElementById("wave"),
  allTunedBanner: document.getElementById("all-tuned-banner"),
};

let listening = false;
let starting = false;

let audioContext = null;
let toneContext = null;
let analyser = null;
let mediaStream = null;
let rafId = null;
let instrumentId = "guitar";
let lockedStringId = null;
let autoGuessId = null;
let smoothCents = 0;
let lastHeard = 0;
let ignoreMicUntil = 0;
let activeToneNodes = [];
let inTune = false;
let celebratedForId = null;
let celebrateTimer = null;
let tunedStringIds = new Set();
let allTunedCelebrated = false;
let allTunedTimer = null;

const ALL_TUNED_MS = 7000;

function currentInstrument() {
  return INSTRUMENTS[instrumentId];
}

async function ensureToneContext() {
  if (!toneContext || toneContext.state === "closed") {
    toneContext = new AudioContext();
  }
  if (toneContext.state === "suspended") {
    await toneContext.resume();
  }
  return toneContext;
}

function stopTone() {
  for (const node of activeToneNodes) {
    try {
      node.stop();
    } catch {
      /* already stopped */
    }
  }
  activeToneNodes = [];
}

async function playReferenceTone(hz) {
  const ctx = await ensureToneContext();
  stopTone();

  const now = ctx.currentTime;
  const duration = 1.15;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(0.22, now + 0.02);
  master.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  master.connect(ctx.destination);

  // Soft plucked timbre: fundamental + quiet harmonics
  const partials = [
    { type: "triangle", mult: 1, gain: 1 },
    { type: "sine", mult: 2, gain: 0.28 },
    { type: "sine", mult: 3, gain: 0.12 },
  ];

  for (const partial of partials) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = partial.type;
    osc.frequency.setValueAtTime(hz * partial.mult, now);
    gain.gain.setValueAtTime(partial.gain, now);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.05);
    activeToneNodes.push(osc);
  }

  // Don't let speaker bleed confuse the tuner while the tone rings
  ignoreMicUntil = performance.now() + duration * 1000;
}

async function playCelebrateChime(hz) {
  const ctx = await ensureToneContext();
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(0.16, now + 0.015);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
  master.connect(ctx.destination);

  // Bright little “ding” — target + major third
  for (const [mult, when, gain] of [
    [1, 0, 1],
    [1.25, 0.07, 0.7],
  ]) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(hz * mult, now + when);
    g.gain.setValueAtTime(gain, now + when);
    osc.connect(g);
    g.connect(master);
    osc.start(now + when);
    osc.stop(now + when + 0.45);
  }

  ignoreMicUntil = Math.max(ignoreMicUntil, performance.now() + 280);
}

function triggerCelebrate(match) {
  if (celebratedForId === match.id) return;
  celebratedForId = match.id;

  els.dial.classList.remove("is-celebrating");
  // Restart CSS animation
  void els.dial.offsetWidth;
  els.dial.classList.add("is-celebrating");

  playCelebrateChime(match.hz);

  if (celebrateTimer) clearTimeout(celebrateTimer);
  celebrateTimer = setTimeout(() => {
    els.dial.classList.remove("is-celebrating");
  }, 900);

  markStringTuned(match);
}

function markStringTuned(match) {
  const instrument = currentInstrument();
  if (!instrument.strings || match.mode === "chromatic") return;

  const before = tunedStringIds.size;
  tunedStringIds.add(match.id);
  updateTunedProgress();

  if (tunedStringIds.size !== before) {
    for (const btn of els.stringRow.querySelectorAll(".string-btn")) {
      btn.classList.toggle("is-tuned", tunedStringIds.has(btn.dataset.id));
    }
  }

  if (
    !allTunedCelebrated &&
    instrument.strings.every((s) => tunedStringIds.has(s.id))
  ) {
    triggerAllTuned(instrument);
  }
}

function updateTunedProgress() {
  const instrument = currentInstrument();
  if (!instrument.strings) return;

  const done = tunedStringIds.size;
  const total = instrument.strings.length;
  const base = lockedStringId
    ? "Locked · tap again for auto-tune · tap plays the note"
    : "Auto-tune on · guesses your string · tap to lock & hear";

  if (done === 0) {
    els.stringHint.textContent = base;
  } else if (done >= total) {
    els.stringHint.textContent = `All ${total} strings tuned`;
  } else {
    els.stringHint.textContent = `${done} of ${total} tuned · ${base}`;
  }
}

async function playAllTunedFanfare() {
  const instrument = currentInstrument();
  if (!instrument.strings?.length) return;

  const ctx = await ensureToneContext();
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
  master.connect(ctx.destination);

  // Ascending open-string arpeggio (subset if many strings)
  const notes = instrument.strings.slice(0, 6);
  notes.forEach((string, i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const t = now + i * 0.09;
    osc.type = "triangle";
    osc.frequency.setValueAtTime(string.hz, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.9, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + 0.6);
  });

  ignoreMicUntil = Math.max(ignoreMicUntil, performance.now() + 900);
}

function clearTunedCheckmarks() {
  tunedStringIds = new Set();
  allTunedCelebrated = false;
  for (const btn of els.stringRow.querySelectorAll(".string-btn")) {
    btn.classList.remove("is-tuned");
  }
  updateTunedProgress();
}

function triggerAllTuned(instrument) {
  allTunedCelebrated = true;
  document.body.classList.add("is-all-tuned");
  els.allTunedBanner.hidden = false;
  els.allTunedBanner.textContent = `${instrument.label} · all strings in tune`;
  playAllTunedFanfare();
  updateTunedProgress();

  if (allTunedTimer) clearTimeout(allTunedTimer);
  allTunedTimer = setTimeout(() => {
    document.body.classList.remove("is-all-tuned");
    // Clear checkmarks as the wash fades out
    clearTunedCheckmarks();
    setTimeout(() => {
      if (!document.body.classList.contains("is-all-tuned")) {
        els.allTunedBanner.hidden = true;
      }
    }, 1100);
  }, ALL_TUNED_MS);
}

function resetTunedProgress() {
  tunedStringIds = new Set();
  allTunedCelebrated = false;
  if (allTunedTimer) {
    clearTimeout(allTunedTimer);
    allTunedTimer = null;
  }
  document.body.classList.remove("is-all-tuned");
  els.allTunedBanner.hidden = true;
}

function clearCelebrate() {
  celebratedForId = null;
  inTune = false;
  els.dial.classList.remove("is-celebrating");
  if (celebrateTimer) {
    clearTimeout(celebrateTimer);
    celebrateTimer = null;
  }
}

function renderInstrumentTabs() {
  els.instrumentTabs.innerHTML = "";
  for (const instrument of Object.values(INSTRUMENTS)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "instrument-tab" + (instrument.id === instrumentId ? " is-active" : "");
    btn.dataset.id = instrument.id;
    btn.innerHTML = `<span>${instrument.label}</span><small>${instrument.subtitle}</small>`;
    btn.addEventListener("click", () => {
      instrumentId = instrument.id;
      lockedStringId = null;
      autoGuessId = null;
      resetTunedProgress();
      renderInstrumentTabs();
      renderStrings();
      resetDisplay();
    });
    els.instrumentTabs.appendChild(btn);
  }
}

function renderStrings() {
  const instrument = currentInstrument();
  els.stringRow.innerHTML = "";

  if (!instrument.strings) {
    els.stringRow.hidden = true;
    els.stringHint.textContent = "Play any note";
    return;
  }

  els.stringRow.hidden = false;
  updateTunedProgress();

  for (const string of instrument.strings) {
    const btn = document.createElement("button");
    const isLocked = lockedStringId === string.id;
    const isGuessed = !lockedStringId && autoGuessId === string.id;
    const isTuned = tunedStringIds.has(string.id);
    btn.type = "button";
    btn.className =
      "string-btn" +
      (isLocked ? " is-locked" : "") +
      (isGuessed ? " is-heard" : "") +
      (isTuned ? " is-tuned" : "");
    btn.dataset.id = string.id;
    btn.setAttribute("aria-label", `Play ${string.label}, ${string.detail}`);
    btn.innerHTML = `<strong>${string.label}</strong><span>${string.detail}</span>`;
    btn.addEventListener("click", () => {
      playReferenceTone(string.hz);
      lockedStringId = lockedStringId === string.id ? null : string.id;
      autoGuessId = lockedStringId;
      renderStrings();
      resetDisplay();
    });
    els.stringRow.appendChild(btn);
  }
}

function resetDisplay() {
  els.note.textContent = "—";
  els.octave.textContent = "";
  els.cents.textContent = "0";
  els.direction.textContent = "Waiting for sound";
  els.hz.textContent = "— Hz";
  els.needle.style.setProperty("--cents", "0");
  els.dial.dataset.state = "idle";
  document.body.dataset.tune = "idle";
  smoothCents = 0;
  if (!lockedStringId) autoGuessId = null;
  clearCelebrate();
  clearStringHighlights();
}

function clearStringHighlights() {
  for (const btn of els.stringRow.querySelectorAll(".string-btn")) {
    if (!lockedStringId) btn.classList.remove("is-heard");
  }
}

function setListeningUi(active, { blocked = false } = {}) {
  listening = active;
  els.micToggle.checked = active;
  els.micLabel.textContent = blocked ? "Blocked" : active ? "On" : "Off";
  els.micToggleWrap.classList.toggle("is-blocked", blocked);
  els.micToggle.setAttribute("aria-checked", active ? "true" : "false");
}

async function startListening({ fromUser = false } = {}) {
  if (listening || starting) return true;
  if (!navigator.mediaDevices?.getUserMedia) {
    setListeningUi(false, { blocked: true });
    els.direction.textContent = "Microphone not supported in this browser.";
    return false;
  }

  starting = true;
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
  } catch (err) {
    starting = false;
    setListeningUi(false, { blocked: true });
    els.direction.textContent = fromUser
      ? "Allow microphone access, then turn the mic on."
      : "Tap the mic switch to enable listening.";
    console.error(err);
    return false;
  }

  audioContext = new AudioContext();
  if (audioContext.state === "suspended") {
    try {
      await audioContext.resume();
    } catch {
      /* some browsers need a later gesture */
    }
  }

  const source = audioContext.createMediaStreamSource(mediaStream);
  analyser = audioContext.createAnalyser();
  analyser.fftSize = 2048;
  source.connect(analyser);

  starting = false;
  setListeningUi(true);
  lastHeard = performance.now();
  tick();
  return true;
}

function stopListening() {
  if (rafId) cancelAnimationFrame(rafId);
  rafId = null;
  stopTone();

  if (mediaStream) {
    mediaStream.getTracks().forEach((t) => t.stop());
    mediaStream = null;
  }
  if (audioContext) {
    audioContext.close();
    audioContext = null;
  }
  analyser = null;
  starting = false;
  setListeningUi(false);
  resetDisplay();
}

async function onMicToggleChange() {
  if (els.micToggle.checked) {
    const ok = await startListening({ fromUser: true });
    if (!ok) els.micToggle.checked = false;
  } else {
    stopListening();
  }
}

async function tryAutoStart() {
  if (!window.isSecureContext) {
    setListeningUi(false, { blocked: true });
    els.direction.textContent = "Needs HTTPS or localhost for the microphone.";
    return;
  }

  // Prefer starting when permission is already granted; still attempt otherwise.
  let permission = "unknown";
  try {
    if (navigator.permissions?.query) {
      const result = await navigator.permissions.query({ name: "microphone" });
      permission = result.state;
      result.onchange = () => {
        if (result.state === "granted" && !listening) startListening();
        if (result.state === "denied") {
          stopListening();
          setListeningUi(false, { blocked: true });
        }
      };
    }
  } catch {
    /* Firefox may reject microphone permission query */
  }

  if (permission === "denied") {
    setListeningUi(false, { blocked: true });
    els.direction.textContent = "Microphone permission is blocked in browser settings.";
    return;
  }

  // Show On optimistically while we request — revert if it fails
  els.micToggle.checked = true;
  els.micLabel.textContent = "On";
  const ok = await startListening();
  if (!ok) {
    setListeningUi(false, { blocked: permission === "denied" });
  }
}

function getTargetMatch(frequency) {
  const instrument = currentInstrument();

  if (!instrument.strings) {
    const note = frequencyToNote(frequency);
    return {
      label: note.name,
      octave: note.octave,
      detail: "chromatic",
      hz: note.frequency,
      cents: note.cents,
      id: `${note.name}${note.octave}`,
      mode: "chromatic",
    };
  }

  if (lockedStringId) {
    const string = instrument.strings.find((s) => s.id === lockedStringId);
    if (!string) return null;
    const cents = Math.round(1200 * Math.log2(frequency / string.hz));
    // Locked mode stays on the chosen string even when quite off
    if (Math.abs(cents) > 400) return null;
    return {
      ...string,
      cents,
      octave: frequencyToNote(string.hz).octave,
      mode: "locked",
    };
  }

  const match = guessTargetString(frequency, instrument.strings, autoGuessId);
  if (!match) return null;
  autoGuessId = match.id;
  return {
    ...match,
    octave: frequencyToNote(match.hz).octave,
    mode: "auto",
  };
}

function targetPhrase(match) {
  if (match.mode === "chromatic") return null;
  const name = match.detail ? `${match.label} · ${match.detail}` : match.label;
  return match.mode === "locked" ? `Locked to ${name}` : `Tuning ${name}`;
}

function updateWave(buffer) {
  if (!els.wave) return;
  const ctx = els.wave.getContext("2d");
  const { width, height } = els.wave;
  ctx.clearRect(0, 0, width, height);

  ctx.beginPath();
  ctx.strokeStyle = "rgba(94, 234, 212, 0.55)";
  ctx.lineWidth = 2;

  const step = Math.max(1, Math.floor(buffer.length / width));
  for (let x = 0; x < width; x++) {
    const sample = buffer[x * step] || 0;
    const y = height / 2 + sample * (height * 0.42);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function tick() {
  rafId = requestAnimationFrame(tick);
  if (!analyser || !audioContext) return;

  const buffer = new Float32Array(analyser.fftSize);
  analyser.getFloatTimeDomainData(buffer);
  updateWave(buffer);

  // Skip pitch while reference tone is playing (avoids mic feedback)
  if (performance.now() < ignoreMicUntil) return;

  const frequency = detectPitch(buffer, audioContext.sampleRate);
  const now = performance.now();

  if (!frequency) {
    if (now - lastHeard > 900) {
      autoGuessId = lockedStringId;
      inTune = false;
      celebratedForId = null;
      els.direction.textContent = lockedStringId
        ? "Play the locked string"
        : "Play a single open string";
      els.dial.dataset.state = "idle";
      document.body.dataset.tune = "idle";
      els.needle.style.setProperty("--cents", "0");
      clearStringHighlights();
    }
    return;
  }

  lastHeard = now;
  const match = getTargetMatch(frequency);
  if (!match) {
    els.direction.textContent = "Outside this instrument’s range";
    els.hz.textContent = `${frequency.toFixed(1)} Hz`;
    els.dial.dataset.state = "seeking";
    document.body.dataset.tune = "seeking";
    clearStringHighlights();
    return;
  }

  smoothCents = smoothCents * (1 - SMOOTHING) + match.cents * SMOOTHING;
  const cents = Math.round(smoothCents);
  const clamped = Math.max(-50, Math.min(50, cents));

  els.note.textContent = match.label;
  els.octave.textContent = match.octave != null ? String(match.octave) : "";
  els.cents.textContent = `${cents > 0 ? "+" : ""}${cents}`;
  els.hz.textContent = `${frequency.toFixed(1)} Hz`;
  els.needle.style.setProperty("--cents", String(clamped));

  const target = targetPhrase(match);
  const abs = Math.abs(cents);
  if (abs <= IN_TUNE_CENTS) {
    els.direction.textContent = target ? `${target} · in tune` : "In tune";
    els.dial.dataset.state = "good";
    document.body.dataset.tune = "good";
    if (!inTune) {
      inTune = true;
      triggerCelebrate(match);
    }
  } else {
    if (inTune && abs > IN_TUNE_CENTS + 3) {
      // Hysteresis: only clear celebration credit after leaving the green zone
      inTune = false;
      celebratedForId = null;
    }
    if (cents < 0) {
      els.direction.textContent = target
        ? `${target} · too low · tighten`
        : "Too low · tighten";
      els.dial.dataset.state = "flat";
      document.body.dataset.tune = "flat";
    } else {
      els.direction.textContent = target
        ? `${target} · too high · loosen`
        : "Too high · loosen";
      els.dial.dataset.state = "sharp";
      document.body.dataset.tune = "sharp";
    }
  }

  highlightMatchedString(match.id);
}

function highlightMatchedString(id) {
  for (const btn of els.stringRow.querySelectorAll(".string-btn")) {
    const active = btn.dataset.id === id;
    btn.classList.toggle("is-heard", active && !lockedStringId);
    btn.classList.toggle("is-locked", lockedStringId === btn.dataset.id);
  }
}

renderInstrumentTabs();
renderStrings();
resetDisplay();
setListeningUi(false);

els.micToggle.addEventListener("change", onMicToggleChange);

window.addEventListener("beforeunload", () => {
  stopListening();
  stopTone();
  if (toneContext) {
    toneContext.close();
    toneContext = null;
  }
});

tryAutoStart();
