(function () {
  "use strict";

  const F = window.Feud;
  const esc = F.escapeHtml;
  const $ = (id) => document.getElementById(id);
  const MULT_LABEL = { 1: "Single", 2: "Double", 3: "Triple" };

  const params = new URLSearchParams(location.search);
  let gameId = params.get("game") || (F.load() && F.load().gameId) || F.games[0].id;

  function answers(list, mult) {
    return `<ol class="answers">${list
      .map(
        (a, i) => `<li><span class="n">${i + 1}</span><span class="a">${esc(a.a)}</span><span class="p">${a.p}${
          mult > 1 ? `<small>${a.p * mult}</small>` : ""
        }</span></li>`
      )
      .join("")}</ol>`;
  }

  function sheet(game) {
    const rounds = game.rounds
      .map((r, i) => {
        const m = F.multFor(game, i);
        return `<section class="round">
          <header><span class="rn">Round ${i + 1}</span>${m > 1 ? `<span class="mult">×${m} ${MULT_LABEL[m] || ""}</span>` : ""}</header>
          <h3>${esc(r.q)}</h3>
          ${answers(r.answers, m)}
        </section>`;
      })
      .join("");

    const fast = game.fastMoney
      .map(
        (q, i) => `<section class="fm">
          <h4><span>${i + 1}</span>${esc(q.q)}</h4>
          <p>${q.answers.map((a) => `${esc(a.a)} <b>${a.p}</b>`).join(" · ")}</p>
        </section>`
      )
      .join("");

    return `<article class="sheet">
      <header class="sheet-head">
        <div class="brand">FEUD!</div>
        <div class="title">
          <h1>${esc(game.title)}</h1>
          <p>${esc(game.theme)} · Host answer sheet · Keep out of sight of the players</p>
        </div>
        <table class="tally" aria-label="Score tally">
          <tr><th></th>${game.rounds.map((_, i) => `<th>R${i + 1}</th>`).join("")}<th>Total</th></tr>
          <tr><td class="team">Team 1</td>${game.rounds.map(() => "<td></td>").join("")}<td></td></tr>
          <tr><td class="team">Team 2</td>${game.rounds.map(() => "<td></td>").join("")}<td></td></tr>
        </table>
      </header>
      <div class="rounds">${rounds}</div>
      <div class="fast">
        <h2>Fast Money <span>Goal: ${F.FAST_MONEY_TARGET} points · 20s / 25s</span></h2>
        <div class="fm-grid">${fast}</div>
      </div>
      <footer class="sheet-foot">Points are out of 100 people surveyed. Small numbers under a score are the round's multiplied value.</footer>
    </article>`;
  }

  function render() {
    const list = gameId === "all" ? F.games : [F.getGame(gameId) || F.games[0]];
    $("sheets").innerHTML = list.map(sheet).join("");
    document.title = gameId === "all" ? "Feud! · All answer sheets" : `Feud! · ${list[0].title} answers`;
  }

  $("gamePick").innerHTML =
    `<option value="all">All games (${F.games.length} pages)</option>` +
    F.games.map((g) => `<option value="${esc(g.id)}">${esc(g.title)}</option>`).join("");
  $("gamePick").value = gameId;
  $("gamePick").addEventListener("change", (ev) => {
    gameId = ev.target.value;
    history.replaceState(null, "", "?game=" + encodeURIComponent(gameId));
    render();
  });
  $("printBtn").addEventListener("click", () => window.print());

  render();
})();
