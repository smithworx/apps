# Nerf Battle Command Center

Referee console for an 80-minute kids Nerf party, plus a synced player display board.

## Live

- Command center: https://smithworx.github.io/apps/nerf-battle/
- Player display: https://smithworx.github.io/apps/nerf-battle/?display=1

## How to use

1. Open the command center on the ref laptop / iPad.
2. Click **Open Display** (or open the `?display=1` URL on the TV browser).
3. On the display window, click **Fullscreen** (or press `F`). Esc exits.
4. Drive the session from the command window:
   - Pick a game block (or **Free Play**) to load the timer and update the display title
   - **3-2-1 Go** for a start countdown on the display, then the clock starts
   - **Flash Rules** / **Show Board** to switch the player screen
   - Scoreboard, signals (whistle / horn), and arena map stay on the ref side

## Local

Open `index.html` in a browser, or:

```bash
cd nerf-battle
python3 -m http.server 8765
```

Then visit `http://localhost:8765/` and `http://localhost:8765/?display=1`.
