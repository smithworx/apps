import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import vm from "node:vm";
import fs from "node:fs";

const require = createRequire(import.meta.url);
const SF = require("../js/logic.js");

/** Small deterministic RNG (mulberry32). */
function rng(seed = 1) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const deck = () => SF.makeDeck(["a", "b", "c", "d"], rng(3));
const mk = (n, settings = {}, seed = 7) =>
  SF.createGame({
    names: Array.from({ length: n }, (_, i) => "P" + (i + 1)),
    settings: Object.assign({ twists: false }, settings),
    deck: deck(),
    voices: ["a robot"],
    rand: rng(seed),
  });

test("cleanNames trims, drops blanks, makes duplicates unique", () => {
  assert.deepEqual(SF.cleanNames([" Sam ", "", "sam", "Ann", "SAM"]), ["Sam", "sam 2", "Ann", "SAM 3"]);
});

test("deck never repeats before every card is drawn", () => {
  const d = SF.makeDeck([1, 2, 3, 4, 5], rng(9));
  for (let lap = 0; lap < 4; lap++) {
    const seen = new Set();
    for (let i = 0; i < 5; i++) seen.add(d.draw());
    assert.equal(seen.size, 5);
  }
});

test("deck does not repeat across the reshuffle seam", () => {
  const d = SF.makeDeck([1, 2], rng(5));
  let prev = d.draw();
  for (let i = 0; i < 50; i++) {
    const next = d.draw();
    assert.notEqual(next, prev);
    prev = next;
  }
});

test("nextIndex steps around the circle and skips players who are out", () => {
  const ps = [{ out: false }, { out: true }, { out: false }, { out: false }];
  assert.equal(SF.nextIndex(ps, 0, 1, 1), 2);
  assert.equal(SF.nextIndex(ps, 0, 1, 2), 3);
  assert.equal(SF.nextIndex(ps, 0, -1, 1), 3);
  assert.equal(SF.nextIndex(ps, 2, -1, 1), 0);
});

test("fuse length stays in range and grows with the circle", () => {
  for (const len of Object.keys(SF.FUSE)) {
    const [lo, hi] = SF.FUSE[len];
    assert.ok(SF.fuseSeconds(len, 2, () => 0) >= lo);
    assert.ok(SF.fuseSeconds(len, 40, () => 0.999) <= hi * 1.8);
  }
  assert.ok(SF.fuseSeconds("medium", 12, () => 0.5) > SF.fuseSeconds("medium", 3, () => 0.5));
});

test("heat and tick gap: tense speeds up, sneaky hides until the last second", () => {
  assert.equal(SF.heatOf(30, true), 0);
  assert.equal(SF.heatOf(0, true), 1);
  assert.equal(SF.heatOf(5, false), 0);
  assert.ok(SF.heatOf(0.2, false) > 0.5);
  assert.ok(SF.tickGap(1, true) < SF.tickGap(9, true));
  assert.equal(SF.tickGap(20, false), SF.tickGap(5, false));
});

test("round 1 starts with an active player and the first turn has no twist", () => {
  const g = SF.createGame({ names: ["A", "B", "C"], settings: { twists: true }, deck: deck(), rand: rng(11) });
  assert.equal(g.phase, "ready");
  SF.startPlay(g);
  assert.equal(g.phase, "play");
  assert.equal(g.turn.twist, null);
  assert.ok(g.turn.prompt);
});

test("pass moves clockwise and counts passes", () => {
  const g = mk(4);
  SF.startPlay(g);
  const start = g.holder;
  const r = SF.pass(g);
  assert.equal(r.ok, true);
  assert.equal(g.holder, (start + 1) % 4);
  assert.equal(g.passes, 1);
});

test("reverse flips direction for good, skip jumps two, wild needs a target", () => {
  const g = mk(5);
  SF.startPlay(g);
  const h = g.holder;

  g.turn.twist = { type: "reverse" };
  assert.deepEqual(SF.previewNext(g), { any: false, index: (h + 4) % 5 });
  SF.pass(g);
  assert.equal(g.dir, -1);
  assert.equal(g.holder, (h + 4) % 5);

  g.turn.twist = { type: "skip" };
  const h2 = g.holder;
  SF.pass(g);
  assert.equal(g.holder, (h2 - 2 + 5) % 5);

  g.turn.twist = { type: "wild" };
  assert.deepEqual(SF.previewNext(g), { any: true });
  assert.equal(SF.pass(g).needTarget, true);
  assert.equal(SF.pass(g, g.holder).needTarget, true);
  const target = (g.holder + 2) % 5;
  assert.equal(SF.pass(g, target).ok, true);
  assert.equal(g.holder, target);
});

test("twists never pick reverse/skip/wild with fewer than 3 players in", () => {
  const rand = rng(21);
  for (let i = 0; i < 400; i++) {
    const t = SF.rollTwist({ active: 2, voices: ["a robot"], rand: () => (i % 2 ? rand() : 0) });
    if (t) assert.ok(!["reverse", "skip", "wild"].includes(t.type), t.type);
  }
});

test("rolled twists carry text, and voice twists name the voice", () => {
  let seen = new Set();
  const rand = rng(4);
  for (let i = 0; i < 600; i++) {
    const t = SF.rollTwist({ active: 6, voices: ["a pirate"], rand });
    if (!t) continue;
    seen.add(t.type);
    assert.ok(t.text.length > 3);
    if (t.type === "voice") assert.match(t.text, /a pirate/);
  }
  assert.equal(seen.size, 6);
});

test("freeze twist stops the fuse, overheat triples it", () => {
  const g = mk(3);
  SF.startPlay(g);
  const before = g.fuse;
  g.turn.twist = { type: "freeze", rate: 0 };
  g.rate = 0;
  SF.tick(g, 2);
  assert.equal(g.fuse, before);
  g.rate = 3;
  SF.tick(g, 1);
  assert.ok(Math.abs(g.fuse - (before - 3)) < 1e-9);
});

test("tick to zero explodes the holder; last-one-standing costs a life", () => {
  const g = mk(3, { mode: "last", lives: 2 });
  SF.startPlay(g);
  const victim = g.holder;
  const r = SF.tick(g, 999);
  assert.equal(r.boom, true);
  assert.equal(r.index, victim);
  assert.equal(g.phase, "boom");
  assert.equal(g.players[victim].lives, 1);
  assert.equal(g.players[victim].scorches, 1);
  assert.equal(g.players[victim].out, false);
  assert.equal(r.eliminated, false);
});

test("the player who got blown up starts the next round, and the deck keeps going", () => {
  const g = mk(3, { mode: "last", lives: 2 });
  SF.startPlay(g);
  SF.pass(g);
  const victim = g.holder;
  SF.tick(g, 999);
  SF.afterBoom(g);
  assert.equal(g.phase, "ready");
  assert.equal(g.round, 2);
  assert.equal(g.holder, victim);
  assert.equal(g.dir, 1);
  assert.equal(g.passes, 0);
});

test("nope shaves the fuse and can set the bomb off", () => {
  const g = mk(3);
  SF.startPlay(g);
  const before = g.fuse;
  assert.equal(SF.nope(g).boom, false);
  assert.ok(Math.abs(g.fuse - (before - SF.NOPE_COST)) < 1e-9);
  g.fuse = 1;
  assert.equal(SF.nope(g).boom, true);
});

test("last one standing: players go out at 0 lives, game ends with one left", () => {
  const g = mk(3, { mode: "last", lives: 1 });
  SF.startPlay(g);
  const first = g.holder;
  let r = SF.tick(g, 999);
  assert.equal(r.eliminated, true);
  assert.equal(r.over, false);
  assert.equal(g.players[first].out, true);
  SF.afterBoom(g);
  assert.notEqual(g.holder, first, "an eliminated player never holds the bomb");
  SF.startPlay(g);
  const second = g.holder;
  r = SF.tick(g, 999);
  assert.equal(r.over, true);
  SF.afterBoom(g);
  assert.equal(g.phase, "over");
  const rank = SF.ranking(g);
  assert.equal(rank[0].rank, 1);
  assert.equal(rank[0].out, false);
  assert.equal(rank[2].index, first);
  assert.equal(rank[1].index, second);
  assert.equal(SF.winners(g).length, 1);
});

test("eliminated players are skipped when passing", () => {
  const g = mk(4, { mode: "last", lives: 1 });
  SF.startPlay(g);
  const out = (g.holder + 1) % 4;
  g.players[out].out = true;
  const h = g.holder;
  SF.pass(g);
  assert.equal(g.holder, (h + 2) % 4);
});

test("party mode: fixed number of booms, fewest scorches win, ties share", () => {
  const g = mk(3, { mode: "party", rounds: 3 });
  for (let i = 0; i < 3; i++) {
    SF.startPlay(g);
    const r = SF.tick(g, 999);
    assert.equal(r.eliminated, false);
    if (i < 2) {
      assert.equal(r.over, false);
      SF.afterBoom(g);
    } else {
      assert.equal(r.over, true);
    }
  }
  SF.afterBoom(g);
  assert.equal(g.phase, "over");
  assert.equal(g.players.reduce((s, p) => s + p.scorches, 0), 3);
  assert.equal(g.players.every((p) => !p.out), true);
  const rank = SF.ranking(g);
  assert.equal(rank.length, 3);
  assert.ok(rank[0].scorches <= rank[1].scorches && rank[1].scorches <= rank[2].scorches);
  assert.ok(SF.winners(g).every((w) => w.scorches === rank[0].scorches));
});

test("a full simulated game with twists always terminates and stays consistent", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const n = 2 + (seed % 9);
    const rand = rng(seed);
    const g = SF.createGame({
      names: Array.from({ length: n }, (_, i) => "P" + i),
      settings: { mode: seed % 2 ? "last" : "party", lives: 2, rounds: 7, twists: true },
      deck: SF.makeDeck(["x", "y", "z"], rand),
      voices: ["a robot"],
      rand,
    });
    let guard = 0;
    while (g.phase !== "over" && guard++ < 5000) {
      if (g.phase === "ready") SF.startPlay(g);
      else if (g.phase === "play") {
        const roll = rand();
        let res = { boom: false };
        if (roll < 0.55) {
          const t = g.turn.twist;
          const target = t && t.type === "wild" ? [...g.players.keys()].find((i) => i !== g.holder && !g.players[i].out) : undefined;
          SF.pass(g, target);
        } else if (roll < 0.62) res = SF.nope(g);
        else res = SF.tick(g, 1.3);
        if (res.boom) assert.equal(g.phase, "boom");
        else assert.ok(!g.players[g.holder].out, "holder is never out while playing");
      } else if (g.phase === "boom") SF.afterBoom(g);
    }
    assert.equal(g.phase, "over", `seed ${seed} finished`);
    assert.ok(SF.winners(g).length >= 1);
  }
});

test("estimates are sane", () => {
  const s = { mode: "last", lives: 3, fuse: "medium", rounds: 10 };
  assert.ok(SF.estimateMinutes(s, 4) >= 1);
  assert.ok(SF.estimateMinutes(s, 12) > SF.estimateMinutes(s, 4));
  assert.equal(SF.estimateBooms({ mode: "party", rounds: 9 }, 20), 9);
  assert.ok(SF.suggestLives(4) > SF.suggestLives(20));
});

test("prompt data is well formed", () => {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(new URL("../data/prompts.js", import.meta.url), "utf8"), ctx);
  const D = ctx.window.SF_DATA;
  const ids = new Set();
  for (const p of D.packs) {
    assert.ok(!ids.has(p.id));
    ids.add(p.id);
    assert.ok(p.emoji && p.name);
    assert.ok(p.items.length >= 15, p.id);
    assert.equal(new Set(p.items).size, p.items.length, "no duplicate prompts in " + p.id);
  }
  assert.ok(D.dares.length >= 25);
  assert.ok(D.voices.length >= 10);
});
