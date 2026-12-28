/* Flip 7 — Card-counting Bot AI (Classic + With a Vengeance, public info only). */

import {
  ACTIONS,
  CARD_KINDS,
  FLIP7_TARGET,
  SPECIALS,
  canStay,
  computeRoundScore,
  getHitOdds,
  getTargetableTableCards,
  hasSpecial,
  isDuplicateNumberForPlayer,
} from "./rules.js";

const STYLE_CONFIG = Object.freeze({
  cautious: {
    evMargin: 2.2,
    maxBustProb: 0.22,
    flip7ChaseBoost: 0.05,
  },
  balanced: {
    evMargin: 0.4,
    maxBustProb: 0.32,
    flip7ChaseBoost: 0.1,
  },
  bold: {
    evMargin: -2.0,
    maxBustProb: 0.43,
    flip7ChaseBoost: 0.16,
  },
});

/**
 * Returns 'hit' or 'stay' for the current bot player.
 */
export function decideTurnAction(state, playerIndex, rng = Math.random) {
  const player = state.players[playerIndex];
  if (!canStay(player)) return "hit";

  // Holding a Second Chance makes the next Hit 100% bust-proof!
  if (player.secondChance) return "hit";

  const style = STYLE_CONFIG[player.botStyle] || STYLE_CONFIG.balanced;
  const curRound = computeRoundScore(player);
  const projectedTotal = player.totalScore + curRound;
  const odds = getHitOdds(state, playerIndex);

  if (odds.bustProb === 0) return "hit";

  let bestOtherProjected = 0;
  let bestOtherBanked = 0;
  for (let i = 0; i < state.players.length; i++) {
    if (i === playerIndex) continue;
    const o = state.players[i];
    const oProj = o.totalScore + (o.status === "busted" ? 0 : computeRoundScore(o));
    if (oProj > bestOtherProjected) bestOtherProjected = oProj;
    if (o.status === "stayed" || o.status === "frozen") {
      if (oProj > bestOtherBanked) bestOtherBanked = oProj;
    }
  }

  if (projectedTotal >= state.targetScore && projectedTotal > bestOtherProjected + 6) {
    return "stay";
  }

  if (bestOtherBanked >= state.targetScore && projectedTotal <= bestOtherBanked) {
    return "hit";
  }

  const behindThreat = bestOtherProjected >= state.targetScore - 20 && projectedTotal < bestOtherProjected;
  const nearFlip7 = player.numbers.length >= FLIP7_TARGET - 2;
  const riskCeiling =
    style.maxBustProb +
    (nearFlip7 ? style.flip7ChaseBoost : 0) +
    (behindThreat ? 0.14 : 0);

  const jitter = (rng() - 0.5) * 1.4;

  if (curRound < 12 && odds.bustProb < 0.45) return "hit";

  const requiredEv = style.evMargin - (behindThreat ? 2.5 : 0) + jitter;
  if (odds.expectedDelta >= requiredEv && odds.bustProb <= riskCeiling) {
    return "hit";
  }

  if (player.numbers.length === FLIP7_TARGET - 1 && odds.bustProb <= riskCeiling + 0.08 && curRound < 65) {
    return "hit";
  }

  return "stay";
}

/**
 * Picks the best targetIndex from `pendingTarget.eligibleIndices` for a bot.
 */
export function decideActionTarget(state, rng = Math.random) {
  const pending = state.pendingTarget;
  if (!pending) throw new Error("No pendingTarget for AI.");
  const { chooserIndex, eligibleIndices, reason, card } = pending;

  if (eligibleIndices.length === 1) return eligibleIndices[0];

  const chooser = state.players[chooserIndex];
  const others = eligibleIndices.filter((i) => i !== chooserIndex);

  // 1. Extra Second Chance gift -> give to least threatening player
  if (reason === "second-chance-gift") {
    let bestIdx = eligibleIndices[0];
    let bestScore = Infinity;
    for (const idx of eligibleIndices) {
      const p = state.players[idx];
      const threat = p.totalScore + computeRoundScore(p) * 0.7 + rng() * 3;
      if (threat < bestScore) {
        bestScore = threat;
        bestIdx = idx;
      }
    }
    return bestIdx;
  }

  // 2. Vengeance Negative Modifier (-2..-10, ÷2) -> hit opponent with highest round score & total threat
  if (reason === "vengeance-modifier") {
    const candidates = others.length > 0 ? others : eligibleIndices;
    let bestIdx = candidates[0];
    let bestVal = -Infinity;
    for (const idx of candidates) {
      const p = state.players[idx];
      const cur = computeRoundScore(p);
      // Estimate actual damage dealt by this modifier
      const sim = { ...p, modifiers: [...p.modifiers, card] };
      const dmg = cur - computeRoundScore(sim);
      let val = dmg * 2.5 + p.totalScore * 0.35 + (p.status === "stayed" ? 8 : 0);
      // Don't waste ÷2 on someone holding The Zero!
      if (hasSpecial(p, SPECIALS.THE_ZERO)) val -= 25;
      val += rng() * 3;
      if (val > bestVal) {
        bestVal = val;
        bestIdx = idx;
      }
    }
    return bestIdx;
  }

  // 3. Classic Freeze -> lock a threatening opponent into low points (or stop Flip 7 threat)
  if (reason === ACTIONS.FREEZE) {
    const candidates = others.length > 0 ? others : eligibleIndices;
    let bestIdx = candidates[0];
    let bestVal = -Infinity;

    for (const idx of candidates) {
      const p = state.players[idx];
      const roundPts = computeRoundScore(p);
      let val = p.totalScore * 0.65 - roundPts * 1.15;
      if (p.numbers.length >= 5 && p.totalScore + roundPts + 25 >= state.targetScore) {
        val += 30;
      }
      if (roundPts === 0) val += 18;
      if (p.totalScore + roundPts >= state.targetScore) val -= 80;
      val += rng() * 5;

      if (val > bestVal) {
        bestVal = val;
        bestIdx = idx;
      }
    }

    if (bestVal < -40 && eligibleIndices.includes(chooserIndex)) {
      return chooserIndex;
    }
    return bestIdx;
  }

  // 4. Vengeance Just One More! -> bust a high-risk opponent OR trap someone holding The Zero!
  if (reason === ACTIONS.JUST_ONE_MORE) {
    const candidates = others.length > 0 ? others : eligibleIndices;
    let bestIdx = candidates[0];
    let bestVal = -Infinity;

    for (const idx of candidates) {
      const p = state.players[idx];
      const odds = getHitOdds(state, idx);
      const roundPts = computeRoundScore(p);
      let val = odds.bustProb * 95 + roundPts * 0.65 + p.totalScore * 0.25;
      // Nasty official combo: trap an opponent holding The Zero into Staying at 0!
      if (hasSpecial(p, SPECIALS.THE_ZERO) && p.status === "active" && p.numbers.length < 6) {
        val += 55;
      }
      // Love hitting a Stayed player who thought they were safe!
      if (p.status === "stayed" && odds.bustProb > 0.2) val += 14;
      // Avoid handing someone at 6 cards an easy Flip 7
      if (p.numbers.length === 6 && odds.bustProb < 0.38) val -= 30;
      val += rng() * 4;
      if (val > bestVal) {
        bestVal = val;
        bestIdx = idx;
      }
    }
    return bestIdx;
  }

  // 5. Classic Flip Three / Vengeance Flip Four!
  if (reason === ACTIONS.FLIP3 || reason === ACTIONS.FLIP4) {
    const isFlip4 = reason === ACTIONS.FLIP4;
    let bestIdx = eligibleIndices[0];
    let bestVal = -Infinity;

    for (const idx of eligibleIndices) {
      const p = state.players[idx];
      const odds = getHitOdds(state, idx);
      let val = 0;

      if (idx === chooserIndex) {
        if (!isFlip4 && chooser.secondChance && chooser.numbers.length <= 4) {
          val = 34;
        } else if (chooser.numbers.length <= 1 && !isFlip4) {
          val = chooser.botStyle === "bold" ? 28 : 16;
        } else if (chooser.numbers.length === 0 && isFlip4) {
          val = chooser.botStyle === "bold" ? 10 : -18;
        } else {
          val = -45 - odds.bustProb * 110;
        }
      } else {
        const roundPts = computeRoundScore(p);
        if (p.secondChance) {
          val = -15 + p.numbers.length * 4 + p.totalScore * 0.15;
        } else {
          val =
            odds.bustProb * (isFlip4 ? 130 : 110) +
            roundPts * 0.9 +
            p.totalScore * 0.28 +
            (p.numbers.length >= 2 ? 18 : -8);
          if (p.status === "stayed") val += 10;
          if (p.numbers.length === 6 && odds.bustProb < 0.35) val -= 25;
        }
      }

      val += rng() * 4;
      if (val > bestVal) {
        bestVal = val;
        bestIdx = idx;
      }
    }
    return bestIdx;
  }

  return eligibleIndices[0];
}

/**
 * Evaluates a simulated transfer of `card` onto `player` (already minus any swapped-out card)
 * to estimate score swing for Vengeance AI (Steal / Swap / Discard).
 */
function simReceiveSwing(player, card) {
  const before = computeRoundScore(player);
  if (card.kind === CARD_KINDS.MODIFIER) {
    const after = computeRoundScore({ ...player, modifiers: [...player.modifiers, card] });
    return { busted: false, flip7: false, delta: after - before };
  }
  if (card.special === SPECIALS.UNLUCKY_7) {
    return { busted: false, flip7: false, delta: 7 - before };
  }
  if (isDuplicateNumberForPlayer(player, card)) {
    return { busted: true, flip7: false, delta: -before };
  }
  const nextNums = [...player.numbers, card];
  const after = computeRoundScore({ ...player, numbers: nextNums });
  return { busted: false, flip7: nextNums.length >= FLIP7_TARGET, delta: after - before };
}

/**
 * Picks the card choice(s) for a bot during `phase === 'choose-card'` (Discard, Steal, or Swap).
 * Returns `{ playerIndex, zone, cardIndex }` for the next `chooseCard` call.
 */
export function decideCardChoice(state, rng = Math.random) {
  const pending = state.pendingCardAction;
  if (!pending) throw new Error("No pendingCardAction for AI.");
  const { chooserIndex, kind, firstPick } = pending;
  const chooser = state.players[chooserIndex];

  // 1. DISCARD: remove own penalty/Zero OR remove opponent's best card!
  if (kind === ACTIONS.DISCARD) {
    const all = getTargetableTableCards(state);
    let best = all[0];
    let bestVal = -Infinity;

    for (const item of all) {
      const owner = state.players[item.playerIndex];
      const before = computeRoundScore(owner);
      const clone = {
        ...owner,
        numbers: owner.numbers.slice(),
        modifiers: owner.modifiers.slice(),
      };
      clone[item.zone].splice(item.cardIndex, 1);
      const after = computeRoundScore(clone);

      let val = 0;
      if (item.playerIndex === chooserIndex) {
        // Removing our own card is good if it increases our score (negative modifier or The Zero!)
        val = (after - before) * 2.2;
        if (item.card.special === SPECIALS.THE_ZERO) val += 45;
        if (item.card.kind === CARD_KINDS.MODIFIER && item.card.isNegative) val += 12;
      } else {
        // Removing an opponent's card is good if it lowers their score or breaks a Flip 7 threat
        val = (before - after) * 1.9 + owner.totalScore * 0.15;
        if (owner.numbers.length >= 5 && item.zone === "numbers") val += 24;
        if (item.card.special === SPECIALS.LUCKY_13) val += 14;
        if (item.card.special === SPECIALS.THE_ZERO) val -= 50; // Never rescue an opponent from The Zero!
        if (item.card.kind === CARD_KINDS.MODIFIER && item.card.isNegative) val -= 30;
      }
      val += rng() * 3;
      if (val > bestVal) {
        bestVal = val;
        best = item;
      }
    }
    return best;
  }

  // 2. STEAL: take opponent's highest-value safe card (especially Flip 7 finisher!), avoid busting self!
  if (kind === ACTIONS.STEAL) {
    const candidates = getTargetableTableCards(state, chooserIndex);
    let best = candidates[0];
    let bestVal = -Infinity;

    for (const item of candidates) {
      const victim = state.players[item.playerIndex];
      const victimBefore = computeRoundScore(victim);
      const victimClone = {
        ...victim,
        numbers: victim.numbers.slice(),
        modifiers: victim.modifiers.slice(),
      };
      victimClone[item.zone].splice(item.cardIndex, 1);
      const victimLoss = victimBefore - computeRoundScore(victimClone);

      const gain = simReceiveSwing(chooser, item.card);
      let val = gain.delta * 2.0 + victimLoss * 1.1 + victim.totalScore * 0.08;
      if (gain.flip7) val += 180;
      if (gain.busted) val -= 260;
      if (item.card.special === SPECIALS.THE_ZERO && !gain.flip7) val -= 120;
      if (item.card.special === SPECIALS.UNLUCKY_7 && computeRoundScore(chooser) > 12) val -= 80;
      if (item.card.kind === CARD_KINDS.MODIFIER && item.card.isNegative) val -= 60;
      val += rng() * 3;

      if (val > bestVal) {
        bestVal = val;
        best = item;
      }
    }
    return best;
  }

  // 3. SWAP: evaluate all cross-player pairs (a, b) and return first or second pick!
  if (kind === ACTIONS.SWAP) {
    const all = getTargetableTableCards(state);
    let bestPair = null;
    let bestVal = -Infinity;

    const firstPool = firstPick
      ? [
          {
            playerIndex: firstPick.playerIndex,
            zone: firstPick.zone,
            cardIndex: firstPick.cardIndex,
            card: state.players[firstPick.playerIndex][firstPick.zone][firstPick.cardIndex],
          },
        ]
      : all;

    for (let i = 0; i < firstPool.length; i++) {
      const a = firstPool[i];
      for (let j = 0; j < all.length; j++) {
        const b = all[j];
        if (b.playerIndex === a.playerIndex) continue;
        if (!firstPick && j < i) continue;

        const pA = state.players[a.playerIndex];
        const pB = state.players[b.playerIndex];
        const cloneA = { ...pA, numbers: pA.numbers.slice(), modifiers: pA.modifiers.slice() };
        const cloneB = { ...pB, numbers: pB.numbers.slice(), modifiers: pB.modifiers.slice() };
        cloneA[a.zone].splice(a.cardIndex, 1);
        cloneB[b.zone].splice(b.cardIndex, 1);

        const resA = simReceiveSwing(cloneA, b.card);
        const resB = simReceiveSwing(cloneB, a.card);
        const trueDeltaA =
          (resA.busted ? 0 : computeRoundScore(cloneA) + resA.delta) - computeRoundScore(pA);
        const trueDeltaB =
          (resB.busted ? 0 : computeRoundScore(cloneB) + resB.delta) - computeRoundScore(pB);

        let val = 0;
        // Score from chooser's perspective
        const evalSide = (pi, res, delta, p) => {
          if (pi === chooserIndex) {
            let s = delta * 2.1;
            if (res.flip7) s += 190;
            if (res.busted) s -= 280;
            if (hasSpecial(p, SPECIALS.THE_ZERO) && !res.busted && b.card.special !== SPECIALS.THE_ZERO) {
              s += 30;
            }
            return s;
          }
          // Opponent: love busting them or lowering their score; hate giving them Flip 7!
          let s = -delta * 1.45;
          if (res.busted) s += 70 + computeRoundScore(p) * 1.4 + p.totalScore * 0.25;
          if (res.flip7) s -= 220;
          return s;
        };

        val += evalSide(a.playerIndex, resA, trueDeltaA, pA);
        val += evalSide(b.playerIndex, resB, trueDeltaB, pB);
        val += rng() * 3;

        if (val > bestVal) {
          bestVal = val;
          bestPair = [a, b];
        }
      }
    }

    return firstPick ? bestPair[1] : bestPair[0];
  }

  throw new Error(`Unknown pending card action kind: ${kind}`);
}
