# Short Fuse

A hot-potato party game for any size family. One phone, tablet, or laptop **is the bomb**. A secret fuse is burning, and whoever is holding it when it blows takes the hit. There are no accounts, no server, and nothing to install: it is plain HTML, CSS, and JavaScript.

Live: <https://apps.smithworx.com/fuse>

## Play

1. Add names (comma-separated works), or tap a quick number like **8** to skip names. Add them in the order people are sitting; the bomb travels around the circle in that order.
2. Pick a game mode, fuse length, and prompt packs, then tap **Light the fuse**.
3. The bomb lands in your hands and shows a prompt, such as *Name... a Christmas carol*. Say something that fits, out loud and fast, then tap **PASS** and hand the device to the next person.
4. The group is the judge. If an answer is a repeat or a miss, anyone yells **NOPE!** and the holder taps it: the fuse loses 1.5 seconds and they try again.
5. When the fuse runs out the bomb goes **BOOM** on whoever is holding it. They take a life (or a scorch), do a dare if dares are on, and the next round starts with them.

Works for 2 to 40 players. For a big group, use a tablet or the TV and pass it across the room; for a small group a phone is perfect.

### Modes

| Mode | How it ends |
|------|-------------|
| **Last one standing** | Everyone starts with lives (default scales with group size: 3 for up to 6 people, 2 up to 12, 1 above). Run out of lives and you are out. The last player left wins. |
| **Party rounds** | A fixed number of booms and nobody sits out. Fewest scorches wins; ties share the win. |

### Twist cards

About one turn in three carries a twist (turn them off in setup):

| Twist | Effect |
|-------|--------|
| 🔄 Reverse | The circle changes direction for good. Pass it back the way it came. |
| ⏭️ Skip | Skip the next person. |
| 🎯 Wild pass | Hand it to anyone you like (pick them from a list). |
| 🔥 Overheat | The fuse burns 3x faster on this turn. |
| 🧊 Cool down | The fuse is paused on this turn. |
| 🎭 Voice | Answer like a pirate, an opera singer, a sleepy sloth, and so on. |

### The fuse

- Length is random and secret: **Short** (about 8-18 s), **Medium** (14-32 s), or **Long** (24-55 s), scaled up for bigger circles.
- **Tense ticking**: the ticking speeds up and the bomb's face gets nervous as time runs out, so you can hear it coming.
- **Sneaky ticking**: steady ticking and a calm face until the last second.

### Prompt packs

Christmas Cheer, Scripture & Nativity, Everyday Anything, Animals & Nature, Movies Music & Play, Silly & Creative, and Little Kids. Prompts do not repeat until a whole deck has been used. Pack contents live in [`data/prompts.js`](data/prompts.js), along with the silly voices and the dares.

### Keys (laptop / TV)

| Key | Action |
|-----|--------|
| `Space` / `Enter` / `→` | Pass |
| `N` / `←` | Nope! |
| `P` / `Esc` | Pause / resume |
| `M` | Mute |

## Run it

Open `index.html` in a browser, or serve the repo's `apps/` folder:

```sh
cd apps && python3 -m http.server 8765
# http://localhost:8765/fuse/
```

Tests for the rules (Node 18+):

```sh
node --test fuse/test/
```

## Files

| File | What it does |
|------|--------------|
| `index.html` | Every screen: setup, ready, play, boom, results |
| `js/logic.js` | Pure rules: turn order, twists, fuse, scoring (no DOM; unit tested) |
| `js/app.js` | UI, game loop, settings saved in `localStorage` |
| `js/audio.js` | Synthesized ticks, booms, and jingles (Web Audio, no audio files) |
| `js/fx.js` | Explosion and confetti particles |
| `data/prompts.js` | Prompt packs, voices, and dares |

The screen stays awake during a game where the browser supports it, and the game pauses itself if the tab is hidden.
