# Stratagem

Chess with Stratego-style hidden armies. Every piece moves like its chess counterpart, but nobody can see what anybody has. Hide your King, probe their lines, and capture the King you can't see. Static HTML/CSS/JS, no build step.

Live: `https://apps.smithworx.com/stratagem`

## Run locally

```bash
# from apps/
python3 -m http.server 8080
```

Open `http://localhost:8080/stratagem/`.

Run the rules/AI tests (Node 20+, no dependencies):

```bash
node --test stratagem/test/
```

## The game

- **Army (16 each):** King, Queen, 2 Rooks, 2 Bishops, 2 Knights, 6 Pawns, 2 Mines.
- **Setup:** secretly arrange your army on your first two ranks. The King must start on the home (back) rank. The opponent sees only face-down tokens.
- **Movement:** standard chess movement; Pawns step forward, capture diagonally, and may double-step on their first move. No castling, en passant, or check. Mines never move. Moves are public, so how a piece moves narrows what it can be (the "deductions" toggle shows the remaining possibilities on each enemy token).
- **Combat:** moving onto an enemy token attacks it. Both pieces are revealed and the higher rank wins.

| Piece | Rank | Special |
|-------|------|---------|
| Queen | 9 | Beats everything except a Mine |
| Rook | 5 | |
| King | 4 | Can attack, but if it loses you lose the game |
| Bishop / Knight | 3 | Equal ranks destroy each other |
| Pawn | 1 | Defuses Mines; beats a Queen when attacking her |
| Mine | none | Destroys any attacker except a Pawn |

  The attacker takes the square if it wins; the defender stays put if it wins; on a tie both are removed. Survivors stay face-up.
- **Winning:** capture the enemy King (any attacker wins, regardless of rank), leave the opponent with no legal moves, or the opponent resigns. If your own King loses a battle, you lose. A Pawn reaching the far rank becomes a revealed Queen. 100 moves without a battle is a draw.

## Modes

- **Computer** (Easy / Normal / Hard), playing White or Black. The computer only uses public information (revealed pieces, observed movement, piece counts) plus its own army. It never reads your hidden pieces.
- **Pass & play:** one device, two players, with hand-off screens that hide the board between turns.
- Games in progress are saved in the browser and can be resumed from the menu.

## Design notes

- **Why the King starts on the back rank:** a Queen, Rook, or Bishop on the front rank can slide the whole board on move one. With the King on the front rank that is a coin-flip instant loss. Behind the second rank it is unreachable until pieces move.
- **Deductions** are public knowledge, not cheats: a token's possible identities are filtered by every move it has made (a Knight jump is a Knight; a diagonal slide is a Bishop or Queen; anything that has moved is not a Mine), and by which pieces are already revealed or captured.
- **Computer play** is a heuristic evaluator: expected material swing of each attack from belief distributions over hidden pieces, threat/safety checks for the destination, king exposure, advancement, and a drift toward likely King locations. Difficulty changes the noise and which checks are used.

## Files

```text
stratagem/
  index.html
  css/stratagem.css
  js/rules.js   movement, combat, setup rules, deductions (pure, no DOM)
  js/ai.js      computer opponent and computer setup
  js/app.js     UI: setup, play flow, pass-and-play curtain, saving
  test/rules.test.mjs   rules + AI tests (node --test)
```
