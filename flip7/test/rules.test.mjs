import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  ACTIONS,
  CARD_KINDS,
  FLIP7_BONUS,
  canStay,
  chooseTarget,
  computeRoundScore,
  countAllCards,
  createDeck,
  createGame,
  getHitOdds,
  playerHit,
  playerStay,
  startNextRound,
  stepDeal,
  stepFlip3,
} from "../js/rules.js";
import { decideActionTarget, decideTurnAction } from "../js/ai.js";

function numCard(value, id = 1000 + value) {
  return { id, kind: CARD_KINDS.NUMBER, value, label: String(value) };
}

function modCard(mod, id = 2000) {
  if (mod === "x2") {
    return { id, kind: CARD_KINDS.MODIFIER, mod: "x2", value: 2, isMultiplier: true, label: "×2" };
  }
  const value = Number(mod.slice(1));
  return { id, kind: CARD_KINDS.MODIFIER, mod, value, isMultiplier: false, label: mod };
}

function actCard(action, id = 3000) {
  const labels = {
    [ACTIONS.FREEZE]: "Freeze",
    [ACTIONS.FLIP3]: "Flip Three",
    [ACTIONS.SECOND_CHANCE]: "Second Chance",
  };
  return { id, kind: CARD_KINDS.ACTION, action, label: labels[action] };
}

function seededRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

/**
 * Helper to create a game with a deterministic top-of-deck sequence.
 * `topCards[0]` will be drawn FIRST (so we reverse and put at the end of `state.deck`).
 */
function riggedGame(playerNames, topCards, options = {}) {
  const state = createGame(
    playerNames.map((name) => ({ name })),
    options,
    seededRng(1)
  );
  // Keep 94-card deck intact by placing topCards on top (for custom unit scenarios, replace deck directly)
  state.deck = topCards.slice().reverse();
  return state;
}

describe("Flip 7 Deck Composition", () => {
  it("contains exactly 94 official cards with exact triangular counts", () => {
    const deck = createDeck();
    assert.equal(deck.length, 94);

    const nums = deck.filter((c) => c.kind === CARD_KINDS.NUMBER);
    const mods = deck.filter((c) => c.kind === CARD_KINDS.MODIFIER);
    const acts = deck.filter((c) => c.kind === CARD_KINDS.ACTION);

    assert.equal(nums.length, 79);
    assert.equal(mods.length, 6);
    assert.equal(acts.length, 9);

    // 1 zero, 1 one, 2 twos, ... 12 twelves
    assert.equal(nums.filter((c) => c.value === 0).length, 1);
    for (let n = 1; n <= 12; n++) {
      assert.equal(nums.filter((c) => c.value === n).length, n);
    }

    assert.deepEqual(
      mods.map((m) => m.mod).sort(),
      ["+10", "+2", "+4", "+6", "+8", "x2"]
    );
    assert.equal(acts.filter((a) => a.action === ACTIONS.FREEZE).length, 3);
    assert.equal(acts.filter((a) => a.action === ACTIONS.FLIP3).length, 3);
    assert.equal(acts.filter((a) => a.action === ACTIONS.SECOND_CHANCE).length, 3);
  });
});

describe("Scoring Formula", () => {
  it("applies x2 to number sum BEFORE additive modifiers, plus Flip 7 bonus", () => {
    const player = {
      status: "flip7",
      numbers: [0, 2, 4, 6, 8, 10, 12].map((n, i) => numCard(n, i)), // sum = 42
      modifiers: [modCard("x2", 100), modCard("+6", 101), modCard("+4", 102)],
    };
    // 42 * 2 + (6 + 4) + 15 = 84 + 10 + 15 = 109
    assert.equal(computeRoundScore(player), 109);
  });

  it("scores 0 when busted even with modifiers", () => {
    const player = {
      status: "busted",
      numbers: [numCard(10), numCard(12)],
      modifiers: [modCard("x2"), modCard("+10")],
    };
    assert.equal(computeRoundScore(player), 0);
  });

  it("scores additive modifier alone with no number cards, and 0 for x2 alone", () => {
    assert.equal(
      computeRoundScore({ status: "frozen", numbers: [], modifiers: [modCard("+8")] }),
      8
    );
    assert.equal(
      computeRoundScore({ status: "frozen", numbers: [], modifiers: [modCard("x2")] }),
      0
    );
  });
});

describe("Core Turn Flow, Bust, Flip 7, and Stay", () => {
  it("handles initial deal, Hit, Stay, and Bust", () => {
    const state = riggedGame(
      ["Alice", "Bob"],
      [
        numCard(5, 1), // deal Alice
        numCard(9, 2), // deal Bob
        numCard(7, 3), // Alice hits -> 5, 7 (12)
        numCard(9, 4), // Bob hits -> duplicate 9 -> BUST!
      ]
    );

    stepDeal(state);
    stepDeal(state);
    assert.equal(state.phase, "turn");
    assert.equal(state.turnIndex, 0);

    playerHit(state);
    assert.equal(state.players[0].roundScore, 12);
    assert.equal(state.turnIndex, 1);

    playerHit(state);
    assert.equal(state.players[1].status, "busted");
    assert.equal(state.players[1].roundScore, 0);
    assert.equal(state.turnIndex, 0);

    playerStay(state);
    assert.equal(state.phase, "round-over");
    assert.equal(state.players[0].totalScore, 12);
    assert.equal(state.players[1].totalScore, 0);
  });

  it("immediately ends the round for everyone when someone achieves Flip 7", () => {
    const state = riggedGame(
      ["Alice", "Bob"],
      [
        numCard(0, 1), // deal Alice
        numCard(10, 2), // deal Bob
        numCard(1, 3), // A
        numCard(2, 4), // B
        numCard(3, 5), // A (3)
        numCard(4, 6), // B (2)
        numCard(5, 7), // A (4)
        numCard(6, 8), // B (3)
        numCard(7, 9), // A (5)
        numCard(8, 10), // B (4)
        numCard(9, 11), // A (6)
        numCard(11, 12), // B (5)
        numCard(12, 13), // A (7th unique number -> FLIP 7!)
      ]
    );

    stepDeal(state);
    stepDeal(state);
    for (let i = 0; i < 11; i++) {
      playerHit(state);
    }

    assert.equal(state.phase, "round-over");
    assert.equal(state.players[0].status, "flip7");
    // Alice: 0+1+3+5+7+9+12 = 37 + 15 bonus = 52
    assert.equal(state.players[0].totalScore, 37 + FLIP7_BONUS);
    // Bob was still active and keeps his 10+2+4+6+8+11 = 41
    assert.equal(state.players[1].totalScore, 41);
    assert.equal(state.roundSummary.reason, "flip7");
    assert.equal(state.roundSummary.flip7PlayerIndex, 0);
  });

  it("prevents staying if a player has no cards in front of them", () => {
    const state = riggedGame(
      ["Alice", "Bob"],
      [
        actCard(ACTIONS.FREEZE, 1), // Alice dealt Freeze -> plays on Bob -> Alice has 0 cards!
        numCard(6, 2), // Alice hits on turn
      ]
    );

    stepDeal(state); // Alice draws Freeze
    assert.equal(state.phase, "choose-target");
    chooseTarget(state, 1); // Freeze Bob (0 pts) before Bob is dealt!
    assert.equal(state.players[1].status, "frozen");
    // Deal skips Bob and enters turn for Alice
    assert.equal(state.phase, "turn");
    assert.equal(state.turnIndex, 0);
    assert.equal(canStay(state.players[0]), false);
    assert.throws(() => playerStay(state));

    playerHit(state);
    assert.equal(canStay(state.players[0]), true);
  });
});

describe("Action Cards & Edge Cases", () => {
  it("Second Chance saves from a duplicate and discards both cards", () => {
    const state = riggedGame(
      ["Alice", "Bob"],
      [
        numCard(8, 1), // deal A
        numCard(5, 2), // deal B
        actCard(ACTIONS.SECOND_CHANCE, 3), // A keeps Second Chance
        numCard(4, 4), // B hits
        numCard(8, 5), // A draws duplicate 8 -> saved!
      ]
    );

    stepDeal(state);
    stepDeal(state);
    playerHit(state); // A gets SC
    assert.ok(state.players[0].secondChance);
    playerHit(state); // B gets 4
    playerHit(state); // A draws duplicate 8 -> saved!
    assert.equal(state.players[0].status, "active");
    assert.equal(state.players[0].secondChance, null);
    assert.equal(state.players[0].numbers.length, 1);
    assert.equal(state.discard.length, 2); // SC + dup 8
    assert.equal(state.players[0].stats.secondChancesUsed, 1);
  });

  it("extra Second Chance must be gifted to another active player without one, or discarded", () => {
    const state = riggedGame(
      ["Alice", "Bob", "Cara"],
      [
        actCard(ACTIONS.SECOND_CHANCE, 1), // deal A -> keeps
        actCard(ACTIONS.SECOND_CHANCE, 2), // deal B -> keeps
        numCard(3, 3), // deal C
        actCard(ACTIONS.SECOND_CHANCE, 4), // A hits -> extra SC -> only Cara is eligible!
      ]
    );

    stepDeal(state);
    stepDeal(state);
    stepDeal(state);
    playerHit(state); // A draws extra SC
    assert.equal(state.phase, "choose-target");
    assert.deepEqual(state.pendingTarget.eligibleIndices, [2]);
    chooseTarget(state, 2);
    assert.ok(state.players[2].secondChance);
    assert.equal(state.phase, "turn");
    assert.equal(state.turnIndex, 1);
  });

  it("Flip Three defers Freeze/Flip Three until after all 3 cards, and cancels them if player busts", () => {
    // Case A: Survives Flip Three -> resolves deferred Freeze after 3 cards
    const stateA = riggedGame(
      ["Alice", "Bob"],
      [
        numCard(2, 1), // deal A
        numCard(4, 2), // deal B
        actCard(ACTIONS.FLIP3, 3), // A draws Flip 3 -> plays on B
        actCard(ACTIONS.FREEZE, 4), // B flip 1/3 -> queued!
        numCard(7, 5), // B flip 2/3 -> unique
        modCard("+4", 6), // B flip 3/3 -> modifier
      ]
    );

    stepDeal(stateA);
    stepDeal(stateA);
    playerHit(stateA); // A draws Flip 3
    chooseTarget(stateA, 1); // play on Bob
    assert.equal(stateA.phase, "flip3");

    stepFlip3(stateA); // Freeze queued
    assert.equal(stateA.phase, "flip3");
    assert.equal(stateA.flip3.remaining, 2);
    assert.equal(stateA.flip3.queuedActions.length, 1);

    stepFlip3(stateA); // 7
    assert.equal(stateA.phase, "flip3");
    assert.equal(stateA.flip3.remaining, 1);

    stepFlip3(stateA); // +4 -> finishes Flip 3, now Bob resolves queued Freeze!
    assert.equal(stateA.phase, "choose-target");
    assert.equal(stateA.pendingTarget.chooserIndex, 1);
    assert.equal(stateA.pendingTarget.reason, ACTIONS.FREEZE);
    chooseTarget(stateA, 0); // Bob freezes Alice!
    assert.equal(stateA.players[0].status, "frozen");
    assert.equal(stateA.phase, "turn");
    assert.equal(stateA.turnIndex, 1);

    // Case B: Busts on flip 2 of Flip Three -> queued Freeze is discarded, NOT resolved!
    const stateB = riggedGame(
      ["Alice", "Bob"],
      [
        numCard(2, 1), // deal A
        numCard(4, 2), // deal B
        actCard(ACTIONS.FLIP3, 3), // A draws Flip 3 -> plays on B
        actCard(ACTIONS.FREEZE, 4), // B flip 1/3 -> queued
        numCard(4, 5), // B flip 2/3 -> duplicate 4 -> BUST!
        numCard(9, 6), // never drawn!
      ]
    );

    stepDeal(stateB);
    stepDeal(stateB);
    playerHit(stateB);
    chooseTarget(stateB, 1);
    stepFlip3(stateB); // Freeze queued
    stepFlip3(stateB); // BUST!
    assert.equal(stateB.players[1].status, "busted");
    assert.equal(stateB.phase, "turn");
    assert.equal(stateB.turnIndex, 0);
    // The 9 was never drawn, and the queued Freeze was discarded
    assert.equal(stateB.deck.length, 1);
    assert.equal(stateB.discard.length, 1);
    assert.equal(stateB.discard[0].action, ACTIONS.FREEZE);
  });

  it("Second Chance revealed mid-Flip Three immediately protects against later flips in that Flip Three", () => {
    const state = riggedGame(
      ["Alice", "Bob"],
      [
        numCard(3, 1), // deal A
        numCard(10, 2), // deal B
        actCard(ACTIONS.FLIP3, 3), // A plays Flip 3 on B
        actCard(ACTIONS.SECOND_CHANCE, 4), // B flip 1/3 -> equipped immediately!
        numCard(10, 5), // B flip 2/3 -> dup 10 -> SAVED by SC!
        numCard(6, 6), // B flip 3/3 -> safe!
      ]
    );

    stepDeal(state);
    stepDeal(state);
    playerHit(state);
    chooseTarget(state, 1);
    stepFlip3(state); // SC equipped
    assert.ok(state.players[1].secondChance);
    stepFlip3(state); // dup 10 saved
    assert.equal(state.players[1].status, "active");
    assert.equal(state.players[1].secondChance, null);
    stepFlip3(state); // 6 -> finishes Flip 3
    assert.equal(state.players[1].roundScore, 16);
    assert.equal(state.phase, "turn");
  });
});

describe("Deck Persistence, Reshuffling, Tiebreakers, and Full Game Simulations", () => {
  it("keeps deck persistent across rounds, reshuffles discard when empty, and rotates dealer", () => {
    const rng = seededRng(99);
    const state = createGame(
      [{ name: "A" }, { name: "B" }, { name: "C" }],
      { targetScore: 500 },
      rng
    );
    assert.equal(countAllCards(state), 94);

    // Play 12 rounds with bots to guarantee multiple deck reshuffles and check 94-card invariant every step
    let safety = 0;
    while (state.round <= 12 && state.phase !== "game-over" && safety++ < 5000) {
      assert.equal(countAllCards(state), 94);
      if (state.phase === "dealing") {
        stepDeal(state, rng);
      } else if (state.phase === "choose-target") {
        const target = decideActionTarget(state, rng);
        chooseTarget(state, target);
      } else if (state.phase === "flip3") {
        stepFlip3(state, rng);
      } else if (state.phase === "turn") {
        const act = decideTurnAction(state, state.turnIndex, rng);
        if (act === "hit") playerHit(state, rng);
        else playerStay(state);
      } else if (state.phase === "round-over") {
        const prevDealer = state.dealerIndex;
        startNextRound(state);
        assert.equal(state.dealerIndex, (prevDealer + 1) % 3);
      }
    }

    assert.equal(countAllCards(state), 94);
    assert.ok(state.round >= 5, "Should have progressed through several rounds");
  });

  it("triggers a tiebreaker round when two players tie for highest score >= targetScore", () => {
    const state = riggedGame(
      ["Alice", "Bob"],
      [numCard(10, 1), numCard(10, 2)],
      { targetScore: 200 }
    );
    state.players[0].totalScore = 190;
    state.players[1].totalScore = 190;

    stepDeal(state);
    stepDeal(state);
    playerStay(state); // Alice -> 200
    playerStay(state); // Bob -> 200 (tie!)

    assert.equal(state.phase, "round-over");
    assert.equal(state.isTiebreaker, true);
    assert.equal(state.winnerIndices.length, 0);

    // Next round breaks the tie
    startNextRound(state);
    state.deck = [numCard(5, 3), numCard(8, 4)].reverse(); // Bob deals first (dealer rotated to 1)
    stepDeal(state); // Bob gets 5
    stepDeal(state); // Alice gets 8
    playerStay(state); // Bob -> 205
    playerStay(state); // Alice -> 208 -> Alice wins!

    assert.equal(state.phase, "game-over");
    assert.deepEqual(state.winnerIndices, [0]);
  });

  it("computes exact hit odds including Second Chance protection", () => {
    const state = riggedGame(
      ["Alice", "Bob"],
      [
        numCard(5, 1), // deal A
        numCard(6, 2), // deal B
        numCard(5, 3), // in deck (dup for A)
        numCard(7, 4), // in deck (safe)
        numCard(8, 5), // in deck (safe)
        modCard("+2", 6), // in deck (safe)
      ]
    );
    stepDeal(state);
    stepDeal(state);

    const odds = getHitOdds(state, 0);
    assert.equal(odds.poolSize, 4);
    assert.equal(odds.dupCount, 1);
    assert.equal(odds.bustCount, 1);
    assert.equal(odds.bustProb, 0.25);

    // With Second Chance, dupCount is still 1 but bustProb is 0!
    state.players[0].secondChance = actCard(ACTIONS.SECOND_CHANCE, 99);
    const protectedOdds = getHitOdds(state, 0);
    assert.equal(protectedOdds.dupCount, 1);
    assert.equal(protectedOdds.bustCount, 0);
    assert.equal(protectedOdds.bustProb, 0);
    assert.equal(decideTurnAction(state, 0), "hit");
  });

  it("completes 25 full 4-player bot games cleanly without errors or card loss", () => {
    for (let g = 0; g < 25; g++) {
      const rng = seededRng(1000 + g);
      const state = createGame(
        [
          { name: "Cautious", isBot: true, botStyle: "cautious" },
          { name: "Balanced", isBot: true, botStyle: "balanced" },
          { name: "Bold", isBot: true, botStyle: "bold" },
          { name: "Wild", isBot: true, botStyle: "bold" },
        ],
        { targetScore: 200 },
        rng
      );

      let steps = 0;
      while (state.phase !== "game-over" && steps++ < 4000) {
        if (state.phase === "dealing") stepDeal(state, rng);
        else if (state.phase === "choose-target") chooseTarget(state, decideActionTarget(state, rng));
        else if (state.phase === "flip3") stepFlip3(state, rng);
        else if (state.phase === "turn") {
          const act = decideTurnAction(state, state.turnIndex, rng);
          if (act === "hit") playerHit(state, rng);
          else playerStay(state);
        } else if (state.phase === "round-over") {
          startNextRound(state);
        }
      }

      assert.equal(state.phase, "game-over", `Game ${g} did not finish`);
      assert.equal(state.winnerIndices.length, 1);
      assert.equal(countAllCards(state), 94);
      const winScore = state.players[state.winnerIndices[0]].totalScore;
      assert.ok(winScore >= 200);
    }
  });
});
