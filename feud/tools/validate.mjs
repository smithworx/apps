// Checks feud/data/games.js against the data rules. Run: node feud/tools/validate.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const MAX_ANSWER_LEN = 24;
const MIN_ANSWERS = 4;
const MAX_ANSWERS = 8;
const ROUNDS = 5;
const FAST_MONEY = 5;

const file = join(dirname(fileURLToPath(import.meta.url)), "..", "data", "games.js");
const sandbox = { window: {} };
vm.runInNewContext(readFileSync(file, "utf8"), sandbox, { filename: file });
const games = sandbox.window.FEUD_GAMES;

const errors = [];
const warnings = [];
const ids = new Set();
const questions = new Map();
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

if (!Array.isArray(games) || !games.length) {
  console.error("window.FEUD_GAMES is missing or empty");
  process.exit(1);
}

function checkQuestion(where, q) {
  if (!q.q || typeof q.q !== "string") errors.push(`${where}: missing question text`);
  const key = norm(q.q || "");
  if (questions.has(key)) errors.push(`${where}: duplicate question (also in ${questions.get(key)}): "${q.q}"`);
  questions.set(key, where);

  const answers = q.answers || [];
  if (answers.length < MIN_ANSWERS || answers.length > MAX_ANSWERS) {
    errors.push(`${where}: has ${answers.length} answers (need ${MIN_ANSWERS}-${MAX_ANSWERS})`);
  }
  let total = 0;
  const seen = new Set();
  answers.forEach((a, i) => {
    if (!a.a || typeof a.p !== "number" || a.p <= 0) errors.push(`${where} #${i + 1}: needs text and positive points`);
    if (a.a && a.a.length > MAX_ANSWER_LEN) errors.push(`${where} #${i + 1}: "${a.a}" is ${a.a.length} chars (max ${MAX_ANSWER_LEN})`);
    if (i > 0 && a.p > answers[i - 1].p) errors.push(`${where} #${i + 1}: "${a.a}" (${a.p}) scores higher than the answer above it`);
    if (seen.has(norm(a.a || ""))) errors.push(`${where}: duplicate answer "${a.a}"`);
    seen.add(norm(a.a || ""));
    total += a.p || 0;
  });
  if (total > 100) errors.push(`${where}: points total ${total} (max 100)`);
  if (total < 80) warnings.push(`${where}: points total only ${total}`);
}

games.forEach((g, gi) => {
  const name = g.id || `game[${gi}]`;
  if (!g.id || !/^[a-z0-9-]+$/.test(g.id)) errors.push(`${name}: id must be lowercase letters, numbers, and dashes`);
  if (ids.has(g.id)) errors.push(`${name}: duplicate id`);
  ids.add(g.id);
  if (!g.title) errors.push(`${name}: missing title`);
  if (!g.theme) errors.push(`${name}: missing theme`);
  if (!Array.isArray(g.rounds) || g.rounds.length !== ROUNDS) errors.push(`${name}: needs ${ROUNDS} rounds`);
  if (!Array.isArray(g.fastMoney) || g.fastMoney.length !== FAST_MONEY) errors.push(`${name}: needs ${FAST_MONEY} Fast Money questions`);
  (g.rounds || []).forEach((r, i) => {
    if (r.mult !== undefined && ![1, 2, 3].includes(r.mult)) errors.push(`${name} round ${i + 1}: mult must be 1, 2, or 3`);
    checkQuestion(`${name} round ${i + 1}`, r);
  });
  (g.fastMoney || []).forEach((q, i) => checkQuestion(`${name} fast money ${i + 1}`, q));
});

warnings.forEach((w) => console.warn("warn  " + w));
errors.forEach((e) => console.error("error " + e));
console.log(`\n${games.length} games, ${questions.size} questions: ${errors.length} errors, ${warnings.length} warnings`);
process.exit(errors.length ? 1 : 0);
