/* Closest Call - phone controller. Connects to the TV page over WebRTC (PeerJS). */
(() => {
  "use strict";
  const KEY = "cc.play.v1";
  const ID_PREFIX = "closestcall-";
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const app = $("#app");
  const top = $("#top");

  let saved = null; // { code, name, pid }
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* ignore */ }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { /* ignore */ } };

  let peer = null;
  let conn = null;
  let view = null;
  let status = "join"; // join | connecting | in
  let joinMsg = "";
  let lastMsg = 0;
  let retry = null;
  let local = { key: "", chips: [], locked: false, guess: null };

  const send = (m) => { if (conn && conn.open) { try { conn.send(m); } catch (e) { /* ignore */ } } };

  // ---------- connection ----------
  function connect(code, name) {
    saved = { code, name, pid: saved && saved.code === code ? saved.pid : null };
    persist();
    status = "connecting";
    joinMsg = "";
    view = null;
    render();
    start();
    try { navigator.wakeLock && navigator.wakeLock.request("screen").catch(() => {}); } catch (e) { /* optional */ }
  }

  function start() {
    clearTimeout(retry);
    if (!saved) return;
    if (!peer || peer.destroyed) {
      peer = new Peer();
      peer.on("open", dial);
      peer.on("disconnected", () => { try { peer.reconnect(); } catch (e) { /* ignore */ } });
      peer.on("error", (err) => {
        if (err.type === "peer-unavailable") {
          if (!view && !(saved && saved.pid)) {
            status = "join";
            joinMsg = "Can't find game " + saved.code + ". Check the code on the TV.";
            return void render();
          }
        }
        lost(err.type === "peer-unavailable" ? 3000 : 3500, true);
      });
    } else if (peer.open) dial();
    else peer.once("open", dial);
  }

  function dial() {
    if (conn) { try { conn.close(); } catch (e) { /* ignore */ } }
    const c = peer.connect(ID_PREFIX + saved.code, { reliable: true });
    conn = c;
    c.on("open", () => { lastMsg = Date.now(); c.send({ t: "hello", name: saved.name, pid: saved.pid }); });
    c.on("data", onData);
    c.on("close", () => { if (conn === c) lost(1500); });
    c.on("error", () => { if (conn === c) lost(2500); });
    setTimeout(() => { if (conn === c && !c.open) lost(1500); }, 12000);
  }

  function lost(delay, rebuild) {
    if (!saved) return;
    conn = null;
    if (rebuild && peer) { try { peer.destroy(); } catch (e) { /* ignore */ } peer = null; }
    if (status === "in") { status = "connecting"; paintTop(); banner(true); }
    clearTimeout(retry);
    retry = setTimeout(start, delay || 1500);
  }

  setInterval(() => {
    if (document.hidden || !saved) return;
    if (conn && conn.open) send({ t: "ping" });
    if (status === "in" && Date.now() - lastMsg > 20000) lost(500);
  }, 6000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && saved && status === "in" && Date.now() - lastMsg > 12000) lost(200);
  });

  function onData(m) {
    lastMsg = Date.now();
    if (!m || typeof m !== "object") return;
    if (m.t === "welcome") {
      saved.pid = m.pid;
      saved.name = m.name;
      persist();
      status = "in";
    } else if (m.t === "closed") {
      status = "join";
      joinMsg = m.why || "Could not join.";
      if (saved) { saved.pid = null; persist(); }
      view = null;
      render();
    } else if (m.t === "view") {
      status = "in";
      const key = m.phase + ":" + m.round;
      // Re-send local answers if the TV lost them (e.g. it was refreshed).
      if (key === local.key) {
        if (m.phase === "guess" && local.guess != null && m.guess == null) send({ t: "guess", v: local.guess });
        if (m.phase === "bet" && local.locked && !m.locked) send({ t: "bet", chips: local.chips, locked: true });
      }
      view = m;
      renderView();
    }
  }

  // ---------- rendering ----------
  function render() {
    paintTop();
    if (status === "join") return void (app.innerHTML = joinHtml());
    if (!view) return void (app.innerHTML = `<div class="card center"><p><span class="pulse"></span>Connecting to game <b>${esc(saved.code)}</b>...</p><p class="muted" style="margin-top:8px">Make sure you are online.</p></div>`);
    renderView();
  }

  function banner(on) {
    const el = $("#banner");
    if (el) el.hidden = !on;
  }

  function paintTop() {
    if (!view || status === "join") { top.innerHTML = ""; return; }
    const y = view.you;
    top.innerHTML = `<div class="me" style="--c:${y.color}"><i>${esc(y.name[0].toUpperCase())}</i><span>${esc(y.name)}</span></div><div class="sc">${y.score.toLocaleString("en-US")} pts</div>`;
  }

  function joinHtml() {
    const params = new URLSearchParams(location.search);
    const code = CC.cleanCode(params.get("c") || (saved && saved.code) || "");
    return `<div class="center" style="margin-top:6vh"><h1>Closest Call</h1><p class="muted">Guess. Bet. Win the round.</p></div>
      <form class="card" id="jf" style="display:flex;flex-direction:column;gap:14px" autocomplete="off">
        <div><label for="nm">Your name</label><input id="nm" maxlength="14" value="${esc((saved && saved.name) || "")}" placeholder="e.g. Grandma" /></div>
        <div><label for="cd">Game code</label><input id="cd" class="code" maxlength="4" value="${code}" placeholder="ABCD" autocapitalize="characters" autocorrect="off" spellcheck="false" /></div>
        <button class="btn" type="submit">Join game</button>
        <p class="msg center" id="jm">${esc(joinMsg)}</p>
      </form>`;
  }

  function topLine(v) {
    return `<div class="row"><div><span class="badge">ROUND ${v.round} OF ${v.total}</span> ${v.mult > 1 ? '<span class="badge dbl">DOUBLE</span>' : ""}</div><div class="timer" id="t"></div></div>`;
  }

  function renderView() {
    const v = view;
    paintTop();
    banner(false);
    const key = v.phase + ":" + v.round;
    const same = key === local.key;
    if (!same) local = { key, chips: v.chips || [], locked: !!v.locked, guess: v.guess == null ? null : v.guess };

    if (v.phase === "lobby") {
      app.innerHTML = `<div class="center" style="margin-top:6vh"><h1>You're in!</h1></div>
        <div class="card center"><p style="font-size:20px"><span class="pulse"></span>Waiting for the host to start...</p><p class="muted" style="margin-top:8px">${v.n} player${v.n === 1 ? "" : "s"} here</p></div>${bannerHtml()}`;
    } else if (v.phase === "guess") {
      if (!same) guessScreen(v);
      else guessPatch(v);
    } else if (v.phase === "bet") {
      betScreen(v, false);
    } else if (v.phase === "reveal") {
      revealScreen(v);
    } else if (v.phase === "final") {
      finalScreen(v);
    }
    tick();
  }

  const bannerHtml = () => `<div class="msg center" id="banner" hidden>Reconnecting...</div>`;

  // ----- guess -----
  function guessScreen(v) {
    app.innerHTML = `${topLine(v)}
      <h2>${esc(v.q.text)}</h2>
      <form class="card" id="gf" style="display:flex;flex-direction:column;gap:12px" autocomplete="off">
        <label for="gin">Your guess${v.q.year ? " (a year)" : ""}</label>
        <input id="gin" class="big" inputmode="${v.q.year ? "numeric" : "decimal"}" placeholder="?" value="${local.guess == null ? "" : esc(local.guess)}" />
        <button class="btn" id="gbtn" type="submit">${local.guess == null ? "Lock in guess" : "Update guess"}</button>
        <p class="msg center" id="gmsg"></p>
      </form>
      <p class="muted center">You don't have to be right. You'll get to bet on the best guess next.</p>${bannerHtml()}`;
    guessPatch(v);
  }

  function guessPatch(v) {
    const m = $("#gmsg");
    if (!m) return;
    if (local.guess != null) {
      m.className = "msg center ok";
      m.textContent = "Locked in: " + CC.fmt(local.guess, v.q) + ". Waiting for others...";
      const b = $("#gbtn");
      if (b) b.textContent = "Update guess";
    }
  }

  // ----- bet -----
  function betScreen(v, done) {
    const total = local.chips.length;
    const rows = v.slots.map((s, i) => {
      const mine = s.names.includes(v.you.name);
      const names = s.names.map((n) => (n === v.you.name ? n + " (you)" : n)).join(", ");
      const count = local.chips.filter((c) => c === i).length;
      const label = s.kind === "low" ? "All guesses too high" : CC.fmt(s.value, { year: v.q.year });
      return `<button class="slotb ${s.kind}${count ? " has" : ""}${mine ? " mine" : ""}${done && i === v.win ? " win" : ""}" data-i="${i}" ${local.locked || done ? "disabled" : ""}>
        <span class="od">${s.odds}:1</span><span class="v">${esc(label)}${names ? `<small>${esc(names)}</small>` : ""}</span>
        <span class="chips">${'<span class="chip"></span>'.repeat(count)}</span></button>`;
    }).join("");
    app.innerHTML = `${topLine(v)}
      <h2 style="font-size:18px" class="muted">${esc(v.q.text)}</h2>
      <p><b>Tap to place ${2} chips</b> on the guess you think is closest <b>without going over</b>.</p>
      <div class="slots">${rows}</div>
      <p class="center ${local.locked ? "ok" : "muted"}" id="bmsg">${local.locked ? "Locked in! Waiting for others..." : total + " of 2 chips placed"}</p>
      <div class="row" style="gap:10px">
        ${local.locked
          ? '<button class="btn ghost" id="unlock">Change my bets</button>'
          : `<button class="btn ghost" id="clear" style="flex:1" ${total ? "" : "disabled"}>Clear</button><button class="btn" id="lock" style="flex:2" ${total ? "" : "disabled"}>Lock in bets</button>`}
      </div>${bannerHtml()}`;
  }

  function sendBet(locked) {
    local.locked = locked && local.chips.length > 0;
    send({ t: "bet", chips: local.chips, locked: local.locked });
    betScreen(view, false);
    tick();
  }

  // ----- reveal / final -----
  function board(v) {
    return `<div class="lb">${v.board.map((r, i) => `<div class="r${r.name === v.you.name ? " me" : ""}"><span>${i + 1}</span><span class="n">${esc(r.name)}</span><span>${r.score.toLocaleString("en-US")}</span><span class="d">${r.delta > 0 ? "+" + r.delta.toLocaleString("en-US") : ""}</span></div>`).join("")}</div>`;
  }

  function revealScreen(v) {
    const w = v.slots[v.win];
    const who = w.kind === "low" ? "Every guess was too high!" : "Closest: " + CC.fmt(w.value, { year: v.q.year }) + (w.names.length ? " (" + w.names.join(", ") + ")" : "");
    betScreen(v, true);
    const slots = app.querySelector(".slots").outerHTML;
    app.innerHTML = `<div class="row"><span class="badge">ROUND ${v.round} OF ${v.total}</span>${v.mult > 1 ? '<span class="badge dbl">DOUBLE</span>' : ""}</div>
      <div class="center"><p class="muted">The answer</p><div class="answer">${CC.fmt(v.answer, { year: v.q.year })}</div><p style="margin-top:8px"><b>${esc(who)}</b></p></div>
      <div class="card center"><p class="muted">You earned</p><div class="gain">+${v.delta.toLocaleString("en-US")}</div></div>
      ${slots}${board(v)}<p class="muted center">Next question coming up...</p>`;
  }

  function finalScreen(v) {
    const r = v.you.rank;
    const ord = r + (["th", "st", "nd", "rd"][r % 10 > 3 || (r % 100 >= 11 && r % 100 <= 13) ? 0 : r % 10]);
    app.innerHTML = `<div class="center" style="margin-top:3vh"><p class="muted">Final result</p><h1>${r === 1 ? "You won!" : "You finished " + ord}</h1><p style="margin-top:6px">${v.you.score.toLocaleString("en-US")} points</p></div>
      ${board(v)}<p class="muted center">Thanks for playing! Merry Christmas.</p>`;
  }

  // ---------- timer ----------
  function tick() {
    const t = $("#t");
    if (!t) return;
    if (!view || !view.deadline) { t.textContent = ""; return; }
    const left = Math.max(0, Math.ceil((view.deadline - Date.now()) / 1000));
    t.textContent = left;
    t.classList.toggle("low", left <= 10);
  }
  setInterval(tick, 500);

  // ---------- events ----------
  app.addEventListener("submit", (e) => {
    e.preventDefault();
    if (e.target.id === "jf") {
      const name = $("#nm").value.trim();
      const code = CC.cleanCode($("#cd").value);
      if (!name) return void ($("#jm").textContent = "Please type your name.");
      if (code.length !== 4) return void ($("#jm").textContent = "The code is 4 letters.");
      connect(code, name);
    } else if (e.target.id === "gf") {
      const n = CC.parseNum($("#gin").value);
      if (Number.isNaN(n)) { const m = $("#gmsg"); m.className = "msg center"; m.textContent = "Type a number."; return; }
      local.guess = n;
      send({ t: "guess", v: n });
      $("#gin").blur();
      guessPatch(view);
    }
  });

  app.addEventListener("input", (e) => { if (e.target.id === "cd") e.target.value = CC.cleanCode(e.target.value); });

  app.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || !view || view.phase !== "bet") return;
    if (b.dataset.i != null && !local.locked) {
      local.chips = local.chips.concat(+b.dataset.i).slice(-2);
      sendBet(false);
    } else if (b.id === "clear") { local.chips = []; sendBet(false); }
    else if (b.id === "lock") sendBet(true);
    else if (b.id === "unlock") sendBet(false);
  });

  // ---------- boot ----------
  const urlCode = CC.cleanCode(new URLSearchParams(location.search).get("c") || "");
  if (saved && saved.pid && saved.code && (!urlCode || urlCode === saved.code)) connect(saved.code, saved.name);
  else render();
})();
