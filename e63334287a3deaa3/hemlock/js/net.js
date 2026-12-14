/*
 * Hunger Trials: online play, up to 12 in a room.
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
  const LIVE_MS = 12000;
  const ACTS = ['idle', 'attack', 'guard', 'recoil', 'stagger', 'flinch', 'draw', 'loose', 'throw', 'eat', 'use', 'pickup', 'sleep', 'dead'];
  const CLIPS = Object.keys(HK.Rig.CLIPS);
  const r2 = HK.r2, r3 = HK.r3;
  const withTimeout = (p, ms, msg) => { let t; return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(msg)), ms); })]).finally(() => clearTimeout(t)); };
  const loadScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src)); document.head.appendChild(s); });
  const cleanName = n => String(n || 'Contender').replace(/[<>&"]/g, '').trim().slice(0, 14) || 'Contender';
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
        try { await loadScript(FIREBASE_SDK + 'firebase-app-compat.js'); await loadScript(FIREBASE_SDK + 'firebase-auth-compat.js'); await loadScript(FIREBASE_SDK + 'firebase-database-compat.js'); }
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
      this.ref.on('child_removed', s => { if (s.key !== this.uid) cb(s.key, null); });
    },
    update(patch) { if (this.me) this.me.update(patch).catch(() => {}); },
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
      this.post({ t: 'hello' }); this.post({ t: 'set', v: this.node });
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
    update(patch) { if (!this.bc) return; applyPatch(this.node, patch); this.post({ t: 'upd', v: JSON.parse(JSON.stringify(patch)) }); },
    leave() { if (this.bc) { this.bye(); window.removeEventListener('pagehide', this.bye); this.bc.close(); this.bc = null; } }
  };
  let A = null;                           // the one in use
  Net.now = () => A ? A.now() : Date.now();

  // ------------------------------------------------------------------ joining and the lobby
  let evSeq = 0, evOut = [], evDirty = false, lastSend = 0, lastHeart = 0, npSent = {}, claims = [], lobbyT = 0, myColor = M.COLORS[0], myName = 'Contender';
  Net.join = async function (name, code) {
    A = HK.params.get('net') === 'local' ? LOCAL : FB;
    await A.init();
    const room = HK.ROOM_PREFIX + '-' + code;
    if (await A.count(room) >= HK.MAX_PLAYERS) throw new Error('That room is full (' + HK.MAX_PLAYERS + ' players). Try another code.');
    Net.uid = A.uid; Net.room = room; Net.code = code; Net.others.clear(); Net.matchId = 0; Net.lastMS = null; Net.isHost = false; Net.hostUid = null;
    Net.j = Math.round(A.now()); evSeq = Net.j % 1e9; evOut = []; npSent = {}; claims = [];
    myName = cleanName(name);
    HK.clockOffset = A.offset || 0;
    Items.myTag = Net.uid.replace(/[^A-Za-z0-9]/g, '').slice(0, 7) + '_';
    // (lk: your look from the menu, so everyone draws you as you chose; should the database ever turn that field down,
    // join without it and you look as your seat in the room has you)
    const node = { n: myName, c: hex(myColor), x: 0, z: 0, h: 0, ts: Net.j, j: Net.j, v: 1, lk: HK.lookStr(HK.settings.look) };
    try { await A.join(room, node, onNode); }
    catch (e) { if (!/refused/.test(e.message)) throw e; delete node.lk; await A.join(room, node, onNode); }
    try { history.replaceState(null, '', '#' + room); } catch (e) {}
    M.phase = 'menu'; M.mode = 'solo';
    UI.show('lobby');
    refreshLobby();
    if (!Net.timer) Net.timer = setInterval(lobbyTick, 500);
  };
  Net.leave = function () {
    if (A) A.leave();
    Net.room = null; Net.others.clear(); M.net = null;
    clearInterval(Net.timer); Net.timer = 0;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  };
  function live(o) { return Net.now() - o.at < LIVE_MS; }
  function elect() {
    let best = Net.uid, bj = Net.j;
    for (const [k, o] of Net.others) if (live(o) && (o.j < bj || (o.j === bj && k < best))) { best = k; bj = o.j; }
    return best;
  }
  function roster() {
    const l = [{ uid: Net.uid, n: myName, j: Net.j }];
    for (const [k, o] of Net.others) if (live(o)) l.push({ uid: k, n: o.n, j: o.j });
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
      const busy = Net.lastMS && (Net.lastMS.ph === 'count' || Net.lastMS.ph === 'play') && Net.matchId !== Net.lastMS.id;
      UI.lobby(l.map((p, i) => ({ name: p.n, you: p.uid === Net.uid, color: M.COLORS[i % M.COLORS.length], host: p.uid === Net.hostUid })), Net.isHost, Net.code.toUpperCase(),
        busy ? 'A match is under way in this room. You will be in the next one.' : null);
    }
    if (Net.isHost && !was && M.net === Net && (M.phase === 'play' || M.phase === 'count')) becomeHost();
    M.isHost = M.net === Net ? Net.isHost : M.isHost;
  }
  function lobbyTick() {
    if (!Net.room) return;
    for (const [k, o] of Net.others) if (!live(o)) gone(k);
    refreshLobby();
    // a heartbeat while nothing else is being sent (in the lobby, or dead)
    if (M.net !== Net || M.phase === 'menu') A.update({ ts: Math.round(Net.now()), c: hex(myColor) });
  }

  // host: start a match for everyone here (and bots for the empty places)
  Net.hostStart = function (bots) {
    if (!Net.isHost) return;
    const l = roster(), r = HK.rng((Net.now() | 0) + 7), names = M.BOT_NAMES.slice().sort(() => r() - 0.5), bl = [];
    if (bots) for (let i = l.length; i < HK.MAX_PLAYERS; i++) bl.push(['bot' + i, names[i], i % M.COLORS.length, r2(HK.botSkill(r()))]);
    if (l.length + bl.length < 2) { document.getElementById('lobbyErr').textContent = HK.t('It takes at least two. Wait for someone, or fill the places with bots.'); return; }
    document.getElementById('lobbyErr').textContent = '';
    const ms = { id: Math.round(Net.now()), ph: 'play', t0: Math.round(Net.now() + (T.COUNTDOWN + 1.5) * 1000), seed: (Math.random() * 1e9) | 0, ro: l.map(p => p.uid), bots: bl, win: '' };
    Net.lastMS = ms;
    A.update({ ms });
    startMatch(ms);
  };
  Net.matchState = function () {
    if (!Net.isHost || !Net.lastMS) return;
    Net.lastMS = Object.assign({}, Net.lastMS, { ph: M.phase === 'end' ? 'end' : Net.lastMS.ph, win: M.winner || '' });
    A.update({ ms: Net.lastMS });
  };
  // host: where an arena event has been put (arena.js); it rides in the match state so nobody can miss it
  Net.arena = function (e) {
    if (!Net.isHost || !Net.lastMS) return;
    const az = Object.assign({}, Net.lastMS.az);
    az[e.i] = [e.x, e.z, e.r];
    Net.lastMS = Object.assign({}, Net.lastMS, { az });
    A.update({ ms: Net.lastMS });
  };
  Net.backToLobby = function () {
    if (Net.isHost && Net.lastMS) { Net.lastMS = Object.assign({}, Net.lastMS, { ph: 'lobby' }); A.update({ ms: Net.lastMS }); }
    toLobby();
  };
  function toLobby() {
    M.phase = 'menu'; M.chars.length = 0; M.animals.length = 0; M.me = null; M.net = null; M.mode = 'solo';
    HK.Body.clear(HK.Game.scene);
    HK.Fauna.clear(HK.Game.scene);
    Items.clear(); HK.FX.clear(); HK.Arena.clear(); C.arrows.length = 0;
    document.getElementById('sleep').classList.remove('on');
    UI.show('lobby'); refreshLobby();
  }
  function startMatch(ms) {
    Net.matchId = ms.id; Net.lastMS = ms;
    const players = (ms.ro || []).map((uid, i) => {
      const o = uid === Net.uid ? { n: myName, lk: HK.settings.look } : Net.others.get(uid);
      return { id: uid, name: o ? o.n : 'Contender', color: M.COLORS[i % M.COLORS.length], owned: uid === Net.uid, local: uid === Net.uid, look: o && o.lk };
    });
    if (!players.some(p => p.local)) { refreshLobby(); return; }            // joined too late for this one
    const bots = (ms.bots || []).map(b => ({ id: b[0], name: b[1], color: M.COLORS[b[2] % M.COLORS.length], bot: true, owned: Net.isHost, skill: b[3] }));
    M.net = Net; M.mode = 'online';
    HK.clockOffset = A.offset || 0;
    M.start({ seed: ms.seed, roster: players.concat(bots), t0: ms.t0, isHost: Net.isHost, mode: 'online', id: ms.id });
    for (const c of M.chars) if (!c.owned) c.net = { snaps: [], last: 0 };
    npSent = {}; claims = []; lastSend = 0;
    HK.Game.enter();
  }
  function onMatchState(uid, ms) {
    if (uid !== Net.hostUid && Net.hostUid) { if (!(Net.lastMS && ms.id > Net.lastMS.id)) return; }
    const prev = Net.lastMS;
    Net.lastMS = ms;
    if (ms.ph === 'play' && ms.id !== Net.matchId && ms.t0 > Net.now() - 5000) startMatch(ms);
    else if (ms.id === Net.matchId && M.net === Net) {
      if (ms.az) HK.Arena.sync(ms.az);
      if (ms.ph === 'end' && M.phase !== 'end') M.finish(ms.win || null);
      else if (ms.ph === 'lobby' && (!prev || prev.ph !== 'lobby')) toLobby();
    }
  }
  // the host left: this browser takes over the bots and animals where they stand
  function becomeHost() {
    M.isHost = true;
    for (const c of M.chars) {
      if (!c.isBot || c.owned) continue;
      c.owned = true; c.net = null;
      HK.AI.initBot(c);
      c.belt = [c.item ? { type: c.item, n: 1 } : null, null, null, null]; c.sel = 0; c.refreshItem();
      C.idle(c);
    }
    for (const a of M.animals) { a.owned = true; a.net = null; }
    npSent = {};
    if (Net.lastMS) A.update({ ms: Net.lastMS });
    HK.emit('feed', HK.t('The host left. You now run the bots.'), M.aliveCount());
  }
  function gone(uid) {
    const o = Net.others.get(uid);
    if (!o) return;
    Net.others.delete(uid);
    const c = M.net === Net ? M.byId(uid) : null;
    if (c && c.present) {
      c.present = false;
      if (c.alive) { c.alive = false; c.deadT = 0; C.setAct(c, 'dead', {}); HK.emit('feed', HK.t('{name} left the forest', { name: c.name }), M.aliveCount()); M.checkWin(); }
    }
    refreshLobby();
  }

  // ------------------------------------------------------------------ what arrives
  function onNode(uid, v) {
    if (!v || typeof v !== 'object') { gone(uid); return; }
    let o = Net.others.get(uid);
    const first = !o;
    if (!o) { o = { uid, lag: NetSmooth.lag(), npLag: NetSmooth.lag(), npLast: 0, evSeq: -1, evStr: '', stStr: '', npSeen: {}, tNow: 0, npNow: 0 }; Net.others.set(uid, o); }
    o.n = cleanName(v.n); o.lk = HK.lookOf(v.lk); o.j = +v.j || +v.ts || 0; o.ts = Math.min(+v.ts || 0, Net.now() + 5000); o.at = Net.now();
    if (first) refreshLobby();
    // events: everything newer than the last one seen from them (what was already there when we met is old news)
    if (typeof v.ev === 'string' && v.ev !== o.evStr) {
      o.evStr = v.ev;
      let list = null;
      try { list = JSON.parse(v.ev); } catch (e) {}
      if (Array.isArray(list)) for (const e of list) {
        if (!Array.isArray(e) || !(e[0] > o.evSeq)) continue;
        o.evSeq = e[0];
        if (!first && M.net === Net) { try { onEvent(uid, e); } catch (err) { console.error(err); } }
      }
    }
    if (v.ms && typeof v.ms === 'object') onMatchState(uid, v.ms);
    if (M.net !== Net) return;
    // their character
    if (typeof v.st === 'string' && (v.st !== o.stStr || o.ts !== o.lastTs)) {
      o.stStr = v.st; o.lastTs = o.ts;
      const c = M.byId(uid);
      if (c && !c.owned && c.net) {
        const f = v.st.split(',').map(Number);
        if (noteLag(o.lag, o.ts, Net.now())) { c.net.snaps.push({ t: o.ts, x: +v.x || 0, y: f[0], z: +v.z || 0, h: +v.h || 0, p: f[1] }); if (c.net.snaps.length > 40) c.net.snaps.shift(); }
        c.net.src = o; c.net.np = false;
        applyState(c, f);
      }
    }
    // the host's bots and animals
    if (v.np && typeof v.np === 'object') for (const id in v.np) {
      const s = v.np[id];
      if (s === o.npSeen[id] || typeof s !== 'string') continue;
      o.npSeen[id] = s;
      const f = s.split(',').map(Number), ts = f[0];
      if (ts > o.npLast) { noteLag(o.npLag, ts, Net.now()); o.npLast = ts; }
      let e = M.byId(id);
      if (!e && /^[wbdh]\d+$/.test(id)) { e = M.addAnimalGhost(id, id[0] === 'w' ? 'wolf' : id[0] === 'b' ? 'boar' : id[0] === 'h' ? 'hound' : 'deer'); e.net = { snaps: [], last: 0 }; }
      if (!e || e.owned) continue;
      if (!e.net) e.net = { snaps: [], last: 0 };
      e.net.src = o; e.net.np = true;
      if (e.isAnimal) {
        if (ts > e.net.last) { e.net.last = ts; e.net.snaps.push({ t: ts, x: f[1], y: f[2], z: f[3], h: f[4] }); if (e.net.snaps.length > 30) e.net.snaps.shift(); }
        e.hp = f[5];
        const alive = !!(f[6] & 1);
        if (!alive && e.alive) { e.alive = false; e.deadT = 0; }
        if (f[6] & 2) e.biteK = 1;
      } else {
        if (ts > e.net.last) { e.net.last = ts; e.net.snaps.push({ t: ts, x: f[1], y: f[4], z: f[2], h: f[3], p: f[5] }); if (e.net.snaps.length > 40) e.net.snaps.shift(); }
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
    const type = ACTS[f[5]] || 'idle';
    if (c.alive && (f[6] !== c.act.seq || type !== c.act.type)) {
      const clip = f[8] >= 0 ? CLIPS[f[8]] : null;
      if (type === 'recoil') C.recoil(c, f[12] / 1000, !!(f[9] & 2));
      else c.act = { type, t: 0, clip, heavy: !!(f[9] & 1), w: f[10] / 1000, r: f[11] / 1000, rc: f[12] / 1000, dur: f[12] / 1000, from: new Float64Array(c.up), hit: [], what: f[16] >= 0 ? Items.TYPES[f[16]] : undefined };
      c.act.seq = f[6]; c.act.t0 = f[7]; c.actSeq = f[6];
      const pn = c.pickNet;
      if (type === 'pickup' && pn && HK.now() - pn.T < 1500) { c.act.at = pn.at; c.act.got = pn.got; c.act.armed = pn.armed; c.act.inHand = !pn.armed && item === pn.got; c.pickNet = null; }
    }
    c.drawK = f[13] / 100; c.arrowsN = f[14]; c.kills = f[15]; c.carry = f[17] | 0;
  }
  function encState(c) {
    const a = c.act;
    const flags = (c.crouch ? 1 : 0) | (c.sprinting ? 2 : 0) | (c.grounded ? 4 : 0) | (c.swimming ? 8 : 0) | (c.sleeping ? 16 : 0) | (!c.alive ? 32 : 0) | (c.aiming ? 64 : 0) | (c.hasPack ? 128 : 0) | (c.climb ? 256 : 0) | (!c.alive && c.lieSide < 0 ? 512 : 0) | (!c.alive && c.pf ? c.pf.bits : 0);
    return [r2(c.pos.y), r2(c.pitch), flags, Math.ceil(c.hp), c.item ? HK.ITEMS[c.item].idx : -1, Math.max(0, ACTS.indexOf(a.type)), a.seq, Math.round(a.t0 || 0), a.clip ? CLIPS.indexOf(a.clip) : -1,
      (a.heavy ? 1 : 0) | (a.stag ? 2 : 0), Math.round((a.w || 0) * 1000), Math.round((a.r || 0) * 1000), Math.round((a.rc || a.dur || 0) * 1000), Math.round((c.drawK || 0) * 100), c.arrowsN, c.kills,
      a.what && HK.ITEMS[a.what] ? HK.ITEMS[a.what].idx : -1, HK.Rig.carryMask(c)].join(',');
  }
  function showOutcome(out, x, y, z, dx, dy, dz) {
    if (out === 'hit') { HK.emit('fx', 'blood', x, y, z, dx, dy, dz); HK.emit('sfx', 'hit', x, y, z); }
    else if (out === 'block' || out === 'break') { HK.emit('fx', 'spark', x, y, z); HK.emit('sfx', 'block', x, y, z); }
    else if (out === 'parry') { HK.emit('fx', 'bigspark', x, y, z); HK.emit('sfx', 'parry', x, y, z); }
    else if (out === 'clash') { HK.emit('fx', 'bigspark', x, y, z); HK.emit('sfx', 'clash', x, y, z); }
  }
  function onEvent(from, e) {
    if (Net.trace) Net.trace.push(e[1] + (e[1] === 'gr' || e[1] === 'pk' ? ':' + e[2] : ''));
    switch (e[1]) {
      case 'hit': { const cl = e[2], t = cl && M.byId(cl.tid); if (t && t.owned) claims.push({ cl, from, at: Net.now() }); break; }
      case 'res': {
        const att = M.byId(e[2]), tgt = M.byId(e[4]), out = e[5], key = e[3] + ':' + e[4];
        if (att && att.owned) {
          const pred = att.pending && att.pending[key];
          if (pred !== out) showOutcome(out, e[6], e[7], e[8], e[9], e[10], e[11]);
          C.result(att, key, out);
        } else showOutcome(out, e[6], e[7], e[8], e[9], e[10], e[11]);
        // (an arrow that hit stays in them: rig.js; the shooter's browser already has it, from its guess)
        if (out === 'hit' && e[12] === 1 && tgt) HK.Rig.lodge(tgt, e[3] + ':' + e[4], e[6], e[7], e[8], e[9], e[10], e[11]);
        // (the wound it left, where their browser says it went in, in place of the attacker's own guess; or the guess
        // taken off again if it didn't land: rig.js)
        if (tgt) {
          if (out === 'hit' && e.length >= 21) HK.Rig.wound(tgt, e[2] + ':' + key, e.slice(13, 20), e[20]);
          else if (out !== 'hit') HK.Rig.unwound(tgt, e[2] + ':' + key);
        }
        if (tgt && !tgt.owned) {
          // (the result doesn't say how hard it was, so the attacker's weapon stands in for the damage; an arrow or a
          // thrown weapon, with the attacker no longer swinging, counts as a middling blow)
          const sw = att && att.act && att.act.type === 'attack', hv = sw && att.act.heavy;
          const est = sw ? (HK.Rig.defOf(att.item).dmg || 10) * (hv ? 1.25 : 1) * (out === 'break' ? 0.35 : 1) : 20;
          if (out === 'hit' || out === 'break') C.jolt(tgt, e[9], e[11], att ? att.pos.x - tgt.pos.x : Math.sin(tgt.yaw), att ? att.pos.z - tgt.pos.z : Math.cos(tgt.yaw), est, null, hv);
          else if (out === 'block' || out === 'parry') C.guardKick(tgt, e[6], e[7], e[8], e[9], e[10], e[11], out === 'parry');
        }
        break;
      }
      case 'die': M.announceDeath(e[2], e[3], e[4], e[5]); break;
      case 'dr': {
        let it = Items.get(e[2]);
        const q = [e[8], e[9], e[10], e[11]], v = [e[12], e[13], e[14]], w = [e[15], e[16], e[17]];
        if (!it) it = Items.spawn({ id: e[2], type: e[3], n: e[4], x: e[5], y: e[6], z: e[7], q, v, w, thrownBy: e[18] || null, stuck: !!e[20] });
        else { it.pos.set(e[5], e[6], e[7]); it.quat.set(q[0], q[1], q[2], q[3]); it.vel.set(v[0], v[1], v[2]); it.ang.set(w[0], w[1], w[2]); it.state = e[20] ? 0 : 1; it.restT = 0; }
        it.mine = false; it.fly = e[19] ? 1 : 0; it.hitDone = true;
        break;
      }
      case 'rs': { const it = Items.get(e[2]); if (it && !it.mine) { it.pos.set(e[3], e[4], e[5]); it.quat.set(e[6], e[7], e[8], e[9]); it.vel.set(0, 0, 0); it.ang.set(0, 0, 0); it.state = 0; } break; }
      case 'pk': if (M.isHost) M.grant(M.byId(e[3]), e[2]); break;
      case 'gr': { const it = Items.get(e[2]), at = it && M.lying(it); Items.remove(e[2]); const c = M.byId(e[3]); if (c && c.owned) M.take(c, e[4], e[5], at); else M.seenTake(c, e[4], at); break; }
      case 'ar': C.ghostArrow(e[2], null, e[3], e[4], e[5], e[6], e[7], e[8]); break;
      case 'zp': HK.Arena.mark(e[2], +e[3], +e[4], +e[5]); break;      // a bolt or a vent aimed at somebody (arena.js)
    }
  }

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
    let send = false;
    if (pnow - lastSend >= iv || evDirty) {
      send = true; lastSend = pnow;
      patch.ts = Math.round(now);
      if (me) { patch.x = r2(me.pos.x); patch.z = r2(me.pos.z); patch.h = r3(me.yaw); patch.st = encState(me); Net.sentSeq = me.act.seq; Net.sentYaw = me.yaw; }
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
        send = true;
      }
      for (const a of M.animals) {
        if (!a.owned) continue;
        const rec = npSent[a.id] || (npSent[a.id] = { at: 0, alive: true });
        const iva = !a.alive ? 5000 : nearPerson(a.pos) ? 140 : 900;
        if (pnow - rec.at < iva && rec.alive === a.alive) continue;
        rec.at = pnow; rec.alive = a.alive;
        patch['np/' + a.id] = [ts, r2(a.pos.x), r2(a.pos.y), r2(a.pos.z), r3(a.yaw), Math.ceil(a.hp), (a.alive ? 1 : 0) | (a.biteK > 0.5 ? 2 : 0)].join(',');
        send = true;
      }
      if (send && !patch.ts) patch.ts = ts;
    }
    if (send) A.update(patch);
  };
})();
