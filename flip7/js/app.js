/* Flip 7 — Main UI controller (Classic + With a Vengeance). */

import {
  ACTIONS,
  CARD_KINDS,
  DEFAULT_TARGET_SCORE,
  EDITIONS,
  FLIP7_TARGET,
  SPECIALS,
  canStay,
  chooseCard,
  chooseTarget,
  clearSwapFirstPick,
  computeRoundScore,
  createGame,
  getDeckBreakdown,
  getHitOdds,
  hasSpecial,
  playerHit,
  playerStay,
  startNextRound,
  stepDeal,
  stepFlip3,
} from "./rules.js";
import { decideActionTarget, decideCardChoice, decideTurnAction } from "./ai.js";
import * as SFX from "./audio.js";
import * as FX from "./fx.js";

const PREFS_KEY = "flip7_prefs_v1";
const SAVE_KEY = "flip7_save_v1";
const MAX_PLAYERS = 12;

const BOT_NAMES = ["Maya", "Leo", "June", "Sam", "Nora", "Owen", "Tessa", "Eli", "Ruby", "Cole", "Zoe", "Finn"];
const BOT_STYLES = ["cautious", "balanced", "bold"];
const STYLE_LABELS = { cautious: "Cautious", balanced: "Balanced", bold: "Bold" };

const PRESETS = {
  solo: [
    { name: "You", isBot: false, botStyle: "balanced" },
    { name: "Maya", isBot: true, botStyle: "balanced" },
    { name: "Leo", isBot: true, botStyle: "bold" },
    { name: "June", isBot: true, botStyle: "cautious" },
  ],
  duel: [
    { name: "Player 1", isBot: false, botStyle: "balanced" },
    { name: "Player 2", isBot: false, botStyle: "balanced" },
  ],
  family: [
    { name: "Player 1", isBot: false, botStyle: "balanced" },
    { name: "Player 2", isBot: false, botStyle: "balanced" },
    { name: "Player 3", isBot: false, botStyle: "balanced" },
    { name: "Player 4", isBot: false, botStyle: "balanced" },
  ],
  party: [
    { name: "You", isBot: false, botStyle: "balanced" },
    { name: "Player 2", isBot: false, botStyle: "balanced" },
    { name: "Player 3", isBot: false, botStyle: "balanced" },
    { name: "Maya", isBot: true, botStyle: "balanced" },
    { name: "Leo", isBot: true, botStyle: "bold" },
    { name: "June", isBot: true, botStyle: "cautious" },
  ],
};

// ==================== DOM REFS ====================

const $ = (id) => document.getElementById(id);

const els = {
  screenSetup: $("screen-setup"),
  screenPlay: $("screen-play"),
  heroFan: $("hero-fan"),
  brandSub: $("brand-sub"),
  resumeBanner: $("resume-banner"),
  resumeMeta: $("resume-meta"),
  btnResume: $("btn-resume"),
  btnDiscardSave: $("btn-discard-save"),

  editionGrid: $("edition-grid"),
  setupPlayerCount: $("setup-player-count"),
  setupPlayers: $("setup-players"),
  btnAddHuman: $("btn-add-human"),
  btnAddBot: $("btn-add-bot"),
  btnShuffleOrder: $("btn-shuffle-order"),
  segTarget: $("seg-target"),
  segSpeed: $("seg-speed"),
  optOdds: $("opt-odds"),
  optSound: $("opt-sound"),
  btnStart: $("btn-start"),
  btnSetupRules: $("btn-setup-rules"),

  metaEdition: $("meta-edition"),
  metaRound: $("meta-round"),
  metaTarget: $("meta-target"),
  btnDeck: $("btn-deck"),
  deckCount: $("deck-count"),
  discardCount: $("discard-count"),
  btnLog: $("btn-log"),
  btnRules: $("btn-rules"),
  btnMute: $("btn-mute"),
  btnMenu: $("btn-menu"),

  stageCard: $("stage-card"),
  stageEyebrow: $("stage-eyebrow"),
  stageMessage: $("stage-message"),
  stageSub: $("stage-sub"),
  playersGrid: $("players-grid"),
  actionDock: $("action-dock"),

  modalRules: $("modal-rules"),
  modalDeck: $("modal-deck"),
  deckModalContent: $("deck-modal-content"),
  modalLog: $("modal-log"),
  logList: $("log-list"),
  modalRound: $("modal-round"),
  roundModalEyebrow: $("round-modal-eyebrow"),
  roundModalTitle: $("round-modal-title"),
  roundModalSub: $("round-modal-sub"),
  roundTable: $("round-table"),
  btnInspectRound: $("btn-inspect-round"),
  btnNextRound: $("btn-next-round"),

  modalVictory: $("modal-victory"),
  victoryTitle: $("victory-title"),
  victorySub: $("victory-sub"),
  victoryTable: $("victory-table"),
  victoryStats: $("victory-stats"),
  btnVictoryInspect: $("btn-victory-inspect"),
  btnPlayAgain: $("btn-play-again"),
  btnVictorySetup: $("btn-victory-setup"),
};

// ==================== STATE ====================

let prefs = loadPrefs();
let game = null;
let pendingTimer = null;
let lastRenderedEventId = 0;
let lastRenderedCardId = null;
let roundModalShownForRound = 0;
let victoryModalShown = false;

function defaultPrefs() {
  return {
    edition: EDITIONS.CLASSIC,
    players: PRESETS.solo.map((p) => ({ ...p })),
    targetScore: DEFAULT_TARGET_SCORE,
    speed: "normal",
    showOdds: true,
    sound: true,
  };
}

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return defaultPrefs();
    const parsed = JSON.parse(raw);
    const base = defaultPrefs();
    const players =
      Array.isArray(parsed.players) && parsed.players.length >= 2
        ? parsed.players.slice(0, MAX_PLAYERS).map((p, i) => ({
            name: String(p.name || `Player ${i + 1}`).slice(0, 18),
            isBot: Boolean(p.isBot),
            botStyle: BOT_STYLES.includes(p.botStyle) ? p.botStyle : "balanced",
          }))
        : base.players;
    return {
      edition: parsed.edition === EDITIONS.VENGEANCE ? EDITIONS.VENGEANCE : EDITIONS.CLASSIC,
      players,
      targetScore: [100, 200, 300].includes(Number(parsed.targetScore))
        ? Number(parsed.targetScore)
        : base.targetScore,
      speed: parsed.speed === "fast" ? "fast" : "normal",
      showOdds: parsed.showOdds !== false,
      sound: parsed.sound !== false,
    };
  } catch {
    return defaultPrefs();
  }
}

function savePrefs() {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {}
}

function loadSavedGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.players) || parsed.players.length < 2) return null;
    if (parsed.phase === "game-over") return null;
    if (!parsed.edition) parsed.edition = EDITIONS.CLASSIC;
    if (!Array.isArray(parsed.pendingForceStay)) parsed.pendingForceStay = [];
    return parsed;
  } catch {
    return null;
  }
}

function persistGame() {
  if (!game) return;
  try {
    if (game.phase === "game-over") {
      localStorage.removeItem(SAVE_KEY);
    } else {
      localStorage.setItem(SAVE_KEY, JSON.stringify(game));
    }
  } catch {}
}

function clearSavedGame() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {}
}

function clearPendingTimer() {
  if (pendingTimer !== null) {
    clearTimeout(pendingTimer);
    pendingTimer = null;
  }
}

function timings() {
  if (prefs.speed === "fast") {
    return { deal: 110, botTurn: 280, botTarget: 320, botFlip3: 320, roundModal: 450 };
  }
  return { deal: 240, botTurn: 720, botTarget: 780, botFlip3: 780, roundModal: 720 };
}

// ==================== UTILITIES ====================

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderCardHtml(card, extraClass = "", dataAttrs = "") {
  if (!card) {
    return `<div class="card-back"><span>FLIP 7</span></div>`;
  }
  if (card.kind === CARD_KINDS.NUMBER) {
    const copies = card.value === 0 ? 1 : card.value;
    let specialCls = "";
    let subText = `×${copies}`;
    let corner = String(card.value);
    if (card.special === SPECIALS.THE_ZERO) {
      specialCls = "special-the-zero";
      subText = "ZERO!";
      corner = "☠";
    } else if (card.special === SPECIALS.UNLUCKY_7) {
      specialCls = "special-unlucky-7";
      subText = "WIPE";
      corner = "⚡7";
    } else if (card.special === SPECIALS.LUCKY_13) {
      specialCls = "special-lucky-13";
      subText = "LUCKY";
      corner = "★13";
    }
    return `
      <div class="fcard fcard-num num-${card.value} ${specialCls} ${extraClass}" ${dataAttrs}>
        <span class="fcard-corner">${corner}</span>
        <span class="fcard-main">${card.value}</span>
        <span class="fcard-sub">${subText}</span>
      </div>
    `;
  }
  if (card.kind === CARD_KINDS.MODIFIER) {
    const cls = card.isMultiplier
      ? "mod-x2"
      : card.isDivider
        ? "mod-div2"
        : card.isNegative
          ? "mod-neg"
          : "";
    return `
      <div class="fcard fcard-mod ${cls} ${extraClass}" ${dataAttrs}>
        <span class="fcard-corner">${escapeHtml(card.label)}</span>
        <span class="fcard-main">${escapeHtml(card.label)}</span>
      </div>
    `;
  }
  // Action card
  const iconMap = {
    [ACTIONS.FREEZE]: "❄",
    [ACTIONS.FLIP3]: "⚡",
    [ACTIONS.SECOND_CHANCE]: "♥",
    [ACTIONS.JUST_ONE_MORE]: "+1",
    [ACTIONS.FLIP4]: "⚡4",
    [ACTIONS.SWAP]: "⇄",
    [ACTIONS.STEAL]: "✋",
    [ACTIONS.DISCARD]: "✕",
  };
  const labelMap = {
    [ACTIONS.FREEZE]: "FREEZE",
    [ACTIONS.FLIP3]: "FLIP THREE",
    [ACTIONS.SECOND_CHANCE]: "SECOND CHANCE",
    [ACTIONS.JUST_ONE_MORE]: "JUST 1 MORE",
    [ACTIONS.FLIP4]: "FLIP FOUR!",
    [ACTIONS.SWAP]: "SWAP",
    [ACTIONS.STEAL]: "STEAL",
    [ACTIONS.DISCARD]: "DISCARD",
  };
  return `
    <div class="fcard fcard-action action-${card.action} ${extraClass}" ${dataAttrs}>
      <span class="fcard-corner">${iconMap[card.action] || "★"}</span>
      <span class="fcard-main">${labelMap[card.action] || escapeHtml(card.label)}</span>
    </div>
  `;
}

function formatBreakdown(b) {
  if (b.zeroed) return "The Zero (0 pts)";
  if (b.total === 0 && b.numberSum === 0 && b.bonusSum === 0) return "0 pts";
  const parts = [];
  if (b.hasX2) parts.push(`${b.numberSum} × 2`);
  else if (b.hasDiv2) parts.push(`${b.numberSum} ÷ 2`);
  else if (b.numberSum > 0) parts.push(`${b.numberSum}`);
  if (b.bonusSum > 0) parts.push(`+${b.bonusSum}`);
  else if (b.bonusSum < 0) parts.push(`−${Math.abs(b.bonusSum)}`);
  if (b.flip7Bonus > 0) parts.push(`+${b.flip7Bonus} Flip 7`);
  return parts.length ? parts.join(" ") : "0";
}

function triggerEffectsForEvent(evt) {
  if (!evt || evt.id === lastRenderedEventId) return;
  lastRenderedEventId = evt.id;

  switch (evt.type) {
    case "number": {
      const count = game?.players[evt.playerIndex]?.numbers.length || 1;
      SFX.playNumber(count);
      break;
    }
    case "special-lucky-13":
      SFX.playLucky13();
      break;
    case "special-the-zero":
      SFX.playVengeancePenalty();
      break;
    case "unlucky-7":
      SFX.playUnlucky7();
      FX.burstBust();
      break;
    case "modifier":
      SFX.playModifier();
      break;
    case "vengeance-modifier":
      SFX.playVengeancePenalty();
      break;
    case "stay":
      SFX.playStay();
      break;
    case "freeze":
      SFX.playFreeze();
      FX.burstFreeze();
      break;
    case "flip3-start":
    case "flip4-start":
    case "just-one-more-start":
      SFX.playFlip3();
      break;
    case "swap":
    case "steal":
    case "discard":
      SFX.playSwapSteal();
      break;
    case "second-chance-keep":
    case "second-chance-gifted":
    case "second-chance-save":
      SFX.playSecondChance();
      break;
    case "bust":
      SFX.playBust();
      FX.burstBust();
      break;
    case "flip7":
      SFX.playFlip7();
      FX.burstFlip7();
      break;
    case "choose-target":
    case "choose-card":
    case "action-queued":
      SFX.playDeal();
      break;
    default:
      break;
  }
}

// ==================== SETUP SCREEN ====================

function showScreen(name) {
  document.body.dataset.screen = name;
  els.screenSetup.hidden = name !== "setup";
  els.screenPlay.hidden = name !== "play";
  syncBodyEdition();
}

function syncBodyEdition() {
  const ed = document.body.dataset.screen === "play" && game ? game.edition : prefs.edition;
  document.body.dataset.edition = ed || EDITIONS.CLASSIC;
}

function renderHeroFan() {
  if (prefs.edition === EDITIONS.VENGEANCE) {
    els.heroFan.innerHTML = `
      <div class="fcard fcard-action action-swap"><span class="fcard-corner">⇄</span><span class="fcard-main">SWAP</span></div>
      <div class="fcard fcard-mod mod-div2"><span class="fcard-corner">÷2</span><span class="fcard-main">÷2</span></div>
      <div class="fcard fcard-num num-13 special-lucky-13"><span class="fcard-corner">★13</span><span class="fcard-main">13</span><span class="fcard-sub">LUCKY</span></div>
      <div class="fcard fcard-action action-flip4"><span class="fcard-corner">⚡4</span><span class="fcard-main">FLIP 4</span></div>
      <div class="fcard fcard-num num-7 special-unlucky-7"><span class="fcard-corner">⚡7</span><span class="fcard-main">7</span><span class="fcard-sub">WIPE</span></div>
    `;
    els.brandSub.textContent =
      "With a Vengeance: 108-card take-that edition. Special 0, 7 & 13 cards, negative modifiers, Swap & Steal — no cards are safe even after you Stay!";
  } else {
    els.heroFan.innerHTML = `
      <div class="fcard fcard-action action-freeze"><span class="fcard-corner">❄</span><span class="fcard-main">FREEZE</span></div>
      <div class="fcard fcard-mod mod-x2"><span class="fcard-corner">×2</span><span class="fcard-main">×2</span></div>
      <div class="fcard fcard-num num-7"><span class="fcard-corner">7</span><span class="fcard-main">7</span><span class="fcard-sub">×7</span></div>
      <div class="fcard fcard-action action-flip3"><span class="fcard-corner">⚡</span><span class="fcard-main">FLIP 3</span></div>
      <div class="fcard fcard-action action-second-chance"><span class="fcard-corner">♥</span><span class="fcard-main">2ND</span></div>
    `;
    els.brandSub.textContent =
      "Press your luck with a triangular deck. Flip 7 unique numbers for a +15 bonus — draw a duplicate and bust.";
  }
}

function renderSetup() {
  syncBodyEdition();
  renderHeroFan();

  for (const btn of els.editionGrid.querySelectorAll(".edition-card")) {
    btn.classList.toggle("active", btn.dataset.edition === prefs.edition);
  }

  els.setupPlayerCount.textContent = String(prefs.players.length);
  els.setupPlayers.innerHTML = prefs.players
    .map((p, idx) => {
      const roleClass = p.isBot ? "is-bot" : "is-human";
      const roleLabel = p.isBot ? "🤖 Bot" : "👤 Human";
      const styleCol = p.isBot
        ? `<button type="button" class="style-toggle" data-action="style" data-idx="${idx}" data-style="${p.botStyle}" title="Bot risk personality">${STYLE_LABELS[p.botStyle]}</button>`
        : `<span class="style-placeholder" aria-hidden="true"></span>`;
      return `
        <div class="setup-player-row">
          <span class="seat-num">${idx + 1}</span>
          <input
            type="text"
            class="setup-name-input"
            maxlength="18"
            value="${escapeHtml(p.name)}"
            data-idx="${idx}"
            aria-label="Player ${idx + 1} name"
          />
          <button type="button" class="role-toggle ${roleClass}" data-action="role" data-idx="${idx}">${roleLabel}</button>
          ${styleCol}
          <button
            type="button"
            class="remove-btn"
            data-action="remove"
            data-idx="${idx}"
            ${prefs.players.length <= 2 ? "disabled" : ""}
            aria-label="Remove player"
            title="Remove player"
          >✕</button>
        </div>
      `;
    })
    .join("");

  els.btnAddHuman.disabled = prefs.players.length >= MAX_PLAYERS;
  els.btnAddBot.disabled = prefs.players.length >= MAX_PLAYERS;

  for (const btn of els.segTarget.querySelectorAll("button")) {
    btn.classList.toggle("active", Number(btn.dataset.val) === prefs.targetScore);
  }
  for (const btn of els.segSpeed.querySelectorAll("button")) {
    btn.classList.toggle("active", btn.dataset.val === prefs.speed);
  }
  els.optOdds.checked = prefs.showOdds;
  els.optSound.checked = prefs.sound;

  const saved = loadSavedGame();
  if (saved) {
    const leader = saved.players.slice().sort((a, b) => b.totalScore - a.totalScore)[0];
    const edTag = saved.edition === EDITIONS.VENGEANCE ? "Vengeance · " : "Classic · ";
    els.resumeMeta.textContent = `${edTag}Round ${saved.round} · ${saved.players.length} players · Leader: ${leader.name} (${leader.totalScore}/${saved.targetScore})`;
    els.resumeBanner.hidden = false;
  } else {
    els.resumeBanner.hidden = true;
  }
}

function nextUnusedBotName() {
  const used = new Set(prefs.players.map((p) => p.name.toLowerCase()));
  for (const n of BOT_NAMES) {
    if (!used.has(n.toLowerCase())) return n;
  }
  return `Bot ${prefs.players.length + 1}`;
}

function nextHumanName() {
  const used = new Set(prefs.players.map((p) => p.name.toLowerCase()));
  for (let i = 1; i <= 20; i++) {
    const candidate = `Player ${i}`;
    if (!used.has(candidate.toLowerCase())) return candidate;
  }
  return `Player ${prefs.players.length + 1}`;
}

// ==================== PLAY SCREEN RENDERING ====================

function syncSoundUi() {
  SFX.setMuted(!prefs.sound);
  els.btnMute.textContent = prefs.sound ? "🔊" : "🔇";
  els.btnMute.title = prefs.sound ? "Mute sound" : "Unmute sound";
}

function renderPlay() {
  if (!game) return;
  syncBodyEdition();

  const isVengeance = game.edition === EDITIONS.VENGEANCE;
  els.metaEdition.hidden = !isVengeance;
  const roundLabel = game.isTiebreaker ? `Tiebreaker R${game.round}` : `Round ${game.round}`;
  els.metaRound.textContent = roundLabel;
  els.metaTarget.textContent = `Goal ${game.targetScore}`;
  els.deckCount.textContent = `${game.deck.length}`;
  els.discardCount.textContent = `${game.discard.length} out`;

  const evt = game.lastEvent;
  const stageCard = evt?.card || null;
  const cardChanged = stageCard && stageCard.id !== lastRenderedCardId;
  if (stageCard) lastRenderedCardId = stageCard.id;

  els.stageCard.innerHTML = renderCardHtml(stageCard);
  els.stageCard.classList.remove("pop");
  if (cardChanged) {
    void els.stageCard.offsetWidth;
    els.stageCard.classList.add("pop");
  }

  renderStageCopy();
  renderPlayersGrid();
  renderActionDock();
  persistGame();
}

function renderStageCopy() {
  const dealer = game.players[game.dealerIndex];
  const evt = game.lastEvent;

  if (game.phase === "dealing") {
    els.stageEyebrow.textContent = `Round ${game.round} · Dealing (${dealer.name})`;
    els.stageMessage.textContent = evt?.message || `Dealing initial cards…`;
    els.stageSub.textContent = `${game.dealQueue.length} card${game.dealQueue.length === 1 ? "" : "s"} left in the opening deal`;
    return;
  }

  if (game.phase === "choose-target" && game.pendingTarget) {
    const chooser = game.players[game.pendingTarget.chooserIndex];
    const titles = {
      [ACTIONS.FREEZE]: "❄ Freeze Action",
      [ACTIONS.FLIP3]: "⚡ Flip Three Action",
      [ACTIONS.FLIP4]: "⚡ Flip Four! Action",
      [ACTIONS.JUST_ONE_MORE]: "🔥 Just One More!",
      "second-chance-gift": "♥ Extra Second Chance",
      "vengeance-modifier": `☠ Penalty Modifier (${game.pendingTarget.card.label})`,
    };
    els.stageEyebrow.textContent = titles[game.pendingTarget.reason] || "Action Card";
    els.stageMessage.textContent = evt?.message || `${chooser.name} must pick a target.`;
    els.stageSub.textContent = chooser.isBot
      ? `${chooser.name} is picking a target…`
      : "Tap a highlighted player mat below or pick from the dock.";
    return;
  }

  if (game.phase === "choose-card" && game.pendingCardAction) {
    const pending = game.pendingCardAction;
    const chooser = game.players[pending.chooserIndex];
    const titles = {
      [ACTIONS.DISCARD]: "✕ Discard Card",
      [ACTIONS.STEAL]: "✋ Steal Card",
      [ACTIONS.SWAP]: pending.firstPick ? "⇄ Swap — Pick 2nd Card" : "⇄ Swap — Pick 1st Card",
    };
    els.stageEyebrow.textContent = titles[pending.kind] || "Pick a Card";
    els.stageMessage.textContent = evt?.message || `${chooser.name} must pick a face-up card.`;
    if (chooser.isBot) {
      els.stageSub.textContent = `${chooser.name} is inspecting the table…`;
    } else if (pending.kind === ACTIONS.SWAP && pending.firstPick) {
      const p1 = game.players[pending.firstPick.playerIndex];
      const c1 = p1[pending.firstPick.zone][pending.firstPick.cardIndex];
      els.stageSub.textContent = `Selected ${p1.name}'s ${c1.label} — now click any glowing card on a different player!`;
    } else if (pending.kind === ACTIONS.SWAP) {
      els.stageSub.textContent = "Click any glowing card or modifier token on the table to start the swap.";
    } else if (pending.kind === ACTIONS.STEAL) {
      els.stageSub.textContent = "Click any glowing opponent card or modifier token to steal it into your line.";
    } else {
      els.stageSub.textContent = "Click any glowing card or modifier token on any player to discard it.";
    }
    return;
  }

  if (game.phase === "flip3" && game.flip3) {
    const target = game.players[game.flip3.targetIndex];
    const flipped = game.flip3.total - game.flip3.remaining;
    const kindName =
      game.flip3.kind === ACTIONS.FLIP4
        ? "⚡ Flip Four!"
        : game.flip3.kind === ACTIONS.JUST_ONE_MORE
          ? "🔥 Just One More!"
          : "⚡ Flip Three";
    els.stageEyebrow.textContent = `${kindName} · ${target.name} (${flipped}/${game.flip3.total} flipped)`;
    els.stageMessage.textContent = evt?.message || `${target.name} must flip ${game.flip3.remaining} more card(s)!`;
    const q = game.flip3.queuedActions.length;
    els.stageSub.textContent = q
      ? `${q} card${q === 1 ? "" : "s"} queued to resolve after forced draws (if they survive)`
      : game.flip3.forceStayAfter
        ? "After this card (and any effect), they must Stay."
        : "Stops early only on Bust or Flip 7.";
    return;
  }

  if (game.phase === "turn") {
    const cur = game.players[game.turnIndex];
    const turnTitle =
      cur.name.trim().toLowerCase() === "you"
        ? "Your Turn"
        : cur.name.endsWith("s")
          ? `${cur.name}' Turn`
          : `${cur.name}'s Turn`;
    els.stageEyebrow.textContent = turnTitle;
    els.stageMessage.textContent = evt?.message || `${cur.name} to Hit or Stay.`;
    if (prefs.showOdds) {
      const odds = getHitOdds(game, game.turnIndex);
      const pct = Math.round(odds.bustProb * 100);
      const parts = [];
      if (hasSpecial(cur, SPECIALS.THE_ZERO)) {
        parts.push("☠ Holding The Zero — must Hit until Flip 7!");
      }
      if (odds.hasSecondChance) {
        parts.push(`♥ Second Chance active (0% bust · ${odds.dupCount} dupes in deck)`);
      } else {
        parts.push(`${pct}% bust risk (${odds.safeCount} safe · ${odds.bustCount} danger)`);
      }
      if (cur.numbers.length === FLIP7_TARGET - 1) {
        parts.push(`${Math.round(odds.flip7Prob * 100)}% chance for FLIP 7!`);
      }
      els.stageSub.textContent = parts.join(" · ");
    } else {
      els.stageSub.textContent = `${cur.numbers.length}/${FLIP7_TARGET} number cards · ${computeRoundScore(cur)} pts on table`;
    }
    return;
  }

  if (game.phase === "round-over") {
    const flip7Idx = game.roundSummary?.flip7PlayerIndex ?? -1;
    els.stageEyebrow.textContent = flip7Idx >= 0 ? "★ FLIP 7 BONUS! ★" : `Round ${game.round} Complete`;
    els.stageMessage.textContent =
      flip7Idx >= 0
        ? `${game.players[flip7Idx].name} flipped 7 cards and ended the round!`
        : `All players finished Round ${game.round}.`;
    els.stageSub.textContent = game.isTiebreaker
      ? "Tie at the top — everyone plays a tiebreaker round!"
      : "Review the scores or deal the next round.";
    return;
  }

  if (game.phase === "game-over") {
    const winner = game.players[game.winnerIndices[0]];
    els.stageEyebrow.textContent = "🏆 Final Table";
    els.stageMessage.textContent = `${winner.name} wins with ${winner.totalScore} points!`;
    els.stageSub.textContent = `Finished in ${game.round} rounds.`;
  }
}

function isCardPickableForHuman(playerIndex, zone, cardIndex) {
  if (game.phase !== "choose-card" || !game.pendingCardAction) return { pickable: false, picked: false };
  const p = game.pendingCardAction;
  if (game.players[p.chooserIndex].isBot) return { pickable: false, picked: false };
  if (game.players[playerIndex].status === "busted") return { pickable: false, picked: false };

  if (p.kind === ACTIONS.DISCARD) {
    return { pickable: true, picked: false };
  }
  if (p.kind === ACTIONS.STEAL) {
    return { pickable: playerIndex !== p.chooserIndex, picked: false };
  }
  if (p.kind === ACTIONS.SWAP) {
    if (!p.firstPick) return { pickable: true, picked: false };
    const isSame =
      p.firstPick.playerIndex === playerIndex &&
      p.firstPick.zone === zone &&
      p.firstPick.cardIndex === cardIndex;
    if (isSame) return { pickable: false, picked: true };
    return { pickable: playerIndex !== p.firstPick.playerIndex, picked: false };
  }
  return { pickable: false, picked: false };
}

function renderPlayersGrid() {
  const humanChoosingTarget =
    game.phase === "choose-target" &&
    game.pendingTarget &&
    !game.players[game.pendingTarget.chooserIndex].isBot;
  const eligibleSet = new Set(humanChoosingTarget ? game.pendingTarget.eligibleIndices : []);
  const newestCardId = game.lastEvent?.card?.id ?? -1;

  const targetActionMap = {
    [ACTIONS.FREEZE]: "Freeze",
    [ACTIONS.FLIP3]: "Flip Three",
    [ACTIONS.FLIP4]: "Flip Four!",
    [ACTIONS.JUST_ONE_MORE]: "Just One More!",
    "second-chance-gift": "Gift Second Chance",
    "vengeance-modifier": `Play ${game.pendingTarget?.card?.label || "Penalty"} on`,
  };
  const targetActionWord = targetActionMap[game.pendingTarget?.reason] || "Target";

  els.playersGrid.dataset.count = String(game.players.length);
  els.playersGrid.innerHTML = game.players
    .map((p, idx) => {
      const isTurn = game.phase === "turn" && game.turnIndex === idx;
      const isFlip3Target = game.phase === "flip3" && game.flip3?.targetIndex === idx;
      const isTargetable = eligibleSet.has(idx);
      const pts = computeRoundScore(p);
      const pct = Math.min(100, Math.round((p.totalScore / game.targetScore) * 100));
      const holdsZero = hasSpecial(p, SPECIALS.THE_ZERO) && p.numbers.length < FLIP7_TARGET;

      const classes = ["player-mat", `status-${p.status}`];
      if (isTurn) classes.push("is-turn");
      if (isFlip3Target) classes.push("is-flip3");
      if (isTargetable) classes.push("is-targetable");

      let badgeText = holdsZero ? "☠ 0 pts (Zero)" : `+${pts} pts`;
      let badgeClass = "";
      if (p.status === "stayed") {
        badgeText = holdsZero ? "Stayed · 0 (Zero)" : `Stayed · +${pts}`;
        badgeClass = "stayed";
      } else if (p.status === "frozen") {
        badgeText = `❄ Frozen · +${pts}`;
        badgeClass = "frozen";
      } else if (p.status === "busted") {
        badgeText = "BUST · 0";
        badgeClass = "busted";
      } else if (p.status === "flip7") {
        badgeText = `★ FLIP 7 · +${pts}`;
        badgeClass = "flip7";
      } else if (isFlip3Target) {
        badgeText = `⚡ Flipping (${game.flip3.remaining} left) · +${pts}`;
      }

      const numCount = p.numbers.length;
      const pips = Array.from({ length: FLIP7_TARGET }, (_, i) => {
        const filled = i < numCount;
        const hot = filled && numCount >= 5;
        return `<span class="pip ${filled ? "filled" : ""} ${hot ? "hot" : ""}"></span>`;
      }).join("");

      // Modifier & action tokens above number line
      const tokens = [];
      p.modifiers.forEach((m, mi) => {
        const { pickable, picked } = isCardPickableForHuman(idx, "modifiers", mi);
        const modCls = m.isMultiplier
          ? "token-x2"
          : m.isDivider
            ? "token-div2"
            : m.isNegative
              ? "token-neg"
              : "token-mod";
        const pickCls = picked ? "is-picked" : pickable ? "is-pickable" : "";
        const attrs =
          pickable || picked
            ? `data-pick-player="${idx}" data-pick-zone="modifiers" data-pick-idx="${mi}" role="button" tabindex="0"`
            : "";
        tokens.push(`<span class="token ${modCls} ${pickCls}" ${attrs}>${escapeHtml(m.label)}</span>`);
      });

      if (holdsZero && p.status !== "busted") {
        tokens.push(`<span class="token token-zero-warn">☠ Must Flip 7 to score</span>`);
      }
      if (p.secondChance) {
        tokens.push(`<span class="token token-sc">♥ Second Chance</span>`);
      }
      for (const a of p.actions) {
        if (a.action === ACTIONS.FREEZE) tokens.push(`<span class="token token-freeze">❄ Freeze</span>`);
        if (a.action === ACTIONS.FLIP3) tokens.push(`<span class="token token-flip3">⚡ Flip 3</span>`);
      }
      if (isFlip3Target && game.flip3.queuedActions.length > 0) {
        for (const qa of game.flip3.queuedActions) {
          tokens.push(`<span class="token token-queued">Queued: ${escapeHtml(qa.label)}</span>`);
        }
      }

      const extrasHtml = tokens.length ? `<div class="mat-extras">${tokens.join("")}</div>` : "";

      // Number cards line
      const bustVal = p.bustCard ? p.bustCard.value : null;
      const cardsHtml =
        p.numbers.length === 0 && !p.bustCard
          ? `<span class="mat-empty">No number cards yet</span>`
          : [
              ...p.numbers.map((c, ci) => {
                const { pickable, picked } = isCardPickableForHuman(idx, "numbers", ci);
                const extra = [
                  c.id === newestCardId ? "is-new" : "",
                  bustVal === c.value ? "is-dup-match" : "",
                  picked ? "is-picked" : pickable ? "is-pickable" : "",
                ]
                  .filter(Boolean)
                  .join(" ");
                const attrs =
                  pickable || picked
                    ? `data-pick-player="${idx}" data-pick-zone="numbers" data-pick-idx="${ci}" role="button" tabindex="0"`
                    : "";
                return renderCardHtml(c, extra, attrs);
              }),
              p.bustCard ? renderCardHtml(p.bustCard, `is-bust ${p.bustCard.id === newestCardId ? "is-new" : ""}`) : "",
            ].join("");

      const targetBanner = isTargetable
        ? `<div class="target-banner">Click to ${escapeHtml(targetActionWord)} ${escapeHtml(p.name)}</div>`
        : "";

      return `
        <article class="${classes.join(" ")}" data-player-idx="${idx}" ${isTargetable ? 'role="button" tabindex="0"' : ""}>
          <div class="mat-head">
            <div class="mat-identity">
              ${idx === game.dealerIndex ? '<span class="dealer-chip" title="Dealer">D</span>' : ""}
              <span class="mat-name">${escapeHtml(p.name)}</span>
              ${p.isBot ? `<span class="bot-badge">Bot · ${STYLE_LABELS[p.botStyle]}</span>` : ""}
            </div>
            <div class="mat-total">
              <div class="mat-total-val">${p.totalScore} <small>/ ${game.targetScore}</small></div>
              <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
            </div>
          </div>

          <div class="mat-subrow">
            <div class="flip7-pips" title="${numCount} of 7 number cards">
              ${pips}
              <span class="pip-label">${numCount}/7</span>
            </div>
            <span class="mat-round-badge ${badgeClass}">${badgeText}</span>
          </div>

          ${extrasHtml}
          <div class="mat-cards">${cardsHtml}</div>
          ${targetBanner}
        </article>
      `;
    })
    .join("");
}

function renderActionDock() {
  // 1. Human Turn (Hit / Stay)
  if (game.phase === "turn") {
    const cur = game.players[game.turnIndex];
    if (!cur.isBot) {
      const pts = computeRoundScore(cur);
      const stayAllowed = canStay(cur);
      const holdsZero = hasSpecial(cur, SPECIALS.THE_ZERO);
      const odds = getHitOdds(game, game.turnIndex);
      let hitSub = "Flip top card";
      if (prefs.showOdds) {
        hitSub = odds.hasSecondChance
          ? "0% bust · ♥ Second Chance"
          : `${Math.round(odds.bustProb * 100)}% bust risk`;
      }
      const staySub = holdsZero
        ? "Cannot Stay with The Zero!"
        : stayAllowed
          ? game.edition === EDITIONS.VENGEANCE
            ? `Hold +${pts} pts (still vulnerable!)`
            : `Bank +${pts} pts`
          : "Draw at least 1 card first";

      els.actionDock.innerHTML = `
        <div class="dock-inner">
          <div class="dock-turn-row">
            <button type="button" id="dock-hit" class="btn-hit">
              <span class="btn-main-lbl">HIT</span>
              <span class="btn-sub-lbl">${escapeHtml(hitSub)}</span>
            </button>
            <button type="button" id="dock-stay" class="btn-stay" ${stayAllowed ? "" : "disabled"}>
              <span class="btn-main-lbl">STAY</span>
              <span class="btn-sub-lbl">${escapeHtml(staySub)}</span>
            </button>
          </div>
        </div>
      `;
      return;
    }

    els.actionDock.innerHTML = `
      <div class="dock-inner">
        <div class="dock-status">
          <span>🤖 ${escapeHtml(cur.name)} is deciding whether to Hit or Stay…</span>
          <button type="button" id="dock-speed" class="btn subtle small">Speed: ${prefs.speed === "fast" ? "Fast" : "Normal"}</button>
        </div>
      </div>
    `;
    return;
  }

  // 2. Choose Target (player-level)
  if (game.phase === "choose-target" && game.pendingTarget) {
    const chooser = game.players[game.pendingTarget.chooserIndex];
    if (!chooser.isBot) {
      const { reason, eligibleIndices, card } = game.pendingTarget;
      const promptMap = {
        [ACTIONS.FREEZE]: `❄ ${chooser.name}: Choose who to FREEZE (they bank points & exit round)`,
        [ACTIONS.FLIP3]: `⚡ ${chooser.name}: Choose who must FLIP THREE cards`,
        [ACTIONS.FLIP4]: `⚡ ${chooser.name}: Choose who must FLIP FOUR! cards (Stayed players allowed)`,
        [ACTIONS.JUST_ONE_MORE]: `🔥 ${chooser.name}: Choose who must draw JUST ONE MORE! card & Stay`,
        "second-chance-gift": `♥ ${chooser.name}: Choose an active player to receive your extra Second Chance`,
        "vengeance-modifier": `☠ ${chooser.name}: Choose who gets ${card.label} (Stayed players allowed)`,
      };
      const buttons = eligibleIndices
        .map((idx) => {
          const t = game.players[idx];
          const tags = [];
          if (idx === game.pendingTarget.chooserIndex) tags.push("You");
          if (t.status === "stayed") tags.push("Stayed");
          const suffix = tags.length ? ` (${tags.join(", ")})` : "";
          const pts = computeRoundScore(t);
          return `
            <button type="button" class="target-btn" data-target-idx="${idx}">
              <span>${escapeHtml(t.name)}${suffix}</span>
              <small>${t.numbers.length}/7 · +${pts}</small>
            </button>
          `;
        })
        .join("");

      els.actionDock.innerHTML = `
        <div class="dock-inner">
          <div class="dock-targets-head">${escapeHtml(promptMap[reason] || "Choose a target")}</div>
          <div class="dock-targets">${buttons}</div>
        </div>
      `;
      return;
    }

    els.actionDock.innerHTML = `
      <div class="dock-inner">
        <div class="dock-status">
          <span>🤖 ${escapeHtml(chooser.name)} is choosing a target for ${escapeHtml(game.pendingTarget.card.label)}…</span>
          <button type="button" id="dock-speed" class="btn subtle small">Speed: ${prefs.speed === "fast" ? "Fast" : "Normal"}</button>
        </div>
      </div>
    `;
    return;
  }

  // 3. Choose Card (Vengeance Discard / Steal / Swap)
  if (game.phase === "choose-card" && game.pendingCardAction) {
    const p = game.pendingCardAction;
    const chooser = game.players[p.chooserIndex];
    if (!chooser.isBot) {
      let prompt = "";
      let extraBtn = "";
      if (p.kind === ACTIONS.DISCARD) {
        prompt = `✕ ${chooser.name}: Click any glowing card or modifier on the table to DISCARD it.`;
      } else if (p.kind === ACTIONS.STEAL) {
        prompt = `✋ ${chooser.name}: Click any glowing opponent card or modifier to STEAL it.`;
      } else if (p.kind === ACTIONS.SWAP) {
        if (p.firstPick) {
          const p1 = game.players[p.firstPick.playerIndex];
          const c1 = p1[p.firstPick.zone][p.firstPick.cardIndex];
          prompt = `⇄ Swapping ${p1.name}'s ${c1.label} — click a glowing card on another player!`;
          extraBtn = `<button type="button" id="dock-cancel-swap" class="btn subtle small">Change 1st Card</button>`;
        } else {
          prompt = `⇄ ${chooser.name}: Click the 1st card to SWAP (from any non-busted player).`;
        }
      }
      els.actionDock.innerHTML = `
        <div class="dock-inner">
          <div class="dock-status">
            <span style="color:#fef08a">${escapeHtml(prompt)}</span>
            ${extraBtn}
          </div>
        </div>
      `;
      return;
    }

    els.actionDock.innerHTML = `
      <div class="dock-inner">
        <div class="dock-status">
          <span>🤖 ${escapeHtml(chooser.name)} is playing ${escapeHtml(p.card.label)}…</span>
          <button type="button" id="dock-speed" class="btn subtle small">Speed: ${prefs.speed === "fast" ? "Fast" : "Normal"}</button>
        </div>
      </div>
    `;
    return;
  }

  // 4. Forced Draw (Flip Three / Flip Four! / Just One More!)
  if (game.phase === "flip3" && game.flip3) {
    const target = game.players[game.flip3.targetIndex];
    const nextNum = game.flip3.total - game.flip3.remaining + 1;
    const label =
      game.flip3.kind === ACTIONS.JUST_ONE_MORE
        ? "🔥 FLIP FORCED CARD"
        : `⚡ FLIP CARD ${nextNum} OF ${game.flip3.total}`;
    if (!target.isBot) {
      const odds = getHitOdds(game, game.flip3.targetIndex);
      const sub = prefs.showOdds
        ? odds.hasSecondChance
          ? "0% bust · ♥ Second Chance active"
          : `${Math.round(odds.bustProb * 100)}% bust risk on this card`
        : `${game.flip3.remaining} forced card${game.flip3.remaining === 1 ? "" : "s"} remaining`;
      els.actionDock.innerHTML = `
        <div class="dock-inner">
          <button type="button" id="dock-flip3" class="btn-flip3-step">
            <span class="btn-main-lbl">${label}</span>
            <span class="btn-sub-lbl">${escapeHtml(target.name)} · ${escapeHtml(sub)}</span>
          </button>
        </div>
      `;
      return;
    }

    els.actionDock.innerHTML = `
      <div class="dock-inner">
        <div class="dock-status">
          <span>⚡ ${escapeHtml(target.name)} is flipping card ${nextNum} of ${game.flip3.total}…</span>
          <button type="button" id="dock-speed" class="btn subtle small">Speed: ${prefs.speed === "fast" ? "Fast" : "Normal"}</button>
        </div>
      </div>
    `;
    return;
  }

  // 5. Dealing
  if (game.phase === "dealing") {
    els.actionDock.innerHTML = `
      <div class="dock-inner">
        <div class="dock-status">
          <span>🂠 Dealing opening cards…</span>
          <button type="button" id="dock-speed" class="btn subtle small">Speed: ${prefs.speed === "fast" ? "Fast" : "Normal"}</button>
        </div>
      </div>
    `;
    return;
  }

  // 6. Round Over
  if (game.phase === "round-over") {
    const nextDealer = game.players[(game.dealerIndex + 1) % game.players.length];
    els.actionDock.innerHTML = `
      <div class="dock-inner">
        <div class="dock-status">
          <span>Round ${game.round} finished · Next dealer: ${escapeHtml(nextDealer.name)}</span>
          <div style="display:flex;gap:0.45rem">
            <button type="button" id="dock-open-round" class="btn subtle small">Summary</button>
            <button type="button" id="dock-next-round" class="btn primary small">Deal Round ${game.round + 1}</button>
          </div>
        </div>
      </div>
    `;
    return;
  }

  // 7. Game Over
  if (game.phase === "game-over") {
    const winner = game.players[game.winnerIndices[0]];
    els.actionDock.innerHTML = `
      <div class="dock-inner">
        <div class="dock-status">
          <span>🏆 ${escapeHtml(winner.name)} won with ${winner.totalScore} pts!</span>
          <div style="display:flex;gap:0.45rem">
            <button type="button" id="dock-open-victory" class="btn subtle small">Results</button>
            <button type="button" id="dock-play-again" class="btn primary small">Play Again</button>
          </div>
        </div>
      </div>
    `;
  }
}

// ==================== MODALS ====================

function openRoundSummaryModal() {
  if (!game || !game.roundSummary) return;
  const s = game.roundSummary;
  const sorted = s.rows.slice().sort((a, b) => b.totalScore - a.totalScore);
  const topScore = sorted[0]?.totalScore ?? 0;

  if (s.flip7PlayerIndex >= 0) {
    els.roundModalEyebrow.textContent = "★ FLIP 7 BONUS (+15) ★";
    els.roundModalTitle.textContent = `${game.players[s.flip7PlayerIndex].name} Flipped 7!`;
    els.roundModalSub.textContent = game.isTiebreaker
      ? `Tie at ${topScore} points! Everyone plays a tiebreaker round.`
      : `Round ${s.round} ended immediately. Other non-busted players scored their lines.`;
  } else {
    els.roundModalEyebrow.textContent = game.isTiebreaker ? "⚡ Tiebreaker Triggered" : `Round ${s.round} Complete`;
    els.roundModalTitle.textContent = game.isTiebreaker ? `Tied at ${topScore} Points!` : `Round ${s.round} Standings`;
    const nextDealer = game.players[(game.dealerIndex + 1) % game.players.length];
    els.roundModalSub.textContent = game.isTiebreaker
      ? `Multiple players tied for the lead past ${game.targetScore}. Everyone plays Round ${s.round + 1}!`
      : `Next dealer: ${nextDealer.name} · ${game.deck.length} cards remain in the deck.`;
  }

  els.roundTable.innerHTML = sorted
    .map((row, i) => {
      const isLeader = row.totalScore === topScore && topScore > 0;
      const statusText =
        row.status === "busted"
          ? "Busted"
          : row.status === "flip7"
            ? `Flip 7 (${formatBreakdown(row.breakdown)})`
            : row.status === "frozen"
              ? `Frozen (${formatBreakdown(row.breakdown)})`
              : formatBreakdown(row.breakdown);
      const deltaClass = row.status === "flip7" ? "flip7" : row.roundScore > 0 ? "pos" : "zero";
      const deltaLabel = row.status === "busted" ? "BUST" : `+${row.roundScore}`;
      return `
        <div class="summary-row ${isLeader ? "leader" : ""}">
          <span class="summary-rank">${i + 1}</span>
          <div class="summary-name">
            <strong>${escapeHtml(row.name)}</strong>
            <small>${escapeHtml(statusText)}</small>
          </div>
          <span class="summary-delta ${deltaClass}">${deltaLabel}</span>
          <span class="summary-total">${row.totalScore}</span>
        </div>
      `;
    })
    .join("");

  els.btnNextRound.textContent = game.isTiebreaker
    ? `Deal Tiebreaker (Round ${s.round + 1})`
    : `Deal Round ${s.round + 1}`;

  if (!els.modalRound.open) els.modalRound.showModal();
}

function openVictoryModal() {
  if (!game || game.phase !== "game-over") return;
  const winner = game.players[game.winnerIndices[0]];
  const sorted = game.players.slice().sort((a, b) => b.totalScore - a.totalScore);
  const isVengeance = game.edition === EDITIONS.VENGEANCE;

  els.victoryTitle.textContent = `${winner.name} Wins!`;
  els.victorySub.textContent = `${winner.totalScore} points in ${game.round} round${game.round === 1 ? "" : "s"} · ${isVengeance ? "With a Vengeance" : "Classic"} (goal ${game.targetScore})`;

  els.victoryTable.innerHTML = sorted
    .map((p, i) => {
      const notes = [];
      if (p.stats.flip7s) notes.push(`${p.stats.flip7s} Flip 7`);
      notes.push(`Best round: ${p.stats.bestRound}`);
      notes.push(`${p.stats.busts} bust${p.stats.busts === 1 ? "" : "s"}`);
      return `
        <div class="summary-row ${i === 0 ? "leader" : ""}">
          <span class="summary-rank">${i === 0 ? "👑" : i + 1}</span>
          <div class="summary-name">
            <strong>${escapeHtml(p.name)}</strong>
            <small>${escapeHtml(notes.join(" · "))}</small>
          </div>
          <span class="summary-delta pos">+${p.roundScore}</span>
          <span class="summary-total">${p.totalScore}</span>
        </div>
      `;
    })
    .join("");

  const totalFlip7s = game.players.reduce((s, p) => s + p.stats.flip7s, 0);
  const totalBusts = game.players.reduce((s, p) => s + p.stats.busts, 0);
  const fourthStatVal = isVengeance
    ? game.players.reduce((s, p) => s + (p.stats.takeThatsPlayed || 0), 0)
    : game.players.reduce((s, p) => s + p.stats.secondChancesUsed, 0);
  const fourthStatLbl = isVengeance ? "Take-That Attacks" : "2nd Chance Saves";
  const bestPlayer = game.players.slice().sort((a, b) => b.stats.bestRound - a.stats.bestRound)[0];

  els.victoryStats.innerHTML = `
    <div class="stat-box"><strong>${bestPlayer.stats.bestRound}</strong><small>Best Round (${escapeHtml(bestPlayer.name)})</small></div>
    <div class="stat-box"><strong>${totalFlip7s}</strong><small>Flip 7 Bonuses</small></div>
    <div class="stat-box"><strong>${totalBusts}</strong><small>Total Busts</small></div>
    <div class="stat-box"><strong>${fourthStatVal}</strong><small>${fourthStatLbl}</small></div>
  `;

  if (!els.modalVictory.open) els.modalVictory.showModal();
}

function openDeckModal() {
  if (!game) return;
  const info = getDeckBreakdown(game);
  const isVengeance = info.edition === EDITIONS.VENGEANCE;

  if (!prefs.showOdds) {
    els.deckModalContent.innerHTML = `
      <p class="muted">
        <strong>${info.deckCount}</strong> cards left in the draw deck · <strong>${info.discardCount}</strong> cards in the discard pile.
      </p>
      <p class="muted small">
        Enable <strong>Live bust odds &amp; card counter</strong> in Setup to inspect exact remaining card counts.
      </p>
    `;
    els.modalDeck.showModal();
    return;
  }

  const numCells = [];
  for (let n = info.maxNum; n >= 0; n--) {
    const max = n === 0 ? 1 : n;
    const rem = info.numbers[n];
    const pct = Math.round((rem / max) * 100);
    let badge = "";
    if (isVengeance && n === 13 && info.specials[SPECIALS.LUCKY_13]) badge = " ★";
    if (isVengeance && n === 7 && info.specials[SPECIALS.UNLUCKY_7]) badge = " ⚡";
    if (isVengeance && n === 0 && info.specials[SPECIALS.THE_ZERO]) badge = " ☠";
    numCells.push(`
      <div class="deck-cell ${rem === 0 ? "empty" : ""}">
        <div class="deck-cell-num">${n}${badge}</div>
        <div class="deck-cell-cnt">${rem} / ${max}</div>
        <div class="deck-bar"><i style="width:${pct}%"></i></div>
      </div>
    `);
  }

  const modEntries = isVengeance
    ? [
        ["-2", "−2", 1],
        ["-4", "−4", 1],
        ["-6", "−6", 1],
        ["-8", "−8", 1],
        ["-10", "−10", 1],
        ["÷2", "÷2", 1],
      ]
    : [
        ["+2", "+2", 1],
        ["+4", "+4", 1],
        ["+6", "+6", 1],
        ["+8", "+8", 1],
        ["+10", "+10", 1],
        ["x2", "×2", 1],
      ];

  const modCells = modEntries
    .map(([k, lbl, max]) => {
      const rem = info.modifiers[k] || 0;
      return `
        <div class="deck-cell ${rem === 0 ? "empty" : ""}">
          <div class="deck-cell-num">${lbl}</div>
          <div class="deck-cell-cnt">${rem} / ${max}</div>
        </div>
      `;
    })
    .join("");

  const actEntries = isVengeance
    ? [
        [ACTIONS.JUST_ONE_MORE, "🔥 +1 More", 2],
        [ACTIONS.FLIP4, "⚡ Flip 4", 2],
        [ACTIONS.SWAP, "⇄ Swap", 2],
        [ACTIONS.STEAL, "✋ Steal", 2],
        [ACTIONS.DISCARD, "✕ Discard", 2],
      ]
    : [
        [ACTIONS.FREEZE, "❄ Freeze", 3],
        [ACTIONS.FLIP3, "⚡ Flip 3", 3],
        [ACTIONS.SECOND_CHANCE, "♥ 2nd", 3],
      ];

  const actCells = actEntries
    .map(([k, lbl, max]) => {
      const rem = info.actions[k] || 0;
      return `
        <div class="deck-cell ${rem === 0 ? "empty" : ""}">
          <div class="deck-cell-num" style="font-size:0.84rem">${lbl}</div>
          <div class="deck-cell-cnt">${rem} / ${max}</div>
        </div>
      `;
    })
    .join("");

  const specialLegend = isVengeance
    ? `<p class="muted small" style="margin:0.35rem 0 0">★ = Lucky 13 still in deck · ⚡ = Unlucky 7 still in deck · ☠ = The Zero still in deck</p>`
    : "";

  els.deckModalContent.innerHTML = `
    <p class="muted small">
      <strong>${info.deckCount}</strong> cards left in draw pile · <strong>${info.discardCount}</strong> in discard (reshuffles automatically when draw pile hits 0).
    </p>
    <div class="deck-section-title">Number Cards (${isVengeance ? "0–13" : "0–12"})</div>
    <div class="deck-grid">${numCells.join("")}</div>
    ${specialLegend}
    <div class="deck-section-title">${isVengeance ? "Negative Modifiers" : "Modifiers"}</div>
    <div class="deck-grid">${modCells}</div>
    <div class="deck-section-title">Action Cards</div>
    <div class="deck-grid">${actCells}</div>
  `;
  els.modalDeck.showModal();
}

function openLogModal() {
  if (!game) return;
  els.logList.innerHTML = game.log
    .map(
      (entry) => `
        <li class="log-item tone-${entry.tone}">
          <span class="log-round">R${entry.round}</span>${escapeHtml(entry.text)}
        </li>
      `
    )
    .join("");
  els.modalLog.showModal();
}

// ==================== GAME LOOP & ACTIONS ====================

function afterStateStep() {
  triggerEffectsForEvent(game.lastEvent);
  renderPlay();
  scheduleNextAutoStep();
}

function scheduleNextAutoStep() {
  clearPendingTimer();
  if (!game) return;
  const t = timings();

  if (game.phase === "dealing") {
    pendingTimer = setTimeout(() => {
      pendingTimer = null;
      if (!game || game.phase !== "dealing") return;
      SFX.playDeal();
      stepDeal(game);
      afterStateStep();
    }, t.deal);
    return;
  }

  if (game.phase === "turn") {
    const cur = game.players[game.turnIndex];
    if (cur.isBot) {
      pendingTimer = setTimeout(() => {
        pendingTimer = null;
        if (!game || game.phase !== "turn") return;
        const decision = decideTurnAction(game, game.turnIndex);
        if (decision === "hit") playerHit(game);
        else playerStay(game);
        afterStateStep();
      }, t.botTurn);
    }
    return;
  }

  if (game.phase === "choose-target" && game.pendingTarget) {
    const chooser = game.players[game.pendingTarget.chooserIndex];
    if (chooser.isBot) {
      pendingTimer = setTimeout(() => {
        pendingTimer = null;
        if (!game || game.phase !== "choose-target") return;
        const targetIdx = decideActionTarget(game);
        chooseTarget(game, targetIdx);
        afterStateStep();
      }, t.botTarget);
    }
    return;
  }

  if (game.phase === "choose-card" && game.pendingCardAction) {
    const chooser = game.players[game.pendingCardAction.chooserIndex];
    if (chooser.isBot) {
      pendingTimer = setTimeout(() => {
        pendingTimer = null;
        if (!game || game.phase !== "choose-card") return;
        const pick = decideCardChoice(game);
        chooseCard(game, pick.playerIndex, pick.zone, pick.cardIndex);
        afterStateStep();
      }, t.botTarget);
    }
    return;
  }

  if (game.phase === "flip3" && game.flip3) {
    const target = game.players[game.flip3.targetIndex];
    if (target.isBot) {
      pendingTimer = setTimeout(() => {
        pendingTimer = null;
        if (!game || game.phase !== "flip3") return;
        stepFlip3(game);
        afterStateStep();
      }, t.botFlip3);
    }
    return;
  }

  if (game.phase === "round-over" && roundModalShownForRound !== game.round) {
    roundModalShownForRound = game.round;
    const delay = game.roundSummary?.reason === "flip7" ? t.roundModal + 450 : t.roundModal;
    pendingTimer = setTimeout(() => {
      pendingTimer = null;
      if (game && game.phase === "round-over") openRoundSummaryModal();
    }, delay);
    return;
  }

  if (game.phase === "game-over" && !victoryModalShown) {
    victoryModalShown = true;
    pendingTimer = setTimeout(() => {
      pendingTimer = null;
      if (game && game.phase === "game-over") {
        SFX.playVictory();
        FX.burstConfetti(105);
        openVictoryModal();
      }
    }, t.roundModal + 220);
  }
}

function startNewGame() {
  clearPendingTimer();
  closeAllModals();
  const specs = prefs.players.map((p, i) => ({
    id: `p${i + 1}`,
    name: p.name.trim() || `Player ${i + 1}`,
    isBot: p.isBot,
    botStyle: p.botStyle,
  }));
  game = createGame(specs, { edition: prefs.edition, targetScore: prefs.targetScore });
  lastRenderedEventId = 0;
  lastRenderedCardId = null;
  roundModalShownForRound = 0;
  victoryModalShown = false;
  showScreen("play");
  renderPlay();
  scheduleNextAutoStep();
}

function resumeGame() {
  const saved = loadSavedGame();
  if (!saved) return;
  clearPendingTimer();
  closeAllModals();
  game = saved;
  lastRenderedEventId = game.lastEvent?.id || 0;
  lastRenderedCardId = game.lastEvent?.card?.id ?? null;
  roundModalShownForRound = game.phase === "round-over" ? game.round : 0;
  victoryModalShown = false;
  showScreen("play");
  renderPlay();
  scheduleNextAutoStep();
}

function handleNextRound() {
  if (!game || game.phase !== "round-over") return;
  if (els.modalRound.open) els.modalRound.close();
  startNextRound(game);
  lastRenderedCardId = null;
  renderPlay();
  scheduleNextAutoStep();
}

function closeAllModals() {
  for (const m of [els.modalRules, els.modalDeck, els.modalLog, els.modalRound, els.modalVictory]) {
    if (m.open) m.close();
  }
}

function handleHumanTargetSelect(targetIdx) {
  if (!game || game.phase !== "choose-target" || !game.pendingTarget) return;
  const chooser = game.players[game.pendingTarget.chooserIndex];
  if (chooser.isBot) return;
  if (!game.pendingTarget.eligibleIndices.includes(targetIdx)) return;
  chooseTarget(game, targetIdx);
  afterStateStep();
}

function handleHumanCardPick(playerIdx, zone, cardIdx) {
  if (!game || game.phase !== "choose-card" || !game.pendingCardAction) return;
  const chooser = game.players[game.pendingCardAction.chooserIndex];
  if (chooser.isBot) return;
  const { pickable, picked } = isCardPickableForHuman(playerIdx, zone, cardIdx);
  if (!pickable && !picked) return;
  chooseCard(game, playerIdx, zone, cardIdx);
  afterStateStep();
}

// ==================== EVENT LISTENERS ====================

function wireEvents() {
  // Edition selector
  els.editionGrid.addEventListener("click", (e) => {
    const btn = e.target.closest(".edition-card[data-edition]");
    if (!btn) return;
    prefs.edition = btn.dataset.edition === EDITIONS.VENGEANCE ? EDITIONS.VENGEANCE : EDITIONS.CLASSIC;
    savePrefs();
    renderSetup();
  });

  // Setup presets
  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = PRESETS[btn.dataset.preset];
      if (!preset) return;
      prefs.players = preset.map((p) => ({ ...p }));
      savePrefs();
      renderSetup();
    });
  });

  els.setupPlayers.addEventListener("input", (e) => {
    const inp = e.target.closest(".setup-name-input");
    if (!inp) return;
    const idx = Number(inp.dataset.idx);
    if (prefs.players[idx]) {
      prefs.players[idx].name = inp.value;
      savePrefs();
    }
  });

  els.setupPlayers.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const idx = Number(btn.dataset.idx);
    const p = prefs.players[idx];
    if (!p) return;

    if (btn.dataset.action === "role") {
      p.isBot = !p.isBot;
      if (p.isBot && /^Player \d+$|^You$/.test(p.name)) p.name = nextUnusedBotName();
      if (!p.isBot && BOT_NAMES.includes(p.name)) p.name = nextHumanName();
    } else if (btn.dataset.action === "style") {
      const cur = BOT_STYLES.indexOf(p.botStyle);
      p.botStyle = BOT_STYLES[(cur + 1) % BOT_STYLES.length];
    } else if (btn.dataset.action === "remove" && prefs.players.length > 2) {
      prefs.players.splice(idx, 1);
    }
    savePrefs();
    renderSetup();
  });

  els.btnAddHuman.addEventListener("click", () => {
    if (prefs.players.length >= MAX_PLAYERS) return;
    prefs.players.push({ name: nextHumanName(), isBot: false, botStyle: "balanced" });
    savePrefs();
    renderSetup();
  });

  els.btnAddBot.addEventListener("click", () => {
    if (prefs.players.length >= MAX_PLAYERS) return;
    const style = BOT_STYLES[prefs.players.length % BOT_STYLES.length];
    prefs.players.push({ name: nextUnusedBotName(), isBot: true, botStyle: style });
    savePrefs();
    renderSetup();
  });

  els.btnShuffleOrder.addEventListener("click", () => {
    for (let i = prefs.players.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [prefs.players[i], prefs.players[j]] = [prefs.players[j], prefs.players[i]];
    }
    savePrefs();
    renderSetup();
  });

  els.segTarget.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-val]");
    if (!btn) return;
    prefs.targetScore = Number(btn.dataset.val);
    savePrefs();
    renderSetup();
  });

  els.segSpeed.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-val]");
    if (!btn) return;
    prefs.speed = btn.dataset.val;
    savePrefs();
    renderSetup();
  });

  els.optOdds.addEventListener("change", () => {
    prefs.showOdds = els.optOdds.checked;
    savePrefs();
  });

  els.optSound.addEventListener("change", () => {
    prefs.sound = els.optSound.checked;
    savePrefs();
    syncSoundUi();
  });

  els.btnStart.addEventListener("click", startNewGame);
  els.btnResume.addEventListener("click", resumeGame);
  els.btnDiscardSave.addEventListener("click", () => {
    clearSavedGame();
    renderSetup();
  });
  els.btnSetupRules.addEventListener("click", () => els.modalRules.showModal());

  // Play topbar buttons
  els.btnDeck.addEventListener("click", openDeckModal);
  els.btnLog.addEventListener("click", openLogModal);
  els.btnRules.addEventListener("click", () => els.modalRules.showModal());
  els.btnMute.addEventListener("click", () => {
    prefs.sound = !prefs.sound;
    savePrefs();
    syncSoundUi();
  });
  els.btnMenu.addEventListener("click", () => {
    clearPendingTimer();
    closeAllModals();
    showScreen("setup");
    renderSetup();
  });

  // Direct clicks on pickable cards/tokens OR targetable player mats
  els.playersGrid.addEventListener("click", (e) => {
    const pickEl = e.target.closest("[data-pick-player]");
    if (pickEl) {
      e.stopPropagation();
      handleHumanCardPick(
        Number(pickEl.dataset.pickPlayer),
        pickEl.dataset.pickZone,
        Number(pickEl.dataset.pickIdx)
      );
      return;
    }

    const mat = e.target.closest(".player-mat.is-targetable");
    if (mat) {
      handleHumanTargetSelect(Number(mat.dataset.playerIdx));
    }
  });

  els.playersGrid.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const pickEl = e.target.closest("[data-pick-player]");
    if (pickEl) {
      e.preventDefault();
      handleHumanCardPick(
        Number(pickEl.dataset.pickPlayer),
        pickEl.dataset.pickZone,
        Number(pickEl.dataset.pickIdx)
      );
      return;
    }
    const mat = e.target.closest(".player-mat.is-targetable");
    if (mat) {
      e.preventDefault();
      handleHumanTargetSelect(Number(mat.dataset.playerIdx));
    }
  });

  // Sticky Action Dock delegation
  els.actionDock.addEventListener("click", (e) => {
    if (!game) return;
    const targetBtn = e.target.closest("[data-target-idx]");
    if (targetBtn) {
      handleHumanTargetSelect(Number(targetBtn.dataset.targetIdx));
      return;
    }

    const id = e.target.closest("button")?.id;
    if (id === "dock-hit") {
      if (game.phase === "turn" && !game.players[game.turnIndex].isBot) {
        playerHit(game);
        afterStateStep();
      }
    } else if (id === "dock-stay") {
      if (game.phase === "turn" && !game.players[game.turnIndex].isBot && canStay(game.players[game.turnIndex])) {
        playerStay(game);
        afterStateStep();
      }
    } else if (id === "dock-flip3") {
      if (game.phase === "flip3" && game.flip3 && !game.players[game.flip3.targetIndex].isBot) {
        stepFlip3(game);
        afterStateStep();
      }
    } else if (id === "dock-cancel-swap") {
      clearSwapFirstPick(game);
      renderPlay();
    } else if (id === "dock-speed") {
      prefs.speed = prefs.speed === "fast" ? "normal" : "fast";
      savePrefs();
      renderActionDock();
    } else if (id === "dock-open-round") {
      openRoundSummaryModal();
    } else if (id === "dock-next-round") {
      handleNextRound();
    } else if (id === "dock-open-victory") {
      openVictoryModal();
    } else if (id === "dock-play-again") {
      startNewGame();
    }
  });

  document.querySelectorAll(".close-modal").forEach((btn) => {
    btn.addEventListener("click", () => {
      const m = $(btn.dataset.close);
      if (m?.open) m.close();
    });
  });

  for (const m of [els.modalRules, els.modalDeck, els.modalLog, els.modalRound, els.modalVictory]) {
    m.addEventListener("click", (e) => {
      if (e.target === m) m.close();
    });
  }

  els.btnInspectRound.addEventListener("click", () => els.modalRound.close());
  els.btnNextRound.addEventListener("click", handleNextRound);
  els.btnVictoryInspect.addEventListener("click", () => els.modalVictory.close());
  els.btnPlayAgain.addEventListener("click", startNewGame);
  els.btnVictorySetup.addEventListener("click", () => {
    closeAllModals();
    showScreen("setup");
    renderSetup();
  });

  window.addEventListener("keydown", (e) => {
    if (!game || document.body.dataset.screen !== "play") return;
    if (document.querySelector("dialog[open]")) return;
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;

    const k = e.key.toLowerCase();
    if (game.phase === "turn" && !game.players[game.turnIndex].isBot) {
      if (k === "h" || e.key === " ") {
        e.preventDefault();
        playerHit(game);
        afterStateStep();
      } else if (k === "s" && canStay(game.players[game.turnIndex])) {
        e.preventDefault();
        playerStay(game);
        afterStateStep();
      }
    } else if (game.phase === "flip3" && game.flip3 && !game.players[game.flip3.targetIndex].isBot) {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        stepFlip3(game);
        afterStateStep();
      }
    }
  });
}

// ==================== INIT ====================

syncSoundUi();
wireEvents();
renderSetup();
showScreen("setup");
