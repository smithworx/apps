// Parses the ChordPro-style song format described in data/songs.js.
(function (root) {
  const CHORD_TAG = /\[([^\]]*)\]/g;

  function parseLyricLine(line) {
    const segments = [];
    let chord = null;
    let last = 0;
    CHORD_TAG.lastIndex = 0;
    let m;
    while ((m = CHORD_TAG.exec(line))) {
      const text = line.slice(last, m.index);
      if (text || chord != null) segments.push({ chord, text });
      chord = m[1].trim() || null;
      last = CHORD_TAG.lastIndex;
    }
    segments.push({ chord, text: line.slice(last) });
    return segments;
  }

  function parseBars(line) {
    return line
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((cell) => cell.trim().split(/\s+/).filter(Boolean));
  }

  function parse(text) {
    const sections = [];
    let current = null;
    const ensure = () => {
      if (!current) {
        current = { title: null, chorus: false, lines: [] };
        sections.push(current);
      }
      return current;
    };

    for (const raw of String(text).split(/\r?\n/)) {
      const line = raw.replace(/\s+$/, "");
      const trimmed = line.trim();
      if (!trimmed) continue;

      if (trimmed.startsWith("#")) {
        const title = trimmed.replace(/^#+\s*/, "");
        current = { title, chorus: /chorus|refrain/i.test(title), lines: [] };
        sections.push(current);
      } else if (trimmed.startsWith("@")) {
        const name = trimmed.slice(1).trim().toLowerCase();
        const source = sections.find((s) => s.title && s.title.toLowerCase() === name && !s.repeat);
        if (source) {
          sections.push({ ...source, repeat: true });
          current = null;
        } else {
          ensure().lines.push({ type: "note", text: `(${trimmed.slice(1).trim()})` });
        }
      } else if (trimmed.startsWith(">")) {
        ensure().lines.push({ type: "note", text: trimmed.replace(/^>\s*/, "") });
      } else if (trimmed.startsWith("|")) {
        ensure().lines.push({ type: "bars", bars: parseBars(trimmed) });
      } else {
        ensure().lines.push({ type: "lyric", segments: parseLyricLine(line) });
      }
    }
    return sections;
  }

  function chordsIn(sections) {
    const seen = [];
    for (const section of sections) {
      for (const line of section.lines) {
        const names =
          line.type === "lyric"
            ? line.segments.map((s) => s.chord).filter(Boolean)
            : line.type === "bars"
              ? line.bars.flat()
              : [];
        for (const n of names) if (!seen.includes(n)) seen.push(n);
      }
    }
    return seen;
  }

  root.Sheet = { parse, chordsIn };
})(typeof window !== "undefined" ? window : globalThis);
