// Checks song data: every chord parses and has a guitar, ukulele, banjo, and mandolin diagram in all 12 keys,
// collections and ids are consistent, the AGENTS.md certification inventory matches, and copyrighted lyrics stay private.
// Run from the apps/ folder: node songbook/tools/validate.mjs
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const ctx = {};
ctx.window = ctx;
ctx.globalThis = ctx;
vm.createContext(ctx);
for (const file of ["js/chords.js", "js/sheet.js"]) {
  vm.runInContext(readFileSync(join(root, file), "utf8"), ctx);
}

const errors = [];
const warnings = [];

// Load song data exactly as index.html does, so a data file missing from the page fails here too.
const indexHtml = readFileSync(join(root, "index.html"), "utf8");
const dataFiles = [...indexHtml.matchAll(/<script src="\.\/(data\/[^"?]+\.js)(?:\?v=[^"]*)?"><\/script>/g)].map((m) => m[1]);
if (!dataFiles.length) errors.push("index.html loads no data/*.js files");
for (const file of dataFiles) vm.runInContext(readFileSync(join(root, file), "utf8"), ctx);

const { Chords, Sheet, SONGBOOK } = ctx;
if (!SONGBOOK?.sections) {
  console.error("No song data: index.html must load the data/*.js files that define window.SONGBOOK");
  process.exit(1);
}

const collectionIds = new Set();
for (const c of SONGBOOK.collections || []) {
  if (!c.id || !c.title) errors.push(`collection ${c.id || "?"}: missing id or title`);
  if (collectionIds.has(c.id)) errors.push(`collection ${c.id}: duplicate id`);
  collectionIds.add(c.id);
  if (c.season != null) {
    const ok = ["from", "to"].every((k) => /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(c.season[k] || ""));
    if (!ok) errors.push(`collection ${c.id}: season needs { from: "MM-DD", to: "MM-DD" } or null`);
  }
}
if (!collectionIds.size) errors.push("SONGBOOK.collections is empty");

const ids = new Set();
const sectionIds = new Set();
const usedCollections = new Set();
const agents = readFileSync(join(root, "AGENTS.md"), "utf8");
const inventory = new Map();
for (const m of agents.matchAll(/^\|\s*\d+\s*\|\s*`([^`]+)`\s*\|[^|]*\|\s*(\*\*certified\*\*|pending)\s*\|/gm)) {
  if (inventory.has(m[1])) errors.push(`AGENTS.md lists ${m[1]} more than once`);
  inventory.set(m[1], m[2] === "**certified**");
}

for (const section of SONGBOOK.sections) {
  if (sectionIds.has(section.id)) errors.push(`section ${section.id}: duplicate id`);
  sectionIds.add(section.id);
  if (!collectionIds.has(section.collection)) {
    errors.push(`section ${section.id}: unknown collection "${section.collection}"`);
  }
  usedCollections.add(section.collection);
  for (const song of section.songs) {
    const where = `${section.collection}/${section.id}/${song.id}`;
    if (ids.has(song.id)) errors.push(`${where}: duplicate id`);
    ids.add(song.id);
    if (!inventory.has(song.id)) errors.push(`${where}: no row in the AGENTS.md certification inventory`);
    else if (Boolean(song.certified) !== inventory.get(song.id)) {
      errors.push(`${where}: certified flag does not match AGENTS.md`);
    }
    for (const field of ["title", "key", "time", "credit", "body"]) {
      if (!song[field]) errors.push(`${where}: missing ${field}`);
    }
    if (/©/.test(song.credit || "") && !song.copyrighted) errors.push(`${where}: credit has © but copyrighted is not set`);
    if (song.aka != null && !(Array.isArray(song.aka) && song.aka.every((t) => typeof t === "string" && t))) {
      errors.push(`${where}: aka must be a list of titles`);
    }
    const sections = Sheet.parse(song.body);
    for (const s of sections) {
      for (const line of s.lines) {
        if (line.type === "note" && /^\(.*\)$/.test(line.text)) errors.push(`${where}: unresolved repeat ${line.text}`);
        if (song.copyrighted && line.type === "lyric") errors.push(`${where}: copyrighted song has lyric lines`);
      }
    }
    const chords = Sheet.chordsIn(sections);
    for (const name of chords) {
      if (!Chords.parseChord(name)) {
        errors.push(`${where}: cannot parse chord "${name}"`);
        continue;
      }
      for (let t = 0; t < 12; t++) {
        const key = Chords.transposeKey(song.key, t);
        const moved = Chords.transposeChord(name, t, key.flats);
        for (const inst of ["guitar", "uke", "banjo", "mandolin"]) {
          if (!Chords.voicing(moved, inst)) errors.push(`${where}: no ${inst} voicing for ${moved}`);
        }
      }
    }
    const k = Chords.parseKey(song.key);
    const capos = ["guitar", "banjo", "mandolin"]
      .map((inst) => [inst, Chords.suggestCapo(chords, k.pc, k.minor, inst)])
      .filter(([, c]) => c)
      .map(([inst, c]) => `${inst} capo ${c}`)
      .join(", ");
    const tag = song.copyrighted ? " [chords only]" : "";
    console.log(`${song.title.padEnd(40)} ${song.key.padEnd(3)} ${chords.join(" ").padEnd(34)} ${capos}${tag}`);
  }
}

for (const id of collectionIds) {
  if (!usedCollections.has(id)) errors.push(`collection ${id}: has no sections`);
}
for (const id of inventory.keys()) {
  if (!ids.has(id)) errors.push(`AGENTS.md lists unknown song ${id}`);
}
for (const [from, to] of Object.entries(SONGBOOK.redirects || {})) {
  if (ids.has(from)) errors.push(`redirect ${from}: id is still in use by a song`);
  if (!ids.has(to)) errors.push(`redirect ${from}: target ${to} is not a song`);
}

// Copyrighted lyrics live in private/, which must never reach the public repo.
const gitignore = existsSync(join(root, ".gitignore")) ? readFileSync(join(root, ".gitignore"), "utf8") : "";
if (!/^\/?private\/?\s*$/m.test(gitignore)) errors.push("songbook/.gitignore must list private/");
try {
  const tracked = execFileSync("git", ["ls-files", "private"], {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }).trim();
  if (tracked) errors.push(`private/ files are tracked by git: ${tracked.split("\n").join(", ")}`);
} catch {
  warnings.push("not in a git checkout; skipped the private/ tracking check");
}
const privateLyrics = join(root, "private/lyrics.json");
if (existsSync(privateLyrics)) {
  const byId = Object.fromEntries(SONGBOOK.sections.flatMap((s) => s.songs).map((s) => [s.id, s]));
  const pack = JSON.parse(readFileSync(privateLyrics, "utf8")).lyrics || {};
  for (const id of Object.keys(pack)) {
    if (!byId[id]) warnings.push(`private/lyrics.json has lyrics for unknown song ${id}`);
    else if (!byId[id].copyrighted) warnings.push(`private/lyrics.json has lyrics for public song ${id} (ignored by the app)`);
  }
}

for (const w of warnings) console.warn(`warning: ${w}`);
if (errors.length) {
  console.error(`\n${errors.length} problem(s):`);
  for (const e of [...new Set(errors)]) console.error("  " + e);
  process.exit(1);
}
console.log(`\nOK: ${ids.size} songs in ${collectionIds.size} collection(s)`);
