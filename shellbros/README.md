# Shell Bros

A two-player retro arcade sewer brawler inspired by 1983 *Mario Bros.* and classic coin/shell battles. Bump platforms from underneath to flip turtles, kick or throw shells through wrap-around pipes, snag gold coins, and knock your rival out. Static HTML, CSS, and JavaScript — no build step, no server.

Live: <https://apps.smithworx.com/shellbros>

## Run locally

```bash
# from apps/
python3 -m http.server 8765
```

Open `http://localhost:8765/shellbros/`.

Run the simulation & AI tests (Node 20+, no dependencies):

```bash
node --test shellbros/test/
```

## Controls

| Action | Player 1 (Red) | Player 2 (Green) |
|--------|----------------|------------------|
| Move | `←` / `→` | `A` / `D` |
| Jump (hold for higher) | `↑` | `W` |
| Crouch (while big) | `↓` | `S` |
| Grab / Throw flipped shell | `↓` or `/` or `Right Shift` | `S` or `F` or `Left Shift` |

- **Crouch** by a flipped turtle to pick it up, then press **Down** again to throw it. Grab buttons still work. Walking into a flipped turtle does not kick it.
- **Pause:** `P` or `Esc` · **Mute:** `M` · **Quick Rematch:** `R` / `Enter`
- **Gamepads:** Connect 1 or 2 controllers (auto-mapped to P1 / P2).
- **Touch:** On-screen controls appear on phones and tablets, or tap **Touch** to show them.

## Modes

- **Classic Clash:** First to **10 coins** *or* **3 KOs** (3 lives each) wins.
- **Coin Rush:** 90-second timer, infinite lives — shell KOs steal 2 coins from your rival.
- **Shell Survival:** 5 lives each, last plumber standing wins.
- Play **2P Local** on one keyboard/gamepads, **1P vs CPU**, or **CPU vs CPU** (`Easy`, `Normal`, `Fierce`).
- Matches are a **first-to-3 series**.

## Mechanics

- **Floor Bumping:** Jump into the underside of any platform to ripple it upward — flipping turtles above you and popping your rival into the air (shaking a coin loose!).
- **Turtle Shells:** Thrown shells drop a bonus coin, bowl over other turtles for combo points, wrap across screen edges, and warp through bottom pipes to blast out of the opposite top pipe.
- **Stomp Counter:** Land on top of a walking turtle to flip it and bounce, then grab it, land on a sliding shell to stop it and flip it into ammo, or bounce off your rival's head to steal a coin. Side contact with a walking turtle bumps and stuns you. Shells and flames shrink a big player, and knock out a small one.
- **Ready countdown:** Each match starts with 3-2-1-GO and a short spawn shield.
- **Big and Small:** Players start big. The first shell or flame hit shrinks them. While small, the next hit costs a life. Rare pipe mushrooms grow a small player back to full size.
- **Crouch:** Hold Down while big to duck. Crouching beside a flipped shell picks it up; press Down again to throw it.
- **POW Block:** 3 hits in the lower center flip every grounded turtle, shake grounded rivals, and banish sewer flames before recharging.

## Files

```text
shellbros/
  index.html          Arcade cabinet UI, overlays, and rules modal
  css/shellbros.css   Retro CRT bezel, scanlines, and responsive layout
  js/constants.js     Arena geometry, physics tuning, and game modes
  js/engine.js        Pure deterministic simulation engine (no DOM)
  js/ai.js            CPU opponent controller & attract-mode bots
  js/sprites.js       Pixel-art sprite baker and 384x240 canvas renderer
  js/audio.js         Web Audio 8-bit chiptune sound effects
  js/app.js           Fixed-timestep loop, keyboard/gamepad input, and UI
  test/engine.test.mjs Unit tests (node --test)
```
