import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  ACTIONS,
  CARD_KINDS,
  EDITIONS,
  FLIP7_BONUS,
  SPECIALS,
  canStay,
  chooseCard,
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
import { decideActionTarget, decideCardChoice, decideTurnAction } from "../js/ai.js";

function numCard(value, id = 1000 + value, special = null) {
  return { id, kind: CARD_KINDS.NUMBER, value, special, label: String(value) };
}

function modCard(mod, id = 2000) {
  if (mod === "x2") {
    return {
      id,
      kind: CARD_KINDS.MODIFIER,
      mod: "x2",
      value: 2,
      isMultiplier: true,
      isDivider: false,
      isNegative: false,
      label: "×2",
    };
  }
  if (mod === "÷2") {
    return {
      id,
      kind: CARD_KINDS.MODIFIER,
      mod: "÷2",
      value: 2,
      isMultiplier: false,
      isDivider: true,
      isNegative: true,
      label: "÷2",
    };
  }
  const value = Number(mod);
  return {
    id,
    kind: CARD_KINDS.MODIFIER,
    mod,
    value,
    isMultiplier: false,
    isDivider: false,
    isNegative: value < 0,
    label: value < 0 ? `−${Math.abs(value)}` : `+${value}`,
  };
}

function actCard(action, id = 3000) {
  const labels = {
    [ACTIONS.FREEZE]: "Freeze",
    [ACTIONS.FLIP3]: "Flip Three",
    [ACTIONS.SECOND_CHANCE]: "Second Chance",
    [ACTIONS.JUST_ONE_MORE]: "Just One More!",
    [ACTIONS.FLIP4]: "Flip Four!",
    [ACTIONS.SWAP]: "Swap",
    [ACTIONS.STEAL]: "Steal",
    [ACTIONS.DISCARD]: "Discard",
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

function riggedGame(playerNames, topCards, options = {}) {
  const state = createGame(
    playerNames.map((name) => ({ name })),
    options,
    seededRng(1)
  );
  state.deck = topCards.slice().reverse();
  return state;
}

describe("Classic Flip 7 — Deck & Scoring", () => {
  it("contains exactly 94 official cards with exact triangular counts", () => {
    const deck = createDeck(EDITIONS.CLASSIC);
    assert.equal(deck.length, 94);

    const nums = deck.filter((c) => c.kind === CARD_KINDS.NUMBER);
    const mods = deck.filter((c) => c.kind === CARD_KINDS.MODIFIER);
    const acts = deck.filter((c) => c.kind === CARD_KINDS.ACTION);

    assert.equal(nums.length, 79);
    assert.equal(mods.length, 6);
    assert.equal(acts.length, 9);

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

  it("applies x2 to number sum BEFORE additive modifiers, plus Flip 7 bonus", () => {
    const player = {
      status: "flip7",
      numbers: [0, 2, 4, 6, 8, 10, 12].map((n, i) => numCard(n, i)), // sum = 42
      modifiers: [modCard("x2", 100), modCard("+6", 101), modCard("+4", 102)],
    };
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

describe("Classic Flip 7 — Turn Flow & Action Edge Cases", () => {
  it("handles initial deal, Hit, Stay, and Bust", () => {
    const state = riggedGame(
      ["Alice", "Bob"],
      [numCard(5, 1), numCard(9, 2), numCard(7, 3), numCard(9, 4)]
    );

    stepDeal(state);
    stepDeal(state);
    assert.equal(state.phase, "turn");

    playerHit(state);
    assert.equal(state.players[0].roundScore, 12);

    playerHit(state);
    assert.equal(state.players[1].status, "busted");

    playerStay(state);
    assert.equal(state.phase, "round-over");
    assert.equal(state.players[0].totalScore, 12);
    assert.equal(state.players[1].totalScore, 0);
  });

  it("immediately ends the round for everyone when someone achieves Flip 7", () => {
    const state = riggedGame(
      ["Alice", "Bob"],
      [
        numCard(0, 1),
        numCard(10, 2),
        numCard(1, 3),
        numCard(2, 4),
        numCard(3, 5),
        numCard(4, 6),
        numCard(5, 7),
        numCard(6, 8),
        numCard(7, 9),
        numCard(8, 10),
        numCard(9, 11),
        numCard(11, 12),
        numCard(12, 13),
      ]
    );

    stepDeal(state);
    stepDeal(state);
    for (let i = 0; i < 11; i++) playerHit(state);

    assert.equal(state.phase, "round-over");
    assert.equal(state.players[0].status, "flip7");
    assert.equal(state.players[0].totalScore, 37 + FLIP7_BONUS);
    assert.equal(state.players[1].totalScore, 41);
  });

  it("prevents staying if a player has no cards in front of them", () => {
    const state = riggedGame(["Alice", "Bob"], [actCard(ACTIONS.FREEZE, 1), numCard(6, 2)]);
    stepDeal(state);
    chooseTarget(state, 1);
    assert.equal(state.phase, "turn");
    assert.equal(canStay(state.players[0]), false);
    assert.throws(() => playerStay(state));
    playerHit(state);
    assert.equal(canStay(state.players[0]), true);
  });

  it("Second Chance saves from a duplicate and extra Second Chance gifts properly", () => {
    const state = riggedGame(
      ["Alice", "Bob", "Cara"],
      [
        actCard(ACTIONS.SECOND_CHANCE, 1),
        actCard(ACTIONS.SECOND_CHANCE, 2),
        numCard(3, 3),
        actCard(ACTIONS.SECOND_CHANCE, 4),
      ]
    );
    stepDeal(state);
    stepDeal(state);
    stepDeal(state);
    playerHit(state);
    assert.equal(state.phase, "choose-target");
    assert.deepEqual(state.pendingTarget.eligibleIndices, [2]);
    chooseTarget(state, 2);
    assert.ok(state.players[2].secondChance);
  });

  it("Flip Three defers Freeze/Flip Three until after all 3 cards and cancels on bust", () => {
    const stateA = riggedGame(
      ["Alice", "Bob"],
      [
        numCard(2, 1),
        numCard(4, 2),
        actCard(ACTIONS.FLIP3, 3),
        actCard(ACTIONS.FREEZE, 4),
        numCard(7, 5),
        modCard("+4", 6),
      ]
    );
    stepDeal(stateA);
    stepDeal(stateA);
    playerHit(stateA);
    chooseTarget(stateA, 1);
    stepFlip3(stateA);
    stepFlip3(stateA);
    stepFlip3(stateA);
    assert.equal(stateA.phase, "choose-target");
    assert.equal(stateA.pendingTarget.reason, ACTIONS.FREEZE);
    chooseTarget(stateA, 0);
    assert.equal(stateA.players[0].status, "frozen");

    const stateB = riggedGame(
      ["Alice", "Bob"],
      [
        numCard(2, 1),
        numCard(4, 2),
        actCard(ACTIONS.FLIP3, 3),
        actCard(ACTIONS.FREEZE, 4),
        numCard(4, 5),
        numCard(9, 6),
      ]
    );
    stepDeal(stateB);
    stepDeal(stateB);
    playerHit(stateB);
    chooseTarget(stateB, 1);
    stepFlip3(stateB);
    stepFlip3(stateB);
    assert.equal(stateB.players[1].status, "busted");
    assert.equal(stateB.deck.length, 1);
    assert.equal(stateB.discard[0].action, ACTIONS.FREEZE);
  });

  it("Second Chance revealed mid-Flip Three immediately protects against later flips", () => {
    const state = riggedGame(
      ["Alice", "Bob"],
      [
        numCard(3, 1),
        numCard(10, 2),
        actCard(ACTIONS.FLIP3, 3),
        actCard(ACTIONS.SECOND_CHANCE, 4),
        numCard(10, 5),
        numCard(6, 6),
      ]
    );
    stepDeal(state);
    stepDeal(state);
    playerHit(state);
    chooseTarget(state, 1);
    stepFlip3(state);
    stepFlip3(state);
    stepFlip3(state);
    assert.equal(state.players[1].roundScore, 16);
  });
});

describe("Flip 7: With a Vengeance — Deck, Special Numbers & Scoring", () => {
  it("contains exactly 108 official cards with 92 numbers (0-13 + 3 specials), 6 negative modifiers, and 10 actions", () => {
    const deck = createDeck(EDITIONS.VENGEANCE);
    assert.equal(deck.length, 108);

    const nums = deck.filter((c) => c.kind === CARD_KINDS.NUMBER);
    const mods = deck.filter((c) => c.kind === CARD_KINDS.MODIFIER);
    const acts = deck.filter((c) => c.kind === CARD_KINDS.ACTION);

    assert.equal(nums.length, 92);
    assert.equal(mods.length, 6);
    assert.equal(acts.length, 10);

    assert.equal(nums.filter((c) => c.special === SPECIALS.THE_ZERO).length, 1);
    assert.equal(nums.filter((c) => c.special === SPECIALS.UNLUCKY_7).length, 1);
    assert.equal(nums.filter((c) => c.special === SPECIALS.LUCKY_13).length, 1);
    assert.equal(nums.filter((c) => c.value === 7).length, 7);
    assert.equal(nums.filter((c) => c.value === 13).length, 13);

    assert.deepEqual(
      mods.map((m) => m.mod).sort(),
      ["-10", "-2", "-4", "-6", "-8", "÷2"]
    );
    for (const a of [
      ACTIONS.JUST_ONE_MORE,
      ACTIONS.FLIP4,
      ACTIONS.SWAP,
      ACTIONS.STEAL,
      ACTIONS.DISCARD,
    ]) {
      assert.equal(acts.filter((c) => c.action === a).length, 2);
    }
  });

  it("scores ÷2 (rounded down) BEFORE negative subtractions, floors at 0, and applies Flip 7 +15", () => {
    // Official rulebook example: 49 -> ÷2 = 24 -> -6 = 18
    assert.equal(
      computeRoundScore({
        status: "stayed",
        numbers: [13, 12, 11, 8, 5].map((n, i) => numCard(n, i)), // 49
        modifiers: [modCard("÷2", 100), modCard("-6", 101)],
      }),
      18
    );

    // Official rulebook example: 48 -> ÷2 = 24 -> -4 = 20 -> +15 Flip 7 = 35
    assert.equal(
      computeRoundScore({
        status: "flip7",
        numbers: [12, 11, 10, 6, 4, 3, 2].map((n, i) => numCard(n, i)), // 48
        modifiers: [modCard("÷2", 100), modCard("-4", 101)],
      }),
      35
    );

    // Cannot drop below 0 in standard Vengeance
    assert.equal(
      computeRoundScore({
        status: "stayed",
        numbers: [numCard(4, 1)],
        modifiers: [modCard("-10", 2)],
      }),
      0
    );
  });

  it("The Zero prevents Staying and wipes score to 0 unless player Flips 7", () => {
    const state = riggedGame(
      ["Alice", "Bob"],
      [numCard(0, 1, SPECIALS.THE_ZERO), numCard(8, 2), numCard(12, 3)],
      { edition: EDITIONS.VENGEANCE }
    );
    stepDeal(state);
    stepDeal(state);
    assert.equal(canStay(state.players[0]), false);
    playerHit(state); // Alice gets 12, still holds The Zero -> score 0!
    assert.equal(state.players[0].roundScore, 0);
    assert.equal(canStay(state.players[0]), false);

    // If Alice reaches 7 cards with The Zero, Zero's penalty lifts!
    const flip7Zero = {
      status: "flip7",
      numbers: [
        numCard(0, 1, SPECIALS.THE_ZERO),
        numCard(2, 2),
        numCard(3, 3),
        numCard(4, 4),
        numCard(5, 5),
        numCard(6, 6),
        numCard(10, 7),
      ], // sum = 30
      modifiers: [],
    };
    assert.equal(computeRoundScore(flip7Zero), 30 + FLIP7_BONUS);
  });

  it("Unlucky 7 wipes all prior numbers & modifiers without busting even with an existing 7", () => {
    const state = riggedGame(
      ["Alice", "Bob"],
      [
        numCard(7, 1), // Alice ordinary 7
        numCard(5, 2), // Bob
        numCard(12, 3), // Alice 12
        numCard(6, 4), // Bob
        numCard(7, 5, SPECIALS.UNLUCKY_7), // Alice Unlucky 7 -> discards old 7 and 12, NO BUST!
        numCard(8, 6), // Bob
        numCard(7, 7), // Alice draws ANOTHER 7 later -> NOW busts!
      ],
      { edition: EDITIONS.VENGEANCE }
    );

    stepDeal(state);
    stepDeal(state);
    playerHit(state); // A: [7, 12]
    playerHit(state); // B: [5, 6]
    playerHit(state); // A draws Unlucky 7 -> kept only [Unlucky 7]
    assert.equal(state.players[0].status, "active");
    assert.equal(state.players[0].numbers.length, 1);
    assert.equal(state.players[0].numbers[0].special, SPECIALS.UNLUCKY_7);
    assert.equal(state.discard.length, 2);

    playerHit(state); // B
    playerHit(state); // A draws ordinary 7 -> BUST!
    assert.equal(state.players[0].status, "busted");
  });

  it("Lucky 13 allows two 13s (both score and count toward Flip 7) and busts on a third 13", () => {
    const state = riggedGame(
      ["Alice", "Bob"],
      [
        numCard(13, 1, SPECIALS.LUCKY_13), // deal A
        numCard(4, 2), // deal B
        numCard(13, 3), // A second 13 -> SAFE! (26 pts, 2 cards)
        numCard(5, 4), // B
        numCard(13, 5), // A third 13 -> BUST!
      ],
      { edition: EDITIONS.VENGEANCE }
    );
    stepDeal(state);
    stepDeal(state);
    playerHit(state);
    assert.equal(state.players[0].status, "active");
    assert.equal(state.players[0].numbers.length, 2);
    assert.equal(state.players[0].roundScore, 26);

    playerHit(state);
    playerHit(state);
    assert.equal(state.players[0].status, "busted");
  });
});

describe("Flip 7: With a Vengeance — Actions & Non-Busted Targeting", () => {
  it("Negative Modifiers and Just One More! can target Stayed players", () => {
    const state = riggedGame(
      ["Alice", "Bob"],
      [
        numCard(12, 1), // deal A
        numCard(10, 2), // deal B
        modCard("÷2", 3), // B draws ÷2 -> plays on Stayed Alice!
        actCard(ACTIONS.JUST_ONE_MORE, 4), // B draws Just One More -> plays on Stayed Alice!
        numCard(12, 5), // Forced card for Stayed Alice -> duplicate 12 -> BUSTS Stayed Alice!
      ],
      { edition: EDITIONS.VENGEANCE }
    );
    stepDeal(state);
    stepDeal(state);
    playerStay(state); // Alice stays at 12
    assert.equal(state.players[0].status, "stayed");

    playerHit(state); // Bob draws ÷2
    assert.equal(state.phase, "choose-target");
    assert.deepEqual(state.pendingTarget.eligibleIndices, [0, 1]);
    chooseTarget(state, 0); // Penalize Stayed Alice -> 6 pts!
    assert.equal(state.players[0].roundScore, 6);

    playerHit(state); // Bob draws Just One More!
    chooseTarget(state, 0); // Force Stayed Alice to draw 1 card
    assert.equal(state.phase, "flip3");
    stepFlip3(state); // Alice draws duplicate 12 -> BUST!
    assert.equal(state.players[0].status, "busted");
    assert.equal(state.players[0].roundScore, 0);
  });

  it("Swap can bust TWO players simultaneously (official FAQ case)", () => {
    const state = riggedGame(
      ["Alice", "Bob", "Cara"],
      [
        numCard(10, 1), // deal A
        numCard(10, 2), // deal B
        numCard(4, 3), // deal C
        numCard(11, 4), // A: [10, 11]
        numCard(11, 5), // B: [10, 11]
        actCard(ACTIONS.SWAP, 6), // C draws Swap!
      ],
      { edition: EDITIONS.VENGEANCE }
    );
    stepDeal(state);
    stepDeal(state);
    stepDeal(state);
    playerHit(state); // A gets 11
    playerHit(state); // B gets 11
    playerHit(state); // C draws Swap!

    assert.equal(state.phase, "choose-card");
    // Swap Alice's 10 (index 0) with Bob's 11 (index 1) -> Alice gets [11, 11] BUST, Bob gets [10, 10] BUST!
    chooseCard(state, 0, "numbers", 0);
    assert.equal(state.phase, "choose-card");
    chooseCard(state, 1, "numbers", 1);

    assert.equal(state.players[0].status, "busted");
    assert.equal(state.players[1].status, "busted");
    assert.equal(state.players[2].status, "active");
  });

  it("Steal can complete Flip 7 or bust the stealer on a duplicate, and Discard removes any card", () => {
    const state = riggedGame(
      ["Alice", "Bob"],
      [
        numCard(11, 1), // deal A
        numCard(11, 2), // deal B
        actCard(ACTIONS.STEAL, 3), // A forced to steal Bob's 11 -> A busts!
      ],
      { edition: EDITIONS.VENGEANCE }
    );
    stepDeal(state);
    stepDeal(state);
    playerHit(state); // A draws Steal
    assert.equal(state.phase, "choose-card");
    chooseCard(state, 1, "numbers", 0);
    assert.equal(state.players[0].status, "busted");
    assert.equal(state.players[1].numbers.length, 0);

    // Discard test: remove own penalty modifier
    const stateD = riggedGame(
      ["Alice", "Bob"],
      [numCard(10, 1), numCard(8, 2), modCard("-8", 3), actCard(ACTIONS.DISCARD, 4)],
      { edition: EDITIONS.VENGEANCE }
    );
    stepDeal(stateD);
    stepDeal(stateD);
    playerHit(stateD); // A draws -8 -> puts on B
    chooseTarget(stateD, 1);
    assert.equal(stateD.players[1].roundScore, 0);
    playerHit(stateD); // B draws Discard -> removes own -8!
    chooseCard(stateD, 1, "modifiers", 0);
    assert.equal(stateD.players[1].roundScore, 8);
  });

  it("Flip Four resolves Unlucky 7 immediately and defers Modifiers/Actions until all 4 flips finish", () => {
    const state = riggedGame(
      ["Alice", "Bob"],
      [
        numCard(3, 1), // deal A
        numCard(9, 2), // deal B
        actCard(ACTIONS.FLIP4, 3), // A plays Flip Four on B
        numCard(7, 4, SPECIALS.UNLUCKY_7), // B flip 1/4 -> immediately wipes 9, keeps Unlucky 7!
        modCard("-4", 5), // B flip 2/4 -> queued!
        numCard(12, 6), // B flip 3/4 -> safe (7, 12)
        numCard(2, 7), // B flip 4/4 -> safe (7, 12, 2 = 21) -> now resolves queued -4!
      ],
      { edition: EDITIONS.VENGEANCE }
    );
    stepDeal(state);
    stepDeal(state);
    playerHit(state);
    chooseTarget(state, 1);
    assert.equal(state.phase, "flip3");
    assert.equal(state.flip3.remaining, 4);

    stepFlip3(state); // Unlucky 7 fires immediately!
    assert.equal(state.players[1].numbers.length, 1);
    assert.equal(state.players[1].numbers[0].special, SPECIALS.UNLUCKY_7);

    stepFlip3(state); // -4 queued
    assert.equal(state.flip3.queuedActions.length, 1);
    stepFlip3(state); // 12
    stepFlip3(state); // 2 -> finishes Flip Four, enters choose-target for queued -4!
    assert.equal(state.phase, "choose-target");
    assert.equal(state.pendingTarget.reason, "vengeance-modifier");
    chooseTarget(state, 0); // Bob slaps -4 onto Alice!
    assert.equal(state.players[0].roundScore, 0);
    assert.equal(state.players[1].roundScore, 21);
  });
});

describe("Full Game Simulations & Invariants (Classic + Vengeance)", () => {
  it("completes 25 full 4-player Classic bot games with 94-card conservation", () => {
    for (let g = 0; g < 25; g++) {
      const rng = seededRng(1000 + g);
      const state = createGame(
        [
          { name: "Cautious", isBot: true, botStyle: "cautious" },
          { name: "Balanced", isBot: true, botStyle: "balanced" },
          { name: "Bold", isBot: true, botStyle: "bold" },
          { name: "Wild", isBot: true, botStyle: "bold" },
        ],
        { edition: EDITIONS.CLASSIC, targetScore: 200 },
        rng
      );

      let steps = 0;
      while (state.phase !== "game-over" && steps++ < 4000) {
        assert.equal(countAllCards(state), 94);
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

      assert.equal(state.phase, "game-over", `Classic game ${g} did not finish`);
      assert.equal(countAllCards(state), 94);
    }
  });

  it("completes 25 full 4-player With a Vengeance bot games with 108-card conservation", () => {
    for (let g = 0; g < 25; g++) {
      const rng = seededRng(5000 + g);
      const state = createGame(
        [
          { name: "Cautious", isBot: true, botStyle: "cautious" },
          { name: "Balanced", isBot: true, botStyle: "balanced" },
          { name: "Bold", isBot: true, botStyle: "bold" },
          { name: "Wild", isBot: true, botStyle: "bold" },
        ],
        { edition: EDITIONS.VENGEANCE, targetScore: 200 },
        rng
      );

      let steps = 0;
      while (state.phase !== "game-over" && steps++ < 6000) {
        assert.equal(countAllCards(state), 108);
        if (state.phase === "dealing") stepDeal(state, rng);
        else if (state.phase === "choose-target") chooseTarget(state, decideActionTarget(state, rng));
        else if (state.phase === "choose-card") {
          const pick = decideCardChoice(state, rng);
          chooseCard(state, pick.playerIndex, pick.zone, pick.cardIndex);
        } else if (state.phase === "flip3") stepFlip3(state, rng);
        else if (state.phase === "turn") {
          const act = decideTurnAction(state, state.turnIndex, rng);
          if (act === "hit") playerHit(state, rng);
          else playerStay(state);
        } else if (state.phase === "round-over") {
          startNextRound(state);
        }
      }

      assert.equal(state.phase, "game-over", `Vengeance game ${g} did not finish`);
      assert.equal(countAllCards(state), 108);
    }
  });

  it("computes exact Vengeance hit odds accounting for Lucky 13 and Unlucky 7", () => {
    const state = riggedGame(
      ["Alice", "Bob"],
      [
        numCard(13, 1, SPECIALS.LUCKY_13), // deal A
        numCard(7, 2), // deal B
        numCard(13, 3), // safe for A (2nd 13 with Lucky 13!)
        numCard(7, 4, SPECIALS.UNLUCKY_7), // safe for B (Unlucky 7 never busts!)
        numCard(7, 5), // dup for B!
      ],
      { edition: EDITIONS.VENGEANCE }
    );
    stepDeal(state);
    stepDeal(state);

    // Alice holds Lucky 13 -> the ordinary 13 in deck is SAFE (0% bust!)
    const oddsA = getHitOdds(state, 0);
    assert.equal(oddsA.bustCount, 0);
    assert.equal(oddsA.bustProb, 0);

    // Bob holds ordinary 7 -> Unlucky 7 is NOT a bust, only the ordinary 7 is a bust (1/3)
    const oddsB = getHitOdds(state, 1);
    assert.equal(oddsB.bustCount, 1);
    assert.equal(oddsB.poolSize, 3);
  });
});
