import { GAME_W, GAME_H, PLATFORMS, PIPES, PHYSICS } from './constants.js?v=turtlehit1';
import { wrapX, wrappedDeltaX } from './engine.js?v=turtlehit1';

// Lowest painted row of a sprite matrix. Grounded art is planted on this row
// so empty padding underneath cannot make a creature look like it is floating.
export function lowestOpaqueRow(rows) {
  for (let y = rows.length - 1; y >= 0; y--) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== '.') return y;
    }
  }
  return 0;
}

export function groundedSpriteY(y, h, footRow) {
  return Math.round(y + h - (footRow + 1));
}

// Palette keys for compact pixel-art sprite matrices
// Plumber palettes
const P1_PAL = {
  R: '#f03a12', // cap & shirt (red)
  r: '#b91c1c', // shirt shadow
  B: '#6b3a1f', // overalls
  b: '#4a2614', // overalls shadow
  S: '#f3c09a', // skin
  H: '#1a120c', // hair / mustache
  T: '#ff6a1f', // shoes
  Y: '#f6d56a', // overall buttons
  W: '#ffffff',
  K: '#140e0a', // outline / eye
};

const P2_PAL = {
  R: '#22c55e', // cap & shirt (green)
  r: '#15803d', // shirt shadow
  B: '#6b3a1f', // overalls
  b: '#4a2614', // overalls shadow
  S: '#f3c09a', // skin
  H: '#1a120c', // hair / mustache
  T: '#ff6a1f', // shoes
  Y: '#f6d56a', // overall buttons
  W: '#ffffff',
  K: '#140e0a', // outline / eye
};

// 16x20 small plumber (facing right). Classic cap, sideburn, and dark overalls.
// Feet sit on the last row so the small player stands on the platform.
const PLUMBER_IDLE = [
  '................',
  '................',
  '................',
  '................',
  '.....KKKKKK.....',
  '....KRRRRRRKK...',
  '...KRRRRRRRRRK..',
  '..KRRRRRRRRRRRK.',
  '..KKKKKKKKKKKKK.',
  '..KKHHSSSSSKKK..',
  '.KHSSSKWSSSSSSK.',
  '.KHSSSKWSSSSSKK.',
  '..KKHHSSSSSSKK..',
  '...KKSHHSSSSK...',
  '..KRRRKKKKRRRK..',
  '.KRRRRRKKKRRRRK.',
  '.KRRSSKBBBKSRRK.',
  '..KSSKBBBBBKKSK.',
  '...KBBBBBBBBBK..',
  '...KTTTK.KTTTK..',
];

const PLUMBER_WALK1 = [
  '................',
  '................',
  '................',
  '................',
  '.....KKKKKK.....',
  '....KRRRRRRKK...',
  '...KRRRRRRRRRK..',
  '..KRRRRRRRRRRRK.',
  '..KKKKKKKKKKKKK.',
  '..KKHHSSSSSKKK..',
  '.KHSSSKWSSSSSSK.',
  '.KHSSSKWSSSSSKK.',
  '..KKHHSSSSSSKK..',
  '...KKSHHSSSSK...',
  '...KRRKKKKRRRRK.',
  '..KRRRRKKKRRRSK.',
  '.KSSKKBBBBBBKKK.',
  '..KKBBBB..BBBBK.',
  '..KTTK....KTTTK.',
  '.KTTTK.....KTTK.',
];

const PLUMBER_WALK2 = [
  '................',
  '................',
  '................',
  '................',
  '.....KKKKKK.....',
  '....KRRRRRRKK...',
  '...KRRRRRRRRRK..',
  '..KRRRRRRRRRRRK.',
  '..KKKKKKKKKKKKK.',
  '..KKHHSSSSSKKK..',
  '.KHSSSKWSSSSSSK.',
  '.KHSSSKWSSSSSKK.',
  '..KKHHSSSSSSKK..',
  '...KKSHHSSSSK...',
  '.KRRRRKKKKRRRK..',
  'KSSRRRRKKKRRRRK.',
  '.KKSSKBBBBBKKSK.',
  '...KBBBBBBBBK...',
  '....KTTK.KTTK...',
  '...KTTTK.KTTTK..',
];

const PLUMBER_JUMP = [
  '.........KSSSK..',
  '.........KSSSK..',
  '.....KKKKKKSSK..',
  '....KRRRRRRKSK..',
  '...KRRRRRRRRRK..',
  '..KRRRRRRRRRRRK.',
  '..KKKKKKKKKKKKK.',
  '..KKHHSSSSSKKK..',
  '.KHSSSKWSSSSSSK.',
  '.KHSSSKWSSSSSKK.',
  '..KKHHSSSSSSKK..',
  '...KKSHHSSSSK...',
  '.KRRRRRKKKRRRK..',
  'KSSSKRRKKKKRRRK.',
  '.KKKRRRKBBBKRKK.',
  '...KSKBBBBBBK...',
  '...KBBBBBBBBK...',
  '...KBBB..BBBK...',
  '..KTTTK..KTTTK..',
  '...KKK....KKK...',
];

const PLUMBER_BIG_IDLE = [
  '................',
  '......KKKKKK....',
  '.....KRRRRRRKK..',
  '....KRRRRRRRRRK.',
  '...KRRRRRRRRRRRK',
  '...KKKKKKKKKKKKK',
  '...KKHHSSSSKKKK.',
  '..KKHSSKWSSKSSKK',
  '..KHSSSKWSSKSSKK',
  '..KHSSSWSHSSSSK.',
  '.KKHHHHHHHSSSKK.',
  '...HHHSHHHSSSK..',
  '.....KSSSSSSK...',
  '....KRRRRRRRRK..',
  '...KRRRRKKRRRRK.',
  '..KRRRRRKBBKRRRK',
  '..KSRRRKKBBKKRSK',
  '..KSSSKKBBBBKSSK',
  '...KKKKBBBBBBKK.',
  '....KBBBYYBBBBK.',
  '....KBBBBBBBBBK.',
  '....KBBBBBBBBBK.',
  '....KBBBK.KBBBK.',
  '....KBBK...KBBK.',
  '....KBBK...KBBK.',
  '....KTTTK.KTTTK.',
  '...KTTTTK.KTTTTK',
  '...KTTTTK.KTTTTK',
];

const PLUMBER_BIG_WALK1 = [
  '................',
  '......KKKKKK....',
  '.....KRRRRRRKK..',
  '....KRRRRRRRRRK.',
  '...KRRRRRRRRRRRK',
  '...KKKKKKKKKKKKK',
  '...KKHHSSSSSKKK.',
  '..KHHSSKWWSSKSSK',
  '..KHSSSKWWSSKSSK',
  '..KHSSSHSSSSSSK.',
  '.KKHHHHHHSSSSKK.',
  '...HHHSSHHSSSK..',
  '.....KSSSSSSK...',
  '....KRRRRRRRRK..',
  '...KRRRRKKRRRRK.',
  '..KRRRRRKBBKRRRK',
  '.KSSKRRRKBBKKRRK',
  '..KKKSKBBBBKKSSK',
  '....KBBBBBBBBK..',
  '....KBBBYYBBBK..',
  '...KBBBBBBBBBBK.',
  '...KBBBB..BBBBK.',
  '..KBBBK....KBBK.',
  '.KBBBK......KBBK',
  '.KBBK........KBK',
  'KTTTK........KTT',
  'KTTTTK......KTTT',
  'KTTTTK.......KTT',
];

const PLUMBER_BIG_WALK2 = [
  '................',
  '......KKKKKK....',
  '.....KRRRRRRKK..',
  '....KRRRRRRRRRK.',
  '...KRRRRRRRRRRRK',
  '...KKKKKKKKKKKKK',
  '...KKHHSSSSSKKK.',
  '..KHSSSKWWSSKSSK',
  '..KHSSSKWWSSKSSK',
  '..KHSSSSHSSSSSK.',
  '.KKHHHHHHSSSSKK.',
  '...HHHSSHHSSSK..',
  '.....KSSSSSSK...',
  '....KRRRRRRRRK..',
  '...KRRRRKKRRRRK.',
  '..KSSRRRKBBKRRRK',
  '.KRRRRRKBBKKRRK.',
  '..KSSKKBBBBKKSK.',
  '...KKKKBBBBBBKK.',
  '....KBBBYYBBBBK.',
  '....KBBBBBBBBBK.',
  '.....KBBBBBBBK..',
  '.....KBBB.KBBK..',
  '.....KBBK.KBBK..',
  '....KBBBK.KBBBK.',
  '....KTTTK.KTTTK.',
  '...KTTTTK.KTTTTK',
  '...KTTTK...KTTTK',
];

const PLUMBER_BIG_JUMP = [
  '..........KSSSK.',
  '..........KSSSK.',
  '......KKKKKSSSK.',
  '.....KRRRRRRSSK.',
  '....KRRRRRRRRRK.',
  '...KRRRRRRRRRRRK',
  '...KKKKKKKKKKKKK',
  '...KKHHSSSSSKKK.',
  '..KHSSSKWSSSSSSK',
  '..KHSSSKWSSSSSKK',
  '..KHSSSSSSSSSSK.',
  '.KKHHHHHHSSSSKK.',
  '...HHHSSSSSSSK..',
  '.....KSSSSSSK...',
  '.KKKRRRRRRRRRK..',
  'KSSSKRRRRKBBKRRK',
  '.KKKKRRRKBBKKRSK',
  '...KSSKKBBBBKSSK',
  '....KKKBBBBBBKK.',
  '....KBBBYYBBBBK.',
  '....KBBBBBBBBBK.',
  '...KBBBB..BBBBK.',
  '..KBBBK....KTTTK',
  '..KTTTK....KTTTK',
  '...KKK......KKK.',
  '................',
  '................',
  '................',
];

const PLUMBER_BIG_CROUCH = [
  '.....KKKKKK.....',
  '....KRRRRRRKK...',
  '...KRRRRRRRRRK..',
  '..KKKKKKKKKKKK..',
  '..KKHHSSSSSKKK..',
  '.KHSSSKWSSSSSSK.',
  '.KHSSSKWSSSSSK..',
  '.KKHHHHKKKRRRRK.',
  '.KSSKKBBBBBKKSSK',
  '.KBBBBB...BBBBBK',
  '.KTTTTK...KTTTTK',
  '.KTTTTK...KTTTTK',
];

const PLUMBER_KO = [
  '................',
  '................',
  '................',
  '................',
  '.....KKKKKK.....',
  '....KRRRRRRKK...',
  '...KRRRRRRRRRK..',
  '..KKKKKKKKKKKK..',
  '..KSSSKWWKSSSK..',
  '.KSSSKWKKWKSSSK.',
  '.KSSSKWWWWKSSSK.',
  '..KKSSSKKKKSSK..',
  '.KKKRRRRRRRRKKK.',
  'KSSKKRRKKRRKKSSK',
  '.KKKKBBBBBBKKKK.',
  '...KBBBYYBBBBK..',
  '...KBBBBBBBBBK..',
  '..KBBBB..BBBBK..',
  '..KTTTK..KTTTK..',
  '..KTTTK..KTTTK..',
];

// Turtle palettes (green, red, gold)
const TURTLE_PALS = {
  green: {
    G: '#00a800',
    g: '#006000',
    L: '#80d010',
    Y: '#f0a040',
    y: '#c06020',
    W: '#fcfcfc',
    K: '#000000',
    C: '#fcfcfc',
  },
  red: {
    G: '#e03020',
    g: '#880000',
    L: '#f07050',
    Y: '#f0a040',
    y: '#c06020',
    W: '#fcfcfc',
    K: '#000000',
    C: '#fcfcfc',
  },
  gold: {
    G: '#f0b000',
    g: '#a06800',
    L: '#ffe060',
    Y: '#f0a040',
    y: '#c06020',
    W: '#fcfcfc',
    K: '#000000',
    C: '#fcfcfc',
  },
};

// 16x16 turtle facing right, after the reference: orange head and feet, patterned
// shell, and a white shell rim. The shell covers the legs down to the feet.
const TURTLE_WALK1 = [
  '.........YYYY...',
  '........YYWWKK..',
  '........YYWWKK..',
  '....GGGG.YYYY...',
  '...GLLGGG.YYY...',
  '..GGgGGgGG.YY...',
  '.GGGGGGGGGG.YY..',
  '.GgGGGGGGgGGY...',
  '.GGGGGGGGGGG....',
  '.GgGGGGGGGgG....',
  '..GGGGGGGGG.....',
  '..WWWWWWWWW.....',
  '...YY....YYY....',
  '..yyy.....yyy...',
  '................',
  '................',
];

const TURTLE_WALK2 = [
  '.........YYYY...',
  '........YYWWKK..',
  '........YYWWKK..',
  '....GGGG.YYYY...',
  '...GLLGGG.YYY...',
  '..GGgGGgGG.YY...',
  '.GGGGGGGGGG.YY..',
  '.GgGGGGGGgGGY...',
  '.GGGGGGGGGGG....',
  '.GgGGGGGGGgG....',
  '..GGGGGGGGG.....',
  '..WWWWWWWWW.....',
  '....YY..YY......',
  '....yy..yy......',
  '................',
  '................',
];

// Flipped upside-down kicking legs. Drawing plants the lowest painted row on
// the platform, so the shell rests on the ground instead of floating or sinking.
const TURTLE_FLIP1 = [
  '................',
  '................',
  '................',
  '................',
  '..yyy...yyy.....',
  '...YYY.YYY......',
  '...YYYYYYY......',
  '..WWWWWWWWW.....',
  '..GGGGGGGGG.....',
  '.GgGGGGGGgGG....',
  '.GGGGGGGGGG.....',
  '..GGgGGgGG......',
  '...GLLGGG.......',
  '....GGGG........',
  '................',
  '................',
];

const TURTLE_FLIP2 = [
  '................',
  '................',
  '................',
  '................',
  '...yy...yy......',
  '...YYY.YYY......',
  '...YYYYYYY......',
  '..WWWWWWWWW.....',
  '..GGGGGGGGG.....',
  '.GgGGGGGGgGG....',
  '.GGGGGGGGGG.....',
  '..GGgGGgGG......',
  '...GLLGGG.......',
  '....GGGG........',
  '................',
  '................',
];

const SPIKEY_PAL = {
  R: '#e11d2e',
  r: '#9f1239',
  L: '#fecaca',
  Y: '#facc15',
  y: '#ca8a04',
  C: '#fef08a',
  W: '#ffffff',
  K: '#111827',
};

// 16x16 spiked turtle facing right: yellow head, red shell, white rim,
// and exactly three white spikes, with one large spike in the middle.
const SPIKEY_WALK1 = [
  '.......WW.......',
  '......WWWW......',
  '..W...WWWW...W..',
  '.WWW..WWWW..WWW.',
  'WWRRRRRRRRRRRRRW',
  '.RRLLRRRRRRRRRr.',
  'WWWWWWWWWWWW.YY.',
  '.WWWWWWWWWW.YWKY',
  '..YYYYYYYY..YYYY',
  '..YYY...YYY..Y..',
  '.yyy.....yyy....',
  '................',
  '................',
  '................',
  '................',
  '................',
];

const SPIKEY_WALK2 = [
  '.......WW.......',
  '......WWWW......',
  '..W...WWWW...W..',
  '.WWW..WWWW..WWW.',
  'WWRRRRRRRRRRRRRW',
  '.RRLLRRRRRRRRRr.',
  'WWWWWWWWWWWW.YY.',
  '.WWWWWWWWWW.YWKY',
  '..YYYYYYYY..YYYY',
  '...YYY.YYY...Y..',
  '...yyy.yyy......',
  '................',
  '................',
  '................',
  '................',
  '................',
];

const SPIKEY_FLIP1 = [
  '..yyy.....yyy...',
  '...YYY...YYY....',
  '..YYYYYYYYYY....',
  '.WWWWWWWWWWWW...',
  'WWRRRRRRRRRRRRRW',
  '.WWW..WWWW..WWW.',
  '..W...WWWW...W..',
  '......WWWW......',
  '.......WW.......',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
];

const SPIKEY_FLIP2 = [
  '....yyy.yyy.....',
  '...YYY...YYY....',
  '..YYYYYYYYYY....',
  '.WWWWWWWWWWWW...',
  'WWRRRRRRRRRRRRRW',
  '.WWW..WWWW..WWW.',
  '..W...WWWW...W..',
  '......WWWW......',
  '.......WW.......',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
];

// Flipped and about to re-awaken: the three spikes start turning back up.
const SPIKEY_WARN1 = [
  '.......WW.......',
  '......WWWW......',
  '..W...WWWW...W..',
  '..yyy.....yyy...',
  '...YYY...YYY....',
  '..YYYYYYYYYY....',
  '.WWWWWWWWWWWW...',
  'WWRRRRRRRRRRRRRW',
  '.WWW..WWWW..WWW.',
  '..W...WWWW...W..',
  '......WWWW......',
  '.......WW.......',
  '................',
  '................',
  '................',
  '................',
];

const SPIKEY_WARN2 = [
  '......WW........',
  '.....WWWW.......',
  '.W...WWWW....W..',
  '....yyy.yyy.....',
  '...YYY...YYY....',
  '..YYYYYYYYYY....',
  '.WWWWWWWWWWWW...',
  'WWRRRRRRRRRRRRRW',
  '.WWW..WWWW..WWW.',
  '..W...WWWW...W..',
  '......WWWW......',
  '.......WW.......',
  '................',
  '................',
  '................',
  '................',
];

// Spinning shell (14x12)
const SHELL_SPIN1 = [
  '....GGGGGG....',
  '...GLLGGGGG...',
  '..GGgGGgGGG...',
  '.GGGGGGGGGGG..',
  '.GgGGGGGGgGG..',
  '..GGGGGGGGG...',
  '..WWWWWWWWW...',
  '...WWWWWWW....',
  '..............',
  '..............',
  '..............',
  '..............',
];

const SHELL_SPIN2 = [
  '....GGGGGG....',
  '...GGGGLLGG...',
  '..GGgGGgGGG...',
  '.GGGGGGGGGGG..',
  '.gGGGGGGgGGG..',
  '..GGGGGGGGG...',
  '..WWWWWWWWW...',
  '...WWWWWWW....',
  '..............',
  '..............',
  '..............',
  '..............',
];

// 12x14 fireball facing right: yellow core, orange body, red flame tips.
const FLAME_PAL = {
  Y: '#fde047',
  O: '#f97316',
  R: '#ef4444',
  r: '#b91c1c',
  W: '#fff7ed',
};

// Round fireball. The silhouette stays circular while the hot core swirls.
const FLAME_1 = [
  '....RRRR....',
  '..RROOOORR..',
  '.ROOYYYYOOR.',
  '.ROYYWWYYOR.',
  'ROOYWWWWYOOR',
  'ROOYYWWYYOOR',
  '.ROOYYYYOOR.',
  '.RROOOOOORR.',
  '..RROOOORR..',
  '....RRRR....',
  '............',
  '............',
  '............',
  '............',
];

const FLAME_2 = [
  '....RRRR....',
  '..RROOOORR..',
  '.ROOYYYYOOR.',
  '.ROOYYWWYOR.',
  'ROOOYWWWWYOR',
  'ROOOYYWWYOOR',
  '.ROOYYYYOOR.',
  '.RROOOOOORR.',
  '..RROOOORR..',
  '....RRRR....',
  '............',
  '............',
  '............',
  '............',
];

const FLAME_3 = [
  '....RRRR....',
  '..RROOOORR..',
  '.ROOYYYYOOR.',
  '.ROYYWWYYOR.',
  'ROOYYWWYYOOR',
  'ROOYWWWWYOOR',
  '.ROYWWYYOOR.',
  '.RROOOOOORR.',
  '..RROOOORR..',
  '....RRRR....',
  '............',
  '............',
  '............',
  '............',
];

const FLAME_4 = [
  '....RRRR....',
  '..RROOOORR..',
  '.ROOYYYYOOR.',
  '.ROYWWYYOOR.',
  'ROYWWWWYOOOR',
  'ROOYWWYYOOOR',
  '.ROOYYYYOOR.',
  '.RROOOOOORR.',
  '..RROOOORR..',
  '....RRRR....',
  '............',
  '............',
  '............',
  '............',
];

const FLAME_FRAMES = [FLAME_1, FLAME_2, FLAME_3, FLAME_4];

// Cache baked pixel art onto tiny offscreen canvases for blazing-fast integer blits
const spriteCache = new Map();

function bakeSprite(key, rows, palette, flipX = false) {
  const cacheKey = `${key}:${flipX ? 'L' : 'R'}`;
  if (spriteCache.has(cacheKey)) return spriteCache.get(cacheKey);

  const h = rows.length;
  const w = rows[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(flipX ? w - 1 - x : x, y, 1, 1);
    }
  }

  canvas.footRow = lowestOpaqueRow(rows);
  spriteCache.set(cacheKey, canvas);
  return canvas;
}

function drawWrapped(ctx, x, w, drawFn) {
  const wx = wrapX(x);
  drawFn(Math.round(wx));
  if (wx + w > GAME_W) {
    drawFn(Math.round(wx - GAME_W));
  } else if (wx < 0) {
    drawFn(Math.round(wx + GAME_W));
  }
}

function drawBricks(ctx, plat) {
  const { x, y, w, h } = plat;
  ctx.fillStyle = '#1a0704';
  ctx.fillRect(x, y, w, h);

  const brickW = 16;
  const brickH = 8;
  for (let row = 0; row < Math.ceil(h / brickH); row++) {
    const by = y + row * brickH;
    const offset = (row % 2) * (brickW / 2);
    for (let bx = x - offset; bx < x + w; bx += brickW) {
      const rx = Math.max(x, bx + 1);
      const rw = Math.min(x + w, bx + brickW - 1) - rx;
      if (rw <= 0) continue;
      ctx.fillStyle = '#a83214';
      ctx.fillRect(rx, by + 1, rw, brickH - 2);
      // Top & left bright bevel like NES Mario Bros.
      ctx.fillStyle = '#f97316';
      ctx.fillRect(rx, by + 1, rw, 1);
      ctx.fillRect(rx, by + 1, 1, brickH - 3);
      // Bottom shadow
      ctx.fillStyle = '#6b1d09';
      ctx.fillRect(rx, by + brickH - 2, rw, 1);
    }
  }
}

function drawGirderPlatform(ctx, plat, bumps) {
  const activeBumps = bumps.filter((b) => b.platformId === plat.id);
  const step = 2;

  for (let lx = plat.x; lx < plat.x + plat.w; lx += step) {
    let dy = 0;
    for (const b of activeBumps) {
      const dist = Math.abs(wrappedDeltaX(b.x, lx + 1));
      if (dist < PHYSICS.bumpRadius) {
        const progress = 1 - b.timer / b.maxTimer;
        const arc = Math.sin(progress * Math.PI);
        const spatial = Math.cos((dist / PHYSICS.bumpRadius) * (Math.PI / 2));
        dy = Math.min(dy, -Math.round(arc * spatial * 7));
      }
    }

    const py = plat.y + dy;
    // Retro cream/gold/olive layered girder bands matching the 1983 screenshot!
    ctx.fillStyle = '#fefce8';
    ctx.fillRect(lx, py, step, 2);
    ctx.fillStyle = '#d9d08a';
    ctx.fillRect(lx, py + 2, step, 2);
    ctx.fillStyle = '#9a934c';
    ctx.fillRect(lx, py + 4, step, 2);
    ctx.fillStyle = '#534f23';
    ctx.fillRect(lx, py + 6, step, 2);

    // Subtle tile divider every 8px
    if ((lx - plat.x) % 8 === 0) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.fillRect(lx, py + 2, 1, 6);
    }
  }
}

function drawPipeSegment(ctx, x, y, w, h, verticalHighlight = false, flash = 0) {
  ctx.fillStyle = flash > 0 ? '#4ade80' : '#16a34a';
  ctx.fillRect(x, y, w, h);

  if (verticalHighlight) {
    ctx.fillStyle = '#86efac';
    ctx.fillRect(x + 2, y, 3, h);
    ctx.fillStyle = '#dcfce7';
    ctx.fillRect(x + 3, y, 1, h);
    ctx.fillStyle = '#14532d';
    ctx.fillRect(x + w - 4, y, 4, h);
  } else {
    ctx.fillStyle = '#86efac';
    ctx.fillRect(x, y + 2, w, 3);
    ctx.fillStyle = '#dcfce7';
    ctx.fillRect(x, y + 3, w, 1);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(x, y + h - 5, w, 2);
    ctx.fillStyle = '#14532d';
    ctx.fillRect(x, y + h - 3, w, 3);
  }

  ctx.strokeStyle = '#052e16';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function drawPipes(ctx, flashes) {
  // Top-left straight pipe, same shape as the bottom pipe
  {
    const f = flashes.topLeft;
    drawPipeSegment(ctx, 0, PIPES.topLeft.y + 2, 26, 18, false, f);
    drawPipeSegment(ctx, 25, PIPES.topLeft.y, 7, 22, true, f);
    ctx.fillStyle = '#052e16';
    ctx.fillRect(31, PIPES.topLeft.y + 2, 1, 18);
  }

  // Top-right straight pipe, same shape as the bottom pipe
  {
    const f = flashes.topRight;
    drawPipeSegment(ctx, GAME_W - 26, PIPES.topRight.y + 2, 26, 18, false, f);
    drawPipeSegment(ctx, GAME_W - 32, PIPES.topRight.y, 7, 22, true, f);
    ctx.fillStyle = '#052e16';
    ctx.fillRect(GAME_W - 32, PIPES.topRight.y + 2, 1, 18);
  }

  // Bottom-left horizontal pipe resting on brick floor
  {
    const f = flashes.bottomLeft;
    drawPipeSegment(ctx, 0, PIPES.bottomLeft.y + 2, 26, 18, false, f);
    drawPipeSegment(ctx, 25, PIPES.bottomLeft.y, 7, 22, true, f);
    ctx.fillStyle = '#052e16';
    ctx.fillRect(31, PIPES.bottomLeft.y + 2, 1, 18);
  }

  // Bottom-right horizontal pipe resting on brick floor
  {
    const f = flashes.bottomRight;
    drawPipeSegment(ctx, GAME_W - 26, PIPES.bottomRight.y + 2, 26, 18, false, f);
    drawPipeSegment(ctx, GAME_W - 32, PIPES.bottomRight.y, 7, 22, true, f);
    ctx.fillStyle = '#052e16';
    ctx.fillRect(GAME_W - 32, PIPES.bottomRight.y + 2, 1, 18);
  }
}

function drawPowBlock(ctx, pow) {
  if (pow.shockwaveTimer > 0) {
    const p = 1 - pow.shockwaveTimer / 0.45;
    const r = 12 + p * 145;
    ctx.save();
    ctx.strokeStyle = `rgba(96, 165, 250, ${(1 - p) * 0.85})`;
    ctx.lineWidth = 3 * (1 - p) + 1;
    ctx.beginPath();
    ctx.arc(pow.x + pow.w / 2, pow.y + pow.h / 2, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (pow.hits <= 0) {
    // Faint recharge outline so players know POW will return
    if (pow.regenTimer < 4 && Math.floor(pow.regenTimer * 6) % 2 === 0) {
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.4)';
      ctx.strokeRect(pow.x + 1.5, pow.y + 1.5, pow.w - 3, pow.h - 3);
    }
    return;
  }

  const heights = [0, 7, 11, 16];
  const drawH = heights[pow.hits] || 16;
  const drawY = pow.y + Math.floor((pow.h - drawH) / 2);

  // Classic blue border, dark center, bright white POW letters
  ctx.fillStyle = pow.flashTimer > 0 ? '#ffffff' : '#3b82f6';
  ctx.fillRect(pow.x, drawY, pow.w, drawH);
  ctx.fillStyle = '#93c5fd';
  ctx.fillRect(pow.x + 1, drawY, pow.w - 2, 2);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(pow.x + 1, drawY + drawH - 2, pow.w - 2, 2);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(pow.x + 2, drawY + 2, pow.w - 4, Math.max(2, drawH - 4));

  if (drawH >= 10) {
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('POW', pow.x + pow.w / 2 + 0.5, drawY + drawH / 2 + 0.5);
  }
}

function drawMushroom(ctx, mushroom) {
  if (mushroom.timer < 2.5 && Math.floor(mushroom.timer * 10) % 2 === 0) return;
  drawWrapped(ctx, mushroom.x, mushroom.w, (rx) => {
    const x = Math.round(rx);
    const y = Math.round(mushroom.y);
    // Wide cap and a thick stem so the mushroom reads as fat.
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x + 4, y + 7, 8, 5);
    ctx.fillStyle = '#fecaca';
    ctx.fillRect(x + 5, y + 8, 2, 3);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(x + 3, y + 1, 10, 1);
    ctx.fillRect(x + 1, y + 2, 14, 1);
    ctx.fillRect(x, y + 3, 16, 3);
    ctx.fillRect(x + 1, y + 6, 14, 1);
    ctx.fillStyle = '#fef2f2';
    ctx.fillRect(x + 3, y + 3, 3, 2);
    ctx.fillRect(x + 7, y + 2, 2, 2);
    ctx.fillRect(x + 10, y + 4, 3, 2);
    ctx.fillStyle = '#111827';
    ctx.fillRect(x + 6, y + 8, 1, 2);
    ctx.fillRect(x + 9, y + 8, 1, 2);
  });
}

function drawCoin(ctx, coin) {
  // Blink before despawning
  if (coin.timer < 2.8 && Math.floor(coin.timer * 10) % 2 === 0) return;

  const frame = Math.floor(coin.spinPhase) % 4;
  const widths = [8, 5, 2, 5];
  const w = widths[frame];
  const offset = Math.floor((coin.w - w) / 2);

  drawWrapped(ctx, coin.x, coin.w, (rx) => {
    const cx = rx + offset;
    const cy = Math.round(coin.y);
    // Outer dark gold rim
    ctx.fillStyle = '#b45309';
    ctx.fillRect(cx, cy + 1, w, coin.h - 2);
    ctx.fillRect(cx + (w > 2 ? 1 : 0), cy, Math.max(1, w - (w > 2 ? 2 : 0)), coin.h);
    // Bright gold body
    ctx.fillStyle = '#facc15';
    if (w >= 4) {
      ctx.fillRect(cx + 1, cy + 1, w - 2, coin.h - 2);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(cx + 1, cy + 2, 1, coin.h - 4);
      if (w >= 7) {
        ctx.fillStyle = '#d97706';
        ctx.fillRect(cx + 3, cy + 3, 2, coin.h - 6);
      }
    } else {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(cx, cy + 1, w, coin.h - 2);
    }
  });
}

function drawTurtle(ctx, t, elapsed) {
  const pal = TURTLE_PALS[t.kind] || TURTLE_PALS.green;
  const flipX = t.dir < 0;

  let sprite;
  let shakeX = 0;

  if (t.state === 'shell') {
    const frame = Math.floor(t.walkPhase) % 2;
    sprite = bakeSprite(
      `shell_${t.kind}_${frame}`,
      frame === 0 ? SHELL_SPIN1 : SHELL_SPIN2,
      pal,
      false
    );
  } else if (t.state === 'flipped' || t.state === 'carried') {
    const warn = t.flippedTimer < PHYSICS.flippedWarnTime;
    const frame = Math.floor(elapsed * (warn ? 14 : 6)) % 2;
    if (warn) shakeX = Math.sin(elapsed * 45) > 0 ? 1 : -1;
    sprite = bakeSprite(
      `flip_${t.kind}_${frame}`,
      frame === 0 ? TURTLE_FLIP1 : TURTLE_FLIP2,
      pal,
      false
    );
  } else if (t.state === 'dead') {
    sprite = bakeSprite(`flip_${t.kind}_0`, TURTLE_FLIP1, pal, false);
  } else {
    const frame = Math.floor(t.walkPhase) % 2;
    sprite = bakeSprite(
      `walk_${t.kind}_${frame}`,
      frame === 0 ? TURTLE_WALK1 : TURTLE_WALK2,
      pal,
      flipX
    );
  }

  drawWrapped(ctx, t.x, t.w, (rx) => {
    const dx = rx - Math.floor((sprite.width - t.w) / 2) + shakeX;
    const dy = groundedSpriteY(t.y, t.h, sprite.footRow);

    // Speed trail behind sliding shells!
    if (t.state === 'shell') {
      if (t.kind === 'gold') {
        ctx.fillStyle = 'rgba(253,224,71,0.85)';
        ctx.fillRect(dx - t.dir * 6, dy + 2, 6, 6);
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(dx - t.dir * 11, dy + 4, 3, 3);
        ctx.fillRect(dx - t.dir * 15, dy + 2, 2, 2);
      } else {
        ctx.fillStyle = t.kind === 'red' ? 'rgba(239,68,68,0.35)' : 'rgba(250,204,21,0.32)';
        ctx.fillRect(dx - t.dir * 5, dy + 3, 5, 5);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(dx - t.dir * 9, dy + 4, 4, 3);
      }
    }

    ctx.drawImage(sprite, dx, dy);
  });
}

function drawSpikey(ctx, s, elapsed) {
  if (s.state === 'dead') return;
  const flipX = s.dir < 0;
  let sprite;
  let shakeX = 0;

  if (s.state === 'flipped') {
    const warn = s.flippedTimer < PHYSICS.flippedWarnTime;
    const urgent = s.flippedTimer < 0.7;
    const frame = Math.floor(elapsed * (warn ? 16 : 6)) % 2;
    if (warn) shakeX = Math.sin(elapsed * (urgent ? 70 : 45)) > 0 ? 1 : -1;
    // Blink faster as the wake-up gets closer so the re-awaken is obvious.
    if (warn && Math.floor(elapsed * (urgent ? 18 : 10)) % 2 === 0) {
      return;
    }
    sprite = bakeSprite(
      warn ? `spikey_warn_${frame}` : `spikey_flip_${frame}`,
      warn ? (frame === 0 ? SPIKEY_WARN1 : SPIKEY_WARN2) : (frame === 0 ? SPIKEY_FLIP1 : SPIKEY_FLIP2),
      SPIKEY_PAL,
      false
    );
  } else {
    const frame = Math.floor(s.walkPhase) % 2;
    sprite = bakeSprite(
      `spikey_walk_${frame}`,
      frame === 0 ? SPIKEY_WALK1 : SPIKEY_WALK2,
      SPIKEY_PAL,
      flipX
    );
  }

  drawWrapped(ctx, s.x, s.w, (rx) => {
    const dx = rx - Math.floor((sprite.width - s.w) / 2) + shakeX;
    const dy = groundedSpriteY(s.y, s.h, sprite.footRow);
    ctx.drawImage(sprite, dx, dy);
  });
}

function drawPlayer(ctx, p, elapsed, ready = false) {
  if (p.dead && p.y > GAME_H + 24) return;

  // Blinking invulnerability. Stay fully visible during the ready countdown
  // so each player can see their spawn spot. Elapsed is frozen then, and a
  // blink check would otherwise hide both players for the whole countdown.
  if (!ready && !p.dead && p.invulnTimer > 0 && Math.floor(elapsed * 18) % 2 === 0) {
    return;
  }

  const pal = p.id === 0 ? P1_PAL : P2_PAL;
  const flipX = p.facing > 0;

  const big = Boolean(p.big) && !p.dead && p.stunTimer <= 0;
  let rows = big ? PLUMBER_BIG_IDLE : PLUMBER_IDLE;
  let key = big ? 'big-idle' : 'idle';
  if (p.dead || p.stunTimer > 0) {
    rows = PLUMBER_KO;
    key = 'ko';
  } else if (p.crouching && big) {
    rows = PLUMBER_BIG_CROUCH;
    key = 'big-crouch';
  } else if (!p.onGround) {
    rows = big ? PLUMBER_BIG_JUMP : PLUMBER_JUMP;
    key = big ? 'big-jump' : 'jump';
  } else if (Math.abs(p.vx) > 8) {
    const step = Math.floor(p.walkPhase) % 2;
    if (big) {
      rows = step === 0 ? PLUMBER_BIG_WALK1 : PLUMBER_BIG_WALK2;
      key = step === 0 ? 'big-w1' : 'big-w2';
    } else {
      rows = step === 0 ? PLUMBER_WALK1 : PLUMBER_WALK2;
      key = step === 0 ? 'w1' : 'w2';
    }
  }

  const sprite = bakeSprite(`p${p.id}_${key}`, rows, pal, flipX);

  drawWrapped(ctx, p.x, p.w, (rx) => {
    if (ready) {
      ctx.fillStyle = p.color;
      ctx.fillRect(rx - 3, Math.round(p.y + p.h), p.w + 6, 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(rx + 2, Math.round(p.y + p.h), p.w - 4, 1);
    }

    // Respawn hover platform under feet
    if (p.respawnPlatformTimer > 0) {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(rx - 4, Math.round(p.y + p.h), p.w + 8, 3);
      ctx.fillStyle = p.color;
      ctx.fillRect(rx - 2, Math.round(p.y + p.h + 3), p.w + 4, 2);
    }

    const dx = rx - Math.floor((sprite.width - p.w) / 2);
    const dy = groundedSpriteY(p.y, p.h, sprite.footRow);
    ctx.drawImage(sprite, dx, dy);

    // Stunned spinning stars above head
    if (p.stunTimer > 0 && !p.dead) {
      const a = elapsed * 12;
      ctx.fillStyle = '#fde047';
      ctx.fillRect(Math.round(rx + 7 + Math.cos(a) * 7), Math.round(p.y - 3 + Math.sin(a) * 2), 2, 2);
      ctx.fillRect(Math.round(rx + 7 + Math.cos(a + Math.PI) * 7), Math.round(p.y - 3 + Math.sin(a + Math.PI) * 2), 2, 2);
    }

    // Skid dust
    if (p.skidding && Math.floor(elapsed * 20) % 2 === 0) {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(rx + (p.facing > 0 ? 0 : p.w - 2), Math.round(p.y + p.h - 3), 3, 3);
    }
  });
}

function drawFlame(ctx, f, elapsed) {
  if (f.warmTimer > 0) {
    // Telegraph ember flicker before active
    if (Math.floor(elapsed * 16) % 2 === 0) {
      ctx.fillStyle = '#f97316';
      ctx.fillRect(Math.round(f.x + 3), Math.round(f.y + 4), 6, 6);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(Math.round(f.x + 5), Math.round(f.y + 6), 2, 2);
    }
    return;
  }

  // Advance the swirl with both time and travel so the fire keeps spinning as it moves.
  const frame = Math.floor(elapsed * 18 + f.x * 0.2) % FLAME_FRAMES.length;
  const sprite = bakeSprite(`flame_${frame}`, FLAME_FRAMES[frame], FLAME_PAL, f.dir < 0);
  drawWrapped(ctx, f.x, f.w, (rx) => {
    const y = Math.round(f.y);
    // Dying embers stay close to the ball and nearly black, so they do not read as a tail.
    const trailX = f.dir > 0 ? rx - 2 : rx + f.w;
    const trailY = y + 5 + (frame % 2);
    ctx.fillStyle = '#1a120e';
    ctx.fillRect(trailX, trailY, 2, 2);
    ctx.fillStyle = '#3a2418';
    ctx.fillRect(trailX + (f.dir > 0 ? -2 : 2), trailY + 1, 1, 1);
    ctx.drawImage(sprite, rx, y);
  });
}

function drawHud(ctx, state) {
  const [p1, p2] = state.players;

  // Top HUD strip background
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, GAME_W, 19);

  ctx.textBaseline = 'top';
  ctx.font = 'bold 9px monospace';

  // P1 side (left)
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ef4444';
  ctx.fillText('P1', 6, 3);

  // P1 mini coin icon + count
  const coinGoalSuffix = state.mode.coinGoal > 0 ? `/${state.mode.coinGoal}` : '';
  const p1CoinStr = `${p1.coins}${coinGoalSuffix}`;
  ctx.fillStyle = '#facc15';
  ctx.fillRect(23, 4, 5, 7);
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(24, 5, 1, 5);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(p1CoinStr, 31, 3);

  // P1 lives pips
  const p1LivesX = 31 + Math.ceil(ctx.measureText(p1CoinStr).width) + 7;
  if (state.mode.lives > 0) {
    for (let i = 0; i < state.mode.lives; i++) {
      ctx.fillStyle = i < p1.lives ? '#ef4444' : '#334155';
      ctx.fillRect(p1LivesX + i * 7, 5, 5, 5);
      if (i < p1.lives) {
        ctx.fillStyle = '#fca5a5';
        ctx.fillRect(p1LivesX + i * 7 + 1, 5, 2, 2);
      }
    }
  } else {
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`KO:${p1.stats.kos}`, p1LivesX, 3);
  }

  const p1SizeX = state.mode.lives > 0
    ? p1LivesX + state.mode.lives * 7 + 2
    : p1LivesX + Math.ceil(ctx.measureText(`KO:${p1.stats.kos}`).width) + 4;
  ctx.fillStyle = p1.big ? '#fca5a5' : '#94a3b8';
  ctx.fillText(p1.big ? 'BIG' : 'SML', p1SizeX, 3);

  // Center indicator (Timer or Goal)
  ctx.textAlign = 'center';
  if (state.mode.timeLimit > 0) {
    const secs = Math.ceil(state.timeLeft);
    const m = Math.floor(secs / 60);
    const s = String(secs % 60).padStart(2, '0');
    ctx.fillStyle = secs <= 15 ? '#f87171' : '#38bdf8';
    ctx.fillText(`${m}:${s}`, GAME_W / 2, 3);
  } else if (state.mode.kickCoinsOnly) {
    ctx.fillStyle = '#facc15';
    ctx.fillText('KICK', GAME_W / 2, 3);
  } else if (state.mode.coinGoal > 0) {
    ctx.fillStyle = '#fb923c';
    ctx.fillText('CLASH', GAME_W / 2, 3);
  } else {
    ctx.fillStyle = '#c084fc';
    ctx.fillText('SURVIVE', GAME_W / 2, 3);
  }

  // P2 side (right)
  ctx.textAlign = 'right';
  ctx.fillStyle = '#22c55e';
  ctx.fillText('P2', GAME_W - 6, 3);

  // P2 coin count + mini coin
  const p2CoinStr = `${p2.coins}${coinGoalSuffix}`;
  const p2TextW = Math.ceil(ctx.measureText(p2CoinStr).width);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(p2CoinStr, GAME_W - 23, 3);
  const p2CoinX = GAME_W - 23 - p2TextW - 8;
  ctx.fillStyle = '#facc15';
  ctx.fillRect(p2CoinX, 4, 5, 7);
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(p2CoinX + 1, 5, 1, 5);

  // P2 lives pips
  if (state.mode.lives > 0) {
    const rightStart = p2CoinX - 12;
    for (let i = 0; i < state.mode.lives; i++) {
      const idx = state.mode.lives - 1 - i;
      ctx.fillStyle = idx < p2.lives ? '#22c55e' : '#334155';
      ctx.fillRect(rightStart - i * 7, 5, 5, 5);
      if (idx < p2.lives) {
        ctx.fillStyle = '#86efac';
        ctx.fillRect(rightStart - i * 7 + 1, 5, 2, 2);
      }
    }
  } else {
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`KO:${p2.stats.kos}`, p2CoinX - 7, 3);
  }

  const p2SizeRight = state.mode.lives > 0
    ? (p2CoinX - 12) - state.mode.lives * 7 - 4
    : p2CoinX - 7 - Math.ceil(ctx.measureText(`KO:${p2.stats.kos}`).width) - 4;
  ctx.textAlign = 'right';
  ctx.fillStyle = p2.big ? '#86efac' : '#94a3b8';
  ctx.fillText(p2.big ? 'BIG' : 'SML', p2SizeRight, 3);

  // Subtle divider line
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 16, GAME_W, 1);
}

export function renderGame(ctx, state) {
  ctx.imageSmoothingEnabled = false;

  ctx.save();

  // Arcade screen shake on POW or KO
  if (state.screenShake > 0) {
    const mag = state.screenShake * 10;
    const sx = Math.round((Math.sin(state.elapsed * 90) * mag));
    const sy = Math.round((Math.cos(state.elapsed * 110) * mag));
    ctx.translate(sx, sy);
  }

  // Deep black classic sewer background
  ctx.fillStyle = '#000000';
  ctx.fillRect(-10, -10, GAME_W + 20, GAME_H + 20);

  // Subtle background sewer mortar ambiance (very dark so sprites pop hard!)
  ctx.fillStyle = '#07090f';
  for (let y = 24; y < 224; y += 24) {
    ctx.fillRect(0, y, GAME_W, 1);
  }

  // Platforms
  for (const plat of PLATFORMS) {
    if (plat.style === 'brick') {
      drawBricks(ctx, plat);
    } else {
      drawGirderPlatform(ctx, plat, state.bumps);
    }
  }

  // POW block
  drawPowBlock(ctx, state.pow);

  // Coins
  for (const c of state.coins) {
    drawCoin(ctx, c);
  }

  for (const m of state.mushrooms || []) {
    drawMushroom(ctx, m);
  }

  // Turtles (non-carried first)
  for (const t of state.turtles) {
    if (t.state !== 'carried') {
      drawTurtle(ctx, t, state.elapsed);
    }
  }

  for (const s of state.spikeys || []) {
    drawSpikey(ctx, s, state.elapsed);
  }

  // Sewer flames
  for (const f of state.flames) {
    drawFlame(ctx, f, state.elapsed);
  }

  // Pipes cover the edges so turtles and coins emerge from inside them.
  drawPipes(ctx, state.pipeFlashes);

  // Players stand in front of the pipes.
  for (const p of state.players) {
    drawPlayer(ctx, p, state.elapsed, state.phase === 'ready');
  }

  // Carried shells drawn in front of players
  for (const t of state.turtles) {
    if (t.state === 'carried') {
      drawTurtle(ctx, t, state.elapsed);
    }
  }

  // Particles
  for (const pt of state.particles) {
    ctx.fillStyle = pt.color;
    ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
  }

  // Arcade floating score/event popups
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const pop of state.popups) {
    const px = Math.round(pop.x);
    const py = Math.round(pop.y);
    ctx.fillStyle = '#000000';
    ctx.fillText(pop.text, px + 1, py + 1);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, px, py);
  }

  ctx.restore();

  // HUD sits outside screen shake so numbers stay crisp
  drawHud(ctx, state);

  if (state.phase === 'ready') {
    const label = state.readyTimer > 0.45 ? String(Math.max(1, Math.ceil(state.readyTimer - 0.45))) : 'GO!';
    const showGoal = Boolean(state.showGoal && state.mode.goalHint);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, showGoal ? 78 : 96, GAME_W, showGoal ? 68 : 42);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (showGoal) {
      ctx.font = 'bold 8px monospace';
      ctx.fillStyle = '#000000';
      ctx.fillText(state.mode.name.toUpperCase(), GAME_W / 2 + 1, 91);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(state.mode.name.toUpperCase(), GAME_W / 2, 90);
      ctx.fillStyle = '#000000';
      ctx.fillText(state.mode.goalHint, GAME_W / 2 + 1, 105);
      ctx.fillStyle = '#fde047';
      ctx.fillText(state.mode.goalHint, GAME_W / 2, 104);
    }
    ctx.font = 'bold 22px monospace';
    ctx.fillStyle = '#000000';
    ctx.fillText(label, GAME_W / 2 + 1, showGoal ? 128 : 118);
    ctx.fillStyle = label === 'GO!' ? '#86efac' : '#fde047';
    ctx.fillText(label, GAME_W / 2, showGoal ? 127 : 117);
  }
}
