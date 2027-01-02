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
    assert.equal(hud.you.maxLiveShells, 3);
    assert.equal(hud.you.inArena, true);
    assert.equal(hud.phase, "countdown");
    assert.equal(hud.you.ready, false);
    assert.ok(hud.you.colorName);
  });
});

describe("live shell cap", () => {
  function holdFire(opts, steps) {
    const m = twoPlayerMatch({ mapId: "courtyard", powerups: false, bounces: 2, bulletSpeed: "crawl", ...opts });
    Engine.startMatch(m);
    skipCountdown(m);
    const a = m.tanks.find((t) => t.id === "a");
    a.x = 380; a.y = 300; a.hullAngle = 0; a.turretAngle = 0; a.spawnShield = 0; a.ammo = 4;
    m.tanks.find((t) => t.id === "b").x = 1100;
    Engine.setInput(m, "a", { fire: true, aim: 0, aimActive: true, mx: 0, my: 0 });
    let peak = 0;
    for (let i = 0; i < steps; i++) {
      Engine.step(m, 0.05);
      a.ammo = 4;
      a.fireCd = 0;
      peak = Math.max(peak, m.bullets.filter((b) => b.ownerId === "a").length);
    }
    return { m, peak };
  }

  it("defaults to 3 live shells and blocks a fourth shot", () => {
    const m = twoPlayerMatch();
    assert.equal(m.liveShells, 3);
    assert.equal(Engine.DEFAULT_LIVE_SHELLS, 3);
    const { peak } = holdFire({}, 16);
    assert.equal(peak, 3);
  });

  it("honors a tighter live-shell setting", () => {
    const { peak } = holdFire({ liveShells: 1 }, 16);
    assert.equal(peak, 1);
  });

  it("allows unlimited live shells when the cap is off", () => {
    const { peak } = holdFire({ liveShells: 0 }, 16);
    assert.ok(peak >= 4);
  });

  it("frees a slot when a live shell dies", () => {
    const { m } = holdFire({ liveShells: 1 }, 8);
    assert.equal(m.bullets.filter((b) => b.ownerId === "a").length, 1);
    m.bullets = m.bullets.filter((b) => b.ownerId !== "a");
    Engine.setInput(m, "a", { fire: true, aim: 0, aimActive: true });
    Engine.step(m, 0.05);
    assert.equal(m.bullets.filter((b) => b.ownerId === "a").length, 1);
  });
});

describe("slower shells, spawn, teams, practice", () => {
  it("uses slower standard shells with a longer lifetime", () => {
    assert.equal(Engine.BULLET_SPEED, 340);
    assert.ok(Engine.SPAWN_SHIELD >= 2.4);
    const m = twoPlayerMatch({ mapId: "courtyard", maxHp: 3 });
    Engine.startMatch(m);
    skipCountdown(m);
    const a = m.tanks.find((t) => t.id === "a");
    a.spawnShield = 0;
    Engine.setInput(m, "a", { fire: true, aim: 0, aimActive: true });
    Engine.step(m, 0.05);
    assert.equal(m.bullets.length, 1);
    assert.ok(Math.hypot(m.bullets[0].vx, m.bullets[0].vy) > 300);
    assert.ok(Math.hypot(m.bullets[0].vx, m.bullets[0].vy) < 400);
    assert.ok(m.bullets[0].life > 5);
  });

  it("honors a slower shell-speed setting and keeps travel range", () => {
    const m = twoPlayerMatch({ mapId: "courtyard", maxHp: 3, bulletSpeed: "crawl" });
    assert.equal(m.bulletSpeed, Engine.SHELL_SPEEDS.crawl);
    Engine.startMatch(m);
    skipCountdown(m);
    const a = m.tanks.find((t) => t.id === "a");
    a.spawnShield = 0;
    Engine.setInput(m, "a", { fire: true, aim: 0, aimActive: true });
    Engine.step(m, 0.05);
    const spd = Math.hypot(m.bullets[0].vx, m.bullets[0].vy);
    assert.ok(spd > 60 && spd < 90);
    assert.ok(m.bullets[0].life > 24);
  });

  it("slows tank movement with the same pace setting", () => {
    function drive(speed) {
      const m = twoPlayerMatch({ mapId: "courtyard", bulletSpeed: speed, powerups: false });
      Engine.startMatch(m);
      skipCountdown(m);
      const t = m.tanks.find((x) => x.id === "a");
      t.x = 380; t.y = 300; t.hullAngle = 0; t.vx = 0; t.vy = 0; t.spawnShield = 0;
      m.tanks.find((x) => x.id === "b").x = 1100;
      Engine.setInput(m, "a", { mx: 1, my: 0 });
      for (let i = 0; i < 20; i++) Engine.step(m, 0.05);
      return t.x - 380;
    }
    const normal = drive("normal");
    const crawl = drive("crawl");
    assert.ok(normal > 80);
    assert.ok(crawl > 10);
    assert.ok(crawl < normal * 0.4);
  });

  it("keeps spawn invulnerability for a longer window", () => {
    const m = twoPlayerMatch({ mapId: "courtyard", maxHp: 1 });
    Engine.startMatch(m);
    skipCountdown(m);
    const a = m.tanks.find((t) => t.id === "a");
    const b = m.tanks.find((t) => t.id === "b");
    assert.ok(b.spawnShield > 1.4);
    a.x = 380; a.y = 360; a.hullAngle = 0; a.turretAngle = 0; a.spawnShield = 0;
    b.x = 560; b.y = 360;
    Engine.setInput(m, "a", { fire: true, aim: 0, aimActive: true, mx: 0, my: 0 });
    for (let i = 0; i < 16; i++) Engine.step(m, 0.05);
    assert.ok(b.spawnShield > 0);
    assert.equal(b.alive, true);
    assert.equal(b.hp, 1);
  });

  it("lets a player claim a free color and rejects a taken one", () => {
    const m = twoPlayerMatch();
    assert.equal(Engine.setColor(m, "a", 5), true);
    assert.equal(m.players.find((p) => p.id === "a").colorIdx, 5);
    assert.equal(Engine.setColor(m, "b", 5), false);
  });

  it("skips friendly fire and ends last-team-standing when one side is gone", () => {
    const m = Engine.createMatch({ mode: "lts", rounds: 3, maxHp: 1, mapId: "courtyard", teams: true, powerups: false });
    Engine.addPlayer(m, { id: "a", name: "Alpha", team: 0 });
    Engine.addPlayer(m, { id: "c", name: "Charlie", team: 0 });
    Engine.addPlayer(m, { id: "b", name: "Bravo", team: 1 });
    Engine.startMatch(m);
    skipCountdown(m);
    const a = m.tanks.find((t) => t.id === "a");
    const c = m.tanks.find((t) => t.id === "c");
    const b = m.tanks.find((t) => t.id === "b");
    a.x = 380; a.y = 200; a.turretAngle = 0; a.spawnShield = 0;
    c.x = 520; c.y = 200; c.spawnShield = 0;
    b.x = 520; b.y = 420; b.spawnShield = 0; b.hp = 1;
    Engine.setInput(m, "a", { fire: true, aim: 0, aimActive: true });
    for (let i = 0; i < 40; i++) Engine.step(m, 0.05);
    assert.equal(c.alive, true);
    assert.equal(c.hp, 1);

    a.x = 380; a.y = 420; a.turretAngle = 0;
    Engine.setInput(m, "a", { fire: true, aim: 0, aimActive: true });
    const ev = [];
    for (let i = 0; i < 90 && m.phase === "playing"; i++) ev.push(...Engine.step(m, 0.05));
    assert.ok(["roundEnd", "matchEnd"].includes(m.phase) || ev.some((e) => e.type === "roundEnd"));
    assert.equal(m.players.find((p) => p.id === "a").roundWins, 1);
    assert.equal(m.players.find((p) => p.id === "c").roundWins, 1);
  });

  it("lets a late player spawn on the next round", () => {
    const m = twoPlayerMatch({ mapId: "courtyard", rounds: 3 });
    Engine.startMatch(m);
    skipCountdown(m);
    Engine.addPlayer(m, { id: "c", name: "Charlie" });
    assert.equal(m.tanks.some((t) => t.id === "c"), false);
    m.phase = "roundEnd";
    m.phaseTimer = 0.01;
    Engine.step(m, 0.05);
    assert.equal(m.phase, "countdown");
    assert.ok(m.tanks.some((t) => t.id === "c"));
  });

  it("runs lobby practice without ending the round", () => {
    const m = twoPlayerMatch({ mapId: "courtyard", maxHp: 1 });
    Engine.startPractice(m);
    assert.equal(m.practice, true);
    assert.equal(m.phase, "playing");
    const a = m.tanks.find((t) => t.id === "a");
    const b = m.tanks.find((t) => t.id === "b");
    a.x = 380; a.y = 360; a.turretAngle = 0; a.spawnShield = 0;
    b.x = 560; b.y = 360; b.spawnShield = 0; b.hp = 1;
    Engine.setInput(m, "a", { fire: true, aim: 0, aimActive: true });
    for (let i = 0; i < 80; i++) Engine.step(m, 0.05);
    assert.equal(m.phase, "playing");
    assert.equal(m.practice, true);
    const hud = Engine.hudForPlayer(m, "b");
    assert.equal(hud.practice, true);
  });
});
