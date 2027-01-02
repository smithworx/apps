# Tanks

A top-down tank battle for a group. Put the arena on the TV, and everyone drives and shoots from their phone. No accounts and no server of ours: the TV page is the game, and the phones connect to it directly over WebRTC.

Live: <https://apps.smithworx.com/tanks>

## Play

1. On the TV or laptop, open `tv.html`, pick a mode and arena, and click **Open the lobby**.
2. Everyone scans the QR code on the TV, including during a match, or opens `play.html` and types the 4-letter code. Enter a name, pick a color, and tap Ready. Late players join the next round. Lobby practice is on as soon as a tank joins.
3. Press **Start match** (Space or Enter also works). You need at least two tanks.

### Controls (phone)

Hold the phone **sideways**. The controller page stays locked at 1× zoom so two thumbs, double taps, or a pinch cannot push Fire off the screen.

| Control | Action |
|---------|--------|
| One stick (default) | Drive and aim in the same direction |
| Twin sticks | Left drives, right aims |
| FIRE | Shoot (hold to keep firing) |
| DASH | Quick dodge burst |

Shells travel slowly enough to dodge, lead, and bank. They **ricochet** off walls. Wooden crates take 2 hits and break. Your own shells cannot hurt you. Teammates are safe from your fire when team play is on.

### Keyboard on the TV (optional)

Press **K** in the lobby to add a local player, then drive with **WASD** / arrows, aim with the mouse, fire with click or Space, and dash with Shift.

## Modes

**Last Tank Standing** (default): one hit pool per round (default 3 HP). Last tank alive wins the round and scores 3, plus 1 per kill. After 40 seconds a shrinking ring forces the fight inward.

**Deathmatch**: tanks respawn. Most kills when the clock hits zero wins.

Settings on the setup screen: rounds or match length, tank health, bounce count (0–2), pace (Fast / Normal / Slow / Crawl — tanks and shells), live shells per tank (default 3, or Off), power-ups, team play, and one of six arenas (or a random rotation). A tank cannot fire again until one of its live shells hits, expires, or uses its last bounce.

### Power-ups

| Pickup | Effect |
|--------|--------|
| Triple Shot | 4 bursts of 3 shells |
| Rail Laser | Fast piercing shot, 2 damage |
| Energy Shield | Absorbs one hit |
| Overdrive | Faster move, reload, and dash |
| Mega Bomb | Slow bouncing explosive with splash |

## How it connects

- The TV page opens a [PeerJS](https://peerjs.com) room named `smithworx-tanks-<CODE>`. Phones and tablets dial that room by code. Connections use JSON so Safari on iPad can join the same way phones do. PeerJS's free public broker is used only to introduce the devices; game data then flows directly between them.
- Everyone needs internet, but they do not have to be on the same Wi-Fi.
- Phones that lose connection or go to sleep rejoin on their own.
- `lib/peerjs.min.js` (PeerJS 1.5.4) and `lib/qrcode.js` (qrcode-generator 1.4.4, MIT) are vendored, so there is nothing to install.

## TV keys

| Key | Action |
|-----|--------|
| `Space` / `Enter` | Start the match from the lobby |
| `B` | Add a bot |
| `K` | Add a keyboard/mouse player on the TV |
| `R` | Return to the lobby |
| `F` | Fullscreen |
| `M` | Mute |

## Run locally

```bash
cd apps
python3 -m http.server 8000
# TV:    http://localhost:8000/tanks/tv.html
# Phone: the QR code points at the same host, so use your laptop's LAN IP or the live site
```

Tests for the physics, combat, bots, and maps:

```bash
node --test tanks/test/
```

## Files

```text
tanks/
  index.html          Landing: host / join
  tv.html             TV arena (authoritative host)
  play.html           Phone controller
  css/                Shared, TV, and phone styles
  js/maps.js          Six arenas, themes, spawn pads
  js/engine.js        Pure simulation (movement, shells, scoring)
  js/ai.js            Bot drivers
  js/renderer.js      Canvas drawing, particles, screen shake
  js/audio.js         Synthesized Web Audio SFX
  js/tv.js            Host loop, lobby, PeerJS room
  js/play.js          Phone joysticks and reconnect
  test/engine.test.mjs
```
