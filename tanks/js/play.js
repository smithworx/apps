/* Tanks - phone controller. Dual virtual joysticks + Fire / Dash. */
(() => {
  "use strict";
  const KEY = "tanks.play.v1";
  const ID_PREFIX = "smithworx-tanks-";
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* ignore */ }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { /* ignore */ } };

  let peer = null;
  let conn = null;
  let view = null;
  let status = "join";
  let joinMsg = "";
  let lastMsg = 0;
  let retry = null;

  const input = { mx: 0, my: 0, aim: 0, aimActive: false, fire: false, fireSeq: 0, dash: false, dashSeq: 0 };
  let firing = false;

  const send = (m) => { if (conn && conn.open) { try { conn.send(m); } catch (e) { /* ignore */ } } };
  const sendInput = () => send({ t: "input", ...input });

  function connect(code, name) {
    saved = { code, name, pid: saved && saved.code === code ? saved.pid : null };
    persist();
    status = "connecting";
    joinMsg = "";
    view = null;
    document.body.classList.remove("playing");
    render();
    start();
    try { navigator.wakeLock && navigator.wakeLock.request("screen").catch(() => {}); } catch (e) { /* optional */ }
    try { screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape").catch(() => {}); } catch (e) { /* optional */ }
  }

  function start() {
    clearTimeout(retry);
    if (!saved) return;
    if (!peer || peer.destroyed) {
      peer = new Peer();
      peer.on("open", dial);
      peer.on("disconnected", () => { try { peer.reconnect(); } catch (e) { /* ignore */ } });
      peer.on("error", (err) => {
        if (err.type === "peer-unavailable" && !view && !(saved && saved.pid)) {
          status = "join";
          joinMsg = "Can't find game " + saved.code + ". Check the code on the TV.";
          return void render();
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
    c.on("close", () => { if (conn === c) lost(1200); });
    c.on("error", () => { if (conn === c) lost(2000); });
    setTimeout(() => { if (conn === c && !c.open) lost(1500); }, 12000);
  }

  function lost(delay, rebuild) {
    if (!saved) return;
    conn = null;
    if (rebuild && peer) { try { peer.destroy(); } catch (e) { /* ignore */ } peer = null; }
    if (status === "in") status = "connecting";
    banner(true);
    clearTimeout(retry);
    retry = setTimeout(start, delay || 1500);
  }

  setInterval(() => {
    if (document.hidden || !saved) return;
    if (conn && conn.open) send({ t: "ping" });
    if (status === "in" && Date.now() - lastMsg > 18000) lost(400);
  }, 5000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && saved && status === "in" && Date.now() - lastMsg > 10000) lost(200);
  });

  // 20 Hz input stream while connected
  setInterval(() => {
    if (status === "in" && conn && conn.open && document.body.classList.contains("playing")) sendInput();
  }, 50);

  function onData(m) {
    lastMsg = Date.now();
    if (!m || typeof m !== "object") return;
    if (m.t === "welcome") {
      saved.pid = m.pid;
      saved.name = m.name;
      persist();
      status = "in";
      banner(false);
    } else if (m.t === "closed") {
      status = "join";
      joinMsg = m.why || "Could not join.";
      if (saved) { saved.pid = null; persist(); }
      view = null;
      document.body.classList.remove("playing");
      render();
    } else if (m.t === "state") {
      status = "in";
      view = m;
      banner(false);
      renderView();
    } else if (m.t === "pong") {
      /* keep-alive */
    }
  }

  function banner(on) {
    const el = $("#banner");
    if (el) el.hidden = !on;
  }

  function render() {
    const app = $("#app");
    document.body.classList.remove("playing");
    if (status === "join") app.innerHTML = joinHtml();
    else if (!view) app.innerHTML = `<div class="screen"><div class="phone-card center"><p><span class="pulse"></span>Connecting to game <b>${esc(saved.code)}</b>...</p><p class="muted">Make sure you are online.</p></div></div>`;
    else renderView();
  }

  function joinHtml() {
    const params = new URLSearchParams(location.search);
    const code = TankEngine.cleanCode(params.get("c") || (saved && saved.code) || "");
    return `<div class="screen">
      <div class="phone-hero"><h1>Tanks</h1><p class="muted">Drive. Aim. Fire.</p></div>
      <form class="phone-card" id="jf" autocomplete="off">
        <div><label for="nm">Your name</label><input id="nm" maxlength="14" value="${esc((saved && saved.name) || "")}" placeholder="e.g. Captain" /></div>
        <div><label for="cd">Game code</label><input id="cd" class="code" maxlength="4" value="${code}" placeholder="ABCD" autocapitalize="characters" autocorrect="off" spellcheck="false" /></div>
        <button class="btn wide" type="submit">Join battle</button>
        <p class="msg" id="jm">${esc(joinMsg)}</p>
      </form>
    </div>`;
  }

  function renderView() {
    const v = view;
    const app = $("#app");
    const playing = !v.lobby && ["countdown", "playing", "roundEnd"].includes(v.phase);
    document.body.classList.toggle("playing", playing && status === "in");

    if (v.you && v.you.color) {
      document.documentElement.style.setProperty("--c", v.you.color);
      const dot = $("#meDot");
      if (dot) { dot.style.setProperty("--c", v.you.color); dot.style.background = v.you.color; }
      const nm = $("#meName");
      if (nm) nm.textContent = v.you.name;
    }

    if (playing) {
      paintHud(v);
      overlay(v);
      return;
    }

    document.body.classList.remove("playing");
    if (v.phase === "lobby" || v.lobby) {
      app.innerHTML = `<div class="screen">
        <div class="you-banner" style="--c:${v.you.color}"><div class="muted">You're in</div><div class="nm">${esc(v.you.name)}</div></div>
        <div class="phone-card center"><p style="font-size:20px"><span class="pulse"></span>Waiting for the host to start...</p>
        <p class="muted">${v.n} tank${v.n === 1 ? "" : "s"} in the lobby</p>
        <p class="muted">Turn your phone sideways for the controls.</p></div>
      </div>`;
    } else if (v.phase === "matchEnd") {
      const y = v.you;
      app.innerHTML = `<div class="screen">
        <div class="phone-hero"><h1>${y.rank === 1 ? "Victory!" : "Good fight"}</h1>
        <p>You finished #${y.rank} of ${y.total} · ${y.score} pts · ${y.kills} kills</p></div>
        <div class="phone-card">${(v.board || []).map((r, i) => `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(148,163,184,.15);color:${r.color}"><b>${i + 1}. ${esc(r.name)}</b><span>${r.score}</span></div>`).join("")}</div>
        <p class="muted center">Waiting for the next match on the TV...</p>
      </div>`;
    } else {
      app.innerHTML = `<div class="screen"><div class="phone-card center"><p class="muted">Get ready...</p></div></div>`;
    }
  }

  function paintHud(v) {
    const y = v.you;
    const hp = $("#hpPips");
    if (hp) {
      hp.innerHTML = Array.from({ length: y.maxHp }, (_, i) => `<span class="${i < y.hp ? "" : "empty"}" style="--c:${y.color}"></span>`).join("");
    }
    const ammo = $("#ammoPips");
    if (ammo) {
      ammo.innerHTML = Array.from({ length: y.maxAmmo }, (_, i) => `<span class="${i < y.ammo ? "" : "empty"}"></span>`).join("");
    }
    const st = $("#ctrlStatus");
    if (st) {
      if (!y.alive && y.respawn) st.textContent = "Respawn " + y.respawn;
      else if (!y.alive) st.textContent = "Destroyed";
      else if (y.shield) st.textContent = "SHIELD";
      else if (y.weapon) st.textContent = y.weapon.toUpperCase() + " ×" + y.weaponAmmo;
      else if (y.speed) st.textContent = "BOOST";
      else st.textContent = v.mode === "deathmatch" ? (v.dmRemaining + "s") : ("R" + v.round);
    }
    const dash = $("#dashBtn");
    if (dash) {
      dash.classList.toggle("cooldown", y.dashPct < 0.99);
      const cd = $("#dashCd");
      if (cd) cd.style.setProperty("--p", Math.round((1 - y.dashPct) * 100) + "%");
    }
  }

  function overlay(v) {
    document.querySelectorAll(".overlay-msg").forEach((n) => n.remove());
    let html = "";
    if (v.phase === "countdown") html = `<div class="box"><h2>Get ready</h2><p>Round ${v.round} · ${esc(v.mapName)}</p></div>`;
    else if (v.phase === "roundEnd") html = `<div class="box"><h2>${v.roundDraw ? "Draw" : v.roundWinner ? esc(v.roundWinner) + " wins" : "Round over"}</h2><p>Score ${v.you.score}</p></div>`;
    else if (!v.you.alive) html = `<div class="box"><h2>Destroyed</h2><p>${v.you.respawn ? "Respawning in " + v.you.respawn + "..." : "Watch the TV. Next round soon."}</p></div>`;
    if (html) {
      const el = document.createElement("div");
      el.className = "overlay-msg";
      el.innerHTML = html;
      document.body.appendChild(el);
    }
  }

  // ---------- joysticks ----------
  function bindStick(zoneId, baseId, knobId, kind) {
    const zone = $(zoneId);
    const base = $(baseId);
    const knob = $(knobId);
    let pid = null;
    const R = 52;

    const place = (cx, cy, kx, ky) => {
      const r = zone.getBoundingClientRect();
      base.style.left = cx - r.left + "px";
      base.style.top = cy - r.top + "px";
      knob.style.left = kx - r.left + "px";
      knob.style.top = ky - r.top + "px";
    };

    const reset = () => {
      zone.classList.remove("active");
      pid = null;
      if (kind === "drive") { input.mx = 0; input.my = 0; }
      else { input.aimActive = false; }
      sendInput();
    };

    const move = (e) => {
      if (e.pointerId !== pid) return;
      const origin = zone._origin;
      if (!origin) return;
      let dx = e.clientX - origin.x;
      let dy = e.clientY - origin.y;
      const mag = Math.hypot(dx, dy);
      const clamped = mag > R ? R : mag;
      if (mag > 1) { dx = (dx / mag) * clamped; dy = (dy / mag) * clamped; }
      place(origin.x, origin.y, origin.x + dx, origin.y + dy);
      const nx = dx / R;
      const ny = dy / R;
      if (kind === "drive") {
        const m = Math.hypot(nx, ny);
        if (m < 0.12) { input.mx = 0; input.my = 0; }
        else { input.mx = nx; input.my = ny; }
      } else {
        if (Math.hypot(nx, ny) > 0.18) {
          input.aim = Math.atan2(ny, nx);
          input.aimActive = true;
        }
      }
      sendInput();
    };

    zone.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".act-btn")) return;
      pid = e.pointerId;
      zone.setPointerCapture(pid);
      zone.classList.add("active");
      zone._origin = { x: e.clientX, y: e.clientY };
      place(e.clientX, e.clientY, e.clientX, e.clientY);
      if (kind === "aim") input.aimActive = true;
      e.preventDefault();
    });
    zone.addEventListener("pointermove", move);
    zone.addEventListener("pointerup", reset);
    zone.addEventListener("pointercancel", reset);
  }

  bindStick("#driveZone", "#driveBase", "#driveKnob", "drive");
  bindStick("#aimZone", "#aimBase", "#aimKnob", "aim");

  function bindFire() {
    const btn = $("#fireBtn");
    const down = (e) => {
      e.preventDefault();
      e.stopPropagation();
      firing = true;
      input.fire = true;
      input.fireSeq += 1;
      btn.classList.add("held");
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      sendInput();
    };
    const up = (e) => {
      e.preventDefault();
      firing = false;
      input.fire = false;
      btn.classList.remove("held");
      sendInput();
    };
    btn.addEventListener("pointerdown", down);
    btn.addEventListener("pointerup", up);
    btn.addEventListener("pointercancel", up);
    btn.addEventListener("lostpointercapture", up);
  }

  function bindDash() {
    const btn = $("#dashBtn");
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      input.dashSeq += 1;
      input.dash = true;
      sendInput();
      input.dash = false;
    });
  }

  bindFire();
  bindDash();

  $("#app").addEventListener("submit", (e) => {
    e.preventDefault();
    if (e.target.id !== "jf") return;
    const name = $("#nm").value.trim();
    const code = TankEngine.cleanCode($("#cd").value);
    if (!name) return void ($("#jm").textContent = "Please type your name.");
    if (code.length !== 4) return void ($("#jm").textContent = "The code is 4 letters.");
    connect(code, name);
  });
  $("#app").addEventListener("input", (e) => {
    if (e.target.id === "cd") e.target.value = TankEngine.cleanCode(e.target.value);
  });

  const urlCode = TankEngine.cleanCode(new URLSearchParams(location.search).get("c") || "");
  if (saved && saved.pid && saved.code && (!urlCode || urlCode === saved.code)) connect(saved.code, saved.name);
  else render();
})();
