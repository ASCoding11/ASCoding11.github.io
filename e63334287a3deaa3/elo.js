/*
 * Back Room Elo: a ranked rating per game for the online games that end with a winner.
 *
 * A game loads it with one line, next to stats.js:
 *   <script src="/e63334287a3deaa3/elo.js" data-game="<folder>" defer></script>
 * and tells it how an online match ended, once, for the player at this computer:
 *   window.BackRoomElo && BackRoomElo.report({ id: <something unique to the match>, won: true | false,
 *     opp: [{ u: <their uid>, s: 1 | 0.5 | 0 }, { bot: 1, s: 1 }, ...] })
 * opp lists everyone you played AGAINST (not teammates). s is your result against that opponent: 1 you beat them
 * (finished ahead of them, or your team won), 0 they beat you, 0.5 a draw. A bot has bot: 1 (or an id that isn't a
 * Firebase uid) and counts as rated 1000, or r if the game gives its level a rating.
 *
 * The maths is Shell Crackers' (which keeps its own, older rating and doesn't load this file): you are compared one-on-one
 * with every opponent, the usual Elo change (K 36 for your first 10 matches, then 24) is averaged over them and multiplied
 * by how many REAL opponents there were: ×1 for one, 25% more for each extra one, at most ×3. A match with no real opponent
 * isn't rated at all, so practice and bot-only rooms never move a rating. Everyone starts at 1000; ratings stay in 100–3000.
 *
 * Where it lives: in this browser under localStorage 'elo:<folder>' ({ r, g matches, wn wins, pk peak, uid }), and in the
 * Firebase Realtime Database (same project and rules as the games) at rooms/elo-<folder>/players/<uid>, written by the
 * player's own browser as { n, c, x: 0, z: 0, h: 0, ts, r, g, wn, pk, u } (the shared rules need the first six; u is the
 * player's Ranked | Unranked choice for this game, 0 or 1, see Ranked wins below; r, g, wn and pk only once a match has
 * been rated). On load the
 * account's saved rating wins over this browser's; a new account keeps this browser's. Opponents' ratings are read from
 * their nodes when a match is reported (anyone without one counts as 1000). The Leaderboards get the rating through
 * stats.js, which reads 'elo:<folder>' (READ there) into the game's 'elo' stat.
 *
 * Like every Back Room stat this is self-reported: each browser works out and writes its own rating, so it is for fun,
 * not cheat-proof. Nothing here can break a game: every entry point swallows its own errors, and a game that can't reach
 * the database still gets a rating from the opponents it could read.
 *
 * A game the player has set to Unranked (the Ranked | Unranked switch from stats.js) isn't rated when everyone else in
 * the match chose Unranked too: report() gives null and the pill says "Unranked match · rating unchanged" instead
 * (BackRoomElo.ranked() tells a game which it is).
 * Ranked wins: one Ranked player makes the match ranked for everyone in it. Every player's own choice is kept on their
 * rating node (u: 0 Ranked, u: 1 Unranked), written when the game signs in and whenever the switch is flipped. When an
 * Unranked player's match is reported, the other real players' nodes are read (they are read for their ratings anyway):
 * if any of them says Ranked (u: 0) the match is rated after all, the pill says why, and the result carries forced:
 * true. Only a node that says so forces it: no node, a node from a page older than this (no u) or one that couldn't be
 * read leaves the match unranked, as it was before. opp only lists opponents, so a team game also passes mates: [uids of the real teammates],
 * whose choice counts the same way (they are never rated against). The match's other Leaderboard stats follow the
 * verdict too: stats.js holds an Unranked player's results back in a rated game until report() tells it (held, below)
 * whether they are ranked or unranked.
 * A game whose players share their choice live does the check itself and passes ranked: true or false to report(), which
 * then looks nothing up (Boostball does; see BackRoomRanked.match in stats.js, which also makes ranked() true while such
 * a match is on, so there the stats count too).
 *
 * BackRoomElo.get() gives { r, g, wn, pk }; a 'backroom:elo' event on document carries { game, before, after, delta }
 * (and forced: true for an Unranked player's match that another player's choice made ranked).
 * After a rated match a small pill at the top of the page shows the new rating for a few seconds (BackRoomElo.quiet = true
 * turns that off for a game that shows it itself). Then flex.js is loaded to offer a share card when the match took the
 * player to a new Elo tier or into the game's top 100 (BackRoomElo.noFlex = true turns that off).
 */
(function () {
  'use strict';
  if (window.BackRoomElo) return;
  var sc = document.currentScript, GAME = sc && sc.getAttribute('data-game');
  if (!GAME || !/^[a-z0-9-]{1,32}$/.test(GAME)) return;

  var START = 1000, LO = 100, HI = 3000, K_BASE = 24, K_NEW = 36, NEW_GAMES = 10, BOT_R = 1000;
  var KEY = 'elo:' + GAME, PATH = 'rooms/elo-' + GAME + '/players/', DB_URL = 'rumblekarts';
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function humanW(h) { return Math.min(3, Math.pow(1.25, h - 1)); }

  var rank = { r: START, g: 0, wn: 0, pk: START, uid: null };
  try {
    var v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (v && isFinite(+v.r)) rank = { r: clamp(+v.r, LO, HI), g: Math.max(0, v.g | 0), wn: Math.max(0, v.wn | 0), pk: clamp(+v.pk || +v.r, LO, HI), uid: typeof v.uid === 'string' ? v.uid : null, an: v.an ? 1 : 0, un: v.un ? 1 : 0, sg: typeof v.sg === 'string' && v.sg.length < 900 ? v.sg : undefined };
  } catch (e) {}
  function saveLocal() { try { localStorage.setItem(KEY, JSON.stringify(rank)); } catch (e) {} }
  // sg: the rating the game server signed for this account once everyone's page agreed on the result (NetRelay.result). It is
  // kept and published beside the rating above, and never changes it; a room without that leaves it as it was.
  function signed(sg, uid) {               // what it says, or null when it isn't this account's in this game
    try {
      var p = typeof sg === 'string' && sg.length < 900 ? sg.split('.') : [];
      var v = p.length === 3 && p[0] === 'v1' ? JSON.parse(atob(p[1].replace(/-/g, '+').replace(/_/g, '/'))) : null;
      return v && v.u === uid && v.k === GAME && isFinite(v.g) && isFinite(v.t) ? v : null;
    } catch (e) { return null; }
  }
  function newer(a, b, uid) {
    var x = signed(a, uid), y = signed(b, uid);
    return x && (!y || x.g > y.g || (x.g === y.g && x.t >= y.t)) ? a : y ? b : undefined;
  }
  var early = null;                        // signed before the account's rating could be read: kept until it has been
  function keepSigned(sg, uid) {
    var c = conn(); if (!c || c.uid !== uid || !signed(sg, uid)) return;
    if (synced !== uid) { early = { uid: uid, sg: early && early.uid === uid ? newer(early.sg, sg, uid) : sg }; return; }
    if (rank.uid !== uid || sg === rank.sg || newer(rank.sg, sg, uid) !== sg) return;
    rank.sg = sg;
    // Only the signed rating is written. It can come half an hour after the match, and another tab or device may have saved
    // more matches by then.
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (v && v.uid === uid && newer(v.sg, sg, uid) === sg) { v.sg = sg; localStorage.setItem(KEY, JSON.stringify(v)); }
    } catch (e) {}
    try { if (rank.g) c.db.ref(PATH + uid + '/sg').transaction(function (x) { return newer(x, sg, uid) === sg ? sg : undefined; }).catch(function () {}); } catch (e) {}
  }

  // The game's own Firebase app (the default one), once the game has signed in. Never signs in or makes an app itself.
  function conn() {
    try {
      var F = window.firebase; if (!F || !F.apps || !F.apps.length) return null;
      var app = F.app(), url = (app.options && app.options.databaseURL) || '';
      if (url.indexOf(DB_URL) < 0) return null;
      var u = app.auth().currentUser; if (!u) return null;
      return { db: app.database(), uid: u.uid, an: u.isAnonymous ? 1 : 0, F: F };
    } catch (e) { return null; }
  }
  // How long a match waits for the other players' ratings. A game on the relay has often closed its Firebase connection by then
  // (netrelay.js, restful), so the read may have to open it again, which takes about six trips there and back on a slow line.
  var READ_MS = 8000;
  function timeout(p, ms) { return new Promise(function (res) { var t = setTimeout(function () { res(null); }, ms); p.then(function (x) { clearTimeout(t); res(x); }, function () { clearTimeout(t); res(null); }); }); }
  function myName() {
    var n = ''; try { var el = document.getElementById('name'); n = el && el.value ? String(el.value) : ''; } catch (e) {}
    n = n.replace(/[^\w .\-]/g, '').trim().slice(0, 14);
    return n || 'Player';
  }
  function push() {
    var c = conn(); if (!c || !rank.g) return;
    try {
      var o = { n: myName(), c: '#8b95b8', x: 0, z: 0, h: 0, ts: c.F.database.ServerValue.TIMESTAMP,
        r: Math.round(rank.r), g: rank.g, wn: rank.wn, pk: Math.round(rank.pk) };
      o.u = prefRanked() ? 0 : 1;
      if (rank.sg) o.sg = rank.sg;
      told = { uid: c.uid, u: o.u };
      c.db.ref(PATH + c.uid).set(o).catch(function () { if (told && told.uid === c.uid) told.u = -1; });
    } catch (e) {}
  }
  // The player's own Ranked | Unranked choice for this game (never what a match made it), and telling the others: the
  // rating node carries it as u (0 Ranked, 1 Unranked; see Ranked wins at the top). told is what the node says now
  // (-1 when it says nothing yet).
  function prefRanked() {
    try { var R = window.BackRoomRanked; if (R && R.game === GAME && R.pref) return !!R.pref(); } catch (e) {}
    try { var o = JSON.parse(localStorage.getItem('ranked:v1') || 'null'); return !(o && o[GAME] === 0); } catch (e) { return true; }
  }
  var told = null;
  function tell() {
    var c = conn(); if (!c || synced !== c.uid || !told || told.uid !== c.uid) return;
    var u = prefRanked() ? 0 : 1, t = told; if (t.u === u) return;
    t.u = u;
    try {
      c.db.ref(PATH + c.uid).update({ n: myName(), c: '#8b95b8', x: 0, z: 0, h: 0, ts: c.F.database.ServerValue.TIMESTAMP, u: u })
        .catch(function () { if (t.u === u) t.u = -1; });   // not written: the next flip of the switch or reported match tries again
    } catch (e) { t.u = -1; }
  }
  try { document.addEventListener('backroom:ranked', function (e) { if (e && e.detail && e.detail.game === GAME) tell(); }); } catch (e) {}
  // Once the game is signed in: the account's saved rating wins; a new account keeps (and saves) this browser's.
  var synced = null;
  function ownRank(c) { return !rank.uid || rank.uid === c.uid || !!(rank.an && !c.an); }
  function sync() {
    var c = conn(); if (!c) return Promise.resolve(false);
    if (synced === c.uid) return Promise.resolve(true);
    return timeout(c.db.ref(PATH + c.uid).once('value'), 6000).then(function (s) {
      if (!s) return false;
      var n = s.val(); synced = c.uid;
      told = { uid: c.uid, u: n && (n.u === 0 || n.u === 1) ? n.u : -1 };
      // This browser's rating is this player's own: earned on this account, before any account, or as a guest who has now
      // signed in. When it holds more matches than the account (one that never reached it, or the guest's), it stands.
      var own = ownRank(c), sg = rank.sg = newer(rank.sg, n && n.sg, c.uid);
      if (own && rank.un) {                  // played before the account's rating could be read: those matches are added to it
        var b = n && isFinite(+n.r) && (+n.g || 0) > 0 ? n : { r: START, g: 0, wn: 0 }, r = clamp(+b.r + rank.r - START, LO, HI);
        rank = { r: r, g: (b.g | 0) + rank.g, wn: (b.wn | 0) + rank.wn, pk: clamp(Math.max(+b.pk || 0, r), LO, HI), uid: c.uid, an: c.an, sg: sg }; saveLocal(); push();
      }
      else if (own && rank.g > ((n && +n.g) || 0)) { rank.uid = c.uid; rank.an = c.an; saveLocal(); push(); }
      else if (n && isFinite(+n.r) && (+n.g || 0) > 0) {
        rank = { r: clamp(+n.r, LO, HI), g: n.g | 0, wn: n.wn | 0, pk: clamp(+n.pk || +n.r, LO, HI), uid: c.uid, an: c.an, sg: sg }; saveLocal();
      } else if (rank.uid && rank.uid !== c.uid) {
        rank = { r: START, g: 0, wn: 0, pk: START, uid: c.uid, sg: sg }; saveLocal();   // another account's rating was in this browser
      } else { rank.uid = c.uid; rank.an = c.an; saveLocal(); if (rank.g) push(); }
      if (early && early.uid === c.uid) { var e = early.sg; early = null; keepSigned(e, c.uid); }
      tell();
      return true;
    });
  }
  // The game may only sign in when the player goes online, however long they sit on the menu first, so this keeps
  // looking (the others need this player's Unranked choice before the match ends); a read that didn't come back is
  // tried again.
  (function waitSignIn(n) {
    if (n > 3000) return;
    if (conn()) { sync().then(function (ok) { if (ok) rateDue(); else setTimeout(function () { waitSignIn(n + 20); }, 8000); }); return; }
    setTimeout(function () { waitSignIn(n + 1); }, n < 120 ? 1000 : 3000);
  })(0);

  // ---------------- The pill ----------------
  var pill = null, pillT = 0;
  function show(before, after, delta, note) {
    if (api.quiet) return;
    try {
      if (!pill) {
        pill = document.createElement('div'); pill.setAttribute('role', 'status'); pill.setAttribute('aria-live', 'polite');
        pill.style.cssText = 'position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top,0px));transform:translate(-50%,-12px);z-index:2147483000;' +
          'padding:9px 16px;border-radius:999px;background:rgba(10,14,28,.92);color:#fff;font:600 15px/1.2 system-ui,-apple-system,Segoe UI,sans-serif;' +
          'font-variant-numeric:tabular-nums;box-shadow:0 6px 24px rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.16);pointer-events:none;' +
          'opacity:0;transition:opacity .25s ease-out,transform .25s ease-out;white-space:nowrap';
        (document.body || document.documentElement).appendChild(pill);
      }
      var up = delta > 0, same = delta === 0;
      pill.textContent = '';
      var a = document.createElement('span'); a.textContent = 'Elo ' + after + '  '; a.style.marginRight = '8px';
      var b = document.createElement('span'); b.textContent = same ? '±0' : (up ? '▲ +' : '▼ −') + Math.abs(delta);
      b.style.color = same ? '#c9d2ea' : up ? '#7dffa8' : '#ff9a9a';
      pill.appendChild(a); pill.appendChild(b);
      pill.style.borderRadius = note ? '16px' : '999px'; pill.style.textAlign = 'center';
      if (note) {                           // a line above the rating: why an Unranked player's match was rated
        var nt = document.createElement('div'); nt.textContent = note;
        nt.style.cssText = 'font-size:12px;font-weight:600;color:#ffd66b;margin-bottom:3px';
        pill.insertBefore(nt, a);
      }
      pill.title = 'Ranked rating: ' + before + ' → ' + after;
      requestAnimationFrame(function () { pill.style.opacity = '1'; pill.style.transform = 'translate(-50%,0)'; });
      clearTimeout(pillT);
      pillT = setTimeout(function () { pill.style.opacity = '0'; pill.style.transform = 'translate(-50%,-12px)'; }, 6500);
    } catch (e) {}
  }

  // ---------------- Today's climb ----------------
  // Every rated match adds its change to rooms/elo-day/players/<uid> ({ d: the New York date, gm: { <folder>: change
  // today }, t: the total }), started afresh on a new day. climb.js adds these up per Aisle for the Back Room's
  // "Fastest climbing Aisles today". One small node per player, so the Back Room reads one place instead of every game's.
  function nyDay() {
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
    catch (e) { return new Date().toISOString().slice(0, 10); }
  }
  function day(delta) {
    var c = conn(); if (!c || !isFinite(delta)) return;
    try {
      var ref = c.db.ref('rooms/elo-day/players/' + c.uid);
      timeout(ref.once('value'), 5000).then(function (s) {
        if (!s) return;   // couldn't read: don't overwrite today's total with just this match
        var v = s.val() || {}, d = nyDay(), gm = {};
        if (v.d === d && v.gm && typeof v.gm === 'object') Object.keys(v.gm).forEach(function (k) { if (/^[a-z0-9-]{1,32}$/.test(k) && isFinite(+v.gm[k])) gm[k] = Math.round(+v.gm[k]); });
        gm[GAME] = (gm[GAME] || 0) + Math.round(delta);
        var t = 0; Object.keys(gm).forEach(function (k) { t += gm[k]; });
        return ref.set({ n: myName(), c: '#8b95b8', x: 0, z: 0, h: 0, ts: c.F.database.ServerValue.TIMESTAMP, d: d, gm: gm, t: t });
      }).catch(function () {});
    } catch (e) {}
  }

  // ---------------- Rank-up share card ----------------
  // After a rated match, flex.js (loaded only now) checks for a new tier or a top-100 place and offers a share card.
  function flex(res) {
    try {
      if (api.noFlex) return;
      var go = function () { try { window.BackRoomFlex && BackRoomFlex.check(res); } catch (e) {} };
      if (window.BackRoomFlex) return go();
      var s = document.createElement('script'); s.src = '/e63334287a3deaa3/flex.js'; s.onload = go;
      (document.head || document.documentElement).appendChild(s);
    } catch (e) {}
  }

  // ---------------- Ranked or unranked ----------------
  // The Ranked | Unranked switch beside the game's Leaderboard button (stats.js, BackRoomRanked) is remembered in
  // localStorage 'ranked:v1' ({ <folder>: 0 } when unranked). An unranked match is never rated: report() gives null.
  function rankedNow() {
    try { if (window.BackRoomRanked && window.BackRoomRanked.game === GAME) return !!window.BackRoomRanked.on(); } catch (e) {}
    try { var o = JSON.parse(localStorage.getItem('ranked:v1') || 'null'); return !(o && o[GAME] === 0); } catch (e) { return true; }
  }
  function unrankedPill() {
    if (api.quiet) return;
    try {
      show(0, 0, 0);                       // builds the pill, then the text is replaced
      var L = window.BackRoomLang, t = function (s) { try { return L ? L.t(s) : s; } catch (e) { return s; } };
      pill.textContent = t('Unranked match · rating unchanged');
      pill.title = t('Unranked match · rating unchanged');
    } catch (e) {}
  }
  function tr(s) { try { return window.BackRoomLang ? window.BackRoomLang.t(s) : s; } catch (e) { return s; } }
  try { window.BackRoomLang && window.BackRoomLang.add({ 'Unranked match · rating unchanged': 'Partida sin ranking · tu puntaje queda igual',
    'Ranked match: another player chose Ranked': 'Partida con ranking: otro jugador eligió Con ranking',
    'Ranked rating: {a} → {b}': 'Puntaje con ranking: {a} → {b}' }); } catch (e) {}

  // An Unranked player's match has its verdict: stats.js was holding the match's other results (wins, kills…) back, and
  // now files them as ranked (another player's choice made the match ranked) or unranked. See "Held results" there.
  function held(on) { try { var R = window.BackRoomRanked; if (R && R.game === GAME && R.settle) R.settle(!!on); } catch (e) {} }

  // ---------------- Reporting a match ----------------
  var lastId = null; try { lastId = sessionStorage.getItem('elo:last:' + GAME); } catch (e) {}
  var busy = false, lateBusy = false;                                  // rating a match of this page, or one an earlier page left
  // Rating a match means reading the others' ratings, which can take seconds, and a page closed or reloaded right after the
  // result never gets that far. So a match is written down first (elo:due:<folder>, a list) and crossed off once it has
  // counted. One that is still there after DUE_MS was left by a page that has gone, and the game's next page rates it.
  var DUE = 'elo:due:' + GAME, DUE_MS = READ_MS + 2000, WEEK = 604800000, lateId = null;
  function dues() {
    var a = null; try { a = JSON.parse(localStorage.getItem(DUE) || 'null'); } catch (e) {}
    return (Array.isArray(a) ? a : []).filter(function (d) { return d && d.o && Math.abs(Date.now() - d.t) < WEEK; }).slice(-5);
  }
  function setDues(a) { try { if (a.length) localStorage.setItem(DUE, JSON.stringify(a)); else localStorage.removeItem(DUE); return true; } catch (e) { return false; } }
  function crossOff(d) {                                               // false: it was crossed off already
    var a = dues(), b = a.filter(function (x) { return x.k !== d.k; });
    return b.length < a.length && setDues(b);
  }
  function rateDue() {
    var c = conn(), wait = 0; if (!c) return;
    var mine = dues().filter(function (d) { return d.uid === c.uid; }), d = mine[0]; if (!d) return;
    if (busy || lateBusy) wait = 3000; else wait = Math.max(0, Math.min(DUE_MS, d.t + DUE_MS - Date.now()));
    if (!wait && crossOff(d)) { report(d.o, d); wait = 3000; }
    if (wait) setTimeout(rateDue, wait);
  }
  // An hour in one game never leaves a rating more than MAX_LOSS below where the hour began (wins in between count back
  // up). Whoever hosts a room announces its results, and a host can be anyone.
  var HOUR = 3600000, MAX_LOSS = 300, NET = 'elo:hour:' + GAME;
  function hour() {
    var v = null; try { v = JSON.parse(sessionStorage.getItem(NET) || 'null'); } catch (e) {}
    return v && isFinite(+v.n) && Date.now() - v.t >= 0 && Date.now() - v.t < HOUR ? { t: +v.t, n: +v.n } : { t: Date.now(), n: 0 };
  }
  function report(o, late) {                                           // late: a match an earlier page wrote down
    // A match that ends while a late one is being rated is rated right away as well: the game reports it only once.
    var rating = function (on) { if (late) lateBusy = on; else busy = on; };
    try {
      if (!o || !Array.isArray(o.opp) || (late ? lateBusy : busy)) return Promise.resolve(null);
      var id = o.id == null ? null : String(o.id).slice(0, 120);
      if (!late && id !== null && (id === lastId || id === lateId)) return Promise.resolve(null);   // this match was already rated here
      var opp = o.opp.filter(function (x) { return x && isFinite(+x.s); }).slice(0, 40).map(function (x) {
        // a real player has a Firebase uid; anything else ('me', 'bot3', 'b2', an empty seat) or bot: 1 is a bot
        var u = !x.bot && typeof x.u === 'string' && /^[A-Za-z0-9]{20,128}$/.test(x.u) ? x.u : null;
        return { u: u, s: clamp(+x.s, 0, 1), r: isFinite(+x.r) ? clamp(+x.r, LO, HI) : BOT_R };
      });
      var c = conn(), mine = c ? c.uid : null;
      opp = opp.filter(function (x) { return !x.u || x.u !== mine; });
      var humans = opp.filter(function (x) { return x.u; });
      if (!humans.length) return Promise.resolve(null);                 // nobody real to be rated against
      // The player chose Unranked for this game: the match is still rated if someone else in it chose Ranked (Ranked wins).
      // A game that shares the choices itself has said so (ranked: true or false); otherwise the others' nodes say.
      var rated = late ? !!late.rated : o.ranked === true || rankedNow(), ask = !rated && (late ? true : o.ranked == null) && !!c, forced = false;
      var unranked = function () {
        if (late) return null;
        held(false);
        unrankedPill();
        try { document.dispatchEvent(new CustomEvent('backroom:elo', { detail: { game: GAME, unranked: true } })); } catch (e) {}
        return null;
      };
      if (late) lateId = id;
      else if (id !== null) { lastId = id; try { sessionStorage.setItem('elo:last:' + GAME, id); } catch (e) {} }
      if (!rated && !ask) return Promise.resolve(unranked());
      rating(true);
      var note = c && { k: Math.random(), uid: c.uid, t: Date.now(), rated: rated ? 1 : 0,
        o: { id: id, won: !!o.won, mates: Array.isArray(o.mates) ? o.mates.slice(0, 40) : null, opp: opp.map(function (x) { return { u: x.u, s: x.s, r: x.r }; }) } };
      if (note && !setDues(dues().filter(function (d) { return d.uid !== c.uid || id === null || d.o.id !== id; }).concat(note))) note = null;   // (the same match, left by a page before this one: it counts here)
      tell();
      var chose = function (s) { var n = s && s.val(); if (ask && n && n.u === 0) forced = true; return n; };   // their node says Ranked
      var reads = humans.map(function (x) {
        if (!c) { x.r = START; return Promise.resolve(); }
        return timeout(c.db.ref(PATH + x.u).once('value'), READ_MS).then(function (s) {
          var n = chose(s); x.r = n && isFinite(+n.r) && (+n.g || 0) > 0 ? clamp(+n.r, LO, HI) : START;
        });
      });
      if (ask && Array.isArray(o.mates)) {                             // real teammates: their choice counts, their rating doesn't
        var seen = {}; humans.forEach(function (x) { seen[x.u] = 1; });
        o.mates.slice(0, 40).forEach(function (u) {
          if (typeof u !== 'string' || !/^[A-Za-z0-9]{20,128}$/.test(u) || u === mine || seen[u]) return;
          seen[u] = 1; reads.push(timeout(c.db.ref(PATH + u).once('value'), READ_MS).then(chose));
        });
      }
      return Promise.all([sync()].concat(reads)).then(function () {
        if (note && !crossOff(note)) { rating(false); return null; }    // this page was put away meanwhile, and another one has rated it
        if (!rated && !forced) { rating(false); return unranked(); }
        if (!rated && !late) held(true);                               // the match's other stats count as ranked too
        if (c && synced !== c.uid && !ownRank(c)) rank = { r: START, g: 0, wn: 0, pk: START, uid: c.uid, an: c.an, un: 1 };   // another account's rating is in this browser and ours can't be read yet
        var sum = 0;
        opp.forEach(function (x) { sum += x.s - 1 / (1 + Math.pow(10, (x.r - rank.r) / 400)); });
        var K = rank.g < NEW_GAMES ? K_NEW : K_BASE, w = humanW(humans.length);
        var delta = Math.round(K * w * sum / opp.length), before = Math.round(rank.r);
        var hr = hour(); delta = Math.max(delta, Math.min(0, -MAX_LOSS - hr.n)); hr.n += delta;
        try { sessionStorage.setItem(NET, JSON.stringify(hr)); } catch (e) {}
        rank.r = clamp(rank.r + delta, LO, HI); rank.g++; if (o.won) rank.wn++; rank.pk = Math.max(rank.pk, rank.r);
        if (c) { rank.uid = c.uid; rank.an = c.an; }
        saveLocal(); if (!c || synced === c.uid) push();   // never over a rating that couldn't be read
        if (c && !late) try {
          if (id && window.NetRelay && NetRelay.result) NetRelay.result(GAME, { id: id, won: !!o.won, sg: rank.sg, newer: function (sg) { keepSigned(sg, c.uid); },
            o: humans.map(function (x) { return [x.u, x.s]; }) }, function (m) { if (m) keepSigned(m.sg, c.uid); });
        } catch (e) {}
        var res = { game: GAME, before: before, after: Math.round(rank.r), delta: Math.round(rank.r) - before, humans: humans.length, w: w };
        if (!rated) res.forced = true;
        show(res.before, res.after, res.delta, rated ? '' : tr('Ranked match: another player chose Ranked'));
        try { document.dispatchEvent(new CustomEvent('backroom:elo', { detail: res })); } catch (e) {}
        flex(res); day(res.delta);
        rating(false); return res;
      }).catch(function () { rating(false); return null; });
    } catch (e) { rating(false); return Promise.resolve(null); }
  }

  var api = { game: GAME, quiet: false, report: function (o) { return report(o); }, ranked: rankedNow, get: function () { return { r: Math.round(rank.r), g: rank.g, wn: rank.wn, pk: Math.round(rank.pk) }; }, START: START };
  window.BackRoomElo = api;
})();
