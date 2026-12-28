/* Flip 7 — Lightweight canvas particle bursts (Flip 7 gold, confetti, frost, bust sparks). */

const canvas = document.getElementById("fx");
const ctx = canvas ? canvas.getContext("2d") : null;

let width = 0;
let height = 0;
let dpr = 1;
let particles = [];
let rafId = 0;
let lastTime = 0;

function resize() {
  if (!canvas || !ctx) return;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

if (canvas) {
  window.addEventListener("resize", resize);
  resize();
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function tick(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
  lastTime = now;

  ctx.clearRect(0, 0, width, height);
  particles = particles.filter((p) => p.life > 0);

  for (const p of particles) {
    p.life -= dt;
    p.vy += p.g * dt;
    p.vx *= 1 - p.drag * dt;
    p.vy *= 1 - p.drag * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;

    const alpha = Math.max(0, Math.min(1, p.life / p.max));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    if (p.shape === "circle") {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-p.size * 0.5, -p.size * 0.28, p.size, p.size * 0.56);
    }
    ctx.restore();
  }

  ctx.globalAlpha = 1;
  if (particles.length > 0) {
    rafId = requestAnimationFrame(tick);
  } else {
    rafId = 0;
  }
}

function startLoop() {
  if (!ctx || rafId) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    particles = [];
    return;
  }
  lastTime = performance.now();
  rafId = requestAnimationFrame(tick);
}

export function burstConfetti(count = 75) {
  if (!ctx) return;
  const colors = ["#facc15", "#fb923c", "#38bdf8", "#f43f5e", "#34d399", "#a78bfa", "#ffffff"];
  const cx = width * 0.5;
  const cy = height * 0.36;

  for (let i = 0; i < count; i++) {
    const angle = rand(-Math.PI * 0.95, -Math.PI * 0.05);
    const speed = rand(220, 720);
    const max = rand(1.1, 2.2);
    particles.push({
      x: cx + rand(-80, 80),
      y: cy + rand(-20, 20),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - rand(60, 180),
      g: 560,
      drag: 0.7,
      size: rand(7, 13),
      rot: rand(0, Math.PI * 2),
      vr: rand(-10, 10),
      life: max,
      max,
      color: colors[i % colors.length],
      shape: i % 3 === 0 ? "circle" : "rect",
    });
  }
  startLoop();
}

export function burstFlip7() {
  if (!ctx) return;
  const colors = ["#fde047", "#f59e0b", "#fbbf24", "#fffbeb", "#34d399"];
  const cx = width * 0.5;
  const cy = height * 0.42;

  for (let i = 0; i < 110; i++) {
    const angle = rand(0, Math.PI * 2);
    const speed = rand(140, 680);
    const max = rand(1.0, 2.0);
    particles.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 120,
      g: 480,
      drag: 0.9,
      size: rand(6, 13),
      rot: rand(0, Math.PI * 2),
      vr: rand(-12, 12),
      life: max,
      max,
      color: colors[i % colors.length],
      shape: i % 2 === 0 ? "circle" : "rect",
    });
  }
  startLoop();
}

export function burstFreeze() {
  if (!ctx) return;
  const colors = ["#bae6fd", "#38bdf8", "#e0f2fe", "#7dd3fc"];
  const cx = width * 0.5;
  const cy = height * 0.45;
  for (let i = 0; i < 36; i++) {
    const angle = rand(0, Math.PI * 2);
    const speed = rand(80, 320);
    const max = rand(0.6, 1.2);
    particles.push({
      x: cx + rand(-90, 90),
      y: cy + rand(-40, 40),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      g: 90,
      drag: 1.5,
      size: rand(5, 10),
      rot: rand(0, Math.PI * 2),
      vr: rand(-5, 5),
      life: max,
      max,
      color: colors[i % colors.length],
      shape: "circle",
    });
  }
  startLoop();
}

export function burstBust() {
  if (!ctx) return;
  const colors = ["#ef4444", "#f97316", "#fca5a5", "#dc2626"];
  const cx = width * 0.5;
  const cy = height * 0.48;
  for (let i = 0; i < 32; i++) {
    const angle = rand(0, Math.PI * 2);
    const speed = rand(100, 380);
    const max = rand(0.5, 0.95);
    particles.push({
      x: cx + rand(-60, 60),
      y: cy + rand(-30, 30),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      g: 520,
      drag: 1.2,
      size: rand(5, 10),
      rot: rand(0, Math.PI * 2),
      vr: rand(-9, 9),
      life: max,
      max,
      color: colors[i % colors.length],
      shape: "rect",
    });
  }
  startLoop();
}
