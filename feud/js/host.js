(function () {
  "use strict";

  const F = window.Feud;
  const esc = F.escapeHtml;
  const $ = (id) => document.getElementById(id);

  const STAGES = [
    ["ready", "Intro"],
    ["faceoff", "Face-off"],
    ["play", "Play"],
    ["steal", "Steal"],
    ["done", "Done"],
  ];
  const MULT_LABEL = { 1: "Single", 2: "Double", 3: "Triple" };

  let state = null;

  const norm = (t) => String(t).toLowerCase().replace(/[^a-z0-9]/g, "");

  function teamName(s, t) {
    return esc(s.teams[t].name);
  }

  function render(s) {
    state = s;
    const has = !!s;
    $("main").hidden = !has;
    document.querySelector(".host-bar").hidden = !has;
    $("empty").hidden = has;
    if (!has) return;

    const game = F.getGame(s.gameId);
    const focus = captureFocus();

    document.title = "Host · " + game.title;
    $("barGame").innerHTML = `<span class="pill">${esc(game.theme)}</span><strong>${esc(game.title)}</strong>`;
    $("roundTabs").innerHTML =
      game.rounds
        .map((r, i) => {
          const active = s.screen === "round" && s.roundIndex === i;
          const m = F.multFor(game, i);
          return `<button type="button" class="tab ${active ? "on" : ""}" data-act="gotoRound" data-i="${i}" title="Jump to round ${i + 1}">${i + 1}${m > 1 ? `<sup>×${m}</sup>` : ""}</button>`;
        })
        .join("") +
      `<button type="button" class="tab fm ${s.screen === "fastmoney" ? "on" : ""}" data-act="fmStart" title="Fast Money">Fast $</button>`;
    $("undoBtn").disabled = !F.canUndo();

    if (s.screen === "logo") $("play").innerHTML = logoView(s, game);
    else if (s.screen === "round") $("play").innerHTML = roundView(s, game);
    else if (s.screen === "final") $("play").innerHTML = finalView(s);
    else if (s.screen === "fastmoney") $("play").innerHTML = fmView(s, game);

    $("side").innerHTML = sideView(s, game);
    restoreFocus(focus);
    updateTimer();
  }

  function captureFocus() {
    const el = document.activeElement;
    if (!el || !el.dataset || !el.dataset.key) return null;
    return { key: el.dataset.key, start: el.selectionStart, end: el.selectionEnd };
  }

  function restoreFocus(f) {
    if (!f) return;
    const el = document.querySelector(`[data-key="${f.key}"]`);
    if (!el) return;
    el.focus();
    try {
      el.setSelectionRange(f.start, f.end);
    } catch (e) {
      /* not a text input */
    }
  }

  function answersList(q, r, m, clickable) {
    return `<ol class="ans-list">${q.answers
      .map((a, i) => {
        const on = r ? r.revealed[i] : false;
        return `<li>
          <button type="button" class="ans ${on ? "on" : ""}" ${clickable ? `data-act="reveal" data-i="${i}"` : "disabled"} ${on ? "aria-pressed=\"true\"" : ""}>
            <span class="ans-num">${i + 1}</span>
            <span class="ans-text">${esc(a.a)}</span>
            <span class="ans-pts">${a.p}${m > 1 ? `<small>×${m} = ${a.p * m}</small>` : ""}</span>
            <span class="ans-state">${on ? "On board" : `Press ${i + 1}`}</span>
          </button>
        </li>`;
      })
      .join("")}</ol>`;
  }

  function logoView(s, game) {
    const q = game.rounds[0];
    return `
      <div class="card hero-card">
        <span class="pill">Title card on the board</span>
        <h1>${esc(game.title)}</h1>
        <p class="lede">${teamName(s, 0)} vs ${teamName(s, 1)}. Welcome everyone, introduce the teams, then start round 1.</p>
        <div class="actions"><button class="btn lg" type="button" data-act="go">Start round 1 <span class="kbd">Space</span></button></div>
      </div>
      <div class="card">
        <div class="q-meta"><span class="pill">Round 1 preview</span></div>
        <h2 class="q-text">${esc(q.q)}</h2>
        ${answersList(q, null, 1, false)}
      </div>`;
  }

  function roundView(s, game) {
    const r = s.round;
    const q = game.rounds[s.roundIndex];
    const m = F.multFor(game, s.roundIndex);
    const stageIdx = STAGES.findIndex(([k]) => k === r.stage);
    const control = r.control;
    const other = control === null ? null : control === 0 ? 1 : 0;
    const isLast = s.roundIndex === game.rounds.length - 1;
    const hidden = r.revealed.filter((v) => !v).length;

    const stepper = `<ol class="stepper">${STAGES.map(
      ([k, label], i) => `<li class="${i < stageIdx ? "past" : ""} ${i === stageIdx ? "now" : ""}">${label}</li>`
    ).join("")}</ol>`;

    let hint = "";
    let buttons = "";
    switch (r.stage) {
      case "ready":
        hint = "The board is showing the round title. When everyone is ready, show the question and read it aloud.";
        buttons = `<button class="btn lg" type="button" data-act="go">Show question <span class="kbd">Space</span></button>`;
        break;
      case "faceoff":
        hint = "Face-off: one player from each team buzzes in. Click any answer they name (points go in the bank), press X for a miss, then give control to the team that plays.";
        buttons = `
          <button class="btn red" type="button" data-act="strike">Wrong answer <span class="kbd">X</span></button>
          <button class="btn blue" type="button" data-act="control" data-team="0"><span class="kbd">←</span> ${teamName(s, 0)} plays</button>
          <button class="btn blue" type="button" data-act="control" data-team="1">${teamName(s, 1)} plays <span class="kbd">→</span></button>`;
        break;
      case "play":
        hint = `<strong>${teamName(s, control)}</strong> is playing. Click each correct answer. ${3 - r.strikes} strike${3 - r.strikes === 1 ? "" : "s"} left before ${teamName(s, other)} can steal.`;
        buttons = `
          <button class="btn red lg" type="button" data-act="strike">Strike <span class="kbd">X</span>
            <span class="x-dots">${[0, 1, 2].map((k) => `<i class="${k < r.strikes ? "on" : ""}"></i>`).join("")}</span>
          </button>
          <button class="btn ghost" type="button" data-act="control" data-team="${other}">Switch to ${teamName(s, other)}</button>
          <button class="btn ghost" type="button" data-act="award" data-team="${control}">Give bank to ${teamName(s, control)} now</button>`;
        break;
      case "steal":
        hint = `<strong>${teamName(s, other)}</strong> gets one guess to steal ${r.bank} points. If it's on the list, click that answer and the bank goes to them.`;
        buttons = `
          <button class="btn red" type="button" data-act="stealFail">Steal fails: ${teamName(s, control)} keeps ${r.bank} <span class="kbd">X</span></button>
          <button class="btn green" type="button" data-act="stealWin">${teamName(s, other)} steals ${r.bank}</button>`;
        break;
      case "done":
        hint =
          r.awardedTo === null
            ? "This round is over."
            : `<strong>${teamName(s, r.awardedTo)}</strong> won this round. ${hidden ? "Reveal the rest of the answers for fun, then move on." : ""}`;
        buttons = `
          ${hidden ? `<button class="btn ghost" type="button" data-act="revealAll">Reveal remaining ${hidden}</button>` : ""}
          <button class="btn lg" type="button" data-act="next">${isLast ? "Final scores" : "Next round"} <span class="kbd">Space</span></button>`;
        break;
    }

    return `
      <div class="card q-card">
        <div class="q-meta">
          <span class="pill">${isLast ? "Final round" : `Round ${s.roundIndex + 1} of ${game.rounds.length}`}</span>
          ${m > 1 ? `<span class="pill hot">×${m} ${MULT_LABEL[m] || ""} points</span>` : ""}
          ${stepper}
        </div>
        <h2 class="q-text">${esc(q.q)}</h2>
        ${answersList(q, r, m, true)}
      </div>
      <div class="card action-card stage-${r.stage}">
        <p class="hint">${hint}</p>
        <div class="actions">${buttons}</div>
      </div>`;
  }

  function finalView(s) {
    const [a, b] = s.teams;
    const tie = a.score === b.score;
    const winner = a.score > b.score ? 0 : 1;
    return `
      <div class="card hero-card">
        <span class="pill">Final scores on the board</span>
        <h1>${tie ? "It's a tie!" : `${teamName(s, winner)} wins!`}</h1>
        <p class="lede">${teamName(s, 0)} ${a.score} · ${teamName(s, 1)} ${b.score}</p>
        <div class="actions">
          <button class="btn lg" type="button" data-act="fmStart">Play Fast Money</button>
          <button class="btn ghost" type="button" data-act="screen" data-screen="round">Back to the last round</button>
          <a class="btn ghost" href="./">New game</a>
        </div>
      </div>
      <div class="card">
        <h3 class="card-title">Fast Money, the bonus round</h3>
        <p class="muted">The winning team picks two players. Player 1 answers 5 quick questions in 20 seconds while player 2 waits out of earshot. Player 2 then gets 25 seconds and can't repeat an answer. Together they need ${F.FAST_MONEY_TARGET} points.</p>
      </div>`;
  }

  function fmView(s, game) {
    const fm = s.fm;
    if (!fm) return "";
    const p = fm.player;
    const totals = F.fmTotals(fm);
    const secs = F.FAST_MONEY_SECONDS[p];

    const rows = game.fastMoney
      .map((fq, q) => {
        const e = fm.entries[p][q];
        const p1 = fm.entries[0][q];
        const chips = fq.answers
          .map((a) => {
            const picked = e.set && norm(e.text) === norm(a.a);
            const dup = p === 1 && p1.set && norm(p1.text) === norm(a.a);
            return `<button type="button" class="chip-ans ${picked ? "on" : ""} ${dup ? "dup" : ""}" data-act="fmPick" data-player="${p}" data-q="${q}" data-text="${esc(a.a)}" data-points="${a.p}" title="${dup ? "Player 1 already said this" : ""}">${esc(a.a)} <b>${a.p}</b></button>`;
          })
          .join("");
        const showLabel = !e.set ? "Reveal" : !e.shownText ? "Reveal answer" : !e.shownPoints ? "Reveal points" : "Shown";
        return `
          <div class="fm-q ${e.shownPoints ? "done" : ""}">
            <div class="fm-q-head">
              <span class="fm-num">${q + 1}</span>
              <span class="fm-q-text">${esc(fq.q)}</span>
              ${p === 1 && p1.set ? `<span class="fm-p1">P1 said: <b>${esc(p1.text || "—")}</b> (${p1.points})</span>` : ""}
            </div>
            <div class="fm-chips">${chips}</div>
            <div class="fm-entry">
              <input class="field" data-key="fm-${p}-${q}" data-fm-input data-player="${p}" data-q="${q}" value="${esc(e.text)}" placeholder="What did they say?" autocomplete="off" />
              <span class="fm-score ${e.set ? "" : "empty"}">${e.set ? e.points : "–"}</span>
              <button class="btn ghost sm" type="button" data-act="fmNoMatch" data-player="${p}" data-q="${q}">No match (0)</button>
              <button class="btn sm ${e.shownPoints ? "ghost" : ""}" type="button" data-act="fmShow" data-player="${p}" data-q="${q}" ${!e.set || e.shownPoints ? "disabled" : ""}>${showLabel}</button>
            </div>
          </div>`;
      })
      .join("");

    return `
      <div class="card fm-top">
        <div class="fm-players" role="tablist">
          <button type="button" class="seg ${p === 0 ? "on" : ""}" data-act="fmPlayer" data-player="0">Player 1 · 20s</button>
          <button type="button" class="seg ${p === 1 ? "on" : ""}" data-act="fmPlayer" data-player="1">Player 2 · 25s</button>
        </div>
        <div class="fm-timer-box">
          <span class="fm-clock" id="hostTimer">${secs}</span>
          <button class="btn green" type="button" data-act="fmTimer" data-seconds="${secs}">Start ${secs}s</button>
          <button class="btn ghost sm" type="button" data-act="fmTimerStop">Stop</button>
        </div>
        <div class="fm-totals">
          <div><span>Player 1</span><strong>${totals.p1}</strong></div>
          <div><span>Player 2</span><strong>${totals.p2}</strong></div>
          <div class="${totals.total >= F.FAST_MONEY_TARGET ? "win" : ""}"><span>Total / ${F.FAST_MONEY_TARGET}</span><strong>${totals.total}</strong></div>
          <div><span>On board</span><strong>${totals.shown}</strong></div>
        </div>
      </div>
      <div class="card">
        <p class="hint">${
          p === 0
            ? "Start the clock, read each question fast, and click the matching survey answer (or type what they said). After the clock runs out, reveal each answer and its points."
            : "Player 1's answers are hidden on the board. If player 2 repeats one (marked in red), press X for the buzzer and ask again."
        }</p>
        <div class="actions">
          ${p === 1 ? `<button class="btn ghost sm" type="button" data-act="fmHide" data-hide="${fm.hideP1 ? 0 : 1}">${fm.hideP1 ? "Show" : "Hide"} player 1 on board</button>` : ""}
          <button class="btn red sm" type="button" data-act="strike">Buzzer <span class="kbd">X</span></button>
          <button class="btn ghost sm" type="button" data-act="fmReset">Clear Fast Money</button>
        </div>
      </div>
      <div class="fm-list">${rows}</div>`;
  }

  function sideView(s, game) {
    const r = s.round;
    const inRound = s.screen === "round";
    const canGive = inRound && r.stage !== "done" && r.bank > 0;
    const m = F.multFor(game, s.roundIndex);
    const teams = s.teams
      .map(
        (t, i) => `
        <div class="team-card ${inRound && r.control === i && ["play", "steal"].includes(r.stage) ? "on" : ""}">
          <input class="team-input" data-key="name-${i}" data-rename="${i}" value="${esc(t.name)}" maxlength="20" aria-label="Team ${i + 1} name" />
          <div class="team-score">${t.score}</div>
          <div class="team-adjust">
            <button class="btn ghost sm" type="button" data-act="adjust" data-team="${i}" data-delta="-10">−10</button>
            <button class="btn ghost sm" type="button" data-act="adjust" data-team="${i}" data-delta="-1">−1</button>
            <button class="btn ghost sm" type="button" data-act="adjust" data-team="${i}" data-delta="1">+1</button>
            <button class="btn ghost sm" type="button" data-act="adjust" data-team="${i}" data-delta="10">+10</button>
          </div>
          ${canGive ? `<button class="btn sm give" type="button" data-act="award" data-team="${i}">Give bank (${r.bank})</button>` : ""}
        </div>`
      )
      .join("");

    return `
      ${
        inRound
          ? `<div class="bank-card"><span>Round bank</span><strong>${r.bank}</strong><em>${m > 1 ? `×${m} included` : "&nbsp;"}</em></div>`
          : ""
      }
      <div class="teams-side">${teams}</div>
      <div class="side-card">
        <h3>Board shows</h3>
        <div class="screen-btns">
          <button type="button" class="seg ${s.screen === "logo" ? "on" : ""}" data-act="screen" data-screen="logo">Title</button>
          <button type="button" class="seg ${s.screen === "round" ? "on" : ""}" data-act="screen" data-screen="round">Round</button>
          <button type="button" class="seg ${s.screen === "final" ? "on" : ""}" data-act="screen" data-screen="final">Scores</button>
          <button type="button" class="seg ${s.screen === "fastmoney" ? "on" : ""}" data-act="fmStart">Fast $</button>
        </div>
      </div>
      <div class="side-card keys">
        <h3>Shortcuts</h3>
        <dl>
          <dt><span class="kbd">1</span>–<span class="kbd">8</span></dt><dd>Reveal answer</dd>
          <dt><span class="kbd">X</span></dt><dd>Strike</dd>
          <dt><span class="kbd">Space</span></dt><dd>Next step</dd>
          <dt><span class="kbd">←</span> <span class="kbd">→</span></dt><dd>Give control</dd>
          <dt><span class="kbd">U</span></dt><dd>Undo</dd>
        </dl>
      </div>`;
  }

  function updateTimer() {
    const el = $("hostTimer");
    if (!el || !state || !state.fm) return;
    const t = state.fm.timer;
    if (!t) {
      el.textContent = F.FAST_MONEY_SECONDS[state.fm.player];
      el.classList.remove("running", "low");
      return;
    }
    const ms = Math.max(0, t.endsAt - Date.now());
    const secs = Math.ceil(ms / 1000);
    el.textContent = secs;
    el.classList.toggle("running", ms > 0);
    el.classList.toggle("low", ms > 0 && secs <= 5);
  }

  function matchPoints(game, q, text) {
    const hit = game.fastMoney[q].answers.find((a) => norm(a.a) === norm(text));
    return hit ? hit.p : 0;
  }

  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-act]");
    if (!b || b.disabled) return;
    const d = b.dataset;
    const num = (k) => (d[k] === undefined ? undefined : Number(d[k]));

    switch (d.act) {
      case "openBoard":
        F.openBoard();
        return;
      case "print":
        window.open("print.html?game=" + encodeURIComponent(state.gameId), "_blank");
        return;
      case "gotoRound": {
        const r = state.round;
        const midRound = state.screen === "round" && !["ready", "done"].includes(r.stage);
        if (midRound && num("i") !== state.roundIndex && !confirm("Leave this round? Its bank has not been awarded yet.")) return;
        if (state.screen === "round" && num("i") === state.roundIndex) return;
        F.dispatch({ type: "gotoRound", i: num("i") });
        return;
      }
      case "screen":
        F.dispatch({ type: "screen", screen: d.screen });
        return;
      case "fmPick":
        F.dispatch({ type: "fmSet", player: num("player"), q: num("q"), text: d.text, points: num("points") });
        return;
      case "fmNoMatch": {
        const input = document.querySelector(`[data-key="fm-${d.player}-${d.q}"]`);
        F.dispatch({ type: "fmSet", player: num("player"), q: num("q"), text: (input && input.value.trim()) || "—", points: 0 });
        return;
      }
      case "fmHide":
        F.dispatch({ type: "fmHide", hide: d.hide === "1" });
        return;
      case "fmReset":
        if (confirm("Clear all Fast Money answers?")) F.dispatch({ type: "fmReset" });
        return;
      default: {
        const action = { type: d.act };
        ["i", "team", "player", "q", "seconds", "delta"].forEach((k) => {
          if (d[k] !== undefined) action[k] = num(k);
        });
        F.dispatch(action);
      }
    }
  });

  document.addEventListener("change", (ev) => {
    const el = ev.target;
    if (el.dataset.rename !== undefined) {
      F.dispatch({ type: "rename", team: Number(el.dataset.rename), name: el.value });
    } else if (el.dataset.fmInput !== undefined) {
      const text = el.value.trim();
      const player = Number(el.dataset.player);
      const q = Number(el.dataset.q);
      if (!text) F.dispatch({ type: "fmClear", player, q });
      else F.dispatch({ type: "fmSet", player, q, text, points: matchPoints(F.getGame(state.gameId), q, text) });
    }
  });

  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" && ev.target.matches("input")) {
      ev.target.blur();
      return;
    }
    F.handleKey(ev);
  });

  setInterval(updateTimer, 200);
  F.subscribe(render);
  render(F.load());
})();
