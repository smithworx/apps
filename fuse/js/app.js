/* Short Fuse - UI and game loop. Rules live in logic.js. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const D = window.SF_DATA;
  const STORE = "shortfuse.v1";

  const BOMB_SVG = `
<svg class="bomb-svg" viewBox="0 -24 220 280" aria-hidden="true">
  <ellipse cx="110" cy="246" rx="70" ry="8" fill="rgba(0,0,0,.35)"/>
  <g class="bomb-inner">
    <circle cx="110" cy="146" r="92" fill="url(#sf-body)"/>
    <circle cx="110" cy="146" r="92" fill="url(#sf-heat)" class="heat-overlay"/>
    <ellipse cx="72" cy="96" rx="26" ry="14" fill="#fff" opacity=".16" transform="rotate(-30 72 96)"/>
    <rect x="86" y="36" width="48" height="32" rx="8" fill="#4a5163"/>
    <rect x="86" y="36" width="48" height="10" rx="5" fill="#6d7894"/>
    <path d="M110 38 C110 14 144 22 150 -2" fill="none" stroke="#d8b074" stroke-width="7" stroke-linecap="round"/>
    <path d="M110 38 C110 14 144 22 150 -2" fill="none" stroke="#8a6a3a" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 7"/>
    <circle class="spark-glow" cx="150" cy="-2" r="16" fill="#ffb02e" opacity=".7"/>
    <g class="spark">
      <polygon points="150,-20 155,-8 168,-2 155,4 150,16 145,4 132,-2 145,-8" fill="#ffe066"/>
      <polygon points="150,-12 153,-5 160,-2 153,1 150,8 147,1 140,-2 147,-5" fill="#fff"/>
    </g>
    <g class="face">
      <ellipse class="eye-w" cx="78" cy="142" rx="17" ry="20"/>
      <ellipse class="eye-w" cx="142" cy="142" rx="17" ry="20"/>
      <circle class="pupil" cx="82" cy="146" r="8"/>
      <circle class="pupil" cx="138" cy="146" r="8"/>
      <path class="brow" d="M58 116 L96 124"/>
      <path class="brow" d="M162 116 L124 124"/>
      <path class="mouth m-calm" d="M82 184 Q110 208 138 184" fill="none" stroke="#10131f" stroke-width="7" stroke-linecap="round"/>
      <path class="mouth m-uneasy" d="M84 192 q9 -9 18 0 t18 0 t16 0" fill="none" stroke="#10131f" stroke-width="7" stroke-linecap="round"/>
      <g class="mouth m-panic"><ellipse cx="110" cy="194" rx="17" ry="22" fill="#10131f"/><ellipse cx="110" cy="205" rx="10" ry="8" fill="#ff6b81"/></g>
      <path class="sweat" d="M176 120 q9 14 0 22 q-9 -8 0 -22z"/>
    </g>
  </g>
</svg>`;

  /* ------------------------------------------------------------ settings */
  const DEFAULTS = {
    names: [],
    mode: "last",
    lives: 3,
    rounds: 10,
    autoStep: true,
    fuse: "medium",
    tense: true,
    twists: true,
    dares: true,
    sound: true,
    packs: ["christmas", "anything", "animals", "screen", "silly"],
  };
  let cfg = loadCfg();

  function loadCfg() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE) || "{}");
      const c = Object.assign({}, DEFAULTS, raw);
      c.names = SF.cleanNames(Array.isArray(c.names) ? c.names : []);
      c.packs = (Array.isArray(c.packs) ? c.packs : DEFAULTS.packs).filter((id) => D.packs.some((p) => p.id === id));
      if (!["last", "party"].includes(c.mode)) c.mode = "last";
      if (!SF.FUSE[c.fuse]) c.fuse = "medium";
      c.lives = Math.min(5, Math.max(1, +c.lives || 3));
      c.rounds = Math.min(40, Math.max(3, +c.rounds || 10));
      return c;
    } catch (e) {
      return Object.assign({}, DEFAULTS);
    }
  }
  function saveCfg() {
    try {
      localStorage.setItem(STORE, JSON.stringify(cfg));
    } catch (e) {}
  }

  /* ------------------------------------------------------------ state */
  let game = null;
  let daresDeck = null;
  let running = false;
  let lastT = 0;
  let tickTimer = 0;
  let locked = false; // true during countdown
  let wakeLock = null;
  let curDare = null;
  let tearTimers = [];

  /* ------------------------------------------------------------ helpers */
  function show(screen) {
    document.body.dataset.screen = screen;
    window.scrollTo(0, 0);
  }
  function later(fn, ms) {
    const id = setTimeout(fn, ms);
    tearTimers.push(id);
    return id;
  }
  function clearLater() {
    tearTimers.forEach(clearTimeout);
    tearTimers = [];
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  /** Shrink a name until it fits on one line. */
  function fit(el, text, max) {
    el.textContent = text;
    let size = max;
    el.style.fontSize = size + "px";
    let guard = 0;
    while (el.scrollWidth > el.clientWidth + 1 && size > 18 && guard++ < 40) {
      size *= 0.92;
      el.style.fontSize = size + "px";
    }
  }
  function maxName() {
    return window.innerWidth >= 1100 && window.innerHeight >= 700 ? 84 : 64;
  }
  function pillHTML(p, i, hot) {
    let tail = "";
    if (game.settings.mode === "last") tail = p.out ? "💀" : `<span class="life">${"♥".repeat(p.lives)}</span>`;
    else if (p.scorches) tail = `<span class="life">🔥${p.scorches}</span>`;
    return `<span class="pill${p.out ? " out" : ""}${hot ? " hot" : ""}" data-i="${i}">${esc(p.name)}${tail}</span>`;
  }
  function renderPills(el, hotIdx) {
    el.innerHTML = game.players.map((p, i) => pillHTML(p, i, i === hotIdx)).join("");
  }
  function centerHot(strip) {
    const hot = strip.querySelector(".hot");
    if (hot) strip.scrollTo({ left: hot.offsetLeft - strip.clientWidth / 2 + hot.clientWidth / 2, behavior: "smooth" });
  }

  document.querySelectorAll("[data-bomb]").forEach((el) => {
    el.innerHTML = BOMB_SVG;
    if (!el.id) el.classList.add("bob");
  });

  /* ------------------------------------------------------------ setup screen */
  function packCount(p) {
    return p.items.length;
  }

  function renderSetup() {
    const n = cfg.names.length;
    $("player-count").textContent = n;
    $("chips").innerHTML = cfg.names
      .map((name, i) => `<span class="chip"><span class="n">${i + 1}</span>${esc(name)}<button type="button" data-rm="${i}" aria-label="Remove ${esc(name)}">×</button></span>`)
      .join("");

    if (cfg.autoStep) {
      cfg.lives = SF.suggestLives(Math.max(n, 2));
      cfg.rounds = SF.suggestRounds(Math.max(n, 2));
    }
    setSeg("seg-mode", cfg.mode);
    setSeg("seg-fuse", cfg.fuse);
    setSeg("seg-tense", cfg.tense ? "tense" : "sneaky");
    $("mode-desc").textContent =
      cfg.mode === "last"
        ? "Everyone starts with lives. Get blown up and you lose one. Last one standing wins."
        : "A set number of booms, and nobody sits out. Fewest scorches wins.";
    $("step-label").textContent = cfg.mode === "last" ? "Lives each" : "Number of booms";
    $("step-val").textContent = cfg.mode === "last" ? cfg.lives : cfg.rounds;
    const settings = { mode: cfg.mode, lives: cfg.lives, rounds: cfg.rounds, fuse: cfg.fuse };
    if (n >= 2) {
      const booms = SF.estimateBooms(settings, n);
      $("estimate").textContent = `About ${booms} booms · roughly ${SF.estimateMinutes(settings, n)} min`;
    } else {
      $("estimate").textContent = "Add at least two players to see how long it takes.";
    }
    $("fuse-desc").textContent =
      (cfg.tense ? "Ticking speeds up as the fuse runs out, so you can hear it coming. " : "Ticking stays steady. You won't know until it's too late. ") +
      "The fuse grows with the size of the circle.";
    $("opt-twists").checked = cfg.twists;
    $("opt-dares").checked = cfg.dares;
    $("opt-sound").checked = cfg.sound;

    $("packs").innerHTML = D.packs
      .map(
        (p) =>
          `<button type="button" class="pack" data-pack="${p.id}" aria-pressed="${cfg.packs.includes(p.id)}"><span class="e">${p.emoji}</span><b>${esc(p.name)}</b><small>${packCount(p)} prompts</small></button>`
      )
      .join("");

    const start = $("start");
    if (n < SF.MIN_PLAYERS) {
      start.disabled = true;
      start.textContent = "Add at least 2 players";
    } else if (!cfg.packs.length) {
      start.disabled = true;
      start.textContent = "Pick a prompt pack";
    } else {
      start.disabled = false;
      start.textContent = "🔥 Light the fuse";
    }
    saveCfg();
  }

  function setSeg(id, val) {
    $(id)
      .querySelectorAll("button")
      .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === val)));
  }

  function addName(raw) {
    const names = SF.cleanNames(cfg.names.concat(String(raw).split(/[,\n]+/)));
    cfg.names = names;
    renderSetup();
  }

  function setCount(n) {
    const names = cfg.names.slice();
    while (names.length > n) names.pop();
    let k = 1;
    while (names.length < n) {
      const label = `Player ${k++}`;
      if (!names.includes(label)) names.push(label);
    }
    cfg.names = names;
    renderSetup();
  }

  $("add-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("add-name");
    if (input.value.trim()) addName(input.value);
    input.value = "";
    input.focus();
  });
  $("chips").addEventListener("click", (e) => {
    const b = e.target.closest("[data-rm]");
    if (!b) return;
    cfg.names.splice(+b.dataset.rm, 1);
    renderSetup();
  });
  document.querySelector(".quick").addEventListener("click", (e) => {
    const b = e.target.closest("[data-n]");
    if (b) setCount(+b.dataset.n);
  });
  $("shuffle-seats").addEventListener("click", () => {
    cfg.names = SF.shuffle(cfg.names);
    renderSetup();
  });
  $("clear-players").addEventListener("click", () => {
    cfg.names = [];
    renderSetup();
  });
  $("seg-mode").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    cfg.mode = b.dataset.v;
    renderSetup();
  });
  $("seg-fuse").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    cfg.fuse = b.dataset.v;
    renderSetup();
  });
  $("seg-tense").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    cfg.tense = b.dataset.v === "tense";
    renderSetup();
  });
  function step(d) {
    cfg.autoStep = false;
    if (cfg.mode === "last") cfg.lives = Math.min(5, Math.max(1, cfg.lives + d));
    else cfg.rounds = Math.min(40, Math.max(3, cfg.rounds + d));
    renderSetup();
  }
  $("step-down").addEventListener("click", () => step(-1));
  $("step-up").addEventListener("click", () => step(1));
  ["twists", "dares", "sound"].forEach((k) =>
    $("opt-" + k).addEventListener("change", (e) => {
      cfg[k] = e.target.checked;
      if (k === "sound") SFX.setMuted(!cfg.sound);
      renderSetup();
    })
  );
  $("packs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-pack]");
    if (!b) return;
    const id = b.dataset.pack;
    cfg.packs = cfg.packs.includes(id) ? cfg.packs.filter((x) => x !== id) : cfg.packs.concat(id);
    renderSetup();
  });
  $("packs-all").addEventListener("click", () => {
    cfg.packs = D.packs.map((p) => p.id);
    renderSetup();
  });
  $("packs-none").addEventListener("click", () => {
    cfg.packs = [];
    renderSetup();
  });

  /* ------------------------------------------------------------ starting a game */
  function newGame() {
    const items = D.packs
      .filter((p) => cfg.packs.includes(p.id))
      .flatMap((p) => p.items.map((text) => ({ text, emoji: p.emoji, pack: p.name })));
    game = SF.createGame({
      names: cfg.names,
      settings: { mode: cfg.mode, lives: cfg.lives, rounds: cfg.rounds, fuse: cfg.fuse, twists: cfg.twists, dares: cfg.dares, tense: cfg.tense },
      deck: SF.makeDeck(items),
      voices: D.voices,
    });
    daresDeck = SF.makeDeck(D.dares);
    SFX.setMuted(!cfg.sound);
    SFX.unlock();
    FX.clear();
    grabWakeLock();
    showReady();
  }
  $("start").addEventListener("click", () => {
    if (cfg.names.length >= SF.MIN_PLAYERS && cfg.packs.length) newGame();
  });

  async function grabWakeLock() {
    try {
      if ("wakeLock" in navigator && !wakeLock) {
        wakeLock = await navigator.wakeLock.request("screen");
        wakeLock.addEventListener("release", () => (wakeLock = null));
      }
    } catch (e) {}
  }
  function dropWakeLock() {
    try {
      if (wakeLock) wakeLock.release();
    } catch (e) {}
    wakeLock = null;
  }

  /* ------------------------------------------------------------ ready screen */
  function roundLabel() {
    if (game.settings.mode === "party") return `Boom ${game.booms.length + 1} of ${game.settings.rounds}`;
    return `Round ${game.round} · ${SF.activeCount(game.players)} left`;
  }
  function showReady() {
    clearLater();
    running = false;
    $("ready-round").textContent = roundLabel();
    renderPills($("ready-pills"), game.holder);
    show("ready");
    fit($("ready-name"), game.players[game.holder].name, maxName());
    document.body.style.setProperty("--heat", 0);
    document.body.dataset.face = "calm";
    $("light").focus({ preventScroll: true });
  }
  $("light").addEventListener("click", () => {
    if (locked) return;
    locked = true;
    SFX.unlock();
    const overlay = $("countdown");
    const n = $("count-n");
    overlay.hidden = false;
    let c = 3;
    const beat = () => {
      if (c > 0) {
        n.textContent = c;
        n.style.animation = "none";
        void n.offsetWidth;
        n.style.animation = "";
        SFX.beep(false);
        c--;
        later(beat, 650);
      } else {
        overlay.hidden = true;
        locked = false;
        SFX.beep(true);
        beginPlay();
      }
    };
    beat();
  });
  $("ready-quit").addEventListener("click", endGame);

  /* ------------------------------------------------------------ play */
  function beginPlay() {
    SF.startPlay(game);
    show("play");
    renderTurn(false);
    tickTimer = 0.5;
    running = true;
    lastT = performance.now();
    requestAnimationFrame(frame);
  }

  function renderTurn(animate) {
    const p = game.players[game.holder];
    fit($("holder-name"), p.name, maxName());
    const t = game.turn;
    $("prompt-text").textContent = t.prompt.text;
    $("prompt-pack").textContent = `${t.prompt.emoji} ${t.prompt.pack}`;
    const tw = t.twist;
    const twistEl = $("twist");
    $("s-play").dataset.twist = tw ? tw.type : "";
    document.body.dataset.frozen = tw && tw.type === "freeze" ? "1" : "0";
    $("play-bomb").classList.toggle("frozen", !!(tw && tw.type === "freeze"));
    if (tw) {
      twistEl.hidden = false;
      twistEl.innerHTML = `<b>${tw.icon} ${esc(tw.label)}</b>${esc(tw.text)}`;
      if (animate) tw.type === "freeze" ? SFX.freeze() : SFX.twist();
    } else {
      twistEl.hidden = true;
      twistEl.innerHTML = "";
    }
    const nx = SF.previewNext(game);
    $("pass-to").textContent = nx.any ? "→ anyone you like" : "→ " + game.players[nx.index].name;
    const meta = game.settings.mode === "party" ? `Boom ${game.booms.length + 1}/${game.settings.rounds}` : `Round ${game.round}`;
    $("play-meta").textContent = `${meta} · pass ${game.passes + 1}`;
    renderPills($("strip"), game.holder);
    centerHot($("strip"));
    if (animate) {
      $("prompt").animate(
        [{ transform: "translateY(24px) rotate(-2deg) scale(.92)", opacity: 0 }, { transform: "none", opacity: 1 }],
        { duration: 280, easing: "cubic-bezier(.2,.9,.3,1.25)" }
      );
      $("holder-name").animate([{ transform: "scale(.7)", opacity: 0.2 }, { transform: "scale(1)", opacity: 1 }], { duration: 240, easing: "ease-out" });
    }
  }

  function frame(t) {
    if (!running) return;
    const dt = Math.min(0.1, (t - lastT) / 1000);
    lastT = t;
    const res = SF.tick(game, dt);
    if (res.boom) {
      onBoom(res);
      return;
    }
    const tense = game.settings.tense;
    if (game.rate > 0) {
      tickTimer -= dt;
      if (tickTimer <= 0) {
        const h = SF.heatOf(game.fuse, tense);
        SFX.tick(h);
        bump(h);
        tickTimer = SF.tickGap(game.fuse, tense);
      }
    }
    updateHeat();
    requestAnimationFrame(frame);
  }

  function updateHeat() {
    const frozen = game.rate === 0;
    const h = frozen ? 0 : SF.heatOf(game.fuse, game.settings.tense);
    document.body.style.setProperty("--heat", h.toFixed(3));
    const face = h > 0.7 ? "panic" : h > 0.32 ? "uneasy" : "calm";
    if (document.body.dataset.face !== face) document.body.dataset.face = face;
    $("play-bomb").classList.toggle("jitter", h > 0.6);
  }

  function bump(h) {
    const amp = 1.035 + 0.07 * h;
    $("play-bomb").animate([{ transform: "scale(1)" }, { transform: `scale(${amp})` }, { transform: "scale(1)" }], { duration: 160 });
  }

  function doPass() {
    if (!running || locked) return;
    const t = game.turn.twist;
    if (t && t.type === "wild") {
      openWild();
      return;
    }
    const r = SF.pass(game);
    if (r.ok) afterPass();
  }
  function afterPass() {
    SFX.pass();
    const r = $("pass").getBoundingClientRect();
    FX.sparks(r.left + r.width / 2, r.top, 12);
    renderTurn(true);
    updateHeat();
    tickTimer = Math.min(tickTimer, 0.25);
  }
  function doNope() {
    if (!running || locked) return;
    const r = SF.nope(game);
    if (r.boom) {
      onBoom(r);
      return;
    }
    SFX.nope();
    const stamp = $("stamp");
    stamp.classList.remove("show");
    void stamp.offsetWidth;
    stamp.classList.add("show");
    $("prompt").animate(
      [{ transform: "translateX(0)" }, { transform: "translateX(-12px)" }, { transform: "translateX(12px)" }, { transform: "translateX(-8px)" }, { transform: "translateX(0)" }],
      { duration: 320 }
    );
  }
  $("pass").addEventListener("click", doPass);
  $("nope").addEventListener("click", doNope);

  function openWild() {
    const grid = $("wild-grid");
    grid.innerHTML = game.players
      .map((p, i) => (p.out || i === game.holder ? "" : `<button type="button" data-i="${i}">${esc(p.name)}</button>`))
      .join("");
    $("wild").hidden = false;
  }
  $("wild-grid").addEventListener("click", (e) => {
    const b = e.target.closest("[data-i]");
    if (!b || !running) return;
    const r = SF.pass(game, +b.dataset.i);
    $("wild").hidden = true;
    if (r.ok) afterPass();
  });

  /* pause */
  function pauseGame() {
    if (!running) return;
    running = false;
    $("paused").hidden = false;
  }
  function resumeGame() {
    $("paused").hidden = true;
    if (game && game.phase === "play" && document.body.dataset.screen === "play") {
      running = true;
      lastT = performance.now();
      requestAnimationFrame(frame);
    }
  }
  $("pause").addEventListener("click", pauseGame);
  $("resume").addEventListener("click", resumeGame);
  $("quit").addEventListener("click", endGame);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pauseGame();
    } else if (game && document.body.dataset.screen !== "setup") grabWakeLock();
  });
  $("mute").addEventListener("click", () => {
    cfg.sound = !cfg.sound;
    SFX.setMuted(!cfg.sound);
    $("mute").textContent = cfg.sound ? "🔊" : "🔇";
    saveCfg();
  });

  function endGame() {
    if (game && game.phase !== "over" && !confirm("End this game?")) return;
    clearLater();
    running = false;
    locked = false;
    ["paused", "wild", "countdown"].forEach((id) => ($(id).hidden = true));
    dropWakeLock();
    game = null;
    FX.clear();
    document.body.style.setProperty("--heat", 0);
    document.body.dataset.face = "calm";
    document.body.dataset.frozen = "0";
    show("setup");
    renderSetup();
  }

  /* ------------------------------------------------------------ boom */
  function onBoom(res) {
    running = false;
    ["paused", "wild"].forEach((id) => ($(id).hidden = true));
    $("play-bomb").classList.remove("jitter", "frozen");
    document.body.dataset.frozen = "0";
    document.body.dataset.face = "panic";
    document.body.style.setProperty("--heat", 1);
    SFX.boom();
    FX.boom(window.innerWidth / 2, window.innerHeight * 0.45);
    document.body.classList.add("shake");
    later(() => document.body.classList.remove("shake"), 650);

    later(() => {
      const p = game.players[res.index];
      show("boom");
      document.body.style.setProperty("--heat", 0);
      fit($("boom-who"), p.name, 56);
      if (game.settings.mode === "last") {
        const lost = '<span class="lost">💔</span>';
        $("boom-hearts").innerHTML = "❤️".repeat(Math.max(0, p.lives)) + lost;
      } else {
        $("boom-hearts").textContent = "🔥".repeat(Math.min(p.scorches, 12));
      }
      const passWord = game.passes === 1 ? "pass" : "passes";
      let sub = game.passes ? `The bomb made ${game.passes} ${passWord} before it went off.` : "It blew up before anyone could pass it!";
      if (res.eliminated) sub = `💀 ${p.name} is out! ` + sub;
      else if (game.settings.mode === "party") sub = `Boom ${game.booms.length} of ${game.settings.rounds}. ` + sub;
      $("boom-sub").textContent = sub;
      if (res.eliminated) later(() => SFX.out(), 300);

      if (game.settings.dares) {
        curDare = daresDeck.draw();
        $("dare-text").textContent = curDare;
        $("dare").hidden = false;
      } else {
        $("dare").hidden = true;
      }
      $("boom-next").textContent = res.over ? "See the results" : "Next round";
      FX.boom(window.innerWidth / 2, window.innerHeight * 0.28);
    }, 700);
  }
  $("dare-new").addEventListener("click", () => {
    curDare = daresDeck.draw();
    $("dare-text").textContent = curDare;
    SFX.click();
  });
  $("boom-next").addEventListener("click", () => {
    if (!game) return;
    SF.afterBoom(game);
    if (game.phase === "over") showOver();
    else showReady();
  });

  /* ------------------------------------------------------------ results */
  function showOver() {
    dropWakeLock();
    const rank = SF.ranking(game);
    const win = SF.winners(game);
    const names = win.map((w) => w.name);
    show("over");
    $("win-label").textContent = win.length > 1 ? "Winners" : "Winner";
    fit($("win-name"), names.length > 2 ? `${names.length}-way tie` : names.join(" & "), 56);
    if (game.settings.mode === "last") $("win-sub").textContent = "Last one standing!";
    else $("win-sub").textContent = `Fewest scorches: ${win[0].scorches}.${names.length > 2 ? " " + names.join(", ") : ""}`;
    const medal = (r) => (r === 1 ? "🥇" : r === 2 ? "🥈" : r === 3 ? "🥉" : r);
    $("board").innerHTML = rank
      .map((r, i) => {
        const tail = game.settings.mode === "last" ? (r.out ? "💀 out" : "♥".repeat(r.lives)) : `🔥 ${r.scorches}`;
        return `<li class="${r.rank === 1 ? "first" : ""}" style="animation-delay:${Math.min(i, 12) * 60}ms"><span class="rk">${medal(r.rank)}</span><span class="nm">${esc(r.name)}</span><span class="sc">${tail}</span></li>`;
      })
      .join("");
    const longest = SF.longestRound(game);
    const most = game.players.reduce((a, p) => (p.scorches > a.scorches ? p : a), game.players[0]);
    $("stats").innerHTML = [
      [game.booms.length, game.booms.length === 1 ? "boom" : "booms"],
      [game.totalPasses, "total passes"],
      [longest ? longest.passes : 0, longest ? `longest fuse (${esc(game.players[longest.index].name)})` : "longest fuse"],
      [most.scorches, `most scorched (${esc(most.name)})`],
    ]
      .map(([n, l]) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`)
      .join("");
    SFX.win();
    FX.confetti(180);
    later(() => FX.confetti(100), 1500);
  }
  $("again").addEventListener("click", () => {
    clearLater();
    newGame();
  });
  $("to-setup").addEventListener("click", () => {
    clearLater();
    game = null;
    FX.clear();
    show("setup");
    renderSetup();
  });

  /* ------------------------------------------------------------ keyboard (handy on a laptop / TV) */
  function typing(e) {
    return e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  }
  document.addEventListener("keydown", (e) => {
    if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    const screen = document.body.dataset.screen;
    const k = e.key;
    if (screen === "play") {
      if (!$("paused").hidden) {
        if (k === "Enter" || k === " " || k === "Escape" || k === "p" || k === "P") {
          e.preventDefault();
          resumeGame();
        }
        return;
      }
      if (!$("wild").hidden) return;
      if (k === " " || k === "Enter" || k === "ArrowRight") {
        e.preventDefault();
        doPass();
      } else if (k === "n" || k === "N" || k === "ArrowLeft") {
        e.preventDefault();
        doNope();
      } else if (k === "p" || k === "P" || k === "Escape") pauseGame();
      else if (k === "m" || k === "M") $("mute").click();
    } else if ((k === " " || k === "Enter") && e.target.tagName !== "BUTTON") {
      const primary = { ready: "light", boom: "boom-next", over: "again" }[screen];
      if (primary) {
        e.preventDefault();
        $(primary).click();
      }
    }
  });
  // Stop Space/Enter from also "clicking" a focused button during play (we handle those keys above).
  document.addEventListener("keyup", (e) => {
    if (document.body.dataset.screen === "play" && (e.key === " " || e.key === "Enter")) e.preventDefault();
  });
  [$("pass"), $("nope")].forEach((b) =>
    b.addEventListener("pointerup", () => {
      if (b.matches(":focus")) b.blur();
    })
  );

  /* ------------------------------------------------------------ go */
  $("mute").textContent = cfg.sound ? "🔊" : "🔇";
  SFX.setMuted(!cfg.sound);
  renderSetup();
})();
