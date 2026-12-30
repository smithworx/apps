import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const TankMaps = require("../js/maps.js");
const Engine = require("../js/engine.js");
const AI = require("../js/ai.js");

function twoPlayerMatch(opts) {
  const m = Engine.createMatch({ mode: "lts", rounds: 3, maxHp: 3, bounces: 1, powerups: true, mapId: "bunker", ...opts });
  Engine.addPlayer(m, { id: "a", name: "Alpha" });
  Engine.addPlayer(m, { id: "b", name: "Bravo" });
  return m;
}

function skipCountdown(m) {
  for (let i = 0; i < 80; i++) Engine.step(m, 0.05);
}

describe("maps", () => {
  it("builds every arena with borders, spawns, and pads", () => {
    assert.equal(TankMaps.MAPS.length, 6);
    for (const def of TankMaps.MAPS) {
      const arena = TankMaps.buildArena(def.id);
      assert.equal(arena.walls.filter((w) => w.border).length, 4);
      assert.ok(arena.spawns.length >= 8);
      assert.ok(arena.powerupPads.length >= 3);
      for (const s of arena.spawns) {
        assert.ok(s.x > TankMaps.BORDER && s.x < TankMaps.W - TankMaps.BORDER);
        assert.ok(s.y > TankMaps.BORDER && s.y < TankMaps.H - TankMaps.BORDER);
      }
    }
  });
});

describe("engine basics", () => {
  it("generates 4-letter room codes without lookalikes", () => {
    const code = Engine.genCode(() => 0.1);
    assert.equal(code.length, 4);
    assert.match(code, /^[A-Z]{4}$/);
    assert.equal(Engine.cleanCode("ab-c1d!"), "ABCD");
  });

  it("assigns unique player colors up to 8 tanks", () => {
    const m = Engine.createMatch();
    for (let i = 0; i < 8; i++) Engine.addPlayer(m, { id: "p" + i, name: "P" + i });
    const colors = new Set(m.players.map((p) => p.color));
    assert.equal(colors.size, 8);
    assert.equal(Engine.addPlayer(m, { id: "x", name: "X" }), null);
  });

  it("resolves circle-wall overlap and pushes the tank out", () => {
    const wall = { x: 100, y: 100, w: 50, h: 50 };
    const hit = Engine.resolveCircleWall(98, 125, 20, wall);
    assert.ok(hit);
    assert.ok(hit.x < 100);
    assert.equal(Engine.resolveCircleWall(40, 40, 10, wall), null);
  });
});

describe("combat", () => {
  it("starts a match in countdown then playing", () => {
    const m = twoPlayerMatch();
    Engine.startMatch(m);
    assert.equal(m.phase, "countdown");
    assert.equal(m.tanks.length, 2);
    skipCountdown(m);
    assert.equal(m.phase, "playing");
  });

  it("fires shells, ricochets, and damages enemies but not the shooter", () => {
    const m = twoPlayerMatch({ maxHp: 1, bounces: 1, mapId: "courtyard" });
    Engine.startMatch(m);
    skipCountdown(m);
    const a = m.tanks.find((t) => t.id === "a");
    const b = m.tanks.find((t) => t.id === "b");
    // Place Alpha facing Bravo on an open courtyard lane
    a.x = 380; a.y = 360; a.hullAngle = 0; a.turretAngle = 0; a.spawnShield = 0;
    b.x = 560; b.y = 360; b.spawnShield = 0;
    Engine.setInput(m, "a", { fire: true, aim: 0, aimActive: true, mx: 0, my: 0 });
    const events = [];
    for (let i = 0; i < 40; i++) events.push(...Engine.step(m, 0.05));
    assert.ok(events.some((e) => e.type === "fire"));
    assert.ok(events.some((e) => e.type === "hit" || e.type === "kill"));
    assert.equal(a.alive, true);
  });

  it("does not let a tank be hurt by its own shell", () => {
    const m = twoPlayerMatch({ maxHp: 3, mapId: "courtyard" });
    Engine.startMatch(m);
    skipCountdown(m);
    const a = m.tanks.find((t) => t.id === "a");
    a.x = 400; a.y = 360; a.turretAngle = 0; a.spawnShield = 0;
    // Fire and immediately sit still; own bullet travels away
    Engine.setInput(m, "a", { fire: true, aim: 0, aimActive: true, mx: 0, my: 0 });
    Engine.step(m, 0.05);
    Engine.setInput(m, "a", { fire: false, mx: 0, my: 0 });
    // Force a bullet onto the tank
    m.bullets.push({
      id: "own", ownerId: "a", color: a.color, light: a.light,
      x: a.x, y: a.y, vx: 0, vy: 0, r: 6, dmg: 2, bouncesLeft: 0,
      life: 1, age: 0, kind: "standard", splash: 0, pierce: false, hitIds: [],
    });
    Engine.step(m, 0.05);
    assert.equal(a.hp, 3);
    assert.equal(a.alive, true);
  });

  it("breaks destructible crates after enough hits", () => {
    const m = twoPlayerMatch({ mapId: "courtyard" });
    Engine.startMatch(m);
    skipCountdown(m);
    const crate = m.arena.walls.find((w) => w.destructible && w.x === 520);
    assert.ok(crate);
    crate.hp = 1;
    const a = m.tanks[0];
    a.x = crate.x - 55;
    a.y = crate.y + crate.h / 2;
    a.turretAngle = 0;
    a.spawnShield = 0;
    m.tanks[1].x = 1100;
    m.tanks[1].y = 90;
    Engine.setInput(m, "a", { fire: true, aim: 0, aimActive: true });
    const ev = [];
    for (let i = 0; i < 20; i++) ev.push(...Engine.step(m, 0.05));
    assert.ok(ev.some((e) => e.type === "crateBreak" || e.type === "crateHit"));
  });

  it("awards a last-tank-standing round win", () => {
    const m = twoPlayerMatch({ maxHp: 1, mapId: "courtyard" });
    Engine.startMatch(m);
    skipCountdown(m);
    const b = m.tanks.find((t) => t.id === "b");
    b.hp = 1;
    b.spawnShield = 0;
    const a = m.tanks.find((t) => t.id === "a");
    a.x = 180; a.y = 90; a.turretAngle = 0; a.spawnShield = 0;
    b.x = 320; b.y = 90; b.spawnShield = 0;
    Engine.setInput(m, "a", { fire: true, aim: 0, aimActive: true });
    const ev = [];
    for (let i = 0; i < 80 && m.phase === "playing"; i++) ev.push(...Engine.step(m, 0.05));
    assert.ok(["roundEnd", "matchEnd"].includes(m.phase) || ev.some((e) => e.type === "roundEnd"));
    if (m.phase === "roundEnd" || ev.some((e) => e.type === "roundEnd")) {
      const winner = m.players.find((p) => p.id === m.roundWinnerId);
      if (winner) assert.equal(winner.id, "a");
    }
  });
});

describe("power-ups and dash", () => {
  it("picks up a power-up on contact", () => {
    const m = twoPlayerMatch();
    Engine.startMatch(m);
    skipCountdown(m);
    const t = m.tanks[0];
    m.powerups.push({
      id: "puX", type: "triple", label: "Triple Shot", short: "3x", color: "#fb923c",
      x: t.x, y: t.y, age: 0,
    });
    const ev = Engine.step(m, 0.05);
    assert.equal(m.powerups.length, 0);
    assert.equal(t.weapon, "triple");
    assert.ok(ev.some((e) => e.type === "pickup"));
  });

  it("dashes when requested and then goes on cooldown", () => {
    const m = twoPlayerMatch();
    Engine.startMatch(m);
    skipCountdown(m);
    const t = m.tanks[0];
    const x0 = t.x;
    Engine.setInput(m, "a", { mx: 1, my: 0, dash: true, dashSeq: 1 });
    Engine.step(m, 0.05);
    Engine.setInput(m, "a", { mx: 0, my: 0, dash: false, dashSeq: 1 });
    for (let i = 0; i < 6; i++) Engine.step(m, 0.05);
    assert.ok(t.x > x0);
    assert.ok(t.dashCd > 0);
  });
});

describe("bots", () => {
  it("produces input that moves and eventually fires", () => {
    const m = Engine.createMatch({ mode: "lts", mapId: "courtyard", maxHp: 3, powerups: false });
    Engine.addPlayer(m, { id: "bot1", name: "Viper", bot: true });
    Engine.addPlayer(m, { id: "bot2", name: "Blitz", bot: true });
    Engine.startMatch(m);
    skipCountdown(m);
    const brains = new Map();
    let fired = false;
    for (let i = 0; i < 240; i++) {
      AI.updateBots(m, brains, 0.05);
      const ev = Engine.step(m, 0.05);
      if (ev.some((e) => e.type === "fire")) fired = true;
      if (fired && m.phase !== "playing") break;
    }
    assert.equal(fired, true);
  });
});

describe("hud", () => {
  it("returns per-player controller state", () => {
    const m = twoPlayerMatch();
    Engine.startMatch(m);
    const hud = Engine.hudForPlayer(m, "a");
    assert.equal(hud.you.id, "a");
    assert.equal(hud.you.maxAmmo, Engine.MAX_AMMO);
    assert.equal(hud.phase, "countdown");
  });
});
