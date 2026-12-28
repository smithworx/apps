/* Flip 7 — Pure game rules & state machine (no DOM dependencies). */

export const CARD_KINDS = Object.freeze({
  NUMBER: "number",
  MODIFIER: "modifier",
  ACTION: "action",
});

export const ACTIONS = Object.freeze({
  FREEZE: "freeze",
  FLIP3: "flip3",
  SECOND_CHANCE: "second-chance",
});

export const FLIP7_TARGET = 7;
export const FLIP7_BONUS = 15;
export const DEFAULT_TARGET_SCORE = 200;

/**
 * Official 94-card Flip 7 deck:
 * - 79 Number cards: twelve 12s down to one 1, plus one 0
 * - 6 Modifier cards: +2, +4, +6, +8, +10, x2 (1 each)
 * - 9 Action cards: Freeze x3, Flip Three x3, Second Chance x3
 */
export function createDeck() {
  const cards = [];
  let id = 0;

  cards.push({ id: id++, kind: CARD_KINDS.NUMBER, value: 0, label: "0" });
  for (let n = 1; n <= 12; n++) {
    for (let copy = 0; copy < n; copy++) {
      cards.push({ id: id++, kind: CARD_KINDS.NUMBER, value: n, label: String(n) });
    }
  }

  for (const bonus of [2, 4, 6, 8, 10]) {
    cards.push({
      id: id++,
      kind: CARD_KINDS.MODIFIER,
      mod: `+${bonus}`,
      value: bonus,
      isMultiplier: false,
      label: `+${bonus}`,
    });
  }
  cards.push({
    id: id++,
    kind: CARD_KINDS.MODIFIER,
    mod: "x2",
    value: 2,
    isMultiplier: true,
    label: "×2",
  });

  for (let i = 0; i < 3; i++) {
    cards.push({ id: id++, kind: CARD_KINDS.ACTION, action: ACTIONS.FREEZE, label: "Freeze" });
  }
  for (let i = 0; i < 3; i++) {
    cards.push({ id: id++, kind: CARD_KINDS.ACTION, action: ACTIONS.FLIP3, label: "Flip Three" });
  }
  for (let i = 0; i < 3; i++) {
    cards.push({
      id: id++,
      kind: CARD_KINDS.ACTION,
      action: ACTIONS.SECOND_CHANCE,
      label: "Second Chance",
    });
  }

  return cards;
}

export function shuffle(list, rng = Math.random) {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Official Flip 7 scoring:
 * 1. Busted players score 0.
 * 2. Sum unique Number cards.
 * 3. Apply x2 modifier to the number sum (if held).
 * 4. Add +2/+4/+6/+8/+10 modifiers.
 * 5. Add +15 bonus if 7 unique Number cards were flipped.
 */
export function computeRoundScore(player) {
  if (player.status === "busted") return 0;

  let numberSum = 0;
  for (const c of player.numbers) numberSum += c.value;

  let hasX2 = false;
  let bonusSum = 0;
  for (const m of player.modifiers) {
    if (m.isMultiplier) hasX2 = true;
    else bonusSum += m.value;
  }

  const multiplied = hasX2 ? numberSum * 2 : numberSum;
  const flip7Bonus = player.numbers.length >= FLIP7_TARGET ? FLIP7_BONUS : 0;
  return multiplied + bonusSum + flip7Bonus;
}

export function describeScoreBreakdown(player) {
  if (player.status === "busted") {
    return { numberSum: 0, hasX2: false, multiplied: 0, bonusSum: 0, flip7Bonus: 0, total: 0 };
  }
  let numberSum = 0;
  for (const c of player.numbers) numberSum += c.value;
  let hasX2 = false;
  let bonusSum = 0;
  for (const m of player.modifiers) {
    if (m.isMultiplier) hasX2 = true;
    else bonusSum += m.value;
  }
  const multiplied = hasX2 ? numberSum * 2 : numberSum;
  const flip7Bonus = player.numbers.length >= FLIP7_TARGET ? FLIP7_BONUS : 0;
  return {
    numberSum,
    hasX2,
    multiplied,
    bonusSum,
    flip7Bonus,
    total: multiplied + bonusSum + flip7Bonus,
  };
}

export function canStay(player) {
  if (!player || player.status !== "active") return false;
  return player.numbers.length > 0 || player.modifiers.length > 0 || Boolean(player.secondChance);
}

export function getActivePlayerIndices(state) {
  const out = [];
  for (let i = 0; i < state.players.length; i++) {
    if (state.players[i].status === "active") out.push(i);
  }
  return out;
}

export function getEffectiveDrawPool(state) {
  return state.deck.length > 0 ? state.deck : state.discard;
}

/**
 * Exact public-information probabilities for a player's next draw.
 */
export function getHitOdds(state, playerIndex) {
  const player = state.players[playerIndex];
  const pool = getEffectiveDrawPool(state);
  const poolSize = pool.length;
  if (!player || poolSize === 0) {
    return {
      poolSize: 0,
      dupCount: 0,
      bustCount: 0,
      safeCount: 0,
      dupProb: 0,
      bustProb: 0,
      flip7Count: 0,
      flip7Prob: 0,
      hasSecondChance: Boolean(player?.secondChance),
      expectedDelta: 0,
    };
  }

  const owned = new Set(player.numbers.map((c) => c.value));
  const hasSC = Boolean(player.secondChance);
  const curScore = computeRoundScore(player);
  const hasX2 = player.modifiers.some((m) => m.isMultiplier);
  const curNumSum = player.numbers.reduce((s, c) => s + c.value, 0);
  const needOneForFlip7 = player.numbers.length === FLIP7_TARGET - 1;

  let dupCount = 0;
  let flip7Count = 0;
  let deltaSum = 0;

  for (const c of pool) {
    if (c.kind === CARD_KINDS.NUMBER) {
      if (owned.has(c.value)) {
        dupCount++;
        if (!hasSC) {
          deltaSum += -curScore;
        }
        // With Second Chance, duplicate is discarded cleanly (delta 0, loses shield).
      } else {
        const gain = c.value * (hasX2 ? 2 : 1) + (needOneForFlip7 ? FLIP7_BONUS : 0);
        if (needOneForFlip7) flip7Count++;
        deltaSum += gain;
      }
    } else if (c.kind === CARD_KINDS.MODIFIER) {
      if (c.isMultiplier) {
        deltaSum += hasX2 ? 0 : curNumSum;
      } else {
        deltaSum += c.value;
      }
    } else if (c.kind === CARD_KINDS.ACTION) {
      // Conservative neutral-to-slight positive value for drawing an action card
      if (c.action === ACTIONS.SECOND_CHANCE && !hasSC) {
        deltaSum += 4;
      }
    }
  }

  const bustCount = hasSC ? 0 : dupCount;
  return {
    poolSize,
    dupCount,
    bustCount,
    safeCount: poolSize - bustCount,
    dupProb: dupCount / poolSize,
    bustProb: bustCount / poolSize,
    flip7Count,
    flip7Prob: flip7Count / poolSize,
    hasSecondChance: hasSC,
    expectedDelta: deltaSum / poolSize,
  };
}

/**
 * Counts remaining cards in the current draw deck (or discard if deck is empty).
 */
export function getDeckBreakdown(state) {
  const pool = state.deck;
  const numbers = Array(13).fill(0);
  const modifiers = { "+2": 0, "+4": 0, "+6": 0, "+8": 0, "+10": 0, x2: 0 };
  const actions = { freeze: 0, flip3: 0, "second-chance": 0 };

  for (const c of pool) {
    if (c.kind === CARD_KINDS.NUMBER) numbers[c.value]++;
    else if (c.kind === CARD_KINDS.MODIFIER) modifiers[c.mod]++;
    else if (c.kind === CARD_KINDS.ACTION) actions[c.action]++;
  }

  return {
    deckCount: state.deck.length,
    discardCount: state.discard.length,
    numbers,
    modifiers,
    actions,
  };
}

function makePlayer(spec, index) {
  return {
    id: spec.id || `p${index + 1}`,
    name: (spec.name || `Player ${index + 1}`).trim() || `Player ${index + 1}`,
    isBot: Boolean(spec.isBot),
    botStyle: spec.botStyle || "balanced",
    totalScore: 0,
    status: "active",
    numbers: [],
    bustCard: null,
    modifiers: [],
    secondChance: null,
    actions: [],
    roundScore: 0,
    stats: {
      flip7s: 0,
      busts: 0,
      freezesPlayed: 0,
      flip3sPlayed: 0,
      secondChancesUsed: 0,
      bestRound: 0,
      hits: 0,
      stays: 0,
    },
  };
}

function resetPlayerForRound(p) {
  p.status = "active";
  p.numbers = [];
  p.bustCard = null;
  p.modifiers = [];
  p.secondChance = null;
  p.actions = [];
  p.roundScore = 0;
}

export function createGame(playerSpecs, options = {}, rng = Math.random) {
  if (!Array.isArray(playerSpecs) || playerSpecs.length < 2) {
    throw new Error("Flip 7 requires at least 2 players.");
  }

  const targetScore = Number(options.targetScore) || DEFAULT_TARGET_SCORE;
  const players = playerSpecs.map((spec, idx) => makePlayer(spec, idx));
  const dealerIndex =
    typeof options.dealerIndex === "number"
      ? ((options.dealerIndex % players.length) + players.length) % players.length
      : 0;

  const state = {
    version: 1,
    targetScore,
    round: 1,
    dealerIndex,
    phase: "dealing", // 'dealing' | 'turn' | 'choose-target' | 'flip3' | 'round-over' | 'game-over'
    turnIndex: dealerIndex,
    players,
    deck: shuffle(createDeck(), rng),
    discard: [],
    dealQueue: buildDealOrder(dealerIndex, players.length),
    flip3: null,
    pendingTarget: null,
    actionQueue: [],
    resumeAfterAction: { mode: "dealing" },
    lastEvent: null,
    roundSummary: null,
    winnerIndices: [],
    isTiebreaker: false,
    log: [],
    eventSeq: 0,
  };

  pushLog(state, `Round 1 begins — ${players[dealerIndex].name} deals.`);
  return state;
}

function buildDealOrder(dealerIndex, count) {
  const order = [];
  for (let offset = 0; offset < count; offset++) {
    order.push((dealerIndex + offset) % count);
  }
  return order;
}

function pushLog(state, text, tone = "info") {
  state.log.unshift({ id: ++state.eventSeq, round: state.round, text, tone });
  if (state.log.length > 80) state.log.length = 80;
}

function setEvent(state, evt) {
  state.lastEvent = { id: ++state.eventSeq, ...evt };
  return state.lastEvent;
}

function drawCard(state, rng = Math.random) {
  if (state.deck.length === 0) {
    if (state.discard.length === 0) return null;
    state.deck = shuffle(state.discard, rng);
    state.discard = [];
    pushLog(state, `Deck reshuffled from ${state.deck.length} discarded cards.`, "deck");
  }
  return state.deck.pop();
}

function nextActiveAfter(state, fromIndex) {
  const n = state.players.length;
  for (let step = 1; step <= n; step++) {
    const idx = (fromIndex + step) % n;
    if (state.players[idx].status === "active") return idx;
  }
  return -1;
}

function firstActiveFrom(state, startIndex) {
  const n = state.players.length;
  for (let step = 0; step < n; step++) {
    const idx = (startIndex + step) % n;
    if (state.players[idx].status === "active") return idx;
  }
  return -1;
}

function eligibleSecondChanceRecipients(state, giverIndex) {
  const out = [];
  for (let i = 0; i < state.players.length; i++) {
    if (i === giverIndex) continue;
    const p = state.players[i];
    if (p.status === "active" && !p.secondChance) out.push(i);
  }
  return out;
}

/**
 * Resolves a single card dealt to `playerIndex`.
 * `context` is either `'deal'`, `'hit'`, or `'flip3'`.
 */
function applyCardToPlayer(state, playerIndex, card, context) {
  const player = state.players[playerIndex];

  if (card.kind === CARD_KINDS.NUMBER) {
    const duplicate = player.numbers.find((c) => c.value === card.value);
    if (duplicate) {
      if (player.secondChance) {
        // Saved by Second Chance!
        const sc = player.secondChance;
        player.secondChance = null;
        state.discard.push(sc, card);
        player.stats.secondChancesUsed++;
        const msg = `${player.name} drew duplicate ${card.label} — Second Chance saved them!`;
        pushLog(state, msg, "save");
        setEvent(state, {
          type: "second-chance-save",
          playerIndex,
          card,
          message: msg,
        });
        return { outcome: "saved" };
      }

      // BUST!
      player.bustCard = card;
      player.status = "busted";
      player.roundScore = 0;
      player.stats.busts++;
      const msg = `${player.name} drew duplicate ${card.label} and BUSTED!`;
      pushLog(state, msg, "bust");
      setEvent(state, {
        type: "bust",
        playerIndex,
        card,
        message: msg,
      });
      return { outcome: "busted" };
    }

    // Unique number card
    player.numbers.push(card);
    player.roundScore = computeRoundScore(player);

    if (player.numbers.length >= FLIP7_TARGET) {
      player.status = "flip7";
      player.roundScore = computeRoundScore(player);
      player.stats.flip7s++;
      const msg = `${player.name} FLIPPED 7 with ${card.label}! (+${FLIP7_BONUS} bonus → ${player.roundScore} pts)`;
      pushLog(state, msg, "flip7");
      setEvent(state, {
        type: "flip7",
        playerIndex,
        card,
        message: msg,
      });
      return { outcome: "flip7" };
    }

    const msg = `${player.name} drew ${card.label} (${player.roundScore} pts)`;
    pushLog(state, msg, "draw");
    setEvent(state, {
      type: "number",
      playerIndex,
      card,
      message: msg,
    });
    return { outcome: "continue" };
  }

  if (card.kind === CARD_KINDS.MODIFIER) {
    player.modifiers.push(card);
    player.roundScore = computeRoundScore(player);
    const msg = `${player.name} drew ${card.label} modifier (${player.roundScore} pts)`;
    pushLog(state, msg, "modifier");
    setEvent(state, {
      type: "modifier",
      playerIndex,
      card,
      message: msg,
    });
    return { outcome: "continue" };
  }

  // Action card
  if (card.action === ACTIONS.SECOND_CHANCE) {
    if (!player.secondChance) {
      player.secondChance = card;
      const msg = `${player.name} drew Second Chance — kept for protection!`;
      pushLog(state, msg, "action");
      setEvent(state, {
        type: "second-chance-keep",
        playerIndex,
        card,
        message: msg,
      });
      return { outcome: "continue" };
    }

    // Already holds Second Chance — must gift to another active player without one, or discard
    const eligible = eligibleSecondChanceRecipients(state, playerIndex);
    if (eligible.length === 0) {
      state.discard.push(card);
      const msg = `${player.name} drew a second Second Chance — no eligible player, discarded.`;
      pushLog(state, msg, "action");
      setEvent(state, {
        type: "second-chance-discard",
        playerIndex,
        card,
        message: msg,
      });
      return { outcome: "continue" };
    }

    state.phase = "choose-target";
    state.pendingTarget = {
      card,
      chooserIndex: playerIndex,
      eligibleIndices: eligible,
      reason: "second-chance-gift",
    };
    const msg = `${player.name} drew an extra Second Chance — choose an active player to gift it to.`;
    pushLog(state, msg, "action");
    setEvent(state, {
      type: "choose-target",
      playerIndex,
      card,
      reason: "second-chance-gift",
      message: msg,
    });
    return { outcome: "needs-target" };
  }

  // Freeze or Flip Three
  if (context === "flip3") {
    // Official rule: Freeze or Flip Three revealed during Flip Three is deferred
    // and resolved AFTER all three cards are drawn (only if the player doesn't bust).
    state.flip3.queuedActions.push(card);
    const msg = `${player.name} flipped ${card.label} during Flip Three — queued until after the 3 cards.`;
    pushLog(state, msg, "action");
    setEvent(state, {
      type: "action-queued",
      playerIndex,
      card,
      message: msg,
    });
    return { outcome: "queued" };
  }

  // Immediate target selection for Freeze or Flip Three
  const eligible = getActivePlayerIndices(state);
  if (eligible.length === 0) {
    state.discard.push(card);
    return { outcome: "continue" };
  }

  state.phase = "choose-target";
  state.pendingTarget = {
    card,
    chooserIndex: playerIndex,
    eligibleIndices: eligible,
    reason: card.action,
  };
  const msg = `${player.name} drew ${card.label} — choose an active player!`;
  pushLog(state, msg, "action");
  setEvent(state, {
    type: "choose-target",
    playerIndex,
    card,
    reason: card.action,
    message: msg,
  });
  return { outcome: "needs-target" };
}

/**
 * Central flow dispatcher once an atomic step or target choice completes.
 */
function continueFlow(state) {
  // 1. If a Flip Three still has cards left to draw (e.g. returning after gifting a Second Chance)
  if (state.flip3 && state.flip3.remaining > 0) {
    const target = state.players[state.flip3.targetIndex];
    if (target.status === "active") {
      state.phase = "flip3";
      return state;
    }
    // Target is no longer active; drop any queued actions
    if (state.flip3.queuedActions.length) {
      state.discard.push(...state.flip3.queuedActions);
    }
    state.flip3 = null;
  }

  // 2. If Flip Three just finished all 3 draws without busting/flip7, move its queued actions into actionQueue
  if (state.flip3 && state.flip3.remaining === 0) {
    const { targetIndex, queuedActions } = state.flip3;
    state.flip3 = null;
    if (queuedActions.length > 0) {
      const items = queuedActions.map((card) => ({ card, chooserIndex: targetIndex }));
      state.actionQueue.unshift(...items);
    }
  }

  // 3. Check if any active players remain
  const active = getActivePlayerIndices(state);
  if (active.length === 0) {
    // Discard any orphaned queued actions
    while (state.actionQueue.length) {
      state.discard.push(state.actionQueue.shift().card);
    }
    return finishRound(state, "all-done");
  }

  // 4. Resolve next deferred action from actionQueue (e.g. Freeze/Flip3 revealed during Flip Three)
  while (state.actionQueue.length > 0) {
    const nextAction = state.actionQueue.shift();
    const eligible = getActivePlayerIndices(state);
    if (eligible.length === 0) {
      state.discard.push(nextAction.card);
      return finishRound(state, "all-done");
    }
    state.phase = "choose-target";
    state.pendingTarget = {
      card: nextAction.card,
      chooserIndex: nextAction.chooserIndex,
      eligibleIndices: eligible,
      reason: nextAction.card.action,
    };
    const chooser = state.players[nextAction.chooserIndex];
    const msg = `${chooser.name} now resolves queued ${nextAction.card.label} — choose an active player!`;
    pushLog(state, msg, "action");
    setEvent(state, {
      type: "choose-target",
      playerIndex: nextAction.chooserIndex,
      card: nextAction.card,
      reason: nextAction.card.action,
      message: msg,
    });
    return state;
  }

  // 5. Resume dealing if initial deal still has seats left
  if (state.resumeAfterAction?.mode === "dealing") {
    // Prune any seats that are no longer active (e.g. frozen/busted before their initial card)
    while (state.dealQueue.length > 0 && state.players[state.dealQueue[0]].status !== "active") {
      state.dealQueue.shift();
    }
    if (state.dealQueue.length > 0) {
      state.phase = "dealing";
      return state;
    }
    // Initial deal complete! Start normal turns from Dealer (first active from dealerIndex)
    const first = firstActiveFrom(state, state.dealerIndex);
    if (first === -1) return finishRound(state, "all-done");
    state.phase = "turn";
    state.turnIndex = first;
    state.resumeAfterAction = null;
    return state;
  }

  // 6. Advance turn from previous turn player
  const fromIdx =
    state.resumeAfterAction?.mode === "advance-turn"
      ? state.resumeAfterAction.fromIndex
      : state.turnIndex;
  state.resumeAfterAction = null;
  const next = nextActiveAfter(state, fromIdx);
  if (next === -1) return finishRound(state, "all-done");
  state.phase = "turn";
  state.turnIndex = next;
  return state;
}

/**
 * Deals one card in the initial deal sequence.
 */
export function stepDeal(state, rng = Math.random) {
  if (state.phase !== "dealing") {
    throw new Error(`Cannot stepDeal in phase "${state.phase}"`);
  }

  // Skip players already frozen/busted during an earlier initial-deal action
  while (state.dealQueue.length > 0 && state.players[state.dealQueue[0]].status !== "active") {
    state.dealQueue.shift();
  }

  if (state.dealQueue.length === 0) {
    return continueFlow(state);
  }

  const playerIndex = state.dealQueue.shift();
  const card = drawCard(state, rng);
  if (!card) {
    return finishRound(state, "deck-exhausted");
  }

  state.resumeAfterAction = { mode: "dealing" };
  const res = applyCardToPlayer(state, playerIndex, card, "deal");

  if (res.outcome === "flip7") {
    return finishRound(state, "flip7", playerIndex);
  }
  if (res.outcome === "needs-target") {
    return state;
  }

  return continueFlow(state);
}

/**
 * Current turn player chooses to HIT (draw 1 card).
 */
export function playerHit(state, rng = Math.random) {
  if (state.phase !== "turn") {
    throw new Error(`Cannot hit in phase "${state.phase}"`);
  }

  const playerIndex = state.turnIndex;
  const player = state.players[playerIndex];
  if (player.status !== "active") {
    throw new Error(`Player ${player.name} is not active.`);
  }

  const card = drawCard(state, rng);
  if (!card) {
    return finishRound(state, "deck-exhausted");
  }

  player.stats.hits++;
  state.resumeAfterAction = { mode: "advance-turn", fromIndex: playerIndex };
  const res = applyCardToPlayer(state, playerIndex, card, "hit");

  if (res.outcome === "flip7") {
    return finishRound(state, "flip7", playerIndex);
  }
  if (res.outcome === "needs-target") {
    return state;
  }

  return continueFlow(state);
}

/**
 * Current turn player chooses to STAY (bank points and exit round).
 */
export function playerStay(state) {
  if (state.phase !== "turn") {
    throw new Error(`Cannot stay in phase "${state.phase}"`);
  }

  const playerIndex = state.turnIndex;
  const player = state.players[playerIndex];
  if (!canStay(player)) {
    throw new Error(`Player ${player.name} must have at least one card before staying.`);
  }

  player.status = "stayed";
  player.roundScore = computeRoundScore(player);
  player.stats.stays++;

  const msg = `${player.name} stayed and banked ${player.roundScore} pts.`;
  pushLog(state, msg, "stay");
  setEvent(state, {
    type: "stay",
    playerIndex,
    points: player.roundScore,
    message: msg,
  });

  state.resumeAfterAction = { mode: "advance-turn", fromIndex: playerIndex };
  return continueFlow(state);
}

/**
 * Chooses a target for a pending Action card (Freeze, Flip Three, or extra Second Chance).
 */
export function chooseTarget(state, targetIndex) {
  if (state.phase !== "choose-target" || !state.pendingTarget) {
    throw new Error(`No pending target selection in phase "${state.phase}"`);
  }

  const { card, chooserIndex, eligibleIndices, reason } = state.pendingTarget;
  if (!eligibleIndices.includes(targetIndex)) {
    throw new Error(`Invalid target index ${targetIndex}`);
  }

  const chooser = state.players[chooserIndex];
  const target = state.players[targetIndex];
  state.pendingTarget = null;

  if (reason === "second-chance-gift") {
    target.secondChance = card;
    const msg = `${chooser.name} gave Second Chance to ${target.name}!`;
    pushLog(state, msg, "action");
    setEvent(state, {
      type: "second-chance-gifted",
      playerIndex: chooserIndex,
      targetIndex,
      card,
      message: msg,
    });
    return continueFlow(state);
  }

  if (reason === ACTIONS.FREEZE) {
    target.actions.push(card);
    target.status = "frozen";
    target.roundScore = computeRoundScore(target);
    chooser.stats.freezesPlayed++;
    const who = chooserIndex === targetIndex ? "themselves" : target.name;
    const msg = `${chooser.name} played Freeze on ${who} — ${target.name} banks ${target.roundScore} pts and is out!`;
    pushLog(state, msg, "freeze");
    setEvent(state, {
      type: "freeze",
      playerIndex: chooserIndex,
      targetIndex,
      card,
      points: target.roundScore,
      message: msg,
    });
    return continueFlow(state);
  }

  if (reason === ACTIONS.FLIP3) {
    target.actions.push(card);
    chooser.stats.flip3sPlayed++;
    state.flip3 = {
      targetIndex,
      remaining: 3,
      total: 3,
      queuedActions: [],
    };
    state.phase = "flip3";
    const who = chooserIndex === targetIndex ? "themselves" : target.name;
    const msg = `${chooser.name} played Flip Three on ${who} — ${target.name} must flip 3 cards!`;
    pushLog(state, msg, "flip3");
    setEvent(state, {
      type: "flip3-start",
      playerIndex: chooserIndex,
      targetIndex,
      card,
      message: msg,
    });
    return state;
  }

  return continueFlow(state);
}

/**
 * Draws the next card of an active Flip Three sequence.
 */
export function stepFlip3(state, rng = Math.random) {
  if (state.phase !== "flip3" || !state.flip3) {
    throw new Error(`Cannot stepFlip3 in phase "${state.phase}"`);
  }

  const { targetIndex } = state.flip3;
  const card = drawCard(state, rng);
  if (!card) {
    if (state.flip3.queuedActions.length) {
      state.discard.push(...state.flip3.queuedActions);
    }
    state.flip3 = null;
    return finishRound(state, "deck-exhausted");
  }

  state.flip3.remaining--;
  const res = applyCardToPlayer(state, targetIndex, card, "flip3");

  if (res.outcome === "flip7") {
    if (state.flip3.queuedActions.length) {
      state.discard.push(...state.flip3.queuedActions);
    }
    state.flip3 = null;
    return finishRound(state, "flip7", targetIndex);
  }

  if (res.outcome === "busted") {
    // Official rule: if player busts during Flip Three, stop immediately and do NOT resolve deferred actions
    if (state.flip3.queuedActions.length) {
      state.discard.push(...state.flip3.queuedActions);
    }
    state.flip3 = null;
    return continueFlow(state);
  }

  if (res.outcome === "needs-target") {
    // Extra Second Chance gifted mid-Flip Three; state.flip3 remains intact with updated remaining count
    return state;
  }

  if (state.flip3.remaining > 0) {
    // More cards left in this Flip Three
    return state;
  }

  // All 3 cards flipped safely! Continue flow to resolve any queued Freeze/Flip Three actions
  return continueFlow(state);
}

function finishRound(state, reason, flip7PlayerIndex = -1) {
  // Discard any unplayed pending/queued action cards
  if (state.pendingTarget) {
    state.discard.push(state.pendingTarget.card);
    state.pendingTarget = null;
  }
  if (state.flip3) {
    state.discard.push(...state.flip3.queuedActions);
    state.flip3 = null;
  }
  while (state.actionQueue.length) {
    state.discard.push(state.actionQueue.shift().card);
  }

  const rows = [];
  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    const pts = computeRoundScore(p);
    p.roundScore = pts;
    p.totalScore += pts;
    if (pts > p.stats.bestRound) p.stats.bestRound = pts;

    rows.push({
      playerIndex: i,
      name: p.name,
      status: p.status,
      roundScore: pts,
      totalScore: p.totalScore,
      breakdown: describeScoreBreakdown(p),
      cardCount: p.numbers.length,
    });
  }

  state.roundSummary = {
    round: state.round,
    reason,
    flip7PlayerIndex,
    rows,
  };

  // Check end-of-game condition (first round where >= 1 player reaches targetScore, unique leader wins)
  const maxScore = Math.max(...state.players.map((p) => p.totalScore));
  if (maxScore >= state.targetScore) {
    const leaders = [];
    for (let i = 0; i < state.players.length; i++) {
      if (state.players[i].totalScore === maxScore) leaders.push(i);
    }

    if (leaders.length === 1) {
      state.winnerIndices = leaders;
      state.phase = "game-over";
      state.isTiebreaker = false;
      const winner = state.players[leaders[0]];
      pushLog(state, `${winner.name} wins the game with ${winner.totalScore} points!`, "win");
      return state;
    }

    // Tied at >= targetScore: official rule -> everyone plays another round!
    state.isTiebreaker = true;
    state.phase = "round-over";
    const names = leaders.map((idx) => state.players[idx].name).join(" & ");
    pushLog(state, `Tiebreaker! ${names} are tied at ${maxScore} pts — everyone plays another round!`, "win");
    return state;
  }

  state.phase = "round-over";
  pushLog(state, `Round ${state.round} complete.`, "info");
  return state;
}

/**
 * Clears table cards into the discard pile (does NOT shuffle back into deck),
 * rotates Dealer one seat to the left, and begins the next round.
 */
export function startNextRound(state) {
  if (state.phase !== "round-over") {
    throw new Error(`Cannot startNextRound in phase "${state.phase}"`);
  }

  // Move all cards from every player's table space into the discard pile
  for (const p of state.players) {
    state.discard.push(...p.numbers);
    if (p.bustCard) state.discard.push(p.bustCard);
    state.discard.push(...p.modifiers);
    if (p.secondChance) state.discard.push(p.secondChance);
    state.discard.push(...p.actions);
    resetPlayerForRound(p);
  }

  state.round += 1;
  state.dealerIndex = (state.dealerIndex + 1) % state.players.length;
  state.turnIndex = state.dealerIndex;
  state.dealQueue = buildDealOrder(state.dealerIndex, state.players.length);
  state.flip3 = null;
  state.pendingTarget = null;
  state.actionQueue = [];
  state.resumeAfterAction = { mode: "dealing" };
  state.roundSummary = null;
  state.phase = "dealing";

  const dealer = state.players[state.dealerIndex];
  const label = state.isTiebreaker ? `Tiebreaker Round ${state.round}` : `Round ${state.round}`;
  pushLog(state, `${label} begins — ${dealer.name} deals.`, "info");
  setEvent(state, {
    type: "new-round",
    round: state.round,
    dealerIndex: state.dealerIndex,
    message: `${label} — ${dealer.name} deals.`,
  });

  return state;
}

/**
 * Returns total cards accounted for across deck, discard, players, and pending queues.
 * Useful as an invariant check in tests (always 94).
 */
export function countAllCards(state) {
  let n = state.deck.length + state.discard.length;
  if (state.pendingTarget?.card) n += 1;
  if (state.flip3) n += state.flip3.queuedActions.length;
  n += state.actionQueue.length;
  for (const p of state.players) {
    n += p.numbers.length;
    if (p.bustCard) n += 1;
    n += p.modifiers.length;
    if (p.secondChance) n += 1;
    n += p.actions.length;
  }
  return n;
}
