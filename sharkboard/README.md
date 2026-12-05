# Sharkboard

Scoreboard-first ref console for kids arena games (Nerf parties and beyond), with a synced player display.

## Live

- Command: https://smithworx.github.io/apps/sharkboard/
- Display: https://smithworx.github.io/apps/sharkboard/?display=1

## How to use

1. Open the command page on the ref device.
2. Click **Open Display** and drag that window to the TV (Fullscreen or `F`).
3. Tap a **Game** to set the name and timer — or type in **Now Playing**.
4. Pick **1–6 teams**, rename them, and drive scores with big +/−. Use **Start** / **3-2-1**, signals, and **Flash Rules**.

## Local

```bash
cd sharkboard
python3 -m http.server 8765
```

Then open `http://localhost:8765/` and `http://localhost:8765/?display=1`.
