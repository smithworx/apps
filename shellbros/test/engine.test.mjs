import test from 'node:test';
import assert from 'node:assert/strict';

import { GAME_W, POW_RECT, PHYSICS } from '../js/constants.js';
import {
  createGameState,
  stepGame,
  spawnTurtle,
  spawnCoin,
  spawnMushroom,
  setPlayerSize,
  wrapX,
  wrappedDeltaX,
  overlapsWrapped,
  triggerPow,
} from '../js/engine.js';
import { createBotController } from '../js/ai.js';

function runFrames(state, frames, inputs = [{}, {}]) {
  for (let i = 0; i < frames; i++) {
    stepGame(state, inputs, 1 / 60);
  }
}

test('wrapX and wrappedDeltaX wrap seamlessly across screen boundaries', () => {
  assert.equal(wrapX(-5), GAME_W - 5);
  assert.equal(wrapX(GAME_W + 12), 12);
  assert.equal(wrappedDeltaX(GAME_W - 5, 5), 10);
  assert.equal(wrappedDeltaX(5, GAME_W - 5), -10);
  assert.equal(
    overlapsWrapped({ x: GAME_W - 6, y: 100, w: 14, h: 14 }, { x: 2, y: 100, w: 14, h: 14 }),
    true
  );
});

test('player jumps and bumps underside of platform to flip walking turtle', () => {
  const state = createGameState({ mode: 'classic', seed: 42 });
  const p1 = state.players[0];
  p1.x = 40;
  p1.y = 224 - p1.h;
  p1.onGround = true;
  p1.invulnTimer = 0;

  // Place a walking turtle directly above p1 on Lower Left platform (y = 172)
  const turtle = spawnTurtle(state, {
    x: 40,
    y: 172 - PHYSICS.turtleH,
    vx: 0,
    vy: 0,
    kind: 'green',
  });
  turtle.onGround = true;
  turtle.groundPlatformId = 'low-l';

  // Jump upward into the platform underside
  runFrames(state, 20, [{ jump: true }, {}]);

  assert.equal(turtle.state, 'flipped', 'turtle above bumped tile should flip');
  assert.equal(turtle.flippedBy, 0);
});

test('walking into a flipped turtle does not kick it away', () => {
  const state = createGameState({ mode: 'classic', seed: 7 });
  const p1 = state.players[0];
  p1.x = 80;
  p1.y = 224 - p1.h;
  p1.onGround = true;
  p1.invulnTimer = 0;

  const turtle = spawnTurtle(state, {
    x: 100,
    y: 224 - PHYSICS.turtleH,
    vx: 0,
    vy: 0,
    state: 'flipped',
    kind: 'green',
  });
  turtle.onGround = true;
  turtle.groundPlatformId = 'floor';

  runFrames(state, 12, [{ right: true }, {}]);

  assert.equal(turtle.state, 'flipped');
  assert.equal(p1.carryingId, null);
  assert.equal(p1.dead, false);
});

test('crouching by a flipped shell picks it up, and pressing down again throws it', () => {
  const state = createGameState({ mode: 'classic', seed: 41 });
  const p1 = state.players[0];
  p1.x = 80;
  p1.y = 224 - p1.h;
  p1.facing = 1;
  p1.onGround = true;
  p1.invulnTimer = 0;

  const turtle = spawnTurtle(state, {
    x: 96,
    y: 224 - PHYSICS.turtleH,
    vx: 0,
    vy: 0,
    state: 'flipped',
    kind: 'red',
  });
  turtle.onGround = true;

  stepGame(state, [{ crouch: true }, {}], 1 / 60);
  assert.equal(p1.carryingId, turtle.id);
  assert.equal(turtle.state, 'carried');

  // Holding down after the pickup should keep carrying the shell.
  runFrames(state, 8, [{ crouch: true }, {}]);
  assert.equal(p1.carryingId, turtle.id);
  assert.equal(turtle.state, 'carried');

  stepGame(state, [{ crouch: false }, {}], 1 / 60);
  stepGame(state, [{ crouch: true }, {}], 1 / 60);
  assert.equal(p1.carryingId, null);
  assert.equal(turtle.state, 'shell');
  assert.ok(turtle.vx > 180, 'thrown red shell moves at high speed');
});

test('grabbing and throwing a flipped turtle shell works with grab button', () => {
  const state = createGameState({ mode: 'classic', seed: 11 });
  const p1 = state.players[0];
  p1.x = 80;
  p1.y = 224 - p1.h;
  p1.facing = 1;
  p1.onGround = true;
  p1.invulnTimer = 0;

  const turtle = spawnTurtle(state, {
    x: 96,
    y: 224 - PHYSICS.turtleH,
    vx: 0,
    vy: 0,
    state: 'flipped',
    kind: 'red',
  });
  turtle.onGround = true;

  // Tap grab near flipped shell
  stepGame(state, [{ grab: true }, {}], 1 / 60);
  assert.equal(p1.carryingId, turtle.id);
  assert.equal(turtle.state, 'carried');

  // Release grab, then tap grab again to throw
  stepGame(state, [{ grab: false }, {}], 1 / 60);
  stepGame(state, [{ grab: true }, {}], 1 / 60);
  assert.equal(p1.carryingId, null);
  assert.equal(turtle.state, 'shell');
  assert.ok(turtle.vx > 180, 'thrown red shell moves at high speed');
});

test('sliding shell KOs rival player and wins match when rival runs out of lives', () => {
  const state = createGameState({ mode: 'classic', seed: 99 });
  const [p1, p2] = state.players;
  p1.invulnTimer = 0;
  p2.invulnTimer = 0;
  p2.lives = 1;
  setPlayerSize(p2, false);
  p2.x = 180;
  p2.y = 224 - p2.h;

  const shell = spawnTurtle(state, {
    x: 150,
    y: 224 - PHYSICS.shellH,
    vx: 190,
    vy: 0,
    state: 'shell',
    ownerId: 0,
    graceTimer: 0,
  });
  shell.onGround = true;

  runFrames(state, 15, [{}, {}]);

  assert.equal(p2.dead, true);
  assert.equal(p2.lives, 0);
  assert.equal(p1.stats.kos, 1);
  assert.equal(state.phase, 'gameover');
  assert.equal(state.winnerId, 0);
  assert.equal(state.winReason, 'KNOCKOUT VICTORY!');
});

test('landing on a walking turtle flips it without a KO', () => {
  const state = createGameState({ mode: 'classic', seed: 3 });
  const p1 = state.players[0];
  p1.x = 90;
  p1.y = 180;
  p1.vy = 160;
  p1.onGround = false;
  p1.invulnTimer = 0;

  const turtle = spawnTurtle(state, {
    x: 90,
    y: 224 - PHYSICS.turtleH,
    vx: 0,
    vy: 0,
    kind: 'green',
  });
  turtle.onGround = true;
  turtle.groundPlatformId = 'floor';
  turtle.state = 'walk';

  const livesBefore = p1.lives;
  let flipped = false;
  let bounced = false;
  for (let i = 0; i < 24; i++) {
    stepGame(state, [{}, {}], 1 / 60);
    if (turtle.state === 'flipped') {
      flipped = true;
      bounced = p1.vy < 0;
      break;
    }
  }

  assert.equal(flipped, true, 'landing on a walking turtle should flip it');
  assert.equal(bounced, true, 'stomping a turtle should bounce the player');
  assert.equal(p1.dead, false, 'stomping a walking turtle should not KO');
  assert.equal(p1.lives, livesBefore);
  assert.equal(turtle.flippedBy, 0);

  // A stomp bounces the player, then they land back on the same floor.
  let landedFloor = false;
  let landedAbove = false;
  for (let i = 0; i < 50; i++) {
    stepGame(state, [{}, {}], 1 / 60);
    if (p1.onGround && p1.groundPlatformId === 'low-l') landedAbove = true;
    if (p1.onGround && p1.groundPlatformId === 'floor') {
      landedFloor = true;
      break;
    }
  }
  assert.equal(landedAbove, false, 'stomping a turtle should not send the player to the platform above');
  assert.equal(landedFloor, true, 'stomping a turtle should land the player back on the same floor');
  assert.equal(turtle.state, 'flipped');
  assert.equal(p1.dead, false);
});

test('walking into a turtle from the side bumps the player without a KO', () => {
  const state = createGameState({ mode: 'classic', seed: 4 });
  const p1 = state.players[0];
  p1.x = 80;
  p1.y = 224 - p1.h;
  p1.onGround = true;
  p1.invulnTimer = 0;

  const turtle = spawnTurtle(state, {
    x: 110,
    y: 224 - PHYSICS.turtleH,
    vx: -42,
    vy: 0,
    kind: 'green',
  });
  turtle.onGround = true;
  turtle.groundPlatformId = 'floor';

  let bumped = false;
  for (let i = 0; i < 30; i++) {
    stepGame(state, [{ right: true }, {}], 1 / 60);
    if (p1.stunTimer > 0) bumped = true;
  }

  assert.equal(bumped, true);
  assert.equal(p1.dead, false);
  assert.equal(p1.lives, 3);
});

test('ready countdown holds the match, then opens play', () => {
  const state = createGameState({ mode: 'classic', seed: 8, countdown: true });
  assert.equal(state.phase, 'ready');
  runFrames(state, 30, [{ right: true }, {}]);
  assert.equal(state.phase, 'ready');
  assert.equal(state.players[0].x, 130);

  runFrames(state, 180, [{}, {}]);
  assert.equal(state.phase, 'playing');
  assert.ok(state.turtles.length >= 2);
  assert.ok(state.players[0].invulnTimer > 1);
});

test('players start big and shrink on the first shell hit', () => {
  const state = createGameState({ mode: 'classic', seed: 21 });
  const [p1, p2] = state.players;
  assert.equal(p1.big, true);
  assert.equal(p1.h, PHYSICS.playerBigH);
  p2.invulnTimer = 0;
  p2.x = 180;
  p2.y = 224 - p2.h;

  const shell = spawnTurtle(state, {
    x: 150,
    y: 224 - PHYSICS.shellH,
    vx: 190,
    vy: 0,
    state: 'shell',
    ownerId: 0,
    graceTimer: 0,
  });
  shell.onGround = true;

  runFrames(state, 16, [{}, {}]);

  assert.equal(p2.dead, false);
  assert.equal(p2.big, false);
  assert.equal(p2.h, PHYSICS.playerH);
  assert.equal(p2.lives, 3);

  p2.invulnTimer = 0;
  const second = spawnTurtle(state, {
    x: p2.x - 28,
    y: p2.y + p2.h - PHYSICS.shellH,
    vx: 190,
    vy: 0,
    state: 'shell',
    ownerId: 0,
    graceTimer: 0,
  });
  second.onGround = true;
  runFrames(state, 16, [{}, {}]);
  assert.equal(p2.dead, true);
  assert.equal(p2.lives, 2);
});

test('holding down crouches a big player and releasing stands them up', () => {
  const state = createGameState({ mode: 'classic', seed: 31 });
  const p1 = state.players[0];
  p1.invulnTimer = 0;
  p1.x = 160;
  p1.y = 224 - p1.h;
  p1.onGround = true;

  stepGame(state, [{ crouch: true }, {}], 1 / 60);
  assert.equal(p1.big, true);
  assert.equal(p1.crouching, true);
  assert.equal(p1.h, PHYSICS.playerCrouchH);
  assert.equal(p1.y + p1.h, 224);

  stepGame(state, [{}, {}], 1 / 60);
  assert.equal(p1.crouching, false);
  assert.equal(p1.h, PHYSICS.playerBigH);
  assert.equal(p1.y + p1.h, 224);
});

test('a small player does not crouch', () => {
  const state = createGameState({ mode: 'classic', seed: 32 });
  const p1 = state.players[0];
  setPlayerSize(p1, false);
  p1.x = 160;
  p1.y = 224 - p1.h;
  p1.onGround = true;

  stepGame(state, [{ crouch: true }, {}], 1 / 60);
  assert.equal(p1.crouching, false);
  assert.equal(p1.h, PHYSICS.playerH);
});

test('a mushroom makes a small player big again', () => {
  const state = createGameState({ mode: 'classic', seed: 22 });
  const p1 = state.players[0];
  setPlayerSize(p1, false);
  p1.x = 120;
  p1.y = 224 - p1.h;
  p1.onGround = true;

  spawnMushroom(state, { x: 122, y: 224 - PHYSICS.mushroomH, vx: 0, vy: 0 });
  stepGame(state, [{}, {}], 1 / 60);

  assert.equal(p1.big, true);
  assert.equal(p1.h, PHYSICS.playerBigH);
  assert.equal(state.mushrooms.length, 0);
});

test('collecting 10 coins wins Classic Clash immediately', () => {
  const state = createGameState({ mode: 'classic', seed: 123 });
  const p1 = state.players[0];
  p1.coins = 9;
  p1.x = 120;
  p1.y = 224 - p1.h;
  p1.invulnTimer = 0;

  spawnCoin(state, { x: 122, y: 224 - 12, vx: 0, vy: 0 });
  stepGame(state, [{}, {}], 1 / 60);

  assert.equal(p1.coins, 10);
  assert.equal(state.phase, 'gameover');
  assert.equal(state.winnerId, 0);
  assert.equal(state.winReason, '10 COINS COLLECTED!');
});

test('POW block flips all grounded turtles and bounces grounded rival', () => {
  const state = createGameState({ mode: 'classic', seed: 5 });
  const [p1, p2] = state.players;
  p1.invulnTimer = 0;
  p2.invulnTimer = 0;
  p2.coins = 2;
  p2.onGround = true;

  const t1 = spawnTurtle(state, { x: 40, y: 68 - PHYSICS.turtleH, vx: 40, vy: 0 });
  t1.onGround = true;
  const t2 = spawnTurtle(state, { x: 280, y: 172 - PHYSICS.turtleH, vx: -40, vy: 0 });
  t2.onGround = true;

  const hitsBefore = state.pow.hits;
  const triggered = triggerPow(state, 0);

  assert.equal(triggered, true);
  assert.equal(state.pow.hits, hitsBefore - 1);
  assert.equal(t1.state, 'flipped');
  assert.equal(t2.state, 'flipped');
  assert.ok(p2.vy < -150, 'grounded rival should be launched upward by POW');
  assert.equal(p2.coins, 1, 'rival should spill 1 coin when shaken by POW');
  assert.equal(POW_RECT.w, 18);
});

test('two AI bots can simulate 10 seconds cleanly without throwing', () => {
  const state = createGameState({ mode: 'classic', seed: 2026 });
  spawnTurtle(state, { fromLeft: true, kind: 'green' });
  spawnTurtle(state, { fromLeft: false, kind: 'red' });
  const bot1 = createBotController('normal');
  const bot2 = createBotController('fierce');

  for (let i = 0; i < 600; i++) {
    if (state.phase === 'gameover') break;
    stepGame(state, [bot1(state, 0, 1 / 60), bot2(state, 1, 1 / 60)], 1 / 60);
  }

  assert.ok(state.elapsed > 0);
  for (const p of state.players) {
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
  }
});
