/* Short Fuse - pure game rules (no DOM, no audio). Works in the browser and in Node tests. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SF = factory();
})(typeof self !== "undefined" ? self : this, function () {
  // Fuse length ranges in seconds (before scaling for group size).
  const FUSE = { short: [8, 18], medium: [14, 32], long: [24, 55] };
  const NOPE_COST = 1.5; // seconds shaved off the fuse when the group calls "Nope!"
  const TWIST_CHANCE = 0.34;
  const MIN_PLAYERS = 2;
  const MAX_PLAYERS = 40;

  const TWISTS = {
    reverse: { icon: "🔄", label: "Reverse!", text: "Pass it back the way it came.", weight: 2, minActive: 3 },
    skip: { icon: "⏭️", label: "Skip!", text: "Skip the next person.", weight: 2, minActive: 3 },
    wild: { icon: "🎯", label: "Wild pass!", text: "Hand it to anyone you like.", weight: 2, minActive: 3 },
    overheat: { icon: "🔥", label: "Overheat!", text: "The fuse burns 3x faster on this turn.", weight: 2, rate: 3 },
    freeze: { icon: "🧊", label: "Cool down", text: "The fuse is paused on this turn. Breathe.", weight: 1, rate: 0 },
    voice: { icon: "🎭", label: "Voice!", text: "Answer like {voice}.", weight: 3 },
  };

  function clamp(n, lo, hi) {
    return Math.min(hi, Math.max(lo, n));
  }

  /** Fisher-Yates shuffle (returns a new array). */
  function shuffle(arr, rand = Math.random) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /** Trim, drop blanks, and make names unique ("Sam", "Sam 2"). */
  function cleanNames(list) {
    const seen = new Map();
    const out = [];
    for (const raw of list) {
      const base = String(raw == null ? "" : raw).replace(/\s+/g, " ").trim().slice(0, 18);
      if (!base) continue;
      const key = base.toLowerCase();
      const n = (seen.get(key) || 0) + 1;
      seen.set(key, n);
      out.push(n === 1 ? base : `${base} ${n}`);
    }
    return out.slice(0, MAX_PLAYERS);
  }

  /** A deck that never repeats a card until every card has been drawn. */
  function makeDeck(items, rand = Math.random) {
    let pile = [];
    let last = null;
    return {
      size: items.length,
      draw() {
        if (!items.length) return null;
        if (!pile.length) {
          pile = shuffle(items, rand);
          if (pile.length > 1 && pile[pile.length - 1] === last) {
            [pile[0], pile[pile.length - 1]] = [pile[pile.length - 1], pile[0]];
          }
        }
        last = pile.pop();
        return last;
      },
    };
  }

  /** Secret fuse length in seconds. Bigger circles get a longer fuse. */
  function fuseSeconds(len, active, rand = Math.random) {
    const [lo, hi] = FUSE[len] || FUSE.medium;
    const scale = clamp(0.75 + active * 0.08, 1, 1.8);
    return (lo + (hi - lo) * rand()) * scale;
  }

  function avgFuse(len, active) {
    const [lo, hi] = FUSE[len] || FUSE.medium;
    return ((lo + hi) / 2) * clamp(0.75 + active * 0.08, 1, 1.8);
  }

  function suggestLives(n) {
    if (n <= 6) return 3;
    if (n <= 12) return 2;
    return 1;
  }

  function suggestRounds(n) {
    return clamp(Math.round(n * 1.5), 6, 20);
  }

  /** Rough number of booms a game takes. */
  function estimateBooms(settings, n) {
    if (settings.mode === "party") return settings.rounds;
    const lives = settings.lives;
    return (Math.max(n, 2) - 1) * lives + Math.ceil(lives / 2);
  }

  /** Rough game length in minutes (fuse + the pause after each boom). */
  function estimateMinutes(settings, n) {
    const booms = estimateBooms(settings, n);
    const alive = settings.mode === "party" ? n : Math.max(2, Math.round(n * 0.7));
    return Math.max(1, Math.round((booms * (avgFuse(settings.fuse, alive) + 12)) / 60));
  }

  /** Step around the circle over players that are still in. */
  function nextIndex(players, from, dir, steps = 1) {
    const n = players.length;
    let i = from;
    let moved = 0;
    let guard = 0;
    while (moved < steps && guard++ < n * steps + n) {
      i = (i + dir + n) % n;
      if (!players[i].out) moved++;
    }
    return i;
  }

  function activeCount(players) {
    return players.filter((p) => !p.out).length;
  }

  /** Roll a twist for a turn. Returns null or { type, ...def, text }. */
  function rollTwist(opts) {
    const { active, voices = [], rand = Math.random } = opts;
    if (rand() > TWIST_CHANCE) return null;
    const pool = Object.entries(TWISTS).filter(([, d]) => !d.minActive || active >= d.minActive);
    const total = pool.reduce((s, [, d]) => s + d.weight, 0);
    let r = rand() * total;
    let pick = pool[0];
    for (const entry of pool) {
      r -= entry[1].weight;
      if (r <= 0) {
        pick = entry;
        break;
      }
    }
    const [type, def] = pick;
    const twist = { type, icon: def.icon, label: def.label, text: def.text };
    if (def.rate != null) twist.rate = def.rate;
    if (type === "voice") {
      const v = voices.length ? voices[Math.floor(rand() * voices.length)] : "a robot";
      twist.voice = v;
      twist.text = def.text.replace("{voice}", v);
    }
    return twist;
  }

  /** 0 (calm) to 1 (about to blow). What the bomb's face and background show. */
  function heatOf(remaining, tense) {
    if (tense) return clamp(1 - remaining / 10, 0, 1);
    return remaining < 1.2 ? clamp(1 - remaining / 1.2, 0, 1) : 0;
  }

  /** Seconds between ticks. */
  function tickGap(remaining, tense) {
    if (tense) return 0.8 - 0.64 * heatOf(remaining, true);
    return remaining < 1.2 ? 0.2 : 0.6;
  }

  /* ---------------------------------------------------------------- game state */

  function createGame({ names, settings, deck, voices = [], rand = Math.random }) {
    const list = cleanNames(names);
    if (list.length < MIN_PLAYERS) throw new Error("Need at least 2 players");
    const s = Object.assign(
      { mode: "last", lives: 3, rounds: 10, fuse: "medium", twists: true, dares: true, tense: true },
      settings
    );
    const state = {
      settings: s,
      players: list.map((name) => ({ name, lives: s.mode === "last" ? s.lives : 0, scorches: 0, out: false })),
      deck,
      voices,
      rand,
      round: 0,
      phase: "ready",
      holder: 0,
      dir: 1,
      fuse: 0,
      fuseTotal: 0,
      rate: 1,
      turn: null,
      passes: 0,
      totalPasses: 0,
      nopes: 0,
      booms: [],
      outOrder: [],
      lastVictim: null,
      over: false,
    };
    prepareRound(state);
    return state;
  }

  /** Set up the next round: who holds the bomb, how long the fuse is. */
  function prepareRound(state) {
    const { players, rand } = state;
    state.round++;
    state.dir = 1;
    state.passes = 0;
    state.nopes = 0;
    state.turn = null;
    state.rate = 1;
    const active = activeCount(players);
    state.fuseTotal = fuseSeconds(state.settings.fuse, active, rand);
    state.fuse = state.fuseTotal;
    if (state.lastVictim == null) {
      const alive = players.map((p, i) => i).filter((i) => !players[i].out);
      state.holder = alive[Math.floor(rand() * alive.length)];
    } else if (!players[state.lastVictim].out) {
      state.holder = state.lastVictim;
    } else {
      state.holder = nextIndex(players, state.lastVictim, 1, 1);
    }
    state.phase = "ready";
    return state;
  }

  function beginTurn(state, first) {
    const active = activeCount(state.players);
    const twist =
      !first && state.settings.twists
        ? rollTwist({ active, voices: state.voices, rand: state.rand })
        : null;
    state.turn = { prompt: state.deck.draw(), twist };
    state.rate = twist && twist.rate != null ? twist.rate : 1;
  }

  /** Light the fuse: the first holder gets a card. */
  function startPlay(state) {
    state.phase = "play";
    beginTurn(state, true);
    return state;
  }

  /** Who a normal Pass goes to. Wild turns return { any: true }. */
  function previewNext(state) {
    const t = state.turn && state.turn.twist;
    if (t && t.type === "wild") return { any: true };
    const dir = t && t.type === "reverse" ? -state.dir : state.dir;
    const steps = t && t.type === "skip" ? 2 : 1;
    return { any: false, index: nextIndex(state.players, state.holder, dir, steps) };
  }

  /** Pass the bomb. Wild turns need `target` (a player index). */
  function pass(state, target) {
    if (state.phase !== "play") return { ok: false };
    const t = state.turn.twist;
    let to;
    if (t && t.type === "wild") {
      const p = state.players[target];
      if (target == null || !p || p.out || target === state.holder) return { ok: false, needTarget: true };
      to = target;
    } else {
      if (t && t.type === "reverse") state.dir = -state.dir;
      to = previewNextAfterDir(state, t);
    }
    state.passes++;
    state.totalPasses++;
    state.holder = to;
    beginTurn(state, false);
    return { ok: true, to };
  }

  function previewNextAfterDir(state, t) {
    const steps = t && t.type === "skip" ? 2 : 1;
    return nextIndex(state.players, state.holder, state.dir, steps);
  }

  /** Burn the fuse. Returns { boom: true } when it goes off. */
  function tick(state, dt) {
    if (state.phase !== "play") return { boom: false };
    state.fuse -= dt * state.rate;
    if (state.fuse <= 0) return explode(state);
    return { boom: false };
  }

  /** The group says the answer was wrong or a repeat: the fuse loses a moment. */
  function nope(state) {
    if (state.phase !== "play") return { boom: false };
    state.nopes++;
    state.fuse -= NOPE_COST;
    if (state.fuse <= 0) return explode(state);
    return { boom: false };
  }

  function explode(state) {
    const idx = state.holder;
    const p = state.players[idx];
    p.scorches++;
    let eliminated = false;
    if (state.settings.mode === "last") {
      p.lives--;
      if (p.lives <= 0) {
        p.out = true;
        eliminated = true;
        state.outOrder.push(idx);
      }
    }
    state.fuse = 0;
    state.phase = "boom";
    state.lastVictim = idx;
    state.booms.push({ round: state.round, index: idx, passes: state.passes });
    state.over = isOver(state);
    return { boom: true, index: idx, eliminated, over: state.over };
  }

  function isOver(state) {
    if (state.settings.mode === "last") return activeCount(state.players) <= 1;
    return state.booms.length >= state.settings.rounds;
  }

  /** After the boom screen: finish the game or set up the next round. */
  function afterBoom(state) {
    if (state.over) {
      state.phase = "over";
      return state;
    }
    return prepareRound(state);
  }

  /** Final standings: [{ index, name, rank, lives, scorches, out }]. */
  function ranking(state) {
    const { players } = state;
    const rows = players.map((p, index) => ({ index, name: p.name, lives: p.lives, scorches: p.scorches, out: p.out }));
    if (state.settings.mode === "last") {
      const survivors = rows.filter((r) => !r.out).sort((a, b) => b.lives - a.lives || a.scorches - b.scorches);
      const outs = state.outOrder.slice().reverse().map((i) => rows[i]);
      return survivors.concat(outs).map((r, i) => Object.assign({}, r, { rank: i + 1 }));
    }
    const sorted = rows.slice().sort((a, b) => a.scorches - b.scorches || a.index - b.index);
    let rank = 0;
    let prev = null;
    return sorted.map((r, i) => {
      if (prev === null || r.scorches !== prev) rank = i + 1;
      prev = r.scorches;
      return Object.assign({}, r, { rank });
    });
  }

  function winners(state) {
    return ranking(state).filter((r) => r.rank === 1);
  }

  function longestRound(state) {
    let best = null;
    for (const b of state.booms) if (!best || b.passes > best.passes) best = b;
    return best;
  }

  return {
    FUSE, NOPE_COST, TWISTS, MIN_PLAYERS, MAX_PLAYERS,
    shuffle, cleanNames, makeDeck, fuseSeconds, avgFuse, suggestLives, suggestRounds,
    estimateBooms, estimateMinutes, nextIndex, activeCount, rollTwist, heatOf, tickGap,
    createGame, prepareRound, startPlay, previewNext, pass, tick, nope, afterBoom,
    isOver, ranking, winners, longestRound,
  };
});
