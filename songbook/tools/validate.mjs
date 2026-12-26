// Checks song data: every chord parses and has a guitar, ukulele, banjo, and mandolin diagram in all 12 keys.
// Run from the apps/ folder: node songbook/tools/validate.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const here = dirname(fileURLToPath(import.meta.url));
const ctx = { window: undefined, globalThis: {} };
ctx.globalThis = ctx;
vm.createContext(ctx);
for (const file of ["../js/chords.js", "../js/sheet.js"]) {
  vm.runInContext(readFileSync(join(here, file), "utf8"), ctx);
}
const songData = readFileSync(join(here, "../data/songs.js"), "utf8");
vm.runInContext(songData.replace("window.SONGBOOK", "globalThis.SONGBOOK"), ctx);

const { Chords, Sheet, SONGBOOK } = ctx;
const errors = [];
const ids = new Set();
const agents = readFileSync(join(here, "../AGENTS.md"), "utf8");
const certifiedInAgents = new Set(
  [...agents.matchAll(/\|\s*`([^`]+)`\s*\|[^|]+\|\s*\*\*certified\*\*\s*\|/g)].map((m) => m[1]),
);
const certifiedInData = new Set();

for (const section of SONGBOOK.sections) {
  for (const song of section.songs) {
    const where = `${section.id}/${song.id}`;
    if (ids.has(song.id)) errors.push(`${where}: duplicate id`);
    ids.add(song.id);
    if (song.certified) certifiedInData.add(song.id);
    if (Boolean(song.certified) !== certifiedInAgents.has(song.id)) {
      errors.push(`${where}: certified flag does not match AGENTS.md`);
    }
    for (const field of ["title", "key", "time", "credit", "body"]) {
      if (!song[field]) errors.push(`${where}: missing ${field}`);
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

for (const id of certifiedInAgents) {
  if (!ids.has(id)) errors.push(`AGENTS.md certifies unknown song ${id}`);
}
if (certifiedInData.size !== certifiedInAgents.size) {
  errors.push(`certified count mismatch: data ${certifiedInData.size}, AGENTS.md ${certifiedInAgents.size}`);
}

if (errors.length) {
  console.error(`\n${errors.length} problem(s):`);
  for (const e of [...new Set(errors)]) console.error("  " + e);
  process.exit(1);
}
console.log(`\nOK: ${ids.size} songs`);
