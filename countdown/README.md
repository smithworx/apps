# Countdown

Shareable countdown timer. Static HTML, no build step.

- Live: https://apps.smithworx.com/countdown/
- Run locally: `cd apps && python3 -m http.server 8000`, then open http://localhost:8000/countdown/

Advanced settings: pick a look (Midnight Gold, Neon Nights, Paper, Terminal, Aurora) and an optional "Start of period", which shows a progress bar (hidden by default).

The event name, target time, and optional start and theme are stored in the URL (`?d=...`), so a link is all you need to share a countdown.
