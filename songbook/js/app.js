(function () {
  const { Chords, Sheet, SONGBOOK } = window;

  const SETTINGS_KEY = "songbook.settings.v1";
  const LYRICS_KEY = "songbook.lyrics.v1";
  const SCROLL_SPEEDS = [8, 14, 22, 32, 45, 60]; // pixels per second

  // A section without a known `collection` belongs to the first collection, so older data still loads.
  const collections = (SONGBOOK.collections?.length ? SONGBOOK.collections : [{ id: "songs", title: SONGBOOK.title }]).map(
    (c) => ({ ...c, sections: [], songs: [] }),
  );
  const collectionById = Object.fromEntries(collections.map((c) => [c.id, c]));
  const songs = [];
  SONGBOOK.sections.forEach((section) => {
    const collection = collectionById[section.collection] || collections[0];
    collection.sections.push(section);
    section.songs.forEach((song) => {
      const s = { ...song, section, collection };
      songs.push(s);
      collection.songs.push(s);
    });
  });
  const byId = Object.fromEntries(songs.map((s) => [s.id, s]));
  const redirects = SONGBOOK.redirects || {};
  const multi = collections.length > 1;

  const settings = migrateSettings(
    Object.assign(
      {
        chords: false,
        charts: "guitar",
        fontScale: 1,
        theme: "auto",
        scrollSpeed: 2,
        lastCollection: null,
        perSong: {},
      },
      load(SETTINGS_KEY),
    ),
  );
  let lyrics = load(LYRICS_KEY) || {};
  let query = "";
  let flash = "";

  const app = document.getElementById("app");
  const editor = document.getElementById("editor");
  const editorText = document.getElementById("editor-text");
  const restoreFile = document.getElementById("restore-file");

  const ACCURACY = {
    A: { label: "A", blurb: "High confidence — checked against an authoritative chart" },
    B: { label: "B", blurb: "Good — standard arrangement; not syllable-checked against an official guitar sheet" },
    C: { label: "C", blurb: "Fair — workable singalong; changes may be approximate or simplified" },
  };

  function accuracyMeta(song) {
    const a = song.accuracy;
    if (!a || !ACCURACY[a.grade]) return null;
    return { ...ACCURACY[a.grade], note: a.note || ACCURACY[a.grade].blurb, grade: a.grade };
  }

  function accuracyBadge(song, { withNote = false } = {}) {
    const meta = accuracyMeta(song);
    // Keep A/B/C on the song data for discussion; only flag below-A charts in the UI.
    if (!meta || meta.grade === "A") return "";
    const tip = meta.note;
    const note = withNote ? `<span class="accuracy-note">${esc(meta.note)}</span>` : "";
    return `<span class="accuracy accuracy-${meta.grade.toLowerCase()}" title="${esc(tip)}" aria-label="Chord chart needs review: ${esc(tip)}"><span class="accuracy-dot" aria-hidden="true"></span>${note}</span>`;
  }

  function lyricsStatus(list) {
    const all = list.filter((s) => s.copyrighted);
    const have = all.filter((s) => lyrics[s.id]);
    return { total: all.length, have: have.length, missing: all.length - have.length };
  }

  function load(key) {
    try {
      return JSON.parse(localStorage.getItem(key)) || null;
    } catch {
      return null;
    }
  }
  // Older builds used instrument (guitar|uke|banjo|off) + diagrams. Charts are the only instrument-specific bit now.
  function migrateSettings(raw) {
    if (raw.instrument != null) {
      if (raw.instrument === "off") {
        raw.chords = false;
        raw.charts = raw.charts || "guitar";
      } else {
        raw.chords = raw.chords !== false;
        raw.charts = raw.diagrams === false ? "hide" : raw.instrument;
      }
      delete raw.instrument;
      delete raw.diagrams;
    }
    if (!["guitar", "uke", "banjo", "mandolin", "hide"].includes(raw.charts)) raw.charts = "guitar";
    if (typeof raw.chords !== "boolean") raw.chords = false;
    if (!collectionById[raw.lastCollection]) raw.lastCollection = null;
    return raw;
  }
  function saveSettings() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }
  function saveLyrics() {
    localStorage.setItem(LYRICS_KEY, JSON.stringify(lyrics));
  }
  function songState(id) {
    return (settings.perSong[id] ||= { transpose: 0, capo: "auto", showChart: false });
  }

  // ---------- Collections ----------
  // With a single collection the app keeps its original URLs (#/ and #/print) and has no library page.
  function homeCollection() {
    return collectionById[settings.lastCollection] || collections[0];
  }
  function collectionHref(collection) {
    return multi ? `#/c/${collection.id}` : "#/";
  }
  function printHref(collection) {
    return multi ? `#/c/${collection.id}/print` : "#/print";
  }
  function bookTitle(collection) {
    return multi ? `${collection.title} Songbook` : SONGBOOK.title;
  }
  function inSeason(collection, date = new Date()) {
    const s = collection.season;
    if (!s) return false;
    const today = `${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    return s.from <= s.to ? today >= s.from && today <= s.to : today >= s.from || today <= s.to;
  }
  // In-season books first (featured), then the last one opened, then the rest in data order.
  function libraryOrder() {
    const featured = collections.filter((c) => inSeason(c));
    const last = collectionById[settings.lastCollection];
    const rest = collections.filter((c) => !featured.includes(c));
    if (last && rest.includes(last)) {
      rest.splice(rest.indexOf(last), 1);
      rest.unshift(last);
    }
    return { featured, rest };
  }
  function setBook(collection) {
    document.documentElement.dataset.book = collection?.theme || "library";
  }
  function rememberCollection(collection) {
    if (settings.lastCollection === collection.id) return;
    settings.lastCollection = collection.id;
    saveSettings();
  }

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  // ---------- Theme ----------
  function applyTheme() {
    const dark =
      settings.theme === "dark" ||
      (settings.theme === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.documentElement.style.setProperty("--font-scale", settings.fontScale);
  }
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);

  // ---------- Song context: key, capo, chord spelling ----------
  function songContext(song) {
    const st = songState(song.id);
    const userLyrics = song.copyrighted ? lyrics[song.id] : null;
    const body = userLyrics && !st.showChart ? userLyrics : song.body;
    const sections = Sheet.parse(body);
    const written = Sheet.chordsIn(sections);
    const key = Chords.transposeKey(song.key, st.transpose);
    const chordsOn = settings.chords;
    // Capo reshapes the letter chords for fretted players; charts instrument only changes the diagrams.
    const suggested = chordsOn
      ? Chords.suggestCapo(
          written.map((c) => Chords.transposeChord(c, st.transpose, key.flats)),
          key.pc,
          key.minor,
          settings.charts === "guitar" || settings.charts === "hide" ? "guitar" : settings.charts,
        )
      : 0;
    const capo = chordsOn ? (st.capo === "auto" ? suggested : st.capo) : 0;
    const shapeKey = Chords.transposeKey(song.key, st.transpose - capo);
    const display = (name) => Chords.transposeChord(name, st.transpose - capo, shapeKey.flats);
    const shown = [...new Set(written.map(display))];
    const showDiagrams = chordsOn && settings.charts !== "hide";
    return { st, sections, key, capo, suggested, shapeKey, display, shown, userLyrics, chordsOn, showDiagrams };
  }

  function chartLabel() {
    return { guitar: "guitar", uke: "ukulele", banjo: "banjo", mandolin: "mandolin", hide: null }[settings.charts];
  }

  function seg(aria, options, action, current) {
    return `<div class="seg" role="group" aria-label="${aria}">${options
      .map(
        ([id, label, title]) =>
          `<button type="button" data-action="${action}" data-value="${id}" aria-pressed="${current === id}"${
            title ? ` title="${title}"` : ""
          }>${label}</button>`,
      )
      .join("")}</div>`;
  }

  function viewToggle() {
    return seg(
      "Song view",
      [
        ["on", "Chords", "Show chord names above the lyrics"],
        ["off", "Lyrics only", "Hide chord names and finger charts"],
      ],
      "chords",
      settings.chords ? "on" : "off",
    );
  }

  function chartsToggle() {
    return `<div class="tool charts-tool">
      <span class="tool-label">Finger charts</span>
      ${seg(
        "Finger chart instrument",
        [
          ["guitar", "Guitar"],
          ["uke", "Ukulele"],
          ["banjo", "Banjo"],
          ["mandolin", "Mandolin"],
          ["hide", "Hide", "Keep chord names, hide finger charts"],
        ],
        "charts",
        settings.charts,
      )}
    </div>`;
  }

  // ---------- Rendering helpers ----------
  function lineChords(segments, display) {
    const seen = [];
    for (const seg of segments) {
      if (!seg.chord) continue;
      const name = display(seg.chord);
      if (!seen.includes(name)) seen.push(name);
    }
    return seen;
  }

  function renderLyricLine(segments, display) {
    const hasChords = segments.some((s) => s.chord);
    const chordNames = lineChords(segments, display);
    const words = [];
    let word = [];
    for (const seg of segments) {
      let chord = seg.chord;
      seg.text.split(/(\s+)/).forEach((part, i) => {
        if (part === "" && !(i === 0 && chord)) return;
        if (/^\s+$/.test(part)) {
          if (chord) {
            word.push({ chord, text: "" });
            chord = null;
          }
          if (word.length) words.push(word);
          word = [];
          words.push(null);
          return;
        }
        word.push({ chord, text: part });
        chord = null;
      });
      if (chord) word.push({ chord, text: "" });
    }
    if (word.length) words.push(word);

    const html = words
      .map((w) =>
        w === null
          ? " "
          : `<span class="w">${w
              .map(
                (p) =>
                  `<span class="p${p.chord ? " has-c" : ""}"><span class="c">${
                    p.chord ? esc(display(p.chord)) : ""
                  }</span><span class="l">${p.text ? esc(p.text) : "&nbsp;"}</span></span>`,
              )
              .join("")}</span>`,
      )
      .join("");
    const attr = chordNames.length ? ` data-chords="${esc(chordNames.join(" "))}"` : "";
    return `<div class="line${hasChords ? "" : " no-chords"}"${attr}>${html}</div>`;
  }

  function renderBars(bars, display) {
    const chordNames = [];
    bars.forEach((cell) =>
      cell.forEach((c) => {
        const name = display(c);
        if (!chordNames.includes(name)) chordNames.push(name);
      }),
    );
    const attr = chordNames.length ? ` data-chords="${esc(chordNames.join(" "))}"` : "";
    return `<div class="bars"${attr}>${bars
      .map(
        (cell) =>
          `<span class="bar">${cell.map((c) => `<b>${esc(display(c))}</b>`).join(" ") || "&nbsp;"}</span>`,
      )
      .join("")}</div>`;
  }

  function renderSections(sections, display, chordsOn) {
    return sections
      .map((s) => {
        const lines = s.lines
          .map((line) => {
            if (line.type === "note") return chordsOn ? `<p class="note">${esc(line.text)}</p>` : "";
            if (line.type === "bars") return chordsOn ? renderBars(line.bars, display) : "";
            if (!chordsOn) return `<div class="line no-chords">${esc(line.segments.map((g) => g.text).join(""))}</div>`;
            return renderLyricLine(line.segments, display);
          })
          .join("");
        if (!lines) return "";
        const cls = ["section", s.chorus ? "chorus" : "", s.repeat ? "repeat" : ""].filter(Boolean).join(" ");
        const title = s.title ? `<h3 class="section-title">${esc(s.title)}</h3>` : "";
        return `<section class="${cls}">${title}${lines}</section>`;
      })
      .join("");
  }

  function diagramFigure(name, sizeClass = "") {
    const v = Chords.voicing(name, settings.charts);
    if (!v) return "";
    return `<figure class="diagram${sizeClass ? ` ${sizeClass}` : ""}"><figcaption>${esc(name)}</figcaption>${Chords.diagramSVG(name, v.frets)}</figure>`;
  }

  function renderDiagrams(names) {
    if (settings.charts === "hide") return "";
    const figures = names.map((name) => diagramFigure(name)).join("");
    const note =
      settings.charts === "banjo"
        ? `<p class="diagram-note">Open G tuning (gDGBD). Charts show strings 4 to 1; the 5th string rings open.</p>`
        : settings.charts === "mandolin"
          ? `<p class="diagram-note">Standard GDAE tuning (same as violin). Each course is shown as one string.</p>`
          : "";
    return `<div class="diagrams" id="song-diagrams" aria-label="${esc(chartLabel())} finger charts">${figures}${note}</div>`;
  }

  function themeButton() {
    const label = { auto: "Auto", light: "Light", dark: "Dark" }[settings.theme];
    return `<button type="button" class="btn ghost small" data-action="theme" title="Change theme">◐ ${label}</button>`;
  }

  function readingTools() {
    const pct = Math.round(settings.fontScale * 100);
    return `
      <span class="tool-label">Text</span>
      <div class="tool">
        <button type="button" class="btn small" data-action="font" data-value="-1" aria-label="Smaller text">−</button>
        <span class="tool-value tool-value-wide">${pct}%</span>
        <button type="button" class="btn small" data-action="font" data-value="1" aria-label="Larger text">+</button>
        ${pct !== 100 ? `<button type="button" class="btn ghost small" data-action="font-reset">Reset</button>` : ""}
      </div>
      <div class="tool">
        <button type="button" class="btn small" data-action="scroll" aria-pressed="false" id="scroll-btn">▶ Scroll</button>
        <button type="button" class="btn ghost small" data-action="scroll-speed" data-value="-1" aria-label="Slower scroll">−</button>
        <span class="tool-value" id="scroll-speed">${settings.scrollSpeed + 1}</span>
        <button type="button" class="btn ghost small" data-action="scroll-speed" data-value="1" aria-label="Faster scroll">+</button>
      </div>
      ${themeButton()}`;
  }

  // ---------- Song lists and search ----------
  const CERTIFIED_ICON = `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.25"/><path d="M5.1 8.15 7.05 10.1 10.95 5.9" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  // Ignores case, accents and punctuation, so "oh come" finds "Oh, Come" and "gettin" finds "Gettin'".
  const fold = (s) =>
    String(s)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  function matches(song, q) {
    if (!q) return true;
    return [song.title, ...(song.aka || [])].some((t) => fold(t).includes(q));
  }

  function songRow(song) {
    const badge = song.copyrighted
      ? lyrics[song.id]
        ? `<span class="badge mine">Your lyrics</span>`
        : `<span class="badge">Chords only</span>`
      : "";
    const certified = song.certified
      ? `<span class="certified" title="Certified chord hits" aria-label="Certified chord hits">${CERTIFIED_ICON}</span>`
      : "";
    return `<li><a href="#/song/${song.id}" class="song-link">
      <span class="num">${song.collection.songs.indexOf(song) + 1}</span>
      <span class="song-title">${esc(song.title)}${certified}</span>
      ${badge}
      <span class="song-meta">${esc(song.key)} · ${esc(song.time)}</span>
    </a></li>`;
  }

  function searchBox(placeholder) {
    return `<div class="hero-controls">
      <label class="search">
        <span class="sr-only">Find a song</span>
        <input id="search" type="search" placeholder="${esc(placeholder)}" value="${esc(query)}" autocomplete="off" />
      </label>
    </div>`;
  }
  function bindSearch(rerenderView) {
    const search = document.getElementById("search");
    search.addEventListener("input", () => {
      query = search.value;
      const pos = search.selectionStart;
      rerenderView();
      const again = document.getElementById("search");
      again.focus();
      again.setSelectionRange(pos, pos);
    });
  }

  function lyricsFooter(list, scope, extra = "") {
    const html = `<footer class="home-footer">
        ${flash ? `<p class="flash" role="status">${esc(flash)}</p>` : ""}
        ${lyricsPackBanner(list, scope)}
        ${extra}
        <button type="button" class="btn ghost" data-action="backup">Download lyrics file</button>
        <button type="button" class="btn ghost" data-action="restore">Load from file</button>
        <p class="fineprint">“Chords only” songs stay out of the public site for copyright. Load them once on each phone with a share link or a lyrics file — after that they stay in that browser.</p>
      </footer>`;
    flash = "";
    return html;
  }

  // ---------- Collection ----------
  function renderCollection(collection) {
    rememberCollection(collection);
    setBook(collection);
    document.title = bookTitle(collection);
    const q = fold(query);
    const sectionsHtml = collection.sections
      .map((section) => {
        const items = section.songs
          .map((song) => byId[song.id])
          .filter((song) => matches(song, q))
          .map(songRow)
          .join("");
        if (!items) return "";
        return `<section class="book-section">
          <h2>${esc(section.title)}</h2>
          <p class="blurb">${esc(section.blurb)}</p>
          <ol class="song-list">${items}</ol>
        </section>`;
      })
      .join("");
    const empty = multi
      ? `<p class="empty">No songs match “${esc(query)}” in this book. <a href="#/">Search every book</a></p>`
      : `<p class="empty">No songs match “${esc(query)}”.</p>`;

    app.innerHTML = `
      <header class="hero">
        <div class="hero-top">
          ${multi ? `<a class="back" href="#/">← Library</a>` : `<a class="back" href="../">← Apps</a>`}
          ${themeButton()}
        </div>
        <p class="eyebrow">${multi ? "Songbook" : "Lyrics & chords"}</p>
        <h1 class="title">${esc(bookTitle(collection))}</h1>
        <p class="subtitle">${esc(
          multi && collection.blurb
            ? `${collection.blurb} Change key, add a capo, and optionally show finger charts for guitar, ukulele, banjo, or mandolin.`
            : "A family singalong book. Change key, add a capo, and optionally show finger charts for guitar, ukulele, banjo, or mandolin.",
        )}</p>
        ${searchBox("Find a song…")}
      </header>
      <div class="book">${sectionsHtml || empty}</div>
      ${lyricsFooter(collection.songs, collection, `<a class="btn ghost" href="${printHref(collection)}">Print the songbook</a>`)}`;

    bindSearch(() => renderCollection(collection));
  }

  // ---------- Library (every collection) ----------
  function bookCard(collection, featured) {
    const count = collection.songs.length;
    const certified = collection.songs.filter((s) => s.certified).length;
    const stats = [`${count} song${count === 1 ? "" : "s"}`, certified ? `${certified} certified` : null]
      .filter(Boolean)
      .join(" · ");
    return `<a class="book-card${featured ? " featured" : ""}" data-book="${esc(collection.theme || "")}" href="#/c/${collection.id}">
      ${featured ? `<span class="book-pill">In season</span>` : ""}
      <h2>${esc(collection.title)}</h2>
      <p class="book-blurb">${esc(collection.blurb || "")}</p>
      <p class="book-stats">${esc(stats)}</p>
    </a>`;
  }

  function renderLibrary() {
    setBook(null);
    document.title = SONGBOOK.title;
    const q = fold(query);
    let body;
    if (q) {
      const groups = collections
        .map((c) => {
          const hits = c.songs.filter((s) => matches(s, q));
          if (!hits.length) return "";
          return `<section class="book-section">
            <h2><a class="book-link" href="#/c/${c.id}">${esc(c.title)}</a></h2>
            <ol class="song-list">${hits.map(songRow).join("")}</ol>
          </section>`;
        })
        .join("");
      body = groups || `<p class="empty">No songs match “${esc(query)}”.</p>`;
    } else {
      const { featured, rest } = libraryOrder();
      body = `${featured.map((c) => bookCard(c, true)).join("")}
        <div class="book-grid">${rest.map((c) => bookCard(c, false)).join("")}</div>`;
    }

    app.innerHTML = `
      <header class="hero">
        <div class="hero-top">
          <a class="back" href="../">← Apps</a>
          ${themeButton()}
        </div>
        <p class="eyebrow">Lyrics & chords</p>
        <h1 class="title">${esc(SONGBOOK.title)}</h1>
        <p class="subtitle">Family singalong books. Pick a book, or search every song. Change key, add a capo, and optionally show finger charts for guitar, ukulele, banjo, or mandolin.</p>
        ${searchBox("Find a song in any book…")}
      </header>
      <div class="library">${body}</div>
      ${lyricsFooter(songs, null)}`;

    bindSearch(renderLibrary);
  }

  // ---------- Song ----------
  function renderSong(song) {
    rememberCollection(song.collection);
    setBook(song.collection);
    document.title = `${song.title} · ${bookTitle(song.collection)}`;
    const ctx = songContext(song);
    const { st, key, capo, suggested, shapeKey } = ctx;
    const list = song.collection.songs;
    const idx = list.indexOf(song);
    const prev = list[idx - 1];
    const next = list[idx + 1];

    let capoLine = "";
    if (ctx.chordsOn && capo > 0) {
      capoLine = `<p class="capo-line"><strong>Capo ${capo}</strong> — play the ${esc(shapeKey.name)} shapes shown below. Concert pitch is ${esc(key.name)}.</p>`;
    } else if (ctx.chordsOn && suggested > 0 && st.capo === 0) {
      capoLine = `<p class="capo-line muted">Tip: capo ${suggested} makes these chords easier on fretted instruments.</p>`;
    }

    const capoOptions = [`<option value="auto"${st.capo === "auto" ? " selected" : ""}>Auto${suggested ? ` (${suggested})` : " (none)"}</option>`]
      .concat(
        [0, 1, 2, 3, 4, 5, 6, 7].map(
          (n) => `<option value="${n}"${st.capo === n ? " selected" : ""}>${n === 0 ? "No capo" : `Capo ${n}`}</option>`,
        ),
      )
      .join("");

    let notice = "";
    if (song.copyrighted && ctx.userLyrics) {
      notice = `<div class="notice-edit">
          <button type="button" class="btn ghost small" data-action="edit">Edit lyrics</button>
          ${
            ctx.chordsOn
              ? `<button type="button" class="btn ghost small" data-action="toggle-chart">${st.showChart ? "Show my lyrics" : "Show chord chart"}</button>`
              : ""
          }
        </div>`;
    } else if (song.copyrighted) {
      notice = `<div class="notice">
          <p>${
            ctx.chordsOn
              ? "This song is still under copyright, so only the chords and song structure are here. Add your own lyrics and they'll be saved in this browser only."
              : "Lyrics for this song aren't included because it's still under copyright. Add your own and they'll show here."
          }</p>
          <div class="notice-actions"><button type="button" class="btn small" data-action="edit">Add lyrics</button></div>
        </div>`;
    }

    const settingsSummary = [
      settings.chords ? "Chords" : "Lyrics only",
      settings.chords ? `Key ${key.name}` : null,
      settings.chords && capo > 0 ? `Capo ${capo}` : null,
      settings.chords && settings.charts !== "hide" ? chartLabel() : settings.chords ? "No charts" : null,
    ]
      .filter(Boolean)
      .join(" · ");

    app.innerHTML = `
      <div class="song-sticky" id="song-sticky">
        <div class="song-chrome">
          <a class="back chrome-back" href="${collectionHref(song.collection)}">← Songs</a>
          <div class="chrome-title-wrap">
            <p class="chrome-title">${esc(song.title)}</p>
            <button type="button" class="chrome-summary" data-action="toggle-settings" aria-expanded="false" aria-controls="song-toolbar" title="Show or hide settings">
              <span class="chrome-summary-label">Settings</span>
              <span class="chrome-summary-text">${esc(settingsSummary)}</span>
              <span class="chrome-chevron" aria-hidden="true"></span>
            </button>
          </div>
          <span class="topbar-nav chrome-nav">
            ${prev ? `<a class="btn ghost small" href="#/song/${prev.id}" title="${esc(prev.title)}">‹</a>` : ""}
            ${next ? `<a class="btn ghost small" href="#/song/${next.id}" title="${esc(next.title)}">›</a>` : ""}
          </span>
        </div>

        <div class="toolbar is-closed" id="song-toolbar" role="toolbar" aria-label="Song controls" hidden>
          <div class="tool-row">
            <span class="tool-label">View</span>
            ${viewToggle()}
            ${
              ctx.chordsOn
                ? `<span class="tool-label">Key</span>
            <div class="tool">
              <button type="button" class="btn small" data-action="transpose" data-value="-1" aria-label="Down a half step">−</button>
              <span class="tool-value">${esc(key.name)}</span>
              <button type="button" class="btn small" data-action="transpose" data-value="1" aria-label="Up a half step">+</button>
              ${st.transpose ? `<button type="button" class="btn ghost small" data-action="transpose-reset">Reset</button>` : ""}
            </div>
            <label class="tool"><span class="tool-label">Capo</span><select data-action="capo" title="For fretted instruments">${capoOptions}</select></label>`
                : ""
            }
          </div>
          ${ctx.chordsOn ? `<div class="tool-row">${chartsToggle()}</div>` : ""}
          <div class="tool-row">
            <span class="tool-label">Read</span>
            ${readingTools()}
          </div>
        </div>
      </div>

      <header class="song-head" id="song-head">
        <p class="eyebrow">${esc(multi ? `${song.collection.title} · ${song.section.title}` : song.section.title)}</p>
        <h1 class="song-name">${esc(song.title)}</h1>
        ${settings.chords ? accuracyBadge(song, { withNote: true }) : ""}
        <p class="credit">${esc(song.credit)}</p>
        <p class="facts">
          <span>Key of <strong>${esc(key.name)}</strong>${st.transpose ? ` <span class="muted">(written in ${esc(song.key)})</span>` : ""}</span>
          <span>${esc(song.time)}</span>
          ${song.strum && ctx.chordsOn ? `<span>Strum: ${esc(song.strum)}</span>` : ""}
        </p>
        ${ctx.chordsOn ? capoLine : ""}
      </header>

      ${ctx.showDiagrams ? renderDiagrams(ctx.shown) : ""}
      ${notice}
      <article class="sheet${ctx.chordsOn ? "" : " sheet-lyrics"}">${renderSections(ctx.sections, ctx.display, ctx.chordsOn)}</article>

      <nav class="song-foot">
        ${prev ? `<a class="foot-link" href="#/song/${prev.id}"><small>Previous</small>${esc(prev.title)}</a>` : "<span></span>"}
        ${next ? `<a class="foot-link next" href="#/song/${next.id}"><small>Next</small>${esc(next.title)}</a>` : "<span></span>"}
      </nav>
      ${
        ctx.showDiagrams
          ? `<aside class="chord-rail" id="chord-rail" aria-label="${esc(chartLabel())} finger charts" hidden>${ctx.shown
              .map((name) => diagramFigure(name, "diagram-rail"))
              .join("")}</aside>`
          : ""
      }`;

    bindSongChrome();
    if (ctx.showDiagrams) bindChordRail();
  }

  // Sticky title + collapsible settings while reading a song.
  // Panel starts closed; stays open across setting changes on the same song.
  let songChromeCleanup = null;
  let chordRailCleanup = null;
  let settingsPanelOpen = false;
  function bindSongChrome() {
    if (songChromeCleanup) songChromeCleanup();
    const sticky = document.getElementById("song-sticky");
    const chrome = sticky?.querySelector(".song-chrome");
    const head = document.getElementById("song-head");
    const title = head?.querySelector(".song-name");
    const summaryBtn = sticky?.querySelector("[data-action='toggle-settings']");
    const toolbar = sticky?.querySelector(".toolbar");
    if (!sticky || !chrome || !head || !title || !summaryBtn || !toolbar) return;

    let scrolled = false;

    const paint = () => {
      sticky.classList.toggle("is-scrolled", scrolled);
      sticky.classList.toggle("is-collapsed", !settingsPanelOpen);
      sticky.classList.toggle("is-open", settingsPanelOpen);
      summaryBtn.setAttribute("aria-expanded", String(settingsPanelOpen));
      toolbar.hidden = !settingsPanelOpen;
      toolbar.classList.toggle("is-closed", !settingsPanelOpen);
      document.documentElement.style.setProperty(
        "--sticky-offset",
        `${Math.ceil(sticky.getBoundingClientRect().height)}px`,
      );
    };

    // Threshold uses only the thin chrome bar (not the expandable toolbar), with
    // hysteresis so opening/closing settings can't flip scrolled on and off.
    const sync = () => {
      const line = chrome.getBoundingClientRect().bottom;
      const top = title.getBoundingClientRect().top;
      const next = scrolled ? top <= line + 28 : top <= line;
      if (next === scrolled) return;
      scrolled = next;
      paint();
    };

    const onToggle = (e) => {
      e.preventDefault();
      e.stopPropagation();
      settingsPanelOpen = !settingsPanelOpen;
      paint();
    };

    const onIntentionalScroll = (e) => {
      if (!settingsPanelOpen || !scrolled) return;
      if (e.target && sticky.contains(e.target)) return;
      settingsPanelOpen = false;
      paint();
    };

    summaryBtn.addEventListener("click", onToggle);
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    window.addEventListener("wheel", onIntentionalScroll, { passive: true });
    window.addEventListener("touchmove", onIntentionalScroll, { passive: true });
    paint();
    sync();

    songChromeCleanup = () => {
      summaryBtn.removeEventListener("click", onToggle);
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      window.removeEventListener("wheel", onIntentionalScroll);
      window.removeEventListener("touchmove", onIntentionalScroll);
      document.documentElement.style.removeProperty("--sticky-offset");
      songChromeCleanup = null;
    };
  }

  // Full sticky column of finger charts once the big block scrolls away.
  // Floats over the page (no layout width) and highlights chords in the reading window.
  function bindChordRail() {
    if (chordRailCleanup) chordRailCleanup();
    const rail = document.getElementById("chord-rail");
    const diagrams = document.getElementById("song-diagrams");
    const sheet = document.querySelector(".sheet");
    if (!rail || !diagrams || !sheet) return;

    const rows = [...sheet.querySelectorAll("[data-chords]")];
    const figures = [...rail.querySelectorAll(".diagram-rail")];
    const byName = Object.fromEntries(
      figures.map((fig) => [fig.querySelector("figcaption")?.textContent?.trim(), fig]).filter(([name]) => name),
    );
    let visible = false;
    let lastActive = "";
    let raf = 0;

    const activeInView = () => {
      const sticky = document.getElementById("song-sticky");
      const top = (sticky?.getBoundingClientRect().bottom || 0) + 8;
      const bottom = window.innerHeight * 0.72;
      const hits = new Set();
      for (const row of rows) {
        const r = row.getBoundingClientRect();
        if (r.bottom < top || r.top > bottom) continue;
        row.dataset.chords.split(/\s+/).forEach((name) => name && hits.add(name));
      }
      return hits;
    };

    const paint = () => {
      raf = 0;
      const pastHero =
        diagrams.getBoundingClientRect().bottom <=
        (document.getElementById("song-sticky")?.getBoundingClientRect().bottom || 0) + 12;
      if (pastHero !== visible) {
        visible = pastHero;
        rail.hidden = !visible;
        rail.classList.toggle("is-visible", visible);
      }
      if (!visible) return;

      const hits = activeInView();
      const key = [...hits].join("|");
      if (key === lastActive) return;
      lastActive = key;

      let firstActive = null;
      for (const [name, fig] of Object.entries(byName)) {
        const on = hits.has(name);
        fig.classList.toggle("is-active", on);
        if (on && !firstActive) firstActive = fig;
      }
      if (firstActive) {
        const railBox = rail.getBoundingClientRect();
        const figBox = firstActive.getBoundingClientRect();
        if (figBox.top < railBox.top + 4 || figBox.bottom > railBox.bottom - 4) {
          // Scroll only inside the rail — never shift the page horizontally.
          rail.scrollTop += figBox.top - railBox.top - (railBox.height - figBox.height) / 2;
        }
      }
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();

    chordRailCleanup = () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (raf) cancelAnimationFrame(raf);
      chordRailCleanup = null;
    };
  }

  // ---------- Print all ----------
  function renderPrint(collection) {
    setBook(collection);
    document.title = `${bookTitle(collection)} (print)`;
    const toc = collection.sections
      .map(
        (section) =>
          `<li><strong>${esc(section.title)}</strong><ol>${section.songs
            .map((s) => `<li>${esc(s.title)}</li>`)
            .join("")}</ol></li>`,
      )
      .join("");
    const pages = collection.songs
      .map((song) => {
        const ctx = songContext(song);
        const capo = ctx.capo ? ` · Capo ${ctx.capo} (${esc(ctx.shapeKey.name)} shapes)` : "";
        const sheet = renderSections(ctx.sections, ctx.display, ctx.chordsOn);
        const facts = ctx.chordsOn
          ? `<p class="facts"><span>Key of ${esc(ctx.key.name)}${capo}</span><span>${esc(song.time)}</span>${song.strum ? `<span>Strum: ${esc(song.strum)}</span>` : ""}</p>`
          : "";
        return `<article class="print-song">
          <h2 class="song-name">${esc(song.title)}</h2>
          <p class="credit">${esc(song.credit)}</p>
          ${facts}
          ${ctx.showDiagrams ? renderDiagrams(ctx.shown) : ""}
          <div class="sheet">${sheet || `<p class="note">Lyrics not included (still under copyright).</p>`}</div>
        </article>`;
      })
      .join("");
    const printSub = !settings.chords
      ? "Lyrics only."
      : settings.charts === "hide"
        ? "Chord names, no finger charts."
        : `Chord names with ${chartLabel()} finger charts.`;
    app.innerHTML = `
      <nav class="topbar no-print">
        <a class="back" href="${collectionHref(collection)}">← All songs</a>
        <span class="topbar-nav toolbar-print">
          ${viewToggle()}
          ${settings.chords ? chartsToggle() : ""}
          <button type="button" class="btn primary small" data-action="print">Print</button>
        </span>
      </nav>
      <section class="print-cover">
        <h1 class="title">${esc(bookTitle(collection))}</h1>
        <p class="subtitle">${printSub}</p>
        <ol class="toc">${toc}</ol>
      </section>
      ${pages}`;
  }

  // ---------- Router ----------
  function route() {
    stopScroll();
    if (songChromeCleanup) songChromeCleanup();
    if (chordRailCleanup) chordRailCleanup();
    const hash = location.hash.replace(/^#\/?/, "");
    const [view, id, ...rest] = hash.split("/");
    if (view === "load" && id) {
      releaseWakeLock();
      app.innerHTML = `<p class="flash" role="status">Loading lyrics…</p>`;
      importLyricsPackFromHash([id, ...rest].join("/"));
      return;
    }
    if (view === "song" && !byId[id] && byId[redirects[id]]) {
      history.replaceState(null, "", `${location.pathname}${location.search}#/song/${redirects[id]}`);
      return route();
    }
    if (view === "song" && byId[id]) {
      renderSong(byId[id]);
      requestWakeLock();
    } else if (view === "c" && collectionById[id]) {
      if (rest[0] === "print") renderPrint(collectionById[id]);
      else renderCollection(collectionById[id]);
      releaseWakeLock();
    } else if (view === "print") {
      renderPrint(homeCollection());
      releaseWakeLock();
    } else if (multi) {
      renderLibrary();
      releaseWakeLock();
    } else {
      renderCollection(homeCollection());
      releaseWakeLock();
    }
  }

  function rerender(keepScroll = true) {
    const y = window.scrollY;
    route();
    if (keepScroll) window.scrollTo(0, y);
  }

  window.addEventListener("hashchange", () => {
    settingsPanelOpen = false;
    route();
    window.scrollTo(0, 0);
  });

  // ---------- Auto-scroll ----------
  let scrollRaf = null;
  let scrollLast = 0;
  let scrollCarry = 0;
  function startScroll() {
    scrollLast = performance.now();
    scrollCarry = 0;
    const step = (now) => {
      const dt = (now - scrollLast) / 1000;
      scrollLast = now;
      scrollCarry += SCROLL_SPEEDS[settings.scrollSpeed] * dt;
      const whole = Math.floor(scrollCarry);
      if (whole > 0) {
        window.scrollBy(0, whole);
        scrollCarry -= whole;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        stopScroll();
        return;
      }
      scrollRaf = requestAnimationFrame(step);
    };
    scrollRaf = requestAnimationFrame(step);
    updateScrollButton(true);
  }
  function stopScroll() {
    if (scrollRaf) cancelAnimationFrame(scrollRaf);
    scrollRaf = null;
    updateScrollButton(false);
  }
  function updateScrollButton(on) {
    const btn = document.getElementById("scroll-btn");
    if (!btn) return;
    btn.setAttribute("aria-pressed", String(on));
    btn.textContent = on ? "❚❚ Pause" : "▶ Scroll";
  }

  // ---------- Keep the screen awake while a song is open ----------
  let wakeLock = null;
  async function requestWakeLock() {
    if (!("wakeLock" in navigator) || wakeLock) return;
    try {
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", () => (wakeLock = null));
    } catch {
      wakeLock = null;
    }
  }
  function releaseWakeLock() {
    if (wakeLock) wakeLock.release();
    wakeLock = null;
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && location.hash.startsWith("#/song/")) requestWakeLock();
  });

  // ---------- Lyrics editor ----------
  let editingId = null;
  function openEditor(song) {
    editingId = song.id;
    document.getElementById("editor-title").textContent = `Your lyrics: ${song.title}`;
    editorText.value = lyrics[song.id] || song.body.trim() + "\n";
    editor.querySelector('[data-editor="delete"]').hidden = !lyrics[song.id];
    editor.showModal();
    editorText.focus();
  }
  editor.addEventListener("click", (e) => {
    const action = e.target.closest("[data-editor]")?.dataset.editor;
    if (!action) return;
    const song = byId[editingId];
    if (action === "save") {
      const text = editorText.value.trim();
      if (text && text !== song.body.trim()) lyrics[song.id] = text + "\n";
      else delete lyrics[song.id];
      songState(song.id).showChart = false;
      saveLyrics();
      saveSettings();
    } else if (action === "delete") {
      if (!confirm(`Delete your lyrics for “${song.title}”?`)) return;
      delete lyrics[song.id];
      saveLyrics();
    }
    editor.close();
    rerender();
  });

  // ---------- Lyrics pack (share link + file) ----------
  // scope is the collection being viewed, or null on the library (every book).
  function lyricsPackBanner(list, scope) {
    const { total, have, missing } = lyricsStatus(list);
    if (!total) return "";
    const share = `data-action="share-lyrics"${scope ? ` data-collection="${esc(scope.id)}"` : ""}`;
    if (missing === 0) {
      return `<div class="lyrics-pack ready">
        <p><strong>Lyrics ready</strong> for all ${have} copyrighted songs${
          multi ? (scope ? " in this book" : " in every book") : ""
        } on this phone.</p>
        <div class="notice-actions">
          <button type="button" class="btn" ${share}>Share lyrics link</button>
        </div>
        <p class="pack-hint">Send that link in a text. Everyone taps it once — no file picking.</p>
      </div>`;
    }
    return `<div class="lyrics-pack needed">
      <p><strong>${missing} song${missing === 1 ? "" : "s"} still need lyrics</strong> (${have} of ${total} loaded).</p>
      <div class="notice-actions">
        <button type="button" class="btn" data-action="restore">Load from file</button>
        ${have ? `<button type="button" class="btn ghost" ${share}>Share what I have</button>` : ""}
      </div>
      <p class="pack-hint">Easiest: ask whoever already has lyrics to tap <em>Share lyrics link</em>, then open that link here.</p>
    </div>`;
  }

  function toBase64Url(bytes) {
    let bin = "";
    const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    for (let i = 0; i < view.length; i++) bin += String.fromCharCode(view[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function fromBase64Url(str) {
    const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4));
    const b64 = str.replace(/-/g, "+").replace(/_/g, "/") + pad;
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  async function deflateBytes(bytes) {
    if (!window.CompressionStream) return null;
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  async function inflateBytes(bytes) {
    if (!window.DecompressionStream) throw new Error("This browser can't unpack a shared lyrics link.");
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  async function encodeLyricsPack(map) {
    const json = JSON.stringify({ app: "songbook", version: 1, lyrics: map });
    const bytes = new TextEncoder().encode(json);
    const zipped = await deflateBytes(bytes);
    if (zipped) return "z1." + toBase64Url(zipped);
    return "j1." + toBase64Url(bytes);
  }
  async function decodeLyricsPack(payload) {
    const raw = decodeURIComponent(String(payload || "").trim());
    const dot = raw.indexOf(".");
    if (dot < 0) throw new Error("That link doesn't look like a songbook lyrics pack.");
    const kind = raw.slice(0, dot);
    const data = fromBase64Url(raw.slice(dot + 1));
    let bytes = data;
    if (kind === "z1") bytes = await inflateBytes(data);
    else if (kind !== "j1") throw new Error("Unknown lyrics pack format.");
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    const incoming = parsed && typeof parsed.lyrics === "object" ? parsed.lyrics : null;
    if (!incoming) throw new Error("No lyrics found in that pack.");
    return incoming;
  }
  function applyIncomingLyrics(incoming) {
    const known = Object.keys(incoming).filter((id) => byId[id]?.copyrighted && typeof incoming[id] === "string");
    known.forEach((id) => (lyrics[id] = incoming[id]));
    saveLyrics();
    return known.length;
  }
  async function shareLyricsPack(scope) {
    const ids = new Set((scope ? scope.songs : songs).map((s) => s.id));
    const map = Object.fromEntries(Object.entries(lyrics).filter(([id]) => ids.has(id)));
    if (!Object.keys(map).length) {
      flash = "Load lyrics on this phone first, then share.";
      rerender(false);
      return;
    }
    try {
      const pack = await encodeLyricsPack(map);
      const url = `${location.origin}${location.pathname}${location.search}#/load/${pack}`;
      if (navigator.share) {
        try {
          await navigator.share({
            title: `${scope ? bookTitle(scope) : SONGBOOK.title} lyrics`,
            text: "Tap to load all the song lyrics on your phone.",
            url,
          });
          return;
        } catch (err) {
          if (err && err.name === "AbortError") return;
        }
      }
      await navigator.clipboard.writeText(url);
      flash = "Share link copied. Text it to everyone — they tap once.";
      rerender(false);
    } catch (err) {
      flash = `Couldn't make a share link: ${err.message}`;
      rerender(false);
    }
  }
  async function importLyricsPackFromHash(payload) {
    try {
      const count = applyIncomingLyrics(await decodeLyricsPack(payload));
      flash = `Loaded lyrics for ${count} song${count === 1 ? "" : "s"}. You're set.`;
    } catch (err) {
      flash = `Couldn't load that lyrics link: ${err.message}`;
    }
    history.replaceState(null, "", `${location.pathname}${location.search}#/`);
    route();
    window.scrollTo(0, 0);
  }
  function backup() {
    const blob = new Blob([JSON.stringify({ app: "songbook", version: 1, lyrics }, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "songbook-lyrics.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  restoreFile.addEventListener("change", async () => {
    const file = restoreFile.files[0];
    restoreFile.value = "";
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const incoming = data && typeof data.lyrics === "object" ? data.lyrics : null;
      if (!incoming) throw new Error("No lyrics found in that file.");
      const count = applyIncomingLyrics(incoming);
      flash = `Loaded lyrics for ${count} song${count === 1 ? "" : "s"}.`;
      rerender(false);
    } catch (err) {
      flash = `Couldn't load that file: ${err.message}`;
      rerender(false);
    }
  });

  // ---------- Events ----------
  app.addEventListener("click", (e) => {
    const el = e.target.closest("[data-action]");
    if (!el || el.tagName === "SELECT") return;
    const action = el.dataset.action;
    const song = byId[location.hash.split("/")[2]];
    const st = song ? songState(song.id) : null;
    const delta = Number(el.dataset.value);

    switch (action) {
      case "toggle-settings":
        return;
      case "chords":
        settings.chords = el.dataset.value === "on";
        break;
      case "charts":
        settings.charts = el.dataset.value;
        break;
      case "theme":
        settings.theme = { auto: "light", light: "dark", dark: "auto" }[settings.theme];
        applyTheme();
        break;
      case "transpose":
        st.transpose = (((st.transpose + delta + 6) % 12) + 12) % 12 - 6;
        break;
      case "transpose-reset":
        st.transpose = 0;
        break;
      case "font":
        settings.fontScale = Math.min(1.8, Math.max(0.8, +(settings.fontScale + delta * 0.1).toFixed(2)));
        applyTheme();
        break;
      case "font-reset":
        settings.fontScale = 1;
        applyTheme();
        break;
      case "toggle-chart":
        st.showChart = !st.showChart;
        break;
      case "edit":
        openEditor(song);
        return;
      case "scroll":
        scrollRaf ? stopScroll() : startScroll();
        return;
      case "scroll-speed":
        settings.scrollSpeed = Math.min(SCROLL_SPEEDS.length - 1, Math.max(0, settings.scrollSpeed + delta));
        saveSettings();
        document.getElementById("scroll-speed").textContent = settings.scrollSpeed + 1;
        return;
      case "print":
        window.print();
        return;
      case "backup":
        backup();
        return;
      case "restore":
        restoreFile.click();
        return;
      case "share-lyrics":
        shareLyricsPack(collectionById[el.dataset.collection] || null);
        return;
      default:
        return;
    }
    saveSettings();
    const scrolling = !!scrollRaf;
    rerender();
    if (scrolling) startScroll();
  });

  app.addEventListener("change", (e) => {
    if (e.target.dataset.action !== "capo") return;
    const song = byId[location.hash.split("/")[2]];
    const v = e.target.value;
    songState(song.id).capo = v === "auto" ? "auto" : Number(v);
    saveSettings();
    rerender();
  });

  document.addEventListener("keydown", (e) => {
    if (editor.open || e.target.closest("input, textarea, select") || e.metaKey || e.ctrlKey || e.altKey) return;
    if (!location.hash.startsWith("#/song/")) return;
    const song = byId[location.hash.split("/")[2]];
    const list = song ? song.collection.songs : [];
    const idx = list.indexOf(song);
    if (e.key === "ArrowLeft" && list[idx - 1]) location.hash = `#/song/${list[idx - 1].id}`;
    else if (e.key === "ArrowRight" && list[idx + 1]) location.hash = `#/song/${list[idx + 1].id}`;
    else if (e.key === "s") scrollRaf ? stopScroll() : startScroll();
  });

  // Tapping the page while auto-scrolling pauses it.
  window.addEventListener("wheel", () => scrollRaf && stopScroll(), { passive: true });
  window.addEventListener("touchstart", (e) => {
    if (scrollRaf && !e.target.closest("[data-action]")) stopScroll();
  }, { passive: true });

  // private/ is gitignored, so this only finds lyrics when running from a local checkout.
  async function loadPrivateLyrics() {
    if (!["localhost", "127.0.0.1"].includes(location.hostname)) return;
    try {
      const res = await fetch("./private/lyrics.json", { cache: "no-store" });
      if (!res.ok) return;
      const incoming = (await res.json()).lyrics || {};
      // Local checkout: private/lyrics.json is the master copy, so refresh when it changes.
      const updated = Object.keys(incoming).filter(
        (id) => byId[id]?.copyrighted && typeof incoming[id] === "string" && lyrics[id] !== incoming[id],
      );
      if (!updated.length) return;
      updated.forEach((id) => (lyrics[id] = incoming[id]));
      saveLyrics();
      rerender();
    } catch {
      // No private lyrics file; nothing to load.
    }
  }

  applyTheme();
  route();
  loadPrivateLyrics();
})();
