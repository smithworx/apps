/* Flip 7 — Pure game rules & state machine (Classic + With a Vengeance, no DOM dependencies). */

export const EDITIONS = Object.freeze({
  CLASSIC: "classic",
  VENGEANCE: "vengeance",
});

export const CARD_KINDS = Object.freeze({
  NUMBER: "number",
  MODIFIER: "modifier",
  ACTION: "action",
});

export const SPECIALS = Object.freeze({
  THE_ZERO: "the-zero",
  UNLUCKY_7: "unlucky-7",
  LUCKY_13: "lucky-13",
});

export const ACTIONS = Object.freeze({
  // Classic
  FREEZE: "freeze",
  FLIP3: "flip3",
  SECOND_CHANCE: "second-chance",
  // With a Vengeance
  JUST_ONE_MORE: "just-one-more",
  FLIP4: "flip4",
  SWAP: "swap",
  STEAL: "steal",
  DISCARD: "discard",
});

export const FLIP7_TARGET = 7;
export const FLIP7_BONUS = 15;
export const DEFAULT_TARGET_SCORE = 200;

/**
 * Official decks:
 * - Classic (94 cards):
 *   79 Numbers (one 0, one 1, two 2s ... twelve 12s)
 *   6 Modifiers (+2, +4, +6, +8, +10, x2)
 *   9 Actions (Freeze x3, Flip Three x3, Second Chance x3)
 * - With a Vengeance (108 cards):
 *   92 Numbers (The Zero x1, one 1 ... six 7s + Unlucky 7 x1 ... twelve 13s + Lucky 13 x1)
 *   6 Negative Modifiers (-2, -4, -6, -8, -10, ÷2)
 *   10 Actions (Just One More! x2, Flip Four! x2, Swap x2, Steal x2, Discard x2)
 */
export function createDeck(edition = EDITIONS.CLASSIC) {
  const cards = [];
  let id = 0;

  if (edition === EDITIONS.VENGEANCE) {
    cards.push({
      id: id++,
      kind: CARD_KINDS.NUMBER,
      value: 0,
      special: SPECIALS.THE_ZERO,
      label: "0",
    });

    for (let n = 1; n <= 13; n++) {
      for (let copy = 0; copy < n; copy++) {
        let special = null;
        if (n === 7 && copy === 0) special = SPECIALS.UNLUCKY_7;
        else if (n === 13 && copy === 0) special = SPECIALS.LUCKY_13;
        cards.push({
          id: id++,
          kind: CARD_KINDS.NUMBER,
          value: n,
          special,
          label: String(n),
        });
      }
    }

    for (const penalty of [2, 4, 6, 8, 10]) {
      cards.push({
        id: id++,
        kind: CARD_KINDS.MODIFIER,
        mod: `-${penalty}`,
        value: -penalty,
        isMultiplier: false,
        isDivider: false,
        isNegative: true,
        label: `−${penalty}`,
      });
    }
    cards.push({
      id: id++,
      kind: CARD_KINDS.MODIFIER,
      mod: "÷2",
      value: 2,
      isMultiplier: false,
      isDivider: true,
      isNegative: true,
      label: "÷2",
    });

    const vActions = [
      [ACTIONS.JUST_ONE_MORE, "Just One More!"],
      [ACTIONS.FLIP4, "Flip Four!"],
      [ACTIONS.SWAP, "Swap"],
      [ACTIONS.STEAL, "Steal"],
      [ACTIONS.DISCARD, "Discard"],
    ];
    for (const [action, label] of vActions) {
      for (let i = 0; i < 2; i++) {
        cards.push({ id: id++, kind: CARD_KINDS.ACTION, action, label });
      }
    }

    return cards;
  }

  // Classic 94-card deck
  cards.push({ id: id++, kind: CARD_KINDS.NUMBER, value: 0, special: null, label: "0" });
  for (let n = 1; n <= 12; n++) {
    for (let copy = 0; copy < n; copy++) {
      cards.push({ id: id++, kind: CARD_KINDS.NUMBER, value: n, special: null, label: String(n) });
    }
  }

  for (const bonus of [2, 4, 6, 8, 10]) {
    cards.push({
      id: id++,
      kind: CARD_KINDS.MODIFIER,
      mod: `+${bonus}`,
      value: bonus,
      isMultiplier: false,
      isDivider: false,
      isNegative: false,
      label: `+${bonus}`,
    });
  }
  cards.push({
    id: id++,
    kind: CARD_KINDS.MODIFIER,
    mod: "x2",
    value: 2,
    isMultiplier: true,
    isDivider: false,
    isNegative: false,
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

export function hasSpecial(player, special) {
  return Boolean(player?.numbers?.some((c) => c.special === special));
}

/**
 * Checks whether adding `card` (a NUMBER card) to `player` creates an illegal duplicate.
 * - Unlucky 7 NEVER busts on arrival (its wipe effect runs first).
 * - Lucky 13 allows holding up to TWO 13s (third 13 busts).
 */
export function isDuplicateNumberForPlayer(player, card) {
  if (!card || card.kind !== CARD_KINDS.NUMBER) return false;
  if (card.special === SPECIALS.UNLUCKY_7) return false;

  const existing = player.numbers.filter((c) => c.value === card.value).length;
  if (existing === 0) return false;

  if (card.value === 13 && (card.special === SPECIALS.LUCKY_13 || hasSpecial(player, SPECIALS.LUCKY_13))) {
    return existing >= 2;
  }
  return true;
}

/**
 * Official scoring for both Classic and With a Vengeance:
 * - Busted -> 0.
 * - Holding The Zero without Flip 7 -> 0.
 * - Sum Number cards.
 * - Classic x2 doubles number sum; Vengeance ÷2 halves number sum (rounded down).
 * - Apply additive (+2..+10) or subtractive (-2..-10) modifiers; floor at 0.
 * - Add +15 bonus if 7+ Number cards (Lucky 13 pair both count).
 */
export function describeScoreBreakdown(player) {
  if (player.status === "busted") {
    return {
      numberSum: 0,
      hasX2: false,
      hasDiv2: false,
      zeroed: false,
      multiplied: 0,
      bonusSum: 0,
      flip7Bonus: 0,
      total: 0,
    };
  }

  const isFlip7 = player.numbers.length >= FLIP7_TARGET;
  if (hasSpecial(player, SPECIALS.THE_ZERO) && !isFlip7) {
    return {
      numberSum: 0,
      hasX2: false,
      hasDiv2: false,
      zeroed: true,
      multiplied: 0,
      bonusSum: 0,
      flip7Bonus: 0,
      total: 0,
    };
  }

  let numberSum = 0;
  for (const c of player.numbers) numberSum += c.value;

  let hasX2 = false;
  let hasDiv2 = false;
  let bonusSum = 0;
  for (const m of player.modifiers) {
    if (m.isMultiplier) hasX2 = true;
    else if (m.isDivider) hasDiv2 = true;
    else bonusSum += m.value;
  }

  let multiplied = numberSum;
  if (hasX2) multiplied = numberSum * 2;
  if (hasDiv2) multiplied = Math.floor(multiplied / 2);

  const afterMods = Math.max(0, multiplied + bonusSum);
  const flip7Bonus = isFlip7 ? FLIP7_BONUS : 0;

  return {
    numberSum,
    hasX2,
    hasDiv2,
    zeroed: false,
    multiplied,
    bonusSum,
    flip7Bonus,
    total: afterMods + flip7Bonus,
  };
}

export function computeRoundScore(player) {
  return describeScoreBreakdown(player).total;
}

export function canStay(player) {
  if (!player || player.status !== "active") return false;
  // With a Vengeance: holding The Zero forces you to keep hitting on your turn!
  if (hasSpecial(player, SPECIALS.THE_ZERO)) return false;
  return player.numbers.length > 0 || player.modifiers.length > 0 || Boolean(player.secondChance);
}

export function getActivePlayerIndices(state) {
  const out = [];
  for (let i = 0; i < state.players.length; i++) {
    if (state.players[i].status === "active") out.push(i);
  }
  return out;
}

export function getNonBustedPlayerIndices(state) {
  const out = [];
  for (let i = 0; i < state.players.length; i++) {
    if (state.players[i].status !== "busted") out.push(i);
  }
  return out;
}

export function getEffectiveDrawPool(state) {
  return state.deck.length > 0 ? state.deck : state.discard;
}

/**
 * Lists all face-up cards (numbers & modifiers) currently owned by non-busted players.
 * Optional `excludePlayerIndex` filters out one player (e.g. Steal cannot target self; Swap step 2 cannot target same player).
 */
export function getTargetableTableCards(state, excludePlayerIndex = -1) {
  const out = [];
  for (let pi = 0; pi < state.players.length; pi++) {
    if (pi === excludePlayerIndex) continue;
    const p = state.players[pi];
    if (p.status === "busted") continue;
    for (let ci = 0; ci < p.numbers.length; ci++) {
      out.push({ playerIndex: pi, zone: "numbers", cardIndex: ci, card: p.numbers[ci] });
    }
    for (let ci = 0; ci < p.modifiers.length; ci++) {
      out.push({ playerIndex: pi, zone: "modifiers", cardIndex: ci, card: p.modifiers[ci] });
    }
  }
  return out;
}

/**
 * Exact public-information probabilities for a player's next draw (supports both Classic and Vengeance).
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

  const hasSC = Boolean(player.secondChance);
  const curScore = computeRoundScore(player);
  const hasX2 = player.modifiers.some((m) => m.isMultiplier);
  const hasDiv2 = player.modifiers.some((m) => m.isDivider);
  const curNumSum = player.numbers.reduce((s, c) => s + c.value, 0);
  const needOneForFlip7 = player.numbers.length === FLIP7_TARGET - 1;
  const isVengeance = state.edition === EDITIONS.VENGEANCE;

  let dupCount = 0;
  let flip7Count = 0;
  let deltaSum = 0;

  for (const c of pool) {
    if (c.kind === CARD_KINDS.NUMBER) {
      if (c.special === SPECIALS.UNLUCKY_7) {
        // Wipes board down to 7 (never busts)
        deltaSum += 7 - curScore;
      } else if (isDuplicateNumberForPlayer(player, c)) {
        dupCount++;
        if (!hasSC) deltaSum += -curScore;
      } else if (c.special === SPECIALS.THE_ZERO) {
        if (needOneForFlip7) {
          flip7Count++;
          deltaSum += FLIP7_BONUS;
        } else {
          deltaSum += -curScore;
        }
      } else {
        const mult = hasX2 ? 2 : hasDiv2 ? 0.5 : 1;
        const gain = c.value * mult + (needOneForFlip7 ? FLIP7_BONUS : 0);
        if (needOneForFlip7) flip7Count++;
        deltaSum += gain;
      }
    } else if (c.kind === CARD_KINDS.MODIFIER) {
      if (isVengeance) {
        // In Vengeance you can play negative modifiers on opponents (slight positive/neutral unless solo!)
        const othersLeft = getNonBustedPlayerIndices(state).length > 1;
        if (othersLeft) {
          deltaSum += 2;
        } else if (c.isDivider) {
          deltaSum += -Math.ceil(curNumSum / 2);
        } else {
          deltaSum += Math.max(-curScore, c.value);
        }
      } else if (c.isMultiplier) {
        deltaSum += hasX2 ? 0 : curNumSum;
      } else {
        deltaSum += c.value;
      }
    } else if (c.kind === CARD_KINDS.ACTION) {
      if (c.action === ACTIONS.SECOND_CHANCE && !hasSC) {
        deltaSum += 4;
      } else if (isVengeance) {
        deltaSum += 1.5;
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
 * Counts remaining cards in the current draw deck for the Deck Breakdown modal.
 */
export function getDeckBreakdown(state) {
  const isVengeance = state.edition === EDITIONS.VENGEANCE;
  const maxNum = isVengeance ? 13 : 12;
  const numbers = Array(maxNum + 1).fill(0);
  const specials = {
    [SPECIALS.THE_ZERO]: 0,
    [SPECIALS.UNLUCKY_7]: 0,
    [SPECIALS.LUCKY_13]: 0,
  };
  const modifiers = isVengeance
    ? { "-2": 0, "-4": 0, "-6": 0, "-8": 0, "-10": 0, "÷2": 0 }
    : { "+2": 0, "+4": 0, "+6": 0, "+8": 0, "+10": 0, x2: 0 };
  const actions = isVengeance
    ? {
        [ACTIONS.JUST_ONE_MORE]: 0,
        [ACTIONS.FLIP4]: 0,
        [ACTIONS.SWAP]: 0,
        [ACTIONS.STEAL]: 0,
        [ACTIONS.DISCARD]: 0,
      }
    : {
        [ACTIONS.FREEZE]: 0,
        [ACTIONS.FLIP3]: 0,
        [ACTIONS.SECOND_CHANCE]: 0,
      };

  for (const c of state.deck) {
    if (c.kind === CARD_KINDS.NUMBER) {
      numbers[c.value]++;
      if (c.special && specials[c.special] !== undefined) specials[c.special]++;
    } else if (c.kind === CARD_KINDS.MODIFIER) {
      if (modifiers[c.mod] !== undefined) modifiers[c.mod]++;
    } else if (c.kind === CARD_KINDS.ACTION) {
      if (actions[c.action] !== undefined) actions[c.action]++;
    }
  }

  return {
    edition: state.edition || EDITIONS.CLASSIC,
    maxNum,
    deckCount: state.deck.length,
    discardCount: state.discard.length,
    numbers,
    specials,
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
      takeThatsPlayed: 0,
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

  const edition = options.edition === EDITIONS.VENGEANCE ? EDITIONS.VENGEANCE : EDITIONS.CLASSIC;
  const targetScore = Number(options.targetScore) || DEFAULT_TARGET_SCORE;
  const players = playerSpecs.map((spec, idx) => makePlayer(spec, idx));
  const dealerIndex =
    typeof options.dealerIndex === "number"
      ? ((options.dealerIndex % players.length) + players.length) % players.length
      : 0;

  const state = {
    version: 2,
    edition,
    targetScore,
    round: 1,
    dealerIndex,
    phase: "dealing", // 'dealing' | 'turn' | 'choose-target' | 'choose-card' | 'flip3' | 'round-over' | 'game-over'
    turnIndex: dealerIndex,
    players,
    deck: shuffle(createDeck(edition), rng),
    discard: [],
    dealQueue: buildDealOrder(dealerIndex, players.length),
    flip3: null,
    pendingTarget: null,
    pendingCardAction: null,
    actionQueue: [],
    pendingForceStay: [],
    resumeAfterAction: { mode: "dealing" },
    lastEvent: null,
    roundSummary: null,
    winnerIndices: [],
    isTiebreaker: false,
    log: [],
    eventSeq: 0,
  };

  const edLabel = edition === EDITIONS.VENGEANCE ? " (With a Vengeance)" : "";
  pushLog(state, `Round 1 begins${edLabel} — ${players[dealerIndex].name} deals.`);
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
  if (state.log.length > 100) state.log.length = 100;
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

function countNonBustedPlayersWithCards(state) {
  let c = 0;
  for (const p of state.players) {
    if (p.status !== "busted" && (p.numbers.length > 0 || p.modifiers.length > 0)) c++;
  }
  return c;
}

/**
 * Adds a transferred card (via Steal or Swap) to `playerIndex`, triggering Unlucky 7,
 * Lucky 13, duplicate bust, or Flip 7 as appropriate.
 */
function receiveTransferredCard(state, playerIndex, card) {
  const player = state.players[playerIndex];

  if (card.kind === CARD_KINDS.MODIFIER) {
    player.modifiers.push(card);
    player.roundScore = computeRoundScore(player);
    return { busted: false, flip7: false, unlucky7: false };
  }

  // Number card
  if (card.special === SPECIALS.UNLUCKY_7) {
    state.discard.push(...player.numbers, ...player.modifiers);
    player.numbers = [card];
    player.modifiers = [];
    player.roundScore = computeRoundScore(player);
    return { busted: false, flip7: false, unlucky7: true };
  }

  if (isDuplicateNumberForPlayer(player, card)) {
    player.bustCard = card;
    player.status = "busted";
    player.roundScore = 0;
    player.stats.busts++;
    return { busted: true, flip7: false, unlucky7: false };
  }

  player.numbers.push(card);
  player.roundScore = computeRoundScore(player);
  if (player.numbers.length >= FLIP7_TARGET) {
    player.status = "flip7";
    player.roundScore = computeRoundScore(player);
    player.stats.flip7s++;
    return { busted: false, flip7: true, unlucky7: false };
  }

  return { busted: false, flip7: false, unlucky7: false };
}

/**
 * Starts interactive resolution for a single Vengeance or Classic Action/Modifier card
 * (either drawn directly or popped from actionQueue after a Flip Three / Flip Four / Just One More).
 * Returns true if it entered an interactive waiting phase ('choose-target' or 'choose-card'),
 * or false if it auto-resolved (e.g. discarded for having no valid target).
 */
function startActionOrModifierResolution(state, chooserIndex, card) {
  const chooser = state.players[chooserIndex];
  const isVengeance = state.edition === EDITIONS.VENGEANCE;

  // Vengeance Negative Modifier -> play on any non-busted player
  if (card.kind === CARD_KINDS.MODIFIER && isVengeance) {
    const eligible = getNonBustedPlayerIndices(state);
    if (eligible.length === 0) {
      state.discard.push(card);
      return false;
    }
    state.phase = "choose-target";
    state.pendingTarget = {
      card,
      chooserIndex,
      eligibleIndices: eligible,
      reason: "vengeance-modifier",
    };
    const msg = `${chooser.name} drew ${card.label} — choose a non-busted player to penalize!`;
    pushLog(state, msg, "modifier");
    setEvent(state, {
      type: "choose-target",
      playerIndex: chooserIndex,
      card,
      reason: "vengeance-modifier",
      message: msg,
    });
    return true;
  }

  // Classic Freeze / Flip Three
  if (card.action === ACTIONS.FREEZE || card.action === ACTIONS.FLIP3) {
    const eligible = getActivePlayerIndices(state);
    if (eligible.length === 0) {
      state.discard.push(card);
      return false;
    }
    state.phase = "choose-target";
    state.pendingTarget = {
      card,
      chooserIndex,
      eligibleIndices: eligible,
      reason: card.action,
    };
    const msg = `${chooser.name} resolves ${card.label} — choose an active player!`;
    pushLog(state, msg, "action");
    setEvent(state, {
      type: "choose-target",
      playerIndex: chooserIndex,
      card,
      reason: card.action,
      message: msg,
    });
    return true;
  }

  // Vengeance Just One More! / Flip Four! -> play on any non-busted player
  if (card.action === ACTIONS.JUST_ONE_MORE || card.action === ACTIONS.FLIP4) {
    const eligible = getNonBustedPlayerIndices(state);
    if (eligible.length === 0) {
      state.discard.push(card);
      return false;
    }
    state.phase = "choose-target";
    state.pendingTarget = {
      card,
      chooserIndex,
      eligibleIndices: eligible,
      reason: card.action,
    };
    const msg = `${chooser.name} drew ${card.label} — choose any non-busted player!`;
    pushLog(state, msg, "action");
    setEvent(state, {
      type: "choose-target",
      playerIndex: chooserIndex,
      card,
      reason: card.action,
      message: msg,
    });
    return true;
  }

  // Vengeance Discard -> pick any face-up card on any non-busted player
  if (card.action === ACTIONS.DISCARD) {
    const cardsOnTable = getTargetableTableCards(state);
    if (cardsOnTable.length === 0) {
      state.discard.push(card);
      const msg = `${chooser.name} drew Discard — no cards on the table yet, discarded.`;
      pushLog(state, msg, "action");
      setEvent(state, { type: "action-skipped", playerIndex: chooserIndex, card, message: msg });
      return false;
    }
    state.phase = "choose-card";
    state.pendingCardAction = {
      card,
      chooserIndex,
      kind: ACTIONS.DISCARD,
      firstPick: null,
    };
    const msg = `${chooser.name} drew Discard — pick any face-up card on the table to remove!`;
    pushLog(state, msg, "action");
    setEvent(state, {
      type: "choose-card",
      playerIndex: chooserIndex,
      card,
      kind: ACTIONS.DISCARD,
      message: msg,
    });
    return true;
  }

  // Vengeance Steal -> pick any face-up card from another non-busted player
  if (card.action === ACTIONS.STEAL) {
    const stealable = getTargetableTableCards(state, chooserIndex);
    if (stealable.length === 0) {
      state.discard.push(card);
      const msg = `${chooser.name} drew Steal — no opponent cards to steal, discarded.`;
      pushLog(state, msg, "action");
      setEvent(state, { type: "action-skipped", playerIndex: chooserIndex, card, message: msg });
      return false;
    }
    state.phase = "choose-card";
    state.pendingCardAction = {
      card,
      chooserIndex,
      kind: ACTIONS.STEAL,
      firstPick: null,
    };
    const msg = `${chooser.name} drew Steal — pick a face-up card from another player!`;
    pushLog(state, msg, "action");
    setEvent(state, {
      type: "choose-card",
      playerIndex: chooserIndex,
      card,
      kind: ACTIONS.STEAL,
      message: msg,
    });
    return true;
  }

  // Vengeance Swap -> pick two face-up cards from two DIFFERENT non-busted players
  if (card.action === ACTIONS.SWAP) {
    if (countNonBustedPlayersWithCards(state) < 2) {
      state.discard.push(card);
      const msg = `${chooser.name} drew Swap — fewer than 2 players have cards, discarded.`;
      pushLog(state, msg, "action");
      setEvent(state, { type: "action-skipped", playerIndex: chooserIndex, card, message: msg });
      return false;
    }
    state.phase = "choose-card";
    state.pendingCardAction = {
      card,
      chooserIndex,
      kind: ACTIONS.SWAP,
      firstPick: null,
    };
    const msg = `${chooser.name} drew Swap — pick two face-up cards from different players to exchange!`;
    pushLog(state, msg, "action");
    setEvent(state, {
      type: "choose-card",
      playerIndex: chooserIndex,
      card,
      kind: ACTIONS.SWAP,
      message: msg,
    });
    return true;
  }

  state.discard.push(card);
  return false;
}

/**
 * Resolves a single card dealt to `playerIndex`.
 * `context` is `'deal'`, `'hit'`, or `'flip3'` (used for Flip Three, Flip Four, and Just One More!).
 */
function applyCardToPlayer(state, playerIndex, card, context) {
  const player = state.players[playerIndex];
  const isVengeance = state.edition === EDITIONS.VENGEANCE;

  if (card.kind === CARD_KINDS.NUMBER) {
    // Special: Unlucky 7 immediately discards all prior Number & Modifier cards, keeps only the 7 (never busts on arrival!)
    if (card.special === SPECIALS.UNLUCKY_7) {
      const wiped = player.numbers.length + player.modifiers.length;
      state.discard.push(...player.numbers, ...player.modifiers);
      player.numbers = [card];
      player.modifiers = [];
      player.roundScore = computeRoundScore(player);
      const msg =
        wiped > 0
          ? `${player.name} drew Unlucky 7 — discarded ${wiped} card${wiped === 1 ? "" : "s"} and kept only 7!`
          : `${player.name} drew Unlucky 7 (7 pts).`;
      pushLog(state, msg, "unlucky7");
      setEvent(state, {
        type: "unlucky-7",
        playerIndex,
        card,
        wiped,
        message: msg,
      });
      return { outcome: "continue" };
    }

    if (isDuplicateNumberForPlayer(player, card)) {
      if (player.secondChance) {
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

    // Unique (or Lucky 13 pair) number card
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

    let msg;
    if (card.special === SPECIALS.THE_ZERO) {
      msg = `${player.name} drew The Zero — score is 0 unless they Flip 7!`;
    } else if (card.special === SPECIALS.LUCKY_13) {
      msg = `${player.name} drew Lucky 13! May hold a second 13 (${player.roundScore} pts).`;
    } else if (card.value === 13 && hasSpecial(player, SPECIALS.LUCKY_13) && player.numbers.filter((c) => c.value === 13).length === 2) {
      msg = `${player.name} paired a second 13 with Lucky 13! (${player.roundScore} pts)`;
    } else {
      msg = `${player.name} drew ${card.label} (${player.roundScore} pts)`;
    }
    pushLog(state, msg, card.special ? "special" : "draw");
    setEvent(state, {
      type: card.special ? `special-${card.special}` : "number",
      playerIndex,
      card,
      message: msg,
    });
    return { outcome: "continue" };
  }

  if (card.kind === CARD_KINDS.MODIFIER) {
    if (!isVengeance) {
      // Classic positive modifier attaches immediately to the drawer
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

    // Vengeance negative modifier: deferred during Flip Four / Just One More, else target any non-busted player
    if (context === "flip3") {
      state.flip3.queuedActions.push(card);
      const msg = `${player.name} flipped ${card.label} — queued until forced draw finishes.`;
      pushLog(state, msg, "modifier");
      setEvent(state, {
        type: "action-queued",
        playerIndex,
        card,
        message: msg,
      });
      return { outcome: "queued" };
    }

    const entered = startActionOrModifierResolution(state, playerIndex, card);
    return { outcome: entered ? "needs-target" : "continue" };
  }

  // Action card: Classic Second Chance has special immediate-keep semantics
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

  // All other Action cards (Freeze, Flip Three, Just One More, Flip Four, Swap, Steal, Discard)
  if (context === "flip3") {
    // Official rule: Actions revealed during Flip Three / Flip Four / Just One More
    // resolve AFTER the forced draws finish (and only if the player hasn't busted or Flipped 7).
    state.flip3.queuedActions.push(card);
    const msg = `${player.name} flipped ${card.label} — queued until forced draws finish.`;
    pushLog(state, msg, "action");
    setEvent(state, {
      type: "action-queued",
      playerIndex,
      card,
      message: msg,
    });
    return { outcome: "queued" };
  }

  const entered = startActionOrModifierResolution(state, playerIndex, card);
  return { outcome: entered ? "needs-target" : "continue" };
}

/**
 * Central flow dispatcher once an atomic step or interactive choice completes.
 */
function continueFlow(state) {
  // 1. If a forced draw (Flip Three / Flip Four / Just One More) still has cards left to draw
  if (state.flip3 && state.flip3.remaining > 0) {
    const target = state.players[state.flip3.targetIndex];
    if (target.status !== "busted" && target.status !== "flip7") {
      state.phase = "flip3";
      return state;
    }
    if (state.flip3.queuedActions.length) {
      state.discard.push(...state.flip3.queuedActions);
    }
    state.flip3 = null;
  }

  // 2. If forced draw just finished all cards without busting/flip7, move queued actions into actionQueue
  if (state.flip3 && state.flip3.remaining === 0) {
    const { targetIndex, queuedActions, forceStayAfter } = state.flip3;
    state.flip3 = null;
    if (forceStayAfter) {
      state.pendingForceStay.push(targetIndex);
    }
    if (queuedActions.length > 0) {
      const items = queuedActions.map((card) => ({ card, chooserIndex: targetIndex }));
      state.actionQueue.unshift(...items);
    }
  }

  // 3. Resolve next deferred action/modifier from actionQueue
  while (state.actionQueue.length > 0) {
    const nextAction = state.actionQueue.shift();
    // In Classic, if no active players remain, discard orphaned actions
    if (state.edition === EDITIONS.CLASSIC && getActivePlayerIndices(state).length === 0) {
      state.discard.push(nextAction.card);
      continue;
    }
    const entered = startActionOrModifierResolution(state, nextAction.chooserIndex, nextAction.card);
    if (entered) return state;
  }

  // 4. Apply any deferred forced-Stay from Just One More! (after its drawn card & effects resolved)
  while (state.pendingForceStay && state.pendingForceStay.length > 0) {
    const idx = state.pendingForceStay.shift();
    const p = state.players[idx];
    if (p && p.status === "active") {
      p.status = "stayed";
      p.roundScore = computeRoundScore(p);
      pushLog(state, `${p.name} must Stay after Just One More!`, "stay");
    }
  }

  // 5. Check if any active players remain
  const active = getActivePlayerIndices(state);
  if (active.length === 0) {
    return finishRound(state, "all-done");
  }

  // 6. Resume dealing if initial deal still has seats left
  if (state.resumeAfterAction?.mode === "dealing") {
    while (state.dealQueue.length > 0 && state.players[state.dealQueue[0]].status !== "active") {
      state.dealQueue.shift();
    }
    if (state.dealQueue.length > 0) {
      state.phase = "dealing";
      return state;
    }
    const first = firstActiveFrom(state, state.dealerIndex);
    if (first === -1) return finishRound(state, "all-done");
    state.phase = "turn";
    state.turnIndex = first;
    state.resumeAfterAction = null;
    return state;
  }

  // 7. Advance turn from previous turn player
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
 * Current turn player chooses to STAY (exit active turn rotation).
 */
export function playerStay(state) {
  if (state.phase !== "turn") {
    throw new Error(`Cannot stay in phase "${state.phase}"`);
  }

  const playerIndex = state.turnIndex;
  const player = state.players[playerIndex];
  if (!canStay(player)) {
    throw new Error(`Player ${player.name} cannot stay right now.`);
  }

  player.status = "stayed";
  player.roundScore = computeRoundScore(player);
  player.stats.stays++;

  const msg =
    state.edition === EDITIONS.VENGEANCE
      ? `${player.name} stayed (${player.roundScore} pts — still vulnerable until round ends!).`
      : `${player.name} stayed and banked ${player.roundScore} pts.`;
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
 * Chooses a player target for a pending Action or Vengeance Negative Modifier.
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

  if (reason === "vengeance-modifier") {
    target.modifiers.push(card);
    target.roundScore = computeRoundScore(target);
    chooser.stats.takeThatsPlayed++;
    const who = chooserIndex === targetIndex ? "themselves" : target.name;
    const msg = `${chooser.name} played ${card.label} on ${who} (${target.name} now ${target.roundScore} pts)!`;
    pushLog(state, msg, "modifier");
    setEvent(state, {
      type: "vengeance-modifier",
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
      kind: ACTIONS.FLIP3,
      targetIndex,
      remaining: 3,
      total: 3,
      forceStayAfter: false,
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

  if (reason === ACTIONS.FLIP4) {
    state.discard.push(card);
    chooser.stats.flip3sPlayed++;
    chooser.stats.takeThatsPlayed++;
    state.flip3 = {
      kind: ACTIONS.FLIP4,
      targetIndex,
      remaining: 4,
      total: 4,
      forceStayAfter: false,
      queuedActions: [],
    };
    state.phase = "flip3";
    const who = chooserIndex === targetIndex ? "themselves" : target.name;
    const msg = `${chooser.name} played Flip Four! on ${who} — ${target.name} must flip 4 cards!`;
    pushLog(state, msg, "flip3");
    setEvent(state, {
      type: "flip4-start",
      playerIndex: chooserIndex,
      targetIndex,
      card,
      message: msg,
    });
    return state;
  }

  if (reason === ACTIONS.JUST_ONE_MORE) {
    state.discard.push(card);
    chooser.stats.takeThatsPlayed++;
    state.flip3 = {
      kind: ACTIONS.JUST_ONE_MORE,
      targetIndex,
      remaining: 1,
      total: 1,
      forceStayAfter: true,
      queuedActions: [],
    };
    state.phase = "flip3";
    const who = chooserIndex === targetIndex ? "themselves" : target.name;
    const msg = `${chooser.name} played Just One More! on ${who} — ${target.name} must flip 1 card then Stay!`;
    pushLog(state, msg, "flip3");
    setEvent(state, {
      type: "just-one-more-start",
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
 * Cancels the first selected card in a two-step Swap choice.
 */
export function clearSwapFirstPick(state) {
  if (state.phase === "choose-card" && state.pendingCardAction?.kind === ACTIONS.SWAP) {
    state.pendingCardAction.firstPick = null;
  }
  return state;
}

/**
 * Chooses a face-up table card for Vengeance Discard, Steal, or Swap (2-step).
 * `zone` is `'numbers'` or `'modifiers'`.
 */
export function chooseCard(state, playerIndex, zone, cardIndex) {
  if (state.phase !== "choose-card" || !state.pendingCardAction) {
    throw new Error(`No pending card selection in phase "${state.phase}"`);
  }

  const pending = state.pendingCardAction;
  const target = state.players[playerIndex];
  if (!target || target.status === "busted") {
    throw new Error(`Player ${playerIndex} is not a valid non-busted target.`);
  }
  if (zone !== "numbers" && zone !== "modifiers") {
    throw new Error(`Invalid card zone "${zone}"`);
  }
  const arr = target[zone];
  if (cardIndex < 0 || cardIndex >= arr.length) {
    throw new Error(`Invalid card index ${cardIndex} in ${zone}`);
  }

  const chooser = state.players[pending.chooserIndex];

  // 1. DISCARD
  if (pending.kind === ACTIONS.DISCARD) {
    const [removed] = arr.splice(cardIndex, 1);
    state.discard.push(removed, pending.card);
    state.pendingCardAction = null;
    target.roundScore = computeRoundScore(target);
    chooser.stats.takeThatsPlayed++;

    const who = pending.chooserIndex === playerIndex ? "their own" : `${target.name}'s`;
    const msg = `${chooser.name} discarded ${who} ${removed.label}!`;
    pushLog(state, msg, "action");
    setEvent(state, {
      type: "discard",
      playerIndex: pending.chooserIndex,
      targetIndex: playerIndex,
      card: removed,
      message: msg,
    });
    return continueFlow(state);
  }

  // 2. STEAL
  if (pending.kind === ACTIONS.STEAL) {
    if (playerIndex === pending.chooserIndex) {
      throw new Error("Cannot steal a card from yourself.");
    }
    const [stolen] = arr.splice(cardIndex, 1);
    state.discard.push(pending.card);
    state.pendingCardAction = null;
    target.roundScore = computeRoundScore(target);
    chooser.stats.takeThatsPlayed++;

    const outcome = receiveTransferredCard(state, pending.chooserIndex, stolen);

    let msg;
    let tone = "action";
    let evtType = "steal";
    if (outcome.busted) {
      msg = `${chooser.name} stole ${target.name}'s ${stolen.label} — duplicate! ${chooser.name} BUSTED!`;
      tone = "bust";
      evtType = "bust";
    } else if (outcome.flip7) {
      msg = `${chooser.name} stole ${target.name}'s ${stolen.label} for a FLIP 7! (${chooser.roundScore} pts)`;
      tone = "flip7";
      evtType = "flip7";
    } else if (outcome.unlucky7) {
      msg = `${chooser.name} stole ${target.name}'s Unlucky 7 — wiped their own cards down to 7!`;
      tone = "unlucky7";
      evtType = "unlucky-7";
    } else {
      msg = `${chooser.name} stole ${stolen.label} from ${target.name}!`;
    }
    pushLog(state, msg, tone);
    setEvent(state, {
      type: evtType,
      playerIndex: pending.chooserIndex,
      targetIndex: playerIndex,
      card: stolen,
      message: msg,
    });

    if (outcome.flip7) {
      return finishRound(state, "flip7", pending.chooserIndex);
    }
    return continueFlow(state);
  }

  // 3. SWAP (2-step)
  if (pending.kind === ACTIONS.SWAP) {
    if (!pending.firstPick) {
      pending.firstPick = { playerIndex, zone, cardIndex };
      return state;
    }

    if (pending.firstPick.playerIndex === playerIndex) {
      // Clicking the exact same card again deselects it; otherwise require a different player
      if (pending.firstPick.zone === zone && pending.firstPick.cardIndex === cardIndex) {
        pending.firstPick = null;
        return state;
      }
      throw new Error("Swap must choose two cards belonging to different players.");
    }

    const first = pending.firstPick;
    const pA = state.players[first.playerIndex];
    const pB = state.players[playerIndex];
    const [cardA] = pA[first.zone].splice(first.cardIndex, 1);
    const [cardB] = pB[zone].splice(cardIndex, 1);
    state.discard.push(pending.card);
    state.pendingCardAction = null;
    chooser.stats.takeThatsPlayed++;

    const resA = receiveTransferredCard(state, first.playerIndex, cardB);
    const resB = receiveTransferredCard(state, playerIndex, cardA);

    const effects = [];
    if (resA.busted) effects.push(`${pA.name} BUSTED`);
    if (resB.busted) effects.push(`${pB.name} BUSTED`);
    if (resA.flip7) effects.push(`${pA.name} FLIPPED 7`);
    if (resB.flip7) effects.push(`${pB.name} FLIPPED 7`);

    const suffix = effects.length ? ` — ${effects.join(" & ")}!` : "!";
    const msg = `${chooser.name} swapped ${pA.name}'s ${cardA.label} with ${pB.name}'s ${cardB.label}${suffix}`;

    const flip7Winner = resA.flip7 ? first.playerIndex : resB.flip7 ? playerIndex : -1;
    const anyBust = resA.busted || resB.busted;
    const tone = flip7Winner >= 0 ? "flip7" : anyBust ? "bust" : "action";
    const evtType = flip7Winner >= 0 ? "flip7" : anyBust ? "bust" : "swap";

    pushLog(state, msg, tone);
    setEvent(state, {
      type: evtType,
      playerIndex: pending.chooserIndex,
      card: cardB,
      message: msg,
    });

    if (flip7Winner >= 0) {
      return finishRound(state, "flip7", flip7Winner);
    }
    return continueFlow(state);
  }

  return continueFlow(state);
}

/**
 * Draws the next card of an active forced-draw sequence (Flip Three, Flip Four!, or Just One More!).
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
    // Official rule: bust stops forced draw immediately; queued Actions/Modifiers are discarded, NOT resolved
    if (state.flip3.queuedActions.length) {
      state.discard.push(...state.flip3.queuedActions);
    }
    state.flip3 = null;
    return continueFlow(state);
  }

  if (res.outcome === "needs-target") {
    // Classic extra Second Chance gift mid-Flip Three
    return state;
  }

  if (state.flip3.remaining > 0) {
    return state;
  }

  return continueFlow(state);
}

function finishRound(state, reason, flip7PlayerIndex = -1) {
  if (state.pendingTarget) {
    state.discard.push(state.pendingTarget.card);
    state.pendingTarget = null;
  }
  if (state.pendingCardAction) {
    state.discard.push(state.pendingCardAction.card);
    state.pendingCardAction = null;
  }
  if (state.flip3) {
    state.discard.push(...state.flip3.queuedActions);
    state.flip3 = null;
  }
  while (state.actionQueue.length) {
    state.discard.push(state.actionQueue.shift().card);
  }
  state.pendingForceStay = [];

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
 * Moves all table cards to discard (does NOT reshuffle deck), rotates dealer clockwise, starts next round.
 */
export function startNextRound(state) {
  if (state.phase !== "round-over") {
    throw new Error(`Cannot startNextRound in phase "${state.phase}"`);
  }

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
  state.pendingCardAction = null;
  state.actionQueue = [];
  state.pendingForceStay = [];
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
 * Returns total cards accounted for across deck, discard, players, and pending queues
 * (94 for Classic, 108 for With a Vengeance).
 */
export function countAllCards(state) {
  let n = state.deck.length + state.discard.length;
  if (state.pendingTarget?.card) n += 1;
  if (state.pendingCardAction?.card) n += 1;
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
