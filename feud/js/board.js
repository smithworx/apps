(function () {
  "use strict";

  const F = window.Feud;
  const S = window.FeudSound;
  const $ = (id) => document.getElementById(id);
  const esc = F.escapeHtml;

  let lastFx = null;
  let tileKey = null;
  let current = null;
  let timerRaf = null;
  let timerBuzzedFor = null;
  let lastTick = null;

  const MULT_LABEL = { 2: "Double points", 3: "Triple points" };

  function setScreen(name) {
    document.querySelectorAll(".scr").forEach((el) => el.classList.toggle("is-active", el.dataset.screen === name));
  }

  function countTo(el, value, instant) {
    const from = typeof el._v === "number" ? el._v : value;
    el._v = value;
    if (instant || from === value) {
      el.textContent = value;
      return;
    }
    const start = performance.now();
    const dur = 900;
    cancelAnimationFrame(el._raf);
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(from + (value - from) * eased);
      if (t < 1) el._raf = requestAnimationFrame(step);
    };
    el._raf = requestAnimationFrame(step);
  }

  function bump(el) {
    el.classList.remove("bump");
    void el.offsetWidth;
    el.classList.add("bump");
  }

  function render(s, fresh) {
    current = s;
    if (!s) {
      tileKey = null;
      setScreen("empty");
      return;
    }
    const game = F.getGame(s.gameId);
    setScreen(s.screen);
    document.title = "Feud! · " + game.title;
    if (s.screen === "logo") renderLogo(s, game);
    if (s.screen === "round") renderRound(s, game, fresh);
    if (s.screen === "final") renderFinal(s);
    if (s.screen === "fastmoney") renderFastMoney(s, game);
    syncTimerLoop(s);
    handleFx(s, fresh);
  }

  function renderLogo(s, game) {
    $("logoTitle").textContent = game.title;
    $("logoTeam0").textContent = s.teams[0].name;
    $("logoTeam1").textContent = s.teams[1].name;
  }

  function buildTiles(q) {
    const slots = [];
    for (let i = 0; i < 8; i++) {
      const a = q.answers[i];
      slots.push(
        a
          ? `<div class="tile" data-i="${i}">
               <div class="tile-inner">
                 <div class="tile-front"><span class="tile-num">${i + 1}</span></div>
                 <div class="tile-back"><span class="tile-text">${esc(a.a)}</span><span class="tile-pts">${a.p}</span></div>
               </div>
             </div>`
          : `<div class="tile is-empty"></div>`
      );
    }
    $("answers").innerHTML = slots.join("");
  }

  function renderRound(s, game, fresh) {
    const r = s.round;
    const q = game.rounds[s.roundIndex];
    const m = F.multFor(game, s.roundIndex);
    const key = s.gameId + ":" + s.roundIndex + ":" + q.q;
    const rebuilt = key !== tileKey;
    const answersEl = $("answers");

    if (rebuilt) {
      tileKey = key;
      buildTiles(q);
    }
    if (rebuilt || fresh) answersEl.classList.add("no-anim");
    answersEl.querySelectorAll(".tile[data-i]").forEach((el) => {
      el.classList.toggle("is-revealed", !!r.revealed[Number(el.dataset.i)]);
    });
    if (answersEl.classList.contains("no-anim")) {
      void answersEl.offsetWidth;
      requestAnimationFrame(() => answersEl.classList.remove("no-anim"));
    }

    const isLast = s.roundIndex === game.rounds.length - 1;
    $("roundLabel").textContent = isLast ? "Final round" : "Round " + (s.roundIndex + 1);
    $("roundMult").textContent = m > 1 ? `×${m} ${MULT_LABEL[m] || ""}` : "";
    countTo($("bank"), r.bank, fresh || rebuilt);

    $("question").querySelector("span").textContent = r.stage === "ready" ? "" : q.q;

    $("splash").classList.toggle("on", r.stage === "ready");
    $("splashRound").textContent = isLast ? "FINAL ROUND" : "ROUND " + (s.roundIndex + 1);
    $("splashMult").textContent = m > 1 ? (MULT_LABEL[m] || `×${m}`) + "!" : "Survey says…";

    const stealTeam = r.control === null ? null : r.control === 0 ? 1 : 0;
    [0, 1].forEach((t) => {
      const el = $("team" + t);
      const team = s.teams[t];
      el.querySelector(".team-name").textContent = team.name;
      countTo(el.querySelector(".team-score"), team.score, fresh);
      const controlling = r.control === t && ["play", "steal"].includes(r.stage);
      el.classList.toggle("is-control", controlling || (r.stage === "steal" && stealTeam === t));

      const strikesEl = el.querySelector(".team-strikes");
      strikesEl.innerHTML = controlling
        ? [0, 1, 2].map((k) => `<span class="mini-x ${k < r.strikes ? "on" : ""}">X</span>`).join("")
        : "";

      const badge = el.querySelector(".team-badge");
      badge.className = "team-badge";
      if (r.stage === "play" && r.control === t) {
        badge.textContent = "PLAYING";
        badge.classList.add("on");
      } else if (r.stage === "steal" && stealTeam === t) {
        badge.textContent = "STEAL!";
        badge.classList.add("on", "steal");
      } else if (r.stage === "done" && r.awardedTo === t) {
        badge.textContent = "ROUND WINNER";
        badge.classList.add("on");
      }
    });
  }

  function renderFinal(s) {
    const [a, b] = s.teams;
    const tie = a.score === b.score;
    const winner = a.score > b.score ? 0 : 1;
    $("finalKicker").textContent = tie ? "What a game!" : "And the winner is…";
    $("finalWinner").textContent = tie ? "It's a tie!" : s.teams[winner].name;
    $("finalWinner").className = "final-winner" + (tie ? "" : " t" + winner);
    $("finalScores").innerHTML = s.teams
      .map((t, i) => `<div class="t${i} ${!tie && i === winner ? "won" : ""}"><span>${esc(t.name)}</span><strong>${t.score}</strong></div>`)
      .join("");
  }

  function renderFastMoney(s, game) {
    const fm = s.fm;
    if (!fm) return;
    const latest = s.fx.events.slice(-1)[0] || {};
    [0, 1].forEach((p) => {
      const col = $("fmCol" + p);
      col.classList.toggle("covered", p === 0 && fm.hideP1);
      col.innerHTML = fm.entries[p]
        .map((e, q) => {
          const animateText = latest.kind === "fmText" && latest.player === p && latest.q === q;
          const animatePts = (latest.kind === "fmPoints" || latest.kind === "fmZero") && latest.player === p && latest.q === q;
          return `<div class="fm-row">
            <div class="fm-text ${animateText ? "in" : ""}">${e.shownText ? esc(e.text || "—") : ""}</div>
            <div class="fm-pts ${animatePts ? "in" : ""} ${e.shownPoints && e.points === 0 ? "zero" : ""}">${e.shownPoints ? e.points : ""}</div>
          </div>`;
        })
        .join("");
    });
    const totals = F.fmTotals(fm);
    $("fmTotal").textContent = totals.shown;
    $("fmTarget").textContent = totals.shown >= F.FAST_MONEY_TARGET ? "WINNER!" : "/ " + F.FAST_MONEY_TARGET;
    document.querySelector(".fm-total").classList.toggle("win", totals.shown >= F.FAST_MONEY_TARGET);
    drawTimer(s);
  }

  function drawTimer(s) {
    const fm = s && s.fm;
    const el = $("fmTimer");
    if (!fm) return;
    const span = el.querySelector("span");
    if (!fm.timer) {
      el.classList.remove("on", "low");
      el.style.setProperty("--p", 1);
      span.textContent = F.FAST_MONEY_SECONDS[fm.player];
      return;
    }
    const remainingMs = Math.max(0, fm.timer.endsAt - Date.now());
    const secs = Math.ceil(remainingMs / 1000);
    span.textContent = secs;
    el.style.setProperty("--p", remainingMs / (fm.timer.seconds * 1000));
    el.classList.add("on");
    el.classList.toggle("low", secs <= 5 && remainingMs > 0);
    if (secs <= 5 && secs > 0 && lastTick !== secs) {
      lastTick = secs;
      S.play("tick");
    }
    if (remainingMs === 0 && timerBuzzedFor !== fm.timer.endsAt) {
      timerBuzzedFor = fm.timer.endsAt;
      S.play("timeUp");
    }
  }

  function syncTimerLoop(s) {
    const running = s && s.screen === "fastmoney" && s.fm && s.fm.timer && s.fm.timer.endsAt > Date.now() - 1000;
    if (running && !timerRaf) {
      const loop = () => {
        drawTimer(current);
        const still = current && current.screen === "fastmoney" && current.fm && current.fm.timer && current.fm.timer.endsAt > Date.now() - 1000;
        timerRaf = still ? requestAnimationFrame(loop) : null;
      };
      timerRaf = requestAnimationFrame(loop);
    }
  }

  const FM_STEP = 2000;
  const FM_FIRST_TEXT = 300;
  const FM_FIRST_POINTS = 1300;

  // Reveals one player's column answer by answer: text, a beat, then points.
  function revealFastMoney(s, ev) {
    const rows = $("fmCol" + ev.player).querySelectorAll(".fm-row");
    const totalEl = $("fmTotal");
    const targetEl = $("fmTarget");
    const totalBox = document.querySelector(".fm-total");
    const finalTotal = F.fmTotals(s.fm).shown;
    let running = ev.before;
    totalEl.textContent = running;
    targetEl.textContent = "/ " + F.FAST_MONEY_TARGET;
    totalBox.classList.remove("win");

    ev.qs.forEach((q, k) => {
      const row = rows[q];
      if (!row) return;
      const [text, pts] = row.children;
      text.classList.remove("in");
      pts.classList.remove("in");
      text.classList.add("pending");
      pts.classList.add("pending");
      setTimeout(() => {
        text.classList.remove("pending");
        text.classList.add("in");
        S.play("whoosh");
      }, FM_FIRST_TEXT + k * FM_STEP);
      setTimeout(() => {
        pts.classList.remove("pending");
        pts.classList.add("in");
        const value = Number(pts.textContent) || 0;
        S.play(value > 0 ? "ding" : "buzz");
        running += value;
        totalEl.textContent = running;
        if (k === ev.qs.length - 1) {
          totalEl.textContent = finalTotal;
          const won = finalTotal >= F.FAST_MONEY_TARGET;
          targetEl.textContent = won ? "WINNER!" : "/ " + F.FAST_MONEY_TARGET;
          totalBox.classList.toggle("win", won);
        }
      }, FM_FIRST_POINTS + k * FM_STEP);
    });
  }

  function showStrikes(count) {
    const el = $("strikes");
    el.innerHTML = Array.from({ length: count }, () => `<div class="big-x">X</div>`).join("");
    clearTimeout(el._t);
    el._t = setTimeout(() => (el.innerHTML = ""), 1500);
  }

  function handleFx(s, fresh) {
    const fx = s.fx || {};
    if (fx.id === lastFx) return;
    lastFx = fx.id;
    if (fresh || Date.now() - fx.at > 4000) return;

    const seq = (fx.events || []).find((e) => e.kind === "fmRevealPlayer");
    const seqEnd = seq ? FM_FIRST_POINTS + (seq.qs.length - 1) * FM_STEP + 300 : 400;

    (fx.events || []).forEach((ev) => {
      switch (ev.kind) {
        case "reveal": {
          S.play("ding");
          const tile = document.querySelector(`.tile[data-i="${ev.i}"]`);
          if (tile && s.round.stage !== "done") tile.classList.add("is-banked");
          if (s.round.bank > 0) bump($("bankBox"));
          break;
        }
        case "revealAll":
          ev.indexes.forEach((i, k) => {
            const tile = document.querySelector(`.tile[data-i="${i}"]`);
            if (!tile) return;
            tile.classList.remove("is-revealed");
            setTimeout(() => {
              tile.classList.add("is-revealed");
              S.play("ding");
            }, 150 + k * 420);
          });
          break;
        case "strike":
          showStrikes(ev.count);
          S.play("buzz");
          break;
        case "win":
          setTimeout(() => {
            S.play("fanfare");
            confetti(140);
            bump($("team" + ev.team));
          }, 450);
          break;
        case "final":
          S.play("fanfare");
          setTimeout(() => confetti(320), 500);
          break;
        case "intro":
          S.play("intro");
          break;
        case "question": {
          S.play("whoosh");
          const qEl = $("question");
          qEl.classList.remove("is-in");
          void qEl.offsetWidth;
          qEl.classList.add("is-in");
          break;
        }
        case "control":
        case "fmText":
          S.play("whoosh");
          break;
        case "fmPoints":
          S.play("ding");
          break;
        case "fmZero":
          S.play("buzz");
          break;
        case "fmRevealPlayer":
          revealFastMoney(s, ev);
          break;
        case "fmWin":
          setTimeout(() => {
            S.play("fanfare");
            confetti(320);
          }, seqEnd);
          break;
        case "timerStart":
          lastTick = null;
          S.play("tick");
          break;
      }
    });
  }

  /* Confetti */
  const canvas = $("confetti");
  const cx = canvas.getContext("2d");
  let parts = [];
  let confettiRaf = null;
  const COLORS = ["#ffd04d", "#ffe08a", "#f4b41a", "#ffffff", "#5b8cff", "#ef3340", "#22c55e"];

  function sizeCanvas() {
    const r = canvas.getBoundingClientRect();
    canvas.width = r.width * devicePixelRatio;
    canvas.height = r.height * devicePixelRatio;
  }

  function confetti(n) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    sizeCanvas();
    const w = canvas.width;
    const h = canvas.height;
    for (let i = 0; i < n; i++) {
      const fromLeft = i % 2 === 0;
      parts.push({
        x: fromLeft ? -10 : w + 10,
        y: h * (0.55 + Math.random() * 0.3),
        vx: (fromLeft ? 1 : -1) * (w * (0.006 + Math.random() * 0.012)),
        vy: -h * (0.012 + Math.random() * 0.02),
        s: (6 + Math.random() * 10) * devicePixelRatio,
        r: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        c: COLORS[(Math.random() * COLORS.length) | 0],
        life: 0,
      });
    }
    if (!confettiRaf) confettiRaf = requestAnimationFrame(tickConfetti);
  }

  function tickConfetti() {
    const h = canvas.height;
    cx.clearRect(0, 0, canvas.width, h);
    parts.forEach((p) => {
      p.life++;
      p.vy += h * 0.00045;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      cx.save();
      cx.translate(p.x, p.y);
      cx.rotate(p.r);
      cx.scale(1, Math.cos(p.life * 0.15));
      cx.fillStyle = p.c;
      cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      cx.restore();
    });
    parts = parts.filter((p) => p.y < h + 40 && p.life < 600);
    confettiRaf = parts.length ? requestAnimationFrame(tickConfetti) : null;
    if (!parts.length) cx.clearRect(0, 0, canvas.width, h);
  }

  /* Controls */
  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  }

  function updateMuteLabel() {
    $("muteBtn").textContent = S.isMuted() ? "Sound off" : "Sound on";
  }

  function dismissStart() {
    S.unlock();
    $("start").hidden = true;
  }

  $("startBtn").addEventListener("click", dismissStart);
  $("start").addEventListener("click", (e) => {
    if (e.target === $("start")) dismissStart();
  });
  $("fsBtn").addEventListener("click", toggleFullscreen);
  $("muteBtn").addEventListener("click", () => {
    S.setMuted(!S.isMuted());
    updateMuteLabel();
  });

  document.addEventListener("keydown", (ev) => {
    if (!$("start").hidden) {
      dismissStart();
      if (ev.key === " " || ev.key === "Enter") {
        ev.preventDefault();
        return;
      }
    }
    const k = ev.key.toLowerCase();
    if (k === "f" && !ev.metaKey && !ev.ctrlKey) {
      toggleFullscreen();
    } else if (k === "m" && !ev.metaKey && !ev.ctrlKey) {
      S.setMuted(!S.isMuted());
      updateMuteLabel();
    } else {
      F.handleKey(ev);
    }
  });

  let toolsTimer = null;
  document.addEventListener("mousemove", () => {
    document.body.classList.add("show-tools");
    clearTimeout(toolsTimer);
    toolsTimer = setTimeout(() => document.body.classList.remove("show-tools"), 2500);
  });

  window.addEventListener("resize", sizeCanvas);

  updateMuteLabel();
  F.subscribe((s) => render(s, false));
  render(F.load(), true);
})();
