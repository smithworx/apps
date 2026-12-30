/* Tanks - AI bot controller (no DOM). UMD: browser + Node. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./engine.js"));
  } else {
    root.TankAI = factory(root.TankEngine);
  }
})(typeof self !== "undefined" ? self : this, function (Engine) {
  "use strict";

  const BOT_NAMES = ["Viper", "Blitz", "Nova", "Titan", "Spark", "Rumble", "Kodiak", "Echo"];

  function createBrain(seed) {
    return {
      strafeDir: seed % 2 === 0 ? 1 : -1,
      strafeTimer: 1.2 + (seed % 4) * 0.4,
      stuckTimer: 0,
      lastX: 0,
      lastY: 0,
      wanderAngle: 0,
      fireDelay: 0.25,
    };
  }

  function wallClearance(arena, x, y, angle, dist) {
    const steps = 4;
    for (let i = 1; i <= steps; i++) {
      const px = x + Math.cos(angle) * ((dist * i) / steps);
      const py = y + Math.sin(angle) * ((dist * i) / steps);
      for (const w of arena.walls) {
        if (w.hp <= 0) continue;
        if (Engine.circleHitsRect(px, py, Engine.TANK_R * 0.85, w)) {
          return (dist * (i - 1)) / steps;
        }
      }
    }
    return dist;
  }

  function steerAroundObstacles(arena, x, y, desiredAngle) {
    const probe = 66;
    if (wallClearance(arena, x, y, desiredAngle, probe) >= probe * 0.85) {
      return desiredAngle;
    }
    // Fan out left and right to find clearest open lane
    const offsets = [0.45, -0.45, 0.9, -0.9, 1.35, -1.35, 1.85, -1.85, Math.PI];
    let bestAngle = desiredAngle;
    let bestClear = -1;
    for (const off of offsets) {
      const a = Engine.wrapAngle(desiredAngle + off);
      const c = wallClearance(arena, x, y, a, probe);
      if (c > bestClear) {
        bestClear = c;
        bestAngle = a;
      }
    }
    return bestAngle;
  }

  function updateBots(match, brains, dt, rng) {
    const r = rng || Math.random;
    if (match.phase !== "playing" && match.phase !== "countdown") return;

    for (const t of match.tanks) {
      if (!t.bot || !t.alive) continue;
      let brain = brains.get(t.id);
      if (!brain) {
        brain = createBrain(brains.size + 1);
        brain.lastX = t.x;
        brain.lastY = t.y;
        brains.set(t.id, brain);
      }

      brain.strafeTimer -= dt;
      if (brain.strafeTimer <= 0) {
        brain.strafeDir = -brain.strafeDir;
        brain.strafeTimer = 1.1 + r() * 1.6;
      }
      brain.fireDelay = Math.max(0, brain.fireDelay - dt);

      // Detect stuck
      if (Math.hypot(t.x - brain.lastX, t.y - brain.lastY) < 12 * dt) {
        brain.stuckTimer += dt;
      } else {
        brain.stuckTimer = 0;
      }
      brain.lastX = t.x;
      brain.lastY = t.y;

      // Find nearest alive enemy
      let target = null;
      let targetDist = Infinity;
      for (const other of match.tanks) {
        if (!other.alive || other.id === t.id) continue;
        if (match.teams && other.team === t.team) continue;
        const d = Math.hypot(other.x - t.x, other.y - t.y);
        if (d < targetDist) {
          targetDist = d;
          target = other;
        }
      }

      // Check nearby power-up
      let targetPU = null;
      let puDist = 260;
      for (const pu of match.powerups) {
        const d = Math.hypot(pu.x - t.x, pu.y - t.y);
        if (d < puDist) {
          puDist = d;
          targetPU = pu;
        }
      }

      // Check incoming bullet threat for dodging
      let dodgeAngle = null;
      let wantDash = false;
      for (const b of match.bullets) {
        if (b.ownerId === t.id) continue;
        const dx = t.x - b.x;
        const dy = t.y - b.y;
        const d = Math.hypot(dx, dy);
        if (d > 190) continue;
        const bSpd = Math.hypot(b.vx, b.vy) || 1;
        const dot = (dx * b.vx + dy * b.vy) / (d * bSpd);
        if (dot > 0.88) {
          const perp = Math.atan2(b.vy, b.vx) + (brain.strafeDir > 0 ? Math.PI / 2 : -Math.PI / 2);
          dodgeAngle = perp;
          if (d < 115 && t.dashCd <= 0) wantDash = true;
          break;
        }
      }

      // Stay inside sudden death ring
      const cx = Engine.W / 2;
      const cy = Engine.H / 2;
      const distCenter = Math.hypot(t.x - cx, t.y - cy);
      let moveAngle = t.hullAngle;
      let moveMag = 0.85;

      if (match.mode === "lts" && distCenter > match.ringRadius - 70) {
        moveAngle = Math.atan2(cy - t.y, cx - t.x);
        moveMag = 1;
      } else if (dodgeAngle !== null) {
        moveAngle = dodgeAngle;
        moveMag = 1;
      } else if (brain.stuckTimer > 0.35) {
        brain.wanderAngle = Engine.wrapAngle(t.hullAngle + (r() > 0.5 ? 2.1 : -2.1));
        brain.stuckTimer = 0;
        moveAngle = brain.wanderAngle;
      } else if (targetPU) {
        moveAngle = Math.atan2(targetPU.y - t.y, targetPU.x - t.x);
        moveMag = 1;
      } else if (target) {
        const toTarget = Math.atan2(target.y - t.y, target.x - t.x);
        const los = Engine.hasLineOfSight(match.arena, t.x, t.y, target.x, target.y, false);
        if (!los) {
          moveAngle = toTarget;
          moveMag = 0.92;
        } else if (targetDist < 170) {
          // Too close: back up while strafing
          moveAngle = Engine.wrapAngle(toTarget + Math.PI * 0.72 * brain.strafeDir);
          moveMag = 0.85;
        } else if (targetDist > 340) {
          // Advance at a slight strafe angle
          moveAngle = Engine.wrapAngle(toTarget + 0.38 * brain.strafeDir);
          moveMag = 0.9;
        } else {
          // Circle-strafe in sweet spot
          moveAngle = Engine.wrapAngle(toTarget + (Math.PI / 2) * brain.strafeDir);
          moveMag = 0.78;
        }
      } else {
        moveMag = 0;
      }

      const safeAngle = steerAroundObstacles(match.arena, t.x, t.y, moveAngle);

      // Aiming with lead prediction
      let aimAngle = safeAngle;
      let aimActive = false;
      let fire = false;

      if (target) {
        const scale = (match.bulletSpeed || Engine.BULLET_SPEED) / Engine.BULLET_SPEED;
        const bulletSpd = (t.weapon === "rail" ? 540 : Engine.BULLET_SPEED) * scale;
        const flightTime = Math.min(2.4 / scale, targetDist / bulletSpd);
        const predX = target.x + target.vx * flightTime * 0.65;
        const predY = target.y + target.vy * flightTime * 0.65;
        aimAngle = Math.atan2(predY - t.y, predX - t.x);
        aimActive = true;

        aimAngle += (r() - 0.5) * 0.12;
        const aimErr = Math.abs(Engine.wrapAngle(t.turretAngle - aimAngle));
        const clearShot = Engine.hasLineOfSight(match.arena, t.x, t.y, target.x, target.y, false);
        const crateShot = !clearShot && Engine.hasLineOfSight(match.arena, t.x, t.y, target.x, target.y, true);

        if (match.phase === "playing" && brain.fireDelay <= 0 && aimErr < 0.22) {
          if (clearShot) {
            fire = true;
            brain.fireDelay = 0.42 + r() * 0.45;
          } else if (crateShot && targetDist < 360) {
            // Blast through destructible crates blocking the enemy!
            fire = true;
            brain.fireDelay = 0.6 + r() * 0.4;
          }
        }
      }

      Engine.setInput(match, t.id, {
        mx: Math.cos(safeAngle) * moveMag,
        my: Math.sin(safeAngle) * moveMag,
        aim: aimAngle,
        aimActive,
        fire,
        dash: wantDash,
      });
    }
  }

  return { BOT_NAMES, createBrain, updateBots };
});
