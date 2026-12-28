/* Flip 7 — Card-counting Bot AI (uses only public table & deck information). */

import {
  ACTIONS,
  FLIP7_TARGET,
  canStay,
  computeRoundScore,
  getHitOdds,
} from "./rules.js";

const STYLE_CONFIG = Object.freeze({
  cautious: {
    evMargin: 2.2,
    maxBustProb: 0.22,
    safeBankFloor: 24,
    flip7ChaseBoost: 0.05,
  },
  balanced: {
    evMargin: 0.4,
    maxBustProb: 0.32,
    safeBankFloor: 32,
    flip7ChaseBoost: 0.1,
  },
  bold: {
    evMargin: -2.0,
    maxBustProb: 0.43,
    safeBankFloor: 44,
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

  // If 0% bust chance (e.g., only holds 0 or modifiers or all duplicates already out), always Hit!
  if (odds.bustProb === 0) return "hit";

  // Check if someone else is already poised to win this round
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

  // Endgame: If staying right now wins (or puts us comfortably above targetScore and ahead of everyone banked)
  if (projectedTotal >= state.targetScore && projectedTotal > bestOtherProjected + 6) {
    return "stay";
  }

  // Desperation: If an opponent has ALREADY banked >= targetScore and beats our projected total, we MUST hit!
  if (bestOtherBanked >= state.targetScore && projectedTotal <= bestOtherBanked) {
    return "hit";
  }

  // Slight push if an opponent is threatening to cross targetScore
  const behindThreat = bestOtherProjected >= state.targetScore - 20 && projectedTotal < bestOtherProjected;

  // Chasing Flip 7 when at 5 or 6 unique number cards
  const nearFlip7 = player.numbers.length >= FLIP7_TARGET - 2;
  const riskCeiling =
    style.maxBustProb +
    (nearFlip7 ? style.flip7ChaseBoost : 0) +
    (behindThreat ? 0.14 : 0);

  // Small human-like jitter so bots aren't completely robotic
  const jitter = (rng() - 0.5) * 1.4;

  // Don't stay with tiny points unless risk is genuinely huge
  if (curRound < 12 && odds.bustProb < 0.45) return "hit";

  // If EV is positive enough and risk is below ceiling, Hit
  const requiredEv = style.evMargin - (behindThreat ? 2.5 : 0) + jitter;
  if (odds.expectedDelta >= requiredEv && odds.bustProb <= riskCeiling) {
    return "hit";
  }

  // Bold players sometimes push one more card at 6 unique cards for the Flip 7 glory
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
  const { chooserIndex, eligibleIndices, reason } = pending;

  if (eligibleIndices.length === 1) return eligibleIndices[0];

  const chooser = state.players[chooserIndex];
  const others = eligibleIndices.filter((i) => i !== chooserIndex);

  // 1. Extra Second Chance gift -> give to whoever is farthest behind (least threatening)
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

  // 2. Freeze -> force a high-threat opponent out while they have LOW round points,
  // or stop someone dangerously close to Flip 7 (5-6 cards).
  if (reason === ACTIONS.FREEZE) {
    const candidates = others.length > 0 ? others : eligibleIndices;
    let bestIdx = candidates[0];
    let bestVal = -Infinity;

    for (const idx of candidates) {
      const p = state.players[idx];
      const roundPts = computeRoundScore(p);
      // Prefer opponents with high totalScore and low current round points (locking them into a bad round!)
      let val = p.totalScore * 0.65 - roundPts * 1.15;
      // Also strongly value denying a 5-6 card Flip 7 threat
      if (p.numbers.length >= 5 && p.totalScore + roundPts + 25 >= state.targetScore) {
        val += 30;
      }
      // Bonus if freezing them locks them into 0 points (e.g. during initial deal!)
      if (roundPts === 0) val += 18;
      // Avoid handing an opponent a game-winning bank!
      if (p.totalScore + roundPts >= state.targetScore) val -= 80;
      val += rng() * 5;

      if (val > bestVal) {
        bestVal = val;
        bestIdx = idx;
      }
    }

    // Rare self-freeze: if freezing EVERY opponent would hand them the win, freeze self instead
    if (bestVal < -40 && eligibleIndices.includes(chooserIndex)) {
      return chooserIndex;
    }
    return bestIdx;
  }

  // 3. Flip Three -> either attack a threatening opponent who has high bust risk (many cards, no Second Chance),
  // OR play it on self if chooser has very few cards (0-1) or holds a Second Chance!
  if (reason === ACTIONS.FLIP3) {
    let bestIdx = eligibleIndices[0];
    let bestVal = -Infinity;

    for (const idx of eligibleIndices) {
      const p = state.players[idx];
      const odds = getHitOdds(state, idx);
      let val = 0;

      if (idx === chooserIndex) {
        // Playing Flip Three on self is great when bust risk is tiny or holding Second Chance
        if (chooser.secondChance && chooser.numbers.length <= 4) {
          val = 34;
        } else if (chooser.numbers.length <= 1) {
          val = chooser.botStyle === "bold" ? 28 : 16;
        } else if (chooser.numbers.length === 2 && odds.bustProb < 0.12) {
          val = chooser.botStyle === "bold" ? 12 : -5;
        } else {
          val = -40 - odds.bustProb * 100;
        }
      } else {
        // Attacking an opponent: love high bust probability, high current round points at stake, high total score, no Second Chance
        const roundPts = computeRoundScore(p);
        if (p.secondChance) {
          // Giving Flip 3 to someone with Second Chance can help them unless they have tons of cards
          val = -15 + p.numbers.length * 4 + p.totalScore * 0.15;
        } else {
          val =
            odds.bustProb * 110 +
            roundPts * 0.9 +
            p.totalScore * 0.25 +
            (p.numbers.length >= 3 ? 16 : -10);
          // Caution: if they have 5-6 cards, Flip 3 could hand them Flip 7! Still risky for them though.
          if (p.numbers.length === 6 && odds.bustProb < 0.35) val -= 20;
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
