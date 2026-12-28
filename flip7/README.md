# Flip 7

A digital tabletop edition of the **Flip 7** press-your-luck card game. Play solo against card-counting bots, pass-and-play with friends, or mix humans and bots (2 to 12 players). Static HTML, CSS, and JavaScript — no build step, no server.

Live: <https://apps.smithworx.com/flip7>

## Run locally

```bash
# from apps/
python3 -m http.server 8765
```

Open `http://localhost:8765/flip7/`.

Run the rules and AI tests (Node 20+, no dependencies):

```bash
node --test flip7/test/
```

## Official Rules Implemented

- **94-card triangular deck:** twelve `12`s, eleven `11`s, ten `10`s … down to one `1`, plus one `0` (79 number cards), six score modifiers (`+2`, `+4`, `+6`, `+8`, `+10`, `×2`), and nine action cards (`Freeze` ×3, `Flip Three` ×3, `Second Chance` ×3).
- **Persistent deck across rounds:** Cards from each round go to the discard pile and are only reshuffled when the draw pile runs dry (cards currently on the table stay put during a mid-round reshuffle). Dealer rotates clockwise each round.
- **Opening deal:** One face-up card per player in turn order; any Action card dealt pauses dealing immediately to resolve.
- **Hit or Stay:** Draw a duplicate number and you **bust** (0 points). Collect **7 unique number cards** to score a **+15 Flip 7 bonus** and end the round immediately for everyone.
- **Modifiers:** `×2` doubles the sum of your Number cards only, applied before additive modifiers (`+2`…`+10`) and the `+15` Flip 7 bonus.
- **Action cards:**
  - **Freeze:** Pick any active player (including yourself); they bank their current points and exit the round.
  - **Flip Three:** Pick any active player; they flip 3 cards one at a time, stopping early on Bust or Flip 7. Second Chance drawn mid-Flip Three activates immediately; Freeze or Flip Three drawn mid-Flip Three resolves after all 3 cards (only if they survive).
  - **Second Chance:** Keep up to one to cancel a duplicate number draw. Extra copies must be gifted to another active player without one, or discarded.
- **Winning & Tiebreakers:** First round where at least one player reaches the target score (default **200**), the highest score wins. Ties for the lead trigger extra tiebreaker rounds for everyone until there is a single winner.

## Features

- **Flexible table (2–12 players):** Quick presets (Solo vs 3 Bots, 2 Humans, 4 Humans, 6 Mixed), custom names, and per-bot risk personalities (`Cautious`, `Balanced`, `Bold`).
- **Card-counting bot AI:** Uses only public table and remaining-deck information to weigh Hit/Stay EV, Second Chance safety, Flip 7 chases, and tactical Freeze/Flip Three targeting.
- **Optional Live Bust Odds & Deck Counter:** Toggleable exact bust probability on Hit and clickable remaining-deck breakdown.
- **Synthesized Web Audio SFX & Canvas FX:** No external media files.
- **Auto-save & Resume:** Games in progress save automatically to `localStorage`.
- **Keyboard shortcuts:** `H` / `Space` to Hit or Flip, `S` to Stay.

## Files

```text
flip7/
  index.html          Setup, live card table, and modals
  css/flip7.css       Card-table styling, color-coded cards, responsive layout
  js/rules.js         Pure game engine & state machine (no DOM)
  js/ai.js            Public-information card-counting bot AI
  js/audio.js         Web Audio synthesized card & event sounds
  js/fx.js            Full-screen canvas particle effects
  js/app.js           UI controller, animations, persistence
  test/rules.test.mjs Unit & simulation tests (node --test)
```
