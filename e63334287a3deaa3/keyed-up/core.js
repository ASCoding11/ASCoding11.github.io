/*
 * Keyed Up: the pure rules (no DOM, no network), in the page as window.KU and in node as module.exports (tests/).
 * The typing engine, speed and accuracy, computer racers as a pure function of time, finishing order, the typing
 * handicap, and the strict cleaner for the round state another player's page sends.
 */
(function (root) {
  'use strict';

  var COLORS = ['#EFE7D6', '#E8552D', '#2A9D8F', '#D9A21B', '#2F4C7A', '#7B4B7E', '#6FB3DE', '#8A8F3C']; // cream, orange, teal, mustard, navy, plum, sky, olive
  var KINDS = ['s', 'w', 'n'];                 // sentences, common words, numbers & symbols
  var LENS = ['short', 'medium', 'long'];
  var LEVELS = { match: 0, easy: 20, medium: 40, hard: 65, pro: 95 };
  var COUNT_MS = 4000, AFTER_FIRST_MS = 60000, MAX_RACE_MS = 600000, END_GRACE_MS = 1500, MAX_WRONG = 6, MAX_RACERS = 8;
  var TOP_WPM = 260;                           // faster than this is shown, never saved or sent to a board
  var BOT_NAMES = ['Clicky', 'Spacebar', 'Dot', 'Enter', 'Tabby', 'Shifty', 'Backslash', 'Capslock', 'Tilde', 'Escape', 'Pip', 'Carriage'];

  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var num = function (v, a, b, d) { v = typeof v === 'number' ? v : NaN; return isFinite(v) ? clamp(v, a, b) : d; };
  var isObj = function (v) { return !!v && typeof v === 'object' && !Array.isArray(v); };
  var idOk = function (s) { return typeof s === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(s) && !(s in {}); }; // (never a name every object already has)
  var hexOk = function (c) { return typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c); };
  var txt = function (v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n); };

  // ---------------- typing ----------------
  // Phone keyboards and Macs swap in "smart" characters: every one of them counts as the plain key it came from.
  function norm(s) {
    return String(s == null ? '' : s)
      .replace(/[\u2018\u2019\u201A\u201B\u2032\u00B4]/g, "'")
      .replace(/[\u201C\u201D\u201E\u201F\u2033\u00AB\u00BB]/g, '"')
      .replace(/[\u2010-\u2015\u2212]/g, '-')
      .replace(/[\u00A0\u2000-\u200A\u202F\u205F\u3000\t\r\n]/g, ' ')
      .replace(/\u2026/g, '...')
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      // accents too: the passages have none, and a held key on a Mac or a Spanish phone's suggestions put them in
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  // What changed between two values of the text box: how many characters went from the end, and what was added (as plain keys).
  // iOS turns two spaces into ". " (and two hyphens into a long dash): that is read as the one key that was pressed.
  // A letter only swapped for its accented self (e for \u00E9) is no change at all.
  function inputDiff(prev, next) {
    var same = function () { var i = 0, n = Math.min(prev.length, next.length); while (i < n && prev.charCodeAt(i) === next.charCodeAt(i)) i++; return i; };
    var i = same(), back = prev.length - i, ins = next.slice(i);
    if (back === 1 && prev.charAt(i) === ' ' && ins === '. ') return { back: 0, ins: ' ' };
    if (back === 1 && prev.charAt(i) === '-' && ins === '\u2014') return { back: 0, ins: '-' };
    prev = norm(prev); next = norm(next); i = same();
    return { back: prev.length - i, ins: next.slice(i) };
  }

  // The passage being typed. pos is how many letters are right (and where the next one goes), wrong is what was typed
  // after a mistake (it blocks until it is backspaced). start: the handicap head start (those letters count as done,
  // never as typed).
  function Typer(text, start) {
    this.text = String(text);
    this.start = clamp(start | 0, 0, Math.max(0, this.text.length - 1));
    this.pos = this.start;
    this.wrong = '';
    this.right = 0;      // key presses that were right
    this.all = 0;        // all key presses (not backspaces)
    this.missed = {};    // expected letter -> times it was typed wrong
  }
  Object.defineProperty(Typer.prototype, 'done', { get: function () { return this.pos >= this.text.length; } });
  Object.defineProperty(Typer.prototype, 'typed', { get: function () { return this.pos - this.start; } });
  // Backspace stops at the start of the current word: a word that was finished stays finished.
  Typer.prototype.floor = function () { return Math.max(this.start, this.pos ? this.text.lastIndexOf(' ', this.pos - 1) + 1 : 0); };
  // One character (already normalised). Returns 'ok', 'word' (ok and it ended a word), 'err', or '' (ignored).
  Typer.prototype.type = function (ch) {
    if (this.done || !ch) return '';
    this.all++;
    var want = this.text.charAt(this.pos);
    if (!this.wrong && ch === want) {
      this.pos++; this.right++;
      return ch === ' ' || this.done ? 'word' : 'ok';
    }
    if (!this.wrong) this.missed[want] = (this.missed[want] || 0) + 1;
    if (this.wrong.length < MAX_WRONG) this.wrong += ch;
    return 'err';
  };
  Typer.prototype.back = function () {
    if (this.done) return false;
    if (this.wrong) { this.wrong = this.wrong.slice(0, -1); return true; }
    if (this.pos > this.floor()) { this.pos--; return true; }
    return false;
  };
  function topMissed(missed, n) {
    return Object.keys(missed).sort(function (a, b) { return missed[b] - missed[a] || (a < b ? -1 : 1); }).slice(0, n || 3)
      .map(function (k) { return { k: k, n: missed[k] }; });
  }

  function wpm(chars, ms) { return ms > 0 && chars > 0 ? (chars / 5) / (ms / 60000) : 0; }
  function accuracy(right, all) { return all > 0 ? clamp(right / all, 0, 1) * 100 : 100; }

  // ---------------- computer racers ----------------
  function rng(seed) { var a = seed >>> 0; return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // Where a computer racer is, ms after GO: a steady pace at its wpm with two slow swells on top (never going
  // backwards) after a short reaction time. Pure, so every screen and a new host agree.
  function botRaw(bot, ms) {
    var r = rng(bot.seed), delay = 0.25 + r() * 0.5, p1 = r() * 6.283, p2 = r() * 6.283, w1 = 0.45 + r() * 0.4, w2 = 1.3 + r() * 0.9;
    var f = Math.max(0, ms / 1000 - delay);
    return bot.wpm * 5 / 60 * (f + (0.35 / w1) * (Math.sin(w1 * f + p1) - Math.sin(p1)) + (0.25 / w2) * (Math.sin(w2 * f + p2) - Math.sin(p2)));
  }
  function botChars(bot, ms, len, start) {
    start = start || 0;
    return clamp(start + Math.floor(botRaw(bot, ms)), start, len);
  }
  function botFinish(bot, len, start) {
    var need = len - (start || 0);
    if (need <= 0) return 0;
    var lo = 0, hi = 1000;
    while (Math.floor(botRaw(bot, hi)) < need && hi < 1e8) hi *= 2;
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (Math.floor(botRaw(bot, m)) >= need) hi = m; else lo = m; }
    return hi;
  }
  // The ghost: your own best, at an even pace.
  function ghostChars(best, ms, len) { return clamp(Math.floor(best * 5 * Math.max(0, ms) / 60000), 0, len); }

  function matchWpm(recent) {
    var a = (Array.isArray(recent) ? recent : []).filter(function (v) { return typeof v === 'number' && v > 0 && v <= TOP_WPM; }).slice(-5);
    return a.length ? a.reduce(function (s, v) { return s + v; }, 0) / a.length : 35;
  }
  // n computer racers around a level (rnd: Math.random or a seeded one).
  function makeBots(n, level, recent, rnd, avoidColors) {
    var base = LEVELS[level] || matchWpm(recent), bots = [], names = BOT_NAMES.slice();
    var spread = [0.98, 0.86, 1.1, 0.92, 1.04, 0.8, 1.16];
    var free = COLORS.filter(function (c) { return (avoidColors || []).indexOf(c) < 0; });
    for (var i = 0; i < n; i++) {
      var name = names.splice(Math.floor(rnd() * names.length), 1)[0];
      bots.push({ id: 'b' + (i + 1), n: name, c: free.length ? free[i % free.length] : COLORS[i % COLORS.length], wpm: Math.round(clamp(base * spread[i % spread.length] * (0.97 + rnd() * 0.06), 10, 220)), seed: Math.floor(rnd() * 4294967295) >>> 0 });
    }
    return bots;
  }

  // ---------------- finishing ----------------
  // rows: {id, ms (time of the last letter after GO, 0: didn't finish), ch (letters done)}. Finishers by time, then
  // everyone else by how far they got.
  function rank(rows) {
    return rows.slice().sort(function (a, b) {
      if (!!a.ms !== !!b.ms) return a.ms ? -1 : 1;
      if (a.ms && a.ms !== b.ms) return a.ms - b.ms;
      if (!a.ms && a.ch !== b.ch) return b.ch - a.ch;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
  }
  // The race ends a minute after the first finisher, ten minutes after GO at the latest (times on the server clock).
  function deadline(t0, firstMs) { return t0 + (firstMs > 0 ? Math.min(MAX_RACE_MS, firstMs + AFTER_FIRST_MS) : MAX_RACE_MS); }

  // A player's progress in their own node: "<raceId>|<correct letters>|<wrong now>|<finish ms or 0>|<right>|<all>".
  function makeP(raceId, t, finishMs) { return [raceId, t.pos, t.wrong.length, finishMs | 0, t.right, t.all].join('|'); }
  function parseP(s, raceId, len) {
    if (typeof s !== 'string' || s.length > 80) return null;
    var f = s.split('|');
    if (f.length !== 6 || f.some(function (x) { return !/^\d{1,12}$/.test(x); }) || +f[0] !== raceId) return null;
    var ch = clamp(+f[1], 0, len);
    return { ch: ch, wrong: clamp(+f[2], 0, MAX_WRONG), ms: ch >= len ? clamp(+f[3], 0, MAX_RACE_MS + END_GRACE_MS) : 0, right: clamp(+f[4], 0, 1e5), all: clamp(+f[5], 0, 1e5) };
  }

  // ---------------- the typing handicap ----------------
  var HC_MIN = 5, HC_MAX = 200, HC_PART = 0.25;
  // A player's node: "<w>.<s>.<n>" whole numbers. Anything else counts as none.
  function parseHC(s) {
    var m = typeof s === 'string' && /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s);
    if (!m) return null;
    var o = { w: +m[1], s: +m[2], n: +m[3] };
    return KINDS.every(function (k) { return o[k] >= HC_MIN && o[k] <= HC_MAX; }) ? o : null;
  }
  // The saved record {v:1, w, s, n, t, r}. Old or broken values are ignored.
  function cleanHCSave(o) {
    if (!isObj(o) || o.v !== 1 || !KINDS.every(function (k) { return typeof o[k] === 'number' && o[k] >= HC_MIN && o[k] <= HC_MAX; })) return null;
    return { v: 1, w: o.w, s: o.s, n: o.n, t: num(o.t, 0, 1e15, 0), r: num(o.r, 0, 1e9, 0) };
  }
  function hcString(o) { return o ? ['w', 's', 'n'].map(function (k) { return Math.round(clamp(o[k], HC_MIN, HC_MAX)); }).join('.') : ''; }
  // The one big number: sentences weigh half, words and numbers a quarter each.
  function hcNumber(o) { return o ? (o.s * 2 + o.w + o.n) / 4 : 0; }
  // After a race: 40 % of the way up when it was beaten, 10 % of the way down when slower.
  function moveBase(base, result) { return clamp(base + (result - base) * (result > base ? 0.4 : 0.1), HC_MIN, HC_MAX); }
  // How fast each kind of text goes for the same typist, against sentences.
  var RATIO = { s: 1, w: 1.05, n: 0.6 };
  // Recent speeds as if every one had been on this kind of text (kinds: what each was on; unknown counts as sentences).
  function recentAs(recent, kinds, kind) {
    var a = Array.isArray(recent) ? recent : [], k = Array.isArray(kinds) && kinds.length === a.length ? kinds : [];
    return a.map(function (v, i) { return typeof v === 'number' && v > 0 && v <= TOP_WPM ? v * RATIO[kind] / (KINDS.indexOf(k[i]) >= 0 ? RATIO[k[i]] : 1) : 0; }).filter(function (v) { return v > 0; });
  }
  // A handicap from one speed on one kind of text.
  function hcFrom(wpm, kind) {
    var o = { v: 1, t: 0, r: 0 };
    KINDS.forEach(function (k) { o[k] = Math.round(clamp(wpm * RATIO[k] / RATIO[kind], HC_MIN, HC_MAX)); });
    return o;
  }
  function hcFromRecent(recent, kinds) {
    var a = recentAs(recent, kinds, 's').slice(-5);
    return a.length < 3 ? null : hcFrom(a.reduce(function (s, v) { return s + v; }, 0) / a.length, 's');
  }
  // From the typing test, by: kind -> {wpm, chars}. A round of under 5 letters says nothing (short lists those kinds, and
  // there is no handicap), and no round counts for less than 40 % of the best one: nobody is given a head start for sitting one out.
  var ROUND_MIN = 5, ROUND_PART = 0.4;
  function hcFromTest(by) {
    var short = KINDS.filter(function (k) { return !by[k] || !(by[k].chars >= ROUND_MIN); }), best = 0, o = { v: 1, t: 0, r: 0 };
    if (short.length) return { hc: null, short: short };
    KINDS.forEach(function (k) { best = Math.max(best, by[k].wpm); });
    KINDS.forEach(function (k) { o[k] = Math.round(clamp(Math.max(by[k].wpm, best * ROUND_PART), HC_MIN, HC_MAX) * 10) / 10; });
    return { hc: o, short: [] };
  }
  // Where a racer starts so everyone at their usual speed finishes together: they type L x (base / fastest base)
  // letters, at least a quarter, from the start of a word.
  function handicapStart(text, base, maxBase) {
    var L = text.length;
    if (!(base > 0) || !(maxBase > 0) || base >= maxBase) return 0;
    var latest = L - Math.ceil(L * HC_PART), want = clamp(Math.round(L * (1 - base / maxBase)), 0, latest);
    var before = want > 0 ? text.lastIndexOf(' ', want - 1) + 1 : 0, after = text.indexOf(' ', want - 1) + 1;
    return after > 0 && after <= latest && after - want < want - before ? after : before;
  }

  // What a race may leave behind on this computer. It only takes what this page saw itself, so a host's account of the race
  // can't write into anybody's records. run: local (the last letter was typed here), typed (letters, a head start not counted),
  // ms (own time from GO to it), late (ms since GO when time ran out before the end, else 0).
  // w the speed; board: it counts as a race, a recent speed and a best; learn: the speed the handicap moves by (0: none).
  function keep(run) {
    var w = run.local ? Math.round(wpm(run.typed, run.ms) * 10) / 10 : 0, slow = run.late > 0 && run.typed >= 100 ? wpm(run.typed, run.late) : 0;
    return { w: w, board: w > 0 && w <= TOP_WPM && run.typed >= 100, learn: run.local ? (w <= TOP_WPM && run.typed >= 25 ? w : 0) : slow <= TOP_WPM ? slow : 0 };
  }

  // ---------------- the typing test ----------------
  function median(a) { var s = a.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  // times: letter -> [ms before it was typed]. The slowest keys, at least 3 samples each.
  function slowKeys(times, n) {
    return Object.keys(times).filter(function (k) { return k !== ' ' && times[k].length >= 3; })
      .map(function (k) { return { k: k, ms: Math.round(median(times[k])) }; })
      .sort(function (a, b) { return b.ms - a.ms || (a.k < b.k ? -1 : 1); }).slice(0, n || 3);
  }
  // One plain sentence: [English with {k}, k].
  function advice(acc, missed, slow) {
    var k = slow.length ? slow[0].k : '', m = missed.length ? missed[0].k : '';
    if (acc < 92) return ['Slow down a little: fixing mistakes costs you more time than the extra speed saves.', ''];
    if (k && /[0-9]/.test(k)) return ['Numbers slow you most. Practise reaching the top row without looking down.', k];
    if (k && /[^A-Za-z.,']/.test(k)) return ['Symbols slow you most, {k} above all. A few rounds of Numbers & symbols will help.', k];
    if (k && /[A-Z]/.test(k)) return ['Capitals slow you down. Hold Shift with the hand that is not typing the letter.', k];
    if (m && m !== ' ') return ['Watch the {k} key: you miss it more than any other.', m];
    if (k) return ['Your {k} is the slow one. Keep your fingers resting on the home row so it is a short trip.', k];
    return ['Clean and steady. Now push a little faster than feels comfortable.', ''];
  }

  // ---------------- the round state from another player ----------------
  var PHASES = ['lobby', 'count', 'race', 'over'];
  var TX = /^(s:\d{1,4}|[wn]:[A-Za-z0-9]{1,12}(:[A-Za-z0-9]{1,8}){1,2})$/;
  // Trusted only as far as this lets it: a fresh object, known fields, checked ids, clamped numbers, short plain text.
  function cleanRS(p, cleanName) {
    if (!isObj(p) || typeof p.id !== 'number' || !isFinite(p.id) || PHASES.indexOf(p.ph) < 0) return null;
    var name = function (v, d) { var s = txt(v, 14); if (cleanName) s = cleanName(s); return s || d; };
    var set = isObj(p.set) ? p.set : {};
    var o = {
      id: num(Math.floor(p.id), 0, 1e9, 0), ph: p.ph, t0: num(p.t0, 0, 1e15, 0), dl: num(p.dl, 0, 1e15, 0), as: num(p.as, 0, 1e15, 0),
      tx: typeof p.tx === 'string' && TX.test(p.tx) ? p.tx : '',
      set: { kind: KINDS.indexOf(set.kind) >= 0 ? set.kind : 's', len: LENS.indexOf(set.len) >= 0 ? set.len : 'short', bots: set.bots ? 1 : 0, hc: set.hc ? 1 : 0 },
      pl: [], bots: [], wins: {}, res: []
    };
    var seen = Object.create(null);
    if (Array.isArray(p.pl)) p.pl.slice(0, 16).forEach(function (r) {
      if (!isObj(r) || !idOk(r.id) || seen[r.id] || o.pl.length >= MAX_RACERS) return;
      seen[r.id] = 1;
      o.pl.push({ id: r.id, n: name(r.n, 'Player'), c: hexOk(r.c) ? r.c : COLORS[0], s: num(Math.floor(r.s), 0, 2000, 0), b: num(r.b, 0, HC_MAX, 0) });
    });
    if (Array.isArray(p.bots)) p.bots.slice(0, 8).forEach(function (b) {
      if (!isObj(b) || !/^b\d$/.test(b.id) || !seen[b.id] || o.bots.some(function (x) { return x.id === b.id; })) return;
      o.bots.push({ id: b.id, n: name(b.n, 'Bot'), c: hexOk(b.c) ? b.c : COLORS[1], wpm: num(b.wpm, 10, 220, 35), seed: num(b.seed, 0, 4294967295, 1) >>> 0 });
    });
    if (isObj(p.wins)) Object.keys(p.wins).slice(0, 32).forEach(function (k) { if (idOk(k)) o.wins[k] = num(Math.floor(p.wins[k]), 0, 9999, 0); });
    var got = Object.create(null);
    if (Array.isArray(p.res)) p.res.slice(0, 16).forEach(function (r) {
      if (!isObj(r) || !idOk(r.id) || !seen[r.id] || got[r.id]) return;
      got[r.id] = 1;
      o.res.push({ id: r.id, ms: num(Math.floor(r.ms), 0, MAX_RACE_MS + END_GRACE_MS, 0), ch: num(Math.floor(r.ch), 0, 2000, 0), ac: num(r.ac, 0, 100, 100), w: num(r.w, 0, 999, 0) });
    });
    if ((o.ph === 'count' || o.ph === 'race') && (!o.tx || !o.pl.length)) return null; // a race needs a text and racers
    return o;
  }

  var KU = {
    COLORS: COLORS, KINDS: KINDS, LENS: LENS, LEVELS: LEVELS, COUNT_MS: COUNT_MS, MAX_RACE_MS: MAX_RACE_MS, END_GRACE_MS: END_GRACE_MS,
    MAX_WRONG: MAX_WRONG, MAX_RACERS: MAX_RACERS, TOP_WPM: TOP_WPM, BOT_NAMES: BOT_NAMES,
    clamp: clamp, num: num, idOk: idOk, hexOk: hexOk, norm: norm, inputDiff: inputDiff, Typer: Typer, topMissed: topMissed, wpm: wpm, accuracy: accuracy,
    rng: rng, botChars: botChars, botFinish: botFinish, ghostChars: ghostChars, matchWpm: matchWpm, makeBots: makeBots, rank: rank, deadline: deadline,
    makeP: makeP, parseP: parseP, parseHC: parseHC, cleanHCSave: cleanHCSave, hcString: hcString, hcNumber: hcNumber, moveBase: moveBase,
    hcFromRecent: hcFromRecent, recentAs: recentAs, hcFrom: hcFrom, hcFromTest: hcFromTest, keep: keep, handicapStart: handicapStart, median: median, slowKeys: slowKeys, advice: advice, cleanRS: cleanRS
  };
  root.KU = KU;
  if (typeof module !== 'undefined' && module.exports) module.exports = KU;
})(typeof window !== 'undefined' ? window : globalThis);
