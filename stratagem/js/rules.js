// Stratagem rules engine: chess movement, Stratego hidden identities and combat.
// Pure functions and plain-data state (JSON-serializable). No DOM access.

export const FILES = "abcdefgh";

// Piece types: K king, Q queen, R rook, B bishop, N knight, P pawn, M mine.
export const TYPE_ORDER = ["K", "Q", "R", "B", "N", "P", "M"];

export const INFO = {
  K: { name: "King", glyph: "\u265A", rank: 4 },
  Q: { name: "Queen", glyph: "\u265B", rank: 9 },
  R: { name: "Rook", glyph: "\u265C", rank: 5 },
  B: { name: "Bishop", glyph: "\u265D", rank: 3 },
  N: { name: "Knight", glyph: "\u265E", rank: 3 },
  P: { name: "Pawn", glyph: "\u265F\uFE0E", rank: 1 },
  M: { name: "Mine", glyph: "\u2739", rank: 0 },
};

export const ARMY = { K: 1, Q: 1, R: 2, B: 2, N: 2, P: 6, M: 2 };
export const ARMY_SIZE = 16;
export const DRAW_AFTER_PLIES = 100; // plies without any combat

export const COLOR_NAME = { w: "White", b: "Black" };
export const other = (c) => (c === "w" ? "b" : "w");

export const sq = (file, rank) => rank * 8 + file;
export const fileOf = (s) => s & 7;
export const rankOf = (s) => s >> 3;
export const sqName = (s) => FILES[fileOf(s)] + (rankOf(s) + 1);

// ---------------------------------------------------------------------------
// Setup

/** Setup arrays hold 16 type letters: indexes 0-7 are the home rank (a..h),
 *  8-15 the second rank (a..h). */
export function setupSquare(color, i) {
  const f = i & 7;
  const row = i >> 3; // 0 home, 1 second
  const r = color === "w" ? row : 7 - row;
  return sq(f, r);
}

export function isValidSetup(setup) {
  if (!Array.isArray(setup) || setup.length !== ARMY_SIZE) return false;
  const counts = {};
  for (const t of setup) counts[t] = (counts[t] || 0) + 1;
  const armyOk = TYPE_ORDER.every((t) => (counts[t] || 0) === ARMY[t]) && Object.keys(counts).length === TYPE_ORDER.length;
  // The King must start on the home rank, shielded by the second rank.
  return armyOk && setup.indexOf("K") < 8;
}

/** The chess-standard arrangement (mines in front of the king and queen). */
export function classicSetup() {
  return [
    "R", "N", "B", "Q", "K", "B", "N", "R",
    "P", "P", "P", "M", "M", "P", "P", "P",
  ];
}

/** King tucked in a corner behind mines. */
export function fortressSetup() {
  return [
    "K", "M", "R", "B", "Q", "B", "N", "R",
    "M", "P", "P", "P", "P", "P", "P", "N",
  ];
}

export function shuffleSetup(rng = Math.random) {
  const arr = [];
  for (const t of TYPE_ORDER) for (let i = 0; i < ARMY[t]; i++) arr.push(t);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // The King must start on the home rank.
  const k = arr.indexOf("K");
  if (k >= 8) {
    const j = Math.floor(rng() * 8);
    [arr[k], arr[j]] = [arr[j], arr[k]];
  }
  return arr;
}

/** A sensible random computer setup: king guarded by mines, pawns mostly in front. */
export function smartSetup(rng = Math.random) {
  const slots = Array(ARMY_SIZE).fill(null);
  const kingSlot = Math.floor(rng() * 8); // home rank
  slots[kingSlot] = "K";
  const near = [];
  for (const d of [-1, 1]) {
    const f = kingSlot + d;
    if (f >= 0 && f < 8) near.push(f);
  }
  near.push(8 + kingSlot);
  for (const d of [-1, 1]) {
    const f = kingSlot + d;
    if (f >= 0 && f < 8) near.push(8 + f);
  }
  const pick = (arr) => arr.splice(Math.floor(rng() * arr.length), 1)[0];
  const mines = rng() < 0.3 ? 1 : 2;
  for (let i = 0; i < mines; i++) slots[pick(near)] = "M";
  const rest = [];
  for (const t of TYPE_ORDER) {
    let n = ARMY[t] - slots.filter((x) => x === t).length;
    while (n-- > 0) rest.push(t);
  }
  const pawns = rest.filter((t) => t === "P");
  const others = rest.filter((t) => t !== "P");
  // Shuffle helpers
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  shuffle(pawns);
  shuffle(others);
  const second = [];
  const home = [];
  for (let i = 0; i < ARMY_SIZE; i++) if (slots[i] === null) (i >= 8 ? second : home).push(i);
  shuffle(second);
  shuffle(home);
  // Pawns go to the second rank first; spill into the home rank when full.
  for (const p of pawns) {
    const i = second.length ? second.pop() : home.pop();
    slots[i] = p;
  }
  // Everything else fills what remains, home rank first.
  const remaining = shuffle([...home, ...second]);
  for (const t of others) slots[remaining.pop()] = t;
  // Occasionally swap a pawn forward with a piece for variety.
  if (rng() < 0.25) {
    const pi = slots.findIndex((t, i) => t === "P" && i >= 8);
    const oi = slots.findIndex((t, i) => t !== "P" && t !== "K" && t !== "M" && i >= 8 && rng() < 0.5);
    if (pi >= 0 && oi >= 0) [slots[pi], slots[oi]] = [slots[oi], slots[pi]];
  }
  return slots;
}

export function newPiece(state, color, type) {
  return {
    id: state.nextId++,
    c: color,
    t: type, // true type (hidden from the opponent's view)
    orig: type, // type before any promotion, used for counting
    rev: false, // identity publicly known?
    mv: false, // has moved?
    cand: [...TYPE_ORDER], // what the opponent can still believe it is
  };
}

export function createGame(setupW, setupB) {
  if (!isValidSetup(setupW) || !isValidSetup(setupB)) throw new Error("Invalid setup");
  const state = {
    board: Array(64).fill(null),
    turn: "w",
    ply: 0,
    sinceCombat: 0,
    winner: null, // 'w' | 'b' | 'draw'
    reason: null,
    dead: { w: [], b: [] },
    log: [],
    nextId: 1,
  };
  for (const [color, setup] of [["w", setupW], ["b", setupB]]) {
    setup.forEach((t, i) => {
      state.board[setupSquare(color, i)] = newPiece(state, color, t);
    });
  }
  return state;
}

// ---------------------------------------------------------------------------
// Movement

const ORTHO = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const KNIGHT = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];

/**
 * Moves a piece of `type` and `color` standing on `from` could make on `board`.
 * Works for hypothetical types too (used for deductions). Returns {to, capture}.
 */
export function movesForType(board, from, type, color, moved) {
  const out = [];
  const f0 = fileOf(from);
  const r0 = rankOf(from);
  const add = (f, r, canMove = true, canCapture = true) => {
    if (f < 0 || f > 7 || r < 0 || r > 7) return false;
    const to = sq(f, r);
    const occ = board[to];
    if (!occ) {
      if (canMove) out.push({ from, to, capture: false });
      return true; // keep sliding
    }
    if (occ.c !== color && canCapture) out.push({ from, to, capture: true });
    return false;
  };
  const slide = (dirs) => {
    for (const [df, dr] of dirs) {
      let f = f0 + df;
      let r = r0 + dr;
      while (add(f, r)) {
        f += df;
        r += dr;
      }
    }
  };
  switch (type) {
    case "K":
      for (const [df, dr] of [...ORTHO, ...DIAG]) add(f0 + df, r0 + dr);
      break;
    case "Q":
      slide([...ORTHO, ...DIAG]);
      break;
    case "R":
      slide(ORTHO);
      break;
    case "B":
      slide(DIAG);
      break;
    case "N":
      for (const [df, dr] of KNIGHT) add(f0 + df, r0 + dr);
      break;
    case "P": {
      const dir = color === "w" ? 1 : -1;
      const r1 = r0 + dir;
      if (r1 >= 0 && r1 <= 7) {
        if (!board[sq(f0, r1)]) {
          out.push({ from, to: sq(f0, r1), capture: false });
          const r2 = r0 + 2 * dir;
          if (!moved && r2 >= 0 && r2 <= 7 && !board[sq(f0, r2)]) {
            out.push({ from, to: sq(f0, r2), capture: false });
          }
        }
        for (const df of [-1, 1]) {
          const f = f0 + df;
          if (f < 0 || f > 7) continue;
          const occ = board[sq(f, r1)];
          if (occ && occ.c !== color) out.push({ from, to: sq(f, r1), capture: true });
        }
      }
      break;
    }
    default:
      break; // mines never move
  }
  return out;
}

export function movesFor(state, from) {
  const p = state.board[from];
  if (!p) return [];
  return movesForType(state.board, from, p.t, p.c, p.mv);
}

export function legalMoves(state, color = state.turn) {
  const out = [];
  for (let s = 0; s < 64; s++) {
    const p = state.board[s];
    if (p && p.c === color) out.push(...movesFor(state, s));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Combat

/**
 * Outcome of `att` (the attacker's true type) hitting `def`:
 *  'flag' king captured, 'att' attacker wins, 'def' defender wins, 'tie' both die.
 */
export function resolveCombat(attType, defType) {
  if (defType === "K") return "flag";
  if (defType === "M") return attType === "P" ? "att" : "def";
  if (attType === "P" && defType === "Q") return "att";
  const a = INFO[attType].rank;
  const d = INFO[defType].rank;
  if (a > d) return "att";
  if (a < d) return "def";
  return "tie";
}

// ---------------------------------------------------------------------------
// Applying moves

function reveal(p) {
  p.rev = true;
  p.cand = [p.t];
}

/**
 * Applies a legal move (mutates `state`) and returns an event describing it.
 * Event: { n, color, from, to, capture, att?, def?, outcome?, promoted?, text }
 */
export function applyMove(state, move) {
  const { from, to } = move;
  const mover = state.board[from];
  if (!mover || mover.c !== state.turn) throw new Error("Not your piece");
  const legal = movesFor(state, from).find((m) => m.to === to);
  if (!legal) throw new Error("Illegal move");

  const color = mover.c;
  const target = state.board[to];
  const event = {
    n: state.ply + 1,
    color,
    from,
    to,
    capture: !!target,
  };

  if (!target) {
    // Public deduction: what could have made this move?
    if (!mover.rev) {
      mover.cand = mover.cand.filter((t) =>
        movesForType(state.board, from, t, color, mover.mv).some((m) => m.to === to && !m.capture)
      );
    }
    state.board[to] = mover;
    state.board[from] = null;
    mover.mv = true;
    state.sinceCombat++;
    maybePromote(state, mover, to, event);
  } else {
    const outcome = resolveCombat(mover.t, target.t);
    event.att = { id: mover.id, t: mover.t, c: mover.c };
    event.def = { id: target.id, t: target.t, c: target.c };
    event.outcome = outcome;
    reveal(mover);
    reveal(target);
    mover.mv = true;
    state.sinceCombat = 0;
    if (outcome === "att" || outcome === "flag") {
      state.board[to] = mover;
      state.board[from] = null;
      state.dead[target.c].push(target);
      maybePromote(state, mover, to, event);
    } else if (outcome === "def") {
      state.board[from] = null;
      state.dead[mover.c].push(mover);
    } else {
      state.board[from] = null;
      state.board[to] = null;
      state.dead[mover.c].push(mover);
      state.dead[target.c].push(target);
    }
  }

  state.ply++;
  state.turn = other(color);
  event.text = describeEvent(event);
  state.log.push(event);

  updateDeductions(state);
  checkEnd(state, color, event);
  return event;
}

function maybePromote(state, piece, to, event) {
  if (piece.t !== "P") return;
  const last = piece.c === "w" ? 7 : 0;
  if (rankOf(to) !== last) return;
  piece.t = "Q";
  piece.rev = true;
  piece.cand = ["Q"];
  event.promoted = true;
}

function checkEnd(state, mover, event) {
  if (state.winner) return;
  const kingDead = [...state.dead.w, ...state.dead.b].find((p) => p.t === "K");
  if (kingDead) {
    state.winner = other(kingDead.c);
    state.reason = event.outcome === "flag" ? "King captured" : "King lost in battle";
    return;
  }
  if (legalMoves(state, state.turn).length === 0) {
    state.winner = mover;
    state.reason = `${COLOR_NAME[state.turn]} has no legal moves`;
    return;
  }
  if (state.sinceCombat >= DRAW_AFTER_PLIES) {
    state.winner = "draw";
    state.reason = `${DRAW_AFTER_PLIES} moves without a battle`;
  }
}

// ---------------------------------------------------------------------------
// Public knowledge / deductions

/** How many pieces of each original type of `color` are publicly accounted for. */
export function accountedCounts(state, color) {
  const counts = {};
  const seen = (p) => {
    counts[p.orig] = (counts[p.orig] || 0) + 1;
  };
  for (const p of state.dead[color]) seen(p);
  for (const p of state.board) if (p && p.c === color && p.rev) seen(p);
  return counts;
}

/** Remove types from hidden pieces' candidate sets once all of them are accounted for. */
export function updateDeductions(state) {
  for (const color of ["w", "b"]) {
    const counts = accountedCounts(state, color);
    const gone = TYPE_ORDER.filter((t) => (counts[t] || 0) >= ARMY[t]);
    if (!gone.length) continue;
    for (const p of state.board) {
      if (!p || p.c !== color || p.rev) continue;
      const next = p.cand.filter((t) => !gone.includes(t));
      if (next.length) p.cand = next;
    }
  }
}

/**
 * Probability distribution over what hidden piece `p` could be, from public info.
 * Returns an object type -> probability.
 */
export function belief(state, p) {
  if (p.rev) return { [p.t]: 1 };
  const counts = accountedCounts(state, p.c);
  const w = {};
  let total = 0;
  for (const t of p.cand) {
    const left = Math.max(0, ARMY[t] - (counts[t] || 0));
    if (left > 0) {
      w[t] = left;
      total += left;
    }
  }
  if (total === 0) {
    for (const t of p.cand) {
      w[t] = 1;
      total++;
    }
  }
  const out = {};
  for (const t of Object.keys(w)) out[t] = w[t] / total;
  return out;
}

// ---------------------------------------------------------------------------
// Text

export function describeEvent(e) {
  const who = COLOR_NAME[e.color];
  const A = e.att && INFO[e.att.t].name;
  const D = e.def && INFO[e.def.t].name;
  const route = `${sqName(e.from)}\u2192${sqName(e.to)}`;
  if (!e.capture) {
    return `${who} moves ${route}${e.promoted ? " and promotes to a Queen" : ""}`;
  }
  const promo = e.promoted ? " and promotes to a Queen" : "";
  switch (e.outcome) {
    case "flag":
      return `${who} ${A} captures the King on ${sqName(e.to)}!`;
    case "att":
      if (e.def.t === "M" && e.att.t === "P") return `${who} Pawn defuses a Mine on ${sqName(e.to)}${promo}`;
      if (e.att.t === "P" && e.def.t === "Q") return `${who} Pawn assassinates the Queen on ${sqName(e.to)}${promo}`;
      return `${who} ${A} defeats ${D} on ${sqName(e.to)}${promo}`;
    case "def":
      if (e.def.t === "M") return `${who} ${A} hits a Mine on ${sqName(e.to)} and is destroyed`;
      return `${who} ${A} attacks ${D} on ${sqName(e.to)} and is destroyed`;
    default:
      return `${who} ${A} and ${D} destroy each other on ${sqName(e.to)}`;
  }
}

export function moveCount(state, color) {
  return legalMoves(state, color).length;
}
