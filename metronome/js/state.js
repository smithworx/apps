// Settings model, presets, validation, and persistence (localStorage + shareable URL).

export const BPM_MIN = 30;
export const BPM_MAX = 300;
export const MAX_BEATS = 16;
const STORAGE_KEY = "smx-metronome:v1";

export const PULSES = {
  q: { label: "\u2669", name: "Quarter note" },
  e: { label: "\u266A", name: "Eighth note" },
  dq: { label: "\u2669.", name: "Dotted quarter" },
};

// accents: 3 = strong, 2 = medium, 1 = soft, 0 = silent
export const PRESETS = [
  { id: "2/4", beats: 2, pulse: "q", accents: [3, 2], sub: 1 },
  { id: "3/4", beats: 3, pulse: "q", accents: [3, 2, 2], sub: 1 },
  { id: "4/4", beats: 4, pulse: "q", accents: [3, 2, 2, 2], sub: 1 },
  { id: "5/4", beats: 5, pulse: "q", accents: [3, 1, 1, 2, 1], sub: 1 },
  { id: "6/8", beats: 2, pulse: "dq", accents: [3, 2], sub: 3 },
  { id: "7/8", beats: 7, pulse: "e", accents: [3, 1, 2, 1, 2, 1, 1], sub: 1 },
  { id: "9/8", beats: 3, pulse: "dq", accents: [3, 2, 2], sub: 3 },
  { id: "12/8", beats: 4, pulse: "dq", accents: [3, 2, 2, 2], sub: 3 },
];

export const SUBS = [
  { id: 1, label: "None", hint: "Just the beat" },
  { id: 2, label: "\u00D72", hint: "Eighth notes" },
  { id: 3, label: "\u00D73", hint: "Triplets" },
  { id: 4, label: "\u00D74", hint: "Sixteenth notes" },
  { id: "swing", label: "Swing", hint: "Long-short" },
];

const SOUND_IDS = ["click", "beep", "tick", "bell", "kit"];

export function defaults() {
  return {
    bpm: 100,
    beats: 4,
    pulse: "q",
    accents: [3, 2, 2, 2],
    sub: 1,
    sound: "click",
    volume: 0.8,
    flash: false,
    trainer: { on: false, step: 5, bars: 4, max: 160 },
    gap: { on: false, play: 3, mute: 1 },
    timer: { on: false, min: 5 },
  };
}

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const int = (v, fallback) => (Number.isFinite(Number(v)) && v !== "" && v !== null ? Math.round(Number(v)) : fallback);

export function sanitize(raw) {
  const d = defaults();
  const r = raw && typeof raw === "object" ? raw : {};
  const s = d;
  s.bpm = clamp(int(r.bpm, d.bpm), BPM_MIN, BPM_MAX);
  s.beats = clamp(int(r.beats, d.beats), 1, MAX_BEATS);
  s.pulse = PULSES[r.pulse] ? r.pulse : d.pulse;
  const acc = Array.isArray(r.accents) ? r.accents : [];
  s.accents = Array.from({ length: s.beats }, (_, i) => {
    const v = int(acc[i], i === 0 ? 3 : 2);
    return clamp(v, 0, 3);
  });
  s.sub = r.sub === "swing" ? "swing" : [1, 2, 3, 4].includes(Number(r.sub)) ? Number(r.sub) : d.sub;
  s.sound = SOUND_IDS.includes(r.sound) ? r.sound : d.sound;
  s.volume = clamp(Number.isFinite(Number(r.volume)) && r.volume != null ? Number(r.volume) : d.volume, 0, 1);
  s.flash = r.flash === true;
  const tr = r.trainer || {};
  s.trainer = {
    on: tr.on === true,
    step: clamp(int(tr.step, 5), 1, 30),
    bars: clamp(int(tr.bars, 4), 1, 32),
    max: clamp(int(tr.max, 160), BPM_MIN, BPM_MAX),
  };
  const g = r.gap || {};
  s.gap = { on: g.on === true, play: clamp(int(g.play, 3), 1, 16), mute: clamp(int(g.mute, 1), 1, 8) };
  const tm = r.timer || {};
  s.timer = { on: tm.on === true, min: clamp(int(tm.min, 5), 1, 180) };
  return s;
}

export function matchPreset(s) {
  return (
    PRESETS.find(
      (p) =>
        p.beats === s.beats &&
        p.pulse === s.pulse &&
        p.accents.length === s.accents.length &&
        p.accents.every((a, i) => a === s.accents[i])
    ) || null
  );
}

export function tempoName(bpm) {
  if (bpm < 40) return "Grave";
  if (bpm < 60) return "Largo";
  if (bpm < 66) return "Larghetto";
  if (bpm < 76) return "Adagio";
  if (bpm < 108) return "Andante";
  if (bpm < 120) return "Moderato";
  if (bpm < 156) return "Allegro";
  if (bpm < 176) return "Vivace";
  if (bpm < 200) return "Presto";
  return "Prestissimo";
}

// ---- persistence ------------------------------------------------------

export function save(s) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    /* private mode / quota: ignore */
  }
}

export function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return raw ? sanitize(raw) : null;
  } catch {
    return null;
  }
}

// Shareable link carries the core sound of the metronome (not practice tools).
export function toQuery(s) {
  const q = new URLSearchParams();
  q.set("b", String(s.bpm));
  q.set("n", String(s.beats));
  q.set("p", s.pulse);
  q.set("a", s.accents.join(""));
  q.set("s", String(s.sub));
  q.set("v", s.sound);
  return q.toString();
}

export function fromQuery(search, base) {
  const q = new URLSearchParams(search);
  if (!q.has("b") && !q.has("n")) return null;
  const raw = { ...base };
  if (q.has("b")) raw.bpm = q.get("b");
  if (q.has("n")) raw.beats = q.get("n");
  if (q.has("p")) raw.pulse = q.get("p");
  if (q.has("a")) raw.accents = q.get("a").split("").map(Number);
  if (q.has("s")) raw.sub = q.get("s");
  if (q.has("v")) raw.sound = q.get("v");
  return sanitize(raw);
}
