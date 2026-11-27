(function () {
  "use strict";

  const STATE_KEY = "feud:state:v1";
  const HISTORY_KEY = "feud:history:v1";
  const PLAYED_KEY = "feud:played:v1";
  const HISTORY_LIMIT = 40;
  const DEFAULT_MULTS = [1, 1, 1, 2, 3];
  const FAST_MONEY_TARGET = 200;
  const FAST_MONEY_SECONDS = [20, 25];

  const games = window.FEUD_GAMES || [];
  const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel("feud") : null;
  const listeners = new Set();

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function getGame(id) {
    return games.find((g) => g.id === id) || null;
  }

  function multFor(game, i) {
    return game.rounds[i].mult || DEFAULT_MULTS[i] || 1;
  }

  function freshRound(game, i) {
    return {
      revealed: game.rounds[i].answers.map(() => false),
      strikes: 0,
      control: null,
      bank: 0,
      stage: "ready",
      awardedTo: null,
    };
  }

  function freshFastMoney() {
    const blank = () =>
      Array.from({ length: 5 }, () => ({ text: "", points: 0, set: false, shownText: false, shownPoints: false }));
    return { player: 0, entries: [blank(), blank()], hideP1: false, timer: null };
  }

  function create(gameId, names) {
    const game = getGame(gameId);
    if (!game) throw new Error("Unknown game: " + gameId);
    return {
      v: 1,
      gameId,
      teams: names.map((name) => ({ name, score: 0 })),
      roundIndex: 0,
      screen: "logo",
      round: freshRound(game, 0),
      fm: null,
      fx: { id: uid(), at: Date.now(), events: [] },
      updatedAt: Date.now(),
    };
  }

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* storage full or blocked: the in-memory broadcast still works */
    }
  }

  function load() {
    const s = read(STATE_KEY, null);
    return s && s.v === 1 && getGame(s.gameId) ? s : null;
  }

  function fmTotals(fm) {
    const sum = (list, onlyShown) =>
      list.reduce((t, e) => t + (onlyShown ? (e.shownPoints ? e.points : 0) : e.set ? e.points : 0), 0);
    if (!fm) return { p1: 0, p2: 0, total: 0, shown: 0 };
    const p1 = sum(fm.entries[0], false);
    const p2 = sum(fm.entries[1], false);
    return { p1, p2, total: p1 + p2, shown: sum(fm.entries[0], true) + sum(fm.entries[1], true) };
  }

  function reduce(prev, action) {
    const s = clone(prev);
    const game = getGame(s.gameId);
    const r = s.round;
    const q = game.rounds[s.roundIndex];
    const m = multFor(game, s.roundIndex);
    const events = [];
    const other = (t) => (t === 0 ? 1 : 0);

    const award = (team) => {
      s.teams[team].score += r.bank;
      r.awardedTo = team;
      r.stage = "done";
      events.push({ kind: "win", team, amount: r.bank });
    };

    const startRound = (i) => {
      s.roundIndex = i;
      s.round = freshRound(game, i);
      s.screen = "round";
      events.push({ kind: "intro" });
    };

    switch (action.type) {
      case "go": {
        if (s.screen === "logo") {
          startRound(s.roundIndex);
        } else if (s.screen === "round") {
          if (r.stage === "ready") {
            r.stage = "faceoff";
            events.push({ kind: "question" });
          } else if (r.stage === "done") {
            return reduce(prev, { type: "next" });
          } else {
            return null;
          }
        } else {
          return null;
        }
        break;
      }

      case "reveal": {
        const i = action.i;
        if (s.screen !== "round" || i < 0 || i >= q.answers.length || r.revealed[i]) return null;
        if (r.stage === "ready") r.stage = "faceoff";
        r.revealed[i] = true;
        const banking = r.stage === "faceoff" || r.stage === "play" || r.stage === "steal";
        if (banking) r.bank += q.answers[i].p * m;
        events.push({ kind: "reveal", i, points: q.answers[i].p });
        if (r.stage === "steal") award(other(r.control));
        else if (r.stage === "play" && r.revealed.every(Boolean)) award(r.control);
        break;
      }

      case "strike": {
        if (s.screen === "fastmoney") {
          events.push({ kind: "strike", count: 1 });
          break;
        }
        if (s.screen !== "round") return null;
        if (r.stage === "play") {
          r.strikes = Math.min(3, r.strikes + 1);
          events.push({ kind: "strike", count: r.strikes });
          if (r.strikes >= 3) {
            r.stage = "steal";
            events.push({ kind: "steal", team: other(r.control) });
          }
        } else if (r.stage === "steal") {
          events.push({ kind: "strike", count: 1 });
          award(r.control);
        } else {
          if (r.stage === "ready") r.stage = "faceoff";
          events.push({ kind: "strike", count: 1 });
        }
        break;
      }

      case "control": {
        if (s.screen !== "round" || !["ready", "faceoff", "play"].includes(r.stage)) return null;
        if (r.control === action.team && r.stage === "play") return null;
        r.control = action.team;
        r.stage = "play";
        events.push({ kind: "control", team: action.team });
        break;
      }

      case "stealFail": {
        if (r.stage !== "steal") return null;
        award(r.control);
        break;
      }

      case "stealWin": {
        if (r.stage !== "steal") return null;
        award(other(r.control));
        break;
      }

      case "award": {
        if (s.screen !== "round" || r.stage === "done") return null;
        if (r.control === null) r.control = action.team;
        award(action.team);
        break;
      }

      case "revealAll": {
        if (s.screen !== "round") return null;
        const hidden = r.revealed.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
        if (!hidden.length) return null;
        hidden.forEach((i) => (r.revealed[i] = true));
        if (r.stage !== "done") r.stage = "done";
        events.push({ kind: "revealAll", indexes: hidden });
        break;
      }

      case "next": {
        if (s.roundIndex < game.rounds.length - 1) {
          startRound(s.roundIndex + 1);
        } else {
          s.screen = "final";
          events.push({ kind: "final" });
        }
        break;
      }

      case "gotoRound": {
        if (action.i < 0 || action.i >= game.rounds.length) return null;
        startRound(action.i);
        break;
      }

      case "screen": {
        if (s.screen === action.screen) return null;
        s.screen = action.screen;
        if (action.screen === "final") events.push({ kind: "final" });
        if (action.screen === "logo") events.push({ kind: "intro" });
        break;
      }

      case "adjust": {
        const t = s.teams[action.team];
        t.score = Math.max(0, t.score + action.delta);
        break;
      }

      case "rename": {
        const name = String(action.name || "").trim().slice(0, 20);
        if (!name || s.teams[action.team].name === name) return null;
        s.teams[action.team].name = name;
        break;
      }

      case "fmStart": {
        s.screen = "fastmoney";
        if (!s.fm) s.fm = freshFastMoney();
        events.push({ kind: "intro" });
        break;
      }

      case "fmReset": {
        s.fm = freshFastMoney();
        break;
      }

      case "fmPlayer": {
        s.fm.player = action.player;
        s.fm.hideP1 = action.player === 1;
        s.fm.timer = null;
        break;
      }

      case "fmHide": {
        s.fm.hideP1 = !!action.hide;
        break;
      }

      case "fmSet": {
        const e = s.fm.entries[action.player][action.q];
        e.text = String(action.text || "").slice(0, 28);
        e.points = Math.max(0, Math.min(100, Number(action.points) || 0));
        e.set = true;
        break;
      }

      case "fmPass": {
        const e = s.fm.entries[action.player][action.q];
        e.text = "";
        e.points = 0;
        e.set = true;
        break;
      }

      case "fmRevealPlayer": {
        const p = action.player;
        const before = fmTotals(s.fm).shown;
        const qs = [];
        s.fm.entries[p].forEach((e, q) => {
          if (!e.set) Object.assign(e, { text: "", points: 0, set: true });
          if (!e.shownPoints) {
            e.shownText = true;
            e.shownPoints = true;
            qs.push(q);
          }
        });
        if (!qs.length) return null;
        if (p === 1) s.fm.hideP1 = false;
        s.fm.timer = null;
        const after = fmTotals(s.fm).shown;
        events.push({ kind: "fmRevealPlayer", player: p, qs, before });
        if (before < FAST_MONEY_TARGET && after >= FAST_MONEY_TARGET) events.push({ kind: "fmWin" });
        break;
      }

      case "fmClear": {
        s.fm.entries[action.player][action.q] = { text: "", points: 0, set: false, shownText: false, shownPoints: false };
        break;
      }

      case "fmShow": {
        const e = s.fm.entries[action.player][action.q];
        if (!e.set) return null;
        if (action.player === 0) s.fm.hideP1 = false;
        if (!e.shownText) {
          e.shownText = true;
          events.push({ kind: "fmText", player: action.player, q: action.q });
        } else if (!e.shownPoints) {
          const before = fmTotals(s.fm).shown;
          e.shownPoints = true;
          const after = fmTotals(s.fm).shown;
          events.push({ kind: e.points > 0 ? "fmPoints" : "fmZero", player: action.player, q: action.q });
          if (before < FAST_MONEY_TARGET && after >= FAST_MONEY_TARGET) events.push({ kind: "fmWin" });
        } else {
          return null;
        }
        break;
      }

      case "fmTimer": {
        s.fm.timer = { endsAt: Date.now() + action.seconds * 1000, seconds: action.seconds };
        events.push({ kind: "timerStart" });
        break;
      }

      case "fmTimerStop": {
        if (!s.fm.timer) return null;
        s.fm.timer = null;
        break;
      }

      default:
        return null;
    }

    s.fx = { id: uid(), at: Date.now(), events };
    return s;
  }

  function notify(state) {
    listeners.forEach((fn) => fn(state));
  }

  function commit(next) {
    next.updatedAt = Date.now();
    write(STATE_KEY, next);
    if (channel) channel.postMessage({ type: "state", state: next });
    notify(next);
    return next;
  }

  function dispatch(action) {
    if (action.type === "undo") return undo();
    const prev = load();
    if (!prev) return null;
    const next = reduce(prev, action);
    if (!next) return prev;
    const history = read(HISTORY_KEY, []);
    history.push(prev);
    while (history.length > HISTORY_LIMIT) history.shift();
    write(HISTORY_KEY, history);
    return commit(next);
  }

  function undo() {
    const history = read(HISTORY_KEY, []);
    const prev = history.pop();
    if (!prev) return load();
    write(HISTORY_KEY, history);
    prev.fx = { id: uid(), at: Date.now(), events: [{ kind: "undo" }] };
    return commit(prev);
  }

  function canUndo() {
    return read(HISTORY_KEY, []).length > 0;
  }

  function start(gameId, names) {
    write(HISTORY_KEY, []);
    markPlayed(gameId);
    return commit(create(gameId, names));
  }

  function clear() {
    localStorage.removeItem(STATE_KEY);
    localStorage.removeItem(HISTORY_KEY);
    if (channel) channel.postMessage({ type: "clear" });
    notify(null);
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  if (channel) {
    channel.onmessage = (ev) => {
      if (!ev.data) return;
      if (ev.data.type === "state") notify(ev.data.state);
      if (ev.data.type === "clear") notify(null);
    };
  } else {
    window.addEventListener("storage", (ev) => {
      if (ev.key === STATE_KEY) notify(ev.newValue ? load() : null);
    });
  }

  function played() {
    return read(PLAYED_KEY, []);
  }

  function markPlayed(id) {
    const list = played().filter((x) => x !== id);
    list.push(id);
    write(PLAYED_KEY, list);
  }

  function openBoard() {
    const w = window.open("board.html", "feudBoard", "popup,width=1280,height=760");
    if (w) w.focus();
    return w;
  }

  function isTyping(ev) {
    const t = ev.target;
    return t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
  }

  // Shared shortcuts for host and board. Returns true if the key was handled.
  // mirror: the host faces the room, so their left is the TV's right.
  function handleKey(ev, { mirror = false } = {}) {
    if (ev.metaKey || ev.ctrlKey || ev.altKey || isTyping(ev)) return false;
    const s = load();
    if (!s) return false;
    const k = ev.key.toLowerCase();
    if (/^[1-8]$/.test(k)) {
      dispatch({ type: "reveal", i: Number(k) - 1 });
    } else if (k === "x") {
      dispatch({ type: "strike" });
    } else if (k === " " || k === "enter") {
      dispatch({ type: "go" });
    } else if (k === "u") {
      dispatch({ type: "undo" });
    } else if (k === "arrowleft") {
      dispatch({ type: "control", team: mirror ? 1 : 0 });
    } else if (k === "arrowright") {
      dispatch({ type: "control", team: mirror ? 0 : 1 });
    } else {
      return false;
    }
    ev.preventDefault();
    return true;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }

  window.Feud = {
    games,
    getGame,
    multFor,
    create,
    start,
    load,
    clear,
    dispatch,
    undo,
    canUndo,
    subscribe,
    played,
    markPlayed,
    openBoard,
    handleKey,
    fmTotals,
    escapeHtml,
    FAST_MONEY_TARGET,
    FAST_MONEY_SECONDS,
  };
})();
