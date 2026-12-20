# Hunch

A family guessing-and-betting game in the style of Wits & Wagers. The TV shows the board, and everyone plays on their own phone. There are no accounts and no server of ours: the TV page is the game, and the phones connect to it directly over WebRTC.

Live: <https://apps.smithworx.com/hunch>

## Play

1. On the TV or laptop, open `tv.html`, pick a question pack, and click **Open the lobby**.
2. Everyone scans the QR code (or opens `play.html` and types the 4-letter code) and enters a name.
3. Press **Start game** (Space or Enter also works).

Each round:

1. **Guess**: a number question shows on the TV. Everyone types a guess on their phone. Nobody has to know the answer.
2. **Bet**: the guesses are sorted low to high on the board. Each player places 2 chips on the guess they think is **closest without going over**.
3. **Reveal**: the answer appears, the winning slot lights up, and points are awarded.

### Scoring

| Thing | Points |
|-------|--------|
| Each winning chip | 100 x odds |
| Making the winning guess | +200 |
| Last two rounds | everything x2 |

Odds: the middle guess is **2:1**, and each step outward adds 1 (up to **5:1**). If every guess is too high, the "all guesses too high" slot wins and pays **6:1**. Equal guesses share one slot. Rules live in [`js/logic.js`](js/logic.js).

### TV keys

| Key | Action |
|-----|--------|
| `Space` / `Enter` / `→` | Next step (start, close guesses, lock bets, next question) |
| `B` | Add a practice player (handy for testing alone) |
| `R` | Restart the game (asks first): same players, scores reset, back to the lobby |
| `F` | Fullscreen |
| `M` | Mute |

The round also moves on by itself when everyone has answered, or when the timer runs out (30, 45, or 60 seconds, or no timer).

## How it connects

- The TV page opens a [PeerJS](https://peerjs.com) room named `smithworx-hunch-<CODE>`. Phones dial that room by code. PeerJS's free public broker is used only to introduce the devices; game data then flows directly between them.
- Everyone needs internet, but they do not have to be on the same Wi-Fi.
- Refreshing the TV page resumes the game (state is saved in `localStorage`). Phones that lose connection or go to sleep rejoin on their own and keep their score.
- `lib/peerjs.min.js` (PeerJS 1.5.4) and `lib/qrcode.js` (qrcode-generator 1.4.4, MIT) are vendored, so there is nothing to install.

## Question packs

Six packs: Christmas Cheer, Scripture & Nativity, Wild Numbers, Science & Nature, Around the World, and Movies, Music & Games. There is also an "Everything mixed" option.

Packs live in [`data/questions.js`](data/questions.js). Every answer is a number. Add `year: true` so it is shown as `1843`, not `1,843`.

```js
{ q: "In what year was \"Jingle Bells\" first published?", a: 1857, year: true }
```

Choose **Our family** on the setup screen to type your own questions, one per line:

```
How old is Grandpa? | 78
How many cousins are here? | 14
```

## Restarting

- **Mid-game:** press `R` on the TV (or click "restart game" at the bottom left) and confirm. Same players and room code, scores reset, back to the lobby.
- **After the final scores:** **Play again** keeps the players, **New game** starts fresh with a new room code.
- **In the lobby:** "start over" returns to setup.

## Print

`print.html` (US Letter):

- `?view=mat` - betting mat for playing without phones
- `?view=score` - scoring sheet
- `?view=questions` - host question sheet with answers (`&pack=` any pack id from `data/questions.js`, e.g. `christmas`)

## Run locally

```bash
cd apps
python3 -m http.server 8000
# TV:    http://localhost:8000/hunch/tv.html
# Phone: the QR code points at the same host, so use your laptop's LAN IP or the live site
```

Tests for the scoring rules and question data:

```bash
node --test hunch/test/
```
