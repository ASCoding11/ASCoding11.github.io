/*
 * Starving Trials: online play, up to 12 in a room.
 *
 * Same shape as the site's other online games: a room is rooms/hk-<code> in the shared Firebase Realtime Database and
 * every player writes ONLY their own node, rooms/hk-<code>/players/<uid> (the shared database rules allow just that,
 * and expect n, c, x, z, h and ts to be there). Everything else rides in that node:
 *   st   your character: height, aim, stance flags, health, what you hold, and the action you are in (which cut, when,
 *        what is being eaten), and which weapons you carry besides
 *   ev   your last few events as JSON: hits you claim, results you decided, drops, pick-up requests, arrows, deaths
 *   ms   (host) the match: id, phase, start time, seed, who is in it, the bots, and where each arena event landed (az)
 *   np   (host) the bots and animals, one short string each
 * The host is whoever has been in the room longest; if they leave, the next longest takes over the bots and animals.
 *
 * Who decides what: each browser simulates its own character. A blade that connects on the attacker's screen is sent
 * as a claim; the victim's browser decides hit, block, parry or clash from what its player was doing, when the
 * attacker's swing reaches them on their own screen, and sends the result back. Pick-ups are settled by the host.
 * Other players are drawn a short moment in the past from their recent updates (../netsmooth.js) so they glide.
 *
 * What arrives is checked before it is used (cleanMS, nums, onEvent): a damaged or made-up message is dropped, never
 * passed on to the simulation, and nobody can speak for a character that isn't theirs. Leftovers of an earlier match
 * still sitting in a node are told apart by the match they belong to: "st" ends with its match's id (older copies of the
 * page don't send one, see onNode), and anything in "np" stamped before the match was called is old.
 *
 * Losing touch: whoever is silent for LIVE_MS has left, for everyone else. A page in a background tab gets no frames,
 * so the timer here keeps the match going for it (G.background in main.js); one that was silent too long all the same
 * (asleep, frozen, or cut off) finds out by itself (awake, Net.dropped) and goes back to the lobby, to be in the next match.
 *
 * Open the page with ?net=local to use a stand-in for the database that links tabs of one browser (for testing).
 */
(function () {
  'use strict';
  const HK = window.HK, T = HK.TUNING, M = HK.Match, C = HK.Combat, Items = HK.Items, UI = HK.UI;
  const Net = HK.Net = { room: null, uid: null, isHost: false, hostUid: null, others: new Map(), matchId: 0, lastMS: null, j: 0 };
  const FIREBASE_CONFIG = {
    apiKey: 'AIzaSyDZD_Ku8cixteXfwkDYzGv3GKiZFF8sRSM', authDomain: 'rumblekarts.firebaseapp.com', databaseURL: 'https://rumblekarts-default-rtdb.firebaseio.com',
    projectId: 'rumblekarts', storageBucket: 'rumblekarts.firebasestorage.app', messagingSenderId: '910009166464', appId: '1:910009166464:web:cb0f8872c8f06749fc9465'
  };
  const FIREBASE_SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const BLOCKED = 'Couldn\'t reach the game database. A school or work network may be blocking it; try another network, or play solo.';
  const LIVE_MS = 12000, LOST_MS = 11000;      // silent this long: gone, to the others; and a little sooner, to ourselves
  const ACTS = ['idle', 'attack', 'guard', 'recoil', 'stagger', 'flinch', 'draw', 'loose', 'throw', 'eat', 'use', 'pickup', 'sleep', 'dead'];
  const CLIPS = Object.keys(HK.Rig.CLIPS);
  const r2 = HK.r2, r3 = HK.r3;
  const withTimeout = (p, ms, msg) => { let t; return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(msg)), ms); })]).finally(() => clearTimeout(t)); };
  const loadScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src)); document.head.appendChild(s); });
  // (/namefilter.js, the site's own, keeps rude names off everyone's screen, whichever page they were typed on)
  const cleanName = n => {
    let s = String(n || 'Contender').replace(/[<>&"]/g, '').trim().slice(0, 14);
    if (window.NameFilter) s = NameFilter.clean(s);
    return s || 'Contender';
  };
  const hex = c => '#' + ('000000' + c.toString(16)).slice(-6);

  // ------------------------------------------------------------------ the two ways to reach a room
  function applyPatch(node, patch) {
    for (const k in patch) {
      const v = patch[k], i = k.indexOf('/');
      if (i < 0) { if (v === null) delete node[k]; else node[k] = v; }
      else { const a = k.slice(0, i), b = k.slice(i + 1); node[a] = node[a] || {}; if (v === null) delete node[a][b]; else node[a][b] = v; }
    }
  }
  const FB = {
    offset: 0, uid: null,
    async init() {
      if (this.db) return;
      if (!window.firebase || !firebase.database) {
        // (at most 20 s: a file that never comes would hold up every later Join as well)
        try { await withTimeout((async () => { for (const f of ['app', 'auth', 'database']) await loadScript(FIREBASE_SDK + 'firebase-' + f + '-compat.js'); })(), 20000, 'slow'); }
        catch (e) { throw new Error('Could not reach the game server. Check your connection, or play solo.'); }
      }
      if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
      try {
        await withTimeout((a => new Promise(r => { const s = a.onAuthStateChanged(() => { s(); r(); }); }).then(() => a.currentUser || a.signInAnonymously()))(firebase.auth()), 25000, 'Signing in to the game server timed out. Check your connection, or play solo.');
      } catch (err) {
        if (/timed out/.test(err && err.message || '')) throw err;
        throw new Error('Sign-in failed: ' + (err && (err.message || err.code) || 'unknown'));
      }
      this.uid = firebase.auth().currentUser.uid;
      this.db = window.NetRelay && window.RELAY_ROOMS ? NetRelay.database(firebase.database(), window.RELAY_ROOMS) : firebase.database();
      await new Promise(res => { setTimeout(res, 3000); this.db.ref('.info/serverTimeOffset').once('value', s => { this.offset = s.val() || 0; res(); }); });
      this.db.ref('.info/serverTimeOffset').on('value', s => { this.offset = s.val() || 0; });
    },
    now() { return Date.now() + this.offset; },
    async count(room) {
      const s = await withTimeout(this.db.ref('rooms/' + room + '/players').once('value'), 10000, BLOCKED);
      let n = 0;
      s.forEach(c => { const v = c.val(); if (c.key !== this.uid && v && this.now() - (+v.ts || 0) < LIVE_MS) n++; });
      return n;
    },
    async join(room, node, cb) {
      this.ref = this.db.ref('rooms/' + room + '/players'); this.me = this.ref.child(this.uid);
      try { await withTimeout(this.me.set(node), 10000, BLOCKED); }
      catch (e) { this.ref = this.me = null; throw new Error(e.message === BLOCKED ? BLOCKED : 'The database refused the room (' + (e.code || e.message || 'permission denied') + ').'); }
      this.me.onDisconnect().remove();
      const up = s => { if (s.key !== this.uid) cb(s.key, s.val()); };
      this.ref.on('child_added', up); this.ref.on('child_changed', up);
      // (our own node taken away: the server gave us up for gone, and told the others so)
      this.ref.on('child_removed', s => { if (s.key !== this.uid) cb(s.key, null); else if (!this.renewing) Net.dropped(); });
      this.ackAt = Date.now();
    },
    // (ackAt: when the server last answered us, for Net.silence)
    update(patch) { if (this.me) { const ok = () => { this.ackAt = Date.now(); }; this.me.update(patch).then(ok, ok); } },
    // out of the room and back in as someone who has just arrived
    renew(node) {
      if (!this.me) return;
      this.renewing = true; this.ackAt = Date.now();
      this.me.remove().catch(() => {});
      this.me.onDisconnect().remove();
      const done = () => { this.renewing = false; this.ackAt = Date.now(); };
      this.me.set(node).then(done, done);
    },
    leave() { if (this.ref) { try { this.ref.off(); this.me.onDisconnect().cancel(); this.me.remove(); } catch (e) {} } this.ref = this.me = null; }
  };
  // a stand-in for the database: tabs of one browser, joined by a BroadcastChannel, with a made-up delay
  const LOCAL = {
    offset: 0, uid: null, nodes: {},
    async init() { if (!this.uid) this.uid = 'u' + Math.floor(Math.random() * 1e9).toString(36) + (Date.now() % 100000).toString(36); },
    now() { return Date.now(); },
    async count() { return 0; },
    lag() { const base = HK.params.has('lag') ? +HK.params.get('lag') : 80; return base * (0.7 + Math.random() * 0.6); },
    post(m) { m.uid = this.uid; this.bc.postMessage(m); },
    async join(room, node, cb) {
      this.cb = cb; this.node = JSON.parse(JSON.stringify(node)); this.nodes = {};
      this.bc = new BroadcastChannel('hemlock-' + room);
      this.bc.onmessage = e => { const m = e.data; setTimeout(() => this.recv(m), this.lag()); };
      this.post({ t: 'hello' }); this.post({ t: 'set', v: this.node }); this.ackAt = Date.now();
      this.bye = () => { try { this.post({ t: 'gone' }); } catch (e) {} };
      window.addEventListener('pagehide', this.bye);
    },
    recv(m) {
      if (m.uid === this.uid || !this.bc) return;
      if (m.t === 'hello') this.post({ t: 'set', v: this.node });
      else if (m.t === 'set') { this.nodes[m.uid] = m.v; this.cb(m.uid, m.v); }
      else if (m.t === 'upd') { const n = this.nodes[m.uid]; if (!n) return; applyPatch(n, m.v); this.cb(m.uid, n); }
      else if (m.t === 'gone') { delete this.nodes[m.uid]; this.cb(m.uid, null); }
    },
    update(patch) { if (!this.bc) return; applyPatch(this.node, patch); this.post({ t: 'upd', v: JSON.parse(JSON.stringify(patch)) }); this.ackAt = Date.now(); },
    renew(node) { if (!this.bc) return; this.node = JSON.parse(JSON.stringify(node)); this.post({ t: 'gone' }); this.post({ t: 'set', v: this.node }); this.ackAt = Date.now(); },
    leave() { if (this.bc) { this.bye(); window.removeEventListener('pagehide', this.bye); this.bc.close(); this.bc = null; } }
  };
  let A = null, noLook = false, myTitle = '', myGear = '';         // the one in use; the database turned our look down (Net.join); what we wear from the Locker, as we joined
  Net.now = () => A ? A.now() : Date.now();
  // how long the database has not heard from us (ms)
  Net.silence = () => A && A.ackAt ? Date.now() - A.ackAt : 0;
  // A page can stand still altogether (a slow laptop loading, a lid shut, a tab put to sleep) and hear nothing amiss when it
  // wakes: the answers that queued up meanwhile come in first, and its line looks fine. So it goes by its own doings too.
  // sentAt: when we last sent anything. Longer ago than LOST_MS, and the others have given us up, whatever the line says:
  // nothing more is sent for this match, and the next thing that runs here takes us back to the lobby (Net.dropped).
  // beatAt: when our own timers last ran. More than STALL_MS ago, and it is we who weren't listening: nobody else has gone
  // for being quiet meanwhile, they get half of LIVE_MS to be heard from. Without these two a match could split, with
  // a host in each half (phone-check.js freeze).
  const STALL_MS = 3000;
  let sentAt = 0, beatAt = 0, backAt = 0;       // (backAt: when we last came back from being given up)
  // Getting a match ready is the longest a page stands still, and on a slow laptop it can be longer than that: whoever falls
  // silent before the start has START_MS more. Both sides go by when the last word was sent (sentAt; o.ts), and the others
  // allow a second longer, so that we never think ourselves in when they don't.
  const START_MS = 18000, slack0 = (sent, t0) => t0 && sent < t0 ? START_MS : 0;
  const lost = from => from > 0 && Date.now() - from > LOST_MS + slack0(from + A.offset, M.net === Net && M.t0);
  const away = () => lost(sentAt);
  const spare = () => { for (const o of Net.others.values()) o.till = Net.now() + LIVE_MS / 2; };
  function send(patch) { if (!A || away()) return; sentAt = Date.now(); A.update(patch); }
  // before anything that arrives, and before each tick of ours (own): false when we have been away too long
  function awake(own) {
    if (away() || lost(A.ackAt || 0)) { Net.dropped(); return false; }
    const now = Date.now();
    if (beatAt && now - beatAt > STALL_MS) spare();
    if (own) beatAt = now;
    return true;
  }

  // ------------------------------------------------------------------ joining and the lobby
  let evSeq = 0, evOut = [], evDirty = false, lastSend = 0, lastHeart = 0, npSent = {}, claims = [], lobbyT = 0, myColor = M.COLORS[0], myName = 'Contender';
  const outs = new Set();                 // who has left the match going on here (they can't come back into it)
  // One room at a time: a newer Join waits until the one before it has let go of the line, and only the newest goes through. unjoin: whoever starts a match
  // alone while a room is still being joined does not want the room any more
  let asks = 0, before = Promise.resolve(); Net.unjoin = () => { asks++; };
  Net.join = function (name, code) { if (!window.HK_ONLINE) return Promise.reject(new Error('Playing with friends isn\'t open yet. Bots are.'));      // (off: see index.html)
    const mine = ++asks, p = before.then(() => { if (mine === asks) return join(name, code, mine); }); before = p.catch(() => { if (mine !== asks) Net.room = null; }); return p; };
  async function join(name, code, mine) {
    A = HK.params.get('net') === 'local' ? LOCAL : FB;
    await A.init(); if (mine !== asks) return;
    const room = HK.ROOM_PREFIX + '-' + code;
    if (await A.count(room) >= HK.MAX_PLAYERS) throw new Error('That room is full (' + HK.MAX_PLAYERS + ' players). Try another code.');
    if (mine !== asks) return;
    Net.uid = A.uid; Net.room = room; Net.code = code; Net.others.clear(); Net.matchId = 0; Net.lastMS = null; Net.isHost = false; Net.hostUid = null;
    sentAt = beatAt = backAt = 0; A.ackAt = 0;      // (or the silence since the last room would count in this one)
    Net.j = Math.round(A.now()); evSeq = Net.j % 1e9; evOut = []; npSent = {}; claims = [];
    myName = cleanName(name);
    HK.clockOffset = A.offset || 0;
    Items.myTag = Net.uid.replace(/[^A-Za-z0-9]/g, '').slice(0, 7) + '_';
    // (lk: your look from the menu, so everyone draws you as you chose; should the database ever turn that field down,
    // join without it and you look as your seat in the room has you)
    // (your gear from the Locker and your title go at the end of lk; turned down, first without those)
    myGear = HK.Locker ? HK.gearOf(HK.Locker.wire()) : ''; myTitle = HK.Goals.load().t;
    const node = newNode(); noLook = false;
    try {
      try { await A.join(room, node, onNode); }
      catch (e) { if (!(myGear || myTitle) || !/refused/.test(e.message)) throw e; myGear = myTitle = ''; if (node.lk) node.lk = HK.lookStr(myLook()); await A.join(room, node, onNode); }
    }
    catch (e) { if (!/refused/.test(e.message)) throw e; delete node.lk; noLook = true; await A.join(room, node, onNode); }
    if (mine !== asks) { A.leave(); Net.room = null; Net.others.clear(); return; }
    sentAt = beatAt = Date.now();
    try { history.replaceState(null, '', '#' + room); } catch (e) {}
    M.phase = 'menu'; M.mode = 'solo';
    UI.show('lobby'); UI.lobbyWarn('');
    refreshLobby();
    if (!Net.timer) Net.timer = setInterval(lobbyTick, 500);
  }
  const myLook = () => myGear ? Object.assign({}, HK.settings.look, { gear: myGear }) : HK.settings.look;
  function newNode() {
    const node = { n: myName, c: hex(myColor), x: 0, z: 0, h: 0, ts: Net.j, j: Net.j, v: 1, lk: HK.lookWire(myLook(), myTitle) };
    if (noLook) delete node.lk;
    return node;
  }
  // We were silent so long that the others have given us up (a laptop closed, an app put away, the network gone): the
  // match went on without us. Back to the lobby, as the newest in the room, so whoever took over the bots keeps them.
  // (split: the match is still going on under another host, whatever we think of it: onNode)
  Net.dropped = function (split) {
    if (!Net.room || !A) return;
    const wasIn = M.net === Net && (split === true || M.phase !== 'end');
    Net.j = Math.round(A.now());
    A.renew(newNode()); sentAt = beatAt = Date.now(); backAt = Net.now();
    for (const o of Net.others.values()) o.at = Net.now();         // (what we missed says nothing about them)
    if (wasIn) {
      Net.matchId = -1; Net.isHost = false;
      HK.Game.closePause();
      toLobby(true);
      UI.lobbyWarn('You were away or offline for too long, so the match went on without you. You will be in the next one.');
    } else { Net.hostUid = null; refreshLobby(); if (M.net === Net) UI.endButtons(); }      // (at the end screen: whoever took over is the host now)
  };
  Net.leave = function () {
    if (A) A.leave();
    Net.room = null; Net.others.clear(); M.net = null;
    clearInterval(Net.timer); Net.timer = 0;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  };
  function live(o) { const now = Net.now(); const ms = Net.lastMS, t0 = M.net === Net ? M.t0 : ms && ms.ph === 'play' && inMatch(o.uid) ? ms.t0 : 0; return now - o.at < LIVE_MS + slack0(o.ts - 1000, t0) || now < o.till; }
  // is this someone playing in the match going on here?
  // (not whoever was out and has gone back to the lobby while it goes on, o.left: onNode; nor, once everybody has had time to
  // get it ready, whoever is on the list and has sent nothing from it)
  const READY_MS = 30000;
  const inMatch = uid => { const ms = Net.lastMS, o = Net.others.get(uid); return !outs.has(uid) && !!ms && Array.isArray(ms.ro) && ms.ro.indexOf(uid) >= 0 && !(o && (o.left === ms.id || (Net.now() > ms.t0 + READY_MS && stAt(o.stRaw, 18) !== ms.id))); };
  // what is said behind their character in "st" (Net.tick): [18] the match it is from, [21] whom they take for its host, as a
  // place in the match's list of players, [22] of a host, how many people it has with it (-1: a page from before it said so)
  const stAt = (st, i) => { const v = typeof st === 'string' ? st.split(',')[i] : ''; return v ? +v : -1; };
  function elect() {
    // during a match its host stays the host as long as they are there, and only someone playing in it can follow them:
    // somebody back from being away, or watching from the lobby, has no bots to run
    if (M.net === Net) {
      const h = Net.hostUid, ho = Net.others.get(h);
      if (h && inMatch(h) && (h === Net.uid || (ho && live(ho)))) return h;
      let b = Net.uid, j = Net.j;
      for (const [k, o] of Net.others) if (live(o) && inMatch(k) && (o.j < j || (o.j === j && k < b))) { b = k; j = o.j; }
      return b;
    }
    // in the lobby while the others play on: the host is one of them, not whoever has been in the room longest, or we would
    // be shown as host here and could call a match over the one being played
    const ms = Net.lastMS, plays = (k, o) => o && live(o) && inMatch(k) && stAt(o.stRaw, 18) === ms.id;
    if (ms && ms.ph === 'play') {
      if (plays(Net.hostUid, Net.others.get(Net.hostUid))) return Net.hostUid;
      let b = null;
      for (const [k, o] of Net.others) if (plays(k, o) && (!b || o.j < b.j || (o.j === b.j && k < b.uid))) b = o;
      if (b) return b.uid;
    }
    let best = Net.uid, bj = Net.j;
    for (const [k, o] of Net.others) if (live(o) && (o.j < bj || (o.j === bj && k < best))) { best = k; bj = o.j; }
    return best;
  }
  function roster() {
    const l = [{ uid: Net.uid, n: myName, j: Net.j }];
    for (const [k, o] of Net.others) if (live(o)) l.push({ uid: k, n: o.n, j: o.j, title: o.lk && o.lk.title });
    l.sort((a, b) => a.j - b.j || (a.uid < b.uid ? -1 : 1));
    return l.slice(0, HK.MAX_PLAYERS);
  }
  function refreshLobby() {
    if (!Net.room) return;
    const was = Net.isHost;
    Net.hostUid = elect(); Net.isHost = Net.hostUid === Net.uid;
    const l = roster();
    l.forEach((p, i) => { if (p.uid === Net.uid) myColor = M.COLORS[i % M.COLORS.length]; });
    if (UI.screen === 'lobby') {
      const busy = !Net.isHost && Net.lastMS && (Net.lastMS.ph === 'count' || Net.lastMS.ph === 'play') && Net.matchId !== Net.lastMS.id;
      UI.lobby(l.map((p, i) => ({ name: p.n, title: p.uid === Net.uid ? myTitle : p.title, you: p.uid === Net.uid, color: M.COLORS[i % M.COLORS.length], host: p.uid === Net.hostUid })), Net.isHost, Net.code.toUpperCase(),
        busy ? 'A match is under way in this room. You will be in the next one.' : null);
    }
    if (Net.isHost && !was && M.net === Net && (M.phase === 'play' || M.phase === 'count')) becomeHost();
    M.isHost = M.net === Net ? Net.isHost : M.isHost;
  }
  function lobbyTick() {
    if (!Net.room) return;
    if (!awake(true)) return;
    // (while our own line is dead nobody else has gone anywhere: we just can't hear them)
    if (Net.silence() > 4000) spare();
    else for (const [k, o] of Net.others) if (!live(o)) gone(k);
    refreshLobby();
    // a heartbeat while nothing else is being sent (in the lobby, or dead)
    if (M.net !== Net || M.phase === 'menu') send({ ts: Math.round(Net.now()), c: hex(myColor) });
    else HK.Game.background();             // (no frames, in a background tab: the match goes on from here)
  }

  // host: start a match for everyone here (and bots for the empty places)
  Net.hostStart = function (bots) {
    if (!awake(true) || !Net.isHost) return;
    const l = roster(), r = HK.rng((Net.now() | 0) + 7), names = M.BOT_NAMES.slice().sort(() => r() - 0.5), bl = [];
    if (bots) for (let i = l.length; i < HK.MAX_PLAYERS; i++) bl.push(['bot' + i, names[i], i % M.COLORS.length, r2(HK.botSkill(r()))]);
    if (l.length + bl.length < 2) { UI.lobbyWarn('It takes at least two. Wait for someone, or fill the places with bots.'); return; }
    const ms = { id: Math.round(Net.now()), ph: 'play', t0: Math.round(Net.now() + (T.COUNTDOWN + 1.5) * 1000), seed: (Math.random() * 1e9) | 0, ro: l.map(p => p.uid), bots: bl, win: '', nw: 1, cr: 1 };      // (nw: this host knows the kinds of contender and the wild side, cr: and of the crows over whoever stays put: match.js)
    Net.lastMS = ms;
    // (np: the bots and animals of the match before go, or someone who joined since would take them for these)
    send({ ms, np: null });
    startMatch(ms, HK.settings.bots);
  };
  Net.matchState = function () {
    if (!Net.isHost || !Net.lastMS) return;
    Net.lastMS = Object.assign({}, Net.lastMS, { ph: M.phase === 'end' ? 'end' : Net.lastMS.ph, win: M.winner || '' });
    send({ ms: Net.lastMS });
  };
  // host: where an arena event has been put (arena.js); it rides in the match state so nobody can miss it
  Net.arena = function (e) {
    if (!Net.isHost || !Net.lastMS) return;
    const az = Object.assign({}, Net.lastMS.az);
    az[e.i] = [e.x, e.z, e.r];
    Net.lastMS = Object.assign({}, Net.lastMS, { az });
    send({ ms: Net.lastMS });
  };
  // host: the fog hurries from this moment on (match.js). An older page would not know, and would show its player the fog
  // standing where it no longer is, so it only does when every page still in the match has said it can (FOG_OK, the number
  // after the match's in "st")
  Net.canHurry = () => M.chars.every(c => c.isBot || c.isLocal || !c.present || !c.alive || c.fogOK);
  Net.hurry = function (at) {
    if (!Net.isHost || !Net.lastMS) return;
    Net.lastMS = Object.assign({}, Net.lastMS, { hu: at });
    send({ ms: Net.lastMS });
  };
  // (not for the host while others are still playing: it would end their match. Watch or leave: whoever is next takes over)
  Net.mustStay = () => Net.isHost && M.net === Net && M.phase !== 'end' && M.phase !== 'menu';
  Net.backToLobby = function () {
    if (Net.mustStay()) { UI.endButtons(); return; }
    if (Net.isHost && Net.lastMS) { Net.lastMS = Object.assign({}, Net.lastMS, { ph: 'lobby' }); send({ ms: Net.lastMS }); }
    toLobby();
  };
  function toLobby(renewed) {
    if (!renewed && A) send({ st: null });        // (or whoever starts the next match first would see us as we ended this one)
    M.phase = 'menu'; M.chars.length = 0; M.animals.length = 0; M.me = null; M.net = null; M.mode = 'solo';
    HK.Body.clear(HK.Game.scene);
    HK.Fauna.clear(HK.Game.scene);
    Items.clear(); HK.FX.clear(); HK.Arena.clear(); C.arrows.length = 0;
    document.getElementById('sleep').classList.remove('on'); document.body.classList.remove('asleep');
    UI.show('lobby'); refreshLobby();
  }
  function startMatch(ms, level) {
    Net.matchId = ms.id; Net.lastMS = ms;
    UI.lobbyWarn('');
    outs.clear();
    for (const o of Net.others.values()) { o.stOld = o.stRaw; o.claims = {}; }
    const players = ms.ro.map((uid, i) => {
      const o = uid === Net.uid ? { n: myName, lk: myTitle ? Object.assign({}, myLook(), { title: myTitle }) : myLook() } : Net.others.get(uid);
      return { id: uid, name: o ? o.n : 'Contender', color: M.COLORS[i % M.COLORS.length], owned: uid === Net.uid, local: uid === Net.uid, look: o && o.lk };
    });
    const bots = ms.bots.map(b => ({ id: b[0], name: b[1], color: M.COLORS[b[2] % M.COLORS.length], bot: true, owned: Net.isHost, skill: b[3] }));
    M.net = Net; M.mode = 'online';
    HK.clockOffset = A.offset || 0;
    M.start({ seed: ms.seed, roster: players.concat(bots), t0: ms.t0, isHost: Net.isHost, mode: 'online', id: ms.id, level, nw: ms.nw === 1, cr: ms.cr === 1 });
    for (const c of M.chars) if (!c.owned) c.net = { snaps: [], last: 0 };
    npSent = {}; claims = []; lastSend = 0;
    HK.Game.enter();
  }
  // A match state as it should be, or null: ids, times and lists of the right kinds and sizes, whatever was sent
  function cleanMS(m) {
    if (!m || typeof m !== 'object') return null;
    const id = +m.id, t0 = +m.t0, seed = +m.seed, ids = {};
    if (!(id > 0) || !(id < Net.now() + 60000) || !(t0 > 0) || !(t0 < Net.now() + 120000) || !isFinite(seed) || !/^(play|count|end|lobby)$/.test(m.ph)) return null;
    const ro = [], bots = [], list = v => Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : [];
    for (const u of list(m.ro)) if (typeof u === 'string' && u && u.length <= 64 && !ids[u] && ro.length < HK.MAX_PLAYERS) { ids[u] = 1; ro.push(u); }
    for (const b of list(m.bots)) if (Array.isArray(b) && /^bot\d{1,2}$/.test(b[0]) && !ids[b[0]] && ro.length + bots.length < HK.MAX_PLAYERS) { ids[b[0]] = 1; bots.push([b[0], cleanName(b[1]), Math.abs(b[2] | 0), HK.clamp(+b[3] || 0, 0, 1)]); }
    const o = { id, ph: m.ph, t0, seed: seed | 0, ro, bots, win: typeof m.win === 'string' ? m.win.slice(0, 64) : '' };
    if (m.nw === 1) o.nw = 1;
    if (m.cr === 1) o.cr = 1;
    if (+m.tk > 0 && +m.tk < Net.now() + 5000) o.tk = +m.tk;
    if (+m.hu > 0 && +m.hu < 1200) o.hu = +m.hu;
    if (m.az && typeof m.az === 'object') {
      o.az = {};
      for (const k in m.az) { const v = m.az[k]; if (/^\d{1,3}$/.test(k) && Array.isArray(v) && v.length >= 3 && isFinite(+v[0]) && isFinite(+v[1]) && isFinite(+v[2])) o.az[k] = [HK.clamp(+v[0], -300, 300), HK.clamp(+v[1], -300, 300), HK.clamp(+v[2], 1, 80)]; }
    }
    return o;
  }
  // (only the host says what match there is: anyone else's is an old one, or not theirs to call)
  function onMatchState(uid, raw) {
    if (Net.hostUid && uid !== Net.hostUid) return;
    const ms = cleanMS(raw);
    if (!ms) return;
    const prev = Net.lastMS;
    Net.lastMS = ms;
    if (M.net !== Net && (!prev || prev.id !== ms.id)) outs.clear();      // (watched from the lobby: who left the match before may be in this one)
    // (called while we were given up for gone, backAt: they have us out of it. Called too late for this one: Net.matchId stays as it was, and the lobby says a match is under way)
    if (ms.ph === 'play' && ms.id !== Net.matchId && ms.id > backAt && ms.t0 > Net.now() - 5000 && ms.ro.indexOf(Net.uid) >= 0) startMatch(ms);
    else if (ms.id === Net.matchId && M.net === Net) {
      if (ms.az) HK.Arena.sync(ms.az);
      if (ms.hu) M.hurry(ms.hu);
      if (ms.ph === 'end' && M.phase !== 'end') M.finish(ms.win || null);
      else if (ms.ph === 'lobby' && (!prev || prev.ph !== 'lobby')) toLobby();
    }
  }
  // A bot just taken over, if it is up a tree. All we knew was that it climbs, not what, and it is shown a little behind
  // where it was: so on the branches it stays there, on the trunk or between the two it climbs down, and still on the
  // ground it thinks again. Nobody is left in the air.
  function upTree(c) {
    const W = HK.World, p = c.pos, was = c.climb;
    c.climb = null;
    if (!c.alive || c.swimming) return;
    const on = W.perchOf(p.x, p.z, p.y);
    if (on && (!was || p.y >= on.perchY - 0.02)) {
      c.grounded = c.onPlat = true;
      c.ai.state = 'perch'; c.ai.tree = on; c.ai.treeWhy = 'pack'; c.ai.perchAt = c.ai.calmAt = M.time();
      return;
    }
    // (the trunk beside it; or, further out, the tree whose branches it is under: the elder oak's reach well past 1 m)
    let tr = W.nearestTree(p.x, p.z, 1);
    if (!tr) { tr = W.nearestTree(p.x, p.z, 2.3); if (tr && Math.hypot(p.x - tr.x, p.z - tr.z) > tr.perchR + 0.1) tr = null; }
    // (no longer climbing but just short of the branches: about to step out onto them. Off its feet, it is falling: let it)
    const high = p.y - W.support(p.x, p.z, p.y) > 0.6;
    if (tr && high && p.y < tr.perchY && (was || (c.grounded && p.y > tr.perchY - 0.95))) {
      c.climb = { tree: tr, ang: Math.atan2(p.z - tr.z, p.x - tr.x), h: Math.max(0.05, p.y - tr.y), down: true, held: true };
      c.ai.state = 'down'; c.ai.tree = tr;
    } else if (was) c.grounded = true;
  }
  // the host left: this browser takes over the bots and animals where they stand
  // (as good as they were, and with the weapons they were seen carrying: rig.js's GEAR. What food they had only the old
  // host knew)
  function becomeHost() {
    M.isHost = true;
    const skill = {};
    if (Net.lastMS) for (const b of Net.lastMS.bots || []) skill[b[0]] = b[3];
    for (const c of M.chars) {
      if (!c.isBot || c.owned) continue;
      const kit = Object.keys(HK.Rig.GEAR).filter(k => (c.carry | 0) & HK.Rig.GEAR[k] && k !== c.item);
      c.owned = true; c.net = null;
      HK.AI.initBot(c, skill[c.id]);
      c.belt = [c.item ? { type: c.item, n: 1 } : null, null, null, null]; c.sel = 0;
      for (const k of kit) { const i = c.belt.indexOf(null, 1); if (i > 0) c.belt[i] = { type: k, n: 1 }; }
      c.refreshItem();
      C.idle(c);
      upTree(c);
    }
    for (const a of M.animals) { a.owned = true; a.net = null; }
    npSent = {};
    UI.endButtons();
    // (tk: when we took over, for the day two pages both think they run this match: twoHosts)
    if (Net.lastMS) { Net.lastMS = Object.assign({}, Net.lastMS, { tk: Math.round(Net.now()) }); send({ ms: Net.lastMS }); }
    HK.emit('feed', HK.t('The host left. You now run the bots.'), M.aliveCount());
  }
  // Somebody else is running this very match as well, and it is still being played there: two halves that each took the other
  // for gone. The one with more people in it stays (each host says how many, st [22]: those it still has in the match who
  // don't say they follow somebody else); of two alike the one who took over last (tk); the other goes to the lobby. Both
  // read the same numbers, so they come to the same answer, SETTLE_MS after they first hear of each other: until then the
  // others may still be changing sides. A page from before this says nothing and never gives way: whoever has others with
  // them or took over from it stays all the same, whoever called the match and is alone goes.
  const SETTLE_MS = 1500;
  function people() {
    const ms = Net.lastMS, i = ms ? ms.ro.indexOf(Net.uid) : -1; let n = 1;
    for (const [k, o] of Net.others) if (inMatch(k) && Net.now() - o.ts < LIVE_MS) { const f = stAt(o.stRaw, 18) === ms.id ? stAt(o.stRaw, 21) : -1; if (f === i || f < 0) n++; }
    return n;
  }
  function twoHosts(uid, raw) {
    const me = Net.lastMS, o = Net.others.get(uid), now = Net.now();
    if (!Net.isHost || M.net !== Net || !raw || raw.ph !== 'play' || +raw.id !== Net.matchId || !me || me.ro.indexOf(uid) < 0) return false;
    const it = cleanMS(raw);
    if (!it) return false;
    // (o.also: since when, and when last, we have heard them run it as well)
    if (!o.also || now - o.also.last > 3000) o.also = { at: now };
    o.also.last = now;
    if (now - o.also.at < SETTLE_MS) return false;
    const says = stAt(o.stRaw, 18) === me.id ? stAt(o.stRaw, 22) : -1, mine = people(), more = says >= 0 ? mine - says : mine > 1 ? 1 : 0, later = (me.tk || 0) - (it.tk || 0);
    if (more > 0 || (!more && (later > 0 || (!later && says >= 0 && Net.uid < uid)))) return false;
    Net.dropped(true); return true;
  }
  function gone(uid) {
    const o = Net.others.get(uid);
    if (!o) return;
    Net.others.delete(uid);
    if (M.net === Net) outs.add(uid);
    const c = M.net === Net ? M.byId(uid) : null;
    if (c && c.present) {
      c.present = false;
      if (c.alive) { c.alive = false; c.deadT = 0; C.setAct(c, 'dead', {}); HK.emit('feed', HK.t('{name} left the forest', { name: c.name }), M.aliveCount()); M.checkWin(); }
    }
    refreshLobby();
  }

  // ------------------------------------------------------------------ what arrives
  // the numbers of a "12,3.4,..." string, at least n of them and every one a number, or null
  function nums(s, n) {
    if (s.length > 600) return null;
    const f = s.split(',').map(Number);
    if (f.length < n) return null;
    for (let i = 0; i < f.length; i++) if (!isFinite(f[i])) return null;
    return f;
  }
  const at = (v, l) => HK.clamp(+v || 0, -l, l);          // a place on the map (it is 600 m across), or a height
  function onNode(uid, v) {
    awake(false);
    if (!v || typeof v !== 'object') { gone(uid); return; }
    let o = Net.others.get(uid);
    const first = !o;
    if (!o) { o = { uid, lag: NetSmooth.lag(), npLag: NetSmooth.lag(), npLast: 0, evSeq: -1, evStr: '', stStr: '', npSeen: {}, tNow: 0, npNow: 0 }; Net.others.set(uid, o); }
    if (v.n !== o.nRaw) { o.nRaw = v.n; o.n = cleanName(v.n); }
    o.lk = HK.lookOf(v.lk); o.j = +v.j || +v.ts || 0; o.ts = Math.min(+v.ts || 0, Net.now() + 5000); o.at = Net.now();
    // (their character taken away while the match it was in goes on: out, and back in the lobby. They run no bots)
    if (Net.lastMS && v.st == null && stAt(o.stRaw, 18) === Net.lastMS.id) o.left = Net.lastMS.id;
    o.stRaw = v.st;
    if (first) refreshLobby();
    // events: everything newer than the last one seen from them (what was already there when we met is old news)
    if (typeof v.ev === 'string' && v.ev !== o.evStr && v.ev.length < 30000) {
      o.evStr = v.ev;
      let list = null;
      try { list = JSON.parse(v.ev); } catch (e) {}
      if (Array.isArray(list)) for (const e of list) {
        if (!Array.isArray(e) || !(e[0] > o.evSeq)) continue;
        o.evSeq = e[0];
        if (!first && M.net === Net && !outs.has(uid)) { try { onEvent(uid, e); } catch (err) { console.error(err); } }
      }
    }
    if (v.ms && typeof v.ms === 'object' && !twoHosts(uid, v.ms)) onMatchState(uid, v.ms);
    if (M.net !== Net || outs.has(uid)) return;             // (whoever was given up for gone stays out until the next match)
    // their character
    if (typeof v.st === 'string' && (v.st !== o.stStr || o.ts !== o.lastTs)) {
      o.stStr = v.st; o.lastTs = o.ts;
      const c = M.byId(uid), f = c && !c.owned && c.net ? nums(v.st, 17) : null;
      // (how they ended the last match is no news of this one: it carries another match's id, or, from an older copy of
      // the page, which sends none, it hasn't changed since the match was called, or has them dead before the start)
      if (f && (f.length > 18 ? f[18] === Net.matchId : v.st !== o.stOld && !((f[2] & 32) && o.ts < M.t0))) {
        if (noteLag(o.lag, o.ts, Net.now())) { c.net.snaps.push({ t: o.ts, x: at(v.x, 400), y: at(f[0], 200), z: at(v.z, 400), h: +v.h || 0, p: f[1] }); if (c.net.snaps.length > 40) c.net.snaps.shift(); }
        c.net.src = o; c.net.np = false;
        applyState(c, f);
        c.fogOK = f[19] === FOG_OK; c.crowOK = f[20] === CROW_OK;
      }
    }
    // the host's bots and animals (only the host's; and nothing stamped before the match was called, which is the last
    // match's: everyone who joined after that one began would see all its dead in this one)
    if (v.np && typeof v.np === 'object' && uid === Net.hostUid) for (const id in v.np) {
      const s = v.np[id];
      if (s === o.npSeen[id] || typeof s !== 'string') continue;
      const beast = /^[wbdh]\d{1,3}$/.test(id), f = nums(s, beast ? 7 : 21), ts = f ? Math.min(f[0], Net.now() + 5000) : 0;
      if (!(ts >= Net.matchId)) continue;
      o.npSeen[id] = s;
      if (ts > o.npLast) { noteLag(o.npLag, ts, Net.now()); o.npLast = ts; }
      let e = M.byId(id);
      if (!e && beast && M.animals.length < 60) { e = M.addAnimalGhost(id, id[0] === 'w' ? 'wolf' : id[0] === 'b' ? 'boar' : id[0] === 'h' ? 'hound' : 'deer'); e.net = { snaps: [], last: 0 }; }
      if (!e || e.owned || !!e.isAnimal !== beast) continue;
      if (!e.net) e.net = { snaps: [], last: 0 };
      e.net.src = o; e.net.np = true;
      if (e.isAnimal) {
        if (ts > e.net.last) { e.net.last = ts; e.net.snaps.push({ t: ts, x: at(f[1], 400), y: at(f[2], 200), z: at(f[3], 400), h: f[4] }); if (e.net.snaps.length > 30) e.net.snaps.shift(); }
        e.hp = f[5];
        const alive = !!(f[6] & 1);
        if (!alive && e.alive) { e.alive = false; e.deadT = 0; }
        if (f[6] & 2) e.biteK = 1;
      } else {
        if (ts > e.net.last) { e.net.last = ts; e.net.snaps.push({ t: ts, x: at(f[1], 400), y: at(f[4], 200), z: at(f[2], 400), h: f[3], p: f[5] }); if (e.net.snaps.length > 40) e.net.snaps.shift(); }
        applyState(e, f.slice(4));
      }
    }
  }
  // An update after a pause (someone standing still sends only a heartbeat) says nothing about the connection, so that
  // gap is kept out of the delay netsmooth.js works out; otherwise everyone who stops for a moment is shown far behind.
  function noteLag(lag, ts, now) {
    const ok = lag.note(ts, now);
    if (ok && lag.waits.length && lag.waits[lag.waits.length - 1] > 320) lag.waits.pop();
    return ok;
  }
  const GHOST_CLIMB = { ghost: true };
  // f: the numbers of an "st" string (see encState)
  function applyState(c, f) {
    c.crouch = !!(f[2] & 1); c.sprinting = !!(f[2] & 2); c.swimming = !!(f[2] & 8); c.sleeping = !!(f[2] & 16);
    if (!c.dead0) c.grounded = !!(f[2] & 4);          // (a body coming down here on its own, below, lands on its own)
    c.aiming = !!(f[2] & 64); c.hasPack = !!(f[2] & 128); c.climb = (f[2] & 256) ? GHOST_CLIMB : null;
    // (dead: the first update that says so says how they fell, onto the back or the front (512), and out of a tree if
    // they were up one (1024 on: entity.js PF), and the body comes down from where they died as it does in its owner's
    // browser, once our view of them gets there (ghostStep). The news of the death comes just before it, in the same
    // update, and has already laid them down: M.announceDeath)
    if ((f[2] & 32) && !c.deathSeen) {
      c.deathSeen = true;
      if (c.alive) { c.alive = false; c.deadT = 0; C.setAct(c, 'dead', {}); }
      c.diedSat = c.lieK > 0.02; c.lieSide = (f[2] & 512) ? -1 : 1;
      const n = c.net, s = n && n.snaps[n.snaps.length - 1];
      c.dead0 = s ? { t: s.t, x: s.x, y: s.y, z: s.z, h: s.h, gr: c.grounded, on: false } : null;
      if (s && (f[2] & 1024)) c.pfStart(f[2] & 7168, s.x, s.y, s.z, c.grounded);
    }
    c.hp = f[3];
    const item = f[4] >= 0 ? Items.TYPES[f[4]] : null;
    if (item !== c.item) { c.item = item || null; c.wp.fresh = false; }
    const clip = CLIPS[f[8]] || null;
    let type = ACTS[f[5]] || 'idle';
    if ((type === 'attack' || type === 'throw') && !(clip && f[10] > 0 && f[11] > 0 && f[12] > 0)) type = 'idle';      // (a swing or a throw with nothing to swing)
    if (c.alive && (f[6] !== c.act.seq || type !== c.act.type)) {
      if (type === 'recoil') C.recoil(c, f[12] / 1000, !!(f[9] & 2));
      else c.act = { type, t: 0, clip, heavy: !!(f[9] & 1), w: f[10] / 1000, r: f[11] / 1000, rc: f[12] / 1000, dur: f[12] / 1000, from: new Float64Array(c.up), hit: [], what: f[16] >= 0 ? Items.TYPES[f[16]] : undefined };
      c.act.seq = f[6]; c.act.t0 = f[7]; c.actSeq = f[6];
      const pn = c.pickNet;
      if (type === 'pickup' && pn && HK.now() - pn.T < 1500) { c.act.at = pn.at; c.act.got = pn.got; c.act.armed = pn.armed; c.act.inHand = !pn.armed && item === pn.got; c.pickNet = null; }
    }
    c.drawK = f[13] / 100; c.arrowsN = f[14]; c.kills = f[15]; c.carry = f[17] | 0;
  }
  const FOG_OK = 1, CROW_OK = 1;      // (what this page can show its player: the hurried fog, and the host's word about crows, "cw")
  function encState(c) {
    const a = c.act;
    const flags = (c.crouch ? 1 : 0) | (c.sprinting ? 2 : 0) | (c.grounded ? 4 : 0) | (c.swimming ? 8 : 0) | (c.sleeping ? 16 : 0) | (!c.alive ? 32 : 0) | (c.aiming ? 64 : 0) | (c.hasPack ? 128 : 0) | (c.climb ? 256 : 0) | (!c.alive && c.lieSide < 0 ? 512 : 0) | (!c.alive && c.pf ? c.pf.bits : 0);
    return [r2(c.pos.y), r2(c.pitch), flags, Math.ceil(c.hp), c.item ? HK.ITEMS[c.item].idx : -1, Math.max(0, ACTS.indexOf(a.type)), a.seq, Math.round(a.t0 || 0), a.clip ? CLIPS.indexOf(a.clip) : -1,
      (a.heavy ? 1 : 0) | (a.stag ? 2 : 0), Math.round((a.w || 0) * 1000), Math.round((a.r || 0) * 1000), Math.round((a.rc || a.dur || 0) * 1000), Math.round((c.drawK || 0) * 100), c.arrowsN, c.kills,
      a.what && HK.ITEMS[a.what] ? HK.ITEMS[a.what].idx : -1, HK.Rig.carryMask(c)].join(',');
  }
  function showOutcome(out, x, y, z, dx, dy, dz) {
    if (out === 'hit') { HK.emit('fx', 'hit', x, y, z, dx, dy, dz); HK.emit('sfx', 'hit', x, y, z); }
    else if (out === 'block' || out === 'break') { HK.emit('fx', 'spark', x, y, z); HK.emit('sfx', 'block', x, y, z); }
    else if (out === 'parry') { HK.emit('fx', 'bigspark', x, y, z); HK.emit('sfx', 'parry', x, y, z); }
    else if (out === 'clash') { HK.emit('fx', 'bigspark', x, y, z); HK.emit('sfx', 'clash', x, y, z); }
  }
  // Whose word counts for a character: a player's own page for that player, the host's for the bots and the animals. If
  // our host has gone quiet, the next in line may have taken over already, a moment before we notice.
  function speaksFor(from, id) {
    if (typeof id !== 'string') return false;
    if (id === from) return true;
    const c = M.byId(id);
    return !!c && (c.isBot || c.isAnimal) && hosting(from);
  }
  function hosting(from) {
    if (from === Net.hostUid) return true;
    const h = Net.others.get(Net.hostUid);
    if (Net.isHost || (h && Net.now() - h.at < 2500)) return false;
    let next = null;
    for (const [k, o] of Net.others) if (k !== Net.hostUid && live(o) && inMatch(k) && (!next || o.j < next.j)) next = o;
    return !!next && next.uid === from;
  }
  // every one of a list's places i to j is a number (and small enough to be one of ours)
  function numeric(e, i, j) { for (; i <= j; i++) if (typeof e[i] !== 'number' || !(Math.abs(e[i]) < 1e6)) return false; return true; }
  // The hardest a blow with this can be: the weapon at its best, on the head, from behind (combat.js: sweep, stepArrows
  // and stepThrown; ai.js for the animals)
  let clipMax = 0;
  function hardest(kind, w) {
    if (!clipMax) for (const k in HK.Rig.CLIP_INFO) clipMax = Math.max(clipMax, HK.Rig.CLIP_INFO[k].dm || 0);
    if (kind === 'arrow') return T.ARROW_DMG1 * 1.7;
    if (kind === 'bite') return 45;
    const d = Object.prototype.hasOwnProperty.call(HK.ITEMS, w) ? HK.ITEMS[w] : null;
    if (kind === 'thrown') return d && d.throwDmg ? d.throwDmg * 1.4 : 0;
    return (d && d.dmg || HK.Rig.defOf(null).dmg || 10) * clipMax * 1.25 * 1.35 * (w === 'knife' ? 1.6 : 1.2);
  }
  // A claimed hit on someone looked after here, put in order, or null if it can't be true: the claimant's own fighter (or
  // the host's bot or animal), near enough to land it allowing for how far behind we see each other, one blow at a time
  // and no harder than the weapon goes.
  function cleanClaim(from, cl) {
    if (!cl || typeof cl !== 'object' || !speaksFor(from, cl.aid) || !/^(melee|arrow|thrown|bite)$/.test(cl.kind)) return null;
    const t = M.byId(cl.tid), att = M.byId(cl.aid), o = Net.others.get(from);
    if (!t || !t.owned || !att || !att.present && att.isChar || !o) return null;
    for (const k of ['px', 'py', 'pz', 'ax', 'az', 'dx', 'dy', 'dz']) if (!isFinite(+cl[k])) return null;
    if (M.phase !== 'play' && M.phase !== 'end') return null;
    const c = Object.assign({}, cl), n = att.net && att.net.snaps, last = n && n.length ? n[n.length - 1] : att.pos;
    c.dmg = HK.clamp(+cl.dmg || 0, 0, hardest(cl.kind, cl.w)); c.cost = HK.clamp(+cl.cost || 10, 0, 60); c.heavy = cl.heavy ? 1 : 0;
    c.th = Math.min(+cl.th || 0, Net.now() + 1000); c.w = String(cl.w || '').slice(0, 12);
    if (!Array.isArray(cl.rl) || !numeric(cl.rl, 0, 2)) delete c.rl;
    if (!Array.isArray(cl.rd) || !numeric(cl.rd, 0, 2)) delete c.rd;
    const reach = cl.kind === 'arrow' ? 170 : cl.kind === 'thrown' ? 60 : 14;
    if (Math.hypot(+cl.px - t.pos.x, +cl.pz - t.pos.z) > 14 || Math.hypot(last.x - t.pos.x, last.z - t.pos.z) > reach) return null;
    const seen = o.claims || (o.claims = {}), key = cl.kind + ':' + cl.aid + ':' + cl.tid, was = seen[key];
    if (was && (was.seq === cl.seq || c.th - was.th < 150)) return null;
    seen[key] = { seq: cl.seq, th: c.th };
    return c;
  }
  function onEvent(from, e) {
    if (Net.trace) Net.trace.push(e[1] + (e[1] === 'gr' || e[1] === 'pk' ? ':' + e[2] : ''));
    const early = M.phase === 'count' && M.time() < -0.5;       // (nobody can be hit or fall before the start: news of the last match)
    switch (e[1]) {
      case 'hit': { const cl = early ? null : cleanClaim(from, e[2]); if (cl && claims.length < 60) claims.push({ cl, from, at: Net.now() }); break; }
      case 'res': {
        if (early || !speaksFor(from, e[4]) || !numeric(e, 6, 11)) break;
        const att = M.byId(e[2]), tgt = M.byId(e[4]), out = e[5], key = e[3] + ':' + e[4];
        if (out !== 'none') C.fought(tgt, e[2]);
        if (att && att.owned) {
          const pred = att.pending && att.pending[key];
          if (pred !== out) showOutcome(out, e[6], e[7], e[8], e[9], e[10], e[11]);
          C.result(att, key, out);
        } else showOutcome(out, e[6], e[7], e[8], e[9], e[10], e[11]);
        // (an arrow that hit stays in them: rig.js; the shooter's browser already has it, from its guess)
        if (out === 'hit' && e[12] === 1 && tgt && tgt.isChar) HK.Rig.lodge(tgt, e[3] + ':' + e[4], e[6], e[7], e[8], e[9], e[10], e[11]);
        // (the wound it left, where their browser says it went in, in place of the attacker's own guess; or the guess
        // taken off again if it didn't land: rig.js)
        if (tgt && tgt.isChar) {
          if (out === 'hit' && e.length >= 21 && numeric(e, 13, 20)) HK.Rig.wound(tgt, e[2] + ':' + key, e.slice(13, 20), e[20]);
          else if (out !== 'hit') HK.Rig.unwound(tgt, e[2] + ':' + key);
        }
        if (tgt && tgt.isChar && !tgt.owned) {
          // (the result doesn't say how hard it was, so the attacker's weapon stands in for the damage; an arrow or a
          // thrown weapon, with the attacker no longer swinging, counts as a middling blow)
          const sw = att && att.act && att.act.type === 'attack', hv = sw && att.act.heavy;
          const est = sw ? (HK.Rig.defOf(att.item).dmg || 10) * (hv ? 1.25 : 1) * (out === 'break' ? 0.35 : 1) : 20;
          if (out === 'hit' || out === 'break') C.jolt(tgt, e[9], e[11], att ? att.pos.x - tgt.pos.x : Math.sin(tgt.yaw), att ? att.pos.z - tgt.pos.z : Math.cos(tgt.yaw), est, null, hv);
          else if (out === 'block' || out === 'parry') C.guardKick(tgt, e[6], e[7], e[8], e[9], e[10], e[11], out === 'parry');
        }
        break;
      }
      // the host: crows over somebody who has stayed too long in one place (match.js); each page says it to its own player
      case 'cw': if (!early && hosting(from) && M.me && e[2] === M.me.id && M.me.alive && M.phase === 'play') M.crowsOver(); break;
      case 'die': { const c = M.byId(e[2]); if (!early && c && c.isChar && !c.owned && speaksFor(from, e[2])) M.announceDeath(e[2], e[3], String(e[4] || ''), String(e[5] || '')); break; }
      case 'dr': {
        // (a thing we know, somewhere, and not more of them than there could be)
        if (typeof e[2] !== 'string' || e[2].length > 40 || !numeric(e, 5, 17) || Math.abs(e[5]) > 400 || Math.abs(e[7]) > 400) break;
        let it = Items.get(e[2]);
        const q = [e[8], e[9], e[10], e[11]], v = [e[12], e[13], e[14]], w = [e[15], e[16], e[17]];
        if (!it) { if (!Items.known(e[3]) || Items.list.size > 900) break; it = Items.spawn({ id: e[2], type: e[3], n: count(e[4]), x: e[5], y: e[6], z: e[7], q, v, w, thrownBy: e[18] || null, stuck: !!e[20] }); }
        else { it.pos.set(e[5], e[6], e[7]); it.quat.set(q[0], q[1], q[2], q[3]); it.vel.set(v[0], v[1], v[2]); it.ang.set(w[0], w[1], w[2]); it.state = e[20] ? 0 : 1; it.restT = 0; }
        it.mine = false; it.fly = e[19] ? 1 : 0; it.hitDone = true;
        break;
      }
      case 'rs': { const it = Items.get(e[2]); if (it && !it.mine && numeric(e, 3, 9)) { it.pos.set(e[3], e[4], e[5]); it.quat.set(e[6], e[7], e[8], e[9]); it.vel.set(0, 0, 0); it.ang.set(0, 0, 0); it.state = 0; } break; }
      case 'pk': {
        // (for themselves, and in reach of it, allowing for how far behind we see them)
        const c = M.byId(e[3]), it = Items.get(e[2]), l = c && c.net && c.net.snaps[c.net.snaps.length - 1];
        if (M.isHost && it && e[3] === from && l && Math.hypot(l.x - it.pos.x, l.z - it.pos.z) < 9) M.grant(c, e[2]);
        break;
      }
      case 'gr': {
        if (!hosting(from) || !Items.known(e[4])) break;
        const it = Items.get(e[2]), at = it && M.lying(it), c = M.byId(e[3]);
        Items.remove(e[2]);
        if (c && c.owned) M.take(c, e[4], count(e[5]), at); else M.seenTake(c, e[4], at);
        break;
      }
      case 'ar': if (numeric(e, 3, 8) && C.arrows.length < 200) C.ghostArrow(String(e[2]).slice(0, 60), null, e[3], e[4], e[5], e[6], e[7], e[8]); break;
      case 'zp': {
        // a bolt, a vent or a falling tree aimed at somebody (arena.js): at someone the sender looks after, and soon
        if (!numeric(e, 2, 4) || typeof e[5] !== 'number' || !(e[5] > M.time() - 5 && e[5] < M.time() + 20)) break;
        const ev = HK.Arena.events[e[2]], tr = ev && ev.kind === 'gale' ? HK.World.trees[e[3] | 0] : null, x = tr ? tr.x : e[3], z = tr ? tr.z : e[4];
        if (!ev || ev.kind === 'gale' && !tr) break;
        if (hosting(from) || M.chars.some(c => c.id === from && Math.hypot(c.pos.x - x, c.pos.z - z) < 30)) HK.Arena.mark(e[2], e[3], e[4], e[5]);
        break;
      }
    }
  }
  const count = n => HK.clamp(n | 0 || 1, 1, 60);

  // ------------------------------------------------------------------ what leaves
  Net.event = function (arr) { evOut.push({ s: ++evSeq, at: performance.now(), e: arr }); evDirty = true; };
  Net.itemEvent = function (kind, it) {
    if (kind === 'rs') Net.event(['rs', it.id, r2(it.pos.x), r2(it.pos.y), r2(it.pos.z), r3(it.quat.x), r3(it.quat.y), r3(it.quat.z), r3(it.quat.w)]);
    else Net.event(['dr', it.id, it.type, it.n, r2(it.pos.x), r2(it.pos.y), r2(it.pos.z), r3(it.quat.x), r3(it.quat.y), r3(it.quat.z), r3(it.quat.w), r2(it.vel.x), r2(it.vel.y), r2(it.vel.z), r2(it.ang.x), r2(it.ang.y), r2(it.ang.z), it.thrownBy || 0, it.fly ? 1 : 0, it.stuck ? 1 : 0]);
  };
  const _tmp = { x: 0, y: 0, z: 0, h: 0, p: 0 };
  // someone whose updates are far apart (a bot nobody is near, a player standing about) is shown that much further back
  const slack = s => { const n = s.length; if (n < 2) return 0; const g = s[n - 1].t - s[n - 2].t; return g > 250 && g < 1500 ? g + 60 : 0; };
  Net.ghostStep = function (c, dt) {
    const n = c.net, d0 = c.alive ? null : c.dead0, live = n && n.src && n.snaps.length;
    // (dead, and our view of them has got to where they died, or they were standing still there anyway: from here the
    // body comes down on its own, the same way as in its owner's browser (entity.js deadStep), and the updates that
    // still come now and then aren't needed)
    if (d0 && !d0.on && live && ((n.np ? n.src.npNow : n.src.tNow) - slack(n.snaps) >= d0.t || Math.abs(c.pos.x - d0.x) + Math.abs(c.pos.y - d0.y) + Math.abs(c.pos.z - d0.z) < 0.06)) {
      d0.on = true; c.pos.set(d0.x, d0.y, d0.z); c.yaw = d0.h; c.vel.set(0, 0, 0); c.grounded = d0.gr;
    }
    if (d0 && d0.on) c.deadStep(dt);
    else if (live) {
      const tl = (n.np ? n.src.npNow : n.src.tNow) - slack(n.snaps), px = c.pos.x, py = c.pos.y, pz = c.pos.z;
      NetSmooth.sample(n.snaps, tl, _tmp, ['x', 'y', 'z'], ['h', 'p']);
      c.pos.set(_tmp.x, _tmp.y, _tmp.z); c.yaw = _tmp.h; c.pitch = _tmp.p;
      // their speed (for the walk cycle) from how far they moved over the time that passed on their own timeline
      const dtl = (tl - (n.tl || tl)) / 1000;
      n.tl = tl;
      if (dtl > 0.004) {
        const vx = (c.pos.x - px) / dtl, vy = (c.pos.y - py) / dtl, vz = (c.pos.z - pz) / dtl;
        if (Math.abs(vx) + Math.abs(vz) < 40) c.vel.set(vx, vy, vz); else c.vel.set(0, 0, 0);
      }
      const a = c.act;
      if (a.t0) a.t = Math.max(0, (tl - a.t0) / 1000);
      if (a.type === 'attack') {
        if (!a.whoosh && a.t >= a.w) { a.whoosh = true; HK.emit('swing', c); }
        if (a.t > a.w + a.r + a.rc + 0.05) c.act = { type: 'idle', t: 0, seq: a.seq, t0: 0 };
      } else if (a.type === 'throw' || a.type === 'recoil' || a.type === 'flinch' || a.type === 'stagger' || a.type === 'loose' || a.type === 'pickup') {
        if (a.t > (a.type === 'throw' ? a.w + a.r + a.rc : a.dur || 0.4) + 0.25) c.act = { type: 'idle', t: 0, seq: a.seq, t0: 0 };
      }
    }
    if (!c.alive) c.deadT += dt;
    c.animate(dt);
  };
  Net.ghostAnimal = function (a, dt) {
    const n = a.net;
    let sp = 0;
    if (n && n.src && n.snaps.length) {
      const px = a.pos.x, pz = a.pos.z, tl = n.src.npNow - slack(n.snaps), dtl = (tl - (n.tl || tl)) / 1000;
      n.tl = tl;
      NetSmooth.sample(n.snaps, tl, _tmp, ['x', 'y', 'z'], ['h']);
      a.pos.set(_tmp.x, _tmp.y, _tmp.z); a.yaw = _tmp.h;
      if (dtl > 0.004) n.sp = Math.min(12, Math.hypot(a.pos.x - px, a.pos.z - pz) / dtl);
      sp = n.sp || 0;
    }
    a.biteK = Math.max(0, a.biteK - dt * 4);
    if (!a.alive) { a.deadT += dt; if (a.deadT > 45) a.hidden = true; }
    HK.AI.animateGhostAnimal(a, a.alive ? sp : 0, dt);
  };
  // once a simulation step: settle claims that have "arrived" on our screen, and publish our node
  Net.tick = function () {
    if (!Net.room || M.net !== Net) return;
    if (!awake(true)) return;
    const now = Net.now(), pnow = performance.now();
    for (const o of Net.others.values()) { o.tNow = o.lag.time(now); o.npNow = o.npLag.time(now); }
    // a claimed hit is decided when the attacker's swing reaches us on our own screen (their timeline, slightly behind)
    for (let i = claims.length - 1; i >= 0; i--) {
      const q = claims[i], o = Net.others.get(q.from), att = M.byId(q.cl.aid);
      const tl = o ? (att && att.isBot || att && att.isAnimal ? o.npNow : o.tNow) : now;
      if (tl >= q.cl.th || now - q.at > 450 || !o) {
        claims.splice(i, 1);
        const tgt = M.byId(q.cl.tid);
        if (tgt && tgt.owned) { const out = C.resolve(tgt, q.cl); M.sendResult(q.cl, out, tgt); }
      }
    }
    const me = M.me;
    // old events drop off the end of the list
    while (evOut.length && (pnow - evOut[0].at > 2600 || evOut.length > 24)) { evOut.shift(); }
    // how often: someone close or mid-fight, often; nobody about, less; standing still or dead, a heartbeat
    let iv = T.SEND_IDLE;
    if (me && me.alive) {
      const moving = me.vel.lengthSq() > 0.04 || me.act.type !== 'idle' || Math.abs(HK.angDiff(me.yaw, Net.sentYaw || 0)) > 0.05;
      if (moving) {
        let near = false;
        for (const c of M.chars) if (c !== me && c.alive && Math.abs(c.pos.x - me.pos.x) < 45 && Math.abs(c.pos.z - me.pos.z) < 45) { near = true; break; }
        iv = near ? T.SEND_NEAR : T.SEND_FAR;
      }
      if (me.act.seq !== Net.sentSeq) iv = 0;                       // a new action goes out at once
    }
    const patch = {};
    let go = false;
    if (pnow - lastSend >= iv || evDirty) {
      go = true; lastSend = pnow;
      patch.ts = Math.round(now);
      if (me) { patch.x = r2(me.pos.x); patch.z = r2(me.pos.z); patch.h = r3(me.yaw); patch.st = encState(me) + ',' + Net.matchId + ',' + FOG_OK + ',' + CROW_OK + ',' + (Net.lastMS ? Net.lastMS.ro.indexOf(Net.hostUid) : -1) + ',' + (Net.isHost ? people() : 0); Net.sentSeq = me.act.seq; Net.sentYaw = me.yaw; }
      if (evDirty) { patch.ev = JSON.stringify(evOut.map(o => [o.s].concat(o.e))); evDirty = false; }
    }
    // host: bots and animals, the ones near a person often, the rest now and then
    if (Net.isHost && M.phase !== 'menu') {
      if (!Net.people || pnow - Net.peopleAt > 400) { Net.people = M.chars.filter(c => !c.isBot && c.alive); Net.peopleAt = pnow; }
      const people = Net.people;
      const nearPerson = p => { for (const h of people) if (Math.abs(h.pos.x - p.x) < 75 && Math.abs(h.pos.z - p.z) < 75) return true; return false; };
      const ts = Math.round(now);
      for (const c of M.chars) {
        if (!c.isBot || !c.owned) continue;
        const rec = npSent[c.id] || (npSent[c.id] = { at: 0, seq: -1 });
        const ivb = !c.alive ? 3000 : nearPerson(c.pos) ? 100 : 600;
        if (pnow - rec.at < ivb && rec.seq === c.act.seq) continue;
        rec.at = pnow; rec.seq = c.act.seq;
        patch['np/' + c.id] = [ts, r2(c.pos.x), r2(c.pos.z), r3(c.yaw)].join(',') + ',' + encState(c);
        go = true;
      }
      for (const a of M.animals) {
        if (!a.owned) continue;
        const rec = npSent[a.id] || (npSent[a.id] = { at: 0, alive: true });
        const iva = !a.alive ? 5000 : nearPerson(a.pos) ? 140 : 900;
        if (pnow - rec.at < iva && rec.alive === a.alive) continue;
        rec.at = pnow; rec.alive = a.alive;
        patch['np/' + a.id] = [ts, r2(a.pos.x), r2(a.pos.y), r2(a.pos.z), r3(a.yaw), Math.ceil(a.hp), (a.alive ? 1 : 0) | (a.biteK > 0.5 ? 2 : 0)].join(',');
        go = true;
      }
      if (go && !patch.ts) patch.ts = ts;
    }
    if (go) send(patch);
  };
})();
