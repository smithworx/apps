/* Short Fuse - tiny particle effects on a full-screen canvas (explosions, confetti, sparks). */
window.FX = (function () {
  const canvas = document.getElementById("fx");
  const g = canvas.getContext("2d");
  let W = 0;
  let H = 0;
  let dpr = 1;
  let parts = [];
  let running = false;
  let last = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  const rnd = (a, b) => a + Math.random() * (b - a);

  function loop(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
    last = t;
    g.clearRect(0, 0, W, H);
    parts = parts.filter((p) => p.life > 0);
    for (const p of parts) {
      p.life -= dt;
      p.vy += p.g * dt;
      p.vx *= 1 - p.drag * dt;
      p.vy *= 1 - p.drag * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      const a = Math.max(0, Math.min(1, p.life / p.max));
      g.globalAlpha = p.fade ? a : 1;
      g.fillStyle = p.color;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      if (p.shape === "circle") {
        g.beginPath();
        g.arc(0, 0, p.size * (p.fade ? 0.4 + 0.6 * a : 1), 0, Math.PI * 2);
        g.fill();
      } else {
        g.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      }
      g.restore();
    }
    g.globalAlpha = 1;
    if (parts.length) requestAnimationFrame(loop);
    else running = false;
  }

  function start() {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(loop);
  }

  function add(p) {
    parts.push(p);
    if (parts.length > 900) parts.splice(0, parts.length - 900);
  }

  return {
    /** Fiery explosion centred on (x, y) in CSS pixels. */
    boom(x = W / 2, y = H / 2) {
      const colors = ["#ffd23f", "#ff9f1c", "#ff5a1f", "#ff2e2e", "#fff3b0", "#3a3a3a"];
      for (let i = 0; i < 160; i++) {
        const a = rnd(0, Math.PI * 2);
        const s = rnd(120, 900) * (Math.random() < 0.2 ? 1.5 : 1);
        const life = rnd(0.4, 1.2);
        add({
          x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 500, drag: 1.6,
          life, max: life, size: rnd(3, 9), color: colors[(Math.random() * colors.length) | 0],
          shape: "circle", fade: true, rot: 0, vr: 0,
        });
      }
      start();
    },
    /** Falling confetti from the top of the screen. */
    confetti(count = 160) {
      const colors = ["#ffd23f", "#ff5a1f", "#2ee6a6", "#4cc9f0", "#f72585", "#ffffff", "#9b5de5"];
      for (let i = 0; i < count; i++) {
        const life = rnd(2.5, 5);
        add({
          x: rnd(0, W), y: rnd(-H * 0.4, -10), vx: rnd(-60, 60), vy: rnd(80, 320), g: 120, drag: 0.4,
          life, max: life, size: rnd(8, 16), color: colors[(Math.random() * colors.length) | 0],
          shape: "rect", fade: false, rot: rnd(0, 6), vr: rnd(-8, 8),
        });
      }
      start();
    },
    /** A little spray of sparks (used when the bomb is passed). */
    sparks(x, y, n = 14) {
      for (let i = 0; i < n; i++) {
        const a = rnd(-Math.PI, 0);
        const s = rnd(80, 320);
        const life = rnd(0.3, 0.7);
        add({
          x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 700, drag: 1.2,
          life, max: life, size: rnd(2, 5), color: Math.random() < 0.5 ? "#ffd23f" : "#ff8a1f",
          shape: "circle", fade: true, rot: 0, vr: 0,
        });
      }
      start();
    },
    clear() {
      parts = [];
    },
  };
})();
