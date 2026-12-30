# Apps

This repository contains lightweight apps, each in its own folder.

## Structure

- One app per top-level directory
- Each app manages its own code, dependencies, and run instructions

## Current apps

- `countdown`: shareable countdown timer with live editing, quick picks, themes, optional progress bar, and calendar export
- `feud`: family survey game (TV board, host panel, printable answers)
- `flip7`: Flip 7 press-your-luck card game (Classic 94-card & With a Vengeance 108-card editions, pass-and-play, and card-counting bots)
- `fuse`: Short Fuse, a hot-potato party game for any size group (one device is the bomb; twist cards, dares, no server)
- `shellbros`: Shell Bros, a 2-player retro arcade brawler — bump floors, kick turtle shells, collect coins, knock out your rival
- `hunch`: Wits & Wagers-style family game (TV board, phones as controllers, printable mat and sheets)
- `metronome`: practice metronome with accents, subdivisions, tap tempo, speed trainer, silent bars, and session timer
- `sharkboard`: Scoreboard, a scoreboard-first ref console + player display (formerly nerf-battle)
- `songbook`: redirect to [songbook.smithworx.com](https://songbook.smithworx.com) (moved to `github.com/smithworx/songbook` on Linode)
- `stratagem`: chess with Stratego-style hidden armies (vs computer or pass-and-play)
- `tanks`: top-down tank battle (TV arena, phones as controllers)
- `tuner`: mic pitch tuner for guitar, banjo, ukulele, and chromatic

## Deployment

Live at `https://apps.smithworx.com/{app_name}` (Cloudflare-proxied custom domain for the GitHub Pages site).

Example: `https://apps.smithworx.com/countdown`

The previous `https://smithworx.github.io/apps/{app_name}` URLs still work.

## Adding a new app

1. Create a new folder at the repo root (for example, `my-app`).
2. Add the app code and any app-specific config files inside that folder.
3. Include a `README.md` in the app folder with setup and run steps.

## Suggested app folder layout

```text
my-app/
  README.md
  src/
  package.json (if needed)
```
