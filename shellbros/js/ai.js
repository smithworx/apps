import { POW_RECT } from './constants.js?v=turtlehit1';
import { wrapX, wrappedDeltaX } from './engine.js?v=turtlehit1';

const DIFFICULTY = {
  easy:   { reaction: 0.22, dodgeDist: 42, jumpBias: 0.65, crouchDodge: 0.35 },
  normal: { reaction: 0.11, dodgeDist: 56, jumpBias: 0.85, crouchDodge: 0.7 },
  fierce: { reaction: 0.05, dodgeDist: 68, jumpBias: 0.96, crouchDodge: 0.9 },
};

// Jump from a gap, then steer onto the platform. Jumping under a lip only bumps it.
function climbPlan(feet, goalX, preferLeft) {
  if (feet >= 190) {
    const onLeftSide = goalX < 150 ? true : goalX > 234 ? false : preferLeft;
    return onLeftSide
      ? { runX: 156, landX: 112, hold: -1, gapL: 146, gapR: 166 }
      : { runX: 220, landX: 272, hold: 1, gapL: 202, gapR: 222 };
  }
  if (feet >= 145) {
    const onLeftSide = goalX < 150 ? true : goalX > 234 ? false : preferLeft;
    return onLeftSide
      ? { runX: 78, landX: 124, hold: 1, gapL: 58, gapR: 94 }
      : { runX: 306, landX: 260, hold: -1, gapL: 290, gapR: 326 };
  }
  const onLeftSide = goalX < 150 ? true : goalX > 234 ? false : preferLeft;
  return onLeftSide
    ? { runX: 156, landX: 100, hold: -1, gapL: 146, gapR: 170 }
    : { runX: 228, landX: 284, hold: 1, gapL: 214, gapR: 238 };
}

export function createBotController(difficulty = 'normal') {
  const cfg = DIFFICULTY[difficulty] || DIFFICULTY.normal;
  let thinkTimer = 0;
  let cachedInput = { left: false, right: false, jump: false, grab: false, crouch: false };
  let jumpHoldTimer = 0;
  let grabPulse = false;
  let carryTime = 0;
  let crouchTimer = 0;
  let climbHold = 0;
  let climbLandX = 0;
  let climbPlatY = 0;
  let climbGapX = 0;
  let dodgeToggle = false;
  let jumpHeldOut = false;

  function jumpCommand(want, onGround) {
    if (!want) {
      jumpHeldOut = false;
      return false;
    }
    if (!onGround) {
      jumpHeldOut = true;
      return true;
    }
    if (jumpHeldOut) {
      jumpHeldOut = false;
      return false;
    }
    jumpHeldOut = true;
    return true;
  }

  return function computeBotInput(state, playerIndex, dt) {
    const me = state.players[playerIndex];
    const rival = state.players[1 - playerIndex];
    if (!me || me.dead) {
      carryTime = 0;
      crouchTimer = 0;
      climbHold = 0;
      climbPlatY = 0;
      return { left: false, right: false, jump: false, grab: false, crouch: false };
    }

    if (jumpHoldTimer > 0) jumpHoldTimer = Math.max(0, jumpHoldTimer - dt);
    if (crouchTimer > 0) crouchTimer = Math.max(0, crouchTimer - dt);
    if (me.carryingId !== null) carryTime += dt;
    else carryTime = 0;
    if (me.onGround) {
      climbHold = 0;
      climbPlatY = 0;
    }

    const myCx = wrapX(me.x + me.w / 2);
    const myFeet = me.y + me.h;

    if (crouchTimer > 0) {
      return { left: false, right: false, jump: false, grab: false, crouch: true };
    }

    // 1. Immediate danger check every frame (dodging shells, turtles, flames)
    for (const s of state.spikeys || []) {
      if (s.state !== 'walk') continue;
      const dy = Math.abs((s.y + s.h) - myFeet);
      if (dy > 24) continue;
      const dx = wrappedDeltaX(myCx, wrapX(s.x + s.w / 2));
      const approaching = (dx > 0 && s.vx < 0) || (dx < 0 && s.vx > 0);
      const dist = Math.abs(dx);
      if (dist < 32 && (approaching || dist < 20)) {
        const moveAway = dx > 0 ? -1 : 1;
        jumpHoldTimer = 0.24;
        return {
          left: moveAway < 0,
          right: moveAway > 0,
          jump: jumpCommand(true, me.onGround),
          grab: false,
          crouch: false,
        };
      }
    }

    for (const t of state.turtles) {
      if (t.state === 'dead' || t.state === 'carried') continue;
      if (t.state === 'shell' && t.ownerId === me.id && t.graceTimer > 0) continue;
      if (t.state !== 'shell' && t.state !== 'walk') continue;

      const dy = Math.abs((t.y + t.h) - myFeet);
      if (dy > 24) continue;
      const dx = wrappedDeltaX(myCx, wrapX(t.x + t.w / 2));
      const approaching = (dx > 0 && t.vx < 0) || (dx < 0 && t.vx > 0);
      const dist = Math.abs(dx);
      const dangerRange = cfg.dodgeDist;

      if (dist < dangerRange && (approaching || dist < 20)) {
        const moveAway = dx > 0 ? -1 : 1;
        dodgeToggle = !dodgeToggle;
        if (me.big && t.state === 'shell' && me.onGround && dist < 30 && (cfg.crouchDodge >= 0.85 || dodgeToggle)) {
          crouchTimer = 0.32;
          return { left: false, right: false, jump: false, grab: false, crouch: true };
        }
        jumpHoldTimer = 0.24;
        return {
          left: moveAway < 0,
          right: moveAway > 0,
          jump: jumpCommand(true, me.onGround),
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
        if (me.big && me.onGround) {
          crouchTimer = 0.3;
          return { left: false, right: false, jump: false, grab: false, crouch: true };
        }
        jumpHoldTimer = 0.22;
        return {
          left: dx > 0,
          right: dx < 0,
          jump: jumpCommand(true, me.onGround),
          grab: false,
          crouch: false,
        };
      }
    }

    // 2. Carry the shell toward the rival and throw. Don't wander off for coins.
    if (me.carryingId !== null && rival && !rival.dead) {
      const dy = Math.abs((rival.y + rival.h) - myFeet);
      const dx = wrappedDeltaX(myCx, wrapX(rival.x + rival.w / 2));
      const wantDir = dx >= 0 ? 1 : -1;
      const linedUp = dy < 28 && Math.abs(dx) < 150;
      const timeoutThrow = carryTime > 1.8;
      if ((linedUp || timeoutThrow) && me.facing === wantDir) {
        grabPulse = !grabPulse;
        return { left: wantDir < 0, right: wantDir > 0, jump: jumpCommand(false, me.onGround), grab: grabPulse, crouch: grabPulse };
      }
      if (linedUp || timeoutThrow) {
        return { left: wantDir < 0, right: wantDir > 0, jump: jumpCommand(false, me.onGround), grab: false, crouch: false };
      }
      return steerToward(me, myCx, myFeet, wrapX(rival.x + rival.w / 2), rival.y + rival.h, false, false, playerIndex === 0);
    }

    if (!me.onGround && climbHold !== 0) {
      const steerX = myFeet > climbPlatY + 2 ? climbGapX : climbLandX;
      const dx = wrappedDeltaX(myCx, steerX);
      return {
        left: dx < -4,
        right: dx > 4,
        jump: jumpCommand(jumpHoldTimer > 0, me.onGround),
        grab: false,
        crouch: false,
      };
    }

    thinkTimer -= dt;
    if (thinkTimer > 0) {
      return { ...cachedInput, jump: jumpCommand(cachedInput.jump || jumpHoldTimer > 0, me.onGround) };
    }
    thinkTimer = cfg.reaction;

    // 3. Choose best goal: mushroom if small > flipped turtle > nearby bump > coin > POW > rival
    let goalX = myCx;
    let goalY = myFeet;
    let wantJump = false;
    let wantGrab = false;
    let found = false;

    if (!me.big && state.mushrooms && state.mushrooms.length > 0) {
      const mushroom = state.mushrooms[0];
      goalX = wrapX(mushroom.x + mushroom.w / 2);
      goalY = mushroom.y + mushroom.h;
      found = true;
    }

    if (!found && state.mode.kickCoinsOnly) {
      const flippedSpikey = (state.spikeys || [])
        .filter((s) => s.state === 'flipped')
        .sort((a, b) => {
          const da = Math.abs(wrappedDeltaX(myCx, wrapX(a.x + a.w / 2))) + Math.abs(a.y - me.y) * 1.6;
          const db = Math.abs(wrappedDeltaX(myCx, wrapX(b.x + b.w / 2))) + Math.abs(b.y - me.y) * 1.6;
          return da - db;
        })[0];
      if (flippedSpikey) {
        goalX = wrapX(flippedSpikey.x + flippedSpikey.w / 2);
        goalY = flippedSpikey.y + flippedSpikey.h;
        found = true;
      }
    }

    if (!found && state.mode.kickCoinsOnly && me.onGround) {
      const overheadSpikey = (state.spikeys || [])
        .filter((s) => s.state === 'walk' && s.onGround && s.groundPlatformId !== 'floor')
        .map((s) => ({
          s,
          dx: Math.abs(wrappedDeltaX(myCx, wrapX(s.x + s.w / 2))),
          rise: myFeet - (s.y + s.h),
        }))
        .filter((row) => row.dx < 26 && row.rise > 36 && row.rise < 64)
        .sort((a, b) => a.dx - b.dx)[0];
      if (overheadSpikey) {
        goalX = wrapX(overheadSpikey.s.x + overheadSpikey.s.w / 2);
        goalY = myFeet;
        found = true;
        if (overheadSpikey.dx < 14) {
          wantJump = true;
          jumpHoldTimer = 0.22;
        }
      }
    }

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
          wantGrab = true;
        }
      }
    }

    // Local floor bump: if a walker is already on the platform above, flip it.
    if (!found && me.onGround) {
      const overhead = state.turtles
        .filter((t) => t.state === 'walk' && t.onGround && t.groundPlatformId !== 'floor')
        .map((t) => ({
          t,
          dx: Math.abs(wrappedDeltaX(myCx, wrapX(t.x + t.w / 2))),
          rise: myFeet - (t.y + t.h),
        }))
        .filter((row) => row.dx < 26 && row.rise > 36 && row.rise < 64)
        .sort((a, b) => a.dx - b.dx)[0];
      if (overhead) {
        goalX = wrapX(overhead.t.x + overhead.t.w / 2);
        goalY = myFeet;
        found = true;
        if (overhead.dx < 14) {
          wantJump = true;
          jumpHoldTimer = 0.22;
        }
      }
    }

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

    if (!found && state.mode.kickCoinsOnly) {
      const walkingSpikey = (state.spikeys || []).filter((s) => s.state === 'walk' && s.onGround && s.groundPlatformId !== 'floor');
      const target = walkingSpikey.sort((a, b) => {
        const da = Math.abs(wrappedDeltaX(myCx, wrapX(a.x + a.w / 2))) + Math.abs((a.y + 52) - me.y);
        const db = Math.abs(wrappedDeltaX(myCx, wrapX(b.x + b.w / 2))) + Math.abs((b.y + 52) - me.y);
        return da - db;
      })[0];
      if (target) {
        goalX = wrapX(target.x + target.w / 2 + target.vx * 0.22);
        goalY = target.y + target.h + 52;
        found = true;
        if (Math.abs(wrappedDeltaX(myCx, goalX)) < 16 && Math.abs(goalY - myFeet) < 18 && me.onGround) {
          wantJump = true;
          jumpHoldTimer = 0.24;
        }
      }
    }

    if (!found) {
      const walking = state.turtles.filter((t) => t.state === 'walk' && t.onGround && t.groundPlatformId !== 'floor');
      const target = walking.sort((a, b) => {
        const da = Math.abs(wrappedDeltaX(myCx, wrapX(a.x + a.w / 2))) + Math.abs((a.y + 52) - me.y);
        const db = Math.abs(wrappedDeltaX(myCx, wrapX(b.x + b.w / 2))) + Math.abs((b.y + 52) - me.y);
        return da - db;
      })[0];

      if (target) {
        goalX = wrapX(target.x + target.w / 2 + target.vx * 0.22);
        goalY = target.y + target.h + 52;
        found = true;
        if (Math.abs(wrappedDeltaX(myCx, goalX)) < 16 && Math.abs(goalY - myFeet) < 18 && me.onGround) {
          wantJump = true;
          jumpHoldTimer = 0.24;
        }
      }
    }

    if (state.pow.hits > 0) {
      const groundedWalkers = state.turtles.filter((t) => t.state === 'walk' && t.onGround).length;
      const powDx = Math.abs(wrappedDeltaX(myCx, POW_RECT.x + POW_RECT.w / 2));
      if (groundedWalkers >= 2 && powDx < 36 && myFeet > 200) {
        goalX = POW_RECT.x + POW_RECT.w / 2;
        goalY = 224;
        found = true;
        if (powDx < 14 && myFeet > 210 && me.onGround) {
          wantJump = true;
          jumpHoldTimer = 0.18;
        }
      }
    }

    if (!found && rival && !rival.dead) {
      goalX = wrapX(rival.x + rival.w / 2);
      goalY = rival.y + rival.h;
    }

    cachedInput = steerToward(me, myCx, myFeet, goalX, goalY, wantJump, wantGrab, playerIndex === 0);

    if (me.respawnPlatformTimer > 0 && me.respawnPlatformTimer < 2.2) {
      cachedInput.right = playerIndex === 0;
      cachedInput.left = playerIndex === 1;
    }

    return cachedInput;
  };

  function steerToward(me, myCx, myFeet, goalX, goalY, wantJump, wantGrab, preferLeft) {
    let steerX = goalX;
    let forceJump = wantJump;

    if (!me.onGround && climbHold !== 0) {
      // Stay in the gap until the feet clear the ledge, then step onto it.
      steerX = myFeet > climbPlatY + 2 ? climbGapX : climbLandX;
    } else if (goalY < myFeet - 28) {
      const plan = climbPlan(myFeet, goalX, preferLeft);
      steerX = plan.runX;
      const clearOfLip = me.x >= plan.gapL - 1 && me.x + me.w <= plan.gapR + 1;
      const nearPad = Math.abs(wrappedDeltaX(myCx, plan.runX)) < 7;
      if ((clearOfLip || nearPad) && me.onGround && jumpHoldTimer <= 0) {
        forceJump = true;
        jumpHoldTimer = 0.28;
        climbHold = plan.hold;
        climbLandX = plan.landX;
        climbGapX = plan.runX;
        climbPlatY = myFeet >= 190 ? 172 : myFeet >= 145 ? 120 : 68;
        steerX = plan.runX;
      }
    }

    const dx = wrappedDeltaX(myCx, steerX);
    const deadzone = goalY < myFeet - 28 ? 2 : 5;
    return {
      left: dx < -deadzone,
      right: dx > deadzone,
      jump: jumpCommand(forceJump || jumpHoldTimer > 0, me.onGround),
      grab: wantGrab,
      crouch: wantGrab,
    };
  }
}
