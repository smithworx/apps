/* Tanks - Pure game simulation engine (no DOM, no network). UMD: browser + Node. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./maps.js"));
  } else {
    root.TankEngine = factory(root.TankMaps);
  }
})(typeof self !== "undefined" ? self : this, function (TankMaps) {
  "use strict";

  const W = TankMaps.W;
  const H = TankMaps.H;
  const BORDER = TankMaps.BORDER;

  const MAX_PLAYERS = 8;
  const TANK_R = 20;
  const BARREL_LEN = 26;
  const TANK_SPEED = 235;
  const DASH_SPEED = 570;
  const DASH_DUR = 0.17;
  const DASH_CD = 2.4;
  const HULL_TURN = 11.5;
  const TURRET_TURN = 17.0;

  const MAX_AMMO = 4;
  const RELOAD_TIME = 0.68;
  const FIRE_CD = 0.22;
  const DEFAULT_LIVE_SHELLS = 3;

  const BULLET_R = 5.5;
  const BULLET_SPEED = 340;
  const BULLET_LIFE = 6.2;
  const SHELL_SPEEDS = {
    fast: 520,
    normal: 340,
    slow: 220,
    crawl: 75,
  };
  const SPAWN_SHIELD = 2.6;
  const COUNTDOWN = 3.2;

  const POWERUP_R = 17;
  const POWERUP_INTERVAL = 8.0;
  const MAX_POWERUPS = 3;

  const SUDDEN_DEATH_START = 40; // seconds before shrinking ring begins in LTS
  const RING_MIN_R = 110;
  const RING_START_R = Math.hypot(W / 2, H / 2) + 20;

  const CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ";

  const PALETTE = [
    { name: "Crimson", hex: "#ff4d5a", dark: "#991b26", light: "#ff8c94" },
    { name: "Cyan", hex: "#22d3ee", dark: "#0e7490", light: "#8be9f7" },
    { name: "Gold", hex: "#fbbf24", dark: "#92400e", light: "#fde08a" },
    { name: "Lime", hex: "#4ade80", dark: "#166534", light: "#9bf2b9" },
    { name: "Violet", hex: "#c084fc", dark: "#6b21a8", light: "#e0b8ff" },
    { name: "Orange", hex: "#fb923c", dark: "#9a3412", light: "#fdc38c" },
    { name: "Rose", hex: "#f472b6", dark: "#9d174d", light: "#f9b2d7" },
    { name: "Cobalt", hex: "#60a5fa", dark: "#1e40af", light: "#a8cdfd" },
  ];

  const POWERUP_TYPES = [
    { id: "triple", label: "Triple Shot", short: "3x", color: "#fb923c", ammo: 4 },
    { id: "rail", label: "Rail Laser", short: "⚡", color: "#38bdf8", ammo: 3 },
    { id: "shield", label: "Energy Shield", short: "🛡", color: "#4ade80", ammo: 0 },
    { id: "speed", label: "Overdrive", short: "»", color: "#fbbf24", dur: 8.5 },
    { id: "mega", label: "Mega Bomb", short: "✹", color: "#f472b6", ammo: 2 },
  ];

  function genCode(rng) {
    const r = rng || Math.random;
    let out = "";
    for (let i = 0; i < 4; i++) out += CODE_LETTERS[Math.floor(r() * CODE_LETTERS.length)];
    return out;
  }

  function cleanCode(s) {
    return String(s || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
  }

  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function moveAngleToward(cur, target, maxStep) {
    const diff = wrapAngle(target - cur);
    if (Math.abs(diff) <= maxStep) return target;
    return wrapAngle(cur + Math.sign(diff) * maxStep);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function paceScale(match) {
    return (match.bulletSpeed || BULLET_SPEED) / BULLET_SPEED;
  }

  function shuffle(arr, rng) {
    const r = rng || Math.random;
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const t = out[i];
      out[i] = out[j];
      out[j] = t;
    }
    return out;
  }

  function createMatch(opts = {}) {
    const mode = opts.mode === "deathmatch" ? "deathmatch" : "lts";
    const rounds = clamp(Number(opts.rounds) || 5, 1, 15);
    const dmTime = clamp(Number(opts.dmTime) || 120, 30, 300);
    const maxHp = clamp(Number(opts.maxHp) || 3, 1, 5);
    const bounces = clamp(opts.bounces != null ? Number(opts.bounces) : 1, 0, 3);
    const powerupsEnabled = opts.powerups !== false;
    const mapId = opts.mapId || "random";
    const teams = !!opts.teams;
    const bulletSpeed = SHELL_SPEEDS[opts.bulletSpeed] || SHELL_SPEEDS.normal;
    const liveShells = opts.liveShells == null ? DEFAULT_LIVE_SHELLS : clamp(Number(opts.liveShells) || 0, 0, 8);

    return {
      mode,
      rounds,
      dmTime,
      maxHp,
      bounces,
      powerupsEnabled,
      teams,
      bulletSpeed,
      liveShells,
      practice: false,
      mapId,
      round: 0,
      phase: "lobby", // lobby | countdown | playing | roundEnd | matchEnd
      phaseTimer: 0,
      roundTime: 0,
      dmRemaining: dmTime,
      ringRadius: RING_START_R,
      arena: TankMaps.buildArena(mapId === "random" ? TankMaps.MAPS[0].id : mapId),
      mapRotation: [],
      players: [], // { id, name, colorIdx, color, dark, light, bot, local, score, kills, deaths, roundWins, streak, bestStreak }
      tanks: [],
      bullets: [],
      powerups: [],
      powerupTimer: 3.5,
      nextBulletId: 1,
      nextPowerupId: 1,
      roundWinnerId: null,
      roundDraw: false,
      killFeed: [], // { text, killerColor, victimColor, at }
    };
  }

  function addPlayer(match, info) {
    if (match.players.length >= MAX_PLAYERS) return null;
    const used = new Set(match.players.map((p) => p.colorIdx));
    let colorIdx = Number.isInteger(info.colorIdx) ? info.colorIdx : 0;
    if (!Number.isInteger(info.colorIdx) || used.has(colorIdx) || colorIdx < 0 || colorIdx >= PALETTE.length) {
      colorIdx = 0;
      while (used.has(colorIdx) && colorIdx < PALETTE.length) colorIdx++;
      colorIdx = colorIdx % PALETTE.length;
    }
    const pal = PALETTE[colorIdx];
    const team = match.teams ? (Number.isInteger(info.team) ? info.team & 1 : match.players.length % 2) : 0;
    const p = {
      id: info.id,
      name: String(info.name || "Tank").trim().slice(0, 14) || "Tank",
      colorIdx,
      color: pal.hex,
      dark: pal.dark,
      light: pal.light,
      colorName: pal.name,
      bot: !!info.bot,
      local: !!info.local,
      ready: !!(info.bot || info.local || info.ready),
      team,
      score: Number(info.score) || 0,
      kills: Number(info.kills) || 0,
      deaths: Number(info.deaths) || 0,
      roundWins: Number(info.roundWins) || 0,
      streak: 0,
      bestStreak: 0,
    };
    match.players.push(p);
    return p;
  }

  function removePlayer(match, playerId) {
    match.players = match.players.filter((p) => p.id !== playerId);
    match.tanks = match.tanks.filter((t) => t.id !== playerId);
  }

  function sameTeam(match, aId, bId) {
    if (!match.teams || !aId || !bId || aId === bId) return false;
    const a = match.players.find((p) => p.id === aId);
    const b = match.players.find((p) => p.id === bId);
    return !!(a && b && a.team === b.team);
  }

  function setColor(match, playerId, colorIdx) {
    const p = match.players.find((x) => x.id === playerId);
    if (!p || !Number.isInteger(colorIdx) || colorIdx < 0 || colorIdx >= PALETTE.length) return false;
    if (match.players.some((x) => x.id !== playerId && x.colorIdx === colorIdx)) return false;
    const pal = PALETTE[colorIdx];
    p.colorIdx = colorIdx;
    p.color = pal.hex;
    p.dark = pal.dark;
    p.light = pal.light;
    p.colorName = pal.name;
    const t = match.tanks.find((x) => x.id === playerId);
    if (t) {
      t.color = pal.hex;
      t.dark = pal.dark;
      t.light = pal.light;
    }
    return true;
  }

  function setTeam(match, playerId, team) {
    const p = match.players.find((x) => x.id === playerId);
    if (!p || !match.teams) return false;
    p.team = team & 1;
    const t = match.tanks.find((x) => x.id === playerId);
    if (t) t.team = p.team;
    return true;
  }

  function setReady(match, playerId, ready) {
    const p = match.players.find((x) => x.id === playerId);
    if (!p) return;
    p.ready = !!ready;
  }

  function startPractice(match, rng) {
    match.practice = true;
    match.round = 0;
    match.arena = TankMaps.buildArena(match.mapId && match.mapId !== "random" ? match.mapId : "courtyard");
    match.bullets = [];
    match.powerups = [];
    match.powerupTimer = 2.5;
    match.roundTime = 0;
    match.killFeed = [];
    match.phase = "playing";
    match.phaseTimer = 0;
    const spawns = shuffle(match.arena.spawns, rng);
    match.tanks = match.players.map((p, i) => makeTank(p, spawns[i % spawns.length], match.maxHp));
  }

  function pickMapForRound(match, rng) {
    if (match.mapId && match.mapId !== "random") return match.mapId;
    if (!match.mapRotation.length) {
      match.mapRotation = shuffle(TankMaps.MAPS.map((m) => m.id), rng);
    }
    return match.mapRotation.shift();
  }

  function makeTank(player, spawn, maxHp) {
    return {
      id: player.id,
      name: player.name,
      color: player.color,
      dark: player.dark,
      light: player.light,
      bot: player.bot,
      local: player.local,
      team: player.team || 0,
      x: spawn.x,
      y: spawn.y,
      vx: 0,
      vy: 0,
      hullAngle: spawn.angle,
      turretAngle: spawn.angle,
      hp: maxHp,
      maxHp,
      alive: true,
      respawnTimer: 0,
      spawnShield: SPAWN_SHIELD,
      killedBy: null,
      shield: 0,
      ammo: MAX_AMMO,
      reloadTimer: 0,
      fireCd: 0,
      recoil: 0,
      dashTimer: 0,
      dashCd: 0,
      dashVx: 0,
      dashVy: 0,
      speedTimer: 0,
      weapon: null, // null | 'triple' | 'rail' | 'mega'
      weaponAmmo: 0,
      hitFlash: 0,
      ringTick: 0,
      lastFireSeq: 0,
      lastDashSeq: 0,
      input: { mx: 0, my: 0, aim: spawn.angle, aimActive: false, fire: false, fireSeq: 0, dash: false, dashSeq: 0 },
      treadDist: 0,
    };
  }

  function spawnPlayer(match, playerId) {
    const p = match.players.find((x) => x.id === playerId);
    if (!p || match.tanks.some((t) => t.id === playerId)) return null;
    const spawns = match.arena && match.arena.spawns ? match.arena.spawns : [{ x: W / 2, y: H / 2, angle: 0 }];
    const spawn = spawns[match.tanks.length % spawns.length];
    const tank = makeTank(p, spawn, match.maxHp);
    match.tanks.push(tank);
    return tank;
  }

  function startMatch(match, rng) {
    match.round = 0;
    match.mapRotation = [];
    match.killFeed = [];
    for (const p of match.players) {
      p.score = 0;
      p.kills = 0;
      p.deaths = 0;
      p.roundWins = 0;
      p.streak = 0;
      p.bestStreak = 0;
    }
    startRound(match, rng);
  }

  function startRound(match, rng) {
    match.round += 1;
    const mapId = pickMapForRound(match, rng);
    match.arena = TankMaps.buildArena(mapId);
    match.bullets = [];
    match.powerups = [];
    match.powerupTimer = 3.5;
    match.roundTime = 0;
    match.dmRemaining = match.dmTime;
    match.ringRadius = RING_START_R;
    match.roundWinnerId = null;
    match.roundDraw = false;
    match.killFeed = [];
    match.practice = false;
    match.phase = "countdown";
    match.phaseTimer = COUNTDOWN;

    const spawns = shuffle(match.arena.spawns, rng);
    match.tanks = match.players.map((p, i) => makeTank(p, spawns[i % spawns.length], match.maxHp));
  }

  function setInput(match, playerId, inp) {
    const t = match.tanks.find((x) => x.id === playerId);
    if (!t || !inp) return;
    t.input.mx = clamp(Number(inp.mx) || 0, -1, 1);
    t.input.my = clamp(Number(inp.my) || 0, -1, 1);
    if (Number.isFinite(inp.aim)) t.input.aim = inp.aim;
    t.input.aimActive = !!inp.aimActive;
    t.input.fire = !!inp.fire;
    if (Number.isInteger(inp.fireSeq) && inp.fireSeq > t.input.fireSeq) {
      t.input.fireSeq = inp.fireSeq;
    }
    t.input.dash = !!inp.dash;
    if (Number.isInteger(inp.dashSeq) && inp.dashSeq > t.input.dashSeq) {
      t.input.dashSeq = inp.dashSeq;
    }
  }

  // Circle vs AABB collision resolution
  function resolveCircleWall(cx, cy, r, wall) {
    const closestX = clamp(cx, wall.x, wall.x + wall.w);
    const closestY = clamp(cy, wall.y, wall.y + wall.h);
    const dx = cx - closestX;
    const dy = cy - closestY;
    const distSq = dx * dx + dy * dy;
    if (distSq >= r * r) return null;

    if (distSq > 1e-8) {
      const dist = Math.sqrt(distSq);
      const overlap = r - dist;
      const nx = dx / dist;
      const ny = dy / dist;
      return { x: cx + nx * overlap, y: cy + ny * overlap, nx, ny };
    }
    // Center is inside rect — push out along shallowest axis
    const left = cx - wall.x;
    const right = wall.x + wall.w - cx;
    const top = cy - wall.y;
    const bottom = wall.y + wall.h - cy;
    const m = Math.min(left, right, top, bottom);
    if (m === left) return { x: wall.x - r, y: cy, nx: -1, ny: 0 };
    if (m === right) return { x: wall.x + wall.w + r, y: cy, nx: 1, ny: 0 };
    if (m === top) return { x: cx, y: wall.y - r, nx: 0, ny: -1 };
    return { x: cx, y: wall.y + wall.h + r, nx: 0, ny: 1 };
  }

  function circleHitsRect(cx, cy, r, rect) {
    const closestX = clamp(cx, rect.x, rect.x + rect.w);
    const closestY = clamp(cy, rect.y, rect.y + rect.h);
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < r * r;
  }

  function hasLineOfSight(arena, x1, y1, x2, y2, ignoreDestructible) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return true;
    const steps = Math.ceil(dist / 14);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = x1 + dx * t;
      const py = y1 + dy * t;
      for (const w of arena.walls) {
        if (w.hp <= 0) continue;
        if (ignoreDestructible && w.destructible) continue;
        if (px >= w.x && px <= w.x + w.w && py >= w.y && py <= w.y + w.h) {
          return false;
        }
      }
    }
    return true;
  }

  function liveShellCount(match, tankId) {
    let n = 0;
    for (const b of match.bullets) {
      if (b.ownerId === tankId) n++;
    }
    return n;
  }

  function canFireLive(match, tank) {
    const cap = match.liveShells || 0;
    if (cap <= 0) return true;
    const live = liveShellCount(match, tank.id);
    const hasSpecial = tank.weapon && tank.weaponAmmo > 0;
    const needed = hasSpecial && tank.weapon === "triple" ? 3 : 1;
    if (live + needed <= cap) return true;
    return needed > cap && live === 0;
  }

  function fireTank(match, tank, events) {
    if (!tank.alive || tank.fireCd > 0) return false;
    const hasSpecial = tank.weapon && tank.weaponAmmo > 0;
    if (!hasSpecial && tank.ammo <= 0) return false;
    if (!canFireLive(match, tank)) return false;

    const muzzleX = tank.x + Math.cos(tank.turretAngle) * (BARREL_LEN + 2);
    const muzzleY = tank.y + Math.sin(tank.turretAngle) * (BARREL_LEN + 2);
    const weapon = hasSpecial ? tank.weapon : "standard";

    // Prevent barrel clipping inside a wall by clamping spawn if muzzle is inside a wall
    let spawnX = muzzleX;
    let spawnY = muzzleY;
    for (const w of match.arena.walls) {
      if (w.hp <= 0) continue;
      if (circleHitsRect(spawnX, spawnY, 4, w)) {
        spawnX = tank.x + Math.cos(tank.turretAngle) * (TANK_R - 4);
        spawnY = tank.y + Math.sin(tank.turretAngle) * (TANK_R - 4);
        break;
      }
    }

    const spawnBullet = (angle, cfg) => {
      match.bullets.push({
        id: "b" + match.nextBulletId++,
        ownerId: tank.id,
        color: tank.color,
        light: tank.light,
        x: spawnX,
        y: spawnY,
        vx: Math.cos(angle) * cfg.speed,
        vy: Math.sin(angle) * cfg.speed,
        r: cfg.r,
        dmg: cfg.dmg,
        bouncesLeft: cfg.bounces,
        life: cfg.life,
        age: 0,
        kind: cfg.kind,
        splash: cfg.splash || 0,
        pierce: !!cfg.pierce,
        hitIds: [],
      });
    };

    const scale = paceScale(match);
    if (weapon === "triple") {
      const spread = 0.21;
      for (const off of [-spread, 0, spread]) {
        spawnBullet(tank.turretAngle + off, {
          speed: BULLET_SPEED * 1.05 * scale,
          r: 4.8,
          dmg: 1,
          bounces: match.bounces,
          life: (BULLET_LIFE * 0.78) / scale,
          kind: "triple",
        });
      }
      tank.weaponAmmo--;
      tank.fireCd = FIRE_CD * 1.2;
    } else if (weapon === "rail") {
      spawnBullet(tank.turretAngle, {
        speed: 540 * scale,
        r: 5.5,
        dmg: 2,
        bounces: Math.max(1, match.bounces),
        life: 2.6 / scale,
        kind: "rail",
        pierce: true,
      });
      tank.weaponAmmo--;
      tank.fireCd = FIRE_CD * 1.35;
    } else if (weapon === "mega") {
      spawnBullet(tank.turretAngle, {
        speed: 270 * scale,
        r: 9.5,
        dmg: 2,
        bounces: Math.max(3, match.bounces + 2),
        life: 6.4 / scale,
        kind: "mega",
        splash: 78,
      });
      tank.weaponAmmo--;
      tank.fireCd = FIRE_CD * 1.6;
    } else {
      spawnBullet(tank.turretAngle, {
        speed: BULLET_SPEED * scale,
        r: BULLET_R,
        dmg: 1,
        bounces: match.bounces,
        life: BULLET_LIFE / scale,
        kind: "standard",
      });
      tank.ammo--;
      tank.fireCd = tank.speedTimer > 0 ? FIRE_CD * 0.72 : FIRE_CD;
    }

    if (tank.weapon && tank.weaponAmmo <= 0) {
      tank.weapon = null;
      tank.weaponAmmo = 0;
    }

    // Recoil kickback
    tank.recoil = 1;
    tank.vx -= Math.cos(tank.turretAngle) * 58;
    tank.vy -= Math.sin(tank.turretAngle) * 58;

    events.push({
      type: "fire",
      tankId: tank.id,
      x: spawnX,
      y: spawnY,
      angle: tank.turretAngle,
      color: tank.color,
      weapon,
    });
    return true;
  }

  function damageTank(match, victim, dmg, attackerId, weapon, events) {
    if (!victim.alive || victim.spawnShield > 0) return false;
    if (sameTeam(match, attackerId, victim.id)) return false;

    if (victim.shield > 0) {
      victim.shield = 0;
      victim.hitFlash = 0.22;
      events.push({
        type: "shieldBreak",
        tankId: victim.id,
        x: victim.x,
        y: victim.y,
        color: "#4ade80",
      });
      return false;
    }

    victim.hp = Math.max(0, victim.hp - dmg);
    victim.hitFlash = 0.18;

    if (victim.hp > 0) {
      events.push({
        type: "hit",
        tankId: victim.id,
        attackerId,
        x: victim.x,
        y: victim.y,
        hp: victim.hp,
        maxHp: victim.maxHp,
        color: victim.color,
      });
      return false;
    }

    // Destroyed!
    victim.alive = false;
    victim.weapon = null;
    victim.weaponAmmo = 0;
    victim.speedTimer = 0;
    victim.killedBy = attackerId || null;
    if (match.practice || match.mode === "deathmatch") {
      victim.respawnTimer = 2.4;
    }

    const vp = match.players.find((p) => p.id === victim.id);
    if (vp && !match.practice) {
      vp.deaths += 1;
      vp.streak = 0;
    }

    let kp = null;
    let streak = 0;
    if (attackerId && attackerId !== victim.id) {
      kp = match.players.find((p) => p.id === attackerId);
      if (kp && !match.practice) {
        kp.kills += 1;
        kp.score += 1;
        kp.streak += 1;
        if (kp.streak > kp.bestStreak) kp.bestStreak = kp.streak;
        streak = kp.streak;
      }
    }

    const feedText = kp
      ? `${kp.name} blasted ${victim.name}`
      : weapon === "ring"
        ? `${victim.name} caught in the zone`
        : `${victim.name} exploded`;
    match.killFeed.unshift({
      text: feedText,
      killerColor: kp ? kp.color : "#f87171",
      victimColor: victim.color,
      at: match.roundTime,
    });
    if (match.killFeed.length > 5) match.killFeed.length = 5;

    events.push({
      type: "kill",
      victimId: victim.id,
      attackerId: kp ? kp.id : null,
      victimName: victim.name,
      attackerName: kp ? kp.name : null,
      x: victim.x,
      y: victim.y,
      color: victim.color,
      attackerColor: kp ? kp.color : "#f87171",
      streak,
      weapon: weapon || "standard",
    });
    return true;
  }

  function spawnPowerup(match, rng, events) {
    if (!match.powerupsEnabled) return;
    if (match.powerups.length >= MAX_POWERUPS) return;
    const r = rng || Math.random;
    const freePads = match.arena.powerupPads.filter(
      (pad) => !match.powerups.some((pu) => Math.hypot(pu.x - pad.x, pu.y - pad.y) < 30)
    );
    if (!freePads.length) return;
    const pad = freePads[Math.floor(r() * freePads.length)];
    const type = POWERUP_TYPES[Math.floor(r() * POWERUP_TYPES.length)];
    const pu = {
      id: "pu" + match.nextPowerupId++,
      type: type.id,
      label: type.label,
      short: type.short,
      color: type.color,
      x: pad.x,
      y: pad.y,
      age: 0,
    };
    match.powerups.push(pu);
    events.push({ type: "powerupSpawn", x: pu.x, y: pu.y, color: pu.color, label: pu.label });
  }

  function safestSpawn(match) {
    const alive = match.tanks.filter((t) => t.alive);
    if (!alive.length) return match.arena.spawns[0];
    let best = match.arena.spawns[0];
    let bestScore = -1;
    for (const sp of match.arena.spawns) {
      let minD = Infinity;
      for (const t of alive) {
        const d = Math.hypot(t.x - sp.x, t.y - sp.y);
        if (d < minD) minD = d;
      }
      if (minD > bestScore) {
        bestScore = minD;
        best = sp;
      }
    }
    return best;
  }

  function step(match, rawDt, rng) {
    const dt = clamp(Number(rawDt) || 0, 0, 0.05);
    const events = [];
    if (dt <= 0) return events;

    if (match.phase === "countdown") {
      const prevSec = Math.ceil(match.phaseTimer);
      match.phaseTimer -= dt;
      const nextSec = Math.ceil(match.phaseTimer);
      if (nextSec !== prevSec && nextSec > 0) {
        events.push({ type: "countdown", sec: nextSec });
      }
      // Allow turret aiming during countdown so players see their tank respond immediately!
      for (const t of match.tanks) {
        if (!t.alive) continue;
        if (t.input.aimActive) {
          t.turretAngle = moveAngleToward(t.turretAngle, t.input.aim, TURRET_TURN * dt);
        } else if (Math.hypot(t.input.mx, t.input.my) > 0.15) {
          const a = Math.atan2(t.input.my, t.input.mx);
          t.turretAngle = moveAngleToward(t.turretAngle, a, TURRET_TURN * dt);
        }
      }
      if (match.phaseTimer <= 0) {
        match.phase = "playing";
        match.phaseTimer = 0;
        events.push({ type: "go" });
      }
      return events;
    }

    if (match.phase === "roundEnd") {
      match.phaseTimer -= dt;
      // Keep fading recoil/flashes during celebration
      for (const t of match.tanks) {
        t.recoil = Math.max(0, t.recoil - dt * 5);
        t.hitFlash = Math.max(0, t.hitFlash - dt);
      }
      if (match.phaseTimer <= 0) {
        if (match.mode === "deathmatch" || match.round >= match.rounds) {
          match.phase = "matchEnd";
          events.push({ type: "matchEnd" });
        } else {
          startRound(match, rng);
          events.push({ type: "roundStart", round: match.round });
        }
      }
      return events;
    }

    if (match.phase !== "playing") return events;

    match.roundTime += dt;

    // 1. Power-up spawning
    if (match.powerupsEnabled) {
      match.powerupTimer -= dt;
      if (match.powerupTimer <= 0) {
        spawnPowerup(match, rng, events);
        match.powerupTimer = POWERUP_INTERVAL;
      }
      for (const pu of match.powerups) pu.age += dt;
    }

    // 2. Sudden Death ring (LTS only)
    if (!match.practice && match.mode === "lts" && match.roundTime > SUDDEN_DEATH_START) {
      const shrinkRate = 28; // px/s
      match.ringRadius = Math.max(RING_MIN_R, match.ringRadius - shrinkRate * dt);
    }

    // 3. Deathmatch timer
    if (!match.practice && match.mode === "deathmatch") {
      match.dmRemaining = Math.max(0, match.dmRemaining - dt);
    }

    // 4. Update tanks
    for (const t of match.tanks) {
      t.recoil = Math.max(0, t.recoil - dt * 6);
      t.hitFlash = Math.max(0, t.hitFlash - dt);
      t.fireCd = Math.max(0, t.fireCd - dt);
      t.dashCd = Math.max(0, t.dashCd - dt);
      t.spawnShield = Math.max(0, t.spawnShield - dt);
      t.speedTimer = Math.max(0, t.speedTimer - dt);

      if (!t.alive) {
        if (match.practice || match.mode === "deathmatch") {
          t.respawnTimer -= dt;
          if (t.respawnTimer <= 0) {
            const sp = safestSpawn(match);
            t.x = sp.x;
            t.y = sp.y;
            t.vx = 0;
            t.vy = 0;
            t.hullAngle = sp.angle;
            t.turretAngle = sp.angle;
            t.hp = t.maxHp;
            t.alive = true;
            t.ammo = MAX_AMMO;
            t.spawnShield = SPAWN_SHIELD;
            t.shield = 0;
            t.killedBy = null;
            events.push({ type: "respawn", tankId: t.id, x: t.x, y: t.y, color: t.color });
          }
        }
        continue;
      }

      // Ammo reload
      if (t.ammo < MAX_AMMO) {
        const reloadDur = t.speedTimer > 0 ? RELOAD_TIME * 0.62 : RELOAD_TIME;
        t.reloadTimer += dt;
        if (t.reloadTimer >= reloadDur) {
          t.reloadTimer -= reloadDur;
          t.ammo++;
        }
      } else {
        t.reloadTimer = 0;
      }

      // Movement vector
      let mx = t.input.mx;
      let my = t.input.my;
      const mag = Math.hypot(mx, my);
      if (mag > 1) {
        mx /= mag;
        my /= mag;
      }

      // Dash trigger
      const wantDash = t.input.dash || t.input.dashSeq > t.lastDashSeq;
      if (t.input.dashSeq > t.lastDashSeq) t.lastDashSeq = t.input.dashSeq;
      if (wantDash && t.dashCd <= 0) {
        const dashAngle = mag > 0.15 ? Math.atan2(my, mx) : t.hullAngle;
        t.dashTimer = DASH_DUR;
        t.dashCd = t.speedTimer > 0 ? DASH_CD * 0.65 : DASH_CD;
        t.dashVx = Math.cos(dashAngle) * DASH_SPEED * paceScale(match);
        t.dashVy = Math.sin(dashAngle) * DASH_SPEED * paceScale(match);
        t.hullAngle = dashAngle;
        events.push({ type: "dash", tankId: t.id, x: t.x, y: t.y, angle: dashAngle, color: t.color });
      }

      const spd = TANK_SPEED * paceScale(match) * (t.speedTimer > 0 ? 1.36 : 1);
      if (t.dashTimer > 0) {
        t.dashTimer -= dt;
        t.vx = t.dashVx;
        t.vy = t.dashVy;
      } else if (mag > 0.1) {
        const targetAngle = Math.atan2(my, mx);
        t.hullAngle = moveAngleToward(t.hullAngle, targetAngle, HULL_TURN * dt);
        const targetVx = mx * spd;
        const targetVy = my * spd;
        const accel = Math.min(1, dt * 15);
        t.vx += (targetVx - t.vx) * accel;
        t.vy += (targetVy - t.vy) * accel;
      } else {
        const drag = Math.max(0, 1 - dt * 12);
        t.vx *= drag;
        t.vy *= drag;
        if (Math.hypot(t.vx, t.vy) < 4) {
          t.vx = 0;
          t.vy = 0;
        }
      }

      // Turret angle
      if (t.input.aimActive) {
        t.turretAngle = moveAngleToward(t.turretAngle, t.input.aim, TURRET_TURN * dt);
      } else if (mag > 0.12) {
        t.turretAngle = moveAngleToward(t.turretAngle, Math.atan2(my, mx), TURRET_TURN * 0.85 * dt);
      }

      // Integrate position
      const prevX = t.x;
      const prevY = t.y;
      t.x += t.vx * dt;
      t.y += t.vy * dt;

      // Resolve tank vs walls (2 passes for clean corners)
      for (let pass = 0; pass < 2; pass++) {
        for (const w of match.arena.walls) {
          if (w.hp <= 0) continue;
          const res = resolveCircleWall(t.x, t.y, TANK_R, w);
          if (res) {
            t.x = res.x;
            t.y = res.y;
          }
        }
      }
      t.x = clamp(t.x, BORDER + TANK_R, W - BORDER - TANK_R);
      t.y = clamp(t.y, BORDER + TANK_R, H - BORDER - TANK_R);

      // Tread mark spacing tracker
      const moved = Math.hypot(t.x - prevX, t.y - prevY);
      t.treadDist += moved;
      if (t.treadDist >= 16) {
        t.treadDist -= 16;
        events.push({ type: "tread", x: t.x, y: t.y, angle: t.hullAngle });
      }

      // Fire trigger
      const wantFire = t.input.fire || t.input.fireSeq > t.lastFireSeq;
      if (t.input.fireSeq > t.lastFireSeq) t.lastFireSeq = t.input.fireSeq;
      if (wantFire) {
        fireTank(match, t, events);
      }

      // Sudden death ring damage
      if (!match.practice && match.mode === "lts" && match.roundTime > SUDDEN_DEATH_START) {
        const distFromCenter = Math.hypot(t.x - W / 2, t.y - H / 2);
        if (distFromCenter > match.ringRadius - TANK_R * 0.3) {
          t.ringTick += dt;
          if (t.ringTick >= 0.7) {
            t.ringTick = 0;
            damageTank(match, t, 1, null, "ring", events);
          }
        } else {
          t.ringTick = 0;
        }
      }
    }

    // 5. Tank vs Tank separation
    for (let i = 0; i < match.tanks.length; i++) {
      const a = match.tanks[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < match.tanks.length; j++) {
        const b = match.tanks[j];
        if (!b.alive) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minD = TANK_R * 2;
        if (dist < minD) {
          const nx = dist > 1e-4 ? dx / dist : 1;
          const ny = dist > 1e-4 ? dy / dist : 0;
          const push = (minD - dist) * 0.5;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
        }
      }
    }

    // 6. Power-up pickups
    for (let i = match.powerups.length - 1; i >= 0; i--) {
      const pu = match.powerups[i];
      let picked = false;
      for (const t of match.tanks) {
        if (!t.alive) continue;
        if (Math.hypot(t.x - pu.x, t.y - pu.y) < TANK_R + POWERUP_R) {
          const def = POWERUP_TYPES.find((x) => x.id === pu.type);
          if (def.id === "shield") {
            t.shield = 1;
          } else if (def.id === "speed") {
            t.speedTimer = def.dur;
          } else {
            t.weapon = def.id;
            t.weaponAmmo = def.ammo;
          }
          events.push({
            type: "pickup",
            tankId: t.id,
            x: pu.x,
            y: pu.y,
            color: pu.color,
            label: pu.label,
            kind: pu.type,
          });
          match.powerups.splice(i, 1);
          picked = true;
          break;
        }
      }
      if (picked) continue;
    }

    // 7. Update bullets (2 sub-steps to prevent tunneling)
    const SUB = 2;
    const subDt = dt / SUB;
    for (let i = match.bullets.length - 1; i >= 0; i--) {
      const b = match.bullets[i];
      b.life -= dt;
      b.age += dt;
      if (b.life <= 0) {
        match.bullets.splice(i, 1);
        continue;
      }

      let dead = false;
      for (let s = 0; s < SUB && !dead; s++) {
        b.x += b.vx * subDt;
        b.y += b.vy * subDt;

        // Wall / Crate collision
        for (const w of match.arena.walls) {
          if (w.hp <= 0) continue;
          const res = resolveCircleWall(b.x, b.y, b.r, w);
          if (!res) continue;

          if (w.destructible) {
            const crateDmg = b.kind === "mega" || b.kind === "rail" ? 2 : 1;
            w.hp = Math.max(0, w.hp - crateDmg);
            events.push({
              type: w.hp <= 0 ? "crateBreak" : "crateHit",
              x: w.x + w.w / 2,
              y: w.y + w.h / 2,
              w: w.w,
              h: w.h,
            });
            if (b.kind === "rail") {
              // Rail pierces right through crates!
              continue;
            }
          }

          if (b.bouncesLeft > 0) {
            b.x = res.x;
            b.y = res.y;
            if (Math.abs(res.nx) > Math.abs(res.ny)) b.vx = -b.vx;
            else b.vy = -b.vy;
            b.bouncesLeft -= 1;
            events.push({ type: "ricochet", x: b.x, y: b.y, color: b.color });
          } else {
            if (b.splash > 0) {
              triggerSplash(match, b, events);
            } else {
              events.push({ type: "wallHit", x: b.x, y: b.y, color: b.color });
            }
            dead = true;
          }
          break;
        }
        if (dead) break;

        // Tank collision (enemy shells hit tanks; own shells never kill the shooter)
        for (const t of match.tanks) {
          if (!t.alive) continue;
          if (t.id === b.ownerId) continue;
          if (sameTeam(match, b.ownerId, t.id)) continue;
          if (b.hitIds.includes(t.id)) continue;
          if (Math.hypot(t.x - b.x, t.y - b.y) < TANK_R + b.r) {
            b.hitIds.push(t.id);
            if (b.splash > 0) {
              triggerSplash(match, b, events);
              dead = true;
              break;
            } else {
              damageTank(match, t, b.dmg, b.ownerId, b.kind, events);
              // Knockback
              const spd = Math.hypot(b.vx, b.vy) || 1;
              t.vx += (b.vx / spd) * 120 * paceScale(match);
              t.vy += (b.vy / spd) * 120 * paceScale(match);
              if (!b.pierce) {
                dead = true;
                break;
              }
            }
          }
        }
      }

      if (dead) {
        match.bullets.splice(i, 1);
      }
    }

    // 8. Check round / match end conditions
    if (match.practice) {
      // Lobby practice never ends a round.
    } else if (match.mode === "lts") {
      const alive = match.tanks.filter((t) => t.alive);
      const sides = match.teams
        ? new Set(alive.map((t) => t.team)).size
        : alive.length;
      if (match.tanks.length >= 2 && sides <= 1) {
        if (match.phaseTimer <= 0) {
          // Brief 0.9s linger so final explosion finishes & mutual kills register
          match.phaseTimer = 0.9;
        } else {
          match.phaseTimer -= dt;
          if (match.phaseTimer <= 0) {
            finishRound(match, alive, events);
          }
        }
      }
    } else if (match.mode === "deathmatch" && match.dmRemaining <= 0) {
      match.phase = "roundEnd";
      match.phaseTimer = 2.6;
      if (match.teams) {
        const score = (team) => match.players.filter((p) => p.team === team).reduce((s, p) => s + p.score, 0);
        const red = score(0);
        const blue = score(1);
        if (red === blue) {
          match.roundWinnerId = null;
          match.roundDraw = true;
        } else {
          const team = red > blue ? 0 : 1;
          const winner = ranking(match).find((p) => p.team === team);
          match.roundWinnerId = winner ? winner.id : null;
          match.roundDraw = false;
        }
      } else {
        const top = ranking(match)[0];
        match.roundWinnerId = top ? top.id : null;
        match.roundDraw = false;
      }
      events.push({ type: "roundEnd", winnerId: match.roundWinnerId, draw: match.roundDraw });
    }

    return events;
  }

  function triggerSplash(match, b, events) {
    events.push({ type: "megaBlast", x: b.x, y: b.y, r: b.splash, color: b.color });
    for (const w of match.arena.walls) {
      if (!w.destructible || w.hp <= 0) continue;
      if (circleHitsRect(b.x, b.y, b.splash, w)) {
        w.hp = 0;
        events.push({ type: "crateBreak", x: w.x + w.w / 2, y: w.y + w.h / 2, w: w.w, h: w.h });
      }
    }
    for (const t of match.tanks) {
      if (!t.alive || t.id === b.ownerId) continue;
      if (sameTeam(match, b.ownerId, t.id)) continue;
      if (Math.hypot(t.x - b.x, t.y - b.y) <= b.splash + TANK_R) {
        damageTank(match, t, b.dmg, b.ownerId, "mega", events);
      }
    }
  }

  function finishRound(match, alive, events) {
    match.phase = "roundEnd";
    match.phaseTimer = 3.4;
    if (match.teams && alive.length) {
      const team = alive[0].team;
      match.players.forEach((p) => {
        if (p.team === team) {
          p.score += 3;
          p.roundWins += 1;
        }
      });
      match.roundWinnerId = alive[0].id;
      match.roundDraw = false;
    } else if (alive.length === 1) {
      const winner = match.players.find((p) => p.id === alive[0].id);
      if (winner) {
        winner.score += 3;
        winner.roundWins += 1;
        match.roundWinnerId = winner.id;
      }
      match.roundDraw = false;
    } else {
      match.roundWinnerId = null;
      match.roundDraw = true;
    }
    events.push({
      type: "roundEnd",
      winnerId: match.roundWinnerId,
      draw: match.roundDraw,
    });
  }

  function ranking(match) {
    return match.players.slice().sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.kills !== a.kills) return b.kills - a.kills;
      if (b.roundWins !== a.roundWins) return b.roundWins - a.roundWins;
      return a.deaths - b.deaths;
    });
  }

  function hudForPlayer(match, playerId) {
    const p = match.players.find((x) => x.id === playerId);
    if (!p) return null;
    const t = match.tanks.find((x) => x.id === playerId);
    const ranked = ranking(match);
    return {
      t: "state",
      phase: match.phase,
      mode: match.mode,
      round: match.round,
      rounds: match.rounds,
      mapName: match.arena ? match.arena.name : "",
      dmRemaining: Math.ceil(match.dmRemaining),
      you: {
        id: p.id,
        name: p.name,
        color: p.color,
        dark: p.dark,
        score: p.score,
        kills: p.kills,
        rank: ranked.indexOf(p) + 1,
        total: match.players.length,
        alive: t ? t.alive : true,
        inArena: !!t,
        hp: t ? t.hp : match.maxHp,
        maxHp: t ? t.maxHp : match.maxHp,
        ammo: t ? t.ammo : MAX_AMMO,
        maxAmmo: MAX_AMMO,
        liveShells: t ? liveShellCount(match, t.id) : 0,
        maxLiveShells: match.liveShells || 0,
        shield: t ? t.shield > 0 : false,
        weapon: t ? t.weapon : null,
        weaponAmmo: t ? t.weaponAmmo : 0,
        speed: t ? t.speedTimer > 0 : false,
        dashReady: t ? t.dashCd <= 0 : true,
        dashPct: t ? clamp(1 - t.dashCd / DASH_CD, 0, 1) : 1,
        respawn: t && !t.alive && (match.mode === "deathmatch" || match.practice) ? Math.ceil(t.respawnTimer) : 0,
        colorName: p.colorName,
        colorIdx: p.colorIdx,
        team: p.team,
        ready: !!p.ready,
        killedBy: t && t.killedBy
          ? ((match.players.find((x) => x.id === t.killedBy) || {}).name || null)
          : null,
      },
      teams: !!match.teams,
      practice: !!match.practice,
      phaseTimer: match.phaseTimer,
      aliveCount: match.tanks.filter((x) => x.alive).length,
      takenColors: match.players.map((x) => x.colorIdx),
      readyCount: match.players.filter((x) => x.ready).length,
      roundWinner: match.roundWinnerId
        ? (match.teams
          ? ((match.players.find((x) => x.id === match.roundWinnerId) || {}).team === 0 ? "Red Team" : "Blue Team")
          : (match.players.find((x) => x.id === match.roundWinnerId) || {}).name) || null
        : null,
      roundDraw: match.roundDraw,
      board:
        match.phase === "roundEnd" || match.phase === "matchEnd"
          ? ranked.map((x) => ({ name: x.name, color: x.color, score: x.score, kills: x.kills }))
          : undefined,
    };
  }

  return {
    W,
    H,
    BORDER,
    MAX_PLAYERS,
    TANK_R,
    BARREL_LEN,
    MAX_AMMO,
    DEFAULT_LIVE_SHELLS,
    DASH_CD,
    POWERUP_R,
    SUDDEN_DEATH_START,
    RING_START_R,
    PALETTE,
    POWERUP_TYPES,
    genCode,
    cleanCode,
    wrapAngle,
    BULLET_SPEED,
    SHELL_SPEEDS,
    SPAWN_SHIELD,
    COUNTDOWN,
    createMatch,
    addPlayer,
    removePlayer,
    setColor,
    setTeam,
    setReady,
    startMatch,
    startRound,
    startPractice,
    spawnPlayer,
    setInput,
    step,
    ranking,
    hudForPlayer,
    hasLineOfSight,
    resolveCircleWall,
    circleHitsRect,
  };
});
