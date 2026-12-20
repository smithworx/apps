/* Hunch - TV host. This page is the game: phones connect to it over WebRTC (PeerJS). */
(() => {
  "use strict";
  const KEY = "cc.tv.v1";
  const ID_PREFIX = "smithworx-hunch-";
  const MAX_PLAYERS = 12;
  const STALE_MS = 25000; // a phone that has been silent this long is treated as away
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const PACKS = window.CC_PACKS;

  // ---------- state ----------
  function fresh() {
    return {
      v: 1, phase: "setup", code: CC.genCode(), packId: PACKS[0].id, rounds: 7, timer: 45, custom: "",
      players: [], nextId: 1, round: 0, questions: [], q: null, slots: [], win: 0, mult: 1, deadline: null, err: "",
    };
  }

  let S = load() || fresh();
  const conns = new Map(); // player id -> DataConnection
  const seen = new Map(); // player id -> last message time
  let peer = null;
  let net = "starting"; // starting | ok | down
  let auto = null;
  let resuming = S.phase !== "setup";
  let muted = false;
  let audio = null;

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.v === 1 && s.phase) return s;
    } catch (e) { /* ignore */ }
    return null;
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } };

  // ---------- sound ----------
  function tone(freq, at = 0, dur = 0.18, type = "triangle") {
    if (muted) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const t = audio.currentTime + at;
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(audio.destination);
      o.start(t);
      o.stop(t + dur + 0.05);
    } catch (e) { /* audio is optional */ }
  }
  const sfx = {
    join: () => { tone(660); tone(880, 0.1); },
    go: () => [523, 659, 784].forEach((f, i) => tone(f, i * 0.09)),
    lock: () => tone(440, 0, 0.1),
    reveal: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5 + i * 0.12, 0.25)),
    end: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.14, 0.3)),
  };

  // ---------- networking ----------
  function openRoom(tries = 0) {
    if (peer) { try { peer.destroy(); } catch (e) { /* ignore */ } }
    net = "starting";
    paintConn();
    peer = new Peer(ID_PREFIX + S.code);
    peer.on("open", () => { net = "ok"; resuming = false; paintConn(); });
    peer.on("connection", (c) => {
      c.on("data", (m) => onMsg(c, m));
      c.on("close", () => onClose(c));
      c.on("error", () => onClose(c));
    });
    peer.on("disconnected", () => { net = "down"; paintConn(); setTimeout(() => { try { peer.reconnect(); } catch (e) { /* ignore */ } }, 1500); });
    peer.on("error", (err) => {
      if (err.type === "unavailable-id") {
        // Resuming after a refresh: the old registration can linger a few seconds.
        if (resuming && tries < 6) return void setTimeout(() => openRoom(tries + 1), 2500);
        S.code = CC.genCode();
        save();
        render();
        return void openRoom(0);
      }
      net = "down";
      paintConn();
      setTimeout(() => openRoom(0), 5000);
    });
  }

  function paintConn() {
    const el = $("#conn");
    if (!el) return;
    el.className = "conn" + (net === "down" ? " bad" : "");
    el.textContent = S.phase === "setup" ? "" : net === "ok" ? "Room " + S.code + " online" : net === "down" ? "Offline - check the internet connection" : "Connecting...";
  }

  const send = (id, msg) => { const c = conns.get(id); if (c && c.open) { try { c.send(msg); } catch (e) { /* ignore */ } } };

  function pushAll() {
    for (const p of S.players) if (!p.bot) send(p.id, viewFor(p));
  }

  function viewFor(p) {
    const ranked = CC.ranking(S.players);
    const v = {
      t: "view", code: S.code, phase: S.phase, round: S.round + 1, total: S.rounds, mult: S.mult, deadline: S.deadline,
      you: { id: p.id, name: p.name, score: p.score, color: p.color, rank: ranked.indexOf(p) + 1 }, n: S.players.length,
    };
    if (["guess", "bet", "reveal"].includes(S.phase) && S.q) {
      v.q = { text: S.q.q, year: !!S.q.year };
      v.guess = p.guess;
    }
    if (S.phase === "bet" || S.phase === "reveal") {
      v.slots = S.slots.map((s) => ({ kind: s.kind, value: s.value, odds: s.odds, names: s.pids.map(nameOf) }));
      v.chips = p.chips;
      v.locked = p.locked;
    }
    if (S.phase === "reveal") { v.answer = S.q.a; v.win = S.win; v.delta = p.delta; }
    if (S.phase === "reveal" || S.phase === "final") v.board = ranked.map((x) => ({ name: x.name, score: x.score, delta: S.phase === "reveal" ? x.delta || 0 : 0, color: x.color }));
    return v;
  }

  function onMsg(c, m) {
    if (!m || typeof m !== "object") return;
    if (m.t === "hello") return void hello(c, m);
    const p = S.players.find((x) => x.id === c.pid);
    if (!p) return;
    seen.set(p.id, Date.now());
    if (m.t === "ping") return void send(p.id, { t: "pong" });
    if (m.t === "guess" && S.phase === "guess") {
      const n = CC.parseNum(m.v);
      if (Number.isNaN(n) || Math.abs(n) > 1e12) return;
      p.guess = n;
    } else if (m.t === "bet" && S.phase === "bet") {
      const chips = (Array.isArray(m.chips) ? m.chips : []).map(Number).filter((i) => Number.isInteger(i) && i >= 0 && i < S.slots.length).slice(0, CC.CHIPS);
      p.chips = chips;
      p.locked = !!m.locked && chips.length > 0;
    } else return;
    if (m.t === "bet" && p.locked) sfx.lock();
    changed();
  }

  function hello(c, m) {
    let p = m.pid && S.players.find((x) => x.id === m.pid && !x.bot);
    if (!p) {
      if (S.phase === "setup" || S.phase === "final") return void c.send({ t: "closed", why: S.phase === "final" ? "This game is over." : "This game is not open yet." });
      if (S.players.length >= MAX_PLAYERS) return void c.send({ t: "closed", why: "This game is full." });
      let name = String(m.name || "").trim().slice(0, 14) || "Player " + S.nextId;
      const base = name;
      for (let k = 2; S.players.some((x) => x.name.toLowerCase() === name.toLowerCase()); k++) name = base + " " + k;
      p = newPlayer(name);
      sfx.join();
    }
    const old = conns.get(p.id);
    if (old && old !== c) { try { old.close(); } catch (e) { /* ignore */ } }
    c.pid = p.id;
    conns.set(p.id, c);
    seen.set(p.id, Date.now());
    send(p.id, { t: "welcome", pid: p.id, name: p.name, code: S.code });
    changed();
  }

  function onClose(c) {
    if (c.pid && conns.get(c.pid) === c) conns.delete(c.pid);
    updateLive();
  }

  // ---------- players ----------
  function newPlayer(name, bot) {
    const id = "p" + S.nextId++;
    const p = { id, name, score: 0, guess: null, chips: [], locked: false, delta: 0, bot: !!bot, color: `hsl(${Math.round((S.nextId * 137.5) % 360)} 65% 48%)` };
    S.players.push(p);
    return p;
  }
  const nameOf = (id) => (S.players.find((p) => p.id === id) || { name: "?" }).name;
  const active = (p) => p.bot || (conns.has(p.id) && Date.now() - (seen.get(p.id) || 0) < STALE_MS);

  const BOT_NAMES = ["Rudolph", "Frosty", "Buddy", "Cindy Lou", "Clarice", "Tiny Tim", "Grinch", "Jack"];
  function addBot() {
    if (S.phase === "setup" || S.players.length >= MAX_PLAYERS) return;
    const used = new Set(S.players.map((p) => p.name));
    const name = BOT_NAMES.find((n) => !used.has(n)) || "Bot " + S.nextId;
    const p = newPlayer(name, true);
    sfx.join();
    botAct(p);
    changed();
  }

  function botAct(p) {
    const ph = S.phase;
    const rd = S.round;
    if (ph === "guess") {
      setTimeout(() => {
        if (S.phase !== "guess" || S.round !== rd || p.guess != null) return;
        const a = S.q.a;
        p.guess = S.q.year ? Math.round(a + (Math.random() - 0.6) * 70) : Math.max(0, Math.round(a * (0.35 + Math.random() * 1.5)));
        changed();
      }, 800 + Math.random() * 3500);
    } else if (ph === "bet") {
      setTimeout(() => {
        if (S.phase !== "bet" || S.round !== rd) return;
        const pick = () => Math.floor(Math.random() * S.slots.length);
        p.chips = [pick(), pick()];
        p.locked = true;
        changed();
      }, 800 + Math.random() * 3000);
    }
  }

  // ---------- game flow ----------
  function chosenQuestions() {
    if (S.packId === "custom") return CC.parseCustom(S.custom).questions;
    if (S.packId === "mix") {
      const seenQ = new Set();
      return PACKS.flatMap((p) => p.questions).filter((q) => !seenQ.has(q.q) && seenQ.add(q.q));
    }
    return (PACKS.find((p) => p.id === S.packId) || PACKS[0]).questions;
  }

  function openLobby() {
    const qs = chosenQuestions();
    if (S.packId === "custom") {
      const { errors } = CC.parseCustom(S.custom);
      if (errors.length) return fail(errors[0]);
      if (qs.length < 3) return fail("Add at least 3 questions (one per line: question | answer).");
    }
    S.err = "";
    S.phase = "lobby";
    sfx.go();
    openRoom();
    commit();
  }
  const fail = (msg) => { S.err = msg; render(); };

  function startGame() {
    const qs = CC.shuffle(chosenQuestions());
    S.rounds = Math.min(S.rounds, qs.length);
    S.questions = qs.slice(0, S.rounds);
    S.round = 0;
    S.players.forEach((p) => (p.score = 0));
    startRound();
  }

  function startRound() {
    S.q = S.questions[S.round];
    S.mult = CC.multiplier(S.round, S.rounds);
    S.players.forEach((p) => { p.guess = null; p.chips = []; p.locked = false; p.delta = 0; });
    S.slots = [];
    S.phase = "guess";
    setDeadline(S.timer);
    S.players.filter((p) => p.bot).forEach(botAct);
    sfx.go();
  }

  function toBet() {
    const guesses = S.players.filter((p) => p.guess != null).map((p) => ({ pid: p.id, value: p.guess }));
    S.slots = CC.buildSlots(guesses);
    S.phase = "bet";
    setDeadline(S.timer ? Math.max(20, Math.round(S.timer * 0.7)) : 0);
    S.players.filter((p) => p.bot).forEach(botAct);
    sfx.go();
  }

  function toReveal() {
    S.win = CC.winningSlot(S.slots, S.q.a);
    const bets = {};
    S.players.forEach((p) => (bets[p.id] = p.chips));
    const out = CC.scoreRound(S.slots, bets, S.win, S.mult);
    S.players.forEach((p) => { p.delta = out[p.id] || 0; p.score += p.delta; });
    S.phase = "reveal";
    S.deadline = null;
    sfx.reveal();
  }

  function advance() {
    clearTimeout(auto);
    auto = null;
    if (S.phase === "lobby") { if (S.players.length < 2) return; startGame(); }
    else if (S.phase === "guess") toBet();
    else if (S.phase === "bet") toReveal();
    else if (S.phase === "reveal") {
      if (S.round + 1 >= S.rounds) { S.phase = "final"; S.deadline = null; sfx.end(); }
      else { S.round++; startRound(); }
    } else return;
    commit();
  }

  function playAgain() {
    clearTimeout(auto);
    auto = null;
    S.deadline = null;
    S.slots = [];
    S.players.forEach((p) => { p.score = 0; p.guess = null; p.chips = []; p.locked = false; p.delta = 0; });
    S.phase = "lobby";
    S.round = 0;
    S.q = null;
    commit();
  }

  // Mid-game bail-out: same players and room, scores reset, back to the lobby.
  function restart() {
    if (!["guess", "bet", "reveal"].includes(S.phase)) return;
    if (!confirm("Restart the game? Scores reset and everyone goes back to the lobby.")) return;
    playAgain();
  }

  function newGame() {
    if (!confirm("End this game and start over?")) return;
    try { peer && peer.destroy(); } catch (e) { /* ignore */ }
    conns.clear();
    S = fresh();
    resuming = false;
    commit();
  }

  function setDeadline(sec) { S.deadline = sec ? Date.now() + sec * 1000 : null; }

  // When everyone has answered, move on after a beat.
  function checkAuto() {
    if (auto || (S.phase !== "guess" && S.phase !== "bet")) return;
    const act = S.players.filter(active);
    if (!act.length) return;
    const done = S.phase === "guess" ? act.every((p) => p.guess != null) : act.every((p) => p.locked);
    if (!done) return;
    const tag = S.phase + S.round;
    auto = setTimeout(() => { auto = null; if (S.phase + S.round === tag) advance(); }, 1000);
  }

  // ---------- rendering ----------
  function commit() { save(); render(); pushAll(); checkAuto(); }
  function changed() { save(); updateLive(); pushAll(); checkAuto(); }

  const popped = new Set(); // only animate a chip the first time it appears
  function pill(p, mark) {
    const cls = ["pchip"];
    if (!popped.has(p.id)) cls.push("new");
    popped.add(p.id);
    if (!active(p)) cls.push("off");
    if (mark === "wait") cls.push("wait");
    return `<div class="${cls.join(" ")}" style="--c:${p.color}"><i>${esc(p.name[0].toUpperCase())}</i>${esc(p.name)}${mark === "ok" ? ' <span class="mark">&#10003;</span>' : ""}</div>`;
  }

  function render() {
    const el = $("#screen");
    el.innerHTML = ({ setup: setupHtml, lobby: lobbyHtml, guess: guessHtml, bet: betHtml, reveal: revealHtml, final: finalHtml }[S.phase] || setupHtml)();
    updateLive();
    paintConn();
  }

  function setupHtml() {
    const packs = [...PACKS.map((p) => ({ id: p.id, t: p.title, s: p.blurb + " \u00b7 " + p.questions.length })),
      { id: "mix", t: "Everything mixed", s: "A bit of every pack" },
      { id: "custom", t: "Our family", s: "Write your own questions" }];
    const seg = (key, vals, labeler) => `<div class="seg">${vals.map((v) => `<button data-${key}="${v}" class="${S[key] === v ? "on" : ""}">${labeler(v)}</button>`).join("")}</div>`;
    return `
      <div><div class="logo">Hunch</div><p class="sub">Guess a number. Bet on the closest guess. No expert required.</p></div>
      <div class="setup">
        <div>
          <h2>Pick a question pack</h2>
          <div class="packs">${packs.map((p) => `<button class="pack ${S.packId === p.id ? "on" : ""}" data-pack="${p.id}"><b>${esc(p.t)}</b><span>${esc(p.s)}</span></button>`).join("")}</div>
          ${S.packId === "custom" ? `<div style="margin-top:calc(var(--u)*1.2)"><textarea id="custom" placeholder="How old is Grandpa? | 78&#10;How many cousins are here? | 14">${esc(S.custom)}</textarea><p class="hint">One per line: question | answer (a number)</p></div>` : ""}
          ${S.err ? `<p class="err">${esc(S.err)}</p>` : ""}
        </div>
        <div>
          <h2>Rounds</h2>${seg("rounds", [5, 7, 10], (v) => v)}
          <h2>Time to answer</h2>${seg("timer", [0, 30, 45, 60], (v) => (v ? v + "s" : "No timer"))}
          <button class="btn" data-act="open" style="width:100%;margin-top:calc(var(--u)*1)">Open the lobby</button>
          <p class="hint" style="margin-top:calc(var(--u)*1.2)">Needs the internet on this screen and on the phones. Last two rounds score double.</p>
        </div>
      </div>`;
  }

  function joinUrl() {
    return new URL("play.html?c=" + S.code, location.href).href;
  }

  function lobbyHtml() {
    const url = joinUrl();
    let qr = "";
    try { const q = qrcode(0, "M"); q.addData(url); q.make(); qr = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) { /* show code only */ }
    const pack = S.packId === "custom" ? "Our family" : S.packId === "mix" ? "Everything mixed" : PACKS.find((p) => p.id === S.packId).title;
    return `
      <div class="bar"><div class="logo">Hunch</div><div class="sub">${S.rounds} rounds &middot; ${esc(pack)}</div></div>
      <div class="lobby">
        <div class="join"><div class="qr">${qr}</div><div class="code">${S.code}</div><div class="url">${esc(url.replace(/^https?:\/\//, "").replace(/\?.*/, ""))}</div></div>
        <div style="display:flex;flex-direction:column;gap:calc(var(--u)*1.6)">
          <p class="sub" style="font-size:calc(var(--u)*2.2)"><b>Scan the code</b> with your phone camera, or open the link and type the code.</p>
          <div class="pgrid" id="players"></div>
          <p class="status" id="status"></p>
        </div>
      </div>`;
  }

  function head() {
    const dbl = S.mult > 1 ? `<span class="badge dbl">DOUBLE POINTS</span>` : "";
    return `<div class="rhead"><div><span class="badge">ROUND ${S.round + 1} OF ${S.rounds}</span> ${dbl}</div><div class="timer num" id="timer"></div></div>`;
  }

  function guessHtml() {
    return `${head()}
      <div class="stage"><div class="question">${esc(S.q.q)}</div>
      <p class="sub" style="font-size:calc(var(--u)*2)">Type your best guess on your phone${S.q.year ? " (a year)" : ""}. You don't have to know it!</p></div>
      <div class="pgrid" id="players"></div><p class="status" id="status"></p>`;
  }

  function slotsHtml(reveal) {
    const dots = (i) => S.players.flatMap((p) => p.chips.filter((c) => c === i).map(() => p))
      .map((p, k) => `<span class="dot" style="background:${p.color};--d:${k}" title="${esc(p.name)}">${esc(p.name[0].toUpperCase())}</span>`).join("");
    return `<div class="board${reveal ? " reveal" : ""}" style="--n:${S.slots.length}">${S.slots.map((s, i) => `
      <div class="slot ${s.kind}${reveal && i === S.win ? " win" : ""}" style="--k:${i};--len:${s.kind === "low" ? 4 : CC.fmt(s.value, S.q).length}">
        <span class="odds">${s.odds}:1</span>
        ${s.kind === "low" ? '<div class="sv small">All guesses<br>too high</div>' : `<div class="sv num">${CC.fmt(s.value, S.q)}</div>`}
        <div class="names">${s.pids.map((id) => `<span class="nm">${esc(nameOf(id))}</span>`).join("")}</div>
        ${reveal ? `<div class="dots">${dots(i)}</div>` : ""}
      </div>`).join("")}</div>`;
  }

  function betHtml() {
    return `${head()}
      <div class="question sm">${esc(S.q.q)}</div>
      <div class="stage">${slotsHtml(false)}
      <p class="sub" style="font-size:calc(var(--u)*2.1);text-align:center">Place your <b>${CC.CHIPS} chips</b> on the guess you think is <b>closest without going over</b>.</p></div>
      <div class="pgrid" id="players"></div><p class="status" id="status"></p>`;
  }

  function revealHtml() {
    const ranked = CC.ranking(S.players);
    return `<div class="rhead"><div><span class="badge">ROUND ${S.round + 1} OF ${S.rounds}</span> ${S.mult > 1 ? '<span class="badge dbl">DOUBLE POINTS</span>' : ""}</div></div>
      <div class="question sm">${esc(S.q.q)}</div>
      <div class="answer"><span class="lbl">The answer is</span><span class="val num">${CC.fmt(S.q.a, S.q)}</span></div>
      <div class="stage" style="justify-content:flex-start">${slotsHtml(true)}</div>
      <div class="lead">${ranked.map((p, i) => `<div class="row" style="--k:${i}"><span class="rk">${i + 1}</span><span>${esc(p.name)}</span><span class="pts num">${p.score.toLocaleString("en-US")}</span>${p.delta ? `<span class="gain num">+${p.delta.toLocaleString("en-US")}</span>` : ""}</div>`).join("")}</div>`;
  }

  function finalHtml() {
    const r = CC.ranking(S.players);
    const step = (p, n) => p ? `<div class="step p${n}"><div class="medal">${n}</div><div class="n">${esc(p.name)}</div><div class="s num">${p.score.toLocaleString("en-US")}</div></div>` : "";
    return `<div class="bar"><div class="logo">Final scores</div></div>
      <div class="podium">${step(r[1], 2)}${step(r[0], 1)}${step(r[2], 3)}</div>
      <div class="lead">${r.slice(3).map((p, i) => `<div class="row" style="--k:${i}"><span class="rk">${i + 4}</span><span>${esc(p.name)}</span><span class="pts num">${p.score.toLocaleString("en-US")}</span></div>`).join("")}</div>
      <div class="bar" style="justify-content:center;gap:calc(var(--u)*2)"><button class="btn" data-act="again">Play again</button><button class="btn ghost" data-act="new">New game</button></div>`;
  }

  function updateLive() {
    const box = $("#players");
    const ph = S.phase;
    if (box) {
      box.innerHTML = S.players.map((p) => pill(p, ph === "guess" ? (p.guess != null ? "ok" : "wait") : ph === "bet" ? (p.locked ? "ok" : "wait") : "")).join("") || '<span class="sub">Waiting for players to join...</span>';
    }
    const st = $("#status");
    if (st) {
      const act = S.players.filter(active);
      if (ph === "lobby") st.textContent = S.players.length < 2 ? "Need at least 2 players to start" : S.players.length + " players ready - press Start when everyone is in";
      else if (ph === "guess") st.textContent = S.players.filter((p) => p.guess != null).length + " of " + S.players.length + " have guessed";
      else if (ph === "bet") st.textContent = S.players.filter((p) => p.locked).length + " of " + act.length + " have locked in their bets";
    }
    const b = $("#next");
    const label = { lobby: "Start game", guess: "Close guesses", bet: "Lock bets", reveal: S.round + 1 >= S.rounds ? "Final scores" : "Next question" }[ph];
    b.hidden = !label;
    if (label) { b.textContent = label + "  \u25B8"; b.disabled = ph === "lobby" && S.players.length < 2; }
    paintConn();
    paintKeys();
    tick();
  }

  function paintKeys() {
    const el = $("#keys");
    if (!el) return;
    const link = (act, label) => `<a href="#" data-act="${act}">${label}</a>`;
    el.innerHTML = {
      lobby: `B add practice player &middot; F fullscreen &middot; M mute &middot; ${link("new", "start over")}`,
      guess: `F fullscreen &middot; M mute &middot; R ${link("restart", "restart game")}`,
      bet: `F fullscreen &middot; M mute &middot; R ${link("restart", "restart game")}`,
      reveal: `F fullscreen &middot; M mute &middot; R ${link("restart", "restart game")}`,
      final: "F fullscreen &middot; M mute",
    }[S.phase] || "";
  }

  function tick() {
    const t = $("#timer");
    if (!t || !S.deadline) { if (t) t.textContent = ""; return; }
    const left = Math.max(0, Math.ceil((S.deadline - Date.now()) / 1000));
    t.textContent = left;
    t.classList.toggle("low", left <= 10);
    if (left <= 0 && !auto) { advance(); }
  }
  setInterval(() => { if (S.deadline) tick(); if (S.phase !== "setup") updateLiveSoft(); }, 500);
  // Refresh "away" dimming without re-running the whole screen.
  let lastAct = "";
  function updateLiveSoft() {
    const sig = S.players.map((p) => (active(p) ? 1 : 0)).join("");
    if (sig !== lastAct) { lastAct = sig; updateLive(); checkAuto(); }
  }

  // ---------- events ----------
  document.addEventListener("click", (e) => {
    const t = e.target.closest("button, a[data-act]");
    if (!t) return;
    if (t.tagName === "A") e.preventDefault();
    if (t.id === "next") return void advance();
    const d = t.dataset;
    if (d.pack) { S.packId = d.pack; S.err = ""; save(); render(); }
    else if (d.rounds) { S.rounds = +d.rounds; save(); render(); }
    else if (d.timer != null && t.closest(".seg")) { S.timer = +d.timer; save(); render(); }
    else if (d.act === "open") openLobby();
    else if (d.act === "again") playAgain();
    else if (d.act === "restart") restart();
    else if (d.act === "new") newGame();
  });
  document.addEventListener("input", (e) => { if (e.target.id === "custom") { S.custom = e.target.value; save(); } });
  document.addEventListener("keydown", (e) => {
    if (/^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (e.target.tagName === "BUTTON" && (k === " " || k === "enter")) return; // let the focused button handle it
    if (k === " " || k === "enter" || k === "arrowright") { e.preventDefault(); advance(); }
    else if (k === "f") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    else if (k === "m") muted = !muted;
    else if (k === "b") addBot();
    else if (k === "r") restart();
  });

  // ---------- boot ----------
  if (S.deadline && S.deadline < Date.now() + 15000) S.deadline = Date.now() + 15000; // refreshed mid-round: give a fair window
  render();
  if (S.phase !== "setup") openRoom();
})();
