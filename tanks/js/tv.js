/* Tanks - TV host. This page is the game: phones connect over WebRTC (PeerJS). */
(() => {
  "use strict";
  const KEY = "tanks.tv.v1";
  const ID_PREFIX = "smithworx-tanks-";
  const MAX_PLAYERS = TankEngine.MAX_PLAYERS;
  const STALE_MS = 12000;
  const INPUT_HZ = 20;

  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function defaultCfg() {
    return {
      code: TankEngine.genCode(),
      mode: "lts",
      rounds: 5,
      dmTime: 120,
      maxHp: 3,
      bounces: 1,
      bulletSpeed: "normal",
      liveShells: 3,
      powerups: true,
      teams: false,
      mapId: "random",
      phase: "setup", // setup | lobby | inMatch
      roster: [],
    };
  }

  let C = load() || defaultCfg();
  let match = null;
  const brains = new Map();
  const fx = TankRenderer.createFX();
  const conns = new Map();
  const seen = new Map();
  let peer = null;
  let net = "starting";
  let resuming = C.phase !== "setup";
  let lastT = 0;
  let lastHud = 0;
  let lastPhase = "";
  let goFlash = 0;
  let canvas = null;
  let ctx = null;
  let dpr = 1;
  const localKeys = new Set();
  let localPointerAim = null;
  let localFireHeld = false;

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.code && s.phase) return { ...defaultCfg(), ...s, phase: s.phase === "inMatch" ? "lobby" : s.phase };
    } catch (e) { /* ignore */ }
    return null;
  }
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        code: C.code, mode: C.mode, rounds: C.rounds, dmTime: C.dmTime, maxHp: C.maxHp,
        bounces: C.bounces, bulletSpeed: C.bulletSpeed, liveShells: C.liveShells, powerups: C.powerups, teams: C.teams, mapId: C.mapId, phase: C.phase,
        roster: snapshotRoster(),
      }));
    } catch (e) { /* ignore */ }
  };

  const Sfx = TankAudio;

  function paintConn() {
    const el = $("#conn");
    if (!el) return;
    el.className = "conn" + (net === "down" ? " bad" : "");
    if (C.phase === "setup") { el.textContent = ""; return; }
    el.textContent = net === "ok" ? "Room " + C.code + " online" : net === "down" ? "Offline - check the internet connection" : "Connecting...";
  }

  // ---------- networking ----------
  function openRoom(tries = 0) {
    if (peer) { try { peer.destroy(); } catch (e) { /* ignore */ } }
    net = "starting";
    paintConn();
    peer = new Peer(ID_PREFIX + C.code);
    peer.on("open", () => { net = "ok"; resuming = false; paintConn(); });
    peer.on("connection", (c) => {
      c.on("data", (m) => onMsg(c, m));
      c.on("close", () => onClose(c));
      c.on("error", () => onClose(c));
    });
    peer.on("disconnected", () => {
      net = "down";
      paintConn();
      setTimeout(() => { try { peer.reconnect(); } catch (e) { /* ignore */ } }, 1500);
    });
    peer.on("error", (err) => {
      if (err.type === "unavailable-id") {
        if (resuming && tries < 6) return void setTimeout(() => openRoom(tries + 1), 2500);
        C.code = TankEngine.genCode();
        save();
        render();
        return void openRoom(0);
      }
      net = "down";
      paintConn();
      setTimeout(() => openRoom(0), 5000);
    });
  }

  const send = (id, msg) => {
    const c = conns.get(id);
    if (c && c.open) { try { c.send(msg); } catch (e) { /* ignore */ } }
  };

  function snapshotRoster() {
    if (!match) return C.roster || [];
    return match.players.map((p) => ({
      id: p.id, name: p.name, colorIdx: p.colorIdx, team: p.team, ready: p.ready,
      bot: p.bot, local: p.local, score: p.score, kills: p.kills, deaths: p.deaths, roundWins: p.roundWins,
    }));
  }

  function restoreRoster() {
    if (!match || match.players.length) return;
    for (const r of C.roster || []) {
      const p = TankEngine.addPlayer(match, {
        id: r.id, name: r.name, colorIdx: r.colorIdx, team: r.team, ready: r.ready,
        bot: r.bot, local: r.local, score: r.score, kills: r.kills, deaths: r.deaths, roundWins: r.roundWins,
      });
      if (p && p.bot) brains.set(p.id, TankAI.createBrain(match.players.length));
    }
  }

  function humansReady() {
    if (!match) return false;
    return match.players.filter((p) => !p.bot && !p.local).every((p) => p.ready);
  }

  function canStart() {
    return !!(match && match.players.length >= 2);
  }

  function stopPractice() {
    if (!match) return;
    match.practice = false;
    if (match.phase === "playing" && C.phase === "lobby") {
      match.phase = "lobby";
      match.tanks = [];
      match.bullets = [];
      match.powerups = [];
    }
  }

  function syncPractice() {
    if (!match || C.phase !== "lobby") return;
    if (!match.players.length) {
      stopPractice();
      return;
    }
    if (!match.practice || match.phase !== "playing" || !match.arena) {
      TankEngine.startPractice(match);
      TankRenderer.clearRoundFX(fx);
      return;
    }
    match.tanks = match.tanks.filter((t) => match.players.some((p) => p.id === t.id));
    for (const p of match.players) {
      if (!match.tanks.some((t) => t.id === p.id)) TankEngine.spawnPlayer(match, p.id);
    }
  }

  function onMsg(c, m) {
    if (!m || typeof m !== "object") return;
    if (m.t === "hello") return void hello(c, m);
    const p = match && match.players.find((x) => x.id === c.pid);
    if (!p) return;
    seen.set(p.id, Date.now());
    if (m.t === "ping") return void send(p.id, { t: "pong" });
    if (m.t === "input" && match) {
      TankEngine.setInput(match, p.id, m);
    }
    if (C.phase === "lobby") {
      if (m.t === "color" && TankEngine.setColor(match, p.id, Number(m.colorIdx))) {
        save();
        pushHud();
        render();
      } else if (m.t === "ready") {
        TankEngine.setReady(match, p.id, !!m.ready);
        save();
        pushHud();
        refreshHudDom();
      } else if (m.t === "team") {
        TankEngine.setTeam(match, p.id, Number(m.team));
        save();
        pushHud();
        render();
      }
    }
  }

  function hello(c, m) {
    if (!match) return void c.send({ t: "closed", why: "This game is not open yet." });
    let p = m.pid && match.players.find((x) => x.id === m.pid && !x.bot);
    if (!p) {
      if (C.phase === "setup") return void c.send({ t: "closed", why: "This game is not open yet." });
      if (match.phase === "matchEnd") return void c.send({ t: "closed", why: "This match is over." });
      if (C.phase !== "lobby" && match.phase !== "lobby" && match.phase !== "countdown" && match.players.length >= 1) {
        // Allow mid-round join only in deathmatch, seated if a slot is open.
        if (match.mode !== "deathmatch") {
          return void c.send({ t: "closed", why: "A round is in progress. Wait for the next match." });
        }
      }
      if (match.players.length >= MAX_PLAYERS) return void c.send({ t: "closed", why: "This game is full (8 tanks)." });
      let name = String(m.name || "").trim().slice(0, 14) || "Tank " + (match.players.length + 1);
      const base = name;
      for (let k = 2; match.players.some((x) => x.name.toLowerCase() === name.toLowerCase()); k++) name = base + " " + k;
      p = TankEngine.addPlayer(match, { id: "p" + Date.now().toString(36) + Math.floor(Math.random() * 99), name, bot: false });
      if (!p) return void c.send({ t: "closed", why: "This game is full." });
      if (match.practice || (match.mode === "deathmatch" && (match.phase === "playing" || match.phase === "countdown"))) {
        TankEngine.spawnPlayer(match, p.id);
      }
      if (C.phase === "lobby") syncPractice();
      Sfx.join();
      save();
      render();
    }
    const old = conns.get(p.id);
    if (old && old !== c) { try { old.close(); } catch (e) { /* ignore */ } }
    c.pid = p.id;
    conns.set(p.id, c);
    seen.set(p.id, Date.now());
    send(p.id, { t: "welcome", pid: p.id, name: p.name, color: p.color, dark: p.dark, code: C.code });
    pushHud(p.id);
    render();
  }

  function onClose(c) {
    if (c.pid && conns.get(c.pid) === c) conns.delete(c.pid);
  }

  const active = (p) => p.bot || p.local || (conns.has(p.id) && Date.now() - (seen.get(p.id) || 0) < STALE_MS);

  function pushHud(onlyId) {
    if (!match) return;
    for (const p of match.players) {
      if (p.bot || p.local) continue;
      if (onlyId && p.id !== onlyId) continue;
      const hud = TankEngine.hudForPlayer(match, p.id);
      if (hud) {
        hud.lobby = C.phase === "lobby";
        hud.n = match.players.length;
        hud.teams = !!C.teams;
        send(p.id, hud);
      }
    }
  }

  // ---------- bots / local ----------
  function addBot() {
    if (!match || C.phase === "setup") return;
    if (match.phase !== "lobby" && C.phase !== "lobby") return;
    if (match.players.length >= MAX_PLAYERS) return;
    const used = new Set(match.players.map((p) => p.name));
    const name = TankAI.BOT_NAMES.find((n) => !used.has(n)) || "Bot " + (match.players.length + 1);
    const p = TankEngine.addPlayer(match, { id: "bot" + Date.now().toString(36), name, bot: true, ready: true });
    if (p) {
      brains.set(p.id, TankAI.createBrain(match.players.length));
      syncPractice();
      Sfx.join();
      save();
      render();
    }
  }

  function addLocal() {
    if (!match || C.phase !== "lobby") return;
    if (match.players.some((p) => p.local)) return;
    if (match.players.length >= MAX_PLAYERS) return;
    const p = TankEngine.addPlayer(match, { id: "local1", name: "TV", bot: false, local: true, ready: true });
    if (p) { syncPractice(); Sfx.join(); save(); render(); }
  }

  function removePlayer(id) {
    if (!match) return;
    const p = match.players.find((x) => x.id === id);
    if (!p) return;
    const c = conns.get(id);
    if (c) { try { c.send({ t: "closed", why: "Removed from the game." }); c.close(); } catch (e) { /* ignore */ } conns.delete(id); }
    TankEngine.removePlayer(match, id);
    brains.delete(id);
    if (C.phase === "lobby") syncPractice();
    save();
    render();
  }

  // ---------- match flow ----------
  function ensureMatch() {
    if (match) return;
    match = TankEngine.createMatch({
      mode: C.mode, rounds: C.rounds, dmTime: C.dmTime, maxHp: C.maxHp,
      bounces: C.bounces, bulletSpeed: C.bulletSpeed, liveShells: C.liveShells, powerups: C.powerups, mapId: C.mapId, teams: C.teams,
    });
    restoreRoster();
  }

  function openLobby() {
    Sfx.unlock();
    C.phase = "lobby";
    ensureMatch();
    match.phase = "lobby";
    match.mode = C.mode;
    match.rounds = C.rounds;
    match.dmTime = C.dmTime;
    match.maxHp = C.maxHp;
    match.bounces = C.bounces;
    match.bulletSpeed = TankEngine.SHELL_SPEEDS[C.bulletSpeed] || TankEngine.SHELL_SPEEDS.normal;
    match.liveShells = C.liveShells == null ? 3 : C.liveShells;
    match.powerupsEnabled = C.powerups;
    match.mapId = C.mapId;
    match.teams = !!C.teams;
    syncPractice();
    save();
    openRoom();
    render();
  }

  function startMatch() {
    if (!canStart()) return;
    Sfx.unlock();
    C.phase = "inMatch";
    match.mode = C.mode;
    match.rounds = C.rounds;
    match.dmTime = C.dmTime;
    match.maxHp = C.maxHp;
    match.bounces = C.bounces;
    match.bulletSpeed = TankEngine.SHELL_SPEEDS[C.bulletSpeed] || TankEngine.SHELL_SPEEDS.normal;
    match.liveShells = C.liveShells == null ? 3 : C.liveShells;
    match.powerupsEnabled = C.powerups;
    match.mapId = C.mapId;
    match.teams = !!C.teams;
    stopPractice();
    TankEngine.startMatch(match);
    TankRenderer.clearRoundFX(fx);
    lastPhase = "";
    save();
    render();
    Sfx.go();
  }

  function playAgain() {
    if (!match) return;
    match.players.forEach((p) => {
      p.score = 0; p.kills = 0; p.deaths = 0; p.roundWins = 0; p.streak = 0;
      if (!p.bot && !p.local) p.ready = false;
    });
    match.tanks = [];
    match.bullets = [];
    match.powerups = [];
    match.phase = "lobby";
    match.practice = false;
    C.phase = "lobby";
    syncPractice();
    save();
    render();
    pushHud();
  }

  function newGame() {
    if (!confirm("End this game and start over?")) return;
    try { peer && peer.destroy(); } catch (e) { /* ignore */ }
    conns.clear();
    match = null;
    brains.clear();
    C = defaultCfg();
    resuming = false;
    save();
    render();
  }

  function restartLobby() {
    if (C.phase !== "inMatch" && match && match.phase !== "matchEnd") {
      if (!confirm("Stop the match and return everyone to the lobby?")) return;
    }
    playAgain();
  }

  // ---------- local keyboard / TV player ----------
  function applyLocalInput() {
    if (!match) return;
    const p = match.players.find((x) => x.local);
    if (!p) return;
    let mx = 0, my = 0;
    if (localKeys.has("a") || localKeys.has("arrowleft")) mx -= 1;
    if (localKeys.has("d") || localKeys.has("arrowright")) mx += 1;
    if (localKeys.has("w") || localKeys.has("arrowup")) my -= 1;
    if (localKeys.has("s") || localKeys.has("arrowdown")) my += 1;
    const fire = localFireHeld || localKeys.has(" ") || localKeys.has("j");
    const dash = localKeys.has("shift");
    let aim = 0, aimActive = false;
    if (localPointerAim) {
      const t = match.tanks.find((x) => x.id === p.id);
      if (t) {
        aim = Math.atan2(localPointerAim.y - t.y, localPointerAim.x - t.x);
        aimActive = true;
      }
    }
    const seq = TankEngine._localSeq || { fire: 0, dash: 0 };
    if (dash && !TankEngine._dashHeld) seq.dash += 1;
    TankEngine._dashHeld = dash;
    TankEngine._localSeq = seq;
    TankEngine.setInput(match, p.id, { mx, my, aim, aimActive, fire, dash, fireSeq: seq.fire, dashSeq: seq.dash });
  }

  // ---------- canvas ----------
  function bindCanvas() {
    canvas = $("#arena");
    if (!canvas) { ctx = null; return; }
    ctx = canvas.getContext("2d");
    const rect = canvas.parentElement.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(180, Math.round(rect.height));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";

    canvas.onpointermove = (e) => {
      if (!match || !match.players.some((p) => p.local)) return;
      const r = canvas.getBoundingClientRect();
      localPointerAim = {
        x: ((e.clientX - r.left) / r.width) * TankEngine.W,
        y: ((e.clientY - r.top) / r.height) * TankEngine.H,
      };
    };
    canvas.onpointerdown = (e) => {
      if (!match || !match.players.some((p) => p.local)) return;
      localFireHeld = true;
      Sfx.unlock();
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointerup = canvas.onpointercancel = () => { localFireHeld = false; };
  }

  function drawWorld() {
    if (!ctx || !match || !match.arena) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.setTransform(w / TankEngine.W, 0, 0, h / TankEngine.H, 0, 0);
    TankRenderer.render(ctx, match, fx);
  }

  // ---------- events from sim ----------
  function handleEvents(events) {
    TankRenderer.ingestEvents(fx, events);
    for (const ev of events) {
      if (ev.type === "fire") Sfx.fire(ev.weapon);
      else if (ev.type === "ricochet") Sfx.ricochet();
      else if (ev.type === "crateHit") Sfx.crateHit();
      else if (ev.type === "crateBreak") Sfx.crateBreak();
      else if (ev.type === "hit") Sfx.hit();
      else if (ev.type === "shieldBreak") Sfx.shieldBreak();
      else if (ev.type === "kill" || ev.type === "megaBlast") Sfx.explosion();
      else if (ev.type === "dash") Sfx.dash();
      else if (ev.type === "pickup") Sfx.pickup();
      else if (ev.type === "countdown") Sfx.countdown(ev.sec);
      else if (ev.type === "go") { Sfx.go(); goFlash = 0.95; }
      else if (ev.type === "roundEnd") Sfx.roundWin();
      else if (ev.type === "matchEnd") Sfx.matchWin();
      else if (ev.type === "roundStart") TankRenderer.clearRoundFX(fx);

      if (ev.type === "hit" && ev.tankId) send(ev.tankId, { t: "fx", kind: "hit" });
      else if (ev.type === "kill") {
        if (ev.victimId) send(ev.victimId, { t: "fx", kind: "kill" });
        if (ev.attackerId && ev.attackerId !== ev.victimId) send(ev.attackerId, { t: "fx", kind: "killCam" });
      } else if (ev.type === "pickup" && ev.tankId) send(ev.tankId, { t: "fx", kind: "pickup" });
      else if (ev.type === "dash" && ev.tankId) send(ev.tankId, { t: "fx", kind: "dash" });
      else if (ev.type === "go") {
        for (const p of match.players) if (!p.bot && !p.local) send(p.id, { t: "fx", kind: "go" });
      } else if (ev.type === "respawn" && ev.tankId) send(ev.tankId, { t: "fx", kind: "respawn" });
      else if (ev.type === "shieldBreak" && ev.tankId) send(ev.tankId, { t: "fx", kind: "hit" });
    }
    if (events.some((e) => ["kill", "roundEnd", "matchEnd", "go", "roundStart", "respawn", "hit"].includes(e.type))) {
      pushHud();
      refreshHudDom();
    }
  }

  // ---------- rendering ----------
  function tankSvg(color, dark) {
    return `<svg class="tank-ico" viewBox="0 0 40 40" aria-hidden="true">
      <rect x="6" y="11" width="28" height="6" rx="2" fill="#0f172a"/>
      <rect x="6" y="23" width="28" height="6" rx="2" fill="#0f172a"/>
      <rect x="10" y="13" width="20" height="14" rx="3" fill="${dark}"/>
      <rect x="13" y="15" width="14" height="10" rx="2" fill="${color}"/>
      <rect x="24" y="18" width="12" height="4" rx="1.5" fill="${dark}"/>
      <circle cx="20" cy="20" r="5" fill="${color}"/>
    </svg>`;
  }

  function render() {
    const el = $("#screen");
    const phase = C.phase;
    const practicing = phase === "lobby" && match && match.practice && match.players.length;
    if (phase === "setup") el.className = "scr";
    else if (phase === "lobby" && !practicing) el.className = "scr";
    else if (match && match.phase === "matchEnd") el.className = "scr";
    else el.className = "scr arena-mode";

    if (phase === "setup") el.innerHTML = setupHtml();
    else if (practicing) el.innerHTML = practiceHtml();
    else if (phase === "lobby") el.innerHTML = lobbyHtml();
    else if (match && match.phase === "matchEnd") el.innerHTML = podiumHtml();
    else el.innerHTML = arenaHtml();

    if ((practicing || (phase !== "setup" && match && match.phase !== "matchEnd" && C.phase === "inMatch"))) bindCanvas();
    paintKeys();
    paintConn();
    refreshHudDom();
  }

  function setupHtml() {
    const maps = [{ id: "random", name: "Random rotation", tagline: "A different arena each round", theme: { floor: "#1e293b", accent: "#fb923c" } }].concat(TankMaps.MAPS);
    const keyOf = { dmtime: "dmTime", maxhp: "maxHp", liveshells: "liveShells" };
    const seg = (key, vals, lab) => {
      const prop = keyOf[key] || key;
      return `<div class="seg">${vals.map((v) => `<button data-${key}="${v}" class="${C[prop] === v ? "on" : ""}">${lab(v)}</button>`).join("")}</div>`;
    };
    const mapName = C.mapId === "random" ? "Random arenas" : TankMaps.getMap(C.mapId).name;
    const chips = [
      C.mode === "lts" ? "Last Tank Standing" : "Deathmatch",
      C.mode === "lts" ? C.rounds + " rounds" : (C.dmTime / 60) + " min",
      C.maxHp === 1 ? "1 hit" : C.maxHp + " HP",
      C.bounces === 0 ? "No bounces" : C.bounces + (C.bounces === 1 ? " bounce" : " bounces"),
      ({ fast: "Fast pace", normal: "Normal pace", slow: "Slow pace", crawl: "Crawl pace" }[C.bulletSpeed] || "Normal pace"),
      C.liveShells === 1 ? "1 live shell" : C.liveShells ? C.liveShells + " live shells" : "No shell cap",
      C.powerups ? "Power-ups on" : "Power-ups off",
      C.teams ? "Red vs Blue" : "Free for all",
      mapName,
    ];
    return `
      <div class="setup">
        <div class="setup-head">
          <div>
            <div class="logo">Tanks</div>
            <p class="sub">Set the match, then put the arena on this screen. Phones join as controllers.</p>
          </div>
          <div class="setup-chips">${chips.map((c) => `<span>${esc(c)}</span>`).join("")}</div>
        </div>
        <div class="setup-grid">
          <div class="card setup-rules">
            <h2>Game mode</h2>
            <div class="mode-cards">
              <button class="mode-card ${C.mode === "lts" ? "on" : ""}" data-mode="lts">
                <b>Last Tank Standing</b>
                <span>One life each round. Last tank, or last team, wins.</span>
              </button>
              <button class="mode-card ${C.mode === "deathmatch" ? "on" : ""}" data-mode="deathmatch">
                <b>Deathmatch</b>
                <span>Tanks respawn. Most kills when the clock hits zero.</span>
              </button>
            </div>
            <div class="opt-row">
              <div class="opt-lab">${C.mode === "lts" ? "Rounds" : "Match length"}</div>
              ${C.mode === "lts" ? seg("rounds", [3, 5, 7, 10], (v) => v) : seg("dmtime", [60, 120, 180], (v) => (v / 60) + " min")}
            </div>
            <div class="opt-row">
              <div class="opt-lab">Tank health</div>
              ${seg("maxhp", [1, 2, 3, 5], (v) => (v === 1 ? "1 hit" : v + " HP"))}
            </div>
            <div class="opt-row">
              <div class="opt-lab">Wall bounces</div>
              ${seg("bounces", [0, 1, 2], (v) => (v === 0 ? "None" : String(v)))}
            </div>
            <div class="opt-row">
              <div class="opt-lab">Pace</div>
              <div class="seg">
                <button data-speed="fast" class="${C.bulletSpeed === "fast" ? "on" : ""}">Fast</button>
                <button data-speed="normal" class="${C.bulletSpeed === "normal" ? "on" : ""}">Normal</button>
                <button data-speed="slow" class="${C.bulletSpeed === "slow" ? "on" : ""}">Slow</button>
                <button data-speed="crawl" class="${C.bulletSpeed === "crawl" ? "on" : ""}">Crawl</button>
              </div>
            </div>
            <div class="opt-row">
              <div class="opt-lab">Live shells</div>
              ${seg("liveshells", [1, 2, 3, 5, 0], (v) => (v === 0 ? "Off" : String(v)))}
            </div>
            <div class="opt-row">
              <div class="opt-lab">Power-ups</div>
              <div class="seg">
                <button data-powerups="1" class="${C.powerups ? "on" : ""}">On</button>
                <button data-powerups="0" class="${!C.powerups ? "on" : ""}">Off</button>
              </div>
            </div>
            <h2>Sides</h2>
            <div class="team-picks">
              <button class="team-pick ${!C.teams ? "on" : ""}" data-teams="0">
                <b>Free for all</b>
                <span>Every tank for itself. Colors mark each player.</span>
              </button>
              <button class="team-pick teams ${C.teams ? "on" : ""}" data-teams="1">
                <b>Red vs Blue</b>
                <span>Player colors stay unique. A red or blue ring marks the team.</span>
              </button>
            </div>
          </div>
          <div class="card setup-arenas">
            <h2>Arena</h2>
            <div class="map-grid">
              ${maps.map((m) => `<button class="map-btn ${m.id === "random" ? "wide" : ""} ${C.mapId === m.id ? "on" : ""}" data-map="${m.id}" style="--map:${m.theme.floor};--acc:${m.theme.accent}"><i></i><b>${esc(m.name)}</b><span>${esc(m.tagline)}</span></button>`).join("")}
            </div>
          </div>
        </div>
        <button class="btn open-cta" data-act="open">Open the lobby</button>
      </div>`;
  }

  function joinUrl() {
    return new URL("play.html?c=" + C.code, location.href).href;
  }

  function lobbyHtml() {
    const url = joinUrl();
    let qr = "";
    try { const q = qrcode(0, "M"); q.addData(url); q.make(); qr = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) { /* code only */ }
    const mapName = C.mapId === "random" ? "Random arenas" : TankMaps.getMap(C.mapId).name;
    const mode = C.mode === "lts" ? `Last Tank Standing · ${C.rounds} rounds` : `Deathmatch · ${C.dmTime / 60} min`;
    const teams = C.teams ? " · Teams" : "";
    return `
      <div class="bar"><div class="logo">Tanks</div><div class="sub">${esc(mode)}${teams} · ${esc(mapName)}</div></div>
      <div class="lobby-grid">
        <div class="join-box">
          <div class="qr">${qr}</div>
          <div class="room-code">${C.code}</div>
          <div class="join-url">${esc(url.replace(/^https?:\/\//, "").replace(/\?.*/, ""))}</div>
        </div>
        <div class="roster-col">
          <p class="sub" style="font-size:20px"><b>Scan the code</b> with your phone camera, or open the link and type the code.</p>
          <div class="pgrid ${C.teams ? "teams" : ""}" id="players">${rosterHtml()}</div>
          <p class="lobby-status" id="lobbyStatus">${lobbyStatusText()}</p>
          <div class="lobby-actions">
            <button class="btn good" data-act="start" ${!canStart() ? "disabled" : ""}>Start match</button>
            <button class="btn ghost" data-act="bot">Add bot</button>
            <button class="btn ghost" data-act="local">Play from TV</button>
            <button class="btn ghost" data-act="new">New game</button>
          </div>
        </div>
      </div>`;
  }

  function lobbyStatusText() {
    if (!match || match.players.length < 2) return "Need at least 2 tanks to start. Press B to add a bot.";
    const humans = match.players.filter((p) => !p.bot && !p.local);
    const ready = humans.filter((p) => p.ready).length;
    if (humans.length && ready < humans.length) return ready + " of " + humans.length + " phones ready. Practice while you wait.";
    return match.players.length + " tanks ready";
  }

  function practiceHtml() {
    const url = joinUrl();
    let qr = "";
    try { const q = qrcode(0, "M"); q.addData(url); q.make(); qr = q.createSvgTag({ cellSize: 3, margin: 1, scalable: true }); } catch (e) { /* code only */ }
    return `
      <div class="hud-bar">
        <div class="hud-left">
          <span class="badge">LOBBY PRACTICE</span>
          <span class="room-code mini">${C.code}</span>
        </div>
        <div class="hud-scores ${C.teams ? "teams" : ""}" id="players">${rosterHtml()}</div>
        <div class="hud-right">
          <button class="btn good" data-act="start" ${!canStart() ? "disabled" : ""}>Start match</button>
          <button class="icon-btn" data-act="bot">Bot</button>
          <button class="icon-btn" data-act="mute">${Sfx.isMuted() ? "Unmute" : "Mute"}</button>
          <button class="icon-btn" data-act="full">Fullscreen</button>
        </div>
      </div>
      <div class="stage-wrap">
        <div class="canvas-box">
          <canvas id="arena"></canvas>
          <div class="kill-feed" id="killFeed"></div>
          <div class="practice-join">
            <div class="qr tiny">${qr}</div>
            <div>
              <div class="room-code mini">${C.code}</div>
              <div class="sub" id="lobbyStatus">${lobbyStatusText()}</div>
            </div>
          </div>
        </div>
      </div>`;
  }

  function playerCard(p) {
    const teamClass = C.teams ? (p.team ? " team-blue" : " team-red") : "";
    return `
      <div class="pcard ${active(p) ? "" : "off"} ${p.ready ? "ready" : ""}${teamClass}" style="--c:${p.color}">
        ${tankSvg(p.color, p.dark)}
        <div class="pmeta">
          <div class="pname">${esc(p.name)}</div>
          <div class="ptag">${p.bot ? "Bot" : p.local ? "Keyboard / mouse" : active(p) ? (p.ready ? "Ready" : "Picking color") : "Away"}</div>
        </div>
        ${C.teams ? `<span class="team-badge ${p.team ? "blue" : "red"}">${p.team ? "Blue" : "Red"}</span>` : ""}
        ${C.teams ? `<button class="kick team" data-team="${esc(p.id)}" title="Switch team">⇄</button>` : ""}
        <button class="kick" data-kick="${esc(p.id)}" title="Remove">×</button>
      </div>`;
  }

  function rosterHtml() {
    if (!match || !match.players.length) return '<span class="sub">Waiting for tanks to roll in...</span>';
    if (!C.teams) return match.players.map(playerCard).join("");
    return [0, 1].map((team) => {
      const members = match.players.filter((p) => p.team === team);
      return `<div class="team-col ${team ? "blue" : "red"}"><h3>${team ? "Blue team" : "Red team"} · ${members.length}</h3>${members.map(playerCard).join("") || '<span class="sub">No tanks yet</span>'}</div>`;
    }).join("");
  }

  function rosterSig() {
    if (!match) return "";
    return C.teams + "|" + match.players.map((p) =>
      [p.id, p.name, p.color, p.dark, p.ready ? 1 : 0, p.team, p.bot ? 1 : 0, p.local ? 1 : 0, active(p) ? 1 : 0].join(":")
    ).join("|");
  }

  function paintRoster() {
    const box = $("#players");
    if (!box) return;
    const sig = rosterSig();
    if (box.dataset.sig === sig) return;
    box.dataset.sig = sig;
    box.innerHTML = rosterHtml();
  }

  function paintScores() {
    const scores = $("#hudScores");
    if (!scores || !match) return;
    const ranked = TankEngine.ranking(match);
    const pill = (p) => {
      const t = match.tanks.find((x) => x.id === p.id);
      const dead = match.mode === "lts" && t && !t.alive;
      return `<span class="score-pill ${dead ? "dead" : ""} ${match.teams ? (p.team ? "team-blue" : "team-red") : ""}" style="--c:${p.color}"><span class="dot"></span>${esc(p.name)} <span class="pts num">${p.score}</span></span>`;
    };
    const html = match.teams
      ? [0, 1].map((team) => {
        const members = ranked.filter((p) => p.team === team);
        const score = members.reduce((s, p) => s + p.score, 0);
        return `<div class="team-score ${team ? "blue" : "red"}"><b>${team ? "Blue" : "Red"} ${score}</b>${members.map(pill).join("")}</div>`;
      }).join("")
      : ranked.map(pill).join("");
    scores.classList.toggle("teams", !!match.teams);
    if (scores.dataset.sig === html) return;
    scores.dataset.sig = html;
    scores.innerHTML = html;
  }

  function arenaHtml() {
    return `
      <div class="hud-bar">
        <div class="hud-left" id="hudLeft"></div>
        <div class="hud-scores" id="hudScores"></div>
        <div class="hud-right">
          <button class="icon-btn" data-act="mute">${Sfx.isMuted() ? "Unmute" : "Mute"}</button>
          <button class="icon-btn" data-act="full">Fullscreen</button>
        </div>
      </div>
      <div class="stage-wrap">
        <div class="canvas-box">
          <canvas id="arena"></canvas>
          <div class="kill-feed" id="killFeed"></div>
          <div class="center-banner" id="centerBanner"></div>
          <div id="sudden" hidden class="sudden-pill">Sudden death</div>
        </div>
      </div>`;
  }

  function podiumHtml() {
    const ranked = TankEngine.ranking(match);
    const step = (p, n) => p ? `<div class="step p${n}" style="--c:${p.color}"><div class="medal">${n}</div><div class="name">${esc(p.name)}</div><div class="score num">${p.score}</div><div class="stats">${p.kills} kills · ${p.deaths} deaths</div></div>` : `<div></div>`;
    return `
      <div class="bar"><div class="logo">Champions</div><div class="sub">${C.mode === "lts" ? "Last Tank Standing" : "Deathmatch"}</div></div>
      <div class="podium-wrap">
        <div class="podium">${step(ranked[1], 2)}${step(ranked[0], 1)}${step(ranked[2], 3)}</div>
        <div class="rest-list">${ranked.slice(3).map((p, i) => `<span class="score-pill" style="--c:${p.color}"><span class="dot"></span>${i + 4}. ${esc(p.name)} <span class="pts">${p.score}</span></span>`).join("")}</div>
        <div class="lobby-actions">
          <button class="btn" data-act="again">Play again</button>
          <button class="btn ghost" data-act="new">New game</button>
        </div>
      </div>`;
  }

  function refreshHudDom() {
    if (!match || (C.phase !== "inMatch" && !(C.phase === "lobby" && match.practice)) || match.phase === "matchEnd") {
      if (C.phase === "lobby") paintRoster();
      const start = $('[data-act="start"]');
      if (start) start.disabled = !canStart();
      const st = $("#lobbyStatus");
      if (st) st.textContent = lobbyStatusText();
      return;
    }
    if (C.phase === "lobby" && match.practice) {
      paintRoster();
      const start = $('[data-act="start"]');
      if (start) start.disabled = !canStart();
      const st = $("#lobbyStatus");
      if (st) st.textContent = lobbyStatusText();
      paintKillFeed();
      return;
    }
    const left = $("#hudLeft");
    if (left) {
      let leftHtml;
      if (match.mode === "deathmatch") {
        const t = Math.ceil(match.dmRemaining);
        const m = Math.floor(t / 60);
        const s = String(t % 60).padStart(2, "0");
        leftHtml = `<span class="badge">DEATHMATCH</span> <span class="num" style="font-weight:900;font-size:22px">${m}:${s}</span>`;
      } else {
        leftHtml = `<span class="badge">ROUND ${match.round} / ${match.rounds}</span> <span class="sub" style="margin:0">${esc(match.arena.name)}</span>`;
      }
      if (left.dataset.sig !== leftHtml) {
        left.dataset.sig = leftHtml;
        left.innerHTML = leftHtml;
      }
    }
    paintScores();
    paintKillFeed();
    paintBanner();
    const sudden = $("#sudden");
    if (sudden) {
      const show = match.mode === "lts" && match.phase === "playing" && match.roundTime > TankEngine.SUDDEN_DEATH_START - 3;
      sudden.hidden = !show;
    }
  }

  function paintBanner() {
    const ban = $("#centerBanner");
    if (!ban || !match) return;
    let cls = "center-banner";
    let html = "";
    if (match.phase === "countdown") {
      const n = Math.max(1, Math.ceil(match.phaseTimer));
      const label = n > 2 ? "GET READY" : String(n);
      html = `<div class="round-sub">Round ${match.round} · ${esc(match.arena.name)}</div><div class="big-count">${label}</div>`;
    } else if (goFlash > 0) {
      html = `<div class="big-count go">GO!</div>`;
    } else if (match.phase === "roundEnd") {
      cls = "center-banner dim";
      const winner = match.roundWinnerId ? match.players.find((p) => p.id === match.roundWinnerId) : null;
      const teamName = winner ? (winner.team ? "Blue Team" : "Red Team") : "";
      const title = match.roundDraw ? "Draw!" : winner ? `${match.teams ? teamName : esc(winner.name)} takes the round` : "Round over";
      html = `<div class="round-title" style="color:${winner ? winner.color : "#f8fafc"}">${title}</div>
          <div class="round-sub">${TankEngine.ranking(match).map((p) => esc(p.name) + " " + p.score).join("  ·  ")}</div>`;
    }
    const sig = cls + "|" + html;
    if (ban.dataset.sig === sig) return;
    ban.dataset.sig = sig;
    ban.className = cls;
    ban.innerHTML = html;
  }

  function paintKillFeed() {
    const feed = $("#killFeed");
    if (!feed || !match) return;
    const FEED_HOLD = 2.4;
    const FEED_FADE = 1.1;
    const now = match.roundTime;
    const live = match.phase === "playing"
      ? match.killFeed.filter((k) => now - k.at < FEED_HOLD + FEED_FADE)
      : [];
    const sig = live.map((k) => k.at + ":" + k.text).join("|");
    if (feed.dataset.sig !== sig) {
      feed.dataset.sig = sig;
      feed.innerHTML = live.map((k) => `<div class="kf-item" data-at="${k.at}" style="--c:${k.killerColor}">${esc(k.text)}</div>`).join("");
    }
    for (const el of feed.children) {
      const age = now - Number(el.dataset.at);
      const fade = age <= FEED_HOLD ? 1 : Math.max(0, 1 - (age - FEED_HOLD) / FEED_FADE);
      el.style.opacity = String(0.22 + fade * 0.58);
    }
  }

  function paintKeys() {
    const el = $("#keys");
    if (!el) return;
    el.innerHTML = {
      setup: "F fullscreen · M mute",
      lobby: `B add bot · K keyboard player · F fullscreen · M mute · <a href="#" data-act="new">new game</a>`,
      inMatch: `F fullscreen · M mute · R <a href="#" data-act="restart">lobby</a>`,
    }[C.phase] || "";
    if (match && match.phase === "matchEnd") el.innerHTML = "F fullscreen · M mute";
  }

  // ---------- loop ----------
  function loop(now) {
    requestAnimationFrame(loop);
    if (!lastT) lastT = now;
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    const practicing = !!(match && C.phase === "lobby" && match.practice && match.phase === "playing");
    const inPlay = !!(match && C.phase === "inMatch" && match.phase !== "lobby");
    if (practicing || inPlay) {
      if (inPlay && match.phase !== lastPhase) {
        lastPhase = match.phase;
        if (match.phase === "matchEnd") {
          render();
          pushHud();
          return;
        }
        if (match.phase === "countdown") {
          TankRenderer.clearRoundFX(fx);
          render();
        }
      }
      if (inPlay && match.phase === "matchEnd") {
        return;
      }
      if (goFlash > 0) goFlash = Math.max(0, goFlash - dt);
      TankAI.updateBots(match, brains, dt);
      applyLocalInput();
      const events = TankEngine.step(match, dt);
      if (events.length) handleEvents(events);
      TankRenderer.stepFX(fx, match, dt);
      if (ctx && canvas && !canvas.isConnected) bindCanvas();
      drawWorld();
      if (now - lastHud > 1000 / 8) {
        lastHud = now;
        refreshHudDom();
        pushHud();
      }
    } else if (C.phase === "lobby" && now - lastHud > 500) {
      lastHud = now;
      paintRoster();
      const start = $('[data-act="start"]');
      if (start) start.disabled = !canStart();
    }
  }

  // ---------- events ----------
  document.addEventListener("click", (e) => {
    const kick = e.target.closest("[data-kick]");
    if (kick) { removePlayer(kick.dataset.kick); return; }
    const teamBtn = e.target.closest("[data-team]");
    if (teamBtn && match) {
      const p = match.players.find((x) => x.id === teamBtn.dataset.team);
      if (p) {
        TankEngine.setTeam(match, p.id, p.team ? 0 : 1);
        save();
        pushHud();
        render();
      }
      return;
    }
    const t = e.target.closest("button, a[data-act]");
    if (!t) return;
    if (t.tagName === "A") e.preventDefault();
    const d = t.dataset;
    if (d.mode) { C.mode = d.mode; save(); render(); }
    else if (d.rounds) { C.rounds = +d.rounds; save(); render(); }
    else if (d.dmTime || d.dmtime) { C.dmTime = +(d.dmTime || d.dmtime); save(); render(); }
    else if (d.maxHp || d.maxhp) { C.maxHp = +(d.maxHp || d.maxhp); save(); render(); }
    else if (d.bounces != null && t.closest(".seg")) { C.bounces = +d.bounces; save(); render(); }
    else if (d.speed) { C.bulletSpeed = d.speed; save(); render(); }
    else if (d.liveshells != null && t.closest(".seg")) { C.liveShells = +d.liveshells; save(); render(); }
    else if (d.powerups != null && t.closest(".seg")) { C.powerups = d.powerups === "1"; save(); render(); }
    else if (d.teams != null) { C.teams = d.teams === "1"; save(); render(); }
    else if (d.map) { C.mapId = d.map; save(); render(); }
    else if (d.act === "open") openLobby();
    else if (d.act === "start") startMatch();
    else if (d.act === "bot") addBot();
    else if (d.act === "local") addLocal();
    else if (d.act === "again") playAgain();
    else if (d.act === "restart") restartLobby();
    else if (d.act === "new") newGame();
    else if (d.act === "mute") { Sfx.toggleMute(); const b = $('[data-act="mute"]'); if (b) b.textContent = Sfx.isMuted() ? "Unmute" : "Mute"; }
    else if (d.act === "full") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
  });

  document.addEventListener("keydown", (e) => {
    if (/^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (match && match.players.some((p) => p.local) && (C.phase === "inMatch" || (C.phase === "lobby" && match.practice))) {
      localKeys.add(k);
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
    }
    if (e.repeat) return;
    if (k === "f") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    else if (k === "m") { const muted = Sfx.toggleMute(); const b = $('[data-act="mute"]'); if (b) b.textContent = muted ? "Unmute" : "Mute"; }
    else if (k === "b") addBot();
    else if (k === "k") addLocal();
    else if (k === "r" && C.phase === "inMatch") restartLobby();
    else if ((k === "enter") && C.phase === "lobby") startMatch();
    else if (k === " " && C.phase === "lobby") { e.preventDefault(); startMatch(); }
  });
  document.addEventListener("keyup", (e) => localKeys.delete(e.key.toLowerCase()));
  window.addEventListener("resize", () => { if ($("#arena")) bindCanvas(); });

  // ---------- boot ----------
  render();
  if (C.phase !== "setup") {
    ensureMatch();
    match.phase = "lobby";
    C.phase = "lobby";
    match.teams = !!C.teams;
    syncPractice();
    openRoom();
    render();
  }
  requestAnimationFrame(loop);
})();
