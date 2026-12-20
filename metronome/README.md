# Metronome

Practice metronome with accents, subdivisions, tap tempo, a speed trainer, silent-bar training, and a session timer. Static HTML/CSS/JS, no build step. Pairs with the Tuner and Songbook.

Live: `https://apps.smithworx.com/metronome`

## Run locally

```bash
# from apps/
python3 -m http.server 8080
```

Open `http://localhost:8080/metronome/`. Audio needs a user gesture, so press **Start** (or Space) the first time.

## Features

- **Tempo 30–300 BPM**: type it, drag the slider, hold the − / + buttons, or tap tempo. Tempo names (Largo … Presto) update as you go. The pendulum weight slides to match.
- **Time signatures**: 2/4, 3/4, 4/4, 5/4, 6/8, 7/8, 9/8, 12/8, or any 1–16 beats with a quarter, eighth, or dotted-quarter pulse. Compound meters (6/8, 9/8, 12/8) click the dotted-quarter pulse and subdivide it into three.
- **Accents**: tap any beat pad to cycle strong → medium → soft → silent.
- **Subdivisions**: none, ×2, triplets (×3), ×4, and swing. Subdivision clicks are quieter than beats.
- **Sounds**: Wood, Beep, Hat, Bell, and Kit, all synthesized with Web Audio (no audio files). Volume and an optional screen flash on the beat.
- **Speed trainer**: add N BPM every M bars up to a max. The tempo returns to where you started when you stop.
- **Silent bars**: play N bars with the click, then mute M bars to check your own time.
- **Session timer**: stops itself with a chime.
- **Share**: the Share button copies a link with tempo, meter, accents, subdivision, and sound (`?b=120&n=4&p=q&a=3222&s=1&v=click`). Settings are also remembered in the browser.

## Keyboard

| Key | Action |
|-----|--------|
| Space | Start / stop |
| T | Tap tempo |
| ← / → | ±1 BPM (Shift: ±10) |
| ↑ / ↓ | ±5 BPM (Shift: ±10) |

## Notes

- Timing uses a look-ahead scheduler on the Web Audio clock driven by a Web Worker timer, so it stays steady when the tab is in the background. Visuals are compensated for output latency.
- Keeps the screen awake while playing (where the browser supports the Wake Lock API).
- On iPhone, the ring/silent switch mutes Web Audio. Turn silent mode off to hear it.
- Tempo names follow the usual quarter-note ranges.

## Files

```text
metronome/
  index.html
  css/metronome.css
  js/app.js      UI, pendulum, transport, practice tools
  js/engine.js   scheduler and synthesized sounds
  js/state.js    defaults, presets, validation, persistence
```
