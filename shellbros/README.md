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
| Grab / Throw flipped shell | Tap `↓`, or `/` or `Right Shift` | Tap `S`, or `F` or `Left Shift` |

- The first jump onto a walking turtle flips it onto its back. **Walk into** that flipped turtle, or jump on it again, to kick it forward. **Grab** picks it up from a short distance, including if you press Grab just before you reach it. **Tap Down** by a flipped turtle to pick it up, then press **Down** again to throw it. **Hold Down** to duck. A crouch keeps your momentum and slides to a stop.
- **Pause:** `P` or `Esc` · **Mute:** `M` · **Quick Rematch:** `R` / `Enter`
- **Gamepads:** Connect 1 or 2 controllers (auto-mapped to P1 / P2).
- **Touch:** On-screen controls appear on phones and tablets, or tap **Touch** to show them.

## Modes

- **Classic Clash:** First to **15 coins** *or* **3 KOs** (3 lives each) wins.
- **Coin Rush:** 90-second timer, infinite lives — shell KOs steal 2 coins from your rival.
- **Shell Survival:** 5 lives each, last plumber standing wins.
- **Kick Coins:** First to **10 coins** *or* **3 KOs**. Coins come only from kicking flipped spikey creatures. The kick makes the spikey disappear, and a coin comes out of a pipe. Spikeys are the most common pipe spawn, turtles are uncommon, and only one thing comes out of the pipes at a time. Turtles still slide as shells, but they do not drop coins in this mode.
- Play **2P Local** on one keyboard/gamepads, **1P vs CPU**, or **CPU vs CPU** (`Easy`, `Normal`, `Fierce`).
- Matches are a **first-to-3 series**.

## Mechanics

- **Floor Bumping:** Jump into the underside of any platform to ripple it upward — flipping turtles above you and popping your rival into the air (shaking a coin loose!).
- **Turtle Shells:** The first jump flips a walking turtle. After that, walk into it or jump on it again to kick it forward. Hold Grab to pick it up instead. If a turtle hits a shell you are holding, both shells vanish and you stay safe. Thrown shells drop a bonus coin, bowl over other turtles for combo points, wrap across screen edges, and warp through bottom pipes to blast out of the opposite top pipe. Walking turtles turn around when they bump each other or a turtle on its back.
- **Turtle Colors:** Green is slowest and most common. Red is fastest and appears after a few seconds. Gold is uncommon, drops two coins when kicked, and shows a bright shell trail. Angry turtles walk faster.
- **Stomp Counter:** Land on top of a walking turtle to flip it and bounce. That first jump does not kick it. Then grab it, or jump on it again to kick it forward. Land on a sliding shell to stop it and flip it into ammo, or bounce off your rival's head to steal a coin. Side contact with a walking turtle, a shell, a flame, or an upright spikey shrinks a big player and knocks out a small one.
- **Ready countdown:** Each match starts with 3-2-1-GO and a short spawn shield. The first match of a series also shows that mode's goal.
- **Big and Small:** In every mode, players start big. The first walking-turtle, shell, flame, or upright-spikey hit shrinks them. While small, the next hit costs a life. Rare pipe mushrooms grow a small player back to full size.
- **Crouch:** Hold Down while big to duck under sliding shells and flames. Holding Down does not pick up a nearby shell. Tap Down to pick it up; press Down again to throw it.
- **Spikey Creatures:** Kick Coins adds pink spikeys. Touching an upright spikey shrinks a big player and knocks out a small player. The spikey stays upright. Bump the floor underneath to flip it, then kick it while it is on its back. The kick vanishes the spikey and a coin pops out of a pipe. A flipped spikey that is left alone blinks, shows its spikes coming back up, and then re-awakens.
- **POW Block:** 3 hits in the lower center flip every grounded turtle and spikey, shake grounded rivals, and banish sewer flames before recharging.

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
