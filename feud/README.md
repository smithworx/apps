# Feud!

A family survey game for game night, in the style of Family Feud. The board goes on the TV, the host runs a separate control panel, and every game has a printable answer sheet.

Live: <https://smithworx.github.io/apps/feud>

## Run it

No build step and no dependencies. Either:

- Open `index.html` directly in a browser, or
- Serve the `apps/` folder and visit `/feud/`:

```bash
cd apps
python3 -m http.server 8000
# http://localhost:8000/feud/
```

## How to play

1. On the setup page, pick a game and name the two teams.
2. Click **Start game**. The board opens in a new window, and the setup tab becomes the host panel.
3. Drag the board window to the TV, click it once (so sound can play), and press `F` for fullscreen.
4. Run the game from the host panel. It shows every answer and moves through each round step by step: show the question, face-off, play, steal, and then award the points.

Rounds 1 to 3 score at 1x, round 4 at 2x, and round 5 at 3x. **Fast Money** is an optional bonus round at the end.

The board and host stay in sync with `BroadcastChannel` and `localStorage`, so both have to be open **in the same browser on the same computer**. Refreshing either window keeps the game. If you only have one screen, the board takes the same keyboard shortcuts as the host panel.

### Host shortcuts

| Key | Action |
|-----|--------|
| `1`–`8` | Reveal an answer |
| `X` | Strike |
| `Space` | Next step (show question, next round) |
| `←` / `→` | Give control to the team on the host's left or right (host panel faces the room, so this is mirrored from the TV) |
| `U` | Undo |
| `F` | Fullscreen (board) |
| `M` | Mute (board) |

## Printing

- Host cheat sheet: `guide.html` (one page of tips and shortcuts)
- One game: `print.html?game=<id>`, or the **Print answers** button on the setup page
- Every game: `print.html?game=all`

## Game data

Games live in [`data/games.js`](data/games.js) as `window.FEUD_GAMES`. They load with a plain `<script>` tag so the app also works from `file://`. Each game has 5 rounds plus 5 Fast Money questions:

```js
{
  id: "thanksgiving", title: "Thanksgiving Table", theme: "Holidays",
  rounds: [{ q: "Name a food you'd find on a Thanksgiving table", mult: 1,
    answers: [{ a: "Turkey", p: 38 }, { a: "Mashed potatoes", p: 16 } /* ... */] }],
  fastMoney: [{ q: "Name a pie flavor", answers: [/* ... */] }]
}
```

Rules: 4 to 8 answers per question, sorted from highest to lowest points, a total of 100 or less, and 24 characters or fewer per answer. The answers are written to sound like survey results, but they are not real polling data. Check the rules after editing:

```bash
node feud/tools/validate.mjs
```
