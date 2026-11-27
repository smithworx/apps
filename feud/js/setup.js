(function () {
  "use strict";

  const F = window.Feud;
  const esc = F.escapeHtml;
  const $ = (id) => document.getElementById(id);
  const TEAMS_KEY = "feud:teams:v1";

  let selected = null;
  let theme = "All";

  const savedTeams = (() => {
    try {
      return JSON.parse(localStorage.getItem(TEAMS_KEY)) || null;
    } catch (e) {
      return null;
    }
  })();
  if (savedTeams) {
    $("team0").value = savedTeams[0] || $("team0").value;
    $("team1").value = savedTeams[1] || $("team1").value;
  }

  function renderThemes() {
    const themes = ["All", ...new Set(F.games.map((g) => g.theme))];
    $("themes").innerHTML = themes
      .map((t) => `<button type="button" class="chip" data-theme="${esc(t)}" aria-pressed="${t === theme}">${esc(t)}</button>`)
      .join("");
  }

  function renderGames() {
    const played = new Set(F.played());
    const list = F.games.filter((g) => theme === "All" || g.theme === theme);
    $("games").innerHTML =
      list
        .map(
          (g) => `
        <button type="button" class="game-card" role="radio" data-id="${esc(g.id)}" aria-checked="${g.id === selected}">
          <span class="pill">${esc(g.theme)}</span>
          ${played.has(g.id) ? `<span class="played">Played</span>` : ""}
          <h3>${esc(g.title)}</h3>
          <span class="meta">${g.rounds.length} rounds · Fast Money</span>
        </button>`
        )
        .join("") +
      `<button type="button" class="game-card surprise" data-surprise="1">
         <span class="big" aria-hidden="true">?</span>
         <h3>Surprise me</h3>
         <span class="meta">Picks a game you haven't played</span>
       </button>`;
  }

  function renderSelection() {
    const game = selected && F.getGame(selected);
    $("selected").innerHTML = game
      ? `Ready to play <strong>${esc(game.title)}</strong> · ${game.rounds.length} rounds plus Fast Money.`
      : "Pick a game to begin.";
    $("startBtn").disabled = !game;
    $("printBtn").disabled = !game;
  }

  function renderResume() {
    const s = F.load();
    if (!s) {
      $("resume").hidden = true;
      return;
    }
    const game = F.getGame(s.gameId);
    const where =
      s.screen === "final"
        ? "Final scores"
        : s.screen === "fastmoney"
          ? "Fast Money"
          : s.screen === "logo"
            ? "Title card"
            : `Round ${s.roundIndex + 1} of ${game.rounds.length}`;
    $("resumeTitle").textContent = game.title;
    $("resumeMeta").textContent = `${where} · ${s.teams[0].name} ${s.teams[0].score}, ${s.teams[1].name} ${s.teams[1].score}`;
    $("resume").hidden = false;
  }

  function select(id) {
    selected = id;
    localStorage.setItem("feud:pick", id);
    document.querySelectorAll(".game-card[data-id]").forEach((el) => el.setAttribute("aria-checked", String(el.dataset.id === id)));
    renderSelection();
  }

  function surprise() {
    const played = new Set(F.played());
    const pool = F.games.filter((g) => !played.has(g.id) && (theme === "All" || g.theme === theme));
    const from = pool.length ? pool : F.games;
    const pick = from[Math.floor(Math.random() * from.length)];
    select(pick.id);
    const card = document.querySelector(`.game-card[data-id="${pick.id}"]`);
    if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function teamNames() {
    const names = [$("team0").value.trim() || "Team 1", $("team1").value.trim() || "Team 2"];
    localStorage.setItem(TEAMS_KEY, JSON.stringify(names));
    return names;
  }

  $("themes").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-theme]");
    if (!b) return;
    theme = b.dataset.theme;
    renderThemes();
    renderGames();
  });

  $("games").addEventListener("click", (ev) => {
    const card = ev.target.closest(".game-card");
    if (!card) return;
    if (card.dataset.surprise) surprise();
    else select(card.dataset.id);
  });

  $("games").addEventListener("dblclick", (ev) => {
    const card = ev.target.closest(".game-card[data-id]");
    if (card) $("startBtn").click();
  });

  $("printBtn").addEventListener("click", () => {
    if (selected) window.open("print.html?game=" + encodeURIComponent(selected), "_blank");
  });

  $("startBtn").addEventListener("click", () => {
    if (!selected) return;
    const current = F.load();
    if (current && current.screen !== "final" && !confirm("A game is already in progress. Start a new one?")) return;
    F.start(selected, teamNames());
    F.openBoard();
    location.href = "host.html";
  });

  $("resumeBoard").addEventListener("click", () => F.openBoard());
  $("endGame").addEventListener("click", () => {
    const s = F.load();
    if (!s) return;
    if (!confirm(`End "${F.getGame(s.gameId).title}"? The scores will be cleared.`)) return;
    F.clear();
    renderResume();
  });

  const lastPick = localStorage.getItem("feud:pick");
  if (lastPick && F.getGame(lastPick)) selected = lastPick;

  renderThemes();
  renderGames();
  renderSelection();
  renderResume();
  F.subscribe(renderResume);
})();
