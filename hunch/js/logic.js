/* Closest Call - pure game rules (no DOM, no network). Works in the browser and in Node tests. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.CC = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const CHIPS = 2; // bets each player places per round
  const BASE = 100; // points for a chip on a 1:1 slot
  const BONUS = 200; // bonus for making the winning guess
  const LOW_ODDS = 6; // "every guess is too high" slot
  const MAX_ODDS = 5;
  const CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ";

  /** Parse what a person typed into a number. Returns NaN if it is not one. */
  function parseNum(s) {
    if (typeof s === "number") return Number.isFinite(s) ? s : NaN;
    const t = String(s == null ? "" : s).replace(/[,\s_]/g, "");
    if (!/^-?\d*\.?\d+$/.test(t)) return NaN;
    return Number(t);
  }

  /** Format a number for display. Years get no thousands separator. */
  function fmt(n, q) {
    if (q && q.year) return String(n);
    return Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
  }

  /**
   * Line guesses up low to high and give each slot its odds.
   * guesses: [{ pid, value }]. Equal values share one slot.
   * Slot 0 is always the "all guesses too high" slot (kind "low").
   */
  function buildSlots(guesses) {
    const byValue = new Map();
    for (const g of guesses) {
      if (!byValue.has(g.value)) byValue.set(g.value, []);
      byValue.get(g.value).push(g.pid);
    }
    const values = [...byValue.keys()].sort((a, b) => a - b);
    const n = values.length;
    const slots = [{ kind: "low", value: null, pids: [], odds: LOW_ODDS }];
    values.forEach((value, i) => {
      const dist = Math.floor(Math.abs(i - (n - 1) / 2));
      slots.push({ kind: "guess", value, pids: byValue.get(value), odds: Math.min(2 + dist, MAX_ODDS) });
    });
    return slots;
  }

  /** Index of the winning slot: closest without going over, else the "low" slot. */
  function winningSlot(slots, answer) {
    let win = 0;
    for (let i = 1; i < slots.length; i++) {
      if (slots[i].value <= answer) win = i;
    }
    return win;
  }

  /** Round multiplier: the last two rounds are worth double. */
  function multiplier(round, total) {
    return total >= 4 && round >= total - 2 ? 2 : 1;
  }

  /**
   * Score one round.
   * bets: { pid: [slotIndex, ...] } (at most CHIPS used). Returns { pid: points }.
   */
  function scoreRound(slots, bets, winIdx, mult) {
    const out = {};
    const add = (pid, pts) => (out[pid] = (out[pid] || 0) + pts);
    for (const [pid, chips] of Object.entries(bets)) {
      out[pid] = out[pid] || 0;
      for (const idx of (chips || []).slice(0, CHIPS)) {
        if (idx === winIdx) add(pid, BASE * slots[idx].odds * mult);
      }
    }
    for (const pid of slots[winIdx].pids) add(pid, BONUS * mult);
    return out;
  }

  function shuffle(arr, rng) {
    const r = rng || Math.random;
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function pickQuestions(pack, count, rng) {
    return shuffle(pack.questions, rng).slice(0, Math.min(count, pack.questions.length));
  }

  /** Parse a family question list: one per line, "question | answer". */
  function parseCustom(text) {
    const questions = [];
    const errors = [];
    String(text || "")
      .split(/\r?\n/)
      .forEach((line, i) => {
        const raw = line.trim();
        if (!raw) return;
        const cut = raw.lastIndexOf("|");
        if (cut < 1) return errors.push(`Line ${i + 1}: use "question | answer"`);
        const q = raw.slice(0, cut).trim();
        const a = parseNum(raw.slice(cut + 1));
        if (!q || Number.isNaN(a)) return errors.push(`Line ${i + 1}: the answer must be a number`);
        questions.push({ q, a });
      });
    return { questions, errors };
  }

  function genCode(rng) {
    const r = rng || Math.random;
    let s = "";
    for (let i = 0; i < 4; i++) s += CODE_LETTERS[Math.floor(r() * CODE_LETTERS.length)];
    return s;
  }

  function cleanCode(s) {
    return String(s || "")
      .toUpperCase()
      .replace(/[^A-Z]/g, "")
      .slice(0, 4);
  }

  /** Players sorted by score, high to low (ties keep join order). */
  function ranking(players) {
    return players
      .map((p, i) => ({ p, i }))
      .sort((a, b) => b.p.score - a.p.score || a.i - b.i)
      .map((x) => x.p);
  }

  return {
    CHIPS, BASE, BONUS, LOW_ODDS, MAX_ODDS,
    parseNum, fmt, buildSlots, winningSlot, multiplier, scoreRound,
    shuffle, pickQuestions, parseCustom, genCode, cleanCode, ranking,
  };
});
