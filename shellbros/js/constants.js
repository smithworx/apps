// Logical arcade canvas dimensions. Wider than 4:3 so the arena uses more of a landscape screen.
export const GAME_W = 384;
export const GAME_H = 240;
export const HUD_H = 22;

export const TILE_W = 8;

// Platform geometry (symmetric sewer arena)
// Every tier is spaced 52px apart vertically (44px clear under-ceiling),
// with open shafts for climbing and head-bumping.
export const PLATFORMS = [
  { id: 'floor', x: 0,   y: 224, w: 384, h: 16, bumpable: false, style: 'brick' },
  { id: 'low-l', x: 0,   y: 172, w: 144, h: 8,  bumpable: true,  style: 'girder' },
  { id: 'low-r', x: 240, y: 172, w: 144, h: 8,  bumpable: true,  style: 'girder' },
  { id: 'mid-l', x: 0,   y: 128, w: 56,  h: 8,  bumpable: true,  style: 'girder' },
  { id: 'mid-c', x: 96,  y: 120, w: 192, h: 8,  bumpable: true,  style: 'girder' },
  { id: 'mid-r', x: 328, y: 128, w: 56,  h: 8,  bumpable: true,  style: 'girder' },
  { id: 'top-l', x: 0,   y: 68,  w: 144, h: 8,  bumpable: true,  style: 'girder' },
  { id: 'top-r', x: 240, y: 68,  w: 144, h: 8,  bumpable: true,  style: 'girder' },
];

export const POW_RECT = {
  x: 183,
  y: 172,
  w: 18,
  h: 16,
};

export const PIPES = {
  topLeft:     { x: 0,   y: 24,  w: 32, h: 22, dir: 1,  exitX: 32,  exitY: 32 },
  topRight:    { x: 352, y: 24,  w: 32, h: 22, dir: -1, exitX: 352, exitY: 32 },
  bottomLeft:  { x: 0,   y: 204, w: 32, h: 20, dir: 1,  enterX: 28 },
  bottomRight: { x: 352, y: 204, w: 32, h: 20, dir: -1, enterX: 356 },
};

// Physics constants (pixels & seconds)
export const PHYSICS = {
  gravity: 680,
  fallGravity: 820,
  maxFallSpeed: 280,

  playerW: 14,
  playerH: 20,
  playerBigW: 16,
  playerBigH: 28,
  playerCrouchH: 12,
  playerAccel: 860,
  playerAirAccel: 620,
  playerFriction: 740,
  playerCrouchFriction: 110,
  playerSkidFriction: 1120,
  playerMaxSpeed: 108,
  playerCarrySpeed: 98,
  playerJumpVy: -305,
  playerJumpCut: 0.52,
  coyoteTime: 0.085,
  grabReach: 20,
  grabBufferTime: 0.2,
  jumpBufferTime: 0.10,

  turtleW: 14,
  turtleH: 14,
  shellH: 12,
  spikeyW: 14,
  spikeyH: 14,
  spikeySpeed: 48,
  pipeSpawnGap: 0.95,
  turtleSpeed: {
    green: 42,
    red: 60,
    gold: 50,
  },
  turtleEnragedBonus: 18,
  shellSpeed: {
    green: 175,
    red: 210,
    gold: 188,
  },
  flippedDuration: 6.5,
  flippedWarnTime: 2.0,
  shellGraceTime: 0.36,
  shellMaxLife: 10.5,
  shellMaxWarps: 3,

  coinW: 10,
  coinH: 12,
  coinSpeed: 54,
  coinLife: 15,

  mushroomW: 16,
  mushroomH: 12,
  mushroomSpeed: 34,
  mushroomLife: 16,
  shrinkInvuln: 1.6,

  flameW: 12,
  flameH: 14,
  flameSpeed: 64,

  bumpDuration: 0.22,
  bumpRadius: 16,
  powMaxHits: 3,
  powRegenTime: 18,

  respawnDelay: 1.05,
  respawnPlatformTime: 2.8,
  postRespawnInvuln: 1.6,
  stunDuration: 0.65,
  stompCooldown: 0.45,
  turtleBumpStun: 0.55,
  turtleBumpCooldown: 0.75,
  turtleBumpInvuln: 0.7,
  readyDuration: 2.8,
  postReadyInvuln: 1.8,
};

export const SERIES_TARGET = 3;

export const MODES = {
  classic: {
    id: 'classic',
    name: 'Classic Clash',
    tagline: 'First to 15 coins OR 3 KOs wins',
    goalHint: 'First to 15 coins, or 3 knockouts.',
    coinGoal: 15,
    lives: 3,
    timeLimit: 0,
    flameDelay: 32,
  },
  coinrush: {
    id: 'coinrush',
    name: 'Coin Rush',
    tagline: '90 seconds · Shell KOs steal coins',
    goalHint: 'Most coins in 90 seconds. KOs steal 2.',
    coinGoal: 0,
    lives: 0, // infinite
    timeLimit: 90,
    flameDelay: 25,
  },
  survival: {
    id: 'survival',
    name: 'Shell Survival',
    tagline: '5 lives · Last plumber standing',
    goalHint: 'Last one standing. You have 5 lives.',
    coinGoal: 0,
    lives: 5,
    timeLimit: 0,
    flameDelay: 24,
  },
  kickcoins: {
    id: 'kickcoins',
    name: 'Kick Coins',
    tagline: 'Kick flipped spikeys · Coins from pipes',
    goalHint: 'Kick flipped spikeys. First to 10, or 3 KOs.',
    coinGoal: 10,
    lives: 3,
    timeLimit: 0,
    flameDelay: 32,
    kickCoinsOnly: true,
  },
};

export const PLAYER_DEFS = [
  {
    id: 0,
    label: 'P1',
    name: 'RED',
    spawnX: 240,
    spawnY: 204,
    respawnX: 200,
    facing: -1,
    color: '#ef4444',
    accent: '#fca5a5',
  },
  {
    id: 1,
    label: 'P2',
    name: 'GRN',
    spawnX: 130,
    spawnY: 204,
    respawnX: 170,
    facing: 1,
    color: '#22c55e',
    accent: '#86efac',
  },
];
