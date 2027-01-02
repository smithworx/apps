import {
  GAME_W,
  GAME_H,
  PLATFORMS,
  POW_RECT,
  PIPES,
  PHYSICS,
  MODES,
  PLAYER_DEFS,
} from './constants.js?v=turtlehit1';

export function wrapX(x) {
  let r = x % GAME_W;
  if (r < 0) r += GAME_W;
  return r;
}

export function wrappedDeltaX(fromX, toX) {
  let dx = toX - fromX;
  if (dx > GAME_W / 2) dx -= GAME_W;
  if (dx < -GAME_W / 2) dx += GAME_W;
  return dx;
}

export function overlapsWrapped(a, b) {
  const acx = wrapX(a.x + a.w / 2);
  const bcx = wrapX(b.x + b.w / 2);
  const dx = Math.abs(wrappedDeltaX(acx, bcx));
  if (dx >= (a.w + b.w) / 2) return false;
  return a.y < b.y + b.h && a.y + a.h > b.y;
}

function platformOverlapX(entity, plat) {
  const x = wrapX(entity.x);
  const x2 = x + entity.w;
  if (x < plat.x + plat.w && x2 > plat.x) return true;
  if (x - GAME_W < plat.x + plat.w && x2 - GAME_W > plat.x) return true;
  if (x + GAME_W < plat.x + plat.w && x2 + GAME_W > plat.x) return true;
  return false;
}

function nextRand(state) {
  let t = (state.rngState += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function createPlayer(def, mode) {
  return {
    id: def.id,
    label: def.label,
    name: def.name,
    color: def.color,
    accent: def.accent,
    x: def.spawnX,
    y: 224 - PHYSICS.playerBigH,
    w: PHYSICS.playerBigW,
    h: PHYSICS.playerBigH,
    big: true,
    crouching: false,
    vx: 0,
    vy: 0,
    facing: def.facing,
    onGround: true,
    groundPlatformId: 'floor',
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    prevJump: false,
    prevGrab: false,
    grabHeld: false,
    grabBufferTimer: 0,
    prevCrouch: false,
    crouchHoldTimer: 0,
    skidding: false,
    walkPhase: 0,
    carryingId: null,
    stunTimer: 0,
    stompCooldown: 0,
    turtleBumpCooldown: 0,
    turtleBounceLock: 0,
    stompRebound: false,
    invulnTimer: 0.8,
    dead: false,
    deathTimer: 0,
    respawnPlatformTimer: 0,
    respawnX: def.respawnX,
    coins: 0,
    lives: mode.lives,
    score: 0,
    stats: {
      coins: 0,
      kos: 0,
      bumps: 0,
      stomps: 0,
      shellsKicked: 0,
      maxCombo: 0,
      flips: 0,
    },
  };
}

export function createGameState(options = {}) {
  const modeKey = MODES[options.mode] ? options.mode : 'classic';
  const mode = MODES[modeKey];
  const seed = typeof options.seed === 'number' ? options.seed >>> 0 : (Date.now() & 0xffffffff) >>> 0;

  return {
    modeKey,
    mode,
    phase: options.attract ? 'attract' : options.countdown ? 'ready' : 'playing',
    attract: Boolean(options.attract),
    readyTimer: options.countdown && !options.attract ? PHYSICS.readyDuration : 0,
    readyMark: options.countdown && !options.attract ? 3 : 0,
    showGoal: Boolean(options.showGoal && options.countdown && !options.attract),
    rngState: seed || 1337,
    nextEntityId: 1,
    elapsed: 0,
    timeLeft: mode.timeLimit,
    winnerId: null,
    winReason: '',
    screenShake: 0,
    hitstop: 0,

    players: PLAYER_DEFS.map((def) => createPlayer(def, mode)),
    turtles: [],
    spikeys: [],
    coins: [],
    mushrooms: [],
    flames: [],
    bumps: [],
    particles: [],
    popups: [],
    pipeFlashes: { topLeft: 0, topRight: 0, bottomLeft: 0, bottomRight: 0 },

    pow: {
      x: POW_RECT.x,
      y: POW_RECT.y,
      w: POW_RECT.w,
      h: POW_RECT.h,
      hits: PHYSICS.powMaxHits,
      regenTimer: 0,
      flashTimer: 0,
      shockwaveTimer: 0,
    },

    spawner: {
      turtleTimer: 1.0,
      spikeyTimer: 2.4,
      coinTimer: 2.2,
      flameTimer: mode.flameDelay,
      mushroomTimer: 14,
      lastPipe: 0,
      pipeCooldown: 0,
      pendingPipeCoins: 0,
    },

    events: [],
  };
}

function emitEvent(state, type, payload = {}) {
  state.events.push({ type, ...payload });
}

function addPopup(state, x, y, text, color = '#fde047') {
  state.popups.push({
    x: wrapX(x),
    y,
    text,
    color,
    timer: 0.95,
    maxTimer: 0.95,
  });
}

function addParticles(state, x, y, color, count = 6, speed = 80) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + nextRand(state) * 0.6;
    const spd = speed * (0.45 + nextRand(state) * 0.75);
    state.particles.push({
      x: wrapX(x),
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd - 35,
      color,
      size: nextRand(state) > 0.5 ? 3 : 2,
      timer: 0.35 + nextRand(state) * 0.25,
      maxTimer: 0.6,
    });
  }
}

function kickCoinsOnly(state) {
  return Boolean(state.mode.kickCoinsOnly);
}

function markPipeSpawn(state) {
  if (kickCoinsOnly(state)) {
    state.spawner.pipeCooldown = PHYSICS.pipeSpawnGap;
  }
}

function pipeMouthOccupied(state) {
  const nearMouth = (entity) => entity.y < 54 && (entity.x < 58 || entity.x + entity.w > GAME_W - 58);
  if (state.turtles.some((t) => t.state !== 'dead' && nearMouth(t))) return true;
  if (state.spikeys.some((s) => s.state !== 'dead' && nearMouth(s))) return true;
  if (state.coins.some((c) => nearMouth(c))) return true;
  if ((state.mushrooms || []).some((m) => nearMouth(m))) return true;
  return false;
}

function pipesReady(state) {
  if (!kickCoinsOnly(state)) return true;
  return state.spawner.pipeCooldown <= 0 && !pipeMouthOccupied(state);
}

function spawnPipeCoin(state) {
  if (kickCoinsOnly(state) && !pipesReady(state)) {
    state.spawner.pendingPipeCoins += 1;
    return null;
  }
  return spawnCoin(state);
}

export function spawnTurtle(state, opts = {}) {
  const fromLeft = typeof opts.fromLeft === 'boolean'
    ? opts.fromLeft
    : (state.spawner.lastPipe = 1 - state.spawner.lastPipe) === 0;
  const pipe = fromLeft ? PIPES.topLeft : PIPES.topRight;

  let kind = opts.kind;
  if (!kind) {
    const r = nextRand(state);
    if (r < 0.14 && state.elapsed > 10) kind = 'gold';
    else if (r < 0.44 && state.elapsed > 6) kind = 'red';
    else kind = 'green';
  }

  const dir = typeof opts.dir === 'number' ? opts.dir : pipe.dir;
  const speed = PHYSICS.turtleSpeed[kind] || PHYSICS.turtleSpeed.green;

  const turtle = {
    id: state.nextEntityId++,
    kind,
    state: opts.state || 'walk', // 'walk' | 'flipped' | 'carried' | 'shell' | 'dead'
    x: typeof opts.x === 'number' ? wrapX(opts.x) : (fromLeft ? pipe.exitX - 6 : pipe.exitX - 8),
    y: typeof opts.y === 'number' ? opts.y : pipe.exitY,
    w: PHYSICS.turtleW,
    h: opts.state === 'shell' ? PHYSICS.shellH : PHYSICS.turtleH,
    vx: typeof opts.vx === 'number' ? opts.vx : dir * speed,
    vy: typeof opts.vy === 'number' ? opts.vy : 0,
    dir,
    onGround: false,
    groundPlatformId: null,
    walkPhase: 0,
    enraged: false,
    flippedTimer: opts.state === 'flipped' ? PHYSICS.flippedDuration : 0,
    flippedBy: null,
    carriedBy: null,
    ownerId: opts.ownerId ?? null,
    graceTimer: opts.graceTimer ?? 0,
    shellTimer: opts.state === 'shell' ? PHYSICS.shellMaxLife : 0,
    warps: 0,
    combo: 0,
    coinDroppedOnKick: false,
    warpCooldown: 0,
    deadTimer: 0,
  };

  state.turtles.push(turtle);
  if (typeof opts.x !== 'number') {
    state.pipeFlashes[fromLeft ? 'topLeft' : 'topRight'] = 0.45;
    emitEvent(state, 'pipeSpawn', { kind });
    markPipeSpawn(state);
  }
  return turtle;
}

export function spawnSpikey(state, opts = {}) {
  const fromLeft = typeof opts.fromLeft === 'boolean'
    ? opts.fromLeft
    : (state.spawner.lastPipe = 1 - state.spawner.lastPipe) === 0;
  const pipe = fromLeft ? PIPES.topLeft : PIPES.topRight;
  const dir = typeof opts.dir === 'number' ? opts.dir : pipe.dir;
  const speed = PHYSICS.spikeySpeed;

  const spikey = {
    id: state.nextEntityId++,
    kind: 'spikey',
    state: opts.state || 'walk', // 'walk' | 'flipped' | 'dead'
    x: typeof opts.x === 'number' ? wrapX(opts.x) : (fromLeft ? pipe.exitX - 6 : pipe.exitX - 8),
    y: typeof opts.y === 'number' ? opts.y : pipe.exitY,
    w: PHYSICS.spikeyW,
    h: PHYSICS.spikeyH,
    vx: typeof opts.vx === 'number' ? opts.vx : dir * speed,
    vy: typeof opts.vy === 'number' ? opts.vy : 0,
    dir,
    onGround: false,
    groundPlatformId: null,
    walkPhase: 0,
    flippedTimer: opts.state === 'flipped' ? PHYSICS.flippedDuration : 0,
    flippedBy: null,
    warpCooldown: 0,
    deadTimer: 0,
  };

  state.spikeys.push(spikey);
  if (typeof opts.x !== 'number') {
    state.pipeFlashes[fromLeft ? 'topLeft' : 'topRight'] = 0.45;
    emitEvent(state, 'pipeSpawn', { kind: 'spikey' });
    markPipeSpawn(state);
  }
  return spikey;
}

export function spawnCoin(state, opts = {}) {
  const fromLeft = typeof opts.fromLeft === 'boolean' ? opts.fromLeft : nextRand(state) < 0.5;
  const pipe = fromLeft ? PIPES.topLeft : PIPES.topRight;
  const dir = typeof opts.dir === 'number' ? opts.dir : pipe.dir;

  const coin = {
    id: state.nextEntityId++,
    x: typeof opts.x === 'number' ? wrapX(opts.x) : (fromLeft ? pipe.exitX - 4 : pipe.exitX - 6),
    y: typeof opts.y === 'number' ? opts.y : pipe.exitY + 1,
    w: PHYSICS.coinW,
    h: PHYSICS.coinH,
    vx: typeof opts.vx === 'number' ? opts.vx : dir * PHYSICS.coinSpeed,
    vy: typeof opts.vy === 'number' ? opts.vy : -40,
    onGround: false,
    groundPlatformId: null,
    timer: opts.life ?? PHYSICS.coinLife,
    spinPhase: nextRand(state) * Math.PI * 2,
    ignorePlayerId: opts.ignorePlayerId ?? null,
    ignoreTimer: opts.ignoreTimer ?? 0,
    bounces: opts.bounces ?? true,
  };

  state.coins.push(coin);
  if (typeof opts.x !== 'number') {
    state.pipeFlashes[fromLeft ? 'topLeft' : 'topRight'] = 0.35;
    markPipeSpawn(state);
  }
  return coin;
}

function spawnFlame(state) {
  const fromLeft = nextRand(state) < 0.5;
  const tierY = nextRand(state) < 0.5 ? 106 : 158;
  state.flames.push({
    id: state.nextEntityId++,
    x: fromLeft ? 10 : GAME_W - 22,
    y: tierY,
    w: PHYSICS.flameW,
    h: PHYSICS.flameH,
    vx: (fromLeft ? 1 : -1) * PHYSICS.flameSpeed,
    vy: 0,
    dir: fromLeft ? 1 : -1,
    warmTimer: 1.2, // telegraph before lethal
    lifeTimer: 16,
    hopPhase: 0,
    baseY: tierY,
  });
  emitEvent(state, 'flameSpawn');
}

function spillPlayerCoins(state, victim, count) {
  const actual = Math.min(count, victim.coins);
  if (actual <= 0) return;
  victim.coins -= actual;
  for (let i = 0; i < actual; i++) {
    const dir = i % 2 === 0 ? -1 : 1;
    spawnCoin(state, {
      x: victim.x + 2,
      y: victim.y - 4,
      vx: dir * (58 + i * 24),
      vy: -175 - i * 18,
      ignorePlayerId: victim.id,
      ignoreTimer: 0.7,
      life: 11,
    });
  }
}

export function spawnOpening(state) {
  if (state.mode.kickCoinsOnly) {
    // Kick Coins opens with one pipe spawn. The rest come out one at a time.
    spawnSpikey(state, { fromLeft: true });
  } else {
    spawnTurtle(state, { fromLeft: true, kind: 'green' });
    spawnTurtle(state, { fromLeft: false, kind: 'green' });
  }
  if (state.modeKey !== 'survival' && !state.mode.kickCoinsOnly) {
    // One floor coin in front of each spawn so the opening pickup is equal and obvious.
    spawnCoin(state, { x: 108, y: 212, vx: 0, vy: 0 });
    spawnCoin(state, { x: 266, y: 212, vx: 0, vy: 0 });
  }
}

function turnWalkerAwayFromPlayer(turtle, player) {
  const away = wrappedDeltaX(wrapX(turtle.x + turtle.w / 2), wrapX(player.x + player.w / 2)) >= 0 ? 1 : -1;
  setWalkerDir(turtle, away);
}

function applyPlayerHitbox(player) {
  if (player.crouching && player.big) {
    player.w = PHYSICS.playerBigW;
    player.h = PHYSICS.playerCrouchH;
  } else if (player.big) {
    player.w = PHYSICS.playerBigW;
    player.h = PHYSICS.playerBigH;
  } else {
    player.w = PHYSICS.playerW;
    player.h = PHYSICS.playerH;
  }
}

function standBlocked(player, surfaces) {
  const standH = PHYSICS.playerBigH;
  const feet = player.y + player.h;
  const standY = feet - standH;
  const probe = { x: player.x, y: standY, w: PHYSICS.playerBigW, h: standH };
  for (const s of surfaces) {
    if (!platformOverlapX(probe, s)) continue;
    if (standY < s.y + s.h && feet > s.y + 1 && standY < s.y) return true;
  }
  return standY < 14;
}

export function setPlayerSize(player, big) {
  const feet = player.y + player.h;
  const grew = !player.big && Boolean(big);
  player.big = Boolean(big);
  player.crouching = false;
  applyPlayerHitbox(player);
  player.y = feet - player.h;
  if (grew) {
    // Keep the new head from popping into a platform if we grew under one.
    for (const plat of PLATFORMS) {
      if (!platformOverlapX(player, plat)) continue;
      const underside = plat.y + plat.h;
      if (player.y < underside && feet > plat.y) {
        player.y = underside;
      }
    }
  }
}

function setPlayerCrouch(player, crouching, surfaces) {
  if (!player.big) {
    if (player.crouching) {
      const feet = player.y + player.h;
      player.crouching = false;
      applyPlayerHitbox(player);
      player.y = feet - player.h;
    }
    return;
  }

  if (crouching) {
    if (player.crouching) return;
    const feet = player.y + player.h;
    player.crouching = true;
    applyPlayerHitbox(player);
    player.y = feet - player.h;
    return;
  }

  if (!player.crouching) return;
  if (standBlocked(player, surfaces)) return;
  const feet = player.y + player.h;
  player.crouching = false;
  applyPlayerHitbox(player);
  player.y = feet - player.h;
}

export function spawnMushroom(state, opts = {}) {
  const fromLeft = typeof opts.fromLeft === 'boolean' ? opts.fromLeft : nextRand(state) < 0.5;
  const pipe = fromLeft ? PIPES.topLeft : PIPES.topRight;
  const dir = typeof opts.dir === 'number' ? opts.dir : pipe.dir;
  const mushroom = {
    id: state.nextEntityId++,
    x: typeof opts.x === 'number' ? wrapX(opts.x) : (fromLeft ? pipe.exitX - 2 : pipe.exitX - 14),
    y: typeof opts.y === 'number' ? opts.y : pipe.exitY,
    w: PHYSICS.mushroomW,
    h: PHYSICS.mushroomH,
    vx: typeof opts.vx === 'number' ? opts.vx : dir * PHYSICS.mushroomSpeed,
    vy: typeof opts.vy === 'number' ? opts.vy : 0,
    dir,
    onGround: false,
    timer: opts.life ?? PHYSICS.mushroomLife,
  };
  state.mushrooms.push(mushroom);
  if (typeof opts.x !== 'number') {
    state.pipeFlashes[fromLeft ? 'topLeft' : 'topRight'] = 0.4;
    emitEvent(state, 'mushroomSpawn');
    markPipeSpawn(state);
  }
  return mushroom;
}

function shrinkPlayer(state, victim, reason) {
  if (victim.carryingId !== null) {
    const shell = state.turtles.find((t) => t.id === victim.carryingId);
    if (shell) {
      shell.state = 'flipped';
      shell.carriedBy = null;
      shell.vy = -80;
      shell.flippedTimer = PHYSICS.flippedDuration;
    }
    victim.carryingId = null;
  }
  setPlayerSize(victim, false);
  victim.invulnTimer = PHYSICS.shrinkInvuln;
  victim.vy = -120;
  victim.vx = -victim.facing * 40;
  victim.onGround = false;
  victim.groundPlatformId = null;
  addPopup(state, victim.x + victim.w / 2, victim.y - 6, 'SHRINK!', '#fb923c');
  addParticles(state, victim.x + victim.w / 2, victim.y + victim.h / 2, victim.color, 8, 90);
  emitEvent(state, 'shrink', { victimId: victim.id, reason });
}

export function koPlayer(state, victim, killerId = null, reason = 'shell') {
  if (state.phase !== 'playing') return false;
  if (victim.dead || victim.invulnTimer > 0 || victim.respawnPlatformTimer > 0) return false;

  if (victim.big) {
    shrinkPlayer(state, victim, reason);
    return true;
  }

  // Release any carried shell safely
  if (victim.carryingId !== null) {
    const shell = state.turtles.find((t) => t.id === victim.carryingId);
    if (shell) {
      shell.state = 'flipped';
      shell.carriedBy = null;
      shell.vy = -120;
      shell.vx = victim.facing * 30;
      shell.flippedTimer = PHYSICS.flippedDuration;
    }
    victim.carryingId = null;
  }

  victim.dead = true;
  victim.deathTimer = PHYSICS.respawnDelay;
  victim.onGround = false;
  victim.groundPlatformId = null;
  victim.vy = -225;
  victim.vx = -victim.facing * 38;
  victim.stunTimer = 0;

  if (state.modeKey === 'coinrush') {
    spillPlayerCoins(state, victim, 2);
  } else if (state.modeKey === 'classic') {
    spillPlayerCoins(state, victim, 1);
  }

  if (state.mode.lives > 0) {
    victim.lives = Math.max(0, victim.lives - 1);
  }

  const isOpponentKill = killerId !== null && killerId !== victim.id;
  if (isOpponentKill) {
    const killer = state.players[killerId];
    killer.stats.kos += 1;
    killer.score += 1000;
    addPopup(state, victim.x + victim.w / 2, victim.y - 6, 'KO!', killer.color);
  } else {
    addPopup(
      state,
      victim.x + victim.w / 2,
      victim.y - 6,
      reason === 'flame' ? 'ZAP!' : reason === 'turtle' ? 'HIT!' : 'OOPS!',
      '#fb923c'
    );
  }

  addParticles(state, victim.x + victim.w / 2, victim.y + victim.h / 2, victim.color, 12, 115);
  state.screenShake = Math.max(state.screenShake, 0.28);
  state.hitstop = 0.06;
  emitEvent(state, 'ko', { victimId: victim.id, killerId, reason });

  if (state.mode.lives > 0 && victim.lives <= 0) {
    state.phase = 'gameover';
    state.winnerId = 1 - victim.id;
    state.winReason = 'KNOCKOUT VICTORY!';
    emitEvent(state, 'gameover', { winnerId: state.winnerId, reason: state.winReason });
  }
  return true;
}

function awardCoin(state, player, coin) {
  player.coins += 1;
  player.score += 500;
  player.stats.coins += 1;
  addParticles(state, coin.x + coin.w / 2, coin.y + coin.h / 2, '#fde047', 7, 75);
  addPopup(state, coin.x + coin.w / 2, coin.y - 2, '+1', '#fde047');
  emitEvent(state, 'coin', { playerId: player.id, coins: player.coins });

  if (state.phase === 'playing' && state.mode.coinGoal > 0 && player.coins >= state.mode.coinGoal) {
    state.phase = 'gameover';
    state.winnerId = player.id;
    state.winReason = `${state.mode.coinGoal} COINS COLLECTED!`;
    emitEvent(state, 'gameover', { winnerId: player.id, reason: state.winReason });
  }
}

export function kickShell(state, turtle, player, dir, thrown = false) {
  turtle.state = 'shell';
  turtle.carriedBy = null;
  turtle.h = PHYSICS.shellH;
  turtle.dir = dir;
  turtle.vx = dir * (PHYSICS.shellSpeed[turtle.kind] || PHYSICS.shellSpeed.green);
  turtle.vy = thrown ? -55 : -24;
  turtle.ownerId = player.id;
  turtle.graceTimer = PHYSICS.shellGraceTime;
  turtle.shellTimer = PHYSICS.shellMaxLife;
  turtle.warps = 0;
  turtle.combo = 0;
  turtle.warpCooldown = 0;

  // Position cleanly ahead of player so it immediately moves forward
  turtle.x = wrapX(player.x + (dir > 0 ? player.w - 2 : -turtle.w + 2));

  player.stats.shellsKicked += 1;
  player.score += 200;

  if (!kickCoinsOnly(state) && !turtle.coinDroppedOnKick) {
    turtle.coinDroppedOnKick = true;
    const count = turtle.kind === 'gold' ? 2 : 1;
    for (let i = 0; i < count; i++) {
      // Wrap the drop so a kick at the screen edge still leaves a collectible coin.
      spawnCoin(state, {
        x: wrapX(turtle.x + 2 - dir * i * 6),
        y: Math.max(28, turtle.y - 6),
        vx: -dir * (42 + i * 28),
        vy: -165 - i * 20,
        life: 12,
        ignorePlayerId: player.id,
        ignoreTimer: 0.28,
      });
    }
  }

  addParticles(state, turtle.x + turtle.w / 2, turtle.y + turtle.h / 2, '#f8fafc', 6, 75);
  emitEvent(state, 'kick', { playerId: player.id, kind: turtle.kind, thrown });
}

function flipTurtle(state, turtle, byPlayerId, pushDx = 0) {
  if (turtle.state === 'walk') {
    turtle.state = 'flipped';
    turtle.vy = -175;
    turtle.vx = pushDx === 0 ? 0 : Math.sign(pushDx) * 32;
    turtle.onGround = false;
    turtle.groundPlatformId = null;
    turtle.flippedTimer = PHYSICS.flippedDuration;
    turtle.flippedBy = byPlayerId;
    if (byPlayerId === 0 || byPlayerId === 1) state.players[byPlayerId].stats.flips += 1;
    addParticles(state, turtle.x + turtle.w / 2, turtle.y + turtle.h / 2, '#86efac', 6, 70);
    emitEvent(state, 'flip', { playerId: byPlayerId, kind: turtle.kind });
  } else if (turtle.state === 'flipped') {
    // Classic Mario Bros.: bumping an already-flipped turtle sets it upright & enraged!
    turtle.state = 'walk';
    turtle.enraged = true;
    turtle.vy = -140;
    turtle.onGround = false;
    turtle.groundPlatformId = null;
    const spd = (PHYSICS.turtleSpeed[turtle.kind] || 42) + PHYSICS.turtleEnragedBonus;
    turtle.vx = turtle.dir * spd;
    emitEvent(state, 'unflip', { playerId: byPlayerId });
  } else if (turtle.state === 'shell') {
    turtle.state = 'flipped';
    turtle.h = PHYSICS.turtleH;
    turtle.vy = -165;
    turtle.vx = 0;
    turtle.onGround = false;
    turtle.groundPlatformId = null;
    turtle.flippedTimer = PHYSICS.flippedDuration;
    turtle.flippedBy = byPlayerId;
    if (byPlayerId === 0 || byPlayerId === 1) state.players[byPlayerId].stats.flips += 1;
    emitEvent(state, 'flip', { playerId: byPlayerId, kind: turtle.kind });
  }
}

function flipSpikey(state, spikey, byPlayerId, pushDx = 0) {
  if (spikey.state === 'walk') {
    spikey.state = 'flipped';
    spikey.vy = -175;
    spikey.vx = pushDx === 0 ? 0 : Math.sign(pushDx) * 32;
    spikey.onGround = false;
    spikey.groundPlatformId = null;
    spikey.flippedTimer = PHYSICS.flippedDuration;
    spikey.flippedBy = byPlayerId;
    if (byPlayerId === 0 || byPlayerId === 1) state.players[byPlayerId].stats.flips += 1;
    addParticles(state, spikey.x + spikey.w / 2, spikey.y + spikey.h / 2, '#f9a8d4', 6, 70);
    emitEvent(state, 'flip', { playerId: byPlayerId, kind: 'spikey' });
  } else if (spikey.state === 'flipped') {
    spikey.state = 'walk';
    spikey.vy = -140;
    spikey.onGround = false;
    spikey.groundPlatformId = null;
    spikey.vx = spikey.dir * PHYSICS.spikeySpeed;
    emitEvent(state, 'unflip', { playerId: byPlayerId });
  }
}

function vanishSpikey(state, spikey) {
  spikey.state = 'dead';
  spikey.deadTimer = 0;
  addParticles(state, spikey.x + spikey.w / 2, spikey.y + spikey.h / 2, '#f9a8d4', 8, 85);
  addPopup(state, spikey.x + spikey.w / 2, spikey.y - 6, 'POP!', '#f9a8d4');
}

export function kickSpikey(state, spikey, player, dir) {
  vanishSpikey(state, spikey);
  spikey.vx = dir * 40;
  spikey.vy = -80;

  player.score += 250;
  emitEvent(state, 'kick', { playerId: player.id, kind: 'spikey', thrown: false });

  // The kick pops the creature, and a coin comes out of a pipe.
  spawnPipeCoin(state);
}

function stompSpikey(state, spikey, player) {
  vanishSpikey(state, spikey);
  player.y = spikey.y - player.h;
  bouncePlayerOffTurtle(player);
  player.score += 150;
  player.stats.stomps += 1;
  emitEvent(state, 'stompShell', { playerId: player.id });
}

function applyPlatformBump(state, plat, bumpX, ownerId) {
  state.bumps.push({
    platformId: plat.id,
    x: wrapX(bumpX),
    y: plat.y,
    timer: PHYSICS.bumpDuration,
    maxTimer: PHYSICS.bumpDuration,
    ownerId,
  });
  emitEvent(state, 'bump', { platformId: plat.id, ownerId });

  // Affect turtles on this platform near bumpX
  for (const t of state.turtles) {
    if (t.state === 'dead' || t.state === 'carried') continue;
    const onThisPlat =
      t.groundPlatformId === plat.id ||
      (Math.abs(t.y + t.h - plat.y) <= 7 && t.vy >= -20);
    if (!onThisPlat) continue;
    const dx = wrappedDeltaX(bumpX, wrapX(t.x + t.w / 2));
    if (Math.abs(dx) <= 22) {
      flipTurtle(state, t, ownerId, dx);
    }
  }

  for (const s of state.spikeys) {
    if (s.state === 'dead') continue;
    const onThisPlat =
      s.groundPlatformId === plat.id ||
      (Math.abs(s.y + s.h - plat.y) <= 7 && s.vy >= -20);
    if (!onThisPlat) continue;
    const dx = wrappedDeltaX(bumpX, wrapX(s.x + s.w / 2));
    if (Math.abs(dx) <= 22) {
      flipSpikey(state, s, ownerId, dx);
    }
  }

  // Affect opponent player standing above bumpX
  for (const p of state.players) {
    if (p.id === ownerId || p.dead || p.invulnTimer > 0 || p.respawnPlatformTimer > 0) continue;
    const onThisPlat =
      p.groundPlatformId === plat.id ||
      (Math.abs(p.y + p.h - plat.y) <= 7 && p.vy >= -20);
    if (!onThisPlat) continue;
    const dx = wrappedDeltaX(bumpX, wrapX(p.x + p.w / 2));
    if (Math.abs(dx) <= 22) {
      p.vy = -188;
      p.vx = (dx >= 0 ? 1 : -1) * 72;
      p.onGround = false;
      p.groundPlatformId = null;
      p.stunTimer = Math.max(p.stunTimer, 0.45);
      if (!kickCoinsOnly(state)) spillPlayerCoins(state, p, 1);
      state.players[ownerId].stats.bumps += 1;
      addPopup(state, p.x + p.w / 2, p.y - 6, 'BONK!', '#38bdf8');
      addParticles(state, p.x + p.w / 2, p.y + p.h, '#fde047', 6, 80);
      emitEvent(state, 'bumpPlayer', { attackerId: ownerId, victimId: p.id });
    }
  }

  // Pop coins near bumpX
  for (const c of state.coins) {
    const onThisPlat = Math.abs(c.y + c.h - plat.y) <= 8;
    if (!onThisPlat) continue;
    const dx = wrappedDeltaX(bumpX, wrapX(c.x + c.w / 2));
    if (Math.abs(dx) <= 24) {
      c.vy = -170;
      c.onGround = false;
    }
  }
}

export function triggerPow(state, ownerId) {
  if (state.pow.hits <= 0) return false;
  state.pow.hits -= 1;
  state.pow.flashTimer = 0.35;
  state.pow.shockwaveTimer = 0.45;
  if (state.pow.hits === 0) {
    state.pow.regenTimer = PHYSICS.powRegenTime;
  }

  state.screenShake = Math.max(state.screenShake, 0.38);
  addPopup(state, POW_RECT.x + POW_RECT.w / 2, POW_RECT.y - 8, 'POW!', '#60a5fa');
  addParticles(state, POW_RECT.x + POW_RECT.w / 2, POW_RECT.y + POW_RECT.h / 2, '#93c5fd', 14, 125);
  emitEvent(state, 'pow', { ownerId, hitsLeft: state.pow.hits });

  // Flip every grounded turtle
  for (const t of state.turtles) {
    if (t.state === 'dead' || t.state === 'carried') continue;
    if (t.onGround) {
      flipTurtle(state, t, ownerId, 0);
    }
  }

  for (const s of state.spikeys) {
    if (s.state === 'dead') continue;
    if (s.onGround) {
      flipSpikey(state, s, ownerId, 0);
    }
  }

  // Pop grounded opponent
  for (const p of state.players) {
    if (p.id === ownerId || p.dead || p.invulnTimer > 0 || p.respawnPlatformTimer > 0) continue;
    if (p.onGround) {
      p.vy = -195;
      p.onGround = false;
      p.groundPlatformId = null;
      p.stunTimer = Math.max(p.stunTimer, 0.55);
      if (!kickCoinsOnly(state)) spillPlayerCoins(state, p, 1);
      addPopup(state, p.x + p.w / 2, p.y - 6, 'SHAKE!', '#60a5fa');
    }
  }

  // Banish active sewer flames
  for (const f of state.flames) {
    addParticles(state, f.x + f.w / 2, f.y + f.h / 2, '#a855f7', 10, 95);
  }
  state.flames = [];
  state.spawner.flameTimer = Math.max(state.spawner.flameTimer, 12);

  return true;
}

function bouncePlayerOffTurtle(p) {
  p.vy = -190;
  p.onGround = false;
  p.groundPlatformId = null;
  // Keep the same turtle from relaunching the player through a platform.
  p.turtleBounceLock = 0.22;
}

function getSolidSurfaces(state) {
  if (state.pow.hits > 0) {
    return [...PLATFORMS, { ...state.pow, id: 'pow', bumpable: true, isPow: true }];
  }
  return PLATFORMS;
}

function updatePlayer(state, p, input, dt, surfaces) {
  if (p.dead) {
    p.vy = Math.min(PHYSICS.maxFallSpeed * 1.2, p.vy + PHYSICS.gravity * dt);
    p.x = wrapX(p.x + p.vx * dt);
    p.y += p.vy * dt;
    p.deathTimer -= dt;

    if (p.deathTimer <= 0 && state.phase === 'playing') {
      if (state.mode.lives === 0 || p.lives > 0) {
        p.dead = false;
        setPlayerSize(p, true);
        p.crouching = false;
        p.x = p.respawnX;
        p.y = 32;
        p.vx = 0;
        p.vy = 0;
        p.onGround = true;
        p.groundPlatformId = 'respawn';
        p.respawnPlatformTimer = PHYSICS.respawnPlatformTime;
        p.invulnTimer = PHYSICS.postRespawnInvuln;
        p.stunTimer = 0;
        emitEvent(state, 'respawn', { playerId: p.id });
      }
    }
    return;
  }

  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.stunTimer > 0) p.stunTimer = Math.max(0, p.stunTimer - dt);
  if (p.stompCooldown > 0) p.stompCooldown = Math.max(0, p.stompCooldown - dt);
  if (p.turtleBumpCooldown > 0) p.turtleBumpCooldown = Math.max(0, p.turtleBumpCooldown - dt);
  if (p.turtleBounceLock > 0) p.turtleBounceLock = Math.max(0, p.turtleBounceLock - dt);

  const moveInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const jumpPressed = Boolean(input.jump) && !p.prevJump;
  const jumpReleased = !input.jump && p.prevJump;
  const grabPressed = Boolean(input.grab) && !p.prevGrab;
  p.grabHeld = Boolean(input.grab);
  if (grabPressed && p.carryingId === null) {
    p.grabBufferTimer = PHYSICS.grabBufferTime;
  } else if (p.grabBufferTimer > 0) {
    p.grabBufferTimer = Math.max(0, p.grabBufferTimer - dt);
  }
  const crouchHeld = Boolean(input.crouch);
  const crouchPressed = crouchHeld && !p.prevCrouch;
  const crouchReleased = !crouchHeld && p.prevCrouch;
  if (crouchHeld) p.crouchHoldTimer += dt;
  p.prevJump = Boolean(input.jump);
  p.prevGrab = Boolean(input.grab);
  p.prevCrouch = crouchHeld;

  const canControl = p.stunTimer <= 0;
  if (canControl) {
    setPlayerCrouch(p, Boolean(input.crouch) && !jumpPressed, surfaces);
  } else if (p.crouching) {
    setPlayerCrouch(p, false, surfaces);
  }

  // Respawn floating platform behavior
  if (p.respawnPlatformTimer > 0) {
    p.respawnPlatformTimer -= dt;
    p.vx = 0;
    p.vy = 0;
    if (moveInput !== 0 || jumpPressed || p.respawnPlatformTimer <= 0) {
      p.respawnPlatformTimer = 0;
      p.onGround = false;
      p.groundPlatformId = null;
      p.invulnTimer = Math.max(p.invulnTimer, PHYSICS.postRespawnInvuln);
      if (jumpPressed) {
        p.vy = PHYSICS.playerJumpVy * 0.72;
        emitEvent(state, 'jump', { playerId: p.id });
      }
      if (moveInput !== 0) {
        p.facing = moveInput;
        p.vx = moveInput * 55;
      }
    } else {
      return;
    }
  }

  if (jumpPressed) {
    p.jumpBufferTimer = PHYSICS.jumpBufferTime;
  } else if (p.jumpBufferTimer > 0) {
    p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
  }

  if (p.onGround) {
    p.coyoteTimer = PHYSICS.coyoteTime;
  } else if (p.coyoteTimer > 0) {
    p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
  }

  // Horizontal acceleration & crisp Mario-style friction/skid
  const maxSpd = p.carryingId !== null ? PHYSICS.playerCarrySpeed : PHYSICS.playerMaxSpeed;
  p.skidding = false;

  if (p.crouching) {
    // A squat keeps existing momentum and slides farther than a standing stop.
    if (p.onGround) {
      const decel = PHYSICS.playerCrouchFriction * dt;
      if (Math.abs(p.vx) <= decel) p.vx = 0;
      else p.vx -= Math.sign(p.vx) * decel;
    } else {
      p.vx *= Math.pow(0.92, dt * 60);
    }
  } else if (canControl && moveInput !== 0) {
    p.facing = moveInput;
    const reversing = p.vx !== 0 && Math.sign(p.vx) !== moveInput;
    if (p.onGround && reversing && Math.abs(p.vx) > 32) {
      p.skidding = true;
      p.vx += moveInput * PHYSICS.playerSkidFriction * dt;
    } else {
      const accel = p.onGround ? PHYSICS.playerAccel : PHYSICS.playerAirAccel;
      p.vx += moveInput * accel * dt;
    }
    if (Math.abs(p.vx) > maxSpd) {
      p.vx = Math.sign(p.vx) * maxSpd;
    }
  } else if (p.onGround) {
    const decel = PHYSICS.playerFriction * dt;
    if (Math.abs(p.vx) <= decel) p.vx = 0;
    else p.vx -= Math.sign(p.vx) * decel;
  } else {
    // Gentle air drag
    p.vx *= Math.pow(0.92, dt * 60);
  }

  // Jump execution with coyote + buffer
  if (canControl && p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
    p.vy = PHYSICS.playerJumpVy;
    p.onGround = false;
    p.groundPlatformId = null;
    p.coyoteTimer = 0;
    p.jumpBufferTimer = 0;
    emitEvent(state, 'jump', { playerId: p.id });
  }

  // Variable jump height cut
  if (jumpReleased && p.vy < -85) {
    p.vy *= PHYSICS.playerJumpCut;
  }

  // Grab throws or picks up. A quick Down tap picks up; holding Down only ducks.
  if (canControl) {
    const tappedCrouch = crouchReleased && p.crouchHoldTimer > 0 && p.crouchHoldTimer <= 0.22;
    if (p.carryingId !== null && (grabPressed || crouchPressed)) {
      const shell = state.turtles.find((t) => t.id === p.carryingId);
      p.carryingId = null;
      if (shell && shell.state === 'carried') {
        kickShell(state, shell, p, p.facing, true);
      }
    } else if (
      p.carryingId === null &&
      (p.grabHeld || p.grabBufferTimer > 0 || tappedCrouch || (!p.big && crouchPressed))
    ) {
      if (tryPickupFlipped(state, p)) p.grabBufferTimer = 0;
    }
  }
  if (crouchReleased) p.crouchHoldTimer = 0;

  // Apply gravity
  const g = p.vy < 0 ? PHYSICS.gravity : PHYSICS.fallGravity;
  p.vy = Math.min(PHYSICS.maxFallSpeed, p.vy + g * dt);

  // Move horizontally with wrap
  p.x = wrapX(p.x + p.vx * dt);

  // Vertical motion & platform/ceiling collisions
  const prevTop = p.y;
  const prevBottom = p.y + p.h;
  p.y += p.vy * dt;
  p.onGround = false;
  p.groundPlatformId = null;

  // Ceiling clamp at HUD
  if (p.y < 14) {
    p.y = 14;
    if (p.vy < 0) p.vy = 0;
  }

  for (const s of surfaces) {
    if (!platformOverlapX(p, s)) continue;

    // Landing on top
    if (p.vy >= 0 && prevBottom <= s.y + 4 && p.y + p.h >= s.y) {
      p.y = s.y - p.h;
      p.vy = 0;
      p.onGround = true;
      p.groundPlatformId = s.id;
      break;
    }

    // Head-bumping underside
    if (p.vy < 0 && prevTop >= s.y + s.h - 4 && p.y < s.y + s.h) {
      p.y = s.y + s.h;
      p.vy = 28;
      if (s.isPow) {
        triggerPow(state, p.id);
      } else if (s.bumpable) {
        applyPlatformBump(state, s, wrapX(p.x + p.w / 2), p.id);
      }
      break;
    }
  }

  // Walk animation phase
  if (p.onGround && Math.abs(p.vx) > 6) {
    p.walkPhase += Math.abs(p.vx) * dt * 0.14;
  } else if (p.onGround) {
    p.walkPhase = 0;
  }
}

function resolvePlayerVsPlayer(state, prevBottoms) {
  const [p1, p2] = state.players;
  if (p1.dead || p2.dead) return;
  if (p1.respawnPlatformTimer > 0 || p2.respawnPlatformTimer > 0) return;
  if (!overlapsWrapped(p1, p2)) return;

  // Check head-stomp: P1 stomps P2
  const p1Stomps = p1.vy > 35 && prevBottoms[0] <= p2.y + 9 && p2.stompCooldown <= 0 && p2.invulnTimer <= 0;
  const p2Stomps = p2.vy > 35 && prevBottoms[1] <= p1.y + 9 && p1.stompCooldown <= 0 && p1.invulnTimer <= 0;

  if (p1Stomps && !p2Stomps) {
    p1.y = p2.y - p1.h;
    p1.vy = -248;
    p2.stunTimer = Math.max(p2.stunTimer, PHYSICS.stunDuration);
    p2.stompCooldown = PHYSICS.stompCooldown;
    if (!kickCoinsOnly(state)) spillPlayerCoins(state, p2, 1);
    p1.stats.stomps += 1;
    p1.score += 300;
    addPopup(state, p2.x + p2.w / 2, p2.y - 6, 'STOMP!', p1.color);
    addParticles(state, p2.x + p2.w / 2, p2.y, '#fde047', 6, 75);
    emitEvent(state, 'stomp', { attackerId: 0, victimId: 1 });
    return;
  }

  if (p2Stomps && !p1Stomps) {
    p2.y = p1.y - p2.h;
    p2.vy = -248;
    p1.stunTimer = Math.max(p1.stunTimer, PHYSICS.stunDuration);
    p1.stompCooldown = PHYSICS.stompCooldown;
    if (!kickCoinsOnly(state)) spillPlayerCoins(state, p1, 1);
    p2.stats.stomps += 1;
    p2.score += 300;
    addPopup(state, p1.x + p1.w / 2, p1.y - 6, 'STOMP!', p2.color);
    addParticles(state, p1.x + p1.w / 2, p1.y, '#fde047', 6, 75);
    emitEvent(state, 'stomp', { attackerId: 1, victimId: 0 });
    return;
  }

  // Side jostle nudge
  const dx = wrappedDeltaX(wrapX(p1.x + p1.w / 2), wrapX(p2.x + p2.w / 2));
  const pushDir = dx >= 0 ? 1 : -1;
  p1.vx = -pushDir * Math.max(58, Math.abs(p1.vx) * 0.65);
  p2.vx = pushDir * Math.max(58, Math.abs(p2.vx) * 0.65);
  p1.x = wrapX(p1.x - pushDir * 2);
  p2.x = wrapX(p2.x + pushDir * 2);
}

function warpFromBottomPipe(state, entity, isLeftBottomPipe) {
  // Bottom-left pipe warps to top-right pipe (and vice versa) for exciting cross-arena trajectories!
  const exitPipe = isLeftBottomPipe ? PIPES.topRight : PIPES.topLeft;
  entity.x = isLeftBottomPipe ? exitPipe.exitX - entity.w : exitPipe.exitX - 2;
  entity.y = exitPipe.exitY;
  entity.vy = 0;
  entity.onGround = false;
  entity.groundPlatformId = null;
  entity.dir = exitPipe.dir;
  entity.vx = Math.abs(entity.vx) * exitPipe.dir;
  entity.warpCooldown = 0.6;
  state.pipeFlashes[isLeftBottomPipe ? 'bottomLeft' : 'bottomRight'] = 0.4;
  state.pipeFlashes[isLeftBottomPipe ? 'topRight' : 'topLeft'] = 0.45;
  emitEvent(state, 'pipeWarp', { isShell: entity.state === 'shell' });
}

function updateTurtles(state, dt, surfaces) {
  for (const t of state.turtles) {
    if (t.warpCooldown > 0) t.warpCooldown = Math.max(0, t.warpCooldown - dt);
    if (t.graceTimer > 0) t.graceTimer = Math.max(0, t.graceTimer - dt);

    if (t.state === 'dead') {
      t.vy += PHYSICS.gravity * dt;
      t.x = wrapX(t.x + t.vx * dt);
      t.y += t.vy * dt;
      t.deadTimer -= dt;
      continue;
    }

    if (t.state === 'carried') {
      const holder = state.players[t.carriedBy];
      if (!holder || holder.dead || holder.carryingId !== t.id) {
        t.state = 'flipped';
        t.carriedBy = null;
        t.flippedTimer = PHYSICS.flippedDuration;
      } else {
        t.x = wrapX(holder.x + (holder.facing > 0 ? holder.w - 3 : -t.w + 3));
        t.y = holder.y + 4;
        t.dir = holder.facing;
        t.flippedTimer -= dt * 0.35;
        if (t.flippedTimer <= 0) {
          // Turtle wakes up and hops out of player's hands!
          holder.carryingId = null;
          t.carriedBy = null;
          t.state = 'walk';
          t.enraged = true;
          t.vy = -140;
          const spd = (PHYSICS.turtleSpeed[t.kind] || 42) + PHYSICS.turtleEnragedBonus;
          t.vx = holder.facing * spd;
          emitEvent(state, 'unflip');
        }
      }
      continue;
    }

    if (t.state === 'flipped') {
      t.flippedTimer -= dt;
      if (t.onGround) {
        t.vx *= Math.pow(0.75, dt * 60);
        if (Math.abs(t.vx) < 2) t.vx = 0;
      }
      if (t.flippedTimer <= 0) {
        t.state = 'walk';
        t.enraged = true;
        t.vy = -125;
        const spd = (PHYSICS.turtleSpeed[t.kind] || 42) + PHYSICS.turtleEnragedBonus;
        t.vx = t.dir * spd;
        emitEvent(state, 'unflip');
      }
    } else if (t.state === 'walk') {
      const spd = (PHYSICS.turtleSpeed[t.kind] || 42) + (t.enraged ? PHYSICS.turtleEnragedBonus : 0);
      t.vx = t.dir * spd;
      t.walkPhase += Math.abs(t.vx) * dt * 0.14;
    } else if (t.state === 'shell') {
      t.shellTimer -= dt;
      t.walkPhase += Math.abs(t.vx) * dt * 0.25;
      if (t.shellTimer <= 0) {
        // Retire long-lived shell with a crisp sparkle
        t.state = 'dead';
        t.deadTimer = 0;
        addParticles(state, t.x + t.w / 2, t.y + t.h / 2, '#fde047', 8, 70);
        continue;
      }
    }

    // Physics step
    t.vy = Math.min(PHYSICS.maxFallSpeed, t.vy + PHYSICS.gravity * dt);
    t.x = wrapX(t.x + t.vx * dt);
    const prevBottom = t.y + t.h;
    t.y += t.vy * dt;
    t.onGround = false;
    t.groundPlatformId = null;

    for (const s of surfaces) {
      if (!platformOverlapX(t, s)) continue;
      if (t.vy >= 0 && prevBottom <= s.y + 5 && t.y + t.h >= s.y) {
        t.y = s.y - t.h;
        t.vy = 0;
        t.onGround = true;
        t.groundPlatformId = s.id;
        break;
      }
    }

    // Bottom pipe warp for walking turtles and sliding shells
    if (
      t.groundPlatformId === 'floor' &&
      t.warpCooldown <= 0 &&
      (t.state === 'walk' || t.state === 'shell')
    ) {
      if (t.vx < 0 && t.x <= PIPES.bottomLeft.enterX - 6) {
        if (t.state === 'shell') {
          t.warps += 1;
          if (t.warps > PHYSICS.shellMaxWarps) {
            t.state = 'dead';
            t.deadTimer = 0;
            addParticles(state, PIPES.bottomLeft.enterX, 214, '#86efac', 7, 70);
            continue;
          }
        }
        warpFromBottomPipe(state, t, true);
      } else if (t.vx > 0 && t.x + t.w >= PIPES.bottomRight.enterX + 6) {
        if (t.state === 'shell') {
          t.warps += 1;
          if (t.warps > PHYSICS.shellMaxWarps) {
            t.state = 'dead';
            t.deadTimer = 0;
            addParticles(state, PIPES.bottomRight.enterX, 214, '#86efac', 7, 70);
            continue;
          }
        }
        warpFromBottomPipe(state, t, false);
      }
    }
  }

  // Turtle vs Turtle collisions
  for (let i = 0; i < state.turtles.length; i++) {
    const a = state.turtles[i];
    if (a.state === 'dead') continue;
    for (let j = i + 1; j < state.turtles.length; j++) {
      const b = state.turtles[j];
      if (b.state === 'dead') continue;
      if (!overlapsWrapped(a, b)) continue;

      if (a.state === 'carried' || b.state === 'carried') {
        const held = a.state === 'carried' ? a : b;
        const incoming = a.state === 'carried' ? b : a;
        if (heldShellHit(incoming)) clashHeldShell(state, held, incoming);
        continue;
      }

      if (a.state === 'shell' && b.state === 'shell') {
        // Shell clash! Both smash & drop bonus coins
        a.state = 'dead';
        a.deadTimer = 0.6;
        a.vy = -180;
        b.state = 'dead';
        b.deadTimer = 0.6;
        b.vy = -180;
        const midX = a.x + a.w / 2;
        const midY = a.y;
        if (!kickCoinsOnly(state)) {
          spawnCoin(state, { x: midX - 4, y: midY - 4, vx: -55, vy: -175 });
          spawnCoin(state, { x: midX + 4, y: midY - 4, vx: 55, vy: -175 });
        }
        addParticles(state, midX, midY, '#fde047', 12, 110);
        addPopup(state, midX, midY - 8, 'CLASH!', '#fde047');
        emitEvent(state, 'shellClash');
      } else if (a.state === 'shell' || b.state === 'shell') {
        const shell = a.state === 'shell' ? a : b;
        const victim = a.state === 'shell' ? b : a;
        victim.state = 'dead';
        victim.deadTimer = 0.75;
        victim.vy = -195;
        victim.vx = shell.dir * 55;
        shell.combo += 1;
        if (shell.ownerId !== null) {
          const owner = state.players[shell.ownerId];
          owner.score += 400 * shell.combo;
          owner.stats.maxCombo = Math.max(owner.stats.maxCombo, shell.combo);
        }
        if (!kickCoinsOnly(state)) {
          spawnCoin(state, {
            x: victim.x + 2,
            y: victim.y - 4,
            vx: -shell.dir * 45,
            vy: -165,
          });
        }
        addParticles(state, victim.x + victim.w / 2, victim.y + victim.h / 2, '#4ade80', 8, 90);
        if (shell.combo >= 2) {
          addPopup(state, victim.x + victim.w / 2, victim.y - 8, `${shell.combo}x!`, '#38bdf8');
        }
        emitEvent(state, 'shellHitEnemy', { combo: shell.combo });
      } else if (a.state === 'walk' && b.state === 'walk') {
        // Send each turtle away from the other so they do not reverse back into a loop.
        bounceWalkersApart(a, b);
      } else if (
        (a.state === 'walk' && b.state === 'flipped') ||
        (a.state === 'flipped' && b.state === 'walk')
      ) {
        // A walker bumps a turtle on its back and turns around instead of passing through.
        const walker = a.state === 'walk' ? a : b;
        const flipped = a.state === 'flipped' ? a : b;
        const side = wrappedDeltaX(
          wrapX(flipped.x + flipped.w / 2),
          wrapX(walker.x + walker.w / 2)
        );
        const fromLeft = side < 0 || (side === 0 && walker.dir > 0);
        walker.dir = fromLeft ? -1 : 1;
        const spd = (PHYSICS.turtleSpeed[walker.kind] || 42) + (walker.enraged ? PHYSICS.turtleEnragedBonus : 0);
        walker.vx = walker.dir * spd;
        walker.x = wrapX(fromLeft ? flipped.x - walker.w - 0.5 : flipped.x + flipped.w + 0.5);
      }
    }
  }

  // Prune finished dead turtles
  state.turtles = state.turtles.filter((t) => !(t.state === 'dead' && (t.deadTimer <= 0 || t.y > GAME_H + 30)));
}

function walkerSpeed(entity) {
  if (entity.kind === 'spikey') return PHYSICS.spikeySpeed;
  return (PHYSICS.turtleSpeed[entity.kind] || 42) + (entity.enraged ? PHYSICS.turtleEnragedBonus : 0);
}

function setWalkerDir(turtle, dir) {
  turtle.dir = dir;
  turtle.vx = dir * walkerSpeed(turtle);
}

function bounceWalkersApart(a, b) {
  const side = wrappedDeltaX(wrapX(a.x + a.w / 2), wrapX(b.x + b.w / 2));
  const left = side >= 0 ? a : b;
  const right = side >= 0 ? b : a;
  setWalkerDir(left, -1);
  setWalkerDir(right, 1);
  right.x = wrapX(left.x + left.w + 0.5);
}

function smashTurtle(turtle) {
  turtle.state = 'dead';
  turtle.deadTimer = 0.6;
  turtle.vy = -180;
  turtle.vx = 0;
  turtle.carriedBy = null;
}

// A held shell blocks an incoming turtle. Both shells pop, and the holder stays safe.
function releaseHeldTurtle(state, turtle) {
  const holder = state.players.find((p) => p.carryingId === turtle.id);
  if (holder) holder.carryingId = null;
  turtle.carriedBy = null;
}

function clashHeldShell(state, held, incoming) {
  releaseHeldTurtle(state, held);
  releaseHeldTurtle(state, incoming);
  smashTurtle(held);
  smashTurtle(incoming);
  const midX = held.x + held.w / 2;
  const midY = held.y;
  addParticles(state, midX, midY, '#fde047', 12, 110);
  addPopup(state, midX, midY - 8, 'CLASH!', '#fde047');
  emitEvent(state, 'shellClash');
}

function heldShellHit(turtle) {
  return turtle.state === 'walk' || turtle.state === 'shell' || turtle.state === 'carried';
}

function tryPickupFlipped(state, player) {
  const feet = player.y + player.h;
  const reachH = Math.max(player.h, PHYSICS.playerH);
  const reach = PHYSICS.grabReach;
  const reachBox = { x: player.x - reach, y: feet - reachH - 6, w: player.w + reach * 2, h: reachH + 12 };
  let target = null;
  let best = Infinity;
  for (const turtle of state.turtles) {
    if (turtle.state !== 'flipped' || !overlapsWrapped(reachBox, turtle)) continue;
    const dist = Math.abs(
      wrappedDeltaX(wrapX(turtle.x + turtle.w / 2), wrapX(player.x + player.w / 2))
    );
    if (dist < best) {
      best = dist;
      target = turtle;
    }
  }
  if (!target) return false;
  player.carryingId = target.id;
  target.state = 'carried';
  target.carriedBy = player.id;
  target.vx = 0;
  target.vy = 0;
  target.onGround = false;
  emitEvent(state, 'grab', { playerId: player.id });
  return true;
}

function playerFullyInFrontOfBottomPipe(player, pipe) {
  if (!player.onGround) return false;
  const feet = player.y + player.h;
  if (Math.abs(feet - 224) > 2) return false;
  const x = wrapX(player.x);
  return x >= pipe.x && x + player.w <= pipe.x + pipe.w;
}

function creatureGoingIntoBottomPipe(creature, intoLeft) {
  if (!creature.onGround) return false;
  // The hit happens at the pipe mouth, often just before the creature
  // overlaps the pipe itself.
  return intoLeft ? creature.vx < 0 : creature.vx > 0;
}

// Players are drawn in front of the pipes. A creature walking into a bottom
// pipe passes behind a player who is standing fully in front of that pipe.
function shelteredByEnteringPipe(player, creature) {
  if (
    playerFullyInFrontOfBottomPipe(player, PIPES.bottomLeft) &&
    creatureGoingIntoBottomPipe(creature, true)
  ) {
    return true;
  }
  return (
    playerFullyInFrontOfBottomPipe(player, PIPES.bottomRight) &&
    creatureGoingIntoBottomPipe(creature, false)
  );
}

function resolvePlayerVsTurtles(state, prevBottoms) {
  for (const p of state.players) {
    if (p.onGround) p.stompRebound = false;
    if (p.dead || p.respawnPlatformTimer > 0) continue;

    for (const t of state.turtles) {
      if (t.state === 'dead' || t.state === 'carried') continue;
      if (!overlapsWrapped(p, t)) continue;
      if (shelteredByEnteringPipe(p, t)) continue;

      // Holding a shell shields the player. A turtle that reaches the holder
      // smashes with the held shell, and both disappear.
      if (p.carryingId !== null && (t.state === 'walk' || t.state === 'shell')) {
        const held = state.turtles.find((shell) => shell.id === p.carryingId);
        if (held && held.state === 'carried') {
          clashHeldShell(state, held, t);
          continue;
        }
      }

      if (t.state === 'flipped') {
        // The first jump flips a walking turtle. The bounce from that jump must
        // not kick it. After landing, jump on the flipped turtle to kick it,
        // or pick it up. Walking into a flipped turtle still kicks it.
        const landingOnFlipped = p.turtleBounceLock <= 0 && p.vy > 15 && prevBottoms[p.id] <= t.y + 8;
        const fromAbove = prevBottoms[p.id] <= t.y + 10;
        if (p.stompRebound) {
          continue;
        } else if (landingOnFlipped) {
          const kickDir = Math.sign(p.vx) || p.facing || 1;
          kickShell(state, t, p, kickDir, false);
          bouncePlayerOffTurtle(p);
        } else if (!fromAbove && p.grabHeld && p.carryingId === null && p.stunTimer <= 0) {
          tryPickupFlipped(state, p);
        } else if (!fromAbove && p.carryingId === null && Math.abs(p.vx) > 8) {
          const kickDir = Math.sign(p.vx) || p.facing || 1;
          kickShell(state, t, p, kickDir, false);
        }
      } else if (t.state === 'shell') {
        // Brief grace period right after kicking your own shell
        if (t.ownerId === p.id && t.graceTimer > 0) continue;

        // Check if player jumped ON TOP of the sliding shell to stop it!
        const stompingShell = p.turtleBounceLock <= 0 && p.vy > 15 && prevBottoms[p.id] <= t.y + 8;
        if (stompingShell) {
          p.y = t.y - p.h;
          bouncePlayerOffTurtle(p);
          t.state = 'flipped';
          t.h = PHYSICS.turtleH;
          t.vx = 0;
          t.vy = -30;
          t.flippedTimer = PHYSICS.flippedDuration;
          p.stompRebound = true;
          addParticles(state, t.x + t.w / 2, t.y, '#f8fafc', 6, 70);
          addPopup(state, t.x + t.w / 2, t.y - 6, 'STOP!', '#a5f3fc');
          emitEvent(state, 'stompShell', { playerId: p.id });
        } else if (p.crouching) {
          // Big crouched players duck under sliding shells.
          continue;
        } else {
          // LETHAL SHELL HIT!
          const ko = koPlayer(state, p, t.ownerId, 'shell');
          if (ko && p.dead) {
            // A knockout lets the shell keep going through the player.
            t.graceTimer = 0.25;
          } else if (ko) {
            // A shrink hit still bounces the shell back.
            t.vx = -t.vx * 0.7;
            t.dir = Math.sign(t.vx) || t.dir;
            t.graceTimer = 0.25;
          }
        }
      } else if (t.state === 'walk') {
        // Landing on a walking turtle flips it and bounces the player.
        // Side or underside contact shrinks a big player and KOs a small one.
        const stompingTurtle = p.turtleBounceLock <= 0 && p.vy > 15 && prevBottoms[p.id] <= t.y + 8;
        if (stompingTurtle) {
          p.y = t.y - p.h;
          bouncePlayerOffTurtle(p);
          flipTurtle(state, t, p.id, 0);
          p.stompRebound = true;
          addPopup(state, t.x + t.w / 2, t.y - 6, 'FLIP!', '#86efac');
        } else if (koPlayer(state, p, null, 'turtle')) {
          turnWalkerAwayFromPlayer(t, p);
        }
      }
    }
  }
}

function updateSpikeys(state, dt, surfaces) {
  for (const s of state.spikeys) {
    if (s.warpCooldown > 0) s.warpCooldown = Math.max(0, s.warpCooldown - dt);

    if (s.state === 'dead') {
      s.deadTimer -= dt;
      continue;
    }

    if (s.state === 'flipped') {
      s.flippedTimer -= dt;
      if (s.onGround) {
        s.vx *= Math.pow(0.75, dt * 60);
        if (Math.abs(s.vx) < 2) s.vx = 0;
      }
      if (s.flippedTimer <= 0) {
        s.state = 'walk';
        s.vy = -125;
        s.vx = s.dir * PHYSICS.spikeySpeed;
        addPopup(state, s.x + s.w / 2, s.y - 6, 'WAKE!', '#f9a8d4');
        emitEvent(state, 'unflip');
      }
    } else if (s.state === 'walk') {
      s.vx = s.dir * PHYSICS.spikeySpeed;
      s.walkPhase += Math.abs(s.vx) * dt * 0.14;
    }

    s.vy = Math.min(PHYSICS.maxFallSpeed, s.vy + PHYSICS.gravity * dt);
    s.x = wrapX(s.x + s.vx * dt);
    const prevBottom = s.y + s.h;
    s.y += s.vy * dt;
    s.onGround = false;
    s.groundPlatformId = null;

    for (const plat of surfaces) {
      if (!platformOverlapX(s, plat)) continue;
      if (s.vy >= 0 && prevBottom <= plat.y + 5 && s.y + s.h >= plat.y) {
        s.y = plat.y - s.h;
        s.vy = 0;
        s.onGround = true;
        s.groundPlatformId = plat.id;
        break;
      }
    }

    if (s.groundPlatformId === 'floor' && s.warpCooldown <= 0 && s.state === 'walk') {
      if (s.vx < 0 && s.x <= PIPES.bottomLeft.enterX - 6) {
        warpFromBottomPipe(state, s, true);
      } else if (s.vx > 0 && s.x + s.w >= PIPES.bottomRight.enterX + 6) {
        warpFromBottomPipe(state, s, false);
      }
    }
  }

  for (let i = 0; i < state.spikeys.length; i++) {
    const a = state.spikeys[i];
    if (a.state === 'dead') continue;
    for (let j = i + 1; j < state.spikeys.length; j++) {
      const b = state.spikeys[j];
      if (b.state === 'dead' || !overlapsWrapped(a, b)) continue;
      if (a.state === 'walk' && b.state === 'walk') {
        bounceWalkersApart(a, b);
      } else if (
        (a.state === 'walk' && b.state === 'flipped') ||
        (a.state === 'flipped' && b.state === 'walk')
      ) {
        const walker = a.state === 'walk' ? a : b;
        const flipped = a.state === 'flipped' ? a : b;
        const side = wrappedDeltaX(wrapX(flipped.x + flipped.w / 2), wrapX(walker.x + walker.w / 2));
        const fromLeft = side < 0 || (side === 0 && walker.dir > 0);
        walker.dir = fromLeft ? -1 : 1;
        walker.vx = walker.dir * PHYSICS.spikeySpeed;
        walker.x = wrapX(fromLeft ? flipped.x - walker.w - 0.5 : flipped.x + flipped.w + 0.5);
      }
    }
  }

  for (const s of state.spikeys) {
    if (s.state === 'dead') continue;
    for (const t of state.turtles) {
      if (t.state === 'dead' || t.state === 'carried') continue;
      if (!overlapsWrapped(s, t)) continue;

      if (t.state === 'shell') {
        s.state = 'dead';
        s.deadTimer = 0.45;
        s.vy = -180;
        s.vx = t.dir * 50;
        t.combo += 1;
        if (t.ownerId !== null) {
          const owner = state.players[t.ownerId];
          owner.score += 400 * t.combo;
          owner.stats.maxCombo = Math.max(owner.stats.maxCombo, t.combo);
        }
        addParticles(state, s.x + s.w / 2, s.y + s.h / 2, '#f9a8d4', 8, 90);
        emitEvent(state, 'shellHitEnemy', { combo: t.combo });
      } else if (t.state === 'walk' && s.state === 'walk') {
        bounceWalkersApart(t, s);
      } else if (t.state === 'walk' && s.state === 'flipped') {
        const side = wrappedDeltaX(wrapX(s.x + s.w / 2), wrapX(t.x + t.w / 2));
        const fromLeft = side < 0 || (side === 0 && t.dir > 0);
        t.dir = fromLeft ? -1 : 1;
        t.vx = t.dir * walkerSpeed(t);
        t.x = wrapX(fromLeft ? s.x - t.w - 0.5 : s.x + s.w + 0.5);
      } else if (t.state === 'flipped' && s.state === 'walk') {
        const side = wrappedDeltaX(wrapX(t.x + t.w / 2), wrapX(s.x + s.w / 2));
        const fromLeft = side < 0 || (side === 0 && s.dir > 0);
        s.dir = fromLeft ? -1 : 1;
        s.vx = s.dir * PHYSICS.spikeySpeed;
        s.x = wrapX(fromLeft ? t.x - s.w - 0.5 : t.x + t.w + 0.5);
      }
    }
  }

  state.spikeys = state.spikeys.filter((s) => !(s.state === 'dead' && s.deadTimer <= 0));
}

function resolvePlayerVsSpikeys(state, prevBottoms) {
  for (const p of state.players) {
    if (p.dead || p.respawnPlatformTimer > 0) continue;

    for (const s of state.spikeys) {
      if (s.state === 'dead') continue;
      if (!overlapsWrapped(p, s)) continue;
      if (shelteredByEnteringPipe(p, s)) continue;

      const landingOnSpikey = p.turtleBounceLock <= 0 && p.vy > 15 && prevBottoms[p.id] <= s.y + 8;
      if (landingOnSpikey) {
        // Spikes are up while the creature is walking. Landing on it hurts the
        // player and leaves the spikey alive. A flipped one can still be stomped.
        if (s.state === 'walk') {
          koPlayer(state, p, null, 'spikey');
        } else {
          stompSpikey(state, s, p);
        }
        continue;
      }

      if (s.state === 'flipped') {
        const fromAbove = prevBottoms[p.id] <= s.y + 10;
        if (!fromAbove && p.carryingId === null && Math.abs(p.vx) > 8) {
          const kickDir = Math.sign(p.vx) || p.facing || 1;
          kickSpikey(state, s, p, kickDir);
        }
      } else if (s.state === 'walk') {
        // Upright spikes hurt on contact: big players shrink, small players die.
        koPlayer(state, p, null, 'spikey');
      }
    }
  }

  state.spikeys = state.spikeys.filter((s) => s.state !== 'dead' || s.deadTimer > 0);
}

function updateMushrooms(state, dt, surfaces) {
  for (const m of state.mushrooms) {
    m.timer -= dt;
    m.vy = Math.min(PHYSICS.maxFallSpeed, m.vy + PHYSICS.gravity * dt);
    m.x = wrapX(m.x + m.vx * dt);
    const prevBottom = m.y + m.h;
    m.y += m.vy * dt;
    m.onGround = false;

    for (const s of surfaces) {
      if (!platformOverlapX(m, s)) continue;
      if (m.vy >= 0 && prevBottom <= s.y + 5 && m.y + m.h >= s.y) {
        m.y = s.y - m.h;
        m.vy = 0;
        m.onGround = true;
        break;
      }
    }

    if (m.onGround) m.vx = m.dir * PHYSICS.mushroomSpeed;

    for (const p of state.players) {
      if (p.dead) continue;
      if (!overlapsWrapped(p, m)) continue;
      m.timer = -1;
      if (!p.big) {
        setPlayerSize(p, true);
        p.score += 1000;
        addPopup(state, p.x + p.w / 2, p.y - 6, 'BIG!', '#f87171');
        emitEvent(state, 'mushroom', { playerId: p.id, grew: true });
      } else {
        p.score += 400;
        addPopup(state, p.x + p.w / 2, p.y - 6, '+400', '#fca5a5');
        emitEvent(state, 'mushroom', { playerId: p.id, grew: false });
      }
      addParticles(state, m.x + m.w / 2, m.y + m.h / 2, '#f87171', 8, 80);
      break;
    }
  }
  state.mushrooms = state.mushrooms.filter((m) => m.timer > 0);
}

function updateCoins(state, dt, surfaces) {
  for (const c of state.coins) {
    c.timer -= dt;
    c.spinPhase += dt * 10;
    if (c.ignoreTimer > 0) c.ignoreTimer = Math.max(0, c.ignoreTimer - dt);

    c.vy = Math.min(PHYSICS.maxFallSpeed, c.vy + PHYSICS.gravity * 0.85 * dt);
    c.x = wrapX(c.x + c.vx * dt);
    const prevBottom = c.y + c.h;
    c.y += c.vy * dt;
    c.onGround = false;

    for (const s of surfaces) {
      if (!platformOverlapX(c, s)) continue;
      if (c.vy >= 0 && prevBottom <= s.y + 5 && c.y + c.h >= s.y) {
        c.y = s.y - c.h;
        if (c.bounces && Math.abs(c.vy) > 65) {
          c.vy = -c.vy * 0.45;
        } else {
          c.vy = 0;
          c.onGround = true;
        }
        break;
      }
    }

    if (c.onGround) {
      // Gentle rolling friction only if moving fast (spilled coins settle nicely)
      if (Math.abs(c.vx) > PHYSICS.coinSpeed) {
        c.vx *= Math.pow(0.92, dt * 60);
      }
    }

    // Player coin pickup
    for (const p of state.players) {
      if (p.dead) continue;
      if (c.ignoreTimer > 0 && c.ignorePlayerId === p.id) continue;
      if (overlapsWrapped(p, c)) {
        c.timer = -1;
        awardCoin(state, p, c);
        break;
      }
    }
  }

  state.coins = state.coins.filter((c) => c.timer > 0);
}

function updateFlames(state, dt) {
  for (const f of state.flames) {
    f.lifeTimer -= dt;
    if (f.warmTimer > 0) {
      f.warmTimer = Math.max(0, f.warmTimer - dt);
      continue;
    }
    f.hopPhase += dt * 7;
    f.x = wrapX(f.x + f.vx * dt);
    f.y = f.baseY - Math.abs(Math.sin(f.hopPhase)) * 11;

    for (const p of state.players) {
      if (p.dead || p.invulnTimer > 0 || p.respawnPlatformTimer > 0) continue;
      if (p.crouching) continue;
      if (overlapsWrapped(p, f)) {
        koPlayer(state, p, null, 'flame');
      }
    }
  }
  state.flames = state.flames.filter((f) => f.lifeTimer > 0);
}

function updateSpawners(state, dt) {
  if (state.spawner.pipeCooldown > 0) {
    state.spawner.pipeCooldown = Math.max(0, state.spawner.pipeCooldown - dt);
  }

  if (kickCoinsOnly(state)) {
    // One pipe emission at a time. Pending kick-coins go out before the next creature.
    if (state.spawner.pendingPipeCoins > 0 && pipesReady(state)) {
      spawnCoin(state);
      state.spawner.pendingPipeCoins -= 1;
    }

    const activeSpikeys = state.spikeys.filter((s) => s.state !== 'dead').length;
    const activeTurtles = state.turtles.filter((t) => t.state !== 'dead').length;
    const targetSpikeys = Math.min(4, 3 + Math.floor(state.elapsed / 28));
    const targetTurtles = state.elapsed > 18 ? 2 : 1;

    state.spawner.spikeyTimer -= dt;
    state.spawner.turtleTimer -= dt;

    if (pipesReady(state) && state.spawner.pendingPipeCoins === 0) {
      if (state.spawner.spikeyTimer <= 0 && activeSpikeys < targetSpikeys) {
        spawnSpikey(state);
        state.spawner.spikeyTimer = activeSpikeys < 2 ? 1.5 : 2.6;
      } else if (state.spawner.turtleTimer <= 0 && activeTurtles < targetTurtles) {
        spawnTurtle(state);
        state.spawner.turtleTimer = 7.5;
      } else {
        if (state.spawner.spikeyTimer <= 0) state.spawner.spikeyTimer = 0.35;
        if (state.spawner.turtleTimer <= 0) state.spawner.turtleTimer = 0.45;
      }
    } else {
      if (state.spawner.spikeyTimer <= 0) state.spawner.spikeyTimer = 0.2;
      if (state.spawner.turtleTimer <= 0) state.spawner.turtleTimer = 0.25;
    }
  } else {
    // Desired turtle count scales gently from 3 -> 5 over the first 45s
    const targetTurtles = Math.min(5, 3 + Math.floor(state.elapsed / 22));
    const activeTurtles = state.turtles.filter((t) => t.state !== 'dead').length;

    state.spawner.turtleTimer -= dt;
    if (state.spawner.turtleTimer <= 0) {
      if (activeTurtles < targetTurtles) {
        spawnTurtle(state);
        state.spawner.turtleTimer = activeTurtles < 2 ? 1.4 : 3.2;
      } else {
        state.spawner.turtleTimer = 1.2;
      }
    }
  }

  // Pipe coins keep both win conditions thrilling
  state.spawner.coinTimer -= dt;
  if (state.spawner.coinTimer <= 0) {
    if (state.coins.length < 4 && state.modeKey !== 'survival' && !kickCoinsOnly(state)) {
      spawnCoin(state);
    }
    state.spawner.coinTimer = state.modeKey === 'coinrush' ? 2.6 : 4.0;
  }

  // Occasional anti-camp retro sewer flame (just like the screenshot!)
  if (!state.attract) {
    state.spawner.flameTimer -= dt;
    if (state.spawner.flameTimer <= 0) {
      if (state.flames.length === 0) {
        spawnFlame(state);
      }
      state.spawner.flameTimer = 22;
    }
  }

  // Rare mushrooms. A small player can eat one to grow big again.
  if (!state.attract) {
    state.spawner.mushroomTimer -= dt;
    if (state.spawner.mushroomTimer <= 0) {
      const someoneSmall = state.players.some((p) => !p.dead && !p.big);
      const chance = someoneSmall ? 0.42 : 0.18;
      if (state.mushrooms.length === 0 && state.elapsed > 12 && nextRand(state) < chance) {
        if (pipesReady(state)) {
          spawnMushroom(state);
        } else {
          state.spawner.mushroomTimer = 0.3;
        }
      }
      state.spawner.mushroomTimer = 16 + nextRand(state) * 10;
    }
  }

  // POW regeneration when empty
  if (state.pow.hits === 0) {
    state.pow.regenTimer -= dt;
    if (state.pow.regenTimer <= 0) {
      state.pow.hits = PHYSICS.powMaxHits;
      state.pow.flashTimer = 0.4;
      addPopup(state, POW_RECT.x + POW_RECT.w / 2, POW_RECT.y - 6, 'POW READY!', '#60a5fa');
      emitEvent(state, 'powRegen');
    }
  }
}

export function stepGame(state, inputs = [{}, {}], rawDt = 1 / 60) {
  state.events = [];
  if (state.phase === 'gameover') return state;

  const dt = Math.min(rawDt, 1 / 30);

  if (state.phase === 'ready') {
    const prevMark = state.readyMark;
    state.readyTimer = Math.max(0, state.readyTimer - dt);
    const mark = state.readyTimer > 0.45 ? Math.ceil(state.readyTimer - 0.45) : 0;
    state.readyMark = mark;
    if (mark !== prevMark) {
      emitEvent(state, mark === 0 ? 'go' : 'countdown', { mark });
    }
    if (state.readyTimer <= 0) {
      state.phase = 'playing';
      for (const p of state.players) {
        p.invulnTimer = PHYSICS.postReadyInvuln;
      }
      spawnOpening(state);
    }
    return state;
  }

  // Brief hitstop freeze-frame on big KOs for arcade punch
  if (state.hitstop > 0) {
    state.hitstop = Math.max(0, state.hitstop - dt);
    state.screenShake = Math.max(0, state.screenShake - dt);
    return state;
  }

  state.elapsed += dt;
  if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt);
  if (state.pow.flashTimer > 0) state.pow.flashTimer = Math.max(0, state.pow.flashTimer - dt);
  if (state.pow.shockwaveTimer > 0) state.pow.shockwaveTimer = Math.max(0, state.pow.shockwaveTimer - dt);

  for (const key of Object.keys(state.pipeFlashes)) {
    if (state.pipeFlashes[key] > 0) {
      state.pipeFlashes[key] = Math.max(0, state.pipeFlashes[key] - dt);
    }
  }

  // Countdown timer in Coin Rush
  if (state.phase === 'playing' && state.mode.timeLimit > 0) {
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.timeLeft <= 0) {
      const [p1, p2] = state.players;
      let winnerId = null;
      if (p1.coins > p2.coins) winnerId = 0;
      else if (p2.coins > p1.coins) winnerId = 1;
      else if (p1.stats.kos > p2.stats.kos) winnerId = 0;
      else if (p2.stats.kos > p1.stats.kos) winnerId = 1;
      else if (p1.score > p2.score) winnerId = 0;
      else if (p2.score > p1.score) winnerId = 1;

      state.phase = 'gameover';
      state.winnerId = winnerId;
      state.winReason = winnerId === null ? 'DRAW MATCH!' : 'TIME UP!';
      emitEvent(state, 'gameover', { winnerId, reason: state.winReason });
      return state;
    }
  }

  const surfaces = getSolidSurfaces(state);
  const prevBottoms = [state.players[0].y + state.players[0].h, state.players[1].y + state.players[1].h];

  for (let i = 0; i < state.players.length; i++) {
    updatePlayer(state, state.players[i], inputs[i] || {}, dt, surfaces);
  }

  resolvePlayerVsPlayer(state, prevBottoms);
  updateTurtles(state, dt, surfaces);
  resolvePlayerVsTurtles(state, prevBottoms);
  updateSpikeys(state, dt, surfaces);
  resolvePlayerVsSpikeys(state, prevBottoms);
  updateCoins(state, dt, surfaces);
  updateMushrooms(state, dt, surfaces);
  updateFlames(state, dt);
  updateSpawners(state, dt);

  // Update visual bumps, particles, popups
  for (const b of state.bumps) b.timer -= dt;
  state.bumps = state.bumps.filter((b) => b.timer > 0);

  for (const pt of state.particles) {
    pt.timer -= dt;
    pt.vy += 320 * dt;
    pt.x = wrapX(pt.x + pt.vx * dt);
    pt.y += pt.vy * dt;
  }
  state.particles = state.particles.filter((pt) => pt.timer > 0);

  for (const pop of state.popups) {
    pop.timer -= dt;
    pop.y -= 26 * dt;
  }
  state.popups = state.popups.filter((pop) => pop.timer > 0);

  return state;
}
