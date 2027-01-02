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
  let scheme = (saved && saved.scheme) || "simple";
  let goUntil = 0;

  const send = (m) => { if (conn && conn.open) { try { conn.send(m); } catch (e) { /* ignore */ } } };
  const sendInput = () => send({ t: "input", ...input });
  const VIEWPORT = "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover";

  function resetZoom() {
    const meta = document.querySelector('meta[name="viewport"]');
    if (!meta) return;
    meta.setAttribute("content", "width=device-width, initial-scale=1");
    requestAnimationFrame(() => meta.setAttribute("content", VIEWPORT));
  }

  function lockGestures() {
    const block = (e) => e.preventDefault();
    document.addEventListener("gesturestart", block, { passive: false });
    document.addEventListener("gesturechange", block, { passive: false });
    document.addEventListener("gestureend", block, { passive: false });
    document.addEventListener("touchmove", (e) => {
      if (e.touches.length > 1) e.preventDefault();
    }, { passive: false });
    document.addEventListener("dblclick", (e) => e.preventDefault(), { passive: false });
    if (window.visualViewport) {
      visualViewport.addEventListener("resize", () => {
        if (document.body.classList.contains("playing") && visualViewport.scale > 1.02) resetZoom();
      });
    }
  }

  function connect(code, name) {
    saved = { code, name, pid: saved && saved.code === code ? saved.pid : null, scheme };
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
    const c = peer.connect(ID_PREFIX + saved.code, { reliable: true, serialization: "json" });
    conn = c;
    c.on("open", () => { lastMsg = Date.now(); c.send({ t: "hello", name: saved.name, pid: saved.pid }); });
    c.on("data", onData);
    c.on("close", () => { if (conn === c) lost(1200); });
    c.on("error", () => { if (conn === c) lost(2000); });
    setTimeout(() => { if (conn === c && (!c.open || !view)) lost(1500, true); }, 12000);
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
    } else if (m.t === "fx") {
      buzz(m.kind);
    } else if (m.t === "pong") {
      /* keep-alive */
    }
  }

  function buzz(kind) {
    const pat = { hit: 40, kill: [80, 40, 140], pickup: 22, dash: 14, go: 30, respawn: 20, killCam: 18 }[kind];
    try { if (pat) navigator.vibrate && navigator.vibrate(pat); } catch (e) { /* optional */ }
    document.body.classList.remove("flash-hit", "flash-kill", "flash-go");
    void document.body.offsetWidth;
    if (kind === "hit") document.body.classList.add("flash-hit");
    else if (kind === "kill") document.body.classList.add("flash-kill");
    else if (kind === "go") {
      document.body.classList.add("flash-go");
      goUntil = Date.now() + 900;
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
    const urlCode = TankEngine.cleanCode(params.get("c") || "");
    const code = urlCode || TankEngine.cleanCode((saved && saved.code) || "");
    const name = (saved && saved.name) || "";
    const canRejoin = !!(saved && saved.code && saved.name);
    const codeField = urlCode
      ? `<div class="join-code-lock"><span class="muted">Game</span><b>${esc(urlCode)}</b><input id="cd" type="hidden" value="${esc(urlCode)}" /></div>`
      : `<div><label for="cd">Game code</label><input id="cd" class="code" maxlength="4" value="${esc(code)}" placeholder="ABCD" autocapitalize="characters" autocorrect="off" spellcheck="false" /></div>`;
    const rejoin = canRejoin && !urlCode
      ? `<button class="btn wide good" type="button" id="rejoinBtn">Rejoin ${esc(saved.code)} as ${esc(saved.name)}</button>`
      : "";
    return `<div class="screen">
      <div class="phone-hero"><h1>Tanks</h1><p class="muted">${urlCode ? "Scan worked. Enter your name to join." : "Drive. Aim. Fire."}</p></div>
      ${rejoin}
      <form class="phone-card" id="jf" autocomplete="off">
        <div><label for="nm">Your name</label><input id="nm" type="text" maxlength="14" value="${esc(name)}" placeholder="e.g. Captain" autocomplete="nickname" /></div>
        ${codeField}
        <button class="btn wide" type="submit">${urlCode ? "Join " + esc(urlCode) : "Join battle"}</button>
        <p class="msg" id="jm">${esc(joinMsg)}</p>
      </form>
    </div>`;
  }

  function paintScheme() {
    document.body.classList.toggle("simple", scheme === "simple");
    const btn = $("#schemeBtn");
    if (btn) btn.textContent = scheme === "simple" ? "Twin stick" : "One stick";
    const lab = $("#driveLabel");
    if (lab) lab.textContent = scheme === "simple" ? "Drive & aim" : "Drive";
    if (saved) { saved.scheme = scheme; persist(); }
  }

  function renderView() {
    const v = view;
    const app = $("#app");
    const practicing = !!(v.practice && v.phase === "playing");
    const waitingSeat = !!(v.you && v.you.inArena === false && !v.lobby && !v.practice);
    const playing = !waitingSeat && (practicing || (!v.lobby && ["countdown", "playing", "roundEnd"].includes(v.phase)));
    document.body.classList.toggle("playing", playing && status === "in");
    paintScheme();

    if (v.you && v.you.color) {
      document.documentElement.style.setProperty("--c", v.you.color);
      const dot = $("#meDot");
      if (dot) { dot.style.setProperty("--c", v.you.color); dot.style.background = v.you.color; }
      const nm = $("#meName");
      if (nm) nm.textContent = v.you.name;
      const teamEl = $("#meTeam");
      if (teamEl) {
        teamEl.hidden = !v.teams;
        teamEl.textContent = v.you.team ? "Blue" : "Red";
        teamEl.className = "team-tag " + (v.you.team ? "blue" : "red");
      }
    }

    if (playing) {
      paintHud(v);
      paintPracticeBar(v);
      overlay(v);
      return;
    }
    if (waitingSeat) {
      document.body.classList.remove("playing");
      const next = v.phase === "matchEnd" ? "You'll join when the next match starts." : "You're in. You'll spawn next round.";
      app.innerHTML = `<div class="screen"><div class="phone-card center"><p style="font-size:22px">${esc(v.you.name)}</p><p>${next}</p><p class="muted">Keep this page open.</p></div></div>`;
      return;
    }
    const bar = $("#practiceBar");
    if (bar) bar.hidden = true;

    document.body.classList.remove("playing");
    if (v.phase === "lobby" || v.lobby) {
      const taken = new Set(v.takenColors || []);
      const swatches = TankEngine.PALETTE.map((c, i) => {
        const mine = v.you.colorIdx === i;
        const used = taken.has(i) && !mine;
        return `<button class="swatch ${mine ? "on" : ""}" data-color="${i}" style="--c:${c.hex}" ${used ? "disabled" : ""} title="${esc(c.name)}"></button>`;
      }).join("");
      const teams = v.teams ? `<div class="team-row">
          <button class="team-btn ${v.you.team === 0 ? "on red" : ""}" data-team="0">Red</button>
          <button class="team-btn ${v.you.team === 1 ? "on blue" : ""}" data-team="1">Blue</button>
        </div>` : "";
      app.innerHTML = `<div class="screen">
        <div class="you-banner" style="--c:${v.you.color}"><div class="muted">You're in as ${esc(v.you.colorName || "a tank")}</div><div class="nm">${esc(v.you.name)}</div></div>
        <div class="phone-card">
          <label>Tank color</label>
          <div class="color-row">${swatches}</div>
          ${teams}
          <button class="btn wide ${v.you.ready ? "good" : ""}" type="button" id="readyBtn">${v.you.ready ? "Ready" : "Tap when ready"}</button>
        </div>
        <div class="phone-card center"><p style="font-size:20px"><span class="pulse"></span>${v.practice ? "Lobby practice is on. Turn sideways to drive." : "Waiting for the host to start..."}</p>
        <p class="muted">${v.n} tank${v.n === 1 ? "" : "s"} in the lobby · ${v.readyCount || 0} ready</p>
        <p class="muted">One stick drives and aims. Switch to twin sticks from the controls.</p></div>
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

  function paintPracticeBar(v) {
    const bar = $("#practiceBar");
    if (!bar) return;
    const show = !!(v.practice && (v.lobby || v.practice));
    bar.hidden = !show;
    if (!show) return;
    const taken = new Set(v.takenColors || []);
    const swatches = TankEngine.PALETTE.map((c, i) => {
      const mine = v.you.colorIdx === i;
      const used = taken.has(i) && !mine;
      return `<button class="swatch ${mine ? "on" : ""}" data-color="${i}" style="--c:${c.hex}" ${used ? "disabled" : ""}></button>`;
    }).join("");
    const teams = v.teams ? `<button class="team-btn ${v.you.team === 0 ? "on red" : ""}" data-team="0">Red</button><button class="team-btn ${v.you.team === 1 ? "on blue" : ""}" data-team="1">Blue</button>` : "";
    const html = `<div class="color-row">${swatches}</div>${teams}<button class="btn ${v.you.ready ? "good" : ""}" type="button" id="readyBtn">${v.you.ready ? "Ready" : "Ready?"}</button>`;
    if (bar.dataset.sig !== html) {
      bar.dataset.sig = html;
      bar.innerHTML = html;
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
    const live = $("#livePips");
    if (live) {
      const cap = y.maxLiveShells || 0;
      live.hidden = cap <= 0;
      if (cap > 0) {
        live.innerHTML = Array.from({ length: cap }, (_, i) => `<span class="${i < y.liveShells ? "out" : ""}"></span>`).join("");
      }
    }
    const st = $("#ctrlStatus");
    if (st) {
      if (!y.alive && y.respawn) st.textContent = "Respawn " + y.respawn;
      else if (!y.alive) st.textContent = "Destroyed";
      else if (y.shield) st.textContent = "SHIELD";
      else if (y.weapon) st.textContent = y.weapon.toUpperCase() + " ×" + y.weaponAmmo;
      else if (y.speed) st.textContent = "BOOST";
      else if (y.maxLiveShells && y.liveShells >= y.maxLiveShells) st.textContent = "WAIT";
      else if (v.practice) st.textContent = "PRACTICE";
      else st.textContent = v.mode === "deathmatch" ? (v.dmRemaining + "s") : ("R" + v.round);
    }
    const fire = $("#fireBtn");
    if (fire) {
      const blocked = !!(y.maxLiveShells && y.liveShells >= y.maxLiveShells);
      fire.classList.toggle("blocked", blocked);
    }
    const dash = $("#dashBtn");
    if (dash) {
      dash.classList.toggle("cooldown", y.dashPct < 0.99);
      const cd = $("#dashCd");
      if (cd) cd.style.setProperty("--p", Math.round((1 - y.dashPct) * 100) + "%");
    }
  }

  function overlay(v) {
    let html = "";
    if (v.phase === "countdown") html = `<div class="box"><h2>Get ready</h2><p>Round ${v.round} · ${esc(v.mapName)}</p></div>`;
    else if (Date.now() < goUntil) html = `<div class="box"><h2>GO!</h2><p>Find your color on the TV</p></div>`;
    else if (v.phase === "roundEnd") html = `<div class="box"><h2>${v.roundDraw ? "Draw" : v.roundWinner ? esc(v.roundWinner) + " wins" : "Round over"}</h2><p>Score ${v.you.score}</p></div>`;
    else if (!v.you.alive) {
      const killer = v.you.killedBy ? "Destroyed by " + esc(v.you.killedBy) : "Destroyed";
      const left = (v.aliveCount || 0) + " tank" + (v.aliveCount === 1 ? "" : "s") + " still rolling";
      const wait = v.you.respawn ? "Respawning in " + v.you.respawn + "..." : "Watch the TV";
      html = `<div class="box"><h2>${killer}</h2><p>${wait}</p><p>${left}</p></div>`;
    }
    let el = document.querySelector(".overlay-msg");
    if (!html) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement("div");
      el.className = "overlay-msg";
      document.body.appendChild(el);
    }
    if (el.dataset.sig !== html) {
      el.dataset.sig = html;
      el.innerHTML = html;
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
      if (kind === "drive") {
        input.mx = 0; input.my = 0;
        if (scheme === "simple") input.aimActive = false;
      } else { input.aimActive = false; }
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
        if (scheme === "simple") {
          if (m > 0.18) {
            input.aim = Math.atan2(ny, nx);
            input.aimActive = true;
          } else {
            input.aimActive = false;
          }
        }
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

  document.addEventListener("click", (e) => {
    const sw = e.target.closest("[data-color]");
    if (sw && !sw.disabled) { send({ t: "color", colorIdx: Number(sw.dataset.color) }); return; }
    const tm = e.target.closest("[data-team]");
    if (tm) { send({ t: "team", team: Number(tm.dataset.team) }); return; }
    if (e.target.id === "readyBtn" && view && view.you) send({ t: "ready", ready: !view.you.ready });
    if (e.target.id === "rejoinBtn" && saved && saved.code && saved.name) connect(saved.code, saved.name);
  });
  document.addEventListener("click", (e) => {
    if (e.target.id === "schemeBtn") {
      scheme = scheme === "simple" ? "dual" : "simple";
      paintScheme();
    }
  });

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

  lockGestures();
  paintScheme();
  const urlCode = TankEngine.cleanCode(new URLSearchParams(location.search).get("c") || "");
  if (saved && saved.pid && saved.code && (!urlCode || urlCode === saved.code)) connect(saved.code, saved.name);
  else if (urlCode && saved && saved.name && saved.code === urlCode) connect(urlCode, saved.name);
  else render();
})();
