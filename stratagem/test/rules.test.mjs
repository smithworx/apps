import test from "node:test";
import assert from "node:assert/strict";
import {
  ARMY,
  applyMove,
  belief,
  classicSetup,
  createGame,
  fortressSetup,
  isValidSetup,
  legalMoves,
  movesFor,
  newPiece,
  resolveCombat,
  shuffleSetup,
  smartSetup,
  sq,
} from "../js/rules.js";
import { aiSetup, chooseMove } from "../js/ai.js";

// Deterministic RNG
function rngFrom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Build a bare state with just the listed pieces: [color, type, 'e4'] */
function bare(pieces, turn = "w") {
  const state = createGame(classicSetup(), classicSetup());
  state.board.fill(null);
  state.dead = { w: [], b: [] };
  state.log = [];
  state.turn = turn;
  for (const [c, t, name] of pieces) {
    const s = sq("abcdefgh".indexOf(name[0]), Number(name[1]) - 1);
    state.board[s] = newPiece(state, c, t);
  }
  return state;
}
const S = (name) => sq("abcdefgh".indexOf(name[0]), Number(name[1]) - 1);

test("setups are valid and complete armies", () => {
  for (const s of [classicSetup(), fortressSetup(), shuffleSetup(), smartSetup(), aiSetup()]) {
    assert.ok(isValidSetup(s));
    assert.equal(s.length, 16);
  }
  assert.equal(Object.values(ARMY).reduce((a, b) => a + b, 0), 16);
});

test("King must start on the home rank", () => {
  const bad = classicSetup();
  [bad[4], bad[12]] = [bad[12], bad[4]]; // king onto the second rank
  assert.equal(isValidSetup(bad), false);
  for (let i = 0; i < 200; i++) assert.ok(shuffleSetup(rngFrom(i)).indexOf("K") < 8);
  assert.throws(() => createGame(bad, classicSetup()));
});

test("no piece can reach the enemy king on move one", () => {
  for (let i = 0; i < 100; i++) {
    const rng = rngFrom(300 + i);
    const g = createGame(shuffleSetup(rng), shuffleSetup(rng));
    const bk = g.board.findIndex((p) => p && p.c === "b" && p.t === "K");
    assert.ok(!legalMoves(g, "w").some((m) => m.to === bk));
  }
});

test("initial game has 16 pieces per side and white moves first", () => {
  const g = createGame(classicSetup(), classicSetup());
  assert.equal(g.board.filter((p) => p && p.c === "w").length, 16);
  assert.equal(g.board.filter((p) => p && p.c === "b").length, 16);
  assert.equal(g.turn, "w");
  assert.ok(g.board[S("a1")].c === "w" && g.board[S("a8")].c === "b");
});

test("combat table", () => {
  assert.equal(resolveCombat("Q", "R"), "att");
  assert.equal(resolveCombat("R", "Q"), "def");
  assert.equal(resolveCombat("N", "B"), "tie");
  assert.equal(resolveCombat("B", "B"), "tie");
  assert.equal(resolveCombat("P", "Q"), "att"); // assassin
  assert.equal(resolveCombat("Q", "P"), "att");
  assert.equal(resolveCombat("P", "M"), "att"); // defuse
  assert.equal(resolveCombat("Q", "M"), "def"); // detonate
  assert.equal(resolveCombat("P", "K"), "flag"); // any attacker takes the king
  assert.equal(resolveCombat("K", "K"), "flag");
  assert.equal(resolveCombat("K", "N"), "att");
  assert.equal(resolveCombat("K", "R"), "def");
});

test("pawn moves: single, double from unmoved, diagonal capture only", () => {
  const g = bare([["w", "P", "e2"], ["b", "N", "d3"], ["b", "N", "e3"], ["w", "K", "a1"], ["b", "K", "h8"]]);
  const m = movesFor(g, S("e2"));
  // forward blocked by e3, diagonal capture on d3 only
  assert.deepEqual(m.map((x) => x.to).sort(), [S("d3")]);
  const g2 = bare([["w", "P", "e2"], ["w", "K", "a1"], ["b", "K", "h8"]]);
  assert.deepEqual(movesFor(g2, S("e2")).map((x) => x.to).sort((a, b) => a - b), [S("e3"), S("e4")]);
  g2.board[S("e2")].mv = true;
  assert.deepEqual(movesFor(g2, S("e2")).map((x) => x.to), [S("e3")]);
});

test("mines never move and sliders are blocked", () => {
  const g = bare([["w", "M", "a1"], ["w", "R", "a2"], ["w", "P", "a4"], ["b", "K", "h8"], ["w", "K", "h1"]]);
  assert.equal(movesFor(g, S("a1")).length, 0);
  const rook = movesFor(g, S("a2")).map((x) => x.to);
  assert.ok(rook.includes(S("a3")));
  assert.ok(!rook.includes(S("a4")));
  assert.ok(!rook.includes(S("a1")));
});

test("attacker wins: moves into square, both revealed, defender dead", () => {
  const g = bare([["w", "R", "a1"], ["b", "N", "a5"], ["w", "K", "h1"], ["b", "K", "h8"]]);
  const ev = applyMove(g, { from: S("a1"), to: S("a5") });
  assert.equal(ev.outcome, "att");
  assert.equal(g.board[S("a5")].t, "R");
  assert.ok(g.board[S("a5")].rev);
  assert.equal(g.dead.b.length, 1);
  assert.equal(g.board[S("a1")], null);
  assert.equal(g.turn, "b");
});

test("defender wins: attacker removed, defender stays and is revealed", () => {
  const g = bare([["w", "N", "a1"], ["b", "Q", "b3"], ["w", "K", "h1"], ["b", "K", "h8"]]);
  const ev = applyMove(g, { from: S("a1"), to: S("b3") });
  assert.equal(ev.outcome, "def");
  assert.equal(g.board[S("b3")].t, "Q");
  assert.ok(g.board[S("b3")].rev);
  assert.equal(g.dead.w.length, 1);
});

test("tie destroys both", () => {
  const g = bare([["w", "N", "a1"], ["b", "B", "b3"], ["w", "K", "h1"], ["b", "K", "h8"]]);
  applyMove(g, { from: S("a1"), to: S("b3") });
  assert.equal(g.board[S("b3")], null);
  assert.equal(g.board[S("a1")], null);
  assert.equal(g.dead.w.length + g.dead.b.length, 2);
  assert.equal(g.winner, null);
});

test("mine: pawn defuses, others die, mine stays revealed", () => {
  const g = bare([["w", "P", "a2"], ["b", "M", "b3"], ["w", "K", "h1"], ["b", "K", "h8"]]);
  const ev = applyMove(g, { from: S("a2"), to: S("b3") });
  assert.equal(ev.outcome, "att");
  assert.equal(g.board[S("b3")].t, "P");

  const g2 = bare([["w", "Q", "a1"], ["b", "M", "a5"], ["w", "K", "h1"], ["b", "K", "h8"]]);
  const ev2 = applyMove(g2, { from: S("a1"), to: S("a5") });
  assert.equal(ev2.outcome, "def");
  assert.equal(g2.board[S("a5")].t, "M");
  assert.ok(g2.board[S("a5")].rev);
  assert.equal(g2.board[S("a1")], null);
});

test("capturing the king wins; king dying in battle loses", () => {
  const g = bare([["w", "P", "a2"], ["b", "K", "b3"], ["w", "K", "h1"]]);
  applyMove(g, { from: S("a2"), to: S("b3") });
  assert.equal(g.winner, "w");
  assert.match(g.reason, /King captured/);

  const g2 = bare([["w", "K", "a1"], ["b", "R", "a2"], ["b", "K", "h8"]]);
  applyMove(g2, { from: S("a1"), to: S("a2") });
  assert.equal(g2.winner, "b");
  assert.match(g2.reason, /battle/);
});

test("no legal moves loses for the player to move", () => {
  const g = bare([["w", "Q", "a1"], ["b", "K", "h8"], ["w", "K", "h1"], ["b", "M", "g8"]]);
  g.board[S("h8")].mv = true;
  // Black has only a king boxed in by its own mine and edges? Give it no moves by blocking with own pieces.
  g.board[S("h7")] = newPiece(g, "b", "M");
  g.board[S("g7")] = newPiece(g, "b", "M");
  applyMove(g, { from: S("a1"), to: S("a2") });
  assert.equal(g.winner, "w");
  assert.match(g.reason, /no legal moves/);
});

test("pawn promotes to a revealed queen on the last rank", () => {
  const g = bare([["w", "P", "a7"], ["w", "K", "h1"], ["b", "K", "h8"]]);
  g.board[S("a7")].mv = true;
  const ev = applyMove(g, { from: S("a7"), to: S("a8") });
  assert.ok(ev.promoted);
  const q = g.board[S("a8")];
  assert.equal(q.t, "Q");
  assert.ok(q.rev);
});

test("observed moves narrow what a hidden piece can be", () => {
  const g = bare([["w", "K", "a1"], ["b", "K", "h8"], ["w", "N", "b1"], ["w", "R", "c1"], ["w", "M", "g1"]]);
  applyMove(g, { from: S("b1"), to: S("c3") });
  const knight = g.board[S("c3")];
  assert.deepEqual(knight.cand, ["N"]);
  g.turn = "w";
  applyMove(g, { from: S("c1"), to: S("c2") });
  const rook = g.board[S("c2")];
  assert.ok(!rook.cand.includes("M"));
  assert.ok(!rook.cand.includes("N"));
  assert.ok(rook.cand.includes("R") && rook.cand.includes("K"));
  const dist = belief(g, rook);
  assert.ok(Math.abs(Object.values(dist).reduce((a, b) => a + b, 0) - 1) < 1e-9);
});

test("once all of a type are accounted for, hidden pieces can't be that type", () => {
  const g = createGame(classicSetup(), classicSetup());
  // Reveal both white queens' worth: only one queen exists. Simulate it dying.
  const q = g.board.find((p) => p && p.c === "w" && p.t === "Q");
  g.board[g.board.indexOf(q)] = null;
  q.rev = true;
  g.dead.w.push(q);
  // Trigger deductions through a legal move.
  applyMove(g, { from: S("a2"), to: S("a3") });
  const hiddenWhite = g.board.filter((p) => p && p.c === "w" && !p.rev);
  assert.ok(hiddenWhite.every((p) => !p.cand.includes("Q")));
});

test("AI never wins by reading hidden info: belief ignores true type", () => {
  const g = createGame(classicSetup(), classicSetup());
  const hidden = g.board[S("e8")]; // black king
  const before = JSON.stringify(belief(g, hidden));
  hidden.t = "P"; // change the secret truth
  assert.equal(JSON.stringify(belief(g, hidden)), before);
});

test("full AI vs AI games always terminate legally", () => {
  const levels = ["easy", "normal", "hard"];
  let decisive = 0;
  const games = 24;
  for (let i = 0; i < games; i++) {
    const rng = rngFrom(1000 + i);
    const g = createGame(aiSetup(rng), aiSetup(rng));
    let guard = 0;
    while (!g.winner && guard++ < 1200) {
      const level = levels[(i + (g.turn === "w" ? 0 : 1)) % 3];
      const m = chooseMove(g, g.turn, level, rng);
      assert.ok(m, "AI must return a move when moves exist");
      assert.ok(legalMoves(g).some((x) => x.from === m.from && x.to === m.to));
      applyMove(g, m);
    }
    assert.ok(g.winner, `game ${i} did not finish`);
    if (g.winner !== "draw") decisive++;
  }
  assert.ok(decisive >= games * 0.5, `too many draws: ${decisive}/${games} decisive`);
});

test("hard AI beats easy AI more often than not", () => {
  let hardWins = 0;
  let easyWins = 0;
  for (let i = 0; i < 40; i++) {
    const rng = rngFrom(5000 + i);
    const hardIsWhite = i % 2 === 0;
    const g = createGame(aiSetup(rng), aiSetup(rng));
    let guard = 0;
    while (!g.winner && guard++ < 1200) {
      const hardTurn = (g.turn === "w") === hardIsWhite;
      applyMove(g, chooseMove(g, g.turn, hardTurn ? "hard" : "easy", rng));
    }
    if (g.winner === "draw") continue;
    const hardWon = (g.winner === "w") === hardIsWhite;
    if (hardWon) hardWins++;
    else easyWins++;
  }
  assert.ok(hardWins > easyWins, `hard ${hardWins} vs easy ${easyWins}`);
});
