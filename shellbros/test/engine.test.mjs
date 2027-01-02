import test from 'node:test';
import assert from 'node:assert/strict';

import { GAME_W, POW_RECT, PHYSICS, PLATFORMS, MODES } from '../js/constants.js';
import {
  createGameState,
  stepGame,
  spawnTurtle,
  spawnSpikey,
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

test('the top platforms leave a wide center gap', () => {
  const topL = PLATFORMS.find((p) => p.id === 'top-l');
  const topR = PLATFORMS.find((p) => p.id === 'top-r');
  const gap = topR.x - (topL.x + topL.w);
  assert.ok(gap >= 96, 'top center gap should be at least as wide as the low shaft');
});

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
  assert.equal(p1.stats.flips, 1);
});

test('a walking turtle turns around when it bumps a turtle on its back', () => {
  const state = createGameState({ mode: 'classic', seed: 19 });
  const flipped = spawnTurtle(state, {
    x: 160,
    y: 224 - PHYSICS.turtleH,
    vx: 0,
    vy: 0,
    state: 'flipped',
    kind: 'green',
  });
  flipped.onGround = true;
  flipped.groundPlatformId = 'floor';
  flipped.dir = 1;

  const walker = spawnTurtle(state, {
    x: 130,
    y: 224 - PHYSICS.turtleH,
    vx: 42,
    vy: 0,
    dir: 1,
    kind: 'green',
  });
  walker.onGround = true;
  walker.groundPlatformId = 'floor';
  walker.dir = 1;

  let turned = false;
  for (let i = 0; i < 90; i++) {
    stepGame(state, [{}, {}], 1 / 60);
    if (walker.dir < 0) {
      turned = true;
      break;
    }
  }

  assert.equal(turned, true, 'walker should reverse after hitting the flipped turtle');
  assert.equal(walker.state, 'walk');
  assert.equal(flipped.state, 'flipped');
  assert.ok(walker.x + walker.w <= flipped.x + 1, 'walker should stay on the near side');
  assert.ok(walker.vx < 0, 'walker should be moving away');
});

test('the first jump flips a turtle and a later jump kicks it', () => {
  const state = createGameState({ mode: 'classic', seed: 6 });
  state.spawner.turtleTimer = 999;
  const p1 = state.players[0];
  p1.x = 100;
  p1.y = 168;
  p1.vy = 80;
  p1.facing = 1;
  p1.onGround = false;
  p1.invulnTimer = 0;

  const turtle = spawnTurtle(state, {
    x: 100,
    y: 224 - PHYSICS.turtleH,
    vx: 0,
    vy: 0,
    kind: 'green',
  });
  turtle.vx = 0;
  turtle.onGround = true;
  turtle.groundPlatformId = 'floor';
  turtle.state = 'walk';

  for (let i = 0; i < 40; i++) {
    stepGame(state, [{ jump: true }, {}], 1 / 60);
  }
  assert.equal(turtle.state, 'flipped', 'the first jump should flip the turtle and leave it flipped');
  assert.equal(p1.dead, false);

  p1.x = 100;
  p1.y = 168;
  p1.vy = 80;
  p1.onGround = false;
  p1.stompRebound = false;
  turtle.x = 100;
  turtle.y = 224 - PHYSICS.turtleH;
  turtle.vx = 0;
  turtle.vy = 0;
  turtle.state = 'flipped';
  turtle.onGround = true;
  let kicked = false;
  for (let i = 0; i < 24; i++) {
    stepGame(state, [{}, {}], 1 / 60);
    if (turtle.state === 'shell') {
      kicked = true;
      break;
    }
  }
  assert.equal(kicked, true, 'jumping on the flipped turtle should kick it forward');
  assert.ok(turtle.vx !== 0);
  assert.equal(p1.dead, false);
});

test('after the first jump the flipped turtle can be picked up', () => {
  const state = createGameState({ mode: 'classic', seed: 6 });
  state.spawner.turtleTimer = 999;
  const p1 = state.players[0];
  p1.x = 100;
  p1.y = 168;
  p1.vy = 80;
  p1.facing = 1;
  p1.onGround = false;
  p1.invulnTimer = 0;

  const turtle = spawnTurtle(state, {
    x: 100,
    y: 224 - PHYSICS.turtleH,
    vx: 0,
    vy: 0,
    kind: 'green',
  });
  turtle.vx = 0;
  turtle.onGround = true;
  turtle.groundPlatformId = 'floor';
  turtle.state = 'walk';

  for (let i = 0; i < 40; i++) {
    stepGame(state, [{ jump: true }, {}], 1 / 60);
  }
  assert.equal(turtle.state, 'flipped');

  p1.x = turtle.x - 4;
  p1.y = 224 - p1.h;
  p1.onGround = true;
  p1.vx = 0;
  stepGame(state, [{ grab: true }, {}], 1 / 60);
  assert.equal(p1.carryingId, turtle.id);
  assert.equal(turtle.state, 'carried');
});

test('landing on a flipped turtle kicks it forward', () => {
  const state = createGameState({ mode: 'classic', seed: 9 });
  const p1 = state.players[0];
  p1.x = 100;
  p1.y = 224 - p1.h - 16;
  p1.facing = 1;
  p1.vy = 90;
  p1.onGround = false;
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

  runFrames(state, 12, [{}, {}]);

  assert.equal(turtle.state, 'shell');
  assert.ok(turtle.vx > 0, 'landing on a flipped turtle should kick it forward');
  assert.equal(p1.dead, false);
  assert.equal(p1.carryingId, null);
});

test('walking into a flipped turtle kicks it forward', () => {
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

  assert.equal(turtle.state, 'shell');
  assert.ok(turtle.vx > 0, 'kicked shell should travel forward');
  assert.equal(p1.carryingId, null);
  assert.equal(p1.dead, false);
});

test('grab picks up a flipped turtle from a short distance away', () => {
  const state = createGameState({ mode: 'classic', seed: 8 });
  state.spawner.turtleTimer = 999;
  const p1 = state.players[0];
  p1.x = 80;
  p1.y = 224 - p1.h;
  p1.onGround = true;
  p1.invulnTimer = 0;
  p1.vx = 0;

  const turtle = spawnTurtle(state, {
    x: 112,
    y: 224 - PHYSICS.turtleH,
    vx: 0,
    vy: 0,
    state: 'flipped',
    kind: 'green',
  });
  turtle.onGround = true;
  turtle.groundPlatformId = 'floor';

  stepGame(state, [{ grab: true }, {}], 1 / 60);
  assert.equal(p1.carryingId, turtle.id);
  assert.equal(turtle.state, 'carried');
});

test('an early grab press still picks up the turtle once the player is close', () => {
  const state = createGameState({ mode: 'classic', seed: 8 });
  state.spawner.turtleTimer = 999;
  const p1 = state.players[0];
  p1.x = 78;
  p1.y = 224 - p1.h;
  p1.onGround = true;
  p1.invulnTimer = 0;

  const turtle = spawnTurtle(state, {
    x: 118,
    y: 224 - PHYSICS.turtleH,
    vx: 0,
    vy: 0,
    state: 'flipped',
    kind: 'green',
  });
  turtle.onGround = true;
  turtle.groundPlatformId = 'floor';

  stepGame(state, [{ grab: true }, {}], 1 / 60);
  assert.equal(p1.carryingId, null, 'turtle starts outside grab reach');

  runFrames(state, 10, [{ right: true }, {}]);
  assert.equal(p1.carryingId, turtle.id);
  assert.equal(turtle.state, 'carried');
});

test('walking into a flipped turtle while holding grab picks it up', () => {
  const state = createGameState({ mode: 'classic', seed: 8 });
  const p1 = state.players[0];
  p1.x = 60;
  p1.y = 224 - p1.h;
  p1.onGround = true;
  p1.invulnTimer = 0;

  const turtle = spawnTurtle(state, {
    x: 110,
    y: 224 - PHYSICS.turtleH,
    vx: 0,
    vy: 0,
    state: 'flipped',
    kind: 'green',
  });
  turtle.onGround = true;
  turtle.groundPlatformId = 'floor';

  runFrames(state, 24, [{ right: true, grab: true }, {}]);

  assert.equal(p1.carryingId, turtle.id);
  assert.equal(turtle.state, 'carried');
  assert.equal(p1.dead, false);
});

test('a turtle that hits a held shell smashes both shells and leaves the holder safe', () => {
  const state = createGameState({ mode: 'classic', seed: 11 });
  state.spawner.turtleTimer = 999;
  const p1 = state.players[0];
  p1.x = 100;
  p1.y = 224 - p1.h;
  p1.facing = 1;
  p1.onGround = true;
  p1.invulnTimer = 0;
  p1.big = true;

  const held = spawnTurtle(state, {
    x: 118,
    y: 224 - PHYSICS.turtleH,
    vx: 0,
    vy: 0,
    state: 'flipped',
    kind: 'green',
  });
  held.onGround = true;
  held.groundPlatformId = 'floor';

  stepGame(state, [{ grab: true }, {}], 1 / 60);
  assert.equal(p1.carryingId, held.id);

  const walker = spawnTurtle(state, {
    x: 150,
    y: 224 - PHYSICS.turtleH,
    vx: -42,
    vy: 0,
    dir: -1,
    kind: 'green',
  });
  walker.state = 'walk';
  walker.onGround = true;
  walker.groundPlatformId = 'floor';

  let smashed = false;
  for (let i = 0; i < 90; i++) {
    stepGame(state, [{}, {}], 1 / 60);
    if (held.state === 'dead' && walker.state === 'dead') {
      smashed = true;
      break;
    }
  }

  assert.equal(smashed, true, 'held shell and incoming turtle should both vanish');
  assert.equal(p1.carryingId, null);
  assert.equal(p1.dead, false);
  assert.equal(p1.big, true);
  assert.equal(p1.stunTimer, 0);
});

test('a sliding shell that hits a held shell smashes both and leaves the holder safe', () => {
  const state = createGameState({ mode: 'classic', seed: 12 });
  state.spawner.turtleTimer = 999;
  const p1 = state.players[0];
  p1.x = 100;
  p1.y = 224 - p1.h;
  p1.facing = 1;
  p1.onGround = true;
  p1.invulnTimer = 0;
  p1.big = true;

  const held = spawnTurtle(state, {
    x: 118,
    y: 224 - PHYSICS.turtleH,
    vx: 0,
    vy: 0,
    state: 'flipped',
    kind: 'green',
  });
  held.onGround = true;
  held.groundPlatformId = 'floor';

  stepGame(state, [{ grab: true }, {}], 1 / 60);
  assert.equal(p1.carryingId, held.id);

  const shell = spawnTurtle(state, {
    x: 168,
    y: 224 - PHYSICS.shellH,
    vx: -160,
    vy: 0,
    dir: -1,
    state: 'shell',
    kind: 'red',
  });
  shell.state = 'shell';
  shell.h = PHYSICS.shellH;
  shell.vx = -160;
  shell.dir = -1;
  shell.ownerId = 1;
  shell.graceTimer = 0;
  shell.onGround = true;
  shell.groundPlatformId = 'floor';

  let smashed = false;
  for (let i = 0; i < 60; i++) {
    stepGame(state, [{}, {}], 1 / 60);
    if (held.state === 'dead' && shell.state === 'dead') {
      smashed = true;
      break;
    }
  }

  assert.equal(smashed, true, 'both shells should vanish on contact');
  assert.equal(p1.carryingId, null);
  assert.equal(p1.dead, false);
  assert.equal(p1.big, true);
});

test('holding down beside a flipped shell ducks without picking it up', () => {
  const state = createGameState({ mode: 'classic', seed: 42 });
  const p1 = state.players[0];
  p1.x = 80;
  p1.y = 224 - p1.h;
  p1.onGround = true;
  p1.invulnTimer = 0;

  const turtle = spawnTurtle(state, {
    x: 96,
    y: 224 - PHYSICS.turtleH,
    vx: 0,
    vy: 0,
    state: 'flipped',
    kind: 'green',
  });
  turtle.onGround = true;

  runFrames(state, 20, [{ crouch: true }, {}]);
  assert.equal(p1.crouching, true);
  assert.equal(p1.carryingId, null);
  assert.equal(turtle.state, 'flipped');
});

test('walking turtles turn around when one catches the other from behind', () => {
  const state = createGameState({ mode: 'classic', seed: 18 });
  const front = spawnTurtle(state, {
    x: 150,
    y: 224 - PHYSICS.turtleH,
    dir: 1,
    kind: 'green',
  });
  const rear = spawnTurtle(state, {
    x: 132,
    y: 224 - PHYSICS.turtleH,
    dir: 1,
    kind: 'red',
  });
  front.onGround = true;
  rear.onGround = true;

  let bumped = false;
  for (let i = 0; i < 40; i++) {
    stepGame(state, [{}, {}], 1 / 60);
    if (rear.dir < 0 && front.dir > 0) {
      bumped = true;
      break;
    }
  }

  assert.equal(bumped, true);
  assert.ok(rear.x + rear.w <= front.x + 1);

  const rearDir = rear.dir;
  const frontDir = front.dir;
  runFrames(state, 40, [{}, {}]);
  assert.equal(rear.dir, rearDir);
  assert.equal(front.dir, frontDir);
  assert.ok(rear.x + rear.w <= front.x + 1);
});

test('overlapping turtles walk away from each other instead of turning back in', () => {
  const state = createGameState({ mode: 'classic', seed: 21 });
  state.spawner.turtleTimer = 999;
  const left = spawnTurtle(state, {
    x: 120,
    y: 224 - PHYSICS.turtleH,
    dir: -1,
    kind: 'green',
  });
  const right = spawnTurtle(state, {
    x: 128,
    y: 224 - PHYSICS.turtleH,
    dir: 1,
    kind: 'green',
  });
  left.onGround = true;
  right.onGround = true;
  left.groundPlatformId = 'floor';
  right.groundPlatformId = 'floor';

  stepGame(state, [{}, {}], 1 / 60);
  assert.equal(left.dir, -1);
  assert.equal(right.dir, 1);
  assert.ok(left.x + left.w <= right.x + 0.1);

  runFrames(state, 20, [{}, {}]);
  assert.equal(left.dir, -1);
  assert.equal(right.dir, 1);
  assert.ok(wrappedDeltaX(wrapX(left.x + left.w / 2), wrapX(right.x + right.w / 2)) > left.w);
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
  stepGame(state, [{ crouch: false }, {}], 1 / 60);
  assert.equal(p1.carryingId, turtle.id);
  assert.equal(turtle.state, 'carried');

  runFrames(state, 8, [{}, {}]);
  assert.equal(p1.carryingId, turtle.id);
  assert.equal(turtle.state, 'carried');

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
  assert.equal(p1.stats.flips, 1);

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

test('a creature entering a bottom pipe does not hurt a player standing fully in front of it', () => {
  const state = createGameState({ mode: 'classic', seed: 8 });
  const p1 = state.players[0];
  p1.x = 8;
  p1.y = 224 - p1.h;
  p1.onGround = true;
  p1.invulnTimer = 0;

  const turtle = spawnTurtle(state, {
    x: 48,
    y: 224 - PHYSICS.turtleH,
    dir: -1,
    kind: 'green',
  });
  turtle.onGround = true;
  turtle.groundPlatformId = 'floor';

  runFrames(state, 50, [{}, {}]);

  assert.equal(p1.big, true);
  assert.equal(p1.stunTimer, 0);
  assert.equal(p1.dead, false);
  assert.ok(turtle.y < 80, 'the turtle should have gone into the pipe');

  const edge = createGameState({ mode: 'classic', seed: 8 });
  const edgePlayer = edge.players[0];
  edgePlayer.x = 32 - edgePlayer.w;
  edgePlayer.y = 224 - edgePlayer.h;
  edgePlayer.onGround = true;
  edgePlayer.invulnTimer = 0;
  const edgeTurtle = spawnTurtle(edge, {
    x: 56,
    y: 224 - PHYSICS.turtleH,
    dir: -1,
    kind: 'green',
  });
  edgeTurtle.onGround = true;
  edgeTurtle.groundPlatformId = 'floor';
  runFrames(edge, 50, [{}, {}]);
  assert.equal(edgePlayer.big, true);
  assert.equal(edgePlayer.stunTimer, 0);
  assert.equal(edgePlayer.dead, false);

  const partial = createGameState({ mode: 'classic', seed: 8 });
  const exposed = partial.players[0];
  exposed.x = 22;
  exposed.y = 224 - exposed.h;
  exposed.onGround = true;
  exposed.invulnTimer = 0;
  const incoming = spawnTurtle(partial, {
    x: 52,
    y: 224 - PHYSICS.turtleH,
    dir: -1,
    kind: 'green',
  });
  incoming.onGround = true;
  incoming.groundPlatformId = 'floor';

  runFrames(partial, 40, [{}, {}]);
  assert.equal(exposed.big, false, 'a player sticking out of the pipe can still be hit');
  assert.equal(exposed.dead, false);

  const shellState = createGameState({ mode: 'classic', seed: 9 });
  const p2 = shellState.players[1];
  p2.x = 352;
  p2.y = 224 - p2.h;
  p2.onGround = true;
  p2.invulnTimer = 0;
  const shell = spawnTurtle(shellState, {
    x: 320,
    y: 224 - PHYSICS.shellH,
    vx: 190,
    vy: 0,
    state: 'shell',
    ownerId: 0,
    graceTimer: 0,
  });
  shell.onGround = true;
  shell.groundPlatformId = 'floor';
  runFrames(shellState, 30, [{}, {}]);
  assert.equal(p2.big, true);
  assert.equal(p2.dead, false);

  const spikeState = createGameState({ mode: 'kickcoins', seed: 10 });
  const spikePlayer = spikeState.players[0];
  spikePlayer.x = 8;
  spikePlayer.y = 224 - spikePlayer.h;
  spikePlayer.onGround = true;
  spikePlayer.invulnTimer = 0;
  const spikey = spawnSpikey(spikeState, {
    x: 48,
    y: 224 - PHYSICS.spikeyH,
    dir: -1,
  });
  spikey.onGround = true;
  spikey.groundPlatformId = 'floor';
  runFrames(spikeState, 50, [{}, {}]);
  assert.equal(spikePlayer.big, true);
  assert.equal(spikePlayer.dead, false);
});

test('walking into a turtle from the side shrinks a big player and KOs a small one', () => {
  for (const mode of ['classic', 'coinrush', 'survival', 'kickcoins']) {
    const state = createGameState({ mode, seed: 4 });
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

    runFrames(state, 30, [{ right: true }, {}]);
    assert.equal(p1.dead, false, `${mode}: a big player should survive a walking turtle`);
    assert.equal(p1.big, false, `${mode}: a walking turtle should shrink a big player`);

    state.turtles.length = 0;
    state.spikeys.length = 0;
    p1.invulnTimer = 0;
    p1.x = 80;
    p1.y = 224 - p1.h;
    p1.vx = 0;
    p1.vy = 0;
    p1.onGround = true;
    const again = spawnTurtle(state, {
      x: 110,
      y: 224 - PHYSICS.turtleH,
      vx: -42,
      vy: 0,
      kind: 'green',
    });
    again.onGround = true;
    again.groundPlatformId = 'floor';

    runFrames(state, 30, [{ right: true }, {}]);
    assert.equal(p1.dead, true, `${mode}: a small player should be KO'd by a walking turtle`);
  }
});

test('ready countdown holds the match, then opens play', () => {
  const state = createGameState({ mode: 'classic', seed: 8, countdown: true });
  assert.equal(state.phase, 'ready');
  runFrames(state, 30, [{ right: true }, {}]);
  assert.equal(state.phase, 'ready');
  assert.equal(state.players[0].x, 240);
  assert.equal(state.players[1].x, 130);

  runFrames(state, 180, [{}, {}]);
  assert.equal(state.phase, 'playing');
  assert.ok(state.turtles.length >= 2);
  assert.ok(state.players[0].invulnTimer > 1);
});

test('each mode has a short first-match goal hint', () => {
  for (const mode of Object.values(MODES)) {
    assert.equal(typeof mode.goalHint, 'string');
    assert.ok(mode.goalHint.length > 0 && mode.goalHint.length <= 48, `${mode.id} goal should stay concise`);
  }

  const first = createGameState({ mode: 'kickcoins', seed: 8, countdown: true, showGoal: true });
  assert.equal(first.showGoal, true);
  assert.equal(first.mode.goalHint, MODES.kickcoins.goalHint);

  const later = createGameState({ mode: 'classic', seed: 8, countdown: true });
  assert.equal(later.showGoal, false);
});

test('shell hits shrink a big player and knock out a small one in every mode', () => {
  for (const mode of ['classic', 'coinrush', 'survival', 'kickcoins']) {
    const state = createGameState({ mode, seed: 21 });
    const p2 = state.players[1];
    p2.invulnTimer = 0;
    p2.x = 180;
    p2.y = 224 - p2.h;
    assert.equal(p2.big, true, `${mode} should start the player big`);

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
    assert.equal(p2.dead, false, `${mode}: a big player should survive the first shell hit`);
    assert.equal(p2.big, false, `${mode}: a big player should shrink on the first shell hit`);

    state.turtles.length = 0;
    p2.invulnTimer = 0;
    p2.x = 180;
    p2.y = 224 - p2.h;
    p2.vx = 0;
    p2.vy = 0;
    p2.onGround = true;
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
    assert.equal(p2.dead, true, `${mode}: a small player should die on the next shell hit`);
  }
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

  state.turtles.length = 0;
  p2.invulnTimer = 0;
  p2.x = 180;
  p2.y = 224 - p2.h;
  p2.vx = 0;
  p2.vy = 0;
  p2.onGround = true;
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
  assert.ok(second.vx > 0, 'a knockout shell should keep moving forward');
});

test('a shell that knocks a player out passes through instead of bouncing back', () => {
  const state = createGameState({ mode: 'classic', seed: 77 });
  const p2 = state.players[1];
  p2.invulnTimer = 0;
  p2.lives = 2;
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
  shell.dir = 1;

  let knockedOut = false;
  for (let i = 0; i < 20; i++) {
    stepGame(state, [{}, {}], 1 / 60);
    if (p2.dead) {
      knockedOut = true;
      break;
    }
  }

  assert.equal(knockedOut, true);
  assert.ok(shell.vx > 0, 'shell should keep its forward speed after a KO');

  runFrames(state, 12, [{}, {}]);
  assert.ok(shell.x > p2.x, 'shell should continue past the knocked-out player');
});

test('a crouch slide keeps momentum, then stops even if a direction is held', () => {
  function slideDistance(startVx) {
    const state = createGameState({ mode: 'classic', seed: 31 });
    state.turtles = [];
    state.spikeys = [];
    state.flames = [];
    const p1 = state.players[0];
    const p2 = state.players[1];
    p1.invulnTimer = 0;
    p1.x = 160;
    p1.y = 224 - p1.h;
    p1.onGround = true;
    p1.vx = startVx;
    p1.facing = 1;
    p2.x = 320;
    p2.y = 224 - p2.h;
    p2.onGround = true;
    p2.vx = 0;
    const startX = p1.x;
    for (let i = 0; i < 90; i++) stepGame(state, [{ crouch: true, right: true }, {}], 1 / 60);
    assert.equal(p1.crouching, true);
    assert.equal(p1.vx, 0, 'a crouch slide should stop');
    const stoppedX = p1.x;
    for (let i = 0; i < 40; i++) stepGame(state, [{ crouch: true, right: true }, {}], 1 / 60);
    assert.equal(p1.x, stoppedX, 'holding a direction while crouched should not keep sliding');
    return stoppedX - startX;
  }

  const fast = slideDistance(PHYSICS.playerMaxSpeed);
  const slow = slideDistance(40);
  const still = slideDistance(0);
  assert.ok(fast > 40, 'a full-speed crouch should slide several body lengths');
  assert.ok(fast > slow, 'a faster player should slide farther');
  assert.ok(slow > still, 'a moving player should slide farther than a standing crouch');
  assert.equal(still, 0);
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

test('a small player picks up a flipped shell by pressing down', () => {
  const state = createGameState({ mode: 'classic', seed: 43 });
  const p1 = state.players[0];
  setPlayerSize(p1, false);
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
    kind: 'green',
  });
  turtle.onGround = true;

  stepGame(state, [{ crouch: true }, {}], 1 / 60);
  assert.equal(p1.carryingId, turtle.id);
  assert.equal(turtle.state, 'carried');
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

test('collecting 15 coins wins Classic Clash immediately', () => {
  const state = createGameState({ mode: 'classic', seed: 123 });
  const p1 = state.players[0];
  p1.coins = 14;
  p1.x = 120;
  p1.y = 224 - p1.h;
  p1.invulnTimer = 0;

  spawnCoin(state, { x: 122, y: 224 - 12, vx: 0, vy: 0 });
  stepGame(state, [{}, {}], 1 / 60);

  assert.equal(p1.coins, 15);
  assert.equal(state.phase, 'gameover');
  assert.equal(state.winnerId, 0);
  assert.equal(state.winReason, '15 COINS COLLECTED!');
});

test('kick coins mode starts with spikeys and no coins', () => {
  const state = createGameState({ mode: 'kickcoins', seed: 12, countdown: true });
  runFrames(state, 180, [{}, {}]);
  assert.equal(state.phase, 'playing');
  assert.equal(state.coins.length, 0);
  assert.ok(state.spikeys.length >= 1, 'Kick Coins should open with a spikey creature');
  assert.equal(state.turtles.length, 0, 'Kick Coins should not open with a pair of turtles');

  runFrames(state, 90, [{}, {}]);
  assert.equal(state.coins.length, 0, 'pipe coins should stay off until a spikey is kicked');
});

test('Kick Coins sends one pipe spawn at a time and prefers spikeys', () => {
  const state = createGameState({ mode: 'kickcoins', seed: 18, countdown: true });
  runFrames(state, 180, [{}, {}]);
  assert.equal(state.phase, 'playing');

  let pipeSpawns = 0;
  let lastIds = new Set([
    ...state.turtles.map((t) => `t${t.id}`),
    ...state.spikeys.map((s) => `s${s.id}`),
    ...state.coins.map((c) => `c${c.id}`),
  ]);

  for (let i = 0; i < 60 * 14; i++) {
    stepGame(state, [{}, {}], 1 / 60);
    const ids = [
      ...state.turtles.filter((t) => t.state !== 'dead').map((t) => `t${t.id}`),
      ...state.spikeys.filter((s) => s.state !== 'dead').map((s) => `s${s.id}`),
      ...state.coins.map((c) => `c${c.id}`),
    ];
    const fresh = ids.filter((id) => !lastIds.has(id));
    assert.ok(fresh.length <= 1, 'only one new pipe object should appear at a time');
    pipeSpawns += fresh.length;
    lastIds = new Set(ids);
  }

  const liveSpikeys = state.spikeys.filter((s) => s.state !== 'dead').length;
  const liveTurtles = state.turtles.filter((t) => t.state !== 'dead').length;
  assert.ok(pipeSpawns >= 3, 'pipes should keep sending creatures');
  assert.ok(liveSpikeys > liveTurtles, 'spikeys should outnumber turtles');
});

test('kicking a turtle in Kick Coins does not drop a coin', () => {
  const state = createGameState({ mode: 'kickcoins', seed: 12 });
  const p1 = state.players[0];
  p1.x = 80;
  p1.y = 224 - p1.h;
  p1.facing = 1;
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

  runFrames(state, 12, [{ right: true }, {}]);
  assert.equal(turtle.state, 'shell');
  assert.equal(state.coins.length, 0);
});

test('kicking a flipped spikey pops it and sends a coin out of a pipe', () => {
  const state = createGameState({ mode: 'kickcoins', seed: 13 });
  const p1 = state.players[0];
  p1.x = 80;
  p1.y = 224 - p1.h;
  p1.facing = 1;
  p1.onGround = true;
  p1.invulnTimer = 0;

  const spikey = spawnSpikey(state, {
    x: 100,
    y: 224 - PHYSICS.spikeyH,
    vx: 0,
    vy: 0,
    state: 'flipped',
  });
  spikey.onGround = true;

  runFrames(state, 12, [{ right: true }, {}]);
  assert.equal(state.spikeys.includes(spikey), false);
  assert.equal(state.coins.length, 1);
  const coin = state.coins[0];
  assert.ok(coin.y < 60, 'the coin should come out of a top pipe');
});

test('landing on an upright spikey hurts the player and leaves the spikey', () => {
  const state = createGameState({ mode: 'kickcoins', seed: 14 });
  const p1 = state.players[0];
  p1.x = 100;
  p1.y = 224 - p1.h - 18;
  p1.vy = 80;
  p1.onGround = false;
  p1.invulnTimer = 0;

  const spikey = spawnSpikey(state, {
    x: 100,
    y: 224 - PHYSICS.spikeyH,
    vx: 0,
    vy: 0,
    state: 'walk',
  });
  spikey.onGround = true;
  spikey.groundPlatformId = 'floor';

  runFrames(state, 16, [{}, {}]);
  assert.equal(state.spikeys.includes(spikey), true);
  assert.equal(spikey.state, 'walk');
  assert.equal(p1.big, false, 'a big player should shrink after landing on an upright spikey');
  assert.equal(p1.dead, false);
  assert.equal(state.coins.length, 0, 'landing on a spikey should not drop a coin');

  setPlayerSize(p1, false);
  p1.x = 100;
  p1.y = 224 - p1.h - 18;
  p1.vy = 80;
  p1.onGround = false;
  p1.invulnTimer = 0;
  p1.dead = false;
  spikey.x = 100;
  spikey.y = 224 - PHYSICS.spikeyH;
  spikey.vx = 0;
  spikey.state = 'walk';

  runFrames(state, 16, [{}, {}]);
  assert.equal(state.spikeys.includes(spikey), true);
  assert.equal(spikey.state, 'walk');
  assert.equal(p1.dead, true, 'a small player should be knocked out by an upright spikey');
});

test('walking into an upright spikey shrinks a big player and kills a small one', () => {
  const state = createGameState({ mode: 'kickcoins', seed: 16 });
  const p1 = state.players[0];
  p1.x = 80;
  p1.y = 224 - p1.h;
  p1.facing = 1;
  p1.onGround = true;
  p1.invulnTimer = 0;

  const spikey = spawnSpikey(state, {
    x: 108,
    y: 224 - PHYSICS.spikeyH,
    vx: 0,
    vy: 0,
    state: 'walk',
  });
  spikey.onGround = true;
  spikey.groundPlatformId = 'floor';

  runFrames(state, 16, [{ right: true }, {}]);
  assert.equal(state.spikeys.includes(spikey), true);
  assert.equal(spikey.state, 'walk');
  assert.equal(p1.big, false, 'a big player should shrink after touching an upright spikey');
  assert.equal(p1.dead, false);

  setPlayerSize(p1, false);
  p1.x = 80;
  p1.y = 224 - p1.h;
  p1.onGround = true;
  p1.invulnTimer = 0;
  p1.dead = false;
  spikey.x = 108;
  spikey.y = 224 - PHYSICS.spikeyH;
  spikey.vx = 0;
  spikey.state = 'walk';

  runFrames(state, 16, [{ right: true }, {}]);
  assert.equal(state.spikeys.includes(spikey), true);
  assert.equal(spikey.state, 'walk');
  assert.equal(p1.dead, true, 'a small player should die after touching an upright spikey');
});

test('a flipped spikey re-awakens if it is left alone', () => {
  const state = createGameState({ mode: 'kickcoins', seed: 15 });
  const spikey = spawnSpikey(state, {
    x: 160,
    y: 224 - PHYSICS.spikeyH,
    vx: 0,
    vy: 0,
    state: 'flipped',
  });
  spikey.onGround = true;
  spikey.groundPlatformId = 'floor';
  spikey.flippedTimer = 0.05;

  runFrames(state, 8, [{}, {}]);
  assert.equal(spikey.state, 'walk');
});

test('kick coins mode does not drop clash coins', () => {
  const state = createGameState({ mode: 'kickcoins', seed: 21 });
  const left = spawnTurtle(state, {
    x: 140,
    y: 224 - PHYSICS.shellH,
    vx: 175,
    vy: 0,
    state: 'shell',
    ownerId: 0,
    graceTimer: 0,
  });
  left.onGround = true;
  const right = spawnTurtle(state, {
    x: 175,
    y: 224 - PHYSICS.shellH,
    vx: -175,
    vy: 0,
    state: 'shell',
    ownerId: 1,
    graceTimer: 0,
  });
  right.onGround = true;
  right.dir = -1;

  runFrames(state, 20, [{}, {}]);
  assert.equal(left.state, 'dead');
  assert.equal(right.state, 'dead');
  assert.equal(state.coins.length, 0);
});

test('collecting 10 coins wins Kick Coins immediately', () => {
  const state = createGameState({ mode: 'kickcoins', seed: 123 });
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

test('red starts on the right and green starts on the left', () => {
  const state = createGameState({ mode: 'classic', seed: 3 });
  const [red, green] = state.players;
  assert.equal(red.name, 'RED');
  assert.equal(green.name, 'GRN');
  assert.ok(red.x > green.x, 'the red player should start on the right');
  assert.equal(red.facing, -1);
  assert.equal(green.facing, 1);
  assert.ok(red.respawnX > green.respawnX, 'respawn should keep red on the right');
});

test('opening coins sit on the floor in front of each player', () => {
  const state = createGameState({ mode: 'classic', seed: 8, countdown: true });
  runFrames(state, 180, [{}, {}]);
  assert.equal(state.phase, 'playing');
  assert.equal(state.coins.length, 2);
  const xs = state.coins.map((c) => c.x).sort((a, b) => a - b);
  assert.ok(xs[0] < state.players[1].x, 'left opening coin starts near the left player');
  assert.ok(xs[1] > state.players[0].x, 'right opening coin starts near the right player');
  for (const coin of state.coins) {
    assert.ok(coin.y >= 200, 'opening coins start on the floor');
  }
});

test('a crouched big player ducks under a sliding shell', () => {
  const state = createGameState({ mode: 'classic', seed: 44 });
  const p1 = state.players[0];
  p1.invulnTimer = 0;
  p1.x = 160;
  p1.y = 224 - p1.h;
  p1.onGround = true;

  const shell = spawnTurtle(state, {
    x: 120,
    y: 224 - PHYSICS.shellH,
    vx: 190,
    vy: 0,
    state: 'shell',
    ownerId: 1,
    graceTimer: 0,
  });
  shell.onGround = true;

  runFrames(state, 20, [{ crouch: true }, {}]);
  assert.equal(p1.crouching, true);
  assert.equal(p1.big, true);
  assert.equal(p1.dead, false);
  assert.equal(p1.lives, 3);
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
