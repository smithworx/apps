// Stratagem computer opponent. It never reads the human's hidden piece types:
// it reasons from public knowledge (revealed pieces, observed movement, counts).

import {
  belief,
  fileOf,
  legalMoves,
  movesForType,
  other,
  rankOf,
  resolveCombat,
  smartSetup,
} from "./rules.js";

export const LEVELS = {
  easy: { label: "Easy", noise: 2.5, danger: 0, kingSafety: 0, hunt: 0.2, greed: 0.6 },
  normal: { label: "Normal", noise: 0.7, danger: 0.7, kingSafety: 0.5, hunt: 0.5, greed: 1 },
  hard: { label: "Hard", noise: 0.15, danger: 1, kingSafety: 1, hunt: 0.8, greed: 1 },
};

// Material value of own pieces (what is lost if they die).
const VAL = { K: 60, Q: 9, R: 5, B: 3, N: 3, P: 1, M: 3 };
const WIN = 100;

export function aiSetup(rng = Math.random) {
  return smartSetup(rng);
}

/** Expected material swing (from the attacker's view) of attacking a piece with true type `att`. */
function attackValue(att, dist) {
  let ev = 0;
  for (const [t, p] of Object.entries(dist)) {
    const out = resolveCombat(att, t);
    let v;
    if (out === "flag") v = WIN;
    else if (out === "att") v = VAL[t];
    else if (out === "tie") v = VAL[t] - VAL[att];
    else v = -VAL[att]; // losing the king loses the game, VAL.K is large
    ev += p * v;
  }
  return ev;
}

/**
 * Expected loss of leaving `mine` (true type) on `dest`, from enemy attackers
 * as the AI believes they might be. Board is a hypothetical array.
 */
function threatAt(state, board, dest, mine, enemyColor) {
  let worst = 0;
  for (let s = 0; s < 64; s++) {
    const h = board[s];
    if (!h || h.c !== enemyColor) continue;
    const dist = belief(state, h);
    let loss = 0;
    for (const [t, p] of Object.entries(dist)) {
      if (t === "M") continue;
      const reach = movesForType(board, s, t, h.c, h.mv).some((m) => m.to === dest && m.capture);
      if (!reach) continue;
      const out = resolveCombat(t, mine);
      if (out === "att" || out === "flag") loss += p * VAL[mine];
      else if (out === "tie") loss += p * Math.max(0, VAL[mine] - VAL[t]) * 0.8;
    }
    // The enemy only has one move: track the single biggest threat, plus a little for pile-ons.
    worst = Math.max(worst, loss) + Math.min(worst, loss) * 0.25;
  }
  return worst;
}

function kingProbability(state, p) {
  return belief(state, p).K || 0;
}

export function chooseMove(state, color, level = "normal", rng = Math.random) {
  const cfg = LEVELS[level] || LEVELS.normal;
  const moves = legalMoves(state, color);
  if (!moves.length) return null;
  const enemy = other(color);

  // Hidden enemy pieces weighted by how likely they are to be the king.
  const targets = [];
  for (let s = 0; s < 64; s++) {
    const p = state.board[s];
    if (p && p.c === enemy && !p.rev) {
      const pk = kingProbability(state, p);
      if (pk > 0) targets.push({ s, pk });
    }
  }

  const last = state.log.filter((e) => e.color === color).slice(-1)[0];

  const kingSq = state.board.findIndex((p) => p && p.c === color && p.t === "K");

  let best = null;
  let bestScore = -Infinity;
  for (const m of moves) {
    const mine = state.board[m.from];
    const target = state.board[m.to];
    let score = 0;

    if (target) {
      const dist = belief(state, target);
      score += attackValue(mine.t, dist) * cfg.greed;
      // A won fight reveals our piece: small tax so we prefer cheap probes with cheap pieces.
      score -= 0.15 * VAL[mine.t];
      // Retaliation after winning, on the destination square.
      if (cfg.danger) {
        const after = state.board.slice();
        after[m.to] = mine;
        after[m.from] = null;
        score -= cfg.danger * 0.35 * threatAt(state, after, m.to, mine.t, enemy);
      }
    } else {
      const fr = rankOf(m.from);
      const tr = rankOf(m.to);
      const adv = color === "w" ? tr - fr : fr - tr;
      score += adv * (mine.t === "K" ? -0.1 : 0.12);
      // Centre control.
      const cf = 3.5 - Math.abs(fileOf(m.to) - 3.5);
      const cr = 3.5 - Math.abs(tr - 3.5);
      score += (cf + cr) * 0.04;

      if (cfg.danger) {
        const after = state.board.slice();
        after[m.to] = mine;
        after[m.from] = null;
        const before = threatAt(state, state.board, m.from, mine.t, enemy);
        const now = threatAt(state, after, m.to, mine.t, enemy);
        score += cfg.danger * (before - now) * 1.1 - cfg.danger * now * 0.4;
      }

      // Hunt: drift toward hidden enemy pieces that might be the king.
      if (cfg.hunt && mine.t !== "K" && mine.t !== "P") {
        let pull = 0;
        for (const t of targets) {
          const d = Math.max(Math.abs(fileOf(t.s) - fileOf(m.to)), Math.abs(rankOf(t.s) - rankOf(m.to)));
          const d0 = Math.max(Math.abs(fileOf(t.s) - fileOf(m.from)), Math.abs(rankOf(t.s) - rankOf(m.from)));
          pull += t.pk * (d0 - d);
        }
        score += cfg.hunt * pull * (VAL[mine.t] >= 5 ? 0.9 : 0.5);
      }
      // Pawns about to promote are great.
      if (mine.t === "P") {
        const toGo = color === "w" ? 7 - tr : tr;
        if (toGo === 0) score += 6;
        else if (toGo <= 2) score += 0.6;
      }
      // Keep the king home unless it must flee.
      if (mine.t === "K") score -= 0.8;
      // Don't undo our last move.
      if (last && last.from === m.to && last.to === m.from) score -= 1.2;
    }

    // King safety: how reachable is our king after this move? A hidden king is
    // attacked less often than a revealed one, so scale accordingly.
    if (cfg.kingSafety) {
      const after = state.board.slice();
      after[m.to] = mine;
      after[m.from] = null;
      const kSq = mine.t === "K" ? m.to : kingSq;
      if (kSq >= 0 && after[kSq]) {
        const exposed = threatAt(state, after, kSq, "K", enemy);
        const factor = after[kSq].rev ? 1 : 0.12;
        score -= cfg.kingSafety * exposed * factor;
      }
    }

    score += (rng() - 0.5) * 2 * cfg.noise;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}
