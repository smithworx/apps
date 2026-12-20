import {
  COLOR_NAME,
  INFO,
  TYPE_ORDER,
  applyMove,
  classicSetup,
  createGame,
  fortressSetup,
  isValidSetup,
  movesFor,
  other,
  setupSquare,
  shuffleSetup,
  sqName,
} from "./rules.js";
import { LEVELS, aiSetup, chooseMove } from "./ai.js";

const $ = (sel) => document.querySelector(sel);
const STORE_GAME = "stratagem:game:v1";
const STORE_PREFS = "stratagem:prefs:v1";

const app = {
  mode: "ai", // 'ai' | 'hot'
  level: "normal",
  human: "w", // human color in 'ai' mode
  phase: "menu", // 'menu' | 'setup' | 'play' | 'over'
  setupFor: "w",
  setups: { w: classicSetup(), b: classicSetup() },
  game: null,
  viewer: "w", // whose side is at the bottom (and visible)
  sel: null, // selected square (play) or setup index (setup)
  thinking: false,
  handoff: false, // hot seat: mover is looking at the result, waiting to hand over
  revealAll: false,
  lastEvent: null,
  lastEventAt: 0,
  hints: true,
  token: 0,
};

const els = {
  board: $("#board"),
  boardNote: $("#board-note"),
  pill: $("#status-pill"),
  text: $("#status-text"),
  actions: $("#status-actions"),
  you: $("#you-badge"),
  setupPanel: $("#setup-panel"),
  playPanel: $("#play-panel"),
  battleCard: $("#battle-card"),
  battleArt: $("#battle-art"),
  battleText: $("#battle-text"),
  trayOwn: $("#tray-own"),
  trayEnemy: $("#tray-enemy"),
  log: $("#log"),
  hints: $("#opt-hints"),
  menu: $("#menu"),
  rules: $("#rules"),
  result: $("#result"),
  curtain: $("#curtain"),
};

// ---------------------------------------------------------------------------
// Persistence

function loadPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem(STORE_PREFS) || "{}");
    if (p.mode === "ai" || p.mode === "hot") app.mode = p.mode;
    if (LEVELS[p.level]) app.level = p.level;
    if (p.human === "w" || p.human === "b") app.human = p.human;
    if (typeof p.hints === "boolean") app.hints = p.hints;
  } catch {
    /* ignore */
  }
}

function savePrefs() {
  try {
    localStorage.setItem(
      STORE_PREFS,
      JSON.stringify({ mode: app.mode, level: app.level, human: app.human, hints: app.hints })
    );
  } catch {
    /* ignore */
  }
}

function saveGame() {
  try {
    if (app.phase === "play" && app.game && !app.game.winner) {
      localStorage.setItem(
        STORE_GAME,
        JSON.stringify({ mode: app.mode, level: app.level, human: app.human, game: app.game })
      );
    } else {
      localStorage.removeItem(STORE_GAME);
    }
  } catch {
    /* ignore */
  }
}

function readSavedGame() {
  try {
    const raw = localStorage.getItem(STORE_GAME);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s.game || !Array.isArray(s.game.board) || s.game.winner) return null;
    return s;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Helpers

const humanColors = () => (app.mode === "ai" ? [app.human] : ["w", "b"]);
const aiColor = () => (app.mode === "ai" ? other(app.human) : null);

function glyphOf(t) {
  return INFO[t].glyph;
}

function pieceHTML(p, { viewer, hints = false, reveal = false, extra = "" } = {}) {
  const own = p.c === viewer;
  const show = own || p.rev || reveal;
  const classes = ["piece", p.c];
  if (!show) classes.push("hidden");
  if (show && p.t === "M") classes.push("mine");
  if (extra) classes.push(extra);
  let inner;
  let title;
  if (show) {
    const rank = INFO[p.t].rank;
    inner = `<i class="glyph">${glyphOf(p.t)}</i>${rank ? `<b class="rank">${rank}</b>` : ""}`;
    title = `${COLOR_NAME[p.c]} ${INFO[p.t].name}${p.rev && !own ? " (revealed)" : ""}`;
  } else {
    inner = `<i class="glyph">?</i>`;
    title = `${COLOR_NAME[p.c]} piece (hidden)`;
    if (p.cand && p.cand.length < TYPE_ORDER.length) {
      const names = p.cand.map((t) => INFO[t].name).join(", ");
      title += `: could be ${names}`;
      if (hints && p.cand.length <= 5) {
        inner += `<u class="hints">${p.cand.map(glyphOf).join("")}</u>`;
      }
    }
  }
  return { html: `<span class="${classes.join(" ")}" title="${title}">${inner}</span>`, title };
}

// ---------------------------------------------------------------------------
// Rendering

function displayBoard() {
  // Returns an array of 64 "pseudo pieces" to render and the zone squares (setup).
  if (app.phase === "setup") {
    const board = Array(64).fill(null);
    const me = app.setupFor;
    const foe = other(me);
    app.setups[me].forEach((t, i) => {
      board[setupSquare(me, i)] = { c: me, t, rev: true, cand: [TYPE_ORDER[0]] };
    });
    for (let i = 0; i < 16; i++) {
      board[setupSquare(foe, i)] = { c: foe, t: "P", rev: false, cand: [...TYPE_ORDER] };
    }
    return board;
  }
  if (app.game) return app.game.board;
  // Menu backdrop: show two classic armies, one hidden.
  const board = Array(64).fill(null);
  classicSetup().forEach((t, i) => {
    board[setupSquare("w", i)] = { c: "w", t, rev: true, cand: [t] };
    board[setupSquare("b", i)] = { c: "b", t, rev: false, cand: [...TYPE_ORDER] };
  });
  return board;
}

function render() {
  document.body.dataset.phase = app.phase;
  renderBoard();
  renderPanel();
}

function renderBoard() {
  const board = displayBoard();
  const viewer = app.viewer;
  const game = app.game;
  const playing = app.phase === "play" && game && !game.winner;
  const canAct = playing && !app.thinking && !app.handoff && humanColors().includes(game.turn) && game.turn === viewer;

  let moveMap = new Map();
  if (canAct && app.sel != null) {
    for (const m of movesFor(game, app.sel)) moveMap.set(m.to, m.capture);
  }
  const lastSquares = new Set();
  const clash = new Set();
  if (app.lastEvent && app.phase !== "setup") {
    lastSquares.add(app.lastEvent.from);
    lastSquares.add(app.lastEvent.to);
    if (app.lastEvent.capture && Date.now() - app.lastEventAt < 700) clash.add(app.lastEvent.to);
  }
  const zone = new Set();
  if (app.phase === "setup") for (let i = 0; i < 16; i++) zone.add(setupSquare(app.setupFor, i));

  const rows = viewer === "w" ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const cols = viewer === "w" ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  let html = "";
  rows.forEach((r, ri) => {
    cols.forEach((f, ci) => {
      const s = r * 8 + f;
      const p = board[s];
      const dark = (r + f) % 2 === 0;
      const cls = ["cell", dark ? "dark" : "light"];
      let clickable = false;
      let clashStyle = "";
      if (app.phase === "setup") {
        if (zone.has(s)) {
          cls.push("zone");
          clickable = true;
        }
        const idx = setupIndexOf(s);
        if (idx != null && app.sel === idx) cls.push("sel");
      } else if (playing) {
        if (lastSquares.has(s)) cls.push("last");
        if (clash.has(s)) {
          cls.push("clash");
          clashStyle = ` style="--d:-${Date.now() - app.lastEventAt}ms"`;
        }
        if (canAct) {
          if (app.sel === s) cls.push("sel");
          if (moveMap.has(s)) {
            cls.push(moveMap.get(s) ? "cap" : "move");
            clickable = true;
          }
          if (p && p.c === viewer) clickable = true;
        }
      } else if (lastSquares.has(s)) {
        cls.push("last");
      }
      if (clickable) cls.push("clickable");
      const coordR = ci === 0 ? `<span class="coord r">${r + 1}</span>` : "";
      const coordF = ri === 7 ? `<span class="coord f">${"abcdefgh"[f]}</span>` : "";
      let piece = "";
      let label = sqName(s);
      if (p) {
        const ph = pieceHTML(p, { viewer, hints: app.hints, reveal: app.revealAll });
        piece = ph.html;
        label += `, ${ph.title}`;
      }
      html += `<button type="button" class="${cls.join(" ")}"${clashStyle} data-sq="${s}" role="gridcell" aria-label="${label}"${
        clickable ? "" : ' tabindex="-1"'
      }>${coordR}${coordF}${piece}</button>`;
    });
  });
  els.board.innerHTML = html;
}

function setupIndexOf(s) {
  for (let i = 0; i < 16; i++) if (setupSquare(app.setupFor, i) === s) return i;
  return null;
}

function setStatus(pill, text, tone = "") {
  els.pill.textContent = pill;
  els.pill.dataset.tone = tone;
  els.text.textContent = text;
}

function renderPanel() {
  const { phase, game } = app;
  els.setupPanel.hidden = phase !== "setup";
  els.playPanel.hidden = !(phase === "play" || phase === "over");
  els.battleCard.hidden = !(app.lastEvent && (phase === "play" || phase === "over"));
  els.actions.innerHTML = "";
  els.boardNote.textContent = "";
  $("#btn-resign").hidden = phase !== "play";

  if (phase === "menu") {
    setStatus("Welcome", "Choose a game to begin.");
    els.you.textContent = "";
    return;
  }

  els.you.textContent =
    app.mode === "ai"
      ? `You: ${COLOR_NAME[app.human]} \u00b7 ${LEVELS[app.level].label}`
      : "Pass & play";

  if (phase === "setup") {
    const who = app.mode === "hot" ? `${COLOR_NAME[app.setupFor]}, arrange your army` : "Arrange your army";
    setStatus("Setup", `${who}. Swap pieces on your two home ranks, then press Ready.`);
    els.boardNote.textContent = "Highlighted squares are your home ranks. Your opponent will only see face-down tokens.";
    return;
  }

  // play / over
  els.hints.checked = app.hints;
  renderBattle();
  renderTrays();
  renderLog();

  if (game.winner) {
    const winner = game.winner;
    if (winner === "draw") setStatus("Draw", game.reason, "wait");
    else if (app.mode === "ai") {
      setStatus(winner === app.human ? "Victory" : "Defeat", `${game.reason}. ${COLOR_NAME[winner]} wins.`,
        winner === app.human ? "win" : "lose");
    } else {
      setStatus("Game over", `${game.reason}. ${COLOR_NAME[winner]} wins.`, "win");
    }
    els.boardNote.textContent = app.revealAll ? "Final position, all pieces revealed." : "";
    return;
  }

  if (app.thinking) {
    setStatus("Thinking", "The computer is plotting\u2026", "wait");
    return;
  }

  if (app.handoff) {
    const next = game.turn;
    setStatus("Your move is done", "Check the result below, then hand the device over.");
    const btn = document.createElement("button");
    btn.className = "btn primary wide";
    btn.type = "button";
    btn.textContent = `Hand over to ${COLOR_NAME[next]}`;
    btn.addEventListener("click", () => startHandoff(next));
    els.actions.append(btn);
    return;
  }

  const mine = app.mode === "hot" ? game.turn : app.human;
  if (game.turn === mine) {
    setStatus(
      "Your move",
      app.mode === "hot"
        ? `${COLOR_NAME[game.turn]} to move. Tap a piece, then a highlighted square.`
        : "Tap one of your pieces, then a highlighted square. Red rings are attacks."
    );
    if (app.sel == null) els.boardNote.textContent = "Attacking a face-down token reveals both pieces.";
  } else {
    setStatus("Waiting", `${COLOR_NAME[game.turn]} to move.`, "wait");
  }
}

function miniPiece(pc, extra = "") {
  const ph = pieceHTML({ c: pc.c, t: pc.t, rev: true, cand: [pc.t] }, { viewer: pc.c, extra });
  return `<div class="mini">${ph.html}</div>`;
}

function renderBattle() {
  const e = app.lastEvent;
  if (!e) return;
  els.battleCard.dataset.outcome = e.outcome || "move";
  if (e.capture) {
    const attExtra = e.outcome === "att" || e.outcome === "flag" ? "survivor" : "fallen";
    const defExtra = e.outcome === "def" ? "survivor" : "fallen";
    els.battleArt.innerHTML = `${miniPiece(e.att, attExtra)}<span class="vs">\u2694</span>${miniPiece(e.def, defExtra)}`;
  } else if (e.promoted) {
    els.battleArt.innerHTML = miniPiece({ c: e.color, t: "Q" }, "survivor");
  } else {
    els.battleArt.innerHTML = "";
  }
  els.battleText.textContent = e.text;
}

function renderTrays() {
  const game = app.game;
  const viewer = app.mode === "ai" ? app.human : app.viewer;
  const chip = (p) => `<span class="chip ${p.c}" title="${INFO[p.t].name}">${glyphOf(p.t)}</span>`;
  els.trayOwn.innerHTML = game.dead[viewer].map(chip).join("");
  els.trayEnemy.innerHTML = game.dead[other(viewer)].map(chip).join("");
}

function renderLog() {
  const log = app.game.log;
  els.log.innerHTML = [...log]
    .reverse()
    .map((e) => `<li class="${e.capture ? "battle" : ""}"><b>${e.n}</b><span>${e.text}</span></li>`)
    .join("");
}

// ---------------------------------------------------------------------------
// Flow

function newGame() {
  app.token++;
  app.phase = "setup";
  app.game = null;
  app.lastEvent = null;
  app.sel = null;
  app.thinking = false;
  app.handoff = false;
  app.revealAll = false;
  app.setupFor = app.mode === "ai" ? app.human : "w";
  app.setups = { w: classicSetup(), b: classicSetup() };
  app.viewer = app.setupFor;
  saveGame();
  render();
}

function confirmSetup() {
  app.sel = null;
  if (app.mode === "ai") {
    app.setups[aiColor()] = aiSetup();
    startPlay();
    return;
  }
  if (app.setupFor === "w") {
    app.setupFor = "b";
    app.viewer = "b";
    showCurtain({
      eyebrow: "Pass the device",
      title: "Black's turn to arrange",
      body: "White's army is hidden. Hand the device to Black, then continue.",
      button: "I'm Black, show my setup",
      onGo: () => render(),
    });
    render();
    return;
  }
  startPlay();
}

function startPlay() {
  app.game = createGame(app.setups.w, app.setups.b);
  app.phase = "play";
  app.lastEvent = null;
  app.sel = null;
  app.handoff = false;
  app.revealAll = false;
  app.viewer = app.mode === "ai" ? app.human : "w";
  saveGame();
  if (app.mode === "hot") {
    showCurtain({
      eyebrow: "Armies ready",
      title: "White moves first",
      body: "Hand the device to White. Black, look away!",
      button: "I'm White, start",
      onGo: () => render(),
    });
    render();
    return;
  }
  render();
  maybeAiTurn();
}

function startHandoff(next) {
  const last = app.lastEvent;
  app.handoff = false;
  showCurtain({
    eyebrow: "Pass the device",
    title: `${COLOR_NAME[next]} to move`,
    body: last ? `Last move: ${last.text}.` : "",
    button: `I'm ${COLOR_NAME[next]}, show my board`,
    onGo: () => {
      app.viewer = next;
      app.sel = null;
      render();
    },
  });
  // Keep the previous board hidden behind the curtain by switching the viewer now.
  app.viewer = next;
  app.sel = null;
  render();
}

function onMoved(event) {
  app.lastEvent = event;
  app.lastEventAt = Date.now();
  app.sel = null;
  saveGame();
  const game = app.game;
  if (game.winner) {
    finishGame();
    return;
  }
  if (app.mode === "hot") {
    app.handoff = true;
    render();
    return;
  }
  render();
  maybeAiTurn();
}

function maybeAiTurn() {
  const game = app.game;
  if (!game || game.winner || app.mode !== "ai" || game.turn !== aiColor()) return;
  app.thinking = true;
  render();
  const token = ++app.token;
  const delay = 650 + Math.random() * 500;
  setTimeout(() => {
    if (token !== app.token || !app.game || app.game.winner) return;
    const move = chooseMove(app.game, aiColor(), app.level);
    app.thinking = false;
    if (!move) {
      // Should not happen: no legal moves is handled when the previous move is applied.
      render();
      return;
    }
    const event = applyMove(app.game, move);
    onMoved(event);
  }, delay);
}

function finishGame() {
  const game = app.game;
  app.phase = "over";
  app.thinking = false;
  app.handoff = false;
  app.revealAll = true;
  saveGame();
  render();
  const w = game.winner;
  let title;
  let eyebrow = "Game over";
  if (w === "draw") title = "Draw";
  else if (app.mode === "ai") title = w === app.human ? "Victory!" : "Defeat";
  else title = `${COLOR_NAME[w]} wins!`;
  if (w !== "draw" && app.mode === "ai") eyebrow = w === app.human ? "You found their King" : "Your King fell";
  $("#result-eyebrow").textContent = eyebrow;
  $("#result-title").textContent = title;
  $("#result-text").textContent = `${game.reason}${w === "draw" ? "." : `. ${COLOR_NAME[w]} wins after ${Math.ceil(game.ply / 2)} moves.`} All pieces are now revealed.`;
  closeCurtain();
  setTimeout(() => {
    if (!els.result.open) els.result.showModal();
  }, 700);
}

function resign() {
  if (!app.game || app.game.winner) return;
  const loser = app.mode === "ai" ? app.human : app.game.turn;
  app.game.winner = other(loser);
  app.game.reason = `${COLOR_NAME[loser]} resigned`;
  finishGame();
}

// ---------------------------------------------------------------------------
// Curtain (pass-and-play)

let curtainCb = null;
function showCurtain({ eyebrow, title, body, button, onGo }) {
  $("#curtain-eyebrow").textContent = eyebrow;
  $("#curtain-title").textContent = title;
  $("#curtain-body").textContent = body;
  $("#curtain-go").textContent = button;
  curtainCb = onGo;
  els.curtain.hidden = false;
  $("#curtain-go").focus();
}

function closeCurtain() {
  els.curtain.hidden = true;
  curtainCb = null;
}

// ---------------------------------------------------------------------------
// Input

els.board.addEventListener("click", (ev) => {
  const cell = ev.target.closest(".cell");
  if (!cell) return;
  const s = Number(cell.dataset.sq);

  if (app.phase === "setup") {
    const idx = setupIndexOf(s);
    if (idx == null) return;
    if (app.sel == null) app.sel = idx;
    else if (app.sel === idx) app.sel = null;
    else {
      const next = [...app.setups[app.setupFor]];
      [next[app.sel], next[idx]] = [next[idx], next[app.sel]];
      if (!isValidSetup(next)) {
        els.boardNote.textContent = "Your King has to start on your home rank (the back row).";
        app.sel = null;
      } else {
        app.setups[app.setupFor] = next;
        app.sel = null;
        els.boardNote.textContent = "";
      }
    }
    renderBoard();
    return;
  }

  const game = app.game;
  if (app.phase !== "play" || !game || game.winner || app.thinking || app.handoff) return;
  if (!humanColors().includes(game.turn) || game.turn !== app.viewer) return;

  const piece = game.board[s];
  if (app.sel != null) {
    const legal = movesFor(game, app.sel).find((m) => m.to === s);
    if (legal) {
      const event = applyMove(game, legal);
      onMoved(event);
      return;
    }
  }
  if (piece && piece.c === game.turn) {
    app.sel = app.sel === s ? null : s;
    // Mines can't move: still allow selecting to inspect, but nothing is highlighted.
  } else {
    app.sel = null;
  }
  renderBoard();
  renderPanel();
});

document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape" && app.sel != null && els.menu.open === false && !els.rules.open) {
    app.sel = null;
    renderBoard();
  }
});

function setSetup(arr) {
  app.setups[app.setupFor] = arr;
  app.sel = null;
  renderBoard();
}

$("#setup-shuffle").addEventListener("click", () => setSetup(shuffleSetup()));
$("#setup-classic").addEventListener("click", () => setSetup(classicSetup()));
$("#setup-fortress").addEventListener("click", () => setSetup(fortressSetup()));
$("#setup-ready").addEventListener("click", confirmSetup);
$("#btn-resign").addEventListener("click", () => {
  if (confirm("Resign this game?")) resign();
});

els.hints.addEventListener("change", () => {
  app.hints = els.hints.checked;
  savePrefs();
  renderBoard();
});

$("#curtain-go").addEventListener("click", () => {
  const cb = curtainCb;
  closeCurtain();
  if (cb) cb();
});

// Menu / dialogs
function syncMenuForm() {
  const form = $("#menu-form");
  form.elements.mode.value = app.mode;
  form.elements.level.value = app.level;
  form.elements.side.value = app.human;
  const ai = app.mode === "ai";
  $("#ai-options").hidden = !ai;
  $("#side-options").hidden = !ai;
  const saved = readSavedGame();
  $("#menu-resume").hidden = !saved;
}

function openMenu() {
  syncMenuForm();
  if (!els.menu.open) els.menu.showModal();
}

$("#menu-form").addEventListener("change", () => {
  const f = $("#menu-form").elements;
  app.mode = f.mode.value;
  app.level = f.level.value;
  app.human = f.side.value;
  const ai = app.mode === "ai";
  $("#ai-options").hidden = !ai;
  $("#side-options").hidden = !ai;
  savePrefs();
});

$("#menu-start").addEventListener("click", () => {
  els.menu.close();
  newGame();
});

$("#menu-resume").addEventListener("click", () => {
  const s = readSavedGame();
  if (!s) return;
  els.menu.close();
  app.token++;
  app.mode = s.mode;
  app.level = s.level;
  app.human = s.human;
  app.game = s.game;
  app.phase = "play";
  app.sel = null;
  app.thinking = false;
  app.handoff = false;
  app.revealAll = false;
  const log = s.game.log;
  app.lastEvent = log.length ? log[log.length - 1] : null;
  app.viewer = app.mode === "ai" ? app.human : s.game.turn;
  if (app.mode === "hot") {
    showCurtain({
      eyebrow: "Game resumed",
      title: `${COLOR_NAME[s.game.turn]} to move`,
      body: "Hand the device to the player whose turn it is.",
      button: `I'm ${COLOR_NAME[s.game.turn]}, show my board`,
      onGo: () => render(),
    });
  }
  render();
  maybeAiTurn();
});

$("#menu-rules").addEventListener("click", () => els.rules.showModal());
$("#btn-rules").addEventListener("click", () => els.rules.showModal());
$("#rules-close").addEventListener("click", () => els.rules.close());
$("#btn-menu").addEventListener("click", openMenu);

$("#result-again").addEventListener("click", () => {
  els.result.close();
  openMenu();
});
$("#result-view").addEventListener("click", () => els.result.close());

// Close dialogs when clicking the backdrop.
for (const d of [els.menu, els.rules, els.result]) {
  d.addEventListener("click", (ev) => {
    if (ev.target === d) d.close();
  });
}

// ---------------------------------------------------------------------------
// Boot

loadPrefs();
render();
openMenu();
