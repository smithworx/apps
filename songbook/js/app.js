(function () {
  const { Chords, Sheet, SONGBOOK } = window;

  const SETTINGS_KEY = "songbook.settings.v1";
  const LYRICS_KEY = "songbook.lyrics.v1";
  const SCROLL_SPEEDS = [8, 14, 22, 32, 45, 60]; // pixels per second

  const songs = [];
  SONGBOOK.sections.forEach((section) => section.songs.forEach((song) => songs.push({ ...song, section })));
  const byId = Object.fromEntries(songs.map((s) => [s.id, s]));

  const settings = migrateSettings(
    Object.assign(
      { chords: true, charts: "guitar", fontScale: 1, theme: "auto", scrollSpeed: 2, perSong: {} },
      load(SETTINGS_KEY),
    ),
  );
  let lyrics = load(LYRICS_KEY) || {};
  let query = "";

  const app = document.getElementById("app");
  const editor = document.getElementById("editor");
  const editorText = document.getElementById("editor-text");
  const restoreFile = document.getElementById("restore-file");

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
    if (typeof raw.chords !== "boolean") raw.chords = true;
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
  function renderLyricLine(segments, display) {
    const hasChords = segments.some((s) => s.chord);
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
    return `<div class="line${hasChords ? "" : " no-chords"}">${html}</div>`;
  }

  function renderBars(bars, display) {
    return `<div class="bars">${bars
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

  function renderDiagrams(names) {
    const inst = settings.charts;
    if (inst === "hide") return "";
    const figures = names
      .map((name) => {
        const v = Chords.voicing(name, inst);
        if (!v) return "";
        return `<figure class="diagram"><figcaption>${esc(name)}</figcaption>${Chords.diagramSVG(name, v.frets)}</figure>`;
      })
      .join("");
    const note =
      inst === "banjo"
        ? `<p class="diagram-note">Open G tuning (gDGBD). Charts show strings 4 to 1; the 5th string rings open.</p>`
        : inst === "mandolin"
          ? `<p class="diagram-note">Standard GDAE tuning (same as violin). Each course is shown as one string.</p>`
          : "";
    return `<div class="diagrams" aria-label="${esc(chartLabel())} finger charts">${figures}${note}</div>`;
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

  // ---------- Home ----------
  function renderHome() {
    document.title = SONGBOOK.title;
    const q = query.trim().toLowerCase();
    let n = 0;
    const sectionsHtml = SONGBOOK.sections
      .map((section) => {
        const items = section.songs
          .map((song) => {
            n++;
            if (q && !song.title.toLowerCase().includes(q)) return "";
            const badge = song.copyrighted
              ? lyrics[song.id]
                ? `<span class="badge mine">Your lyrics</span>`
                : `<span class="badge">Chords only</span>`
              : "";
            return `<li><a href="#/song/${song.id}" class="song-link">
              <span class="num">${n}</span>
              <span class="song-title">${esc(song.title)}</span>
              ${badge}
              <span class="song-meta">${esc(song.key)} · ${esc(song.time)}</span>
            </a></li>`;
          })
          .join("");
        if (!items.trim()) return "";
        return `<section class="book-section">
          <h2>${esc(section.title)}</h2>
          <p class="blurb">${esc(section.blurb)}</p>
          <ol class="song-list">${items}</ol>
        </section>`;
      })
      .join("");

    app.innerHTML = `
      <header class="hero">
        <div class="hero-top">
          <a class="back" href="../">← Apps</a>
          ${themeButton()}
        </div>
        <p class="eyebrow">Lyrics & chords</p>
        <h1 class="title">${esc(SONGBOOK.title)}</h1>
        <p class="subtitle">A family singalong book. Change key, add a capo, and optionally show finger charts for guitar, ukulele, banjo, or mandolin.</p>
        <div class="hero-controls">
          <label class="search">
            <span class="sr-only">Find a song</span>
            <input id="search" type="search" placeholder="Find a song…" value="${esc(query)}" autocomplete="off" />
          </label>
        </div>
      </header>
      <div class="book">${sectionsHtml || `<p class="empty">No songs match “${esc(query)}”.</p>`}</div>
      <footer class="home-footer">
        <a class="btn ghost" href="#/print">Print the songbook</a>
        <button type="button" class="btn ghost" data-action="backup">Back up my lyrics</button>
        <button type="button" class="btn ghost" data-action="restore">Restore lyrics</button>
        <p class="fineprint">Songs marked “Chords only” are still under copyright, so their lyrics aren't included. You can add your own, and they stay in this browser only.</p>
      </footer>`;

    const search = document.getElementById("search");
    search.addEventListener("input", () => {
      query = search.value;
      const pos = search.selectionStart;
      renderHome();
      const again = document.getElementById("search");
      again.focus();
      again.setSelectionRange(pos, pos);
    });
  }

  // ---------- Song ----------
  function renderSong(song) {
    document.title = `${song.title} · ${SONGBOOK.title}`;
    const ctx = songContext(song);
    const { st, key, capo, suggested, shapeKey } = ctx;
    const idx = songs.indexOf(song);
    const prev = songs[idx - 1];
    const next = songs[idx + 1];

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
    if (song.copyrighted && !ctx.chordsOn) {
      notice = `<div class="notice">
          <p>${ctx.userLyrics ? "Showing your lyrics, saved in this browser." : "Lyrics for this song aren't included because it's still under copyright. Add your own and they'll show here."}</p>
          <div class="notice-actions"><button type="button" class="btn small" data-action="edit">${ctx.userLyrics ? "Edit my lyrics" : "Add lyrics"}</button></div>
        </div>`;
    } else if (song.copyrighted) {
      notice = ctx.userLyrics
        ? `<div class="notice">
            <p>${st.showChart ? "Showing the chord chart." : "Showing your lyrics, saved in this browser."}</p>
            <div class="notice-actions">
              <button type="button" class="btn small" data-action="edit">Edit my lyrics</button>
              <button type="button" class="btn ghost small" data-action="toggle-chart">${st.showChart ? "Show my lyrics" : "Show chord chart"}</button>
            </div>
          </div>`
        : `<div class="notice">
            <p>This song is still under copyright, so only the chords and song structure are here. Add your own lyrics and they'll be saved in this browser only.</p>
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
          <a class="back chrome-back" href="#/">← Songs</a>
          <div class="chrome-title-wrap">
            <p class="chrome-title">${esc(song.title)}</p>
            <button type="button" class="chrome-summary" data-action="toggle-settings" aria-expanded="true" title="Show or hide settings">
              <span class="chrome-summary-text">${esc(settingsSummary)}</span>
              <span class="chrome-chevron" aria-hidden="true">▾</span>
            </button>
          </div>
          <span class="topbar-nav chrome-nav">
            ${prev ? `<a class="btn ghost small" href="#/song/${prev.id}" title="${esc(prev.title)}">‹</a>` : ""}
            ${next ? `<a class="btn ghost small" href="#/song/${next.id}" title="${esc(next.title)}">›</a>` : ""}
          </span>
        </div>

        <div class="toolbar" id="song-toolbar" role="toolbar" aria-label="Song controls">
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
        <p class="eyebrow">${esc(song.section.title)}</p>
        <h1 class="song-name">${esc(song.title)}</h1>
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
      <article class="sheet">${renderSections(ctx.sections, ctx.display, ctx.chordsOn)}</article>

      <nav class="song-foot">
        ${prev ? `<a class="foot-link" href="#/song/${prev.id}"><small>Previous</small>${esc(prev.title)}</a>` : "<span></span>"}
        ${next ? `<a class="foot-link next" href="#/song/${next.id}"><small>Next</small>${esc(next.title)}</a>` : "<span></span>"}
      </nav>`;

    bindSongChrome();
  }

  // Sticky title + collapsible settings while reading a song.
  let songChromeCleanup = null;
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
    let pinnedOpen = false;

    const paint = () => {
      const collapsed = scrolled && !pinnedOpen;
      sticky.classList.toggle("is-scrolled", scrolled);
      sticky.classList.toggle("is-collapsed", collapsed);
      summaryBtn.setAttribute("aria-expanded", String(!collapsed));
    };

    // Threshold uses only the thin chrome bar (not the expandable toolbar), with
    // hysteresis so opening/closing settings can't flip scrolled on and off.
    const sync = () => {
      const line = chrome.getBoundingClientRect().bottom;
      const top = title.getBoundingClientRect().top;
      const next = scrolled ? top <= line + 28 : top <= line;
      if (next === scrolled) return;
      scrolled = next;
      if (!scrolled) pinnedOpen = false;
      paint();
    };

    const onToggle = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!scrolled) return;
      pinnedOpen = !pinnedOpen;
      paint();
    };

    const onToolbarPointer = () => {
      if (!(scrolled && !pinnedOpen)) return;
      pinnedOpen = true;
      paint();
    };

    const onIntentionalScroll = () => {
      if (!pinnedOpen) return;
      pinnedOpen = false;
      paint();
    };

    summaryBtn.addEventListener("click", onToggle);
    toolbar.addEventListener("pointerdown", onToolbarPointer);
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    window.addEventListener("wheel", onIntentionalScroll, { passive: true });
    window.addEventListener("touchmove", onIntentionalScroll, { passive: true });
    sync();

    songChromeCleanup = () => {
      summaryBtn.removeEventListener("click", onToggle);
      toolbar.removeEventListener("pointerdown", onToolbarPointer);
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      window.removeEventListener("wheel", onIntentionalScroll);
      window.removeEventListener("touchmove", onIntentionalScroll);
      songChromeCleanup = null;
    };
  }

  // ---------- Print all ----------
  function renderPrint() {
    document.title = `${SONGBOOK.title} (print)`;
    const toc = SONGBOOK.sections
      .map(
        (section) =>
          `<li><strong>${esc(section.title)}</strong><ol>${section.songs
            .map((s) => `<li>${esc(s.title)}</li>`)
            .join("")}</ol></li>`,
      )
      .join("");
    const pages = songs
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
        <a class="back" href="#/">← All songs</a>
        <span class="topbar-nav toolbar-print">
          ${viewToggle()}
          ${settings.chords ? chartsToggle() : ""}
          <button type="button" class="btn primary small" data-action="print">Print</button>
        </span>
      </nav>
      <section class="print-cover">
        <h1 class="title">${esc(SONGBOOK.title)}</h1>
        <p class="subtitle">${printSub}</p>
        <ol class="toc">${toc}</ol>
      </section>
      ${pages}`;
  }

  // ---------- Router ----------
  function route() {
    stopScroll();
    if (songChromeCleanup) songChromeCleanup();
    const hash = location.hash.replace(/^#\/?/, "");
    const [view, id] = hash.split("/");
    if (view === "song" && byId[id]) {
      renderSong(byId[id]);
      requestWakeLock();
    } else if (view === "print") {
      renderPrint();
      releaseWakeLock();
    } else {
      renderHome();
      releaseWakeLock();
    }
  }

  function rerender(keepScroll = true) {
    const y = window.scrollY;
    route();
    if (keepScroll) window.scrollTo(0, y);
  }

  window.addEventListener("hashchange", () => {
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

  // ---------- Backup / restore ----------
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
      const known = Object.keys(incoming).filter((id) => byId[id]?.copyrighted && typeof incoming[id] === "string");
      known.forEach((id) => (lyrics[id] = incoming[id]));
      saveLyrics();
      alert(`Restored lyrics for ${known.length} song${known.length === 1 ? "" : "s"}.`);
      rerender();
    } catch (err) {
      alert(`Couldn't restore: ${err.message}`);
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
    const idx = songs.indexOf(byId[location.hash.split("/")[2]]);
    if (e.key === "ArrowLeft" && songs[idx - 1]) location.hash = `#/song/${songs[idx - 1].id}`;
    else if (e.key === "ArrowRight" && songs[idx + 1]) location.hash = `#/song/${songs[idx + 1].id}`;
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
      const added = Object.keys(incoming).filter(
        (id) => byId[id]?.copyrighted && typeof incoming[id] === "string" && !lyrics[id],
      );
      if (!added.length) return;
      added.forEach((id) => (lyrics[id] = incoming[id]));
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
