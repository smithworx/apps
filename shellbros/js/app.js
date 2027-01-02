import { GAME_W, GAME_H, MODES, SERIES_TARGET } from './constants.js?v=turtlehit1';
import { createGameState, stepGame, spawnTurtle, spawnSpikey, spawnCoin } from './engine.js?v=turtlehit1';
import { createBotController } from './ai.js?v=turtlehit1';
import { renderGame } from './sprites.js?v=turtlehit1';
import { createAudio } from './audio.js?v=turtlehit1';

const STORAGE_KEY = 'shellbros_prefs_v1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = GAME_W;
canvas.height = GAME_H;

const bezel = document.getElementById('bezel');
const overlayTitle = document.getElementById('overlay-title');
const overlayPause = document.getElementById('overlay-pause');
const overlayVictory = document.getElementById('overlay-victory');
const modalRules = document.getElementById('modal-rules');

const modePill = document.getElementById('mode-pill');
const seriesPill = document.getElementById('series-pill');
const touchControls = document.getElementById('touch-controls');
const touchP2 = document.getElementById('touch-p2');
const btnRematch = document.getElementById('btn-rematch');
const seriesScoreEl = document.getElementById('series-score');
const p1KeysEl = document.getElementById('p1-keys');
const p2KeysEl = document.getElementById('p2-keys');
const cpuBlock = document.getElementById('cpu-block');

const btnPause = document.getElementById('btn-pause');
const btnCrt = document.getElementById('btn-crt');
const btnMute = document.getElementById('btn-mute');
const btnRules = document.getElementById('btn-rules');
const btnMenu = document.getElementById('btn-menu');

const victoryReason = document.getElementById('victory-reason');
const victoryTitle = document.getElementById('victory-title');
const victoryStats = document.getElementById('victory-stats');

const audio = createAudio();

// Persistent user preferences
let prefs = {
  mode: 'classic',
  players: '2p', // '2p' | 'cpu' | 'cvc'
  cpu: 'normal', // 'easy' | 'normal' | 'fierce'
  crt: true,
  muted: false,
};

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  prefs = { ...prefs, ...saved };
} catch {
  // ignore malformed localStorage
}

function savePrefs() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

// App state
let uiScreen = 'title'; // 'title' | 'playing' | 'paused' | 'victory'
const series = { p1: 0, p2: 0 };
const touchHeld = {
  0: { left: false, right: false, jump: false, grab: false, crouch: false },
  1: { left: false, right: false, jump: false, grab: false, crouch: false },
};
let forceTouch = false;

function resetSeries() {
  series.p1 = 0;
  series.p2 = 0;
  syncSeriesUI();
}

function seriesWinner() {
  if (series.p1 >= SERIES_TARGET) return 0;
  if (series.p2 >= SERIES_TARGET) return 1;
  return null;
}

function syncSeriesUI() {
  if (seriesPill) seriesPill.textContent = `${series.p1}–${series.p2}`;
}

function touchControlsWanted() {
  return forceTouch || matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
}

function syncTouchUI() {
  const show = touchControlsWanted() && (uiScreen === 'playing' || uiScreen === 'paused');
  touchControls.hidden = !show || prefs.players === 'cvc';
  touchP2.hidden = prefs.players !== '2p';
}
let gameState = null;
let attractBots = [createBotController('normal'), createBotController('normal')];
let cpuBot = createBotController(prefs.cpu);
let cpuBot2 = createBotController(prefs.cpu);

function cpuMatch() {
  return prefs.players === 'cpu' || prefs.players === 'cvc';
}

// Live keyboard state
const keysDown = new Set();

const GAME_KEYS = new Set([
  'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'ShiftLeft',
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Slash', 'ShiftRight', 'Enter', 'Space',
]);

function readGamepadInput(index) {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const gp = pads[index];
  if (!gp) return null;
  const axisX = gp.axes[0] || 0;
  const dpadLeft = gp.buttons[14]?.pressed;
  const dpadRight = gp.buttons[15]?.pressed;
  const dpadDown = gp.buttons[13]?.pressed;
  const axisY = gp.axes[1] || 0;
  const jump = gp.buttons[0]?.pressed || gp.buttons[1]?.pressed || gp.buttons[12]?.pressed;
  const grab = gp.buttons[2]?.pressed || gp.buttons[3]?.pressed || gp.buttons[5]?.pressed || gp.buttons[7]?.pressed;
  return {
    left: dpadLeft || axisX < -0.35,
    right: dpadRight || axisX > 0.35,
    jump: Boolean(jump),
    grab: Boolean(grab),
    crouch: Boolean(dpadDown || axisY > 0.45),
  };
}

function getHumanInputs() {
  const gp0 = readGamepadInput(0);
  const gp1 = readGamepadInput(1);

  const p1 = {
    left: keysDown.has('ArrowLeft') || Boolean(gp0?.left) || touchHeld[0].left,
    right: keysDown.has('ArrowRight') || Boolean(gp0?.right) || touchHeld[0].right,
    jump: keysDown.has('ArrowUp') || Boolean(gp0?.jump) || touchHeld[0].jump,
    grab: keysDown.has('Slash') || keysDown.has('ShiftRight') || Boolean(gp0?.grab) || touchHeld[0].grab,
    crouch: keysDown.has('ArrowDown') || Boolean(gp0?.crouch) || touchHeld[0].crouch,
  };

  const p2 = {
    left: keysDown.has('KeyA') || Boolean(gp1?.left) || touchHeld[1].left,
    right: keysDown.has('KeyD') || Boolean(gp1?.right) || touchHeld[1].right,
    jump: keysDown.has('KeyW') || Boolean(gp1?.jump) || touchHeld[1].jump,
    grab: keysDown.has('KeyF') || keysDown.has('ShiftLeft') || Boolean(gp1?.grab) || touchHeld[1].grab,
    crouch: keysDown.has('KeyS') || Boolean(gp1?.crouch) || touchHeld[1].crouch,
  };

  return [p1, p2];
}

function syncPrefsUI() {
  document.querySelectorAll('#mode-grid .choice-card').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === prefs.mode);
  });
  document.querySelectorAll('#players-seg .seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.players === prefs.players);
  });
  document.querySelectorAll('#cpu-seg .seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.cpu === prefs.cpu);
  });

  cpuBlock.hidden = !cpuMatch();
  modePill.textContent = MODES[prefs.mode]?.name || 'Classic Clash';

  bezel.classList.toggle('crt-on', prefs.crt);
  btnCrt.classList.toggle('active', prefs.crt);

  audio.setMuted(prefs.muted);
  btnMute.textContent = prefs.muted ? 'SFX Off' : 'SFX On';
  btnMute.classList.toggle('active', !prefs.muted);

  syncSeriesUI();
  syncTouchUI();

  const cap = prefs.cpu.charAt(0).toUpperCase() + prefs.cpu.slice(1);
  if (prefs.players === 'cvc') {
    p1KeysEl.innerHTML = `<span class="p-tag">P1 CPU</span><span>AI Red (${cap})</span>`;
    p2KeysEl.innerHTML = `<span class="p-tag">P2 CPU</span><span>AI Green (${cap})</span>`;
  } else if (prefs.players === 'cpu') {
    p1KeysEl.innerHTML = `
      <span class="p-tag">P1 RED</span>
      <span><kbd>&larr;</kbd><kbd>&rarr;</kbd> Move</span>
      <span><kbd>&uarr;</kbd> Jump</span>
      <span><kbd>&darr;</kbd> Crouch&middot;Grab&middot;Throw</span>
      <span><kbd>/</kbd> Grab&middot;Throw</span>
    `;
    p2KeysEl.innerHTML = `<span class="p-tag">P2 CPU</span><span>AI Opponent (${cap})</span>`;
  } else {
    p1KeysEl.innerHTML = `
      <span class="p-tag">P1 RED</span>
      <span><kbd>&larr;</kbd><kbd>&rarr;</kbd> Move</span>
      <span><kbd>&uarr;</kbd> Jump</span>
      <span><kbd>&darr;</kbd> Crouch&middot;Grab&middot;Throw</span>
      <span><kbd>/</kbd> Grab&middot;Throw</span>
    `;
    p2KeysEl.innerHTML = `
      <span class="p-tag">P2 GRN</span>
      <span><kbd>A</kbd><kbd>D</kbd> Move</span>
      <span><kbd>W</kbd> Jump</span>
      <span><kbd>S</kbd> Crouch&middot;Grab&middot;Throw</span>
      <span><kbd>F</kbd> Grab&middot;Throw</span>
    `;
  }
}

function initAttractMode() {
  uiScreen = 'title';
  overlayTitle.hidden = false;
  overlayPause.hidden = true;
  overlayVictory.hidden = true;
  btnPause.hidden = true;
  syncTouchUI();

  gameState = createGameState({ mode: prefs.mode, attract: true });
  if (gameState.mode.kickCoinsOnly) {
    spawnSpikey(gameState, { fromLeft: true });
    spawnTurtle(gameState, { x: 280, y: 172 - 14, vx: -42, vy: 0, kind: 'green' });
  } else {
    spawnTurtle(gameState, { fromLeft: true, kind: 'green' });
    spawnTurtle(gameState, { fromLeft: false, kind: 'red' });
    spawnCoin(gameState, { fromLeft: true });
  }
  attractBots = [createBotController('normal'), createBotController('normal')];
}

function startMatch() {
  audio.unlock();
  uiScreen = 'playing';
  overlayTitle.hidden = true;
  overlayPause.hidden = true;
  overlayVictory.hidden = true;
  btnPause.hidden = false;
  btnPause.textContent = 'Pause';

  const firstMatch = series.p1 === 0 && series.p2 === 0;
  gameState = createGameState({
    mode: prefs.mode,
    attract: false,
    countdown: true,
    showGoal: firstMatch,
  });

  cpuBot = createBotController(prefs.cpu);
  cpuBot2 = createBotController(prefs.cpu);
  audio.play('start');
  syncTouchUI();
}

function startRematchOrSeries() {
  if (seriesWinner() !== null) resetSeries();
  startMatch();
}

function setPaused(paused) {
  if (uiScreen !== 'playing' && uiScreen !== 'paused') return;
  uiScreen = paused ? 'paused' : 'playing';
  overlayPause.hidden = !paused;
  btnPause.textContent = paused ? 'Resume' : 'Pause';
  syncTouchUI();
}

function showVictory() {
  uiScreen = 'victory';
  overlayVictory.hidden = false;
  btnPause.hidden = true;
  syncTouchUI();

  const [p1, p2] = gameState.players;
  const p1Label = prefs.players === 'cvc' ? 'RED CPU' : 'P1';
  const p2Label = prefs.players === '2p' ? 'P2' : prefs.players === 'cvc' ? 'GRN CPU' : 'CPU';

  if (gameState.winnerId === 0) series.p1 += 1;
  else if (gameState.winnerId === 1) series.p2 += 1;
  syncSeriesUI();

  const champ = seriesWinner();
  victoryReason.textContent = gameState.winReason || 'MATCH COMPLETE';
  if (champ === 0) {
    victoryTitle.textContent = `${p1Label} TAKES THE SERIES!`;
    victoryTitle.style.color = '#f87171';
  } else if (champ === 1) {
    victoryTitle.textContent = `${p2Label} TAKES THE SERIES!`;
    victoryTitle.style.color = '#4ade80';
  } else if (gameState.winnerId === 0) {
    victoryTitle.textContent = prefs.players === 'cvc' ? 'RED CPU WINS!' : 'P1 RED WINS!';
    victoryTitle.style.color = '#f87171';
  } else if (gameState.winnerId === 1) {
    victoryTitle.textContent = prefs.players === 'cvc' ? 'GRN CPU WINS!' : `${p2Label} GREEN WINS!`;
    victoryTitle.style.color = '#4ade80';
  } else {
    victoryTitle.textContent = 'DRAW MATCH!';
    victoryTitle.style.color = '#facc15';
  }

  seriesScoreEl.textContent = `SERIES ${series.p1}–${series.p2} · FIRST TO ${SERIES_TARGET}`;
  btnRematch.textContent = champ === null ? 'NEXT MATCH' : 'NEW SERIES';

  const rows = [
    ['Coins', p1.coins, p2.coins],
    ['Shell KOs', p1.stats.kos, p2.stats.kos],
    ['Shells Kicked', p1.stats.shellsKicked, p2.stats.shellsKicked],
    ['Turtle Flips', p1.stats.flips, p2.stats.flips],
    ['Floor Bumps', p1.stats.bumps, p2.stats.bumps],
    ['Head Stomps', p1.stats.stomps, p2.stats.stomps],
  ];

  victoryStats.innerHTML = `
    <div class="stat-head p1">${prefs.players === 'cvc' ? 'RED CPU' : 'P1 RED'}</div>
    <div class="stat-head mid">STAT</div>
    <div class="stat-head p2">${p2Label} GRN</div>
    ${rows
      .map(([label, v1, v2]) => {
        const c1 = v1 > v2 ? 'stat-val lead' : 'stat-val';
        const c2 = v2 > v1 ? 'stat-val lead' : 'stat-val';
        return `<div class="${c1}">${v1}</div><div class="stat-lbl">${label}</div><div class="${c2}">${v2}</div>`;
      })
      .join('')}
  `;
}

// ==================== UI EVENTS ====================
document.querySelectorAll('#mode-grid .choice-card').forEach((btn) => {
  btn.addEventListener('click', () => {
    prefs.mode = btn.dataset.mode;
    savePrefs();
    resetSeries();
    syncPrefsUI();
    if (uiScreen === 'title') initAttractMode();
  });
});

document.querySelectorAll('#players-seg .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    prefs.players = btn.dataset.players;
    savePrefs();
    resetSeries();
    syncPrefsUI();
  });
});

document.querySelectorAll('#cpu-seg .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    prefs.cpu = btn.dataset.cpu;
    savePrefs();
    syncPrefsUI();
  });
});

document.getElementById('btn-start').addEventListener('click', startMatch);
document.getElementById('btn-rematch').addEventListener('click', startRematchOrSeries);
document.getElementById('btn-pause-restart').addEventListener('click', startMatch);
document.getElementById('btn-resume').addEventListener('click', () => setPaused(false));
document.getElementById('btn-pause-menu').addEventListener('click', () => {
  resetSeries();
  initAttractMode();
});
document.getElementById('btn-victory-menu').addEventListener('click', () => {
  resetSeries();
  initAttractMode();
});

btnPause.addEventListener('click', () => setPaused(uiScreen === 'playing'));
btnMenu.addEventListener('click', () => {
  resetSeries();
  initAttractMode();
});

document.getElementById('btn-touch').addEventListener('click', () => {
  forceTouch = !forceTouch;
  document.getElementById('btn-touch').classList.toggle('active', forceTouch);
  syncTouchUI();
});

touchControls.querySelectorAll('button').forEach((btn) => {
  const player = Number(btn.closest('[data-player]').dataset.player);
  const act = btn.dataset.act;
  const setHeld = (held) => {
    touchHeld[player][act] = held;
    btn.classList.toggle('held', held);
  };
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    btn.setPointerCapture(e.pointerId);
    setHeld(true);
  });
  btn.addEventListener('pointerup', () => setHeld(false));
  btn.addEventListener('pointercancel', () => setHeld(false));
  btn.addEventListener('lostpointercapture', () => setHeld(false));
});

btnCrt.addEventListener('click', () => {
  prefs.crt = !prefs.crt;
  savePrefs();
  syncPrefsUI();
});

btnMute.addEventListener('click', () => {
  prefs.muted = !prefs.muted;
  savePrefs();
  syncPrefsUI();
});

function openRules() {
  if (uiScreen === 'playing') setPaused(true);
  modalRules.showModal();
}

btnRules.addEventListener('click', openRules);
document.getElementById('btn-title-rules').addEventListener('click', openRules);
document.getElementById('btn-close-rules').addEventListener('click', () => modalRules.close());
document.getElementById('btn-rules-ok').addEventListener('click', () => modalRules.close());

window.addEventListener('keydown', (e) => {
  if (modalRules.open) return;

  if (GAME_KEYS.has(e.code)) {
    e.preventDefault();
  }

  keysDown.add(e.code);

  if (e.code === 'KeyM') {
    prefs.muted = !prefs.muted;
    savePrefs();
    syncPrefsUI();
    return;
  }

  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (uiScreen === 'playing') setPaused(true);
    else if (uiScreen === 'paused') setPaused(false);
    return;
  }

  if (uiScreen === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
    startMatch();
    return;
  }

  if (uiScreen === 'victory' && (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyR')) {
    startRematchOrSeries();
    return;
  }

  if (uiScreen === 'paused' && e.code === 'KeyR') {
    startMatch();
  }
});

window.addEventListener('keyup', (e) => {
  keysDown.delete(e.code);
});

window.addEventListener('blur', () => {
  keysDown.clear();
  if (uiScreen === 'playing') setPaused(true);
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && uiScreen === 'playing') {
    setPaused(true);
  }
});

// ==================== MAIN FIXED-TIMESTEP LOOP ====================
const FIXED_DT = 1 / 60;
let accumulator = 0;
let lastTs = 0;

function tick(ts) {
  if (!lastTs) lastTs = ts;
  const frameDt = Math.min((ts - lastTs) / 1000, 0.05);
  lastTs = ts;

  if (uiScreen === 'playing' || uiScreen === 'title') {
    accumulator += frameDt;
    while (accumulator >= FIXED_DT) {
      accumulator -= FIXED_DT;

      if (uiScreen === 'title') {
        const aiInputs = [
          attractBots[0](gameState, 0, FIXED_DT),
          attractBots[1](gameState, 1, FIXED_DT),
        ];
        stepGame(gameState, aiInputs, FIXED_DT);
        // Keep attract mode running endlessly
        if (gameState.phase === 'gameover') {
          initAttractMode();
        }
      } else if (uiScreen === 'playing') {
        const inputs = getHumanInputs();
        if (prefs.players === 'cvc') {
          inputs[0] = cpuBot(gameState, 0, FIXED_DT);
          inputs[1] = cpuBot2(gameState, 1, FIXED_DT);
        } else if (prefs.players === 'cpu') {
          inputs[1] = cpuBot(gameState, 1, FIXED_DT);
        }
        stepGame(gameState, inputs, FIXED_DT);
        audio.playEvents(gameState.events);

        if (gameState.phase === 'gameover') {
          showVictory();
          break;
        }
      }
    }
  }

  renderGame(ctx, gameState);
  requestAnimationFrame(tick);
}

syncPrefsUI();
initAttractMode();
requestAnimationFrame(tick);
