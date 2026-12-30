/* Tanks - High-DPI HTML5 Canvas top-down arena renderer with particles, decals & screen shake. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./engine.js"));
  else root.TankRenderer = factory(root.TankEngine);
})(typeof self !== "undefined" ? self : this, function (Engine) {
  "use strict";

  function createFX() {
    return {
      particles: [],
      rings: [],
      treads: [],
      scorches: [],
      popups: [],
      shake: 0,
      time: 0,
    };
  }

  function clearRoundFX(fx) {
    fx.particles.length = 0;
    fx.rings.length = 0;
    fx.treads.length = 0;
    fx.scorches.length = 0;
    fx.popups.length = 0;
    fx.shake = 0;
  }

  function addParticles(fx, x, y, count, cfg) {
    for (let i = 0; i < count; i++) {
      const a = cfg.angle != null ? cfg.angle + (Math.random() - 0.5) * (cfg.spread || 1.2) : Math.random() * Math.PI * 2;
      const spd = (cfg.minSpd || 40) + Math.random() * ((cfg.maxSpd || 220) - (cfg.minSpd || 40));
      fx.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: (cfg.minR || 2.5) + Math.random() * ((cfg.maxR || 6) - (cfg.minR || 2.5)),
        color: Array.isArray(cfg.color) ? cfg.color[i % cfg.color.length] : cfg.color,
        life: (cfg.minLife || 0.25) + Math.random() * ((cfg.maxLife || 0.55) - (cfg.minLife || 0.25)),
        maxLife: cfg.maxLife || 0.55,
        drag: cfg.drag || 3.5,
        square: !!cfg.square,
      });
    }
  }

  function ingestEvents(fx, events) {
    for (const ev of events) {
      if (ev.type === "tread") {
        fx.treads.push({ x: ev.x, y: ev.y, angle: ev.angle, life: 7.5, maxLife: 7.5 });
        if (fx.treads.length > 260) fx.treads.shift();
      } else if (ev.type === "fire") {
        addParticles(fx, ev.x, ev.y, ev.weapon === "mega" ? 14 : 7, {
          angle: ev.angle,
          spread: 0.75,
          minSpd: 90,
          maxSpd: 260,
          minR: 2.5,
          maxR: 6,
          color: ["#fff7ed", "#fde047", ev.color],
          minLife: 0.12,
          maxLife: 0.26,
        });
        fx.shake = Math.max(fx.shake, ev.weapon === "mega" ? 7 : 3);
      } else if (ev.type === "ricochet" || ev.type === "wallHit") {
        addParticles(fx, ev.x, ev.y, ev.type === "ricochet" ? 8 : 6, {
          minSpd: 70,
          maxSpd: 220,
          minR: 2,
          maxR: 4,
          color: ["#fef08a", "#ffffff", ev.color],
          minLife: 0.14,
          maxLife: 0.3,
        });
      } else if (ev.type === "crateHit") {
        addParticles(fx, ev.x, ev.y, 7, {
          minSpd: 50,
          maxSpd: 180,
          minR: 3,
          maxR: 6,
          color: ["#d99b5a", "#9c622c", "#f3c78d"],
          minLife: 0.2,
          maxLife: 0.45,
          square: true,
        });
      } else if (ev.type === "crateBreak") {
        addParticles(fx, ev.x, ev.y, 18, {
          minSpd: 70,
          maxSpd: 280,
          minR: 4,
          maxR: 9,
          color: ["#d99b5a", "#8a5422", "#f6d4a4", "#5c3615"],
          minLife: 0.3,
          maxLife: 0.65,
          square: true,
        });
        fx.shake = Math.max(fx.shake, 6);
      } else if (ev.type === "hit") {
        addParticles(fx, ev.x, ev.y, 14, {
          minSpd: 80,
          maxSpd: 280,
          minR: 2.5,
          maxR: 6,
          color: ["#ffffff", "#fde047", ev.color],
          minLife: 0.18,
          maxLife: 0.4,
        });
        fx.rings.push({ x: ev.x, y: ev.y, r: 8, maxR: 42, color: ev.color, life: 0.24, maxLife: 0.24 });
        fx.shake = Math.max(fx.shake, 7);
      } else if (ev.type === "shieldBreak") {
        addParticles(fx, ev.x, ev.y, 18, {
          minSpd: 100,
          maxSpd: 280,
          minR: 3,
          maxR: 6,
          color: ["#4ade80", "#bbf7d0", "#ffffff"],
          minLife: 0.25,
          maxLife: 0.5,
        });
        fx.rings.push({ x: ev.x, y: ev.y, r: 16, maxR: 64, color: "#4ade80", life: 0.32, maxLife: 0.32 });
        fx.shake = Math.max(fx.shake, 8);
      } else if (ev.type === "megaBlast") {
        addParticles(fx, ev.x, ev.y, 28, {
          minSpd: 90,
          maxSpd: 360,
          minR: 4,
          maxR: 11,
          color: ["#fff7ed", "#fde047", "#fb923c", "#f472b6"],
          minLife: 0.28,
          maxLife: 0.65,
        });
        fx.rings.push({ x: ev.x, y: ev.y, r: 12, maxR: ev.r + 14, color: "#f472b6", life: 0.38, maxLife: 0.38 });
        fx.scorches.push({ x: ev.x, y: ev.y, r: ev.r * 0.55, alpha: 0.45 });
        fx.shake = Math.max(fx.shake, 14);
      } else if (ev.type === "kill") {
        addParticles(fx, ev.x, ev.y, 38, {
          minSpd: 70,
          maxSpd: 380,
          minR: 3.5,
          maxR: 12,
          color: ["#ffffff", "#fde047", "#fb923c", "#ef4444", ev.color],
          minLife: 0.35,
          maxLife: 0.85,
        });
        addParticles(fx, ev.x, ev.y, 12, {
          minSpd: 80,
          maxSpd: 260,
          minR: 4,
          maxR: 8,
          color: [ev.color, "#334155"],
          minLife: 0.45,
          maxLife: 0.9,
          square: true,
        });
        fx.rings.push({ x: ev.x, y: ev.y, r: 14, maxR: 92, color: "#fde047", life: 0.42, maxLife: 0.42 });
        fx.rings.push({ x: ev.x, y: ev.y, r: 10, maxR: 62, color: ev.color, life: 0.34, maxLife: 0.34 });
        fx.scorches.push({ x: ev.x, y: ev.y, r: 30, alpha: 0.55 });
        if (fx.scorches.length > 36) fx.scorches.shift();
        fx.shake = Math.max(fx.shake, 16);
        const label = ev.streak >= 3 ? `${ev.streak}x STREAK!` : ev.attackerName ? `+1 ${ev.attackerName}` : "BOOM!";
        fx.popups.push({ x: ev.x, y: ev.y - 18, text: label, color: ev.attackerColor || "#fde047", life: 1.15, maxLife: 1.15 });
      } else if (ev.type === "dash") {
        addParticles(fx, ev.x, ev.y, 10, {
          angle: ev.angle + Math.PI,
          spread: 0.9,
          minSpd: 70,
          maxSpd: 210,
          minR: 3,
          maxR: 7,
          color: ["#ffffff", ev.color],
          minLife: 0.16,
          maxLife: 0.32,
        });
      } else if (ev.type === "pickup") {
        fx.rings.push({ x: ev.x, y: ev.y, r: 10, maxR: 54, color: ev.color, life: 0.35, maxLife: 0.35 });
        fx.popups.push({ x: ev.x, y: ev.y - 16, text: ev.label.toUpperCase() + "!", color: ev.color, life: 1.1, maxLife: 1.1 });
      } else if (ev.type === "respawn") {
        fx.rings.push({ x: ev.x, y: ev.y, r: 44, maxR: 12, color: ev.color, life: 0.35, maxLife: 0.35 });
      }
    }
  }

  function stepFX(fx, match, dt) {
    fx.time += dt;
    fx.shake = Math.max(0, fx.shake - dt * 36);

    // Low-HP tank smoke puffs
    if (match && match.phase === "playing") {
      for (const t of match.tanks) {
        if (t.alive && t.maxHp > 1 && t.hp === 1 && Math.random() < dt * 10) {
          fx.particles.push({
            x: t.x + (Math.random() - 0.5) * 14,
            y: t.y + (Math.random() - 0.5) * 14,
            vx: (Math.random() - 0.5) * 26,
            vy: -18 - Math.random() * 24,
            r: 4 + Math.random() * 5,
            color: Math.random() < 0.25 ? "#fb923c" : "rgba(148,163,184,0.7)",
            life: 0.45,
            maxLife: 0.45,
            drag: 1.5,
            square: false,
          });
        }
      }
    }

    for (let i = fx.particles.length - 1; i >= 0; i--) {
      const p = fx.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        fx.particles.splice(i, 1);
        continue;
      }
      const drag = Math.max(0, 1 - p.drag * dt);
      p.vx *= drag;
      p.vy *= drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = fx.rings.length - 1; i >= 0; i--) {
      const r = fx.rings[i];
      r.life -= dt;
      if (r.life <= 0) fx.rings.splice(i, 1);
    }

    for (let i = fx.treads.length - 1; i >= 0; i--) {
      fx.treads[i].life -= dt;
      if (fx.treads[i].life <= 0) fx.treads.splice(i, 1);
    }

    for (let i = fx.popups.length - 1; i >= 0; i--) {
      const pop = fx.popups[i];
      pop.life -= dt;
      pop.y -= 34 * dt;
      if (pop.life <= 0) fx.popups.splice(i, 1);
    }
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function render(ctx, match, fx) {
    const W = Engine.W;
    const H = Engine.H;
    const theme = match.arena.theme;

    ctx.save();
    // Screen shake
    if (fx.shake > 0.2) {
      const sx = (Math.random() - 0.5) * fx.shake * 1.4;
      const sy = (Math.random() - 0.5) * fx.shake * 1.4;
      ctx.translate(sx, sy);
    }

    // 1. Floor background + subtle checkerboard tiles + tactical grid
    ctx.fillStyle = theme.floor;
    ctx.fillRect(0, 0, W, H);

    const tile = 64;
    ctx.fillStyle = theme.floorAlt;
    for (let gx = 0; gx < W; gx += tile) {
      for (let gy = 0; gy < H; gy += tile) {
        if (((gx / tile) + (gy / tile)) % 2 === 0) {
          ctx.fillRect(gx, gy, tile, tile);
        }
      }
    }

    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= W; x += tile) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    for (let y = 0; y <= H; y += tile) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();

    // 2. Power-up pad markings
    for (const pad of match.arena.powerupPads) {
      ctx.save();
      ctx.translate(pad.x, pad.y);
      ctx.strokeStyle = theme.accent;
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, 14, fx.time * 0.6, fx.time * 0.6 + Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Scorch decals
    for (const s of fx.scorches) {
      const grad = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, s.r);
      grad.addColorStop(0, `rgba(10, 12, 16, ${s.alpha})`);
      grad.addColorStop(0.65, `rgba(15, 18, 24, ${s.alpha * 0.5})`);
      grad.addColorStop(1, "rgba(15, 18, 24, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Fading tread marks
    for (const tr of fx.treads) {
      ctx.save();
      ctx.translate(tr.x, tr.y);
      ctx.rotate(tr.angle);
      ctx.fillStyle = `rgba(0, 0, 0, ${(tr.life / tr.maxLife) * 0.22})`;
      ctx.fillRect(-4, -15, 8, 5);
      ctx.fillRect(-4, 10, 8, 5);
      ctx.restore();
    }

    // 5. Walls & Destructible Crates (with 3D top-down depth drop shadow + bevel)
    for (const w of match.arena.walls) {
      if (w.hp <= 0) continue;
      if (!w.border) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
        ctx.fillRect(w.x + 5, w.y + 7, w.w, w.h);
      }

      if (w.destructible) {
        // Wooden crate with cross slats
        ctx.fillStyle = theme.crateSide;
        drawRoundedRect(ctx, w.x, w.y, w.w, w.h, 5);
        ctx.fill();

        ctx.fillStyle = theme.crateTop;
        drawRoundedRect(ctx, w.x + 2, w.y + 2, w.w - 4, w.h - 7, 4);
        ctx.fill();

        ctx.strokeStyle = theme.crateBorder;
        ctx.lineWidth = 2;
        ctx.strokeRect(w.x + 5, w.y + 5, w.w - 10, w.h - 12);

        // Diagonal plank line
        ctx.beginPath();
        ctx.moveTo(w.x + 6, w.y + 6);
        ctx.lineTo(w.x + w.w - 6, w.y + w.h - 8);
        ctx.moveTo(w.x + w.w - 6, w.y + 6);
        ctx.lineTo(w.x + 6, w.y + w.h - 8);
        ctx.strokeStyle = "rgba(70, 38, 12, 0.55)";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Damage crack when at 1 HP
        if (w.hp < w.maxHp) {
          ctx.strokeStyle = "#1c1917";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(w.x + w.w * 0.25, w.y + 4);
          ctx.lineTo(w.x + w.w * 0.48, w.y + w.h * 0.45);
          ctx.lineTo(w.x + w.w * 0.72, w.y + w.h * 0.38);
          ctx.lineTo(w.x + w.w * 0.6, w.y + w.h - 6);
          ctx.stroke();
        }
      } else {
        // Steel / concrete indestructible wall
        ctx.fillStyle = theme.wallSide;
        ctx.fillRect(w.x, w.y, w.w, w.h);

        const topH = w.border ? w.h - 4 : Math.max(8, w.h - 6);
        ctx.fillStyle = theme.wallTop;
        ctx.fillRect(w.x + 1, w.y + 1, w.w - 2, topH);

        ctx.strokeStyle = theme.wallBorder;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(w.x + 1, w.y + 1, w.w - 2, topH);
      }
    }

    // 6. Power-Ups
    for (const pu of match.powerups) {
      const bob = Math.sin(fx.time * 4.5 + pu.x) * 3;
      const pulse = 1 + Math.sin(fx.time * 6) * 0.08;
      ctx.save();
      ctx.translate(pu.x, pu.y + bob);

      // Glow aura
      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
      grad.addColorStop(0, pu.color + "88");
      grad.addColorStop(1, pu.color + "00");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.scale(pulse, pulse);
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = pu.color;
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, -16, -16, 32, 32, 9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pu.color;
      ctx.font = "900 15px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(pu.short, 0, 1);
      ctx.restore();
    }

    // 7. Tanks
    for (const t of match.tanks) {
      if (!t.alive) continue;
      drawTank(ctx, t, fx.time, match.teams);
    }

    // 8. Bullets
    for (const b of match.bullets) {
      const angle = Math.atan2(b.vy, b.vx);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(angle);

      // Motion tail
      const tailLen = b.kind === "rail" ? 34 : b.kind === "mega" ? 22 : 16;
      const grad = ctx.createLinearGradient(-tailLen, 0, 0, 0);
      grad.addColorStop(0, b.color + "00");
      grad.addColorStop(1, b.kind === "rail" ? "#38bdf8dd" : b.color + "cc");
      ctx.strokeStyle = grad;
      ctx.lineWidth = b.r * 1.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-tailLen, 0);
      ctx.lineTo(0, 0);
      ctx.stroke();

      // Core shell
      ctx.fillStyle = b.kind === "rail" ? "#e0f2fe" : "#ffffff";
      ctx.strokeStyle = b.kind === "rail" ? "#38bdf8" : b.kind === "mega" ? "#f472b6" : b.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 9. Shockwave rings
    for (const r of fx.rings) {
      const prog = 1 - r.life / r.maxLife;
      const rad = r.r + (r.maxR - r.r) * prog;
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = Math.max(0, (1 - prog) * 0.85);
      ctx.lineWidth = Math.max(1.5, 5 * (1 - prog));
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 10. Particles
    for (const p of fx.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.fillStyle = p.color;
      if (p.square) {
        ctx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * (p.life / p.maxLife)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 11. Sudden Death Danger Ring (LTS)
    if (match.mode === "lts" && match.roundTime > Engine.SUDDEN_DEATH_START - 3) {
      const active = match.roundTime > Engine.SUDDEN_DEATH_START;
      ctx.save();
      // Shade outside safe zone
      if (active) {
        ctx.fillStyle = "rgba(239, 68, 68, 0.17)";
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        ctx.arc(W / 2, H / 2, match.ringRadius, 0, Math.PI * 2, true);
        ctx.fill("evenodd");
      }
      ctx.strokeStyle = active ? "#ef4444" : "rgba(251, 146, 60, 0.7)";
      ctx.lineWidth = active ? 4 : 3;
      ctx.setLineDash([14, 10]);
      ctx.lineDashOffset = -fx.time * 40;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, Math.min(match.ringRadius, Math.hypot(W / 2, H / 2)), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 12. Floating combat popups
    for (const pop of fx.popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(0.72, pop.life / pop.maxLife * 0.95));
      ctx.font = "900 17px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(2, 6, 23, 0.85)";
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();
  }

  const TEAM_COLOR = ["#ef4444", "#3b82f6"];

  function drawTank(ctx, t, time, teams) {
    ctx.save();
    ctx.translate(t.x, t.y);

    // Subtle ground drop shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(3, 6, 23, 19, t.hullAngle, 0, Math.PI * 2);
    ctx.fill();

    // Team plate stays red/blue so sides read even though hulls keep player colors
    if (teams) {
      const tc = TEAM_COLOR[t.team ? 1 : 0];
      ctx.fillStyle = tc + "33";
      ctx.strokeStyle = tc;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.ellipse(0, 3, 32, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Overdrive speed aura
    if (t.speedTimer > 0) {
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.55 + Math.sin(time * 16) * 0.25;
      ctx.beginPath();
      ctx.arc(0, 0, 27, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Always-on color ring so tanks stay findable on a big TV
    ctx.strokeStyle = t.color;
    ctx.lineWidth = 2.4;
    ctx.globalAlpha = 0.55 + Math.sin(time * 5 + t.x * 0.02) * 0.12;
    ctx.beginPath();
    ctx.arc(0, 0, 27.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Spawn invulnerability pulse
    if (t.spawnShield > 0) {
      const pulse = 0.55 + Math.sin(time * 10) * 0.35;
      ctx.strokeStyle = t.light || t.color;
      ctx.lineWidth = 3.2;
      ctx.globalAlpha = pulse;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, 33, time * 5, time * 5 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    // Hull & treads
    ctx.save();
    ctx.rotate(t.hullAngle);

    // Left & right treads
    ctx.fillStyle = "#0f172a";
    drawRoundedRect(ctx, -20, -19, 40, 8, 3);
    ctx.fill();
    drawRoundedRect(ctx, -20, 11, 40, 8, 3);
    ctx.fill();

    // Tread ribs
    ctx.fillStyle = "#334155";
    for (let rx = -16; rx <= 14; rx += 6) {
      ctx.fillRect(rx, -18, 2.5, 6);
      ctx.fillRect(rx, 12, 2.5, 6);
    }

    // Armored hull body
    ctx.fillStyle = t.hitFlash > 0 ? "#ffffff" : t.dark;
    drawRoundedRect(ctx, -18, -14, 36, 28, 6);
    ctx.fill();

    ctx.fillStyle = t.hitFlash > 0 ? "#ffffff" : t.color;
    drawRoundedRect(ctx, -15, -11, 30, 22, 4.5);
    ctx.fill();

    // Front hull chevron (shows forward direction clearly!)
    ctx.fillStyle = "rgba(255,255,255,0.32)";
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(6, -6);
    ctx.lineTo(6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Turret + laser sight + recoiling barrel
    ctx.save();
    ctx.rotate(t.turretAngle);

    // Subtle aim sightline when using manual aim or railgun
    if (t.input.aimActive || t.weapon === "rail") {
      ctx.strokeStyle = t.weapon === "rail" ? "rgba(56, 189, 248, 0.55)" : t.color + "55";
      ctx.lineWidth = t.weapon === "rail" ? 2.5 : 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(26, 0);
      ctx.lineTo(t.weapon === "rail" ? 260 : 120, 0);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Cannon barrel with recoil kickback
    const kick = t.recoil * 6;
    ctx.fillStyle = "#1e293b";
    drawRoundedRect(ctx, 4 - kick, -4.5, Engine.BARREL_LEN - 2, 9, 2.5);
    ctx.fill();
    ctx.fillStyle = t.hitFlash > 0 ? "#ffffff" : t.light;
    drawRoundedRect(ctx, 6 - kick, -2.5, Engine.BARREL_LEN - 6, 5, 1.5);
    ctx.fill();

    // Muzzle brake tip
    ctx.fillStyle = t.weapon ? "#fde047" : "#0f172a";
    ctx.fillRect(Engine.BARREL_LEN - 1 - kick, -5.5, 4.5, 11);

    // Turret dome
    ctx.fillStyle = t.hitFlash > 0 ? "#ffffff" : t.dark;
    ctx.beginPath();
    ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = t.hitFlash > 0 ? "#ffffff" : t.color;
    ctx.beginPath();
    ctx.arc(-1, -1, 8.8, 0, Math.PI * 2);
    ctx.fill();

    // Hatch highlight
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath();
    ctx.arc(-3, -3, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Active Energy Shield dome
    if (t.shield > 0) {
      ctx.strokeStyle = "#4ade80";
      ctx.fillStyle = "rgba(74, 222, 128, 0.16)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Color chevron + nameplate so each phone can find its tank
    ctx.fillStyle = t.color;
    ctx.beginPath();
    ctx.moveTo(0, -42);
    ctx.lineTo(-7, -51);
    ctx.lineTo(7, -51);
    ctx.closePath();
    ctx.fill();

    ctx.font = "800 14px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    const nameY = -52;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(2, 6, 23, 0.9)";
    const label = teams ? ((t.team ? "BLUE " : "RED ") + t.name) : t.name;
    ctx.strokeText(label, 0, nameY);
    ctx.fillStyle = teams ? TEAM_COLOR[t.team ? 1 : 0] : (t.light || "#f8fafc");
    ctx.fillText(label, 0, nameY);

    // HP bar pips
    if (t.maxHp > 1) {
      const pipW = 10;
      const gap = 3;
      const totalW = t.maxHp * pipW + (t.maxHp - 1) * gap;
      const startX = -totalW / 2;
      const barY = -48;
      for (let i = 0; i < t.maxHp; i++) {
        ctx.fillStyle = i < t.hp ? t.color : "rgba(15, 23, 42, 0.75)";
        ctx.strokeStyle = "rgba(2, 6, 23, 0.85)";
        ctx.lineWidth = 1.5;
        drawRoundedRect(ctx, startX + i * (pipW + gap), barY, pipW, 4.5, 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Special weapon badge under tank
    if (t.weapon) {
      const badgeText =
        t.weapon === "triple" ? "3x" : t.weapon === "rail" ? "RAIL" : "MEGA";
      ctx.font = "900 10px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = "#fde047";
      ctx.strokeStyle = "rgba(2, 6, 23, 0.9)";
      ctx.lineWidth = 3;
      ctx.strokeText(`${badgeText} ${t.weaponAmmo}`, 0, 24);
      ctx.fillText(`${badgeText} ${t.weaponAmmo}`, 0, 24);
    }

    ctx.restore();
  }

  return { createFX, clearRoundFX, ingestEvents, stepFX, render };
});
