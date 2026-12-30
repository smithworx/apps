import { POW_RECT } from './constants.js?v=duck';
import { wrapX, wrappedDeltaX } from './engine.js?v=duck';

const DIFFICULTY = {
  easy:   { reaction: 0.22, dodgeDist: 42, jumpBias: 0.65, aimAccuracy: 0.5 },
  normal: { reaction: 0.11, dodgeDist: 56, jumpBias: 0.85, aimAccuracy: 0.82 },
  fierce: { reaction: 0.05, dodgeDist: 68, jumpBias: 0.96, aimAccuracy: 0.98 },
};

// Open shaft X positions to jump UP from each vertical band
function getShaftTargetsForHeight(y) {
  if (y >= 190) return [164, 220];       // Floor -> Lower
  if (y >= 145) return [72, 312];        // Lower -> Mid
  return [192];                          // Mid -> Upper
}

export function createBotController(difficulty = 'normal') {
  const cfg = DIFFICULTY[difficulty] || DIFFICULTY.normal;
  let thinkTimer = 0;
  let cachedInput = { left: false, right: false, jump: false, grab: false, crouch: false };
  let jumpHoldTimer = 0;
  let grabPulse = false;

  return function computeBotInput(state, playerIndex, dt) {
    const me = state.players[playerIndex];
    const rival = state.players[1 - playerIndex];
    if (!me || me.dead) {
      return { left: false, right: false, jump: false, grab: false, crouch: false };
    }

    if (jumpHoldTimer > 0) jumpHoldTimer = Math.max(0, jumpHoldTimer - dt);

    const myCx = wrapX(me.x + me.w / 2);
    const myFeet = me.y + me.h;

    // 1. Immediate danger check every frame (dodging shells, turtles, flames)
    for (const t of state.turtles) {
      if (t.state === 'dead' || t.state === 'carried') continue;
      if (t.state === 'shell' && t.ownerId === me.id && t.graceTimer > 0) continue;
      if (t.state !== 'shell' && t.state !== 'walk') continue;

      const dy = Math.abs((t.y + t.h) - myFeet);
      if (dy > 24) continue;
      const dx = wrappedDeltaX(myCx, wrapX(t.x + t.w / 2));
      const approaching = (dx > 0 && t.vx < 0) || (dx < 0 && t.vx > 0);
      const dist = Math.abs(dx);
      const dangerRange = t.state === 'shell' ? cfg.dodgeDist : 30;

      if (dist < dangerRange && (approaching || dist < 20)) {
        const moveAway = dx > 0 ? -1 : 1;
        if (me.big && t.state === 'shell' && me.onGround && dist < 28) {
          return {
            left: moveAway < 0,
            right: moveAway > 0,
            jump: false,
            grab: false,
            crouch: true,
          };
        }
        jumpHoldTimer = 0.24;
        return {
          left: moveAway < 0,
          right: moveAway > 0,
          jump: true,
          grab: false,
          crouch: false,
        };
      }
    }

    for (const f of state.flames) {
      if (f.warmTimer > 0.3) continue;
      const dy = Math.abs((f.y + f.h) - myFeet);
      const dx = wrappedDeltaX(myCx, wrapX(f.x + f.w / 2));
      if (dy < 26 && Math.abs(dx) < 34) {
        jumpHoldTimer = 0.22;
        return {
          left: dx > 0,
          right: dx < 0,
          jump: true,
          grab: false,
          crouch: false,
        };
      }
    }

    // 2. If carrying a shell, throw it when lined up with rival!
    if (me.carryingId !== null && !rival.dead) {
      const dy = Math.abs((rival.y + rival.h) - myFeet);
      const dx = wrappedDeltaX(myCx, wrapX(rival.x + rival.w / 2));
      if (dy < 26 && Math.abs(dx) < 130) {
        const wantDir = dx >= 0 ? 1 : -1;
        if (me.facing === wantDir) {
          grabPulse = !grabPulse;
          return { left: wantDir < 0, right: wantDir > 0, jump: false, grab: grabPulse, crouch: grabPulse };
        }
        return { left: wantDir < 0, right: wantDir > 0, jump: false, grab: false, crouch: false };
      }
    }

    thinkTimer -= dt;
    if (thinkTimer > 0) {
      return { ...cachedInput, jump: cachedInput.jump || jumpHoldTimer > 0 };
    }
    thinkTimer = cfg.reaction;

    // 3. Choose best goal: mushroom if small > flipped turtle > nearby coin > bump turtle from below > POW > rival
    let goalX = myCx;
    let goalY = myFeet;
    let wantJump = false;
    let wantGrab = false;
    let found = false;

    // Priority A: Eat a mushroom while small so we can grow big again.
    if (!me.big && state.mushrooms && state.mushrooms.length > 0) {
      const mushroom = state.mushrooms[0];
      goalX = wrapX(mushroom.x + mushroom.w / 2);
      goalY = mushroom.y + mushroom.h;
      found = true;
    }

    // Priority A2: Flipped turtle ready to kick!
    if (!found) {
      const flipped = state.turtles
        .filter((t) => t.state === 'flipped')
        .sort((a, b) => {
          const da = Math.abs(wrappedDeltaX(myCx, wrapX(a.x + a.w / 2))) + Math.abs(a.y - me.y) * 1.6;
          const db = Math.abs(wrappedDeltaX(myCx, wrapX(b.x + b.w / 2))) + Math.abs(b.y - me.y) * 1.6;
          return da - db;
        })[0];

      if (flipped && me.carryingId === null) {
        goalX = wrapX(flipped.x + flipped.w / 2);
        goalY = flipped.y + flipped.h;
        found = true;
        if (Math.abs(wrappedDeltaX(myCx, goalX)) < 22 && Math.abs(goalY - myFeet) < 18) {
          grabPulse = !grabPulse;
          wantGrab = grabPulse;
        }
      }
    }

    // Priority B: Reachable coin (especially in Coin Rush or when close to winning)
    if (!found || (state.coins.length > 0 && state.modeKey !== 'survival')) {
      const coin = state.coins
        .filter((c) => !(c.ignoreTimer > 0 && c.ignorePlayerId === me.id))
        .sort((a, b) => {
          const da = Math.abs(wrappedDeltaX(myCx, wrapX(a.x + a.w / 2))) + Math.abs(a.y - me.y) * 1.5;
          const db = Math.abs(wrappedDeltaX(myCx, wrapX(b.x + b.w / 2))) + Math.abs(b.y - me.y) * 1.5;
          return da - db;
        })[0];

      if (coin) {
        const coinDist = Math.abs(wrappedDeltaX(myCx, wrapX(coin.x + coin.w / 2))) + Math.abs(coin.y - me.y);
        if (!found || coinDist < 95 || state.modeKey === 'coinrush') {
          goalX = wrapX(coin.x + coin.w / 2);
          goalY = coin.y + coin.h;
          found = true;
        }
      }
    }

    // Priority C: Bump a walking turtle directly above us!
    if (!found) {
      const walking = state.turtles.filter((t) => t.state === 'walk' && t.onGround && t.groundPlatformId !== 'floor');
      const target = walking.sort((a, b) => {
        const da = Math.abs(wrappedDeltaX(myCx, wrapX(a.x + a.w / 2))) + Math.abs((a.y + 52) - me.y);
        const db = Math.abs(wrappedDeltaX(myCx, wrapX(b.x + b.w / 2))) + Math.abs((b.y + 52) - me.y);
        return da - db;
      })[0];

      if (target) {
        goalX = wrapX(target.x + target.w / 2 + target.vx * 0.22);
        goalY = target.y + target.h + 52; // stand on the tier right underneath!
        found = true;
        if (Math.abs(wrappedDeltaX(myCx, goalX)) < 16 && Math.abs(goalY - myFeet) < 18 && me.onGround) {
          wantJump = true;
          jumpHoldTimer = 0.24;
        }
      }
    }

    // Priority D: Hit POW block if >= 2 walking turtles are grounded
    if (!found && state.pow.hits > 0) {
      const groundedWalkers = state.turtles.filter((t) => t.state === 'walk' && t.onGround).length;
      if (groundedWalkers >= 2) {
        goalX = POW_RECT.x + POW_RECT.w / 2;
        goalY = 224;
        found = true;
        if (Math.abs(wrappedDeltaX(myCx, goalX)) < 14 && myFeet > 210 && me.onGround) {
          wantJump = true;
          jumpHoldTimer = 0.18;
        }
      }
    }

    // Fallback: move toward rival
    if (!found && rival && !rival.dead) {
      goalX = wrapX(rival.x + rival.w / 2);
      goalY = rival.y + rival.h;
    }

    // Navigate vertically if goal is significantly higher than us
    let steerX = goalX;
    if (goalY < myFeet - 28) {
      const shafts = getShaftTargetsForHeight(myFeet);
      let bestShaft = shafts[0];
      let bestDist = Infinity;
      for (const sx of shafts) {
        const d = Math.abs(wrappedDeltaX(myCx, sx)) + Math.abs(wrappedDeltaX(sx, goalX)) * 0.35;
        if (d < bestDist) {
          bestDist = d;
          bestShaft = sx;
        }
      }
      steerX = bestShaft;
      if (Math.abs(wrappedDeltaX(myCx, bestShaft)) < 16 && me.onGround) {
        wantJump = true;
        jumpHoldTimer = 0.32;
      }
    }

    const dx = wrappedDeltaX(myCx, steerX);
    const deadzone = 5;
    cachedInput = {
      left: dx < -deadzone,
      right: dx > deadzone,
      jump: wantJump || jumpHoldTimer > 0,
      grab: wantGrab,
      crouch: wantGrab,
    };

    // Pop off respawn platform promptly
    if (me.respawnPlatformTimer > 0 && me.respawnPlatformTimer < 2.2) {
      cachedInput.right = playerIndex === 0;
      cachedInput.left = playerIndex === 1;
    }

    return cachedInput;
  };
}
