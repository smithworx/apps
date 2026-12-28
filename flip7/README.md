# Flip 7

A digital tabletop edition of **Flip 7** — supporting both **Classic** (94 cards) and **With a Vengeance** (108 cards). Play solo against card-counting bots, pass-and-play with friends, or mix humans and bots (2 to 12 players). Static HTML, CSS, and JavaScript — no build step, no server.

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

## Editions

### Classic (94 Cards)
- **79 Number cards:** twelve `12`s down to one `1`, plus one `0`.
- **6 Score Modifiers:** `+2`, `+4`, `+6`, `+8`, `+10`, `×2` (`×2` doubles the Number sum before additive bonuses).
- **9 Action cards (3 each):** `Freeze`, `Flip Three`, and `Second Chance`.

### With a Vengeance (108 Cards)
- **92 Number cards (`0`–`13`):** Extends the triangular pyramid up to thirteen `13`s, with **3 Special Number cards**:
  - **The Zero (×1):** Forces your round score to `0` unless you achieve Flip 7, and you must keep hitting on your turn.
  - **Unlucky 7 (×1):** Immediately discards all other Number & Modifier cards in front of you, keeping only this `7` (cannot bust on arrival; fires immediately during Flip Four!).
  - **Lucky 13 (×1):** Allows holding a **second `13`** without busting (both score and count toward Flip 7; a third `13` busts).
- **6 Negative Modifiers (1 each):** `−2`, `−4`, `−6`, `−8`, `−10`, and `÷2` (halves Number sum rounded down before subtractions; round score cannot drop below `0`). Playable on **any non-busted player**, including players who already Stayed.
- **10 Action cards (2 each):** `Just One More!`, `Flip Four!`, `Swap`, `Steal`, and `Discard` — all can target **any non-busted player** (even Stayed players!).

## Features

- **Flexible table (2–12 players):** Quick presets (Solo vs 3 Bots, 2 Humans, 4 Humans, 6 Mixed), custom names, and per-bot risk personalities (`Cautious`, `Balanced`, `Bold`).
- **Card-counting bot AI:** Uses only public table and remaining-deck information to weigh Hit/Stay EV, Special Numbers, Flip 7 chases, and tactical Action/Swap/Steal/Discard plays.
- **Optional Live Bust Odds & Deck Counter:** Toggleable exact bust probability on Hit and clickable remaining-deck breakdown (including Special Number indicators in Vengeance).
- **Synthesized Web Audio SFX & Canvas FX:** No external media files.
- **Auto-save & Resume:** Games in progress save automatically to `localStorage`.
- **Keyboard shortcuts:** `H` / `Space` to Hit or Flip, `S` to Stay.

## Files

```text
flip7/
  index.html          Setup, live card table, and modals
  css/flip7.css       Card-table styling, Classic + Vengeance themes & cards
  js/rules.js         Pure game engine & state machine (no DOM)
  js/ai.js            Public-information card-counting bot AI
  js/audio.js         Web Audio synthesized card & event sounds
  js/fx.js            Full-screen canvas particle effects
  js/app.js           UI controller, animations, persistence
  test/rules.test.mjs Unit & simulation tests (node --test)
```
