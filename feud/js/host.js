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
    ["done", "Points"],
  ];
  const MULT_LABEL = { 1: "Single", 2: "Double", 3: "Triple" };
  const FM_STEPS = ["Player 1 answers", "Reveal player 1", "Player 2 answers", "Reveal player 2"];

  let state = null;

  const norm = (t) => String(t).toLowerCase().replace(/[^a-z0-9]/g, "");
  const singular = (t) => t.replace(/(es|s)$/, "");
  const other = (t) => (t === 0 ? 1 : 0);
  const name = (s, t) => `<span class="tname t${t}">${esc(s.teams[t].name)}</span>`;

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

    let html = "";
    if (s.screen === "logo") html = scoreboard(s, game) + logoView(s, game);
    else if (s.screen === "round") html = scoreboard(s, game) + roundView(s, game);
    else if (s.screen === "final") html = scoreboard(s, game) + finalView(s);
    else if (s.screen === "fastmoney") html = fmView(s, game);
    $("play").innerHTML = html;

    $("side").innerHTML = sideView(s);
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

  /* Mirrors the TV: left team on the left, bank in the middle, right team on the right. */
  function scoreboard(s, game) {
    const r = s.round;
    const inRound = s.screen === "round";
    const m = F.multFor(game, s.roundIndex);
    const team = (t, end) => {
      let tag = "";
      if (inRound && r.stage === "play" && r.control === t) tag = "Playing";
      if (inRound && r.stage === "steal" && other(r.control) === t) tag = "Can steal";
      if (inRound && r.stage === "done" && r.awardedTo === t) tag = `+${r.bank}`;
      return `
        <div class="sb-team t${t} ${end ? "end" : ""} ${tag ? "on" : ""}">
          <span class="sb-side">${t === 0 ? "Left" : "Right"} side of TV</span>
          <span class="sb-name">${esc(s.teams[t].name)}</span>
          <span class="sb-score">${s.teams[t].score}</span>
          ${tag ? `<span class="sb-tag">${tag}</span>` : ""}
        </div>`;
    };
    return `
      <div class="scoreboard">
        ${team(1)}
        <div class="sb-bank ${inRound ? "" : "dim"}">
          <span>Round bank</span>
          <strong>${inRound ? r.bank : "–"}</strong>
          <em>${inRound && m > 1 ? `×${m} points` : "&nbsp;"}</em>
        </div>
        ${team(0, true)}
      </div>`;
  }

  function nowCard(kind, title, text, buttons, more) {
    return `
      <div class="now now-${kind}">
        <div class="now-title">${title}</div>
        ${text ? `<p class="now-text">${text}</p>` : ""}
        <div class="actions">${buttons}</div>
        ${more ? `<div class="now-more">${more}</div>` : ""}
      </div>`;
  }

  function answersList(q, r, m, clickable, stealing) {
    return `<ol class="ans-list">${q.answers
      .map((a, i) => {
        const on = r ? r.revealed[i] : false;
        return `<li>
          <button type="button" class="ans ${on ? "on" : ""} ${stealing && !on ? "steal-pick" : ""}" ${clickable ? `data-act="reveal" data-i="${i}"` : "disabled"} ${on ? 'aria-pressed="true"' : ""}>
            <span class="ans-num">${i + 1}</span>
            <span class="ans-text">${esc(a.a)}</span>
            <span class="ans-pts">${a.p}${m > 1 ? `<small>×${m} = ${a.p * m}</small>` : ""}</span>
            <span class="ans-state">${on ? "On board" : clickable ? `Click or press ${i + 1}` : "Hidden"}</span>
          </button>
        </li>`;
      })
      .join("")}</ol>`;
  }

  function logoView(s, game) {
    const q = game.rounds[0];
    return (
      nowCard(
        "ready",
        "Welcome!",
        `The title card is on the TV. Introduce ${name(s, 0)} on the left and ${name(s, 1)} on the right, then start round 1.`,
        `<button class="btn lg" type="button" data-act="go">Start round 1 <span class="kbd">Space</span></button>`
      ) +
      `<div class="card">
        <div class="q-meta"><span class="pill">Round 1 preview</span></div>
        <h2 class="q-text">${esc(q.q)}</h2>
        ${answersList(q, null, 1, false)}
      </div>`
    );
  }

  function roundView(s, game) {
    const r = s.round;
    const q = game.rounds[s.roundIndex];
    const m = F.multFor(game, s.roundIndex);
    const stageIdx = STAGES.findIndex(([k]) => k === r.stage);
    const c = r.control;
    const o = c === null ? null : other(c);
    const isLast = s.roundIndex === game.rounds.length - 1;
    const hidden = r.revealed.filter((v) => !v).length;
    const strikesLeft = 3 - r.strikes;
    const roundName = isLast ? "Final round" : `Round ${s.roundIndex + 1}`;

    let now = "";
    switch (r.stage) {
      case "ready":
        now = nowCard(
          "ready",
          `${roundName}${m > 1 ? ` · ${MULT_LABEL[m]} points` : ""}`,
          "The TV is showing the round title. When everyone is ready, show the question and read it out loud.",
          `<button class="btn lg" type="button" data-act="go">Show the question <span class="kbd">Space</span></button>`
        );
        break;
      case "faceoff":
        now = nowCard(
          "faceoff",
          "Face-off",
          "One player from each team buzzes in. If they name an answer on the list below, click it. Then pick the team that plays.",
          `<button class="btn team-btn t1 lg" type="button" data-act="control" data-team="1"><span class="kbd">←</span> ${esc(s.teams[1].name)} play</button>
           <button class="btn team-btn t0 lg" type="button" data-act="control" data-team="0">${esc(s.teams[0].name)} play <span class="kbd">→</span></button>`,
          `<button class="link" type="button" data-act="strike">Wrong answer: show an X <span class="kbd">X</span></button>`
        );
        break;
      case "play":
        now = nowCard(
          `t${c}`,
          `${name(s, c)} ${strikesLeft === 3 ? "are playing" : `are playing · ${strikesLeft} strike${strikesLeft === 1 ? "" : "s"} left`}`,
          `Go down the line. Right answer: click it below. Wrong answer: press <b>Strike</b>. After 3 strikes, ${name(s, o)} get one chance to steal.`,
          `<button class="btn red lg" type="button" data-act="strike">Strike <span class="kbd">X</span>
             <span class="x-dots">${[0, 1, 2].map((k) => `<i class="${k < r.strikes ? "on" : ""}"></i>`).join("")}</span>
           </button>`,
          `<button class="link" type="button" data-act="control" data-team="${o}">Oops, ${esc(s.teams[o].name)} should be playing</button>
           ${r.bank > 0 ? `<button class="link" type="button" data-act="award" data-team="${c}">End round now: give ${r.bank} to ${esc(s.teams[c].name)}</button>` : ""}`
        );
        break;
      case "steal":
        now = nowCard(
          "steal",
          `Steal! ${name(s, o)} can take all ${r.bank} points`,
          `Let ${name(s, o)} huddle, then ask for <b>one</b> answer. If it's on the list, click it below and they win the points.`,
          `<button class="btn team-btn t${c} lg" type="button" data-act="stealFail">Not on the list: ${esc(s.teams[c].name)} keep ${r.bank} <span class="kbd">X</span></button>`,
          `<button class="link" type="button" data-act="stealWin">Their answer counts but isn't listed: give ${r.bank} to ${esc(s.teams[o].name)}</button>`
        );
        break;
      case "done": {
        const w = r.awardedTo;
        const next = `<button class="btn lg" type="button" data-act="next">${isLast ? "Show final scores" : "Next round"} <span class="kbd">Space</span></button>`;
        const reveal = hidden ? `<button class="btn ghost" type="button" data-act="revealAll">Reveal the other ${hidden} answer${hidden === 1 ? "" : "s"}</button>` : "";
        now =
          w === null
            ? nowCard("done", "Round over", "No points were awarded this round.", reveal + next)
            : nowCard(
                `t${w}`,
                `${name(s, w)} win ${r.bank} points!`,
                `Added to their score: ${esc(s.teams[w].name)} now have <b>${s.teams[w].score}</b>. ${hidden ? "Reveal the rest for fun, then move on." : ""}`,
                reveal + next
              );
        break;
      }
    }

    const stepper = `<ol class="stepper">${STAGES.map(
      ([, label], i) => `<li class="${i < stageIdx ? "past" : ""} ${i === stageIdx ? "now" : ""}">${label}</li>`
    ).join("")}</ol>`;

    return `
      ${now}
      <div class="card q-card">
        <div class="q-meta">
          <span class="pill">${isLast ? "Final round" : `Round ${s.roundIndex + 1} of ${game.rounds.length}`}</span>
          ${m > 1 ? `<span class="pill hot">×${m} ${MULT_LABEL[m] || ""} points</span>` : ""}
          ${stepper}
        </div>
        <h2 class="q-text">${esc(q.q)}</h2>
        ${answersList(q, r, m, true, r.stage === "steal")}
      </div>`;
  }

  function finalView(s) {
    const [a, b] = s.teams;
    const tie = a.score === b.score;
    const winner = a.score > b.score ? 0 : 1;
    return (
      nowCard(
        tie ? "done" : `t${winner}`,
        tie ? "It's a tie!" : `${name(s, winner)} win the game!`,
        `Final score: ${esc(a.name)} ${a.score}, ${esc(b.name)} ${b.score}. Want a bonus round? In Fast Money, two players from the winning team try to reach ${F.FAST_MONEY_TARGET} points.`,
        `<button class="btn lg" type="button" data-act="fmStart">Play Fast Money</button>
         <a class="btn ghost" href="./">New game</a>`,
        `<button class="link" type="button" data-act="screen" data-screen="round">Back to the last round</button>`
      )
    );
  }

  const STOP = new Set(["the", "and", "your", "their", "with", "some", "from", "that", "this"]);
  const stems = (text) =>
    String(text)
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3 && !STOP.has(w))
      .map((w) => w.slice(0, 5));

  function matchAnswer(fq, text) {
    const t = norm(text);
    if (!t) return null;
    const typed = new Set(stems(text));
    return (
      fq.answers.find((a) => norm(a.a) === t) ||
      fq.answers.find((a) => singular(norm(a.a)) === singular(t)) ||
      fq.answers.find((a) => {
        const n = norm(a.a);
        return t.length >= 4 && n.length >= 4 && (n.includes(t) || t.includes(n));
      }) ||
      fq.answers.find((a) => stems(a.a).some((w) => typed.has(w))) ||
      null
    );
  }

  function fmView(s, game) {
    const fm = s.fm;
    if (!fm) return "";
    const p = fm.player;
    const revealed = (pl) => fm.entries[pl].every((e) => e.shownPoints);
    const totals = F.fmTotals(fm);
    const target = F.FAST_MONEY_TARGET;
    const secs = F.FAST_MONEY_SECONDS[p];
    const step = p === 0 ? (revealed(0) ? 1 : 0) : revealed(1) ? 3 : 2;
    const clock = `<span class="fm-clock" id="hostTimer">${secs}</span>`;
    const timerBtns = `${clock}<button class="btn green lg" type="button" data-act="fmTimer" data-seconds="${secs}">Start ${secs}-second clock</button>
      <button class="btn ghost sm" type="button" data-act="fmTimerStop">Stop clock</button>`;

    let now = "";
    if (step === 0) {
      now = nowCard(
        "faceoff",
        "Player 1 · 20 seconds",
        "Send player 2 out of the room. Start the clock and read the questions fast. Click the answer they give (or <b>Pass</b>). Fix any pick before you reveal.",
        timerBtns,
        `<button class="btn" type="button" data-act="fmRevealPlayer" data-player="0">Reveal player 1's answers on the TV →</button>`
      );
    } else if (step === 1) {
      now = nowCard(
        "done",
        `Player 1 scored ${totals.p1}`,
        `Bring player 2 back in. Player 1's answers will be covered on the TV. Player 2 needs <b>${Math.max(0, target - totals.p1)}</b> more points.`,
        `<button class="btn lg" type="button" data-act="fmPlayer" data-player="1">Start player 2 →</button>`
      );
    } else if (step === 2) {
      now = nowCard(
        "faceoff",
        "Player 2 · 25 seconds",
        "Answers player 1 already gave are crossed out in red. If player 2 repeats one, click it to sound the buzzer and ask for another answer.",
        timerBtns,
        `<button class="btn" type="button" data-act="fmRevealPlayer" data-player="1">Reveal player 2's answers on the TV →</button>
         <button class="link" type="button" data-act="fmHide" data-hide="${fm.hideP1 ? 0 : 1}">${fm.hideP1 ? "Show" : "Cover"} player 1's answers on the TV</button>`
      );
    } else {
      const won = totals.total >= target;
      now = nowCard(
        won ? "t0" : "done",
        won ? `They did it! ${totals.total} points` : `So close: ${totals.total} of ${target}`,
        `Player 1 scored ${totals.p1} and player 2 scored ${totals.p2}.`,
        `<button class="btn lg" type="button" data-act="screen" data-screen="final">Show final scores</button>`,
        `<button class="link" type="button" data-act="fmReset">Clear Fast Money and play again</button>`
      );
    }

    const stepper = `<ol class="stepper fm-steps">${FM_STEPS.map(
      (label, i) => `<li class="${i < step ? "past" : ""} ${i === step ? "now" : ""}">${label}</li>`
    ).join("")}</ol>`;

    const firstOpen = fm.entries[p].findIndex((e) => !e.set);
    const rows = game.fastMoney
      .map((fq, q) => {
        const e = fm.entries[p][q];
        const p1 = fm.entries[0][q];
        const chips =
          fq.answers
            .map((a) => {
              const picked = e.set && norm(e.text) === norm(a.a);
              const dup = p === 1 && p1.set && p1.text && norm(p1.text) === norm(a.a);
              return `<button type="button" class="chip-ans ${picked ? "on" : ""} ${dup ? "dup" : ""}" data-act="fmPick" data-player="${p}" data-q="${q}" data-text="${esc(a.a)}" data-points="${a.p}" ${dup ? 'data-dup="1" title="Player 1 said this: buzzer"' : ""}>${esc(a.a)} <b>${a.p}</b></button>`;
            })
            .join("") +
          `<button type="button" class="chip-ans pass ${e.set && !e.text ? "on" : ""}" data-act="fmPass" data-player="${p}" data-q="${q}">Pass / no match <b>0</b></button>`;
        const picked = e.set ? (e.text ? `${esc(e.text)} <b>${e.points}</b>` : `Pass <b>0</b>`) : "";
        return `
          <div class="fm-q ${q === firstOpen ? "current" : ""} ${e.set ? "answered" : ""}">
            <div class="fm-q-head">
              <span class="fm-num">${q + 1}</span>
              <span class="fm-q-text">${esc(fq.q)}</span>
              ${p === 1 && p1.set ? `<span class="fm-p1">P1: ${p1.text ? esc(p1.text) : "pass"}</span>` : ""}
              <span class="fm-picked">${picked}</span>
            </div>
            <div class="fm-chips">${chips}</div>
            <input class="field fm-type" data-key="fm-${p}-${q}" data-fm-input data-player="${p}" data-q="${q}" value="" placeholder="Something else? Type it and press Enter" autocomplete="off" />
          </div>`;
      })
      .join("");

    return `
      <div class="fm-bar">
        <div class="fm-bar-title">Fast Money</div>
        ${stepper}
        <div class="fm-totals">
          <div><span>Player 1</span><strong>${totals.p1}</strong></div>
          <div><span>Player 2</span><strong>${totals.p2}</strong></div>
          <div class="${totals.total >= target ? "win" : ""}"><span>Total / ${target}</span><strong>${totals.total}</strong></div>
        </div>
      </div>
      ${now}
      <h3 class="fm-list-title">${p === 0 ? "Player 1" : "Player 2"}'s answers</h3>
      <div class="fm-list">${rows}</div>`;
  }

  function sideView(s) {
    const teams = [1, 0]
      .map((i) => [s.teams[i], i])
      .map(
        ([t, i]) => `
        <div class="side-team t${i}">
          <span class="side-label">${i === 0 ? "Left" : "Right"} side of TV</span>
          <input class="team-input" data-key="name-${i}" data-rename="${i}" value="${esc(t.name)}" maxlength="20" aria-label="${i === 0 ? "Left" : "Right"} team name" />
          <div class="team-adjust">
            <button class="btn ghost sm" type="button" data-act="adjust" data-team="${i}" data-delta="-10">−10</button>
            <button class="btn ghost sm" type="button" data-act="adjust" data-team="${i}" data-delta="-1">−1</button>
            <button class="btn ghost sm" type="button" data-act="adjust" data-team="${i}" data-delta="1">+1</button>
            <button class="btn ghost sm" type="button" data-act="adjust" data-team="${i}" data-delta="10">+10</button>
          </div>
        </div>`
      )
      .join("");

    return `
      <div class="side-card">
        <h3>Fix names and scores</h3>
        <div class="side-teams">${teams}</div>
      </div>
      <div class="side-card">
        <h3>TV shows</h3>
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
          <dt><span class="kbd">←</span> <span class="kbd">→</span></dt><dd>Team on your left / right plays</dd>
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
        if (state.screen === "round" && num("i") === state.roundIndex) return;
        if (midRound && !confirm("Leave this round? Its bank has not been awarded yet.")) return;
        F.dispatch({ type: "gotoRound", i: num("i") });
        return;
      }
      case "screen":
        F.dispatch({ type: "screen", screen: d.screen });
        return;
      case "fmPick":
        if (d.dup) F.dispatch({ type: "strike" });
        else F.dispatch({ type: "fmSet", player: num("player"), q: num("q"), text: d.text, points: num("points") });
        return;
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
      if (!text) return;
      const player = Number(el.dataset.player);
      const q = Number(el.dataset.q);
      const fq = F.getGame(state.gameId).fastMoney[q];
      const hit = matchAnswer(fq, text);
      const p1 = state.fm.entries[0][q];
      if (player === 1 && hit && p1.set && norm(p1.text) === norm(hit.a)) {
        F.dispatch({ type: "strike" });
        el.value = "";
        return;
      }
      F.dispatch({ type: "fmSet", player, q, text: hit ? hit.a : text, points: hit ? hit.p : 0 });
    }
  });

  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" && ev.target.matches("input")) {
      ev.target.blur();
      return;
    }
    F.handleKey(ev, { mirror: true });
  });

  setInterval(updateTimer, 200);
  F.subscribe(render);
  render(F.load());
})();
