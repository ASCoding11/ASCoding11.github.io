/*
 * Back Room stats: play time and personal bests for the Leaderboards (leaderboard.js).
 *
 * Every active Back Room game loads it with one line:
 *   <script src="/e63334287a3deaa3/stats.js" data-game="<folder>" defer></script>
 * It runs inside the game page, so it works the same whether the game was opened directly or inside the home page, phone page
 * or party layer (an iframe). account-nudge.js on the hub pages also loads it with data-lib (no game, nothing counted) to merge
 * an anonymous account's entry into the Google account someone just signed in with (link, below).
 *
 * Play time: a second counts while the tab is visible and there was a key, mouse, touch or gamepad input in the last 30 s
 * (GRACE). A quiet stretch after that (thinking, a cutscene, waiting for the next round) is held back: it counts once the
 * player touches something again within 2 minutes (IDLE), and is dropped if they don't (walked away) or the tab is hidden.
 * Only one tab or window of this browser counts at a time: the one with the latest input (localStorage 'lbs:tab', a claim
 * renewed every second), so two Back Room windows open side by side don't count the same minute twice. At most 24 hours a
 * day are counted (all games together, by this browser's date).
 * Personal bests: some come from what the game already saves (READ below), others from one-line hooks in the game:
 *   window.BackRoomStats && BackRoomStats.add('kills', 1)        a running count (at most 100 at a time)
 *   window.BackRoomStats && BackRoomStats.min('lap:monza', 81.2) a best where lower wins (times)
 *   window.BackRoomStats && BackRoomStats.max('height', 812)     a best where higher wins (e.g. most kills in one match)
 * Stat names are short lowercase words (a-z, 0-9, ':' and '-'); a name starting with 'lap:' or 'rec:' (Slipstream's
 * fastest lap and course record per track) or listed in LOWER is a time, where lower wins.
 * Record seasons (SEASON below): how a game's records are wiped for everyone. Nobody can delete other players' nodes, so
 * a reset is done with names. Slipstream's lap and race records are kept under names with the season in them: the game
 * says min('lap:monza', t) and it is stored and published as 'lap:s2:monza' (clap:, rec: and crec: the same way). The same
 * names with no season or a lower one are from before the reset and are left out everywhere this file meets them (this
 * browser's store, the node it writes, an account being merged in), so they free their places among the MAX_STATS names a
 * game may have; leaderboard.js reads only the current season. Play time, Elo and every other game's stats are untouched.
 *
 * Counting once, and only up. Play seconds are kept in this browser as seconds not yet sent, and sent as a batch that is
 * ADDED to the node's totals in a Firebase transaction (an atomic read-modify-write), never as this browser's own idea of
 * the total. So two devices on one account add up (before, each wrote its own total over the other's, and the board went up
 * and down between them), and a browser never hands its time to the next account it signs in with. Each batch has an id
 * (its time in ms) and the node remembers the last batch id from each device (q), so a batch that reached the database
 * but wasn't marked sent here (the page closed mid-way) is never added twice. The node's totals also never drop below the
 * totals this browser last saw committed (hw), so an older copy of this file still open somewhere can't lower them for good.
 *
 * Saved in this browser under localStorage 'lbs:v2': { un: { <folder>: seconds not sent yet }, ud: { YYYYMMDD: { <folder>:
 * seconds } } (the same, by day), d: day, ds: seconds counted that day, b: { <folder>: { <stat>: best } }, bu: the same
 * for unranked play, hl: unranked results of a rated game waiting to hear how their match ended (see "Ranked or
 * unranked" below), tc: { <folder>:
 * seconds this browser ever counted }, out: the batch being sent { u: uid, id, g, d }, qid: the last batch id, hw: [[uid, { <folder>: seconds }]...]
 * (the last committed totals, 4 accounts), v1: this browser's record from before (below), lk/lkd: anonymous accounts this
 * browser linked to a Google account, still to merge / merged }, 'lbs:dev' (this browser's device id), 'lbs:uid' (the account
 * it last published under; the Leaderboards' "You").
 * Before this version the browser kept totals in 'lbs:v1' ({ g: { <folder>: { s, <stat> } }, d, ds, dy }), shared by every
 * account used in the browser. On the first load of this version its bests become b and its seconds are folded in once, into
 * the account it last published under ('lbs:uid'), keeping the larger (the old rule), or added to the first account it
 * publishes under if it never published. 'lbs:v1' is left alone (an older copy of this file in another open tab still uses it).
 *
 * Published at most once a minute while something changed (and when the tab is hidden or the page closes, if connected) to
 * the Firebase Realtime Database, same project and rules as the games, at rooms/lb-all/players/<uid>. The shared rules only let
 * a browser write its own node and require n, c, x, z, h and ts, so the node is:
 *   n name (14)  c colour  x, z, h 0  ts last publish (server time)  v 2  st seat tag (1A–40F, as in social.js)
 *   g { <folder>: { s: seconds, <stat>: best } } (s is the account's total, every device together)
 *   gu { <folder>: { <stat>: best } } the same stats from unranked play (no seconds: play time is never split), for the
 *      Leaderboards' Ranked | Unranked | Total filter; kept under GU_CAP characters
 *   d { YYYYMMDD: { <folder>: seconds, _: seconds } } the last 30 days, 8 games a day, pruned until the node fits in 14,000
 *      characters; _ is that day's time in any further games (a ninth game and on, all together), so the day's total is
 *      still all there for the Leaderboards' This week board, just not split by game past the first eight
 *   q { <device id>: id of the last batch added from it } (the 12 most recent devices)
 *   lg { <folder>: seconds } the totals as they stood when this version first wrote the node ("legacy" time, from before
 *      batches; it may overlap between accounts used in one browser, so a merge keeps the larger of it instead of adding)
 *   al { <uid>: ms } anonymous accounts merged into this one (at most 8)    to <uid> this account was merged into that one
 *   av the player's edited avatar as a short code (avatar.js: 'a2:' and fifteen numbers, the older 'a1:3.5.2.7.1', or 'a0' after a reset; absent if never edited).
 *      Taken from this browser's saved edit (localStorage avatar:v1) when it is for this account, else kept as the node has it
 *   ga 1 when the account is a Google sign-in, else absent. (Nodes written before December 26, 2026 also have gn, the Google
 *      display name in the clear; it goes with their next publish, now that the name is sealed in ge.)
 *   sx miles kept from reset record seasons: { slipstream: { l: { <track>: best lap }, r: race records } }, the retired
 *      names summarised before they are dropped (keepRetired), so a records reset never takes away miles; only added to.
 *   ac, act an Avis miles claim (avismiles.js): the booking sealed to the admin key, and when it was sent; kept as they are.
 *   ge the Google account's email and display name, sealed to the admin key (adminkey.js's BackRoomSeal of { k: 'ge',
 *      e: email, g: name (40 characters), u: uid }), so only the admin page (both admin codes) can open it; anyone else sees
 *      ciphertext. Sealed once per account and name in each browser (localStorage 'lbs:ge2' says for which, see geFor) and
 *      kept as the node has it otherwise. Only on Google accounts.
 * Nodes written by the older version (v 1: n, c, x, z, h, ts, v, st, g, d, ga, gn) read the same way; that version overwrote
 * the whole node, so while one is still open it can briefly wipe q, lg and al (the totals come back on this browser's next
 * publish, from hw).
 *
 * Linking (one person, two accounts): the games sign in anonymously; signing in with Google on a hub page makes a new account,
 * and before this version the anonymous account's entry stayed on the board under the same name. Now account-nudge.js keeps
 * the anonymous user it had on that page and, the moment the Google sign-in arrives, calls BackRoomStatsLib.link(): it writes
 * `to: <Google uid>` on the anonymous node while still able to act as that account (a second Firebase app, in memory only,
 * given that user), then the Google node merges it in its next transaction (time since batches added, legacy time the
 * larger, bests the better, al[<anon uid>] set). leaderboard.js hides a node only when both sides say so (its own `to`,
 * written by its owner, and the target's al), so nobody can hide someone else's entry.
 *
 * The name n is the player's one name, in the order social.js uses: the Online name (ol:name), else the signed-in Google
 * account's first name, else the party name, else a name a game saved. A rename on the Back Room page (Online or Party
 * panel, which also fix n on the node straight away) reaches an open game as a storage event, and the game republishes
 * a few seconds later (at most once every NAME_GAP, and only once it is already connected, so it never starts a sign-in early).
 * The node is never removed on disconnect: it is the player's leaderboard entry. Everything is self-reported, so it isn't
 * cheat-proof; leaderboard.js and the admin page cap and check every value they show.
 * Firebase: when the game is open inside the home, phone or party layer it borrows that page's sign-in (party.js); else it
 * uses the game's own Firebase if the game is online; else it loads the SDK in a hidden same-origin frame (only after a minute
 * of play) and signs in the way party.js does, so it never touches the game's own Firebase. The account is looked up again
 * at every publish, so a Google sign-in on the hub page while a game is open is followed.
 */
(function () {
  'use strict';
  var me0 = document.currentScript;
  var LIB = !!(me0 && me0.hasAttribute('data-lib'));
  if (LIB ? window.BackRoomStatsLib : window.BackRoomStats) return;

  var GAME = LIB ? '' : (me0 && me0.getAttribute('data-game')) || '';
  if (!LIB && !/^[a-z0-9-]{1,30}$/.test(GAME)) GAME = ((/\/e63334287a3deaa3\/([a-z0-9-]{1,30})\//.exec(location.pathname)) || [])[1] || '';
  if (!LIB && !GAME) return;
  if (!LIB && !window.BackRoomKeep) { var ks = document.createElement('script'); ks.src = '/e63334287a3deaa3/keepsave.js'; document.head.appendChild(ks); }   // an old tab of a game never saves over a newer one

  var KEY = 'lbs:v2', OLD_KEY = 'lbs:v1', DEV_KEY = 'lbs:dev', TAB_KEY = 'lbs:tab', PATH = 'rooms/lb-all/players', GE_KEY = 'lbs:ge2';
  var BASE = (me0 && me0.src ? new URL(me0.src, location.href).pathname : '/e63334287a3deaa3/stats.js').replace(/[^/]*$/, '');
  // The admin public key and BackRoomSeal (adminkey.js), loaded the first time a Google account's email is sealed (ge).
  var keyP = null;
  function sealer() {
    if (window.BackRoomSeal) return Promise.resolve(window.BackRoomSeal);
    if (!keyP) {
      keyP = new Promise(function (res, rej) {
        var sc = document.createElement('script'); sc.src = BASE + 'adminkey.js';
        sc.onload = function () { if (window.BackRoomSeal) res(window.BackRoomSeal); else rej(new Error('no key')); };
        sc.onerror = function () { rej(new Error('no key')); };
        document.head.appendChild(sc);
      });
      keyP.catch(function () { keyP = null; });
    }
    return keyP;
  }
  var IDLE = 120000, GRACE = 30000, SAVE_MS = 15000, PUB_MS = 60000, DAY_MAX = 86400, TAB_FRESH = 3500;
  var MAX_GAMES = 160, MAX_STATS = 240;   // 160 games: 85 pages count play time (was 80, and the last ones by name were dropped)
  var DAYS = 30, DAY_GAMES = 8, NODE_CAP = 14000;    // per-day history: how many days and games a day are kept, and how big the node may get
  var DAY_REST = '_';                                 // a day's seconds in games past its first DAY_GAMES, all together
  var GU_CAP = 1600;                                  // the most characters the unranked stats (gu) may take in the node
  var HOLD_MS = 15 * 60000, MAX_HELD = 300, VERDICT_MS = 4000;           // unranked results of a rated game wait this long for their match's verdict
  var MAX_DEV = 12, MAX_AL = 8, MAX_HW = 4, MAX_LK = 8;
  var NAME_WAIT = 1500, NAME_GAP = 10000;            // a rename republishes after NAME_WAIT, at most once every NAME_GAP
  var LOWER = { tower: 1, summit: 1, obby: 1 };
  LOWER.summit2 = 1;   // Updraft's fastest climb to the Crown (3000 m); summit stays its time to the old summit (1000 m)
  LOWER.summit3 = 1;   // Updraft's fastest climb from the gate on the Crown to the Lodestar (6000 m)
  LOWER.total = 1;   // Escapade's fastest total of levels 1–8 (min('total', seconds)) is a time too
  LOWER.place = 1;   // Battle Royale's best placing (1 = won)
  LOWER.card9 = 1;   // Putt Putt's fewest strokes for all nine holes in one round (min('card9', strokes))
  // Rampline's best time on each built-in track (min('t-<track id>', seconds))
  ['t-first-gear', 't-elbow-room', 't-brake-check', 't-hill-hop', 't-paperclip', 't-kicker', 't-banking-hours', 't-mind-the-gap', 't-two-storey', 't-pinch-point', 't-loop-the-loop', 't-sidewall', 't-big-air', 't-twin-loops', 't-high-wire', 't-needle', 't-corkscrew-hill', 't-gauntlet', 't-skyline', 't-grand-tour'].forEach(function (k) { LOWER[k] = 1; });
  // the same for the longer layouts from the handling pass (layout 2): min('r2-<track id>', seconds)
  ['r2-first-gear', 'r2-elbow-room', 'r2-brake-check', 'r2-hill-hop', 'r2-paperclip', 'r2-sunday-drive', 'r2-kicker', 'r2-banking-hours', 'r2-mind-the-gap', 'r2-two-storey', 'r2-pinch-point', 'r2-switchback', 'r2-rollercoaster', 'r2-boost-alley', 'r2-loop-the-loop', 'r2-sidewall', 'r2-big-air', 'r2-twin-loops', 'r2-high-wire', 'r2-ring-road', 'r2-drift-king', 'r2-sky-bridge', 'r2-needle', 'r2-corkscrew-hill', 'r2-gauntlet', 'r2-skyline', 'r2-grand-tour', 'r2-freefall', 'r2-afterburner', 'r2-final-exam'].forEach(function (k) { LOWER[k] = 1; });
  LOWER['total-w2'] = LOWER['total-w3'] = LOWER['total-w4'] = LOWER['total-w5'] = LOWER['total-w6'] = 1;   // Escapade's fastest total of each later world
  // The daily puzzles' fewest-guess and fastest bests (LOWER is one list for every game, so these names stay lower-wins everywhere):
  // fewest (Hunch, Fourcast), guesses (Hotspot, Nearword, Warmer), tries (Outline, Unfurl), fastest (Crosslet), fast-<level> (Ninefold).
  LOWER.fewest = 1; LOWER.guesses = 1; LOWER.tries = 1; LOWER.fastest = 1;
  LOWER['fast-easy'] = 1; LOWER['fast-medium'] = 1; LOWER['fast-hard'] = 1;
  // Record seasons: { <folder>: season }. A game listed here has its record stats (SEASONED: names starting lap:, clap:,
  // rec: or crec:) stored with the season after the prefix, 'lap:s2:<track>'. Slipstream is on season 2 since 17 Nov 2026
  // (season 1, the names with no season, ended with the track fixes and the gentler barriers). TO RESET A GAME'S RECORDS
  // AGAIN: raise its number here by one, and the same number in leaderboard.js (SLIP_SEASON, with its date); see README.
  // Only ever raise it: a name from a season ABOVE this one (a newer copy of this file in another tab) is kept as it is.
  var SEASON = { slipstream: 2 };
  var SEASONED = /^(c?(?:lap|rec)):(?:s([1-9]\d?):)?(.+)$/;
  // The name a game's stat is stored under: a record name given without a season gets the current one.
  function seasonKey(gk, k) {
    var n = SEASON[gk], m = n ? SEASONED.exec(k) : null;
    return m && !m[2] ? m[1] + ':s' + n + ':' + m[3] : k;
  }
  // A stored record from before the game's last reset: no season in its name (season 1), or a lower one.
  function retired(gk, k) {
    var n = SEASON[gk], m = n ? SEASONED.exec(k) : null;
    return !!m && (+m[2] || 1) < n;
  }
  var CFG = {
    apiKey: 'AIzaSyDZD_Ku8cixteXfwkDYzGv3GKiZFF8sRSM',
    authDomain: 'rumblekarts.firebaseapp.com',
    databaseURL: 'https://rumblekarts-default-rtdb.firebaseio.com',
    projectId: 'rumblekarts',
    storageBucket: 'rumblekarts.firebasestorage.app',
    messagingSenderId: '910009166464',
    appId: '1:910009166464:web:cb0f8872c8f06749fc9465'
  };
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var COLORS = ['#1D6A4B', '#C0562F', '#3E5BA9', '#9A3F8F', '#B07A12', '#2A8A8A', '#B42318', '#5B6B2E'];

  // ---------------- Helpers ----------------
  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
    } catch (e) { return null; }
  }
  function json(s) { try { return JSON.parse(s); } catch (e) { return null; } }
  function obj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function num(v) { var n = Number(v); return isFinite(n) ? n : NaN; }
  function okKey(k) { return typeof k === 'string' && /^[a-z][a-z0-9:-]{0,39}$/.test(k); }
  function okGame(k) { return typeof k === 'string' && /^[a-z0-9-]{1,30}$/.test(k); }
  function okUid(u) { return typeof u === 'string' && /^[A-Za-z0-9_-]{6,128}$/.test(u); }
  function lower(k) { return /^c?(lap|rec):/.test(k) || LOWER[k] === 1; }   // Slipstream's laps and records, and their clean (no cutting) twins
  // Rude words in names are masked by the shared name filter (/namefilter.js) when the page has loaded it.
  function byFilter(v) { return window.NameFilter ? window.NameFilter.clean(v) : v; }
  function cleanName(s, n) { return byFilter(String(s == null ? '' : s).replace(/[<>\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, '').replace(/\s+/g, ' ').trim().slice(0, n || 14)); }
  function rid(n) { var s = ''; try { var a = new Uint8Array(n); crypto.getRandomValues(a); for (var i = 0; i < n; i++) s += 'abcdefghijklmnopqrstuvwxyz0123456789'.charAt(a[i] % 36); } catch (e) { while (s.length < n) s += Math.random().toString(36).slice(2); } return s.slice(0, n); }
  // The same seat and colour social.js (Online) gives a uid, so a name reads the same everywhere.
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
  function seatOf(uid) { var h = hash('seat:' + uid); return (1 + h % 40) + 'ABCDEF'.charAt(Math.floor(h / 40) % 6); }
  function colorOf(uid) { var h = 0; for (var i = 0; i < uid.length; i++) h = (h * 31 + uid.charCodeAt(i)) >>> 0; return COLORS[h % COLORS.length]; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  // The per-day history's keys: this browser's local date as YYYYMMDD (so they sort as text); dayAgo(1) is yesterday.
  function dayKey(d) { return String(d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()); }
  function dayAgo(n) { var d = new Date(); d.setDate(d.getDate() - n); return dayKey(d); }
  // The Online name, else the Google account's first name (u: the Google user we publish as, if any), else the party name,
  // else any name a game saved: the same order as social.js, so the board says what the Online panel says.
  function myName(u) {
    var v0 = cleanName(lsName('ol:name'));
    if (v0) return v0;
    if (u && u.displayName) { var g = cleanName(String(u.displayName).split(/[\s@]/)[0]); if (g) return g; }   // never the email
    var keys = ['party:name', 'coil:name', 'ss:name', 'sd:name', 'spire:name', 'updraft:name', 'boostball-name', 'shellcr-name', 'br1v1-name', 'rk_name', 'chroma-name', 'oddone-name', 'tumble-name', 'trivium.name'];
    for (var i = 0; i < keys.length; i++) { var v = cleanName(lsName(keys[i])); if (v) return v; }
    return 'Player';
  }
  function lsName(k) {
    var v = ls(k); if (!v) return '';
    if (v.charAt(0) === '"') { var j = json(v); if (typeof j === 'string') v = j; }
    return v;
  }

  // A stat value worth keeping: a finite number in a sane range, rounded (times to the millisecond).
  function clean(k, v) {
    v = num(v);
    if (!(v > 0) || v > 1e9) return NaN;
    return lower(k) ? Math.round(v * 1000) / 1000 : Math.round(v * 100) / 100;
  }
  // Keep the better of two values for a stat (counts: the larger; times: the smaller).
  function better(k, a, b) {
    if (!(a > 0)) return b; if (!(b > 0)) return a;
    return lower(k) ? Math.min(a, b) : Math.max(a, b);
  }
  // Rebuild a g object field by field (used on local data and on what we read from a node). noS: bests only.
  // Records from before a game's last reset (retired) are left out here, which is what removes them from this browser's
  // store and, at the next publish, from the player's node; so they can never use up the game's MAX_STATS names.
  function cleanG(g, noS) {
    var out = {}, n = 0;
    if (!obj(g)) return out;
    Object.keys(g).slice(0, MAX_GAMES * 2).forEach(function (gk) {
      if (n >= MAX_GAMES || !okGame(gk)) return;
      var src = g[gk], o = {}, m = 0;
      if (!obj(src)) return;
      Object.keys(src).slice(0, MAX_STATS * 2).forEach(function (k) {
        if (m >= MAX_STATS || !(k === 's' ? !noS : okKey(k)) || retired(gk, k)) return;
        var v = k === 's' ? Math.floor(num(src[k])) : clean(k, src[k]);
        if (v > 0 && v < 1e9) { o[k] = v; m++; }
      });
      if (m) { out[gk] = o; n++; }
    });
    return out;
  }
  // { <folder>: whole seconds } (unsent seconds, a batch, legacy totals, a watermark).
  function cleanSecs(src) {
    var out = {}, n = 0;
    if (!obj(src)) return out;
    Object.keys(src).slice(0, MAX_GAMES * 2).forEach(function (gk) {
      if (n >= MAX_GAMES || !okGame(gk)) return;
      var v = Math.floor(num(src[gk]));
      if (v > 0 && v < 1e9) { out[gk] = v; n++; }
    });
    return out;
  }
  // { <uid or device id>: ms }, the newest `max` entries.
  function cleanStamps(src, max, keyOk) {
    var out = {};
    if (!obj(src)) return out;
    Object.keys(src).slice(0, max * 4).filter(function (k) { return keyOk(k) && num(src[k]) > 0; })
      .sort(function (a, b) { return num(src[b]) - num(src[a]); }).slice(0, max)
      .forEach(function (k) { out[k] = Math.round(num(src[k])); });
    return out;
  }
  function okDev(k) { return typeof k === 'string' && /^[a-z0-9]{6,16}$/.test(k); }

  // Rebuild the per-day history field by field: the last 30 days only (tomorrow is allowed, for a device in another time zone),
  // at most DAY_GAMES games a day (time in any more goes to DAY_REST), whole seconds, and no more than 24 hours in a day.
  function cleanDays(src) {
    var out = {};
    if (!obj(src)) return out;
    var lo = dayAgo(DAYS - 1), hi = dayAgo(-1);
    Object.keys(src).filter(function (k) { return /^\d{8}$/.test(k) && k >= lo && k <= hi; }).sort().slice(-DAYS).forEach(function (k) {
      var g = src[k], o = {}, m = 0, tot = 0, rest = 0;
      if (!obj(g)) return;
      Object.keys(g).slice(0, DAY_GAMES * 2 + 1).forEach(function (gk) {
        var r = gk === DAY_REST;
        if (tot >= DAY_MAX || (!r && !okGame(gk))) return;
        var v = Math.floor(num(g[gk]));
        if (!(v > 0)) return;
        v = Math.min(v, DAY_MAX - tot); tot += v;
        if (r || m >= DAY_GAMES) rest += v; else { o[gk] = v; m++; }
      });
      if (rest) o[DAY_REST] = rest;
      if (m || rest) out[k] = o;
    });
    return out;
  }
  // The games a day has its own entries for (not counting DAY_REST), and where a game's seconds that day go.
  function dayGames(day) { return Object.keys(day).filter(function (gk) { return gk !== DAY_REST; }).length; }
  function daySlot(day, gk) { return gk === DAY_REST || day[gk] != null || dayGames(day) < DAY_GAMES ? gk : DAY_REST; }
  // Add one day history into another (how: 'add' for this browser's new seconds, 'max' for an account being merged in).
  function addDays(into, src, how) {
    Object.keys(src).forEach(function (k) {
      var day = into[k] || (into[k] = {});
      Object.keys(src[k]).forEach(function (gk) {
        var to = daySlot(day, gk);
        day[to] = how === 'max' ? Math.max(day[to] | 0, src[k][gk]) : (day[to] | 0) + src[k][gk];
      });
    });
    return cleanDays(into);
  }

  // ---------------- What the games already save ----------------
  // Each reader returns { stat: value } for its game, from the game's own localStorage keys. Missing or broken keys give nothing.
  function sj(k) { var v = ls(k); return v == null ? null : json(v); }
  var READ = {
    'coil': function () { return { best: sj('coil:best') }; },
    'shell-crackers': function () { var r = sj('shellcr-rank'); return r && (r.g | 0) > 0 ? { elo: Math.round(num(r.r)) } : {}; },
    'updraft': function () { var b = sj('updraft:best') || {}; return { height: b.h, summit: b.time, summits: b.wins, summit2: b.t2, summit3: b.t3 }; },   // summit: to the old summit (1000 m); summit2: to the Crown (3000 m); summit3: from the Crown's gate to the Lodestar (6000 m)
    'spire': function () { var p = sj('spire:profile') || {}; return { tower: p.best && p.best.tower, towers: p.towers }; },
    'tumble-trials': function () { var s = sj('tumble-stats') || {}; return { crowns: s.w, shows: s.g }; },
    'showdown': function () { var s = sj('sd:pstats') || {}; return { pot: s.big, hands: s.h }; },
    'trivium': function () {
      var best = 0, st = sj('trivium.streak') || {};
      try {
        for (var i = 0; i < localStorage.length && i < 5000; i++) {
          var k = localStorage.key(i);
          if (!k || k.indexOf('trivium.daily.') !== 0) continue;
          var d = sj(k); if (d && d.done && num(d.pts) > best) best = num(d.pts);
        }
      } catch (e) {}
      return { daily: best, streak: st.best };
    }
  };

  // ---------------- Local store ----------------
  // This browser's device id, kept for good (a fresh one per page when storage is blocked).
  var DEV = ls(DEV_KEY);
  if (!okDev(DEV)) { DEV = rid(10); ls(DEV_KEY, DEV); }
  function cleanBatch(b) {
    if (!obj(b) || !okUid(b.u) || !(num(b.id) > 0)) return null;
    return { u: b.u, id: Math.round(num(b.id)), g: cleanSecs(b.g), d: cleanDays(b.d) };
  }
  function cleanHw(a) {
    var out = [];
    (Array.isArray(a) ? a : []).slice(0, MAX_HW).forEach(function (e) { if (Array.isArray(e) && okUid(e[0])) out.push([e[0], cleanSecs(e[1])]); });
    return out;
  }
  // Unranked results of a rated game, waiting to hear whether their match was ranked after all: [[folder, stat, value, how, ms]…].
  function cleanHeld(a) {
    var out = [];
    (Array.isArray(a) ? a : []).slice(-MAX_HELD).forEach(function (e) {
      if (Array.isArray(e) && okGame(e[0]) && okKey(e[1]) && num(e[2]) > 0 && num(e[2]) < 1e9 && (e[3] === 'add' || e[3] === 'min' || e[3] === 'max') && num(e[4]) > 0) out.push([e[0], e[1], num(e[2]), e[3], Math.round(num(e[4]))]);
    });
    return out;
  }
  function cleanLinks(src) {
    var out = {};
    if (!obj(src)) return out;
    Object.keys(src).slice(0, MAX_LK).forEach(function (u) { if (okUid(u) && okUid(src[u]) && u !== src[u]) out[u] = src[u]; });
    return out;
  }
  // The first load of this version: start from the older record (lbs:v1), if there is one.
  function fromV1() {
    var o = json(ls(OLD_KEY));
    if (!obj(o)) return {};
    var g = cleanG(o.g), s = {};
    Object.keys(g).forEach(function (gk) { if (g[gk].s > 0) s[gk] = g[gk].s; });
    var u = ls('lbs:uid');
    return { d: o.d, ds: o.ds, b: cleanG(o.g, true), v1: Object.keys(s).length ? { u: okUid(u) ? u : '', g: s } : null };
  }
  function load() {
    var raw = ls(KEY), o = json(raw);
    if (!obj(o)) o = fromV1();
    var v1 = obj(o.v1) ? { u: okUid(o.v1.u) ? o.v1.u : '', g: cleanSecs(o.v1.g) } : null;
    return {
      un: cleanSecs(o.un), ud: cleanDays(o.ud), d: typeof o.d === 'string' ? o.d.slice(0, 12) : '', ds: Math.max(0, Math.min(DAY_MAX, num(o.ds) || 0)),
      b: cleanG(o.b, true), bu: cleanG(o.bu, true), hl: cleanHeld(o.hl), tc: cleanSecs(o.tc), out: cleanBatch(o.out), hw: cleanHw(o.hw),
      v1: v1 && Object.keys(v1.g).length ? v1 : null, lk: cleanLinks(o.lk), lkd: cleanLinks(o.lkd), qid: Math.max(0, Math.round(num(o.qid)) || 0)
    };
  }
  function save(o) { ls(KEY, JSON.stringify(o)); }
  // Change the stored data in one read-modify-write, so two tabs never undo each other's time.
  function change(fn) { var o = load(); fn(o); save(o); return o; }
  function hwOf(o, uid) { for (var i = 0; i < o.hw.length; i++) if (o.hw[i][0] === uid) return o.hw[i][1]; return {}; }
  function has(m) { return Object.keys(m).length > 0; }

  var pending = 0, held = 0, lastInput = 0, lastTick = Date.now();
  // A batch id: its time, but always above this browser's last one (kept in the store), so a clock set back can't make a new
  // batch look already sent.
  function newId(o) { o.qid = Math.max(Date.now(), (o.qid || 0) + 1); return o.qid; }
  function flush() {
    if (pending < 1 || !GAME) return;
    var add = Math.floor(pending); pending -= add;
    change(function (o) {
      var d = today(); if (o.d !== d) { o.d = d; o.ds = 0; }
      add = Math.min(add, DAY_MAX - o.ds); if (add <= 0) return;
      if (o.un[GAME] == null && Object.keys(o.un).length >= MAX_GAMES) return;
      o.ds += add; o.un[GAME] = (o.un[GAME] || 0) + add;
      if (o.tc[GAME] != null || Object.keys(o.tc).length < MAX_GAMES) o.tc[GAME] = (o.tc[GAME] || 0) + add;
      // The same seconds under today's date, for the admin page's activity view and the Leaderboards' This week.
      var day = o.ud[dayAgo(0)] || (o.ud[dayAgo(0)] = {}), slot = daySlot(day, GAME);
      day[slot] = Math.min(DAY_MAX, (day[slot] | 0) + add);
      o.ud = cleanDays(o.ud);
    });
  }

  // ---------------- Engaged time ----------------
  // Only real input counts: not events a script made up, and not the still "mouse moves" browsers send when the page changes under the pointer.
  var mx = -1, my = -1, TAB = rid(8);
  function mark(e) {
    if (!e.isTrusted) return;
    if (e.type === 'mousemove' || e.type === 'pointermove') {
      var moved = e.movementX || e.movementY || (mx >= 0 && (e.screenX !== mx || e.screenY !== my));
      mx = e.screenX; my = e.screenY;
      if (!moved) return;
    }
    lastInput = Date.now();
  }
  function padActive() {
    try {
      var ps = navigator.getGamepads ? navigator.getGamepads() : [];
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i]; if (!p) continue;
        for (var b = 0; b < p.buttons.length; b++) if (p.buttons[b] && p.buttons[b].pressed) return true;
        for (var a = 0; a < p.axes.length; a++) if (Math.abs(p.axes[a]) > 0.3) return true;
      }
    } catch (e) {}
    return false;
  }
  function engaged(t) { return document.visibilityState === 'visible' && t - lastInput < IDLE; }
  // Only one tab of this browser counts: this one, unless another tab claimed the last few seconds with newer input.
  function claim(t) {
    var c = json(ls(TAB_KEY));
    if (obj(c) && c.id !== TAB && t - num(c.at) < TAB_FRESH && num(c.li) > lastInput) return false;
    ls(TAB_KEY, JSON.stringify({ id: TAB, li: lastInput, at: t }));
    return true;
  }
  var lastSave = Date.now(), lastPub = Date.now();
  function tick() {
    var t = Date.now(), dt = Math.min(5000, Math.max(0, t - lastTick)) / 1000; lastTick = t;
    if (padActive()) lastInput = t;
    if (!engaged(t)) held = 0;                         // hidden, or nothing for IDLE: the quiet stretch before doesn't count
    else if (claim(t)) {
      if (t - lastInput < GRACE) { pending += held + dt; held = 0; }
      else held += dt;                                // quiet: counts if they're back within IDLE
    }
    if (t - lastSave >= SAVE_MS) { lastSave = t; flush(); }
    if (t - lastPub >= PUB_MS) { lastPub = t; publish(false); }
  }
  if (!LIB) {
    ['keydown', 'pointerdown', 'pointermove', 'mousemove', 'touchstart', 'wheel'].forEach(function (t) {
      addEventListener(t, mark, { capture: true, passive: true });
    });
    setInterval(tick, 1000);
    document.addEventListener('visibilitychange', function () { tick(); if (document.visibilityState === 'hidden') { held = 0; flush(); publish(true); } });
    addEventListener('pagehide', function () { tick(); flush(); publish(true); });
  }
  // A rename on the Back Room page (another document, so it arrives as a storage event): republish soon, if connected.
  var nameT = 0, lastNamePub = 0;
  if (!LIB) addEventListener('storage', function (e) {
    if (e.key !== 'ol:name' && e.key !== 'party:name') return;
    clearTimeout(nameT);
    nameT = setTimeout(function () {
      if (!conn || !merged) return;                   // not connected yet: the next regular publish carries the name
      lastNamePub = Date.now(); publish(false);
    }, Math.max(NAME_WAIT, lastNamePub + NAME_GAP - Date.now()));
  });

  // ---------------- Firebase ----------------
  // { db, uid(), now(), J, user() } where J is the JSON of the window that owns db (another page's, when we borrow its connection),
  // uid() the account signed in right now and user() the Google account behind it, if it is one (null for the games' anonymous sign-ins).
  var conn = null, connecting = null, merged = false, lastSent = '', busy = false;
  function waitFor(test, ms) {
    return new Promise(function (res, rej) {
      var t0 = Date.now();
      (function poll() { if (test()) return res(); if (Date.now() - t0 > ms) return rej(new Error('timeout')); setTimeout(poll, 250); })();
    });
  }
  function ours(F) { return F && F.apps && F.database && F.auth ? F.apps.filter(function (a) { return a.options && a.options.apiKey === CFG.apiKey && a.name === '[DEFAULT]'; })[0] : null; }
  // wait: the game itself is signing in, so give it a moment rather than making a second anonymous account at the same time.
  function fromApp(app, J, wait) {
    var auth = app.auth(), offset = 0;
    return new Promise(function (res) { var s = auth.onAuthStateChanged(function () { s(); res(); }); })
      .then(function () { return auth.currentUser || !wait ? null : waitFor(function () { return auth.currentUser; }, 15000).catch(function () {}); })
      .then(function () { return auth.currentUser || auth.signInAnonymously().then(function (c) { return c.user; }); })
      .then(function (u) {
        // The same database instance the game uses (asking for it by another URL spelling would start a second one, which Firebase refuses).
        var db = app.database();
        db.ref('.info/serverTimeOffset').on('value', function (s) { offset = s.val() || 0; });
        var cur = function () { return auth.currentUser || u; };
        return { db: db, uid: function () { return cur().uid; }, now: function () { return Date.now() + offset; }, J: J, user: function () { var x = cur(); return googleUser(x, x.uid); } };
      });
  }
  // A hidden same-origin frame with its own copy of the SDK, so we never touch the game's Firebase globals (it may load its
  // own later, or, like Trivium, use another project). Same origin means the same saved sign-in, so the same uid.
  function sidecar() {
    return new Promise(function (res, rej) {
      var fr = document.createElement('iframe');
      fr.setAttribute('aria-hidden', 'true'); fr.tabIndex = -1; fr.title = 'stats';
      fr.style.cssText = 'position:fixed;left:-20px;top:-20px;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
      fr.onload = function () {
        var w = fr.contentWindow, left = 3;
        ['firebase-app-compat.js', 'firebase-auth-compat.js', 'firebase-database-compat.js'].forEach(function (n) {
          var sc = w.document.createElement('script'); sc.src = SDK + n; sc.async = false;
          sc.onload = function () { if (--left === 0) res(w); };
          sc.onerror = function () { rej(new Error('sdk')); };
          w.document.head.appendChild(sc);
        });
      };
      fr.srcdoc = '<!doctype html><html><head><title>stats</title></head><body></body></html>';
      (document.body || document.documentElement).appendChild(fr);
    }).then(function (w) { return fromApp(ours(w.firebase) || w.firebase.initializeApp(CFG), w.JSON, false); })
      .then(function (c) { c.own = true; return c; });
  }
  // Our own frame's connection is open only while it has something to do. The database allows a set number of open
  // connections for the whole site, and one held for every minute somebody plays, to save once a minute, uses them up.
  // It closes REST_MS after a save and opens again for the next. A connection the game or the hub page made is theirs.
  // lentTill: conn() gave it to the in-game leaderboard or a record board, which read from it straight away.
  var REST_MS = 5000, LEND_MS = 45000, restT = 0, lentTill = 0;
  function wake(c) { clearTimeout(restT); if (c.own) c.db.goOnline(); return c; }
  function rest() {
    clearTimeout(restT);
    if (!conn || !conn.own) return;
    restT = setTimeout(function () { if (!busy) conn.db.goOffline(); }, Math.max(REST_MS, lentTill - Date.now()));
  }
  // A hub page's party.js (window.Party, here or in the page around this frame) as a connection: its account, live.
  function fromParty(P, PW) {
    return P.boot().then(function (b) {
      var auth = null; try { auth = b.app ? b.app.auth() : null; } catch (e) { auth = null; }
      var uid = function () { var u = auth && auth.currentUser; return u ? u.uid : b.uid; };
      // The hub page's account: Google when account.js signed it in there (party.js reuses that sign-in), else anonymous.
      var user = function () {
        var u = null;
        try { u = auth ? auth.currentUser : null; if (!u && PW.SiteAccount && PW.SiteAccount.user) u = PW.SiteAccount.user(); } catch (e) { u = null; }
        return googleUser(u, uid());
      };
      return { db: b.db, uid: uid, now: P.now, J: PW.JSON, user: user, auth: auth };
    });
  }
  function getConn() {
    if (conn) return Promise.resolve(wake(conn));
    if (connecting) return connecting;
    var p, P = null, PW = null, app = ours(window.firebase);
    if (LIB && window.Party && window.Party.boot) { P = window.Party; PW = window; }
    try { if (!P && window.parent !== window && window.parent.Party && window.parent.Party.boot) { P = window.parent.Party; PW = window.parent; } } catch (e) {}
    // 1. Inside the home, phone or party layer: borrow the hub page's sign-in (party.js), the account its panels show as "You".
    if (P) p = fromParty(P, PW);
    // 2. The game already has our project's Firebase running (it's online): use it.
    else if (app) p = fromApp(app, JSON, true);
    // 3. Otherwise a frame of our own (never on a hub page, which always has party.js).
    else if (!LIB) p = sidecar();
    else p = Promise.reject(new Error('no party'));
    connecting = p.then(function (c) { conn = c; connecting = null; rest(); return c; }, function (e) { connecting = null; throw e; });
    return connecting;
  }

  // u, when it is the account we publish under and not one of the games' anonymous sign-ins.
  function googleUser(u, uid) { return u && u.uid === uid && u.isAnonymous === false ? u : null; }

  // Ranked ratings from elo.js ('elo:<folder>' in this browser) become the game's 'elo' stat, once a rated match has been played.
  var RATED = ['roadhop', 'boostball', 'rumble-karts', 'backrooms-1v1', 'drop-zone', 'odd-one-out', 'puffer-party', 'turbo-trail', 'lunge-line', 'deepword', 'tumble-trials', 'slipstream', 'chromaflage', 'sky-duel', 'hush-pools', 'keyed-up', 'drift'];
  RATED.forEach(function (g) {
    var prev = READ[g];
    READ[g] = function () { var o = (prev && prev()) || {}, r = sj('elo:' + g); if (r && (r.g | 0) > 0) o.elo = Math.round(num(r.r)); return o; };
  });

  // ---------------- The node ----------------
  // Unranked play (see "Ranked or unranked" below) must not reach the boards through what the game saves either. While the
  // game is unranked, any value READ finds that is new (better than the board's) is noted in 'ranked:skip' instead of
  // kept; back in ranked play that exact value is still passed over, and only a value set after it (a new best) counts.
  // The rating ('elo') is never passed over: elo.js only moves it in a rated match, and a match another player's choice
  // made ranked moves it while this game's switch still says Unranked.
  // What was found while unranked also goes to the unranked stats (bu): a best as it is, a running count the game keeps
  // itself (READ_SUM) by how much it grew since it was last seen.
  var READ_SUM = { summits: 1, towers: 1, crowns: 1, shows: 1, hands: 1 };
  function readGame(o) {
    settleOld(o);
    var f = READ[GAME]; if (!f) return;
    var r = {}; try { r = f() || {}; } catch (e) {}
    var all = json(ls(SKIP_KEY)), sk = obj(all) && obj(all[GAME]) ? all[GAME] : {}, ranked = rankedOn(), noted = false;
    Object.keys(r).forEach(function (k) {
      var v = clean(k, r[k]); if (!(v > 0)) return;
      var had = o.b[GAME] && o.b[GAME][k];
      if (!ranked && k !== 'elo') {
        if (better(k, had, v) !== had && sk[k] !== v) {
          if (READ_SUM[k]) { var grew = v - Math.max(num(had) || 0, num(sk[k]) || 0); if (grew > 0) put(o.bu, GAME, k, Math.min(100, grew), 'add'); }
          else put(o.bu, GAME, k, v, lower(k) ? 'min' : 'max');
          sk[k] = v; noted = true;
        }
        return;
      }
      if (sk[k] === v && k !== 'elo') return;
      var g = o.b[GAME]; if (!g) { if (Object.keys(o.b).length >= MAX_GAMES) return; g = o.b[GAME] = {}; }
      if (g[k] != null || Object.keys(g).length < MAX_STATS) g[k] = better(k, g[k], v);
    });
    if (noted) { all = obj(all) ? all : {}; all[GAME] = sk; ls(SKIP_KEY, JSON.stringify(all)); }
  }
  // The node after this publish, from the node as it stands (cur, which may be null or from the older version).
  // x: { uid, dev, batch, b (bests), hw (watermark), v1, abs: [{ uid, node }] to merge in, keep: [uids] already merged, n, u, now, av }
  // Miles kept from reset record seasons (sx): a record reset wipes the times from the boards, but never the miles they had
  // earned (miles.js). Before the retired names are dropped, the node keeps a small summary of them for each game with
  // seasons: { <folder>: { l: { <track>: best lap seconds }, r: number of race records } }. It is only ever added to (the
  // quicker lap, the larger count) and is carried on in every write, so nothing earned before a reset is lost. leaderboard.js
  // reads it (only for miles; the boards never show these times) and miles.js counts, per track, the better of the kept lap
  // and this season's, and the larger of the two record counts.
  var SX_TRACK = /^[a-z0-9-]{1,20}$/;
  function cleanSx(v) {
    var out = {};
    if (!obj(v)) return out;
    Object.keys(SEASON).forEach(function (gk) {
      var e = v[gk]; if (!obj(e)) return;
      var o = { l: {}, r: 0 };
      if (obj(e.l)) Object.keys(e.l).slice(0, 60).forEach(function (t) { var x = num(e.l[t]); if (SX_TRACK.test(t) && x > 0 && x <= 900) o.l[t] = Math.round(x * 1000) / 1000; });
      var r = Math.floor(num(e.r)); if (r > 0) o.r = Math.min(r, 500);
      if (!has(o.l)) delete o.l;
      if (!o.r) delete o.r;
      if (o.l || o.r) out[gk] = o;
    });
    return out;
  }
  function addSx(sx, gk, l, r) {
    var e = sx[gk] || {}, ll = e.l || {};
    Object.keys(l || {}).forEach(function (t) { if (!(ll[t] > 0) || l[t] < ll[t]) ll[t] = l[t]; });
    if (has(ll)) e.l = ll;
    if ((r || 0) > (e.r || 0)) e.r = Math.min(r, 500);
    if (e.l || e.r) sx[gk] = e;
  }
  // Add a node's (or an account being merged in's) retired record names to sx.
  function keepRetired(sx, rawG) {
    if (!obj(rawG)) return;
    Object.keys(SEASON).forEach(function (gk) {
      var o = rawG[gk]; if (!obj(o)) return;
      var l = {}, recs = {}, n = 0;
      Object.keys(o).forEach(function (k) {
        if (!retired(gk, k)) return;
        var m = SEASONED.exec(k), x = num(o[k]); if (!m || !(x > 0)) return;
        if (m[1] === 'lap' && SX_TRACK.test(m[3]) && x <= 900) { if (!(l[m[3]] > 0) || x < l[m[3]]) l[m[3]] = Math.round(x * 1000) / 1000; }
        else if (m[1] === 'rec' && /^[a-z0-9-]{1,20}:\d{1,3}$/.test(m[3]) && !recs[m[3]]) { recs[m[3]] = 1; n++; }
      });
      addSx(sx, gk, l, n);
    });
  }
  function apply(cur, x) {
    cur = obj(cur) ? cur : {};
    var sx = cleanSx(cur.sx);
    keepRetired(sx, cur.g);
    (x.abs || []).forEach(function (a) {
      if (!obj(a.node)) return;
      var o = cleanSx(a.node.sx); Object.keys(o).forEach(function (gk) { addSx(sx, gk, o[gk].l, o[gk].r); });
      keepRetired(sx, a.node.g);
    });
    var g = cleanG(cur.g), d = cleanDays(cur.d), q = cleanStamps(cur.q, MAX_DEV, okDev), al = cleanStamps(cur.al, MAX_AL, okUid);
    var absAv = '';
    var lg = cur.v === 2 ? cleanSecs(cur.lg) : null;          // (an empty lg isn't stored: a v 2 node without one has no legacy time)
    function S(gk) { return (g[gk] && g[gk].s) || 0; }
    function addS(gk, n) {
      n = Math.floor(n); if (!(n > 0)) return;
      if (!g[gk]) { if (Object.keys(g).length >= MAX_GAMES) return; g[gk] = {}; }
      g[gk].s = Math.min(1e9 - 1, S(gk) + n);
    }
    function best(gk, k, v) {
      if (!g[gk]) { if (Object.keys(g).length >= MAX_GAMES) return; g[gk] = {}; }
      if (g[gk][k] != null || Object.keys(g[gk]).length < MAX_STATS) g[gk][k] = better(k, g[gk][k], v);
    }
    // The same stats from unranked play (never seconds, never the rating): the better of the node's and this browser's.
    var gu = cleanG(cur.gu, true);
    function ubest(gk, k, v) {
      if (k === 's' || k === 'elo') return;
      if (!gu[gk]) { if (Object.keys(gu).length >= MAX_GAMES) return; gu[gk] = {}; }
      if (gu[gk][k] != null || Object.keys(gu[gk]).length < MAX_STATS) gu[gk][k] = better(k, gu[gk][k], v);
    }
    // Never below what this browser last saw committed (an older copy of this file may have written a smaller total).
    Object.keys(x.hw).forEach(function (gk) { if (S(gk) < x.hw[gk]) addS(gk, x.hw[gk] - S(gk)); });
    // A node from the older version (or none): everything in it so far is legacy time.
    if (!lg) { lg = {}; Object.keys(g).forEach(function (gk) { if (S(gk) > 0) lg[gk] = S(gk); }); }
    // This browser's record from before, once: the larger, as the older version did, for the account it last published
    // under; added, if it never published (then it's only this browser's own time).
    if (x.v1) Object.keys(x.v1.g).forEach(function (gk) {
      var v = x.v1.g[gk], l = lg[gk] || 0;
      if (!x.v1.u) { addS(gk, v); lg[gk] = l + v; }
      else if (v > l) { addS(gk, v - l); lg[gk] = v; }
    });
    // This browser's new seconds, unless this batch was already added.
    if (x.batch && !(q[DEV] >= x.batch.id)) {
      Object.keys(x.batch.g).forEach(function (gk) { addS(gk, x.batch.g[gk]); });
      d = addDays(d, x.batch.d, 'add');
      q[DEV] = x.batch.id;
    }
    // Anonymous accounts their owner merged into this one: time since batches added, legacy time the larger, bests the better.
    x.abs.forEach(function (a) {
      if (al[a.uid]) return;
      var xg = cleanG(a.node.g), xlg = a.node.v === 2 ? cleanSecs(a.node.lg) : null;
      Object.keys(xg).forEach(function (gk) {
        var xs = xg[gk].s || 0, xl = xlg ? Math.min(xs, xlg[gk] || 0) : xs, l = lg[gk] || 0;
        addS(gk, (xs - xl) + Math.max(0, xl - l));
        if (xl > l) lg[gk] = xl;
        Object.keys(xg[gk]).forEach(function (k) { if (k !== 's') best(gk, k, xg[gk][k]); });
      });
      var xu = cleanG(a.node.gu, true);
      Object.keys(xu).forEach(function (gk) { Object.keys(xu[gk]).forEach(function (k) { ubest(gk, k, xu[gk][k]); }); });
      d = addDays(d, cleanDays(a.node.d), 'max');
      if (!absAv && okAv(a.node.av) && a.node.av !== 'a0') absAv = a.node.av;
      al[a.uid] = Math.round(x.now);
    });
    x.keep.forEach(function (u) { if (!al[u]) al[u] = Math.round(x.now); });
    // Bests from this browser.
    Object.keys(x.b).forEach(function (gk) { Object.keys(x.b[gk]).forEach(function (k) { best(gk, k, x.b[gk][k]); }); });
    Object.keys(x.bu || {}).forEach(function (gk) { Object.keys(x.bu[gk]).forEach(function (k) { ubest(gk, k, x.bu[gk][k]); }); });
    Object.keys(gu).forEach(function (gk) { delete gu[gk].elo; if (!has(gu[gk])) delete gu[gk]; });
    // Unranked stats never crowd out the rest: past GU_CAP characters, the game with the most to say goes first.
    while (has(gu) && JSON.stringify(gu).length > GU_CAP) {
      var big = Object.keys(gu).sort(function (a, b) { return JSON.stringify(gu[b]).length - JSON.stringify(gu[a]).length; })[0];
      delete gu[big];
    }
    Object.keys(lg).forEach(function (gk) { if (!g[gk]) delete lg[gk]; else lg[gk] = Math.min(lg[gk], S(gk)); });
    q = cleanStamps(q, MAX_DEV, okDev); al = cleanStamps(al, MAX_AL, okUid);
    var nd = { n: x.n, c: colorOf(x.uid), x: 0, z: 0, h: 0, ts: Math.round(x.now), v: 2, st: seatOf(x.uid), g: g, d: d, lg: lg, q: q };
    if (has(sx)) nd.sx = sx;                                    // miles kept from before a record reset (see keepRetired)
    if (has(gu)) nd.gu = gu;                                    // stats from unranked play (the Leaderboards' filter)
    if (has(al)) nd.al = al;
    if (okUid(cur.to) && cur.to !== x.uid) nd.to = cur.to;     // this account was merged into another (its owner said so)
    if (obj(cur.w)) nd.w = cur.w;                               // the wallet's mirror (wallet.js), kept as it is
    // An Avis miles claim (avismiles.js writes it straight to the node): ac, sealed to the admin key, and act, when it was sent.
    if (okGe(cur.ac) && num(cur.act) > 0) { nd.ac = cur.ac; nd.act = Math.floor(num(cur.act)); }
    // The player's edited avatar (avatar.js): this browser's saved choice for this account, else what the node already says.
    // An anonymous account merged in just now brings its avatar along if this account has none of its own.
    var av = okAv(x.av) ? x.av : okAv(cur.av) ? cur.av : absAv;
    if (av && !(av === 'a0' && !okAv(cur.av))) nd.av = av;
    // The colour of the player's name tile (avatar.js), kept the same way. Only a Google account publishes its own choice.
    var nt = x.u && okNt(x.nt) ? x.nt : okNt(cur.nt) ? cur.nt : '';
    if (nt && !(nt === 't0' && !okNt(cur.nt))) nd.nt = nt;
    // Which of their badges the player picked to show (miles.js: localStorage badges:v1), kept the same way; any account.
    var bp = okBp(x.bp) ? x.bp : okBp(cur.bp) ? cur.bp : '';
    if (bp && !(bp === 'p0' && !okBp(cur.bp))) nd.bp = bp;
    // Ratings the game server signed for this account (elo.js sg), one a game: the newer of this browser's and the node's.
    var sg = {}; RATED.forEach(function (g) { var t = newerSg(obj(x.sg) && x.sg[g], obj(cur.sg) && cur.sg[g], x.uid, g); if (t) sg[g] = t; });
    if (has(sg)) nd.sg = sg;
    // A Google account: say so. Who it is goes in ge, for the admin page only: anyone signed in can read the rest of the node.
    if (x.u) {
      nd.ga = 1;
      // Its email and name, sealed so only the admin page can open them (ge): sealed just now, else as the node already has it.
      var ge = okGe(x.ge) ? x.ge : okGe(cur.ge) ? cur.ge : '';
      if (ge) nd.ge = ge;
    }
    // Keep the node small enough for leaderboard.js (16,000 characters): drop the oldest days first.
    var days = Object.keys(nd.d).sort();
    var room = NODE_CAP + (nd.sg ? JSON.stringify(nd.sg).length : 0);      // (signed ratings never cost a player their history)
    while (days.length && JSON.stringify(nd).length > room) delete nd.d[days.shift()];
    if (!has(nd.d)) delete nd.d;
    if (!has(nd.lg)) delete nd.lg;
    return nd;
  }
  // The avatar code that travels in the node as av (avatar.js checks it again before drawing): 'a2:' and fifteen numbers
  // (every feature, in avatar.js's CODE_KEYS order), the older 'a1:<skin>.<hairc>.<eyec>.<shirt>.<hat>', or 'a0' once the player has gone back to their own. localAv: what this browser has saved for this account
  // (localStorage avatar:v1, written by the editor on the hub pages), or '' when it has nothing to say.
  function okAv(a) { return typeof a === 'string' && (a === 'a0' || /^a1:\d{1,2}(\.\d{1,2}){4}$/.test(a) || /^a2:\d{1,2}(\.\d{1,2}){14}$/.test(a)); }
  var AV1 = ['skin', 'hairc', 'eyec', 'shirt', 'hat'], AV2 = ['bg', 'skin', 'face', 'hair', 'hairc', 'eyes', 'eyec', 'brows', 'mouth', 'glasses', 'freckles', 'blush', 'hat', 'hatc', 'shirt'];
  function localAv(uid) {
    var o = sj('avatar:v1'); if (!obj(o) || o.v !== 1 || o.uid !== uid) return '';
    var set = function (k) { return Number.isInteger(o[k]) && o[k] >= 0 && o[k] < 100; }, val = function (k) { return o[k]; };
    var n = AV2.filter(set).length;
    if (n === AV2.length) return 'a2:' + AV2.map(val).join('.');
    // An edit from the first editor that avatar.js hasn't filled out yet (it does when a hub page next loads): its five.
    return !n ? 'a0' : n === AV1.length && AV1.every(set) ? 'a1:' + AV1.map(val).join('.') : '';
  }
  // The name tile's colour travels as nt: 't1:<index>' or 't0' (back to the default); avatar.js checks the index before
  // painting. localNt: this browser's saved choice for this account (localStorage nametile:v1), or '' with nothing to say.
  function okNt(t) { return typeof t === 'string' && (t === 't0' || /^t1:[1-9]\d?$/.test(t)); }
  function localNt(uid) {
    var o = sj('nametile:v1'); if (!obj(o) || o.v !== 1 || o.uid !== uid || !Number.isInteger(o.t) || o.t < 0 || o.t > 99) return '';
    return o.t ? 't1:' + o.t : 't0';
  }
  // The badge pick travels as bp: 'p1:<shown items>/<hidden items>' or 'p0' (automatic); miles.js checks it again and
  // only ever uses it to hide or order badges the player holds. localBp: this browser's pick for this account, or ''.
  function okBp(b) { return typeof b === 'string' && b.length <= 1200 && (b === 'p0' || /^p1:[a-z0-9.,:-]*\/[a-z0-9.,:-]*$/.test(b)); }
  function localBp(uid) {
    var o = sj('badges:v1'); if (!obj(o) || o.v !== 1 || o.uid !== uid) return '';
    if (o.auto) return 'p0';
    var ok = function (a) { return Array.isArray(a) ? a.filter(function (x) { return typeof x === 'string' && /^[am]\.[a-z0-9-]{1,30}(?::[a-z0-9-]{1,30})?$/.test(x); }).slice(0, 24) : []; };
    var b = 'p1:' + ok(o.s).join(',') + '/' + ok(o.h).join(',');
    return okBp(b) ? b : '';
  }
  function readSg(t, uid, g) {
    try {
      var p = typeof t === 'string' && t.length < 900 ? t.split('.') : [];
      var v = p.length === 3 && p[0] === 'v1' ? JSON.parse(atob(p[1].replace(/-/g, '+').replace(/_/g, '/'))) : null;
      return v && v.u === uid && v.k === g && isFinite(v.g) && isFinite(v.t) ? v : null;
    } catch (e) { return null; }
  }
  function newerSg(a, b, uid, g) {
    var x = readSg(a, uid, g), y = readSg(b, uid, g);
    return x && (!y || x.g > y.g || (x.g === y.g && x.t >= y.t)) ? a : y ? b : '';
  }
  function localSg(uid) { var o = {}; RATED.forEach(function (g) { var r = sj('elo:' + g); if (r && readSg(r.sg, uid, g)) o[g] = r.sg; }); return o; }
  function okGe(v) { return typeof v === 'string' && /^1\.[A-Za-z0-9+/=]{20,120}\.[A-Za-z0-9+/=]{8,40}\.[A-Za-z0-9+/=]{20,600}$/.test(v); }
  // A Google account's email and name, sealed to the admin key, when this browser hasn't sealed them yet ('' otherwise).
  // The name is only kept as a number (hash), so it can't be read in the browser's storage after signing out.
  function geFor(u, uid) { return uid + ' ' + hash(cleanName(u.displayName, 40)); }
  function sealGe(u, uid) {
    if (!u || !u.email || ls(GE_KEY) === geFor(u, uid) || !window.crypto || !crypto.subtle) return Promise.resolve('');
    return sealer().then(function (seal) { return seal({ k: 'ge', e: String(u.email).slice(0, 200), g: cleanName(u.displayName, 40), u: uid }); })
      .then(function (b) { return okGe(b) ? b : ''; }, function () { return ''; });
  }
  function totals(nd) { var out = {}; Object.keys((nd && nd.g) || {}).forEach(function (gk) { if (nd.g[gk].s > 0) out[gk] = nd.g[gk].s; }); return out; }
  function readNode(c, uid) { return c.db.ref(PATH + '/' + uid).once('value').then(function (s) { return s.val(); }); }

  // One publish: batch the unsent seconds, then add them (and the bests, the name, any account to merge) in one transaction.
  // force: send even if nothing changed (the first publish of a page, a link).
  function run(c, force) {
    var uid = c.uid(), u = null;
    try { u = c.user ? c.user() : null; } catch (e) { u = null; }
    var o = change(function (x) {
      if (!x.out && has(x.un)) { x.out = { u: uid, id: newId(x), g: x.un, d: x.ud }; x.un = {}; x.ud = {}; }
    });
    var n = myName(u), sig = JSON.stringify([uid, n, o.b, !!u, u && u.displayName, o.bu]);
    var lk = Object.keys(o.lk).filter(function (k) { return o.lk[k] === uid; });
    if (!force && !o.out && !lk.length && !(o.v1 && (!o.v1.u || o.v1.u === uid)) && sig === lastSent && merged) return Promise.resolve(false);
    // A batch made while signed in as another account (a sign-in or sign-out since): give it to this one, unless it already
    // reached that account's node.
    var pre = Promise.resolve(o.out);
    if (o.out && o.out.u !== uid) pre = c.db.ref(PATH + '/' + o.out.u + '/q/' + DEV).once('value').then(function (s) {
      var done = num(s.val()) >= o.out.id, old = o.out.id;
      var o2 = change(function (x) { if (x.out && x.out.id === old) x.out = done ? null : { u: uid, id: newId(x), g: x.out.g, d: x.out.d }; });
      return o2.out && o2.out.u === uid ? o2.out : null;
    });
    // Anonymous accounts this browser linked to this one: merge each whose own node says so.
    var abs = [];
    var pre2 = pre.then(function (batch) {
      return Promise.all(lk.map(function (xu) {
        return readNode(c, xu).then(function (v) { if (obj(v) && v.to === uid) abs.push({ uid: xu, node: v }); else change(function (x) { delete x.lk[xu]; }); });
      })).then(function () { return batch; });
    });
    return pre2.then(function (batch) { return sealGe(u, uid).then(function (ge) { return [batch, ge]; }); }).then(function (bg) {
      var batch = bg[0], ge = bg[1];
      var keep = Object.keys(o.lkd).filter(function (k) { return o.lkd[k] === uid; });
      var v1 = o.v1 && (!o.v1.u || o.v1.u === uid) ? o.v1 : null;
      var x = { uid: uid, batch: batch, b: o.b, bu: o.bu, hw: hwOf(o, uid), v1: v1, abs: abs, keep: keep, n: n, u: u, now: c.now(), av: localAv(uid), nt: localNt(uid), bp: localBp(uid), sg: localSg(uid), ge: ge };
      return c.db.ref(PATH + '/' + uid).transaction(function (cur) {
        x.now = c.now();
        return c.J.parse(JSON.stringify(apply(cur, x)));
      }, null, false).then(function (r) {
        if (!r || !r.committed) { lastSent = ''; return false; }
        var nd = r.snapshot.val();
        change(function (y) {
          if (batch && y.out && y.out.id === batch.id) y.out = null;
          if (v1) y.v1 = null;
          abs.forEach(function (a) { delete y.lk[a.uid]; y.lkd[a.uid] = uid; });
          y.hw = [[uid, totals(nd)]].concat(y.hw.filter(function (e) { return e[0] !== uid; })).slice(0, MAX_HW);
        });
        ls('lbs:uid', uid);
        if (u && nd && okGe(ge) && nd.ge === ge) ls(GE_KEY, geFor(u, uid));   // sealed and saved: no need to seal it again in this browser
        lastSent = sig; merged = true;
        return true;
      });
    });
  }
  // closing: the page is going away or out of sight: only if already connected (the batch is saved here either way, and
  // goes with the next publish of any game in this browser if this one doesn't finish).
  // An automated browser (navigator.webdriver: a test script, here or on a developer's computer) counts play time in its own
  // browser only and never writes it to the live Leaderboards, unless the test asks to (__lbs.publish or __lbs.setPub, below).
  var testPub = false;
  function publish(closing, force) {
    flush();
    if (navigator.webdriver && !testPub) return Promise.resolve(false);
    change(readGame);
    var o = load();
    if (!has(o.un) && !o.out && !has(o.b) && !has(o.bu) && !o.v1 && !has(o.lk)) return Promise.resolve(false);
    if (closing && !conn) return Promise.resolve(false);
    if (busy) return Promise.resolve(false);
    busy = true;
    return getConn().then(function (c) { return run(c, force || !merged); })
      .catch(function () { lastSent = ''; return false; })
      .then(function (r) { busy = false; rest(); return r; });
  }

  // ---------------- Linking an anonymous account to the Google account that just signed in (hub pages) ----------------
  // old: the anonymous firebase user the page had before the Google sign-in; P: the page's party.js; G: the Google uid.
  // Writes `to: G` on the old node as the old account (a second app, in memory only), then lets G's next publish merge it.
  function asUser(user, fn) {
    var F = window.firebase;
    if (!F || !F.initializeApp || !F.auth) return Promise.reject(new Error('no sdk'));
    var app2 = F.initializeApp(CFG, 'lbs-link-' + rid(6)), a2 = app2.auth();
    return a2.setPersistence(F.auth.Auth.Persistence.NONE)
      .then(function () { return a2.updateCurrentUser(user); })
      .then(function () { if (!a2.currentUser || a2.currentUser.uid !== user.uid) throw new Error('not linked'); return fn(app2.database(CFG.databaseURL)); })
      .then(function (r) { app2.delete().catch(function () {}); return r; }, function (e) { app2.delete().catch(function () {}); throw e; });
  }
  var anyTarget = false;     // tests only (no Google account in a test browser): let an anonymous account be the target
  // party.js follows the sign-in a moment later (on the phone page in the home page's frame, through saved storage).
  function whenGoogle(P, G, X) {
    var t0 = Date.now();
    function ready() {
      return P.boot().then(function (b) {
        var cu = null; try { cu = b.app.auth().currentUser; } catch (e) { cu = null; }
        if (cu && (!cu.isAnonymous || anyTarget) && cu.uid !== X && (!G || cu.uid === G)) return b;
        if (Date.now() - t0 > 15000) throw new Error('no google');
        return new Promise(function (r) { setTimeout(r, 500); }).then(ready);
      });
    }
    return ready();
  }
  // A guest account marked by account.js when someone signed in on a page without party.js: merge it now (hub pages).
  function toMerge(G) { var lk = load().lk; return Object.keys(lk).some(function (k) { return lk[k] === G; }); }
  function mergeLinks(P, G) {
    if (!P || !P.boot || !okUid(G) || !toMerge(G)) return Promise.resolve('none');
    return whenGoogle(P, G).then(getConn).then(function (c) { return run(c, true); });
  }
  function link(old, P, G) {
    if (!old || !okUid(old.uid) || old.isAnonymous !== true || !P || !P.boot) return Promise.resolve('skip');
    var X = old.uid;
    return whenGoogle(P, G, X).then(function (b) {
      var gu = b.app.auth().currentUser.uid;
      return b.db.ref(PATH + '/' + X).once('value').then(function (s) {
        var xv = s.val();
        if (!obj(xv) || !obj(xv.g)) return 'none';                  // nothing on the board to move
        if (okUid(xv.to) && xv.to !== gu) return 'elsewhere';         // already merged into another account
        var mark = xv.to === gu ? Promise.resolve() : asUser(old, function (db2) { return db2.ref(PATH + '/' + X).update({ to: gu, ts: Math.round(P.now ? P.now() : Date.now()) }); });
        return mark.then(function () {
          change(function (o) { o.lk[X] = gu; });
          return getConn().then(function (c) { return run(c, true); }).then(function () { return 'linked'; });
        });
      });
    });
  }

  // ---------------- The Leaderboard button ----------------
  // Every game page gets a "Leaderboard" button that opens this game's boards (leaderboard.js in its game mode, loaded
  // the first time the button is pressed) in a panel over the page; the same boards are on the Back Room page.
  // It must never sit over play or over a menu's own text. Where it goes:
  //  - a game with a #menu: inside that menu, as its last item (so it shows exactly when the menu does and scrolls with it);
  //  - a page with no #menu and no canvas (the word and football puzzles): at the end of the page, under the puzzle;
  //  - a page with a canvas and no #menu: a small round button fixed in the bottom left corner, hidden while the pointer
  //    is locked and for 8 s after any key press or any press on the page, so it is only there when nobody is playing.
  // The script tag can override: data-board="off" (none), "tl", "tr", "bl", "br" (fixed in that corner, with the label),
  // or data-board-in="<css selector>" (appended inside that element instead), and data-board-touch for touch screens only.
  function boardButton() {
    var where = (me0 && me0.getAttribute('data-board')) || '', into = (me0 && me0.getAttribute('data-board-in')) || '';
    // data-board-touch="<css selector>": on a phone or tablet the button and switch go inside that element (the end of a pause
    // or start card) and nowhere else, for games whose board or buttons reach the corner they would float in
    var tin = (me0 && me0.getAttribute('data-board-touch')) || '', calm = false;
    try { if (tin && matchMedia('(pointer: coarse)').matches && document.querySelector(tin)) { into = tin; where = ''; calm = true; } } catch (e) {}
    // No check for being inside a frame: the home page, phone page and party layer all open games in one, and that is
    // how nearly everyone plays, so the button has to be there too.
    if (where === 'off') return;
    var b = document.createElement('button'), open = false, loading = null, lastPlay = 0, fixed = true, tail = false;
    var ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>';
    var LOOK = 'align-items:center;justify-content:center;gap:7px;font:600 14px/1 system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:0;text-transform:none;color:#1c1b19;background:rgba(255,255,255,.96);' +
      'border:1px solid rgba(0,0,0,.22);border-radius:999px;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.18);-webkit-tap-highlight-color:transparent;margin:0;width:auto;height:auto;min-width:0;';
    b.type = 'button'; b.id = 'brlb-open'; b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('data-no-ad-refresh', '');
    function field(t) { return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable); }
    function want() {
      if (open) return false;
      if (!fixed) return true;
      if (document.querySelector('canvas')) return !document.pointerLockElement && Date.now() - lastPlay > 8000;
      return true;
    }
    var pin = null, shell = b, sw = rankSwitch();
    function tick() { var w = want(); if ((shell.style.display !== 'none') !== w) shell.style.display = w ? 'inline-flex' : 'none'; if (pin) pin(); }
    function script(src, attrs) {
      return new Promise(function (res, rej) {
        var s = document.createElement('script'); s.src = src; Object.keys(attrs || {}).forEach(function (k) { s.setAttribute(k, attrs[k]); });
        s.onload = res; s.onerror = function () { rej(new Error('load')); }; document.head.appendChild(s);
      });
    }
    b.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (!loading) loading = (window.NameFilter ? Promise.resolve() : script('/namefilter.js').catch(function () {}))
        .then(function () { return window.BackRoomBoards && window.BackRoomBoards.open ? null : script('/e63334287a3deaa3/leaderboard.js', { 'data-game': GAME }); });
      loading.then(function () {
        var B = window.BackRoomBoards; if (!B || !B.open) return;
        open = true; tick();
        B.open(function () { open = false; tick(); try { b.focus(); } catch (e2) {} });
      }).catch(function () { loading = null; });
    });
    // Most menus are taller than the screen, which leaves the button at the end of one out of sight. So while a menu's own
    // button is laid out (the menu is showing) but scrolled out of view, a copy is pinned in the bottom right corner; it goes
    // as soon as the real one scrolls into view, the menu closes or the panel opens. The observer catches scrolling and menus
    // hidden with `hidden` or display:none; a light check twice a second also catches menus faded out with opacity or
    // visibility (one checkVisibility call, nothing else).
    function pill(row) {
      if (!window.IntersectionObserver) return;
      var p = document.createElement('button'), seen = true, laid = false;
      p.type = 'button'; p.id = 'brlb-pin'; p.setAttribute('aria-haspopup', 'dialog'); p.setAttribute('data-no-ad-refresh', '');
      p.innerHTML = ICON + '<span>Leaderboard</span>'; p.setAttribute('aria-label', 'Leaderboard');
      p.style.cssText = 'display:inline-flex;position:static;' + LOOK + 'padding:9px 16px 9px 13px;min-height:38px';
      // pinned together with a copy of the Ranked | Unranked switch
      var pw = document.createElement('div'), ps = rankSwitch();
      // on a phone, either way up, the copy is the round trophy only (with gameshop.js's round shop button above it) and no
      // switch, so the menu buttons under it can be pressed; the switch itself is in the real row at the end of the menu
      var nar = window.matchMedia ? matchMedia('(max-width:560px),(max-height:480px)') : null;
      function slim() {
        var n = !!(nar && nar.matches); p.lastChild.style.display = n ? 'none' : ''; p.style.padding = n ? '0' : '9px 16px 9px 13px'; p.style.width = n ? '40px' : 'auto'; p.style.minHeight = n ? '40px' : '38px';
        ps.style.display = n ? 'none' : 'inline-flex'; pw.style.flexDirection = n ? 'column-reverse' : 'row-reverse';
      }
      pw.style.cssText = 'position:fixed;bottom:calc(12px + env(safe-area-inset-bottom,0px));right:calc(12px + env(safe-area-inset-right,0px));z-index:2147481000;display:none;align-items:center;gap:8px;flex-direction:row-reverse;margin:0;padding:0';
      pw.appendChild(p); pw.appendChild(ps);
      slim(); if (nar && nar.addEventListener) nar.addEventListener('change', slim);
      p.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); b.click(); });
      function shown() {
        if (open || seen || !laid) return false;
        // the menu itself, not the row: the row is hidden while the copy shows (below)
        try { var m = row.parentNode; if (m && m.checkVisibility && !m.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false; } catch (e) {}
        return true;
      }
      // never both at once: with the real row only peeking in at the bottom edge, the two sat on top of each other
      pin = function () { var w = shown(); if ((pw.style.display !== 'none') !== w) { pw.style.display = w ? 'inline-flex' : 'none'; row.style.visibility = w ? 'hidden' : ''; } };
      new IntersectionObserver(function (es) {
        var e = es[es.length - 1]; seen = e.intersectionRatio >= 0.6; laid = e.boundingClientRect.width > 0; pin();
      }, { threshold: [0, 0.6] }).observe(b);
      (document.body || document.documentElement).appendChild(pw);
      setInterval(pin, 500);
    }
    function mount() {
      var host = null;
      if (!where) {
        try { host = into ? document.querySelector(into) : null; } catch (e) { host = null; }
        var menu = host ? null : document.getElementById('menu');
        if (menu) {
          // the menu's card, when the menu is just a full-screen wrapper round one
          host = menu;
          var kids = [].filter.call(menu.children, function (c) { return c.tagName !== 'SCRIPT' && c.tagName !== 'STYLE'; });
          if (kids.length === 1 && kids[0].children.length > 1 && /^(DIV|SECTION|FORM|MAIN|ARTICLE)$/.test(kids[0].tagName)) host = kids[0];
        } else if (!host && !document.querySelector('canvas')) {
          host = document.querySelector('main') || document.body;
          tail = true;
        }
      }
      if (host) {
        fixed = false;
        var row = document.createElement('div');
        row.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;flex:none;grid-column:1/-1;width:100%;margin:' + (tail ? '22px 0 26px' : '14px 0 2px') + ';padding:0;box-sizing:border-box';
        b.innerHTML = ICON + '<span>Leaderboard</span>';
        b.style.cssText = 'display:inline-flex;position:static;' + LOOK + 'padding:9px 16px 9px 13px;min-height:38px';
        row.appendChild(b); row.appendChild(sw); host.appendChild(row);
        if (!tail && !calm) pill(row);
      } else {
        var v = where.charAt(0) === 't' ? 'top' : 'bottom', h = where.charAt(1) === 'r' ? 'right' : 'left';
        var pos = 'position:fixed;' + v + ':calc(10px + env(safe-area-inset-' + v + ',0px));' + h + ':calc(10px + env(safe-area-inset-' + h + ',0px));z-index:2147481000;display:none;';
        // the button and the Ranked | Unranked switch side by side in the corner, shown and hidden together
        shell = document.createElement('div');
        shell.style.cssText = pos + 'align-items:center;gap:8px;flex-direction:' + (h === 'right' ? 'row-reverse' : 'row') + ';margin:0;padding:0';
        if (where) { b.innerHTML = ICON + '<span>Leaderboard</span>'; b.style.cssText = 'display:inline-flex;position:static;' + LOOK + 'padding:8px 13px 8px 10px;min-height:34px'; }
        else { b.innerHTML = ICON; b.setAttribute('aria-label', 'Leaderboard'); b.title = 'Leaderboard'; b.style.cssText = 'display:inline-flex;position:static;' + LOOK + 'padding:0;width:40px;height:40px;min-width:40px'; }
        shell.appendChild(b); shell.appendChild(sw);
        document.addEventListener('keydown', function (e) { if (!field(e.target)) lastPlay = Date.now(); }, true);
        document.addEventListener('pointerdown', function (e) { if (e.target !== b && !shell.contains(e.target) && !(e.target.closest && e.target.closest('.lbd-modal'))) lastPlay = Date.now(); }, true);
        (document.body || document.documentElement).appendChild(shell);
        setInterval(tick, 500);
      }
      tick();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  }

  // ---------------- Ranked or unranked ----------------
  // Every game with this file can be played ranked (the default) or unranked, chosen with the Ranked | Unranked switch
  // next to its Leaderboard button and remembered per game in this browser: localStorage 'ranked:v1' = { <folder>: 0 }
  // for the games set to unranked (a game not listed is ranked). Unranked play counts play time as always (time played,
  // not how well) and never the rating, and its scores are kept apart from the ranked ones: BackRoomStats.add/min/max
  // write to the unranked stats (bu here, gu in the node) instead of the ranked ones, and a best the game saves itself
  // is passed over for the ranked boards (readGame, 'ranked:skip') and kept for the unranked ones. The Leaderboards show
  // either set, or both together, with their Ranked | Unranked | Total filter (leaderboard.js); miles, badges and titles
  // only ever use the ranked set. elo.js leaves the rating alone, and Shell Crackers checks the switch for its own rating.
  // Held results: in a rated game (RATED) an unranked result isn't written at once. elo.js only learns at the end of a
  // match whether another player's choice made it ranked (Ranked wins there), so the results wait in hl and elo.js calls
  // BackRoomRanked.settle(true | false): true moves the last HOLD_MS of them to the ranked stats, false to the unranked
  // ones. With no verdict (practice, bots, the page closed) they go to the unranked stats once they are HOLD_MS old.
  // window.BackRoomRanked = { game, on(), set(true | false), pref(), match(true | false), settle(true | false) }; a 'backroom:ranked' event on
  // document carries { game, ranked }.
  // Ranked wins: an online game can tell this file that someone else in the match chose Ranked (BackRoomRanked.match(true),
  // and match(false) when that stops being so or the match is left). While it is set the match counts as ranked here
  // too, whatever this player's switch says: on() is true, the switch shows Ranked, and stats and the rating count.
  // It is never saved, and pref() still gives the player's own choice (what the game tells the other players).
  // Boostball and Shell Crackers do that. In the other rated games (RATED) elo.js applies the same rule to the rating
  // alone when the match is reported (see Ranked wins in elo.js), so there on() stays the player's own choice.
  var RANK_KEY = 'ranked:v1', SKIP_KEY = 'ranked:skip', rankMatch = false;
  function rankedPref() {
    if (!GAME) return true;
    var o = json(ls(RANK_KEY));
    return !(obj(o) && o[GAME] === 0);
  }
  function rankedOn() { return rankMatch || rankedPref(); }
  var rankUi = [];
  function setRanked(on) {
    on = !!on; if (!GAME || on === rankedPref()) return;
    var was = rankedOn();
    if (was !== (rankMatch || on)) { try { change(readGame); } catch (e) {} }   // what was earned so far counts under the mode it was earned in
    var o = json(ls(RANK_KEY)); o = obj(o) ? o : {};
    if (on) delete o[GAME]; else o[GAME] = 0;
    ls(RANK_KEY, JSON.stringify(o));
    rankChanged(true);
  }
  function setMatch(on) {
    on = !!on; if (!GAME || on === rankMatch) return;
    var was = rankedOn();
    if (was !== (on || rankedPref())) { try { change(readGame); } catch (e) {} }
    rankMatch = on;
    if (was !== rankedOn()) rankChanged(false);
  }
  function rankedT(s) { try { return window.BackRoomLang ? window.BackRoomLang.t(s) : s; } catch (e) { return s; } }
  function rankChanged(mine) {
    var on = rankedOn();
    rankUi.forEach(function (f) { try { f(on); } catch (e) {} });
    try { document.dispatchEvent(new CustomEvent('backroom:ranked', { detail: { game: GAME, ranked: on } })); } catch (e) {}
    if (mine) rankToast(on);
  }
  if (!LIB && GAME) {
    window.addEventListener('storage', function (e) { if (e.key === RANK_KEY) rankChanged(false); });
    try {
      if (window.BackRoomLang) window.BackRoomLang.add({
        'Ranked': 'Con ranking', 'Unranked': 'Sin ranking', 'Match type': 'Tipo de partida',
        'Ranked: your scores, records and rating count on the Leaderboards': 'Con ranking: tus puntajes, récords y puntaje de ranking cuentan en las Tablas de posiciones',
        'Unranked: for practice. Your scores go on the Unranked boards only, and your rating stays put': 'Sin ranking: para practicar. Tus puntajes van solo a las tablas Sin ranking, y tu puntaje de ranking no cambia',
        'Ranked: counts on the Leaderboards': 'Con ranking: cuenta en las Tablas de posiciones',
        'Unranked: practice. Scores go on the Unranked boards only': 'Sin ranking: práctica. Los puntajes van solo a las tablas Sin ranking',
        'This match stays ranked: another player chose Ranked': 'Esta partida sigue con ranking: otro jugador eligió Con ranking',
        'Unranked: practice. Scores go on the Unranked boards only. A match with a Ranked player still counts as ranked': 'Sin ranking: práctica. Los puntajes van solo a las tablas Sin ranking. Una partida con un jugador Con ranking cuenta como Con ranking'
      });
    } catch (e) {}
  }
  // A short note at the top of the screen after the switch is flipped.
  var toastEl = null, toastT = 0;
  function rankToast(on) {
    try {
      if (!toastEl) {
        toastEl = document.createElement('div'); toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite');
        toastEl.style.cssText = 'position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top,0px));transform:translate(-50%,-12px);z-index:2147483000;' +
          'max-width:min(92vw,460px);box-sizing:border-box;padding:10px 16px;border-radius:14px;background:rgba(10,14,28,.94);color:#fff;' +
          'font:600 14px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.35);' +
          'border:1px solid rgba(255,255,255,.16);pointer-events:none;opacity:0;transition:opacity .22s ease-out,transform .22s ease-out';
        (document.body || document.documentElement).appendChild(toastEl);
      }
      toastEl.style.borderColor = on ? 'rgba(255,214,107,.7)' : 'rgba(255,255,255,.16)';
      toastEl.textContent = rankedT(on ? (rankedPref() ? 'Ranked: counts on the Leaderboards' : 'This match stays ranked: another player chose Ranked') :
        RATED.indexOf(GAME) >= 0 || GAME === 'shell-crackers' ? 'Unranked: practice. Scores go on the Unranked boards only. A match with a Ranked player still counts as ranked' :
        'Unranked: practice. Scores go on the Unranked boards only');
      requestAnimationFrame(function () { toastEl.style.opacity = '1'; toastEl.style.transform = 'translate(-50%,0)'; });
      clearTimeout(toastT);
      toastT = setTimeout(function () { toastEl.style.opacity = '0'; toastEl.style.transform = 'translate(-50%,-12px)'; }, 3800);
    } catch (e) {}
  }
  // The Ranked | Unranked switch (a two-button radio group), built to sit beside the Leaderboard button.
  function rankSwitch() {
    var box = document.createElement('div'), btns = [];
    if (!document.getElementById('brlb-ranked')) box.id = 'brlb-ranked'; box.setAttribute('role', 'radiogroup'); box.setAttribute('aria-label', 'Match type'); box.setAttribute('data-no-ad-refresh', '');
    box.style.cssText = 'display:inline-flex;align-items:center;gap:2px;padding:3px;margin:0;box-sizing:border-box;min-height:38px;border-radius:999px;' +
      'background:rgba(255,255,255,.96);border:1px solid rgba(0,0,0,.22);box-shadow:0 2px 10px rgba(0,0,0,.18);flex:none;width:auto;height:auto';
    [['Ranked', true], ['Unranked', false]].forEach(function (d) {
      var x = document.createElement('button');
      x.type = 'button'; x.setAttribute('role', 'radio'); x.setAttribute('data-no-ad-refresh', ''); x.textContent = d[0];
      x.title = d[1] ? 'Ranked: your scores, records and rating count on the Leaderboards' : 'Unranked: for practice. Your scores go on the Unranked boards only, and your rating stays put';
      x.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;margin:0;min-width:0;width:auto;height:auto;min-height:30px;padding:6px 12px;' +
        'border:0;border-radius:999px;font:600 14px/1 system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:0;text-transform:none;cursor:pointer;' +
        'box-shadow:none;-webkit-tap-highlight-color:transparent;transition:background-color .15s ease-out,color .15s ease-out';
      x.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); setRanked(d[1]); });
      x.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault(); e.stopPropagation(); setRanked(!rankedPref()); var t = btns[rankedOn() ? 0 : 1]; if (t) t.focus();
        }
      });
      btns.push(x); box.appendChild(x);
    });
    function paint(on) {
      btns.forEach(function (x, i) {
        var sel = (i === 0) === on;
        x.setAttribute('aria-checked', sel ? 'true' : 'false'); x.tabIndex = sel ? 0 : -1;
        x.style.background = sel ? (i === 0 ? '#1c1b19' : '#4a5163') : 'transparent';
        x.style.color = sel ? (i === 0 ? '#ffd66b' : '#fff') : '#3d3b37';
      });
    }
    paint(rankedOn()); rankUi.push(paint);
    return box;
  }

  // One result into a set of stats (b or bu): a running count (at most 100 at a time), or a best.
  function put(B, gk, k, v, how) {
    var g = B[gk]; if (!g) { if (Object.keys(B).length >= MAX_GAMES) return; g = B[gk] = {}; }
    if (!(k in g) && Object.keys(g).length >= MAX_STATS) return;
    if (how === 'add') g[k] = clean(k, (num(g[k]) || 0) + Math.min(100, v)) || g[k];
    else { var c = clean(k, v); if (!(c > 0)) return; g[k] = how === 'min' ? (g[k] > 0 ? Math.min(g[k], c) : c) : Math.max(num(g[k]) || 0, c); }
  }
  // Held results with no verdict after HOLD_MS (or the oldest `n`, when there are too many) are unranked.
  function settleOld(o, n) {
    if (!o.hl.length) return;
    var t = Date.now(), keep = [];
    o.hl.forEach(function (e, i) { if (i < (n || 0) || t - e[4] >= HOLD_MS || e[4] > t + 60000) put(o.bu, e[0], e[1], e[2], e[3]); else keep.push(e); });
    o.hl = keep;
  }
  // elo.js, when an Unranked player's match has been reported: on = another player's choice made it ranked.
  var verdict = null;   // the last verdict here, [ranked?, when]: results a game reports just after it belong to the same match
  function settle(on) {
    if (!GAME) return;
    verdict = [!!on, Date.now()];
    try {
      change(function (o) {
        settleOld(o);
        var keep = [];
        o.hl.forEach(function (e) { if (e[0] !== GAME) keep.push(e); else put(on ? o.b : o.bu, e[0], e[1], e[2], e[3]); });
        o.hl = keep;
      });
    } catch (e) {}
  }

  // ---------------- API ----------------
  if (LIB) {
    window.BackRoomStatsLib = { link: link, mergeLinks: mergeLinks, apply: apply, PATH: PATH, seasons: SEASON };
  } else {
    var bump = function (k, v, how) {
      if (!okKey(k) || k === 's' || k === 'elo') return;
      k = seasonKey(GAME, k);                           // a record of a game with seasons: stored under this season's name
      if (!okKey(k) || retired(GAME, k)) return;
      v = num(v); if (!(v > 0)) return;
      var ranked = rankedOn(), hold = !ranked && RATED.indexOf(GAME) >= 0;   // unranked play goes to the unranked stats
      change(function (o) {
        if (hold && verdict && Math.abs(Date.now() - verdict[1]) < VERDICT_MS) put(verdict[0] ? o.b : o.bu, GAME, k, v, how);
        else if (hold) { o.hl.push([GAME, k, Math.min(v, 1e9 - 1), how, Date.now()]); if (o.hl.length > MAX_HELD) settleOld(o, o.hl.length - MAX_HELD); }
        else put(ranked ? o.b : o.bu, GAME, k, v, how);
      });
    };
    window.BackRoomStats = {
      game: GAME,
      seasons: SEASON,                                  // record seasons, for leaderboard.js to check its own against
      add: function (k, n) { bump(k, n == null ? 1 : n, 'add'); },
      min: function (k, v) { bump(k, v, 'min'); },
      max: function (k, v) { bump(k, v, 'max'); },
      ranked: function () { return rankedOn(); },
      // The same signed-in connection this file publishes with ({ db, uid(), now() }), for the in-game leaderboard.
      conn: function () { lentTill = Date.now() + LEND_MS; return getConn().then(function (c) { lentTill = Date.now() + LEND_MS; rest(); return c; }); }
    };
    window.BackRoomRanked = { game: GAME, on: rankedOn, set: setRanked, pref: rankedPref, match: setMatch, settle: settle };
    boardButton();
  }
  // Test hook for the automated checks; harmless in normal play.
  if (navigator.webdriver) window[LIB ? '__lbsLib' : '__lbs'] = {
    get pending() { return pending; }, get held() { return held; }, get lastInput() { return lastInput; }, get merged() { return merged; },
    get uid() { return conn && conn.uid(); }, get dev() { return DEV; },
    load: load, flush: flush, publish: function () { testPub = true; return publish(false); }, engaged: function () { return engaged(Date.now()); },
    local: function (gk) { flush(); var t = load().tc; return gk ? t[gk] || 0 : t; }, apply: apply, cleanDays: cleanDays,
    setIdle: function (ms) { IDLE = ms; }, setGrace: function (ms) { GRACE = ms; }, setPub: function (ms) { testPub = true; PUB_MS = ms; }, setLend: function (ms) { LEND_MS = ms; }, setSave: function (ms) { SAVE_MS = ms; },
    link: link, anyTarget: function () { anyTarget = true; }, localAv: localAv, localNt: localNt, localBp: localBp, seasonKey: seasonKey, retired: retired, PATH: PATH, sealGe: sealGe, okGe: okGe, cleanSx: cleanSx
  };
})();
