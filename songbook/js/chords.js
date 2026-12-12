// Chord theory, transposition, guitar/ukulele voicings, and SVG chord diagrams.
// Works in the browser (window.Chords) and in Node (globalThis.Chords) for tools/validate.mjs.
(function (root) {
  const SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const FLAT = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
  const CANON = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
  const PC = {
    C: 0, "B#": 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, Fb: 4, F: 5, "E#": 5,
    "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11, Cb: 11,
  };
  const FLAT_MAJOR = new Set([5, 10, 3, 8, 1]);
  const FLAT_MINOR = new Set([2, 7, 0, 5, 10]);

  const QUALITY_ALIASES = {
    "": "", M: "", maj: "",
    m: "m", min: "m", "-": "m",
    7: "7", dom7: "7",
    m7: "m7", min7: "m7", "-7": "m7",
    maj7: "maj7", M7: "maj7", "Δ": "maj7", "Δ7": "maj7",
    6: "6", m6: "m6",
    sus: "sus4", sus4: "sus4", sus2: "sus2", "7sus4": "7sus4", "7sus": "7sus4",
    dim: "dim", "°": "dim", dim7: "dim7", "°7": "dim7",
    aug: "aug", "+": "aug",
    9: "9", add9: "add9",
  };

  const INTERVALS = {
    "": [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11],
    6: [0, 4, 7, 9], m6: [0, 3, 7, 9], sus4: [0, 5, 7], sus2: [0, 2, 7], "7sus4": [0, 5, 7, 10],
    dim: [0, 3, 6], dim7: [0, 3, 6, 9], aug: [0, 4, 8], 9: [0, 4, 7, 10, 2], add9: [0, 4, 7, 2],
  };

  function normQuality(suffix) {
    if (suffix in QUALITY_ALIASES) return QUALITY_ALIASES[suffix];
    return suffix.startsWith("m") && !suffix.startsWith("maj") ? "m" : "";
  }

  function parseChord(name) {
    const m = /^([A-G](?:#|b)?)([^/]*)(?:\/([A-G](?:#|b)?))?$/.exec(String(name).trim());
    if (!m) return null;
    return {
      root: PC[m[1]],
      suffix: m[2],
      quality: normQuality(m[2]),
      bass: m[3] != null ? PC[m[3]] : null,
    };
  }

  function parseKey(key) {
    const m = /^([A-G](?:#|b)?)(m?)$/.exec(key);
    return { pc: PC[m[1]], minor: m[2] === "m" };
  }

  function keyUsesFlats(pc, minor) {
    return minor ? FLAT_MINOR.has(pc) : FLAT_MAJOR.has(pc);
  }

  function spell(pc, flats) {
    return (flats ? FLAT : SHARP)[((pc % 12) + 12) % 12];
  }

  function transposeKey(key, semis) {
    const k = parseKey(key);
    const pc = (((k.pc + semis) % 12) + 12) % 12;
    const flats = keyUsesFlats(pc, k.minor);
    return { name: spell(pc, flats) + (k.minor ? "m" : ""), pc, minor: k.minor, flats };
  }

  function transposeChord(name, semis, flats) {
    const c = parseChord(name);
    if (!c) return name;
    let out = spell(c.root + semis, flats) + c.suffix;
    if (c.bass != null) out += "/" + spell(c.bass + semis, flats);
    return out;
  }

  // ---------- Voicings ----------
  // Strings listed low to high. -1 = muted, 0 = open.
  const GUITAR_TUNING = [4, 9, 2, 7, 11, 4];
  const UKE_TUNING = [7, 0, 4, 9];
  // Open G banjo (gDGBD). Diagrams cover strings 4 to 1; the short 5th string (g) rings open.
  const BANJO_TUNING = [2, 7, 11, 2];
  // Mandolin / octave mandolin GDAE (same intervals as violin). Courses shown as 4 strings.
  const MANDOLIN_TUNING = [7, 2, 9, 4];

  const GUITAR_OPEN = {
    C: "x32010", C7: "x32310", Cmaj7: "x32000", C6: "x32210", Csus4: "x33011", Csus2: "x30013", Cadd9: "x32030",
    D: "xx0232", Dm: "xx0231", D7: "xx0212", Dm7: "xx0211", Dmaj7: "xx0222", Dsus4: "xx0233", Dsus2: "xx0230", D6: "xx0202", D7sus4: "xx0213",
    E: "022100", Em: "022000", E7: "020100", Em7: "020000", Emaj7: "021100", Esus4: "022200", E7sus4: "020200",
    F: "133211", Fm: "133111", F7: "131211", Fmaj7: "xx3210", F6: "xx3231",
    G: "320003", G7: "320001", Gmaj7: "320002", G6: "320000", Gsus4: "3x0013", Gsus2: "300033",
    A: "x02220", Am: "x02210", A7: "x02020", Am7: "x02010", Amaj7: "x02120", Asus4: "x02230", Asus2: "x02200", A6: "x02222", A7sus4: "x02030",
    B7: "x21202", Bm: "x24432", Bm7: "x20202", Bb: "x13331",
  };

  const UKE_OPEN = {
    C: "0003", Cm: "0333", C7: "0001", Cmaj7: "0002", C6: "0000", Csus4: "0013", Csus2: "0233", Cm7: "3333", Cdim7: "2323", Caug: "1003",
    D: "2220", Dm: "2210", D7: "2223", Dm7: "2213", Dmaj7: "2224", Dsus4: "0230", Dsus2: "2200", D6: "2222",
    Eb: "0331",
    E: "1402", Em: "0432", E7: "1202", Em7: "0202", Emaj7: "1302", Esus4: "2402",
    F: "2010", Fm: "1013", F7: "2313", Fmaj7: "5500", F6: "2213",
    "F#m": "2120", "F#": "3121",
    G: "0232", Gm: "0231", G7: "0212", Gm7: "0211", Gmaj7: "0222", G6: "0202", Gsus4: "0233", Gsus2: "0230",
    A: "2100", Am: "2000", A7: "0100", Am7: "0000", Amaj7: "1100", Asus4: "2200", A6: "2424",
    Bb: "3211", Bbm: "3111", Bb7: "1211", Bbmaj7: "3210", Bb6: "0211",
    B: "4322", Bm: "4222", B7: "2322", Bm7: "2222",
  };

  const BANJO_OPEN = {
    G: "0000", G7: "0003", C: "2012", C7: "2312", D: "0234", D7: "0214", Dm: "0233", Dm7: "0213",
    E: "2102", Em: "2002", Em7: "2000", F: "3213", A: "2222", A7: "2225", Am: "2212", B7: "1201", Bm: "4434", Bb: "3333",
  };

  // Common open-position mandolin shapes (G-D-A-E). Search fills anything not listed.
  const MANDOLIN_OPEN = {
    G: "0023", G7: "0021", Gm: "0013", Gmaj7: "0022",
    C: "0230", C7: "0210", Cm: "0133",
    D: "2002", Dm: "2001", D7: "2032",
    E: "1220", Em: "0220", E7: "1020",
    F: "2331",
    A: "2240", Am: "2230", A7: "0200", Am7: "2033",
    B7: "2122", Bm: "4022", Bb: "3011",
  };

  // Movable barre shapes for guitar, relative to the root fret on the given string.
  const GUITAR_SHAPES = [
    {
      base: 4, // root on low E string
      q: {
        "": [0, 2, 2, 1, 0, 0], m: [0, 2, 2, 0, 0, 0], 7: [0, 2, 0, 1, 0, 0], m7: [0, 2, 0, 0, 0, 0],
        sus4: [0, 2, 2, 2, 0, 0], "7sus4": [0, 2, 0, 2, 0, 0], maj7: [0, null, 1, 1, 0, null],
      },
    },
    {
      base: 9, // root on A string
      q: {
        "": [null, 0, 2, 2, 2, 0], m: [null, 0, 2, 2, 1, 0], 7: [null, 0, 2, 0, 2, 0], m7: [null, 0, 2, 0, 1, 0],
        maj7: [null, 0, 2, 1, 2, 0], sus4: [null, 0, 2, 2, 3, 0], sus2: [null, 0, 2, 2, 0, 0], "7sus4": [null, 0, 2, 0, 3, 0],
        6: [null, 0, 2, 2, 2, 2], m6: [null, 0, 2, 2, 1, 2], dim: [null, 0, 1, 2, 1, null], dim7: [null, 0, 1, -1, 1, null],
        aug: [null, 0, 3, 2, 2, 1], 9: [null, 0, -1, 0, 0, 0], add9: [null, 0, 2, 4, 2, 0],
      },
    },
  ];

  function parseFrets(s) {
    return s.split("").map((ch) => (ch === "x" ? -1 : parseInt(ch, 10)));
  }

  // Barre chords most beginners learn early; a capo shouldn't be suggested just to avoid these.
  const COMMON_BARRES = { F: 2, Bm: 2 };

  function guitarVoicing(pc, quality) {
    const name = CANON[pc] + quality;
    const open = GUITAR_OPEN[name];
    if (open) {
      const frets = parseFrets(open);
      const easy = frets.includes(0) && Math.max(...frets) <= 3;
      return { frets, difficulty: easy ? 1 : COMMON_BARRES[name] || 3 };
    }
    let best = null;
    for (const shape of GUITAR_SHAPES) {
      const t = shape.q[quality];
      if (!t) continue;
      let r = (pc - shape.base + 12) % 12;
      const minRel = Math.min(...t.filter((v) => v != null));
      if (r + minRel < 0) r += 12;
      const frets = t.map((v) => (v == null ? -1 : v + r));
      const max = Math.max(...frets);
      if (!best || max < best.max) best = { frets, max, difficulty: r === 0 ? 1 : 4 };
    }
    if (best) return { frets: best.frets, difficulty: best.difficulty };
    const fallback = quality.startsWith("m") && quality !== "maj7" ? "m" : "";
    return fallback === quality ? null : guitarVoicing(pc, fallback);
  }

  function searchVoicing(tuning, pc, quality, dropFifth = false) {
    const tones = (INTERVALS[quality] || INTERVALS[""]).map((i) => (pc + i) % 12);
    const required = dropFifth || tones.length > tuning.length ? tones.filter((_, i) => i !== 2) : tones;
    let best = null;
    const frets = new Array(tuning.length).fill(0);
    const walk = (s) => {
      if (s === tuning.length) {
        const pcs = frets.map((f, i) => (tuning[i] + f) % 12);
        if (!pcs.every((p) => tones.includes(p))) return;
        if (!required.every((t) => pcs.includes(t))) return;
        const fretted = frets.filter((f) => f > 0);
        const span = fretted.length ? Math.max(...fretted) - Math.min(...fretted) : 0;
        if (span > 3) return;
        const score = Math.max(0, ...fretted) + span * 1.5 + fretted.length * 0.3;
        if (!best || score < best.score) best = { score, frets: frets.slice() };
        return;
      }
      for (let f = 0; f <= 10; f++) {
        frets[s] = f;
        walk(s + 1);
      }
    };
    walk(0);
    if (!best && !dropFifth && tones.length >= 4) return searchVoicing(tuning, pc, quality, true);
    return best ? { frets: best.frets, difficulty: 2 } : null;
  }

  function ukeVoicing(pc, quality) {
    const open = UKE_OPEN[CANON[pc] + quality];
    if (open) return { frets: parseFrets(open), difficulty: 1 };
    return searchVoicing(UKE_TUNING, pc, quality);
  }

  function banjoVoicing(pc, quality) {
    const open = BANJO_OPEN[CANON[pc] + quality];
    if (open) return { frets: parseFrets(open), difficulty: 1 };
    const found = searchVoicing(BANJO_TUNING, pc, quality);
    return found && { frets: found.frets, difficulty: 3 };
  }

  function mandolinVoicing(pc, quality) {
    const open = MANDOLIN_OPEN[CANON[pc] + quality];
    if (open) return { frets: parseFrets(open), difficulty: 1 };
    const found = searchVoicing(MANDOLIN_TUNING, pc, quality);
    return found && { frets: found.frets, difficulty: 2 };
  }

  function voicing(name, instrument) {
    const c = parseChord(name);
    if (!c) return null;
    if (instrument === "uke") return ukeVoicing(c.root, c.quality);
    if (instrument === "banjo") return banjoVoicing(c.root, c.quality);
    if (instrument === "mandolin") return mandolinVoicing(c.root, c.quality);
    return guitarVoicing(c.root, c.quality);
  }

  // Lowest-effort capo for fretted charts. Returns 0 unless a capo clearly helps.
  function suggestCapo(chordNames, keyPc, minor, instrument = "guitar") {
    const unique = [...new Set(chordNames)];
    const scoreAt = (capo) => {
      const shapeKey = (keyPc - capo + 12) % 12;
      const flats = keyUsesFlats(shapeKey, minor);
      return unique.reduce((sum, name) => {
        const v = voicing(transposeChord(name, -capo, flats), instrument);
        return sum + (v ? v.difficulty : 5);
      }, 0) + capo * 0.25;
    };
    const base = scoreAt(0);
    let best = { capo: 0, score: base };
    for (let capo = 1; capo <= 7; capo++) {
      const s = scoreAt(capo);
      if (s < best.score) best = { capo, score: s };
    }
    return base - best.score >= 1 ? best.capo : 0;
  }

  // ---------- SVG diagram ----------
  function diagramSVG(name, frets) {
    const strings = frets.length;
    const fretted = frets.filter((f) => f > 0);
    const maxF = fretted.length ? Math.max(...fretted) : 0;
    const minF = fretted.length ? Math.min(...fretted) : 0;
    const baseFret = maxF > 4 ? minF : 1;
    const rows = Math.max(4, maxF - baseFret + 1);
    const sx = strings === 6 ? 13 : 17;
    const sy = 16;
    const left = strings === 6 ? 16 : 18;
    const top = 26;
    const width = left * 2 + sx * (strings - 1);
    const height = top + sy * rows + 10;
    const gridW = sx * (strings - 1);
    const out = [];
    out.push(`<svg class="diagram-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${name} chord diagram">`);

    if (baseFret === 1) {
      out.push(`<rect x="${left - 1}" y="${top - 3}" width="${gridW + 2}" height="4" class="nut"/>`);
    } else {
      out.push(`<text x="${left + gridW + 5}" y="${top + sy * 0.7}" class="base-fret">${baseFret}fr</text>`);
    }
    for (let r = 0; r <= rows; r++) {
      out.push(`<line x1="${left}" y1="${top + r * sy}" x2="${left + gridW}" y2="${top + r * sy}" class="fret"/>`);
    }
    for (let s = 0; s < strings; s++) {
      out.push(`<line x1="${left + s * sx}" y1="${top}" x2="${left + s * sx}" y2="${top + rows * sy}" class="string"/>`);
    }

    // Draw a barre only for chords with no open strings, or when it spans 4+ strings.
    let barre = null;
    if (minF > 0) {
      const idx = frets.map((f, i) => (f === minF ? i : -1)).filter((i) => i >= 0);
      if (idx.length >= 2) {
        const a = idx[0];
        const b = idx[idx.length - 1];
        const between = frets.slice(a, b + 1);
        const solid = between.every((f) => f >= minF);
        if (solid && (!frets.includes(0) || b - a >= 3)) barre = { a, b, fret: minF };
      }
    }
    if (barre) {
      const y = top + (barre.fret - baseFret + 0.5) * sy;
      out.push(`<rect x="${left + barre.a * sx - 5}" y="${y - 5}" width="${(barre.b - barre.a) * sx + 10}" height="10" rx="5" class="dot"/>`);
    }

    frets.forEach((f, s) => {
      const x = left + s * sx;
      if (f < 0) {
        out.push(`<text x="${x}" y="${top - 8}" class="mute">×</text>`);
      } else if (f === 0) {
        out.push(`<circle cx="${x}" cy="${top - 11}" r="3.5" class="open"/>`);
      } else if (!(barre && f === barre.fret && s >= barre.a && s <= barre.b)) {
        out.push(`<circle cx="${x}" cy="${top + (f - baseFret + 0.5) * sy}" r="5" class="dot"/>`);
      }
    });
    out.push("</svg>");
    return out.join("");
  }

  root.Chords = {
    parseChord,
    parseKey,
    keyUsesFlats,
    transposeKey,
    transposeChord,
    voicing,
    suggestCapo,
    diagramSVG,
  };
})(typeof window !== "undefined" ? window : globalThis);
