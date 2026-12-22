/* WWII Frontline: Warzone (once "WWII: Frontline Versus"). Team Deathmatch for two to eight players, one to four a side (the host picks
   1v1, 2v2, 3v3 or 4v4 in the room), on Night Drop's hamlet. A preview. Its own game, at ../warzone/ (see that page).
   Style brief: the campaign's own (dark, wet, brass on night; angular; physically based; realistic; Black Ops One and
   Oswald). Nothing new is drawn for it: the players are the campaign's soldiers, guns, sounds and HUD.

   HOW IT IS BUILT
   - ../warzone/index.html opens this page as WWII Frontline: Warzone (window.IV_WZ, index.html); MO.mp then exists, and the few places in the
     campaign's code that must behave differently ask for it (main.js: the lobby in place of the title, the menu that
     does not stop the world; mission.js: no death screen; actions.js: whose grenade it was).
   - The map is mission 1's, built by its own file with nothing changed (def() below); none of its soldiers are put out.
   - Rooms go through the site's game relay like the other online games (netrelay.js; rooms/mo-<code>), signed in with
     the site's Firebase project anonymously. players/<uid> holds who you are (n name, tm team, j when you joined; the
     host's also has sz, how many a side, which everyone else follows) and,
     twenty times a second in a match, where you are (s, below). round is the match (id, st lobby | play | over, t0,
     sc the two scores, lim the kills that win it). ev is a short list of things that happen once: a hit (h), a kill (k), a grenade thrown (g).
   - Other players are the campaign's Soldier (enemy.js) with its thinking replaced (puppet(), below). Your side wears
     our uniform and goes in MO.squad.list, so the HUD already names them and puts them on the radar and your rounds
     pass them by; the other side wears the enemy's and goes in MO.enemies.list, so the gun, the rifle butt and the
     grenade already find them. Both sides see it that way round: on every screen you are the paratroopers.
   - WHO DECIDES A HIT: the one who fired. Your screen tests your round against the other players as it shows them
     (drawn a little in the past, netsmooth.js) and tells the man hit; his screen takes the health off and says so if
     it killed him. So what looks like a hit to you is a hit. It also means a changed page could cheat: this is for
     playing with friends. Checking shots on the server is the next step, and is not done here.
   - The first to join is the host; the host only starts the match, keeps the score in `round` and ends it. If the
     host leaves, the next oldest player is the host.
   Numbers are in MO.TUNE.versus. */
(function () {
  'use strict';
  const MO = window.MO; if (!window.IV_MP || !MO) return;
  const T = (s, v) => MO.T(s, v), $ = (id) => document.getElementById(id), clamp = MO.clamp, r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
  MO.GAME_NAME = 'WWII Frontline: Warzone';      // (main.js puts it in the tab's title)
  const MP = MO.mp = { menu: false, state: 'boot' };      // state: boot, join (the form), lobby (in a room), match, over
  const TV = (MO.TUNE = MO.TUNE || {}).versus = {
    perTeam: 4,                 // players a side, at most (the host picks 1 to this in the room: size below)
    limits: [0, 15, 20, 25, 30],      // kills that win it, by players a side (`limit` is the fallback)
    limit: 30,                  // kills that win
    time: 480,                  // seconds a match lasts
    respawn: 5,                 // seconds down before you are back
    protect: 2.5,               // seconds after coming back when nothing can hurt you (over as soon as you fire)
    send: 50,                   // milliseconds between position updates in a match (20 a second)
    idle: 2000,                 // the same in the lobby (only to say you are still there)
    live: 12000,                // a player not heard from for this long is gone
    head: { rifle: 200, smg: 60 },      // a round in the head: the rifle kills, the Thompson takes two
    melee: [90, 200],           // the rifle butt: from the front, from behind
    blast: 1.6,                 // a grenade against the campaign's (95 at its middle, nothing at 6 m): here it kills a whole man within about 2 m
    maxHit: 200                 // no single hit takes more than this, whatever the message says
  };
  const TEAMS = ['Able', 'Baker'], PREFIX = 'mo', PATH = '/e63334287a3deaa3/warzone/';
  let UI = null, def = null;

  /* ------------------------------------------------------------------ the map: Night Drop's hamlet, nobody in it */
  MP.def = () => {
    if (def) return def; const base = MO.missions.byId.nightdrop;
    def = Object.assign({}, base, { id: 'versus', num: 0, title: 'WWII Frontline: Warzone', line: 'Team Deathmatch in the hamlet.', exitHold: true,
      build: (b, L, rnd) => { base.build(b, L, rnd); L.posts = []; },      // its guns and nests stay as cover; its soldiers are never put out
      objective: () => ({ title: 'Team Deathmatch' }), marks: () => [], update: null, onBegin: null, onBlow: null, intro: null });
    return def;
  };
  /* difficulty is the campaign's: here a hit is a hit for everyone */
  MO.applyDiff = () => { MO.diffK = 1; MO.hurtK = 1; MO.diffTokens = 2; MO.guardT = 0; MO.saveOnce = false; }; MO.applyDiff();

  /* where each side comes in: open ground at its end of the map that you can walk to the crossroads from (worked out once) */
  const SP = [[], []];
  function findSpawns() {
    const Ph = MO.phys, mid = [18, -9.5], zone = [[-46, 46, 52, 72], [-46, 46, -72, -52]];
    for (let t = 0; t < 2; t++) { const z = zone[t];
      for (let x = z[0]; x <= z[1]; x += 4) for (let zz = z[2]; zz <= z[3]; zz += 4) {
        if (!Ph.walkable(x, zz) || Ph.blocked(x, 0, zz, 0.5, 1.8) || Ph.floor(x, 0, zz, 0.2) > 0.3) continue;
        const p = Ph.path(x, zz, mid[0], mid[1]), e = p && p[p.length - 1]; if (!e || Math.hypot(e.x - mid[0], e.z - mid[1]) > 3) continue;
        SP[t].push({ x: x, z: zz }); } }
    if (!SP[0].length) SP[0].push({ x: MO.level.spawn.x, z: MO.level.spawn.z }); if (!SP[1].length) SP[1].push({ x: MO.level.exit.x, z: MO.level.exit.z + 4 });
  }
  /* yours: the place at your end furthest from the nearest of them (of the best three, one at random) */
  function spawnAt(team) {
    const foes = MO.enemies.list.filter((s) => s.alive && s.net);
    const c = SP[team].map((p) => { let d = 60; for (const s of foes) d = Math.min(d, Math.hypot(s.x - p.x, s.z - p.z)); return { p: p, d: d + Math.random() * 6 }; }).sort((a, b) => b.d - a.d);
    const p = c[Math.floor(Math.random() * Math.min(3, c.length))].p;
    return { x: p.x + (Math.random() - 0.5), z: p.z + (Math.random() - 0.5), yaw: Math.atan2(p.x - 18, p.z + 9.5) };
  }

  /* ------------------------------------------------------------------ the room (Firebase's API; the relay behind it) */
  const FIREBASE_CONFIG = { apiKey: 'AIzaSyDZD_Ku8cixteXfwkDYzGv3GKiZFF8sRSM', authDomain: 'rumblekarts.firebaseapp.com', databaseURL: 'https://rumblekarts-default-rtdb.firebaseio.com', projectId: 'rumblekarts',
    storageBucket: 'rumblekarts.firebasestorage.app', messagingSenderId: '910009166464', appId: '1:910009166464:web:cb0f8872c8f06749fc9465' };      // the site's shared project (see the README), as every online game here uses it
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/', BLOCKED = 'Could not reach the game server. A school or work network may be blocking it: try another network.';
  const timeout = (p, ms, msg) => { let t; return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(msg)), ms); })]).finally(() => clearTimeout(t)); };
  const script = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error(BLOCKED)); document.head.appendChild(s); });
  const cleanName = (s) => { s = String(s || '').replace(/[^\p{L}\p{N} _.'-]/gu, '').trim().slice(0, 14); try { if (window.NameFilter && NameFilter.clean) s = NameFilter.clean(s); } catch (e) {} return s; };
  const Net = MP.net = {
    ready: false, uid: null, db: null, offset: 0, room: null, refs: null, j: 0, others: new Map(), sentAt: 0,
    now() { return Date.now() + this.offset; },
    async init() {
      if (this.ready) return;
      if (!window.firebase || !firebase.database) { await script(SDK + 'firebase-app-compat.js'); await script(SDK + 'firebase-auth-compat.js'); await script(SDK + 'firebase-database-compat.js'); }
      if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
      await timeout(((a) => new Promise((r) => { const s = a.onAuthStateChanged(() => { s(); r(); }); }).then(() => a.currentUser || a.signInAnonymously()))(firebase.auth()), 25000, 'Signing in timed out. Check your connection.');
      this.uid = firebase.auth().currentUser.uid;
      this.db = window.NetRelay ? NetRelay.database(firebase.database(), window.RELAY_ROOMS) : firebase.database();
      await new Promise((res) => { setTimeout(res, 3000); this.db.ref('.info/serverTimeOffset').once('value', (s) => { this.offset = s.val() || 0; res(); }); });
      this.db.ref('.info/serverTimeOffset').on('value', (s) => { this.offset = s.val() || 0; });
      this.ready = true;
    },
    live(o) { return !!o && this.now() - o.ts < TV.live; },
    async join(code) {
      const room = PREFIX + '-' + code, ref = this.db.ref('rooms/' + room);
      const snap = await timeout(ref.child('players').once('value'), 10000, BLOCKED); let n = 0, tm = [0, 0], hj = Infinity, hs = 0;
      snap.forEach((c) => { const v = c.val(); if (c.key !== this.uid && v && this.now() - (+v.ts || 0) < TV.live) { n++; if (v.tm === 0 || v.tm === 1) tm[v.tm]++; if ((+v.j || 0) < hj) { hj = +v.j || 0; hs = v.sz | 0; } } });
      if (n) size = clamp(hs || TV.perTeam, 1, TV.perTeam);      // (an empty room: yours, at the size you last chose)
      if (n >= size * 2) throw new Error(T('That room is full. Try another code.'));
      this.room = room; this.code = code; this.others.clear(); this.j = Math.round(this.now()); me.tm = tm[1] < tm[0] ? 1 : 0;
      this.refs = { room: ref, players: ref.child('players'), me: ref.child('players/' + this.uid), round: ref.child('round'), ev: ref.child('ev') };
      const first = { n: me.name, j: this.j, tm: me.tm, sz: size, ts: Math.round(this.now()) }; if (myLook()) first.ck = this.ck = myLook();
      await timeout(this.refs.me.set(first), 10000, BLOCKED);
      this.refs.me.onDisconnect().remove();
      const up = (s) => { if (s.key !== this.uid) onNode(s.key, s.val()); };
      this.refs.players.on('child_added', up); this.refs.players.on('child_changed', up);
      this.refs.players.on('child_removed', (s) => { if (s.key !== this.uid) onGone(s.key); });
      this.refs.round.on('value', (s) => onRound(s.val()));
      const t0 = this.now() - 4000; this.refs.ev.on('child_added', (s) => { const v = s.val(); if (v && v.from !== this.uid && (+v.ts || 0) > t0) onEv(v); });
      try { history.replaceState(null, '', location.pathname + '#' + room); } catch (e) {}
    },
    leave() {
      if (this.refs) { const r = this.refs; try { r.players.off(); r.round.off(); r.ev.off(); r.me.onDisconnect().cancel(); r.me.remove(); } catch (e) {} }
      this.refs = null; this.room = null; this.others.clear();
      try { history.replaceState(null, '', location.pathname); } catch (e) {}
    },
    upd(o) { if (!this.refs) return; o.ts = Math.round(this.now()); this.sentAt = performance.now(); this.refs.me.update(o).catch(() => {}); },
    ev(o) { if (!this.refs) return; o.from = this.uid; o.ts = Math.round(this.now()); const r = this.refs.ev.push(); r.set(o).catch(() => {}); setTimeout(() => r.remove().catch(() => {}), 6000); },
    /* the host: whoever has been in the room longest */
    hostId() { let best = this.uid, bj = this.j; for (const [k, v] of this.others) { if (!this.live(v)) continue; if (v.j < bj || (v.j === bj && k < best)) { best = k; bj = v.j; } } return best; },
    host() { return !!this.refs && this.hostId() === this.uid; },
    setRound(o) { if (this.refs) this.refs.round.set(o).catch(() => {}); }
  };

  /* ------------------------------------------------------------------ you, the others, the match */
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem('ironveil:mp' + k); localStorage.setItem('ironveil:mp' + k, v); } catch (e) {} return null; };
  const me = MP.me = { name: cleanName(store('name')) || 'Para' + Math.floor(100 + Math.random() * 900), tm: 0, k: 0, d: 0, life: 0 };
  let size = clamp(parseInt(store('size'), 10) || TV.perTeam, 1, TV.perTeam);      // players a side: the host's choice, followed by the rest
  const limit = () => (round && +round.lim) || TV.limits[size] || TV.limit;
  let clockT = 0;      // the real clock, seconds (the game's own runs slow under 20 frames a second; these waits must not)
  let round = null, sc = [0, 0], feed = [], respawnT = 0, protectT = 0, lastBy = null, shotSeen = 0, corpses = [], endSent = false, deadBy = '', deadUid = '', sendT = 0, hudKey = '', boardKey = '', introT = 0;
  /* LOOKS (the Locker: looks-mp.js, locker.js): what a player wears travels on his node as `ck`, only when he wears something. Whoever
     draws him needs the looks' own files: index.html fetches them (MO.needLooks) when the first such player arrives.
     A new outfit shows from his next life, his card and emblem at once. Only drawn: never read by hits, scores or movement. */
  const myLook = () => (MO.locker && MO.looks.wire ? MO.looks.wire(MO.locker.wearing()) : '');
  const wears = (o) => { if (!o.ck || !MO.looks || !MO.looks.read) return {}; if (o.wk !== o.ck) { o.wk = o.ck; o.w = MO.looks.read(o.ck); } return o.w; };
  const worn = (uid) => (uid === Net.uid ? (MO.locker ? MO.locker.wearing() : {}) : wears(others.get(uid) || {}));
  const plate = (box, uid, before) => { const p = MO.looks && MO.looks.plate && MO.looks.plate(worn(uid)); if (p) box.insertBefore(p, before || null); };
  MP.newLook = () => { const ck = myLook(); if (Net.refs && ck !== (Net.ck || '')) { Net.ck = ck; Net.upd({ ck: ck || null }); } MP.lk = ''; boardKey = ''; if (MP.state === 'lobby') lobby(); };
  /* in the lobby, one a second: make the figures of the outfits in the room, so none has to be made in the middle of the fight */
  const made = {}; function tailor() { for (const o of others.values()) { const it = Net.live(o) && wears(o).outfit; if (it) for (const k of o.tm === me.tm ? ['f'] : ['s', 'r']) if (!made[k + it.no]) { made[k + it.no] = 1; MO.enemies.dress(k, 100 + it.no); return; } } }
  const others = Net.others;      // uid -> { n, tm, j, ts, k, d, rid, s: the newest state, pup: his soldier here, snaps, lag, sn, life }
  const inMatch = (o) => !!round && o.rid === round.id;
  const teamOf = (uid) => (uid === Net.uid ? me.tm : (others.get(uid) || {}).tm);
  const nameOf = (uid) => (uid === Net.uid ? me.name : (others.get(uid) || {}).n || '?');

  function onNode(uid, v) {
    if (!v || typeof v !== 'object') return;
    const o = others.get(uid) || { snaps: [], lag: NetSmooth.lag(), sn: -1, life: -1, pup: null }; const was = o.tm;
    o.n = cleanName(v.n) || 'Para'; o.j = +v.j || 0; o.tm = v.tm === 1 ? 1 : 0; o.ts = Math.min(+v.ts || 0, Net.now() + 5000); o.k = clamp(v.k | 0, 0, 999); o.d = clamp(v.d | 0, 0, 999); o.rid = v.rid || ''; o.sz = clamp(v.sz | 0, 0, TV.perTeam);
    o.ck = typeof v.ck === 'string' && /^[0-9a-z]{3}$/.test(v.ck) ? v.ck : ''; if (o.ck && MO.needLooks) MO.needLooks();
    if (!others.has(uid)) { others.set(uid, o); if (MP.state === 'match') say(T('{n} joined', { n: o.n })); }
    if (was !== undefined && was !== o.tm && o.pup) dropPup(o);      // (changed sides: he is made again in the other uniform)
    const s = Array.isArray(v.s) && v.s.length >= 13 ? v.s : null;
    if (s && inMatch(o) && o.ts > (o.seen || 0)) { o.seen = o.ts;
      const st = { t: o.ts, x: clamp(+s[0] || 0, -80, 80), y: clamp(+s[1] || 0, -5, 30), z: clamp(+s[2] || 0, -90, 90), h: +s[3] || 0, p: clamp(+s[4] || 0, -1.5, 1.5) };
      const life = s[12] | 0; if (life !== o.life) { o.life = life; o.snaps.length = 0; o.lag.reset(); if (o.pup) dropPup(o); }      // back in at another place: never glide there from where he fell
      o.f = s[5] | 0; o.hp = clamp(+s[6] || 0, 0, 100); o.gun = s[7] | 0;
      if (o.lag.note(st.t, Net.now())) { o.snaps.push(st); if (o.snaps.length > 30) o.snaps.shift(); }
      const sn = s[8] | 0; if (o.sn >= 0 && sn !== o.sn && o.pup && o.pup.alive) shotFx(o, +s[9] || 0, +s[10] || 0, +s[11] || 0); o.sn = sn; }
    if (MP.state === 'lobby') lobby();
  }
  function onGone(uid) { const o = others.get(uid); if (!o) return; if (o.pup) dropPup(o); others.delete(uid); if (MP.state === 'match') say(T('{n} left', { n: o.n })); if (MP.state === 'lobby') lobby(); }
  function onRound(v) {
    const was = round; round = v && typeof v === 'object' && v.id ? { id: String(v.id), st: v.st, t0: +v.t0 || 0, sc: Array.isArray(v.sc) ? [v.sc[0] | 0, v.sc[1] | 0] : [0, 0], lim: clamp(v.lim | 0, 0, 99) } : null;
    if (round && was && was.id === round.id) { sc[0] = Math.max(sc[0], round.sc[0]); sc[1] = Math.max(sc[1], round.sc[1]); } else if (round) sc = round.sc.slice();
    if (round && round.st === 'play' && MP.state === 'lobby' && (!was || was.id !== round.id || was.st !== 'play') && Net.now() - round.t0 < 8000) enter();      // the host has started it: everyone in the lobby goes in
    else if (round && round.st === 'over' && MP.state === 'match') over();
    if (MP.state === 'lobby') lobby();
  }
  function onEv(v) {
    if (MP.state !== 'match' || !round || v.r !== round.id) return; const P = MO.player, from = String(v.from || '');
    if (v.k === 'h') {      // a hit: his screen says his round struck you
      if (v.to !== Net.uid || !P.alive || protectT > 0 || teamOf(from) === me.tm) return;
      const kd = String(v.kd || ''), gun = v.gn === 'rifle' ? 'rifle' : 'smg', head = !!v.hd && kd !== 'melee';
      const d = kd === 'melee' ? (+v.d >= 999 ? TV.melee[1] : TV.melee[0]) : head ? TV.head[gun] : clamp(+v.d || 0, 1, TV.maxHit);
      lastBy = { uid: from, how: kd === 'melee' ? 'melee' : head ? 'head' : gun, t: MO.time }; P.damage(d, +v.x || P.pos.x, +v.z || P.pos.z);
    } else if (v.k === 'k') killed(String(v.v || from), String(v.by || ''), String(v.how || ''), v);
    else if (v.k === 'g') { const late = clamp((Net.now() - (+v.ts || 0)) / 1000, 0, 1.5), n = MO.actions.launch(+v.x || 0, +v.y || 0, +v.z || 0, clamp(+v.vx || 0, -30, 30), clamp(+v.vy || 0, -30, 30), clamp(+v.vz || 0, -30, 30), Math.max(0.3, 3.2 - late), teamOf(from) !== me.tm);
      if (n) n.by = from; }
  }
  /* actions.js asks, as a grenade goes off within reach of you: how hard does it hurt you (times the campaign's)? Yours and theirs do, your side's do not. */
  MP.blast = (n) => { const by = n.by || Net.uid; if (MP.state !== 'match' || protectT > 0) return 0; if (by !== Net.uid && teamOf(by) === me.tm) return 0; lastBy = { uid: by, how: 'grenade', t: MO.time }; return TV.blast; };
  MO.on('nade', (n) => { n.by = Net.uid; if (MP.state === 'match' && round) Net.ev({ k: 'g', r: round.id, x: r2(n.p.x), y: r2(n.p.y), z: r2(n.p.z), vx: r2(n.v.x), vy: r2(n.v.y), vz: r2(n.v.z) }); });

  /* someone went down (you tell the room when it is you; everyone counts it the same way) */
  function killed(v, by, how, w) {
    if (!by || by === v || teamOf(by) === teamOf(v)) by = '';      // his own grenade, or nobody's doing: no score
    if (by) { const t = teamOf(by); if (t === 0 || t === 1) sc[t]++; if (by === Net.uid) { me.k++; if (how === 'head') me.hk++; MO.emit('hit', how === 'head', true); MO.hud.msg(T('You got {n}', { n: nameOf(v) })); } }
    feed.push({ a: by, b: v, how: how, t: MO.time + 6 }); if (feed.length > 4) feed.shift(); hudKey = '';
    const o = others.get(v); if (o && o.pup && o.pup.alive) fall(o, by, how, w);
    if (Net.host() && round && round.st === 'play') Net.refs.round.child('sc').set(sc).catch(() => {});
  }
  MO.on('dead', () => {
    if (MP.state !== 'match') return; const by = lastBy && MO.time - lastBy.t < 6 ? lastBy : null, P = MO.player;
    me.d++; respawnT = TV.respawn; MO.R.hideWeapon = true; deadBy = by && by.uid !== Net.uid ? nameOf(by.uid) : ''; deadUid = deadBy ? by.uid : '';
    const ev = { k: 'k', r: round.id, v: Net.uid, by: by ? by.uid : '', how: by ? by.how : '' }; Net.ev(ev); killed(Net.uid, ev.by, ev.how, ev); send(true);
    MO.audio.play('mission_fail', { vol: 0.5 }); lastBy = null; void P;
  });

  /* ------------------------------------------------------------------ the other players' soldiers */
  const smp = { x: 0, y: 0, z: 0, h: 0, p: 0 }, RH = {};
  /* a Soldier whose mind is another player's: no thinking, only where the room says he is. `this` is the soldier. */
  function puppetUpdate(dt) {
    const o = this.net, RK = MO.enemies.RK, RC = MO.enemies.RC; if (dt < 1e-4) return;
    if (NetSmooth.sample(o.snaps, o.lag.time(Net.now()), smp, ['x', 'y', 'z', 'p'], ['h'])) {
      const vx = (smp.x - this.x) / dt, vz = (smp.z - this.z) / dt, sp = Math.min(9, Math.hypot(vx, vz)); this.vx = vx; this.vz = vz;
      this.x = smp.x; this.y = smp.y; this.z = smp.z; this.speed = MO.damp(this.speed, sp, 10, dt); this.ph += this.speed * dt * 2.3;
      this.h = smp.h + Math.PI; this.pitch = MO.damp(this.pitch, smp.p, 12, dt); }      // (a player's yaw looks down -z, a soldier's heading down +z)
    const f = o.f | 0, run = (f & 8) !== 0; this.fireT = Math.max(0, (this.fireT || 0) - dt);
    this.aim = MO.damp(this.aim, !run && ((f & 4) || this.fireT > 0) ? 1 : 0, 9, dt); this.crouch = MO.damp(this.crouch, f & 3 ? 1 : 0, 9, dt); this.duck = MO.damp(this.duck, f & 2 ? 1 : 0, 6, dt);      // (lying down: as low as the soldier's rig goes, kneeling and ducked)
    this.flinch = Math.max(0, this.flinch - dt * 4); this.svx = this.svz = 0; this.hp = o.hp;
    { const R = this.rx; let n = Math.min(8, Math.ceil(dt / 0.008)); const h = dt / n; while (n-- > 0) for (let i = 0; i < 11; i++) { R[12 + i] += (-RK[i] * R[i] - RC[i] * R[12 + i]) * h; R[i] += R[12 + i] * h; } }      // a hit's jolt settles (as squad.js)
    this.pose(dt, this.speed, 0);
  }
  /* your round, butt or grenade found one of theirs (weapon.js, wounds.js and actions.js call hit() as they do in the campaign):
     show it here, and tell him. He is not dead until his own screen says so. */
  function puppetHit(dmg, head, dx, dz, silent, w) {
    if (!this.alive) return false; w = w || {}; const Wd = MO.wounds, P = MO.player;
    const zone = head ? 'head' : w.kind === 'blast' ? 'blast' : w.zone || 'chest', show = Math.min(dmg, 90);
    if (Wd && !w.fx) Wd.struck(this, show, head, dx, dz, w, zone);
    this.react(zone, dx, dz, show, w); this.flinch = 0.6;
    if (w.kind === 'blast') return false;      // (a blast: every player works out his own, MP.blast)
    Net.ev({ k: 'h', r: round.id, to: this.net.uid, d: Math.min(Math.round(dmg), 999), hd: head ? 1 : 0, gn: w.gun || '', kd: w.kind || '', x: r2(P.pos.x), z: r2(P.pos.z) });
    if (protectT > 0) protectT = 0;
    return false;
  }
  function makePup(uid, o) {
    const foe = o.tm !== me.tm, s0 = o.snaps[o.snaps.length - 1], fit = wears(o).outfit; if (fit) MO.gear.next = 100 + fit.no;
    const s = MO.enemies.actor(foe ? (o.gun === 1 ? 'r' : 's') : 'f', s0.x, s0.z);
    s.net = o; o.uid = uid; s.name = o.n; s.y = s0.y; s.h = s0.h + Math.PI; s.state = 'combat'; s.update = puppetUpdate; s.foe = foe; s.fo = { live: false }; s.hurtT = 0; s.target = null;
    if (foe) { s.hit = puppetHit; MO.enemies.list.push(s); } else MO.squad.list.push(s);
    o.pup = s; return s;
  }
  function unlist(s) { for (const L of [MO.enemies.list, MO.squad.list]) { const i = L.indexOf(s); if (i >= 0) L.splice(i, 1); } }
  /* his soldier goes */
  function dropPup(o) { const s = o.pup; if (!s) return; o.pup = null; unlist(s); if (corpses.indexOf(s) < 0) s.remove(); }      // (one who fell lies there a while: `corpses` takes him away)
  function fall(o, by, how, w) {
    const s = o.pup, kx = by === Net.uid ? MO.player.pos.x : by && others.get(by) && others.get(by).pup ? others.get(by).pup.x : s.x - Math.sin(s.h), kz = by === Net.uid ? MO.player.pos.z : by && others.get(by) && others.get(by).pup ? others.get(by).pup.z : s.z - Math.cos(s.h);
    let dx = s.x - kx, dz = s.z - kz; const l = Math.hypot(dx, dz) || 1, F = MO.TUNE.enemy.fall; dx /= l; dz /= l;
    s.alive = false; s.state = 'dead'; s.deadT = 0; unlist(s); corpses.push(s); if (corpses.length > 6) bury();
    s.kill = { x: s.x - dx * 0.2, y: s.y + (how === 'head' ? 1.6 : 1.2), z: s.z - dz * 0.2, dx: dx, dy: 0, dz: dz, f: how === 'grenade' ? F.blast[0] + F.blast[1] * 0.6 : how === 'melee' ? F.melee : how === 'smg' ? F.base + 26 * F.perDmg : F.base + 85 * F.perDmg,
      kind: how === 'grenade' ? 'blast' : how === 'melee' ? 'melee' : 'shot', head: how === 'head', vx: s.vx || 0, vz: s.vz || 0, zone: how === 'head' ? 'head' : how === 'grenade' ? 'blast' : 'chest', gun: how === 'smg' ? 'smg' : 'rifle', burst: 1 };
    MO.audio.play('enemy_down', { x: s.x, y: 1, z: s.z, vol: 0.9 }); if (s.foe && Math.random() < 0.6) MO.enemies.drop(s.x, s.z);      // (one of theirs may leave ammunition, as in the campaign)
  }
  /* a round he fired: the streak, the report, the flash, and what it struck (worked out here, from where it ended) */
  function shotFx(o, ex, ey, ez) {
    const s = o.pup, A = MO.audio, mx = s.x + Math.sin(s.h) * 0.7, my = s.y + 1.42 - s.crouch * 0.45, mz = s.z + Math.cos(s.h) * 0.7; let dx = ex - mx, dy = ey - my, dz = ez - mz; const l = Math.hypot(dx, dy, dz);
    s.fireT = 1.4; s.flinch = 0.35; if (s.foe) s.rdT = MO.time + 2.6;      // firing puts him on your radar for a moment, as in the campaign
    A.play(o.gun === 1 ? 'shot_rifle' : 'shot', { x: mx, y: my, z: mz, vol: 0.9, pitch: o.gun === 1 ? 1.04 : 0.92 }); MO.fx.light(mx, my, mz, [1, 0.62, 0.3], 7, 14, 0.07);
    if (l < 0.5 || l > 320) return; dx /= l; dy /= l; dz /= l; MO.fx.tracer(mx, my, mz, ex, ey, ez, !s.foe);
    if (MO.phys.ray(ex - dx * 0.6, ey - dy * 0.6, ez - dz * 0.6, dx, dy, dz, 1.2, RH, true)) MO.fx.impact(RH.x, RH.y, RH.z, RH.nx, RH.ny, RH.nz, RH.box ? RH.box.tag : MO.ground.at(RH.x, RH.z).kind);
  }
  function bury() { const c = corpses.shift(); if (c.net && c.net.pup === c) c.net.pup = null; c.remove(); }
  function clearPups() { while (corpses.length) bury(); for (const o of others.values()) { if (o.pup) dropPup(o); o.snaps.length = 0; o.sn = -1; o.life = -1; o.seen = 0; } }

  /* ------------------------------------------------------------------ the match */
  function send(force) {
    const P = MO.player, W = MO.weapon, now = performance.now(); if (!force && now - Net.sentAt < TV.send) return;
    const f = (P.crouchK > 0.5 ? 1 : 0) | (P.proneK > 0.5 ? 2 : 0) | (P.aimK > 0.5 ? 4 : 0) | (P.sprintK > 0.5 ? 8 : 0) | (P.alive ? 16 : 0);
    Net.upd({ rid: round ? round.id : '', k: me.k, d: me.d, s: [r2(P.pos.x), r2(P.pos.y), r2(P.pos.z), r3(P.yaw), r3(P.pitch), f, Math.round(P.hp), W.name.indexOf('THOMPSON') >= 0 ? 0 : 1, (W.shotN || 0) & 0xffff, r2(W.shotX || 0), r2(W.shotY || 0), r2(W.shotZ || 0), me.life] });
  }
  function comeIn() { const P = MO.player; me.life++; P.reset(spawnAt(me.tm)); MO.weapon.reset(); MO.R.hideWeapon = false; protectT = TV.protect; respawnT = 0; lastBy = null; shotSeen = MO.weapon.shotN || 0; MO.input.reset(); UI.mark(); }
  /* into the match the host started (or one already going) */
  function enter() {
    if (MP.state === 'match' || !round) return; if (MO.locker && MO.screen === 'locker') MO.locker.close(); const M = MO.mission, A = MO.audio; MP.state = 'match'; MP.menu = false; endSent = false;
    A.init(); A.setVolume(MO.settings.vol); A.play('ui_click'); $('fade').classList.add('on');
    setTimeout(() => { if (MP.state !== 'match') { $('fade').classList.remove('on'); return; }
      UI.show(''); clearPups(); MO.enemies.clear(); MO.squad.clear(); MO.actions.reset(); me.k = me.d = me.hk = 0; feed.length = 0; hudKey = boardKey = '';
      comeIn(); M.state = 'play'; M.time = 0; MO.R.warm();
      MO.hud.show(true); MO.hud.setMarks([]); MO.hud.objective('', T('Team Deathmatch'), 0, 0, ''); MO.hud.escort(''); MO.input.active = true; MO.input.lock();
      A.pause(false); A.setRain(1); A.setMusic(true); A.setIntensity(0.45); A.play('mission_start', { vol: 0.8 });
      $('i-a').textContent = T('Team Deathmatch'); $('i-b').textContent = T('{a} against {b}. First to {n}.', { a: T(TEAMS[me.tm]), b: T(TEAMS[1 - me.tm]), n: limit() }); const s = $('intro'); s.classList.remove('on'); void s.offsetWidth; s.classList.add('on'); introT = 3.6;
      send(true); $('fade').classList.remove('on'); }, 650);
  }
  /* it is over: the scores, then back to the lobby */
  /* what the earned looks count: a match played to its end against somebody. Kept only for a player who has the Locker. */
  function tally() { if (!MO.locker || !MO.locker.may() || ![...others.values()].some((o) => inMatch(o) && Net.live(o) && o.tm !== me.tm)) return;
    let t; try { t = JSON.parse(localStorage.getItem('ironveil:mptally') || '{}'); } catch (e) {} if (!t || typeof t !== 'object' || Array.isArray(t)) t = {};
    const up = (k, n) => { t[k] = Math.min(1e6, Math.max(0, t[k] | 0) + n); }, won = sc[me.tm] > sc[1 - me.tm]; up('m', 1); up('k', me.k); up('h', me.hk | 0); if (won) { up('w', 1); up(me.tm ? 'b' : 'a', 1); }
    try { localStorage.setItem('ironveil:mptally', JSON.stringify(t)); } catch (e) {} }
  function over() {
    if (MP.state !== 'match') return; tally(); MP.state = 'over'; MP.menu = false; const M = MO.mission; M.state = 'done'; MO.hud.show(false); MO.input.active = false; MO.input.unlock(); $('intro').classList.remove('on');
    const mine = sc[me.tm], theirs = sc[1 - me.tm]; $('mp-oh').textContent = T(mine > theirs ? 'Victory' : mine < theirs ? 'Defeat' : 'Draw');
    $('mp-ol').textContent = T('{a} {x}, {b} {y}', { a: T(TEAMS[0]), x: sc[0], b: T(TEAMS[1]), y: sc[1] }); board($('mp-ob'), true); if (MO.locker) MO.locker.line($('mp-over').querySelector('.card'), () => UI.toTitle());
    MO.audio.play(mine >= theirs ? 'mission_done' : 'mission_fail', { vol: 0.9 }); MO.audio.setIntensity(0); UI.show(''); show('mp-over');
  }
  /* out of the match (the menu's Quit, or after the scores): main.js's toTitle clears the rest and shows the lobby */
  MP.leaveMatch = () => { clearPups(); $('intro').classList.remove('on'); MP.menu = false; respawnT = 0; protectT = 0; MO.player.god = false; $('mp-dead').classList.remove('on'); $('mp-board').classList.remove('on'); if (Net.refs) { MP.state = 'lobby'; Net.upd({ rid: '', s: null }); } else MP.state = 'join'; };

  MP.update = (dt) => {
    const P = MO.player, W = MO.weapon, now = performance.now(), rdt = clockT ? Math.min(1, (now - clockT) / 1000) : dt; clockT = now;
    if (MP.state !== 'match') { if (Net.refs && now - Net.sentAt > TV.idle) Net.upd({ rid: '' }); if (MP.state === 'lobby' && now - (MP.drawn || 0) > 1000) { lobby(); tailor(); } return; }
    // the others: each one in the match has a soldier here once the room has said where he is; yours are posed here, theirs by enemy.js
    for (const [uid, o] of others) { const want = inMatch(o) && Net.live(o) && o.snaps.length > 0 && (o.f & 16);
      if (want && !o.pup) makePup(uid, o); else if (!want && o.pup && o.pup.alive) { if (inMatch(o) && Net.live(o) && !(o.f & 16) && (o.deadT = (o.deadT || 0) + rdt) > 0.6) fall(o, '', '', null); else if (!inMatch(o) || !Net.live(o)) dropPup(o); }
      if (want) o.deadT = 0; if (o.pup && o.pup.alive && !o.pup.foe) o.pup.update(dt); }
    for (const c of corpses) { c.deadT += dt; c.pose(dt, 0, 0); if (!c.pooled && c.rag && (c.rag.asleep || c.rag.t > 3)) { c.pooled = true; MO.wounds && MO.wounds.settle(c); } }
    while (corpses.length && corpses[0].deadT > 25) bury();
    // you: down for a few seconds, then back in at your end; safe for a moment, until you fire
    if (!P.alive) { respawnT -= rdt; if (respawnT <= 0) comeIn(); }
    if (protectT > 0) { protectT -= rdt; if ((W.shotN || 0) !== shotSeen) protectT = 0; } P.god = protectT > 0;
    if (introT > 0) { introT -= dt; if (introT <= 0) $('intro').classList.remove('on'); }
    send(false);
    // the clock and the score; the host ends it
    const left = round ? TV.time - (Net.now() - round.t0) / 1000 : 0;
    if (Net.host() && round && round.st === 'play' && !endSent && (left <= 0 || sc[0] >= limit() || sc[1] >= limit())) { endSent = true; Net.setRound({ id: round.id, st: 'over', t0: round.t0, sc: sc, lim: limit() }); }
    if (def && MO.missions.byId.nightdrop.ambient) { try { MO.missions.byId.nightdrop.ambient(MO.mission, dt, {}); } catch (e) {} }      // the battery still fires at the sky over you
    hud(left);
  };

  /* ------------------------------------------------------------------ what you see: the score, who got whom, the wait to come back, the table */
  let say = (t) => MO.hud.msg(t);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  function hud(left) {
    const P = MO.player, L = Math.max(0, Math.ceil(left)), ck = Math.floor(L / 60) + ':' + String(L % 60).padStart(2, '0'); MO.hud.clock(ck);
    while (feed.length && feed[0].t < MO.time) { feed.shift(); hudKey = ''; }
    const key = sc[0] + ':' + sc[1] + ':' + feed.length + ':' + (feed.length ? feed[feed.length - 1].t : 0) + ':' + me.tm;
    if (key !== hudKey) { hudKey = key; const s = $('mp-score'); s.textContent = '';
      s.appendChild(el('b', 'f', T('You') + ' ' + sc[me.tm])); s.appendChild(el('i', '', String(limit()))); s.appendChild(el('b', 'e', sc[1 - me.tm] + ' ' + T('Them')));
      const fd = $('mp-feed'); fd.textContent = ''; for (const f of feed) { const r = el('div');
        if (f.a) { r.appendChild(el('b', teamOf(f.a) === me.tm ? 'f' : 'e', nameOf(f.a))); r.appendChild(el('i', '', T(f.how === 'head' ? 'headshot' : f.how === 'grenade' ? 'grenade' : f.how === 'melee' ? 'rifle butt' : f.how === 'smg' ? 'Thompson' : 'rifle'))); }
        r.appendChild(el('b', teamOf(f.b) === me.tm ? 'f' : 'e', nameOf(f.b))); if (!f.a) r.appendChild(el('i', '', T('down'))); fd.appendChild(r); } }
    const dead = !P.alive, dk = dead ? Math.max(1, Math.ceil(respawnT)) : 0; if (MP.dk !== dk) { MP.dk = dk; const d = $('mp-dead'); d.classList.toggle('on', dead);
      if (dead) { $('mp-dk').textContent = deadBy ? T('Killed by {n}', { n: deadBy }) : T('You went down'); $('mp-dt').textContent = T('Back in {s}', { s: dk }); d.querySelectorAll('.lk-plate').forEach((e) => e.remove()); if (deadUid) plate(d, deadUid, $('mp-dt')); } }
    const pk = protectT > 0; if (MP.pk !== pk) { MP.pk = pk; $('mp-safe').classList.toggle('on', pk); }
    const on = !!MO.input.status && !MP.menu; if (MP.bon !== on) { MP.bon = on; $('mp-board').classList.toggle('on', on); boardKey = ''; } if (on) board($('mp-bb'), false);
  }
  /* the table: each side's players, kills and deaths (Tab in a match; after the match) */
  function board(box, force) {
    const rows = [{ uid: Net.uid, n: me.name, tm: me.tm, k: me.k, d: me.d, me: true }]; for (const [uid, o] of others) if (inMatch(o) && Net.live(o)) rows.push({ uid: uid, n: o.n, tm: o.tm, k: o.k, d: o.d });
    const key = sc.join() + rows.map((r) => r.uid + r.k + '/' + r.d + r.tm + ((others.get(r.uid) || {}).ck || '')).join() + !!(MO.looks && MO.looks.plate); if (!force && key === boardKey) return; boardKey = key; box.textContent = '';
    for (const t of [me.tm, 1 - me.tm]) { const c = el('div', 'mp-col ' + (t === me.tm ? 'f' : 'e')); c.appendChild(el('h3', '', T(TEAMS[t]) + '  ' + sc[t])); const hd = el('div', 'mp-r hd'); hd.appendChild(el('span', '', T(t === me.tm ? 'Your side' : 'Their side'))); hd.appendChild(el('em', '', T('Kills'))); hd.appendChild(el('em', '', T('Deaths'))); c.appendChild(hd);
      rows.filter((r) => r.tm === t).sort((a, b) => b.k - a.k).forEach((r) => { const d = el('div', 'mp-r' + (r.me ? ' me' : '')); d.appendChild(el('span', '', r.n)); plate(d, r.uid); d.appendChild(el('em', '', String(r.k))); d.appendChild(el('em', '', String(r.d))); c.appendChild(d); });
      box.appendChild(c); }
  }

  /* ------------------------------------------------------------------ the lobby */
  const mine = ['mp-lobby', 'mp-over'];
  function show(id) { mine.forEach((s) => $(s).classList.toggle('on', s === id)); }
  /* main.js tells us which of its screens is up; 'lobby' is ours (it stands where the campaign has its title) */
  MP.screen = (name) => { if (name === 'lobby') { if (MP.state === 'boot') MP.state = 'join'; if (MP.state === 'match' || MP.state === 'over') MP.state = Net.refs ? 'lobby' : 'join'; show('mp-lobby'); lobby(); } else if (name || MP.state !== 'over') show(''); };
  MP.ui = (u) => { UI = u; build(); findSpawns(); };
  const link = () => location.origin + PATH + '#' + Net.room;
  function lobby() {
    MP.drawn = performance.now(); const inRoom = MP.state === 'lobby' && !!Net.refs; $('mp-join').hidden = inRoom; $('mp-room').hidden = !inRoom; if (!inRoom) return;
    const host = Net.hostId(), list = [{ uid: Net.uid, n: me.name, tm: me.tm, j: Net.j, me: true }]; for (const [uid, o] of others) if (Net.live(o)) list.push({ uid: uid, n: o.n, tm: o.tm, j: o.j, in: inMatch(o) && round && round.st === 'play' });
    const isHost = host === Net.uid, ho = others.get(host);
    if (!isHost && ho && ho.sz && ho.sz !== size) size = ho.sz;      // the host's size is the room's
    if (isHost && MP.sent !== size) { MP.sent = size; Net.upd({ sz: size }); }      // (also when the host left and it fell to you)
    const key = list.map((r) => r.uid + r.n + r.tm + (r.in ? 1 : 0) + ((others.get(r.uid) || {}).ck || '')).join() + !!(MO.looks && MO.looks.plate) + host + size + (round ? round.id + round.st : ''); if (key === MP.lk) return; MP.lk = key;
    $('mp-code-l').textContent = Net.code;
    for (let t = 0; t < 2; t++) { const c = $('mp-t' + t); c.textContent = ''; c.className = 'mp-col ' + (t === me.tm ? 'f' : 'e'); c.appendChild(el('h3', '', T(TEAMS[t]) + (t === me.tm ? '  ·  ' + T('your side') : '')));
      const ps = list.filter((r) => r.tm === t).sort((a, b) => a.j - b.j); ps.forEach((r) => { const d = el('div', 'mp-r' + (r.me ? ' me' : '')); d.appendChild(el('span', '', r.n)); plate(d, r.uid); d.appendChild(el('em', '', r.uid === host ? T('Host') : r.in ? T('In the fight') : '')); c.appendChild(d); });
      for (let i = ps.length; i < size; i++) c.appendChild(el('div', 'mp-r open', T('Open'))); }
    const n = [0, 1].map((t) => list.filter((r) => r.tm === t).length), going = !!round && round.st === 'play' && TV.time - (Net.now() - round.t0) / 1000 > 5, over = n[0] > size || n[1] > size;
    $('mp-size-l').textContent = T('{n} against {n}. First to {k}.', { n: size, k: TV.limits[size] || TV.limit });
    for (let i = 1; i <= TV.perTeam; i++) { const b = $('mp-sz' + i); b.hidden = !isHost || going; b.classList.toggle('sel', i === size); }
    $('mp-start').hidden = going || !isHost; $('mp-fight').hidden = !going; $('mp-swap').disabled = n[1 - me.tm] >= size;
    $('mp-wait').textContent = going ? T('A match is going on in this room.') : isHost ? (list.length < 2 ? T('You can start alone to look round the map. Send the link to bring friends in.') : over ? T('A side has too many players for this size: someone must switch, or pick a bigger match.') : T('Everyone here goes in when you start.')) : T('Waiting for {n} to start the match.', { n: nameOf(host) });
    $('mp-start').disabled = over;
  }
  const err = (t) => { $('mp-err').textContent = t || ''; };
  async function join() {
    if (MP.busy) return; const nm = cleanName($('mp-name').value) || me.name, code = String($('mp-code').value || '').toLowerCase().replace(/^mo-/, '').replace(/[^a-z0-9]/g, '').slice(0, 8) || String(Math.floor(1000 + Math.random() * 9000));
    me.name = nm; store('name', nm); MP.busy = true; err(T('Connecting...')); $('mp-go').disabled = true;
    try { MO.audio.init(); MO.audio.setVolume(MO.settings.vol); MO.audio.play('ui_click'); } catch (e) {}
    try { await Net.init(); await Net.join(code); MP.state = 'lobby'; MP.lk = ''; err(''); lobby(); }
    catch (e) { Net.refs = null; Net.room = null; err(e && e.message || String(e)); }
    MP.busy = false; $('mp-go').disabled = false;
  }
  function build() {
    const css = document.createElement('style'); css.textContent = `
#mp-lobby .card,#mp-over .card{width:min(640px,100%)}
.mp-in{font:inherit;font-family:var(--f-ui);font-size:16px;letter-spacing:.08em;color:var(--ink);background:rgba(232,227,214,.07);border:1px solid var(--line);padding:8px 10px;width:min(240px,52vw);text-transform:none}
.mp-in::placeholder{color:rgba(232,227,214,.35)}
#mp-err{min-height:1.4em;color:var(--brass-hot);margin:12px 0 0}
.mp-code{display:flex;align-items:center;flex-wrap:wrap;gap:8px 14px;margin:2px 0 12px;font-family:var(--f-ui);font-size:13px;letter-spacing:.2em;text-transform:uppercase;color:var(--dim)}
.mp-code b{font-family:var(--f-num);font-weight:600;font-size:34px;line-height:1;letter-spacing:.12em;color:var(--brass-hot)}
.mp-code .btn,.mp-size .btn{min-height:34px;padding:0 14px;font-size:12px}
.mp-size{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin:0 0 12px}.mp-size span{flex:1;min-width:150px;font-family:var(--f-ui);font-size:13px;letter-spacing:.16em;text-transform:uppercase;color:var(--dim)}.mp-size .btn{padding:0 12px;letter-spacing:.08em}.mp-size .btn.sel{background:var(--lit);color:#0c0d0e;text-shadow:none}
.mp-teams{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.mp-col{border-top:3px solid var(--faint);padding-top:8px;min-width:0}.mp-col.f{border-top-color:#8fc8ff}.mp-col.e{border-top-color:#ff8a70}
.mp-col h3{font-family:var(--f-ui);font-weight:600;font-size:16px;letter-spacing:.14em;text-transform:uppercase;margin:0 0 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-col.f h3{color:#a9d6ff}.mp-col.e h3{color:#ffab98}
.mp-r{display:flex;align-items:center;gap:10px;min-height:30px;padding:0 8px;margin-top:2px;background:rgba(232,227,214,.06);font-family:var(--f-text);font-weight:600;font-size:16px;letter-spacing:.03em}
.mp-r span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mp-r em{font-style:normal;font-family:var(--f-ui);font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--dim);min-width:52px;text-align:right;font-variant-numeric:tabular-nums}
.mp-r.me{box-shadow:inset 3px 0 0 var(--brass)}.mp-r.open{color:rgba(232,227,214,.3);font-weight:500;background:none;border:1px dashed var(--line)}.mp-r.hd{background:none;min-height:22px}.mp-r.hd span,.mp-r.hd em{font-family:var(--f-ui);font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--dim);font-weight:500}
#mp-wait{margin:14px 0 0}
#mp-oh{margin-bottom:4px}#mp-ol{font-family:var(--f-num);font-size:26px;letter-spacing:.06em;color:var(--ink)}
body.mp .h-alert,body.mp #h-status,body.mp #h-objs{display:none}
#mp-score{position:absolute;left:var(--gl);top:calc(var(--gt) + 30px);display:flex;align-items:baseline;gap:10px;font-family:var(--f-num);font-weight:600;font-size:26px;line-height:1;letter-spacing:.05em;font-variant-numeric:tabular-nums}
#mp-score b{font-weight:600}#mp-score .f,#mp-feed .f{color:#a9d6ff}#mp-score .e,#mp-feed .e{color:#ffab98}#mp-score i{font-style:normal;font-family:var(--f-ui);font-weight:500;font-size:12px;letter-spacing:.14em;color:var(--dim);border:1px solid var(--faint);padding:1px 5px}
body.mp .h-clock{top:calc(var(--gt) + 62px);color:var(--ink);opacity:1}
#mp-feed{position:absolute;right:var(--gr);top:var(--gt);display:flex;flex-direction:column;align-items:flex-end;gap:3px}
#mp-feed div{background:var(--plate);padding:2px 9px;font-family:var(--f-text);font-weight:600;font-size:15px;letter-spacing:.03em;white-space:nowrap;text-shadow:none;animation:mpf .25s ease-out}
#mp-feed i{font-style:normal;font-family:var(--f-ui);font-weight:500;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--dim);margin:0 8px}
@keyframes mpf{from{opacity:0;transform:translateX(10px)}to{opacity:1;transform:none}}
#mp-dead{position:absolute;left:50%;top:34%;transform:translateX(-50%);text-align:center;opacity:0;transition:opacity .3s}#mp-dead.on{opacity:1}
#mp-dead b{display:block;font-family:var(--f-stencil);font-weight:400;font-size:clamp(22px,3.2vw,34px);letter-spacing:.08em;text-transform:uppercase;color:var(--danger)}
#mp-dead span{display:block;margin-top:6px;font-family:var(--f-ui);font-weight:500;font-size:16px;letter-spacing:.2em;text-transform:uppercase}
#mp-safe{position:absolute;left:50%;top:calc(var(--gt) + 64px);transform:translateX(-50%);font-family:var(--f-ui);font-weight:500;font-size:12px;letter-spacing:.24em;text-transform:uppercase;color:#a9d6ff;opacity:0;transition:opacity .2s;white-space:nowrap}#mp-safe.on{opacity:1}
#mp-board{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(620px,86vw);background:var(--solid);border:1px solid var(--line);padding:14px 16px 16px;display:none;text-shadow:none}#mp-board.on{display:block}
body.touch #mp-score{top:calc(var(--gt) + 28px);font-size:21px;gap:8px}body.touch.mp .h-clock{top:calc(var(--gt) + 66px)}body.touch #mp-feed{right:calc(var(--gr) + 104px);top:var(--gt)}body.touch #mp-feed div{font-size:13px}
@media (max-width:560px){.mp-teams{grid-template-columns:1fr}}
@media (max-height:460px){#mp-lobby .card>p{display:none}.mp-size{margin-bottom:6px}.mp-size .btn,.mp-code .btn{min-height:28px}#mp-lobby .card{padding-top:10px;padding-bottom:10px}#mp-lobby .t-btns .btn{min-height:36px}#mp-lobby .card h2{font-size:26px;margin-bottom:6px}.mp-code{margin-bottom:8px}.mp-code b{font-size:26px}.mp-r{min-height:24px;font-size:14px}#mp-wait{margin-top:8px}#mp-lobby .t-btns,#mp-over .t-btns{margin-top:10px}#mp-lobby .row{padding:6px 0}}
@media (prefers-reduced-motion:reduce){#mp-feed div{animation:none}}`;
    document.head.appendChild(css); document.body.classList.add('mp');
    const app = $('app'), h = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; };
    app.insertBefore(h(`<div class="screen card-wrap" id="mp-lobby"><div class="card">
      <h2>WWII Frontline: Warzone</h2><p>Team Deathmatch in the hamlet, from one against one to four against four. A preview: play it with friends.</p>
      <div id="mp-join">
        <label class="row"><span>Your name</span><input class="mp-in" id="mp-name" maxlength="14" autocomplete="off" spellcheck="false" data-noi18n></label>
        <label class="row"><span>Room code</span><input class="mp-in" id="mp-code" maxlength="11" autocomplete="off" spellcheck="false" placeholder="Blank for a new room"></label>
        <p id="mp-err" aria-live="polite" data-noi18n></p>
        <div class="t-btns"><button class="btn go" id="mp-go">Enter the room</button><button class="btn" id="mp-set1">Settings</button><button class="btn" id="mp-ctl1">Controls</button><a class="btn" href="/e63334287a3deaa3/">Back</a></div>
      </div>
      <div id="mp-room" hidden>
        <div class="mp-code"><span>Room</span><b id="mp-code-l" data-noi18n></b><button class="btn" id="mp-copy">Copy invite link</button></div>
        <div class="mp-size"><span id="mp-size-l" data-noi18n></span><button class="btn" id="mp-sz1" data-noi18n>1v1</button><button class="btn" id="mp-sz2" data-noi18n>2v2</button><button class="btn" id="mp-sz3" data-noi18n>3v3</button><button class="btn" id="mp-sz4" data-noi18n>4v4</button></div>
        <div class="mp-teams" data-noi18n><div id="mp-t0"></div><div id="mp-t1"></div></div>
        <p id="mp-wait" aria-live="polite" data-noi18n></p>
        <div class="t-btns"><button class="btn go" id="mp-start">Start the match</button><button class="btn go" id="mp-fight" hidden>Join the fight</button><button class="btn" id="mp-swap">Switch sides</button><button class="btn" id="mp-set2">Settings</button><button class="btn" id="mp-ctl2">Controls</button><button class="btn" id="mp-leave">Leave</button></div>
      </div></div></div>`), $('boot'));
    app.insertBefore(h(`<div class="screen card-wrap" id="mp-over"><div class="card">
      <h2 id="mp-oh" data-noi18n></h2><p id="mp-ol" data-noi18n></p><div class="mp-teams" id="mp-ob" data-noi18n></div>
      <div class="t-btns"><button class="btn go" id="mp-back">Back to the room</button></div></div></div>`), $('boot'));
    const hud = $('hud'); ['<div id="mp-score"></div>', '<div id="mp-feed" aria-live="polite"></div>', '<div id="mp-dead"><b id="mp-dk"></b><span id="mp-dt"></span></div>', '<div id="mp-safe"></div>', '<div id="mp-board"><div class="mp-teams" id="mp-bb"></div></div>'].forEach((x) => { const e = h(x); e.setAttribute('data-noi18n', ''); hud.appendChild(e); });
    $('mp-safe').textContent = T('Protected'); $('mp-name').value = me.name;
    const m = /^#mo-([a-z0-9]{3,8})$/i.exec(location.hash); if (m) { $('mp-code').value = m[1].toLowerCase(); $('mp-go').textContent = 'Join the room'; }
    const on = (id, fn) => $(id).addEventListener('click', fn), click = () => { if (MO.audio.ready) MO.audio.play('ui_click'); };
    on('mp-go', join); $('mp-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') join(); }); $('mp-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') join(); });
    ['mp-set1', 'mp-set2'].forEach((id) => on(id, () => $('b-settings').click())); ['mp-ctl1', 'mp-ctl2'].forEach((id) => on(id, () => $('b-controls').click()));
    on('mp-leave', () => { click(); Net.leave(); round = null; MP.state = 'join'; lobby(); });
    for (let i = 1; i <= TV.perTeam; i++) on('mp-sz' + i, () => { if (!Net.host() || size === i) return; click(); size = i; store('size', String(i)); MP.lk = ''; lobby(); });
    on('mp-swap', () => { click(); me.tm = 1 - me.tm; Net.upd({ tm: me.tm }); MP.lk = ''; lobby(); });
    on('mp-copy', () => { const b = $('mp-copy'), done = (ok) => { b.textContent = T(ok ? 'Copied' : 'Copy failed'); setTimeout(() => { b.textContent = T('Copy invite link'); }, 1600); };
      try { navigator.clipboard.writeText(link()).then(() => done(true), () => done(false)); } catch (e) { done(false); } });
    on('mp-start', () => { if (!Net.host()) return; for (const o of others.values()) o.rid = ''; Net.setRound({ id: Math.random().toString(36).slice(2, 8), st: 'play', t0: Math.round(Net.now()), sc: [0, 0], lim: TV.limits[size] || TV.limit }); });
    on('mp-fight', () => { if (round && round.st === 'play') enter(); });
    on('mp-back', () => { click(); UI.toTitle(); });
    addEventListener('pagehide', () => { try { if (Net.refs) Net.refs.me.remove(); } catch (e) {} });
    if (window.BackRoomLang && BackRoomLang.apply) { BackRoomLang.apply($('mp-lobby')); BackRoomLang.apply($('mp-over')); }
  }
  /* the Locker's button, before Settings, on both faces of the lobby (locker.js calls this when it is allowed, and when it no longer is) */
  let lkB = null; MP.lockerBtn = (may, fn) => { if (!lkB && may) lkB = ['mp-set1', 'mp-set2'].map((id, i) => { const b = el('button', 'btn', T('Locker')); b.id = 'mp-lk' + (i + 1); b.setAttribute('data-noi18n', ''); b.addEventListener('click', fn); $(id).before(b); return b; }); if (lkB) lkB.forEach((b) => { b.hidden = !may; }); };
  // for the tests
  MP._ = { others: others, sc: () => sc, round: () => round, corpses: corpses, SP: SP, enter: enter, TV: TV, onEv: onEv, dbg: () => ({ protectT: protectT, respawnT: respawnT, lastBy: lastBy }) };
})();
