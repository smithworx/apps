# Tuner

Browser instrument tuner for guitar, banjo, ukulele, and chromatic notes. Uses the microphone and YIN-style pitch detection to show whether you are flat, sharp, or in tune.

Live: `https://smithworx.github.io/apps/tuner`

## Run locally

Serve the folder over HTTP (mic access needs a secure context — `localhost` counts):

```bash
# from apps/
python3 -m http.server 8080
```

Open `http://localhost:8080/tuner/`. The mic tries to turn on automatically; use the On/Off toggle in the top right if the browser needs a click or permission.

## Instruments

| Preset | Tuning |
|--------|--------|
| Guitar | Standard EADGBE |
| Banjo | Open G · gDGBD |
| Ukulele | Standard GCEA |
| Chromatic | Nearest note · A440 |

Auto-tune (default) guesses which open string you’re playing for the selected instrument and shows flat/sharp against that target. Tap a string to lock onto it (and hear the reference); tap again to return to auto-tune.

## Notes

- Best with one open string at a time in a quiet room
- Reference pitch is A4 = 440 Hz
- No build step — static HTML/CSS/JS only
