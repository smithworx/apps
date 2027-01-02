import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { PHYSICS } from '../js/constants.js';
import { groundedSpriteY, lowestOpaqueRow } from '../js/sprites.js';

const spritesPath = join(dirname(fileURLToPath(import.meta.url)), '../js/sprites.js');
const source = readFileSync(spritesPath, 'utf8');

function spriteRows(name) {
  const match = source.match(new RegExp(`const ${name} = \\[([\\s\\S]*?)\\];`));
  assert.ok(match, `${name} should be defined`);
  return [...match[1].matchAll(/'([^']*)'/g)].map((row) => row[1]);
}

const groundedPoses = [
  ['PLUMBER_IDLE', PHYSICS.playerH],
  ['PLUMBER_WALK1', PHYSICS.playerH],
  ['PLUMBER_WALK2', PHYSICS.playerH],
  ['PLUMBER_JUMP', PHYSICS.playerH],
  ['PLUMBER_BIG_IDLE', PHYSICS.playerBigH],
  ['PLUMBER_BIG_WALK1', PHYSICS.playerBigH],
  ['PLUMBER_BIG_WALK2', PHYSICS.playerBigH],
  ['PLUMBER_BIG_JUMP', PHYSICS.playerBigH],
  ['PLUMBER_BIG_CROUCH', PHYSICS.playerCrouchH],
  ['PLUMBER_KO', PHYSICS.playerH],
  ['TURTLE_WALK1', PHYSICS.turtleH],
  ['TURTLE_WALK2', PHYSICS.turtleH],
  ['TURTLE_FLIP1', PHYSICS.turtleH],
  ['TURTLE_FLIP2', PHYSICS.turtleH],
  ['SHELL_SPIN1', PHYSICS.shellH],
  ['SHELL_SPIN2', PHYSICS.shellH],
  ['SPIKEY_WALK1', PHYSICS.spikeyH],
  ['SPIKEY_WALK2', PHYSICS.spikeyH],
  ['SPIKEY_FLIP1', PHYSICS.spikeyH],
  ['SPIKEY_FLIP2', PHYSICS.spikeyH],
  ['SPIKEY_WARN1', PHYSICS.spikeyH],
  ['SPIKEY_WARN2', PHYSICS.spikeyH],
];

test('every creature and player sprite plants its lowest pixel on the platform', () => {
  const platformY = 224;
  for (const [name, h] of groundedPoses) {
    const rows = spriteRows(name);
    const footRow = lowestOpaqueRow(rows);
    const y = platformY - h;
    const drawY = groundedSpriteY(y, h, footRow);
    assert.equal(
      drawY + footRow + 1,
      platformY,
      `${name} should rest on the platform instead of floating above it`
    );
  }
});

function whiteRuns(row) {
  return row.split(/[^.]+/).length - 1;
}

test('a walking spikey has three spikes with one large spike in the middle', () => {
  for (const name of ['SPIKEY_WALK1', 'SPIKEY_WALK2']) {
    const rows = spriteRows(name);
    assert.equal(whiteRuns(rows[0]), 1, `${name} should start with only the large center spike`);
    assert.equal(whiteRuns(rows[2]), 3, `${name} should show three spikes`);
    assert.ok(rows[0].includes('WW'), `${name} center spike should be the tall one`);
  }
});

test('sprite drawing uses the lowest painted row, not empty padding under the art', () => {
  assert.match(source, /function drawTurtle[\s\S]*groundedSpriteY\(t\.y, t\.h, sprite\.footRow\)/);
  assert.match(source, /function drawSpikey[\s\S]*groundedSpriteY\(s\.y, s\.h, sprite\.footRow\)/);
  assert.match(source, /function drawPlayer[\s\S]*groundedSpriteY\(p\.y, p\.h, sprite\.footRow\)/);
  assert.doesNotMatch(source, /sprite\.height \+ 2/);
});
