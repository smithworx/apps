import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import vm from "node:vm";
import fs from "node:fs";

const require = createRequire(import.meta.url);
const CC = require("../js/logic.js");

const g = (...vals) => vals.map((value, i) => ({ pid: "p" + i, value }));

test("parseNum handles commas, spaces, junk", () => {
  assert.equal(CC.parseNum("1,843"), 1843);
  assert.equal(CC.parseNum(" 52 "), 52);
  assert.equal(CC.parseNum("-3.5"), -3.5);
  assert.ok(Number.isNaN(CC.parseNum("abc")));
  assert.ok(Number.isNaN(CC.parseNum("")));
  assert.ok(Number.isNaN(CC.parseNum("12abc")));
});

test("fmt: years have no separator", () => {
  assert.equal(CC.fmt(1843, { year: true }), "1843");
  assert.equal(CC.fmt(29032), "29,032");
});

test("odds: odd count centers 2:1 and grows outward", () => {
  const slots = CC.buildSlots(g(10, 20, 30, 40, 50, 60, 70));
  assert.deepEqual(slots.map((s) => s.odds), [6, 5, 4, 3, 2, 3, 4, 5]);
});

test("odds: even count gives the two middle slots 2:1", () => {
  const slots = CC.buildSlots(g(1, 2, 3, 4));
  assert.deepEqual(slots.map((s) => s.odds), [6, 3, 2, 2, 3]);
});

test("odds are capped at 5:1", () => {
  const slots = CC.buildSlots(g(...Array.from({ length: 13 }, (_, i) => i + 1)));
  assert.equal(Math.max(...slots.slice(1).map((s) => s.odds)), 5);
});

test("slots sort low to high and merge equal guesses", () => {
  const slots = CC.buildSlots([
    { pid: "a", value: 50 },
    { pid: "b", value: 10 },
    { pid: "c", value: 50 },
  ]);
  assert.equal(slots.length, 3);
  assert.deepEqual(slots[1].pids, ["b"]);
  assert.deepEqual(slots[2].pids, ["a", "c"]);
  assert.deepEqual(slots.slice(1).map((s) => s.odds), [2, 2]);
});

test("a single guess still works", () => {
  const slots = CC.buildSlots(g(40));
  assert.deepEqual(slots.map((s) => s.odds), [6, 2]);
});

test("winning slot is closest without going over", () => {
  const slots = CC.buildSlots(g(10, 20, 30));
  assert.equal(CC.winningSlot(slots, 25), 2); // 20
  assert.equal(CC.winningSlot(slots, 20), 2); // exact counts
  assert.equal(CC.winningSlot(slots, 999), 3);
});

test("when every guess is too high the low slot wins", () => {
  const slots = CC.buildSlots(g(10, 20, 30));
  assert.equal(CC.winningSlot(slots, 5), 0);
});

test("no guesses at all: low slot wins", () => {
  const slots = CC.buildSlots([]);
  assert.equal(slots.length, 1);
  assert.equal(CC.winningSlot(slots, 5), 0);
});

test("scoring: chips pay 100 x odds, author gets a 200 bonus", () => {
  const slots = CC.buildSlots(g(10, 20, 30)); // odds 6 | 3 2 3
  const win = CC.winningSlot(slots, 25); // slot 2 (value 20, odds 2)
  const bets = { p0: [2, 2], p1: [1, 3], p2: [2] };
  const out = CC.scoreRound(slots, bets, win, 1);
  assert.equal(out.p0, 400); // two chips on 2:1
  assert.equal(out.p1, 200); // author of 20, no winning chips
  assert.equal(out.p2, 200);
});

test("scoring: low slot pays 6:1 and has no author bonus", () => {
  const slots = CC.buildSlots(g(10, 20));
  const out = CC.scoreRound(slots, { p0: [0, 1], p1: [0] }, CC.winningSlot(slots, 1), 1);
  assert.equal(out.p0, 600);
  assert.equal(out.p1, 600);
});

test("scoring: multiplier applies to chips and bonus", () => {
  const slots = CC.buildSlots(g(10));
  const out = CC.scoreRound(slots, { p0: [1] }, 1, 2);
  assert.equal(out.p0, 100 * 2 * 2 + 200 * 2);
});

test("only two chips count", () => {
  const slots = CC.buildSlots(g(10, 20, 30));
  const out = CC.scoreRound(slots, { x: [2, 2, 2, 2] }, 2, 1);
  assert.equal(out.x, 400);
});

test("last two rounds are double", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((r) => CC.multiplier(r, 7)), [1, 1, 1, 1, 1, 2, 2]);
  assert.equal(CC.multiplier(0, 3), 1);
});

test("parseCustom", () => {
  const { questions, errors } = CC.parseCustom(
    "How old is Grandpa? | 78\n\nHow many cousins are here | lots\nbad line\nno number | x"
  );
  assert.equal(questions.length, 1);
  assert.equal(questions[0].a, 78);
  assert.equal(errors.length, 3);
});

test("codes are 4 safe letters", () => {
  for (let i = 0; i < 50; i++) assert.match(CC.genCode(), /^[A-HJKMN-Z]{4}$/);
  assert.equal(CC.cleanCode("a1b-cd e"), "ABCD");
});

test("ranking sorts by score, stable on ties", () => {
  const r = CC.ranking([
    { name: "a", score: 5 },
    { name: "b", score: 9 },
    { name: "c", score: 5 },
  ]);
  assert.deepEqual(r.map((p) => p.name), ["b", "a", "c"]);
});

test("question packs are well formed", () => {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(new URL("../data/questions.js", import.meta.url), "utf8"), ctx);
  const packs = ctx.window.CC_PACKS;
  assert.ok(packs.length >= 3);
  const ids = new Set();
  for (const p of packs) {
    assert.ok(!ids.has(p.id), "duplicate pack id " + p.id);
    ids.add(p.id);
    assert.ok(p.questions.length >= 8, p.id + " has enough questions");
    for (const q of p.questions) {
      assert.equal(typeof q.q, "string");
      assert.ok(Number.isFinite(q.a), q.q);
      if (q.year) assert.ok(Number.isInteger(q.a) && q.a > 0 && q.a < 2100, q.q);
    }
  }
});
