/*
 * Starving Trials: one match. Who is in it, the countdown on the starting stones, the closing fog wall, picking things up,
 * deaths and the winner. Solo and online use the same code: online, the "host" (whoever has been in the room longest)
 * runs the bots and animals and settles who picked up what, and everything else is each player's own browser
 * simulating their own character (see net.js).
 */
(function () {
  'use strict';
  const HK = window.HK, T = HK.TUNING, W = HK.World, Items = HK.Items, C = HK.Combat, clamp = HK.clamp, lerp = HK.lerp;
  const M = HK.Match = { phase: 'menu', mode: 'solo', isHost: true, seed: 1, t0: 0, chars: [], animals: [], me: null, toxic: {}, zones: [], winner: null, stop: 0, net: null, spec: null, id: 0, log: [], mine: null, endAt: 0 };
  const index = new Map();
  M.BOT_NAMES = ['Ashby', 'Bram', 'Corin', 'Dell', 'Esme', 'Fenn', 'Garrick', 'Hollis', 'Ivo', 'Juno', 'Kestrel', 'Lark', 'Moss', 'Nettle', 'Orin', 'Piper', 'Quill', 'Rook', 'Sable', 'Tamsin', 'Wren', 'Yarrow'];
  // the build that goes with a name that leans one way (Body.look's L.body: 0 broad, 1 slight); the rest are as the seed has it
  M.BUILD_OF = { Bram: 0, Corin: 0, Fenn: 0, Garrick: 0, Hollis: 0, Ivo: 0, Orin: 0, Rook: 0, Esme: 1, Juno: 1, Lark: 1, Piper: 1, Sable: 1, Tamsin: 1, Wren: 1 };
  M.COLORS = [0xb8443a, 0x3a78b8, 0x3f9a55, 0xd0a23a, 0x8a4fb0, 0xd06a2e, 0x2f9a9a, 0xc2557f, 0x7a8a2e, 0x5a5fc8, 0x9a6a3a, 0xcfcfc8];
  M.byId = id => index.get(id) || null;
  M.time = () => (HK.now() - M.t0) / 1000;
  M.reindex = function () { index.clear(); for (const c of M.chars) index.set(c.id, c); for (const a of M.animals) index.set(a.id, a); };

  function buildZones(seed) {
    const r = HK.rng(seed + 5), out = [];
    let cx = 0, cz = 0, rad = W.PLAY_R;
    for (const st of T.ZONE) {
      const nr = st[2];
      let nx = cx, nz = cz;
      if (nr < rad - 0.5) { const a = r() * 6.283, d = Math.sqrt(r()) * (rad - nr) * 0.8; nx = cx + Math.cos(a) * d; nz = cz + Math.sin(a) * d; }
      out.push({ i: out.length, t0: st[0], t1: st[1], x0: cx, z0: cz, r0: rad, x1: nx, z1: nz, r1: nr });
      cx = nx; cz = nz; rad = nr;
    }
    return out;
  }
  // the fog wall at t seconds into play: where it is now, and where it is heading
  M.zoneAt = function (t) {
    const z = M.zones;
    if (!z.length) return { x: 0, z: 0, r: W.PLAY_R, idx: 0, shrinking: false, nextIn: 0, nx: 0, nz: 0, nr: W.PLAY_R };
    let i = z.length - 1;
    for (let k = 0; k < z.length; k++) if (t < z[k].t1) { i = k; break; }
    const s = z[i], k = clamp((t - s.t0) / Math.max(1e-3, s.t1 - s.t0), 0, 1), moving = s.r1 < s.r0 - 0.5;
    let nextIn = 0, nx = s.x1, nz = s.z1, nr = s.r1;
    if (!moving) for (let j = i + 1; j < z.length; j++) if (z[j].r1 < z[j].r0 - 0.5) { nextIn = z[j].t0 - t; nx = z[j].x1; nz = z[j].z1; nr = z[j].r1; break; }
    return { x: lerp(s.x0, s.x1, k), z: lerp(s.z0, s.z1, k), r: lerp(s.r0, s.r1, k), idx: s.i, shrinking: moving && t >= s.t0, nextIn, nx, nz, nr };
  };

  // Each match its own: what kind of contender each bot is, and which side of the forest is the wild one. Worked out from
  // the seed, the same on every page, when the page that runs the match knows about it (nw; online it says so in the match
  // state, net.js: an older host plays neither, and then nothing is said about them).
  //   kinds  lurker: waits in bushes; hunter: after people by day, keeps to itself by night; keeper: makes for every supply crate
  //          and stays by it; wader: keeps to the water. What each does is in ai.js (KIND), what is said of it in ui.js.
  //   wild   an angle (atan2(x, z)): most dangers break out on that side of the ring the fog is closing to, and the
  //          supply crates land there (arena.js: choose). The other side is quieter, and poorer.
  M.KINDS = ['lurker', 'hunter', 'keeper', 'wader'];
  function ownWays(o) {
    const r = HK.rng(o.seed + 331), bots = o.roster.filter(p => p.bot).map(p => p.id).sort((a, b) => (a < b ? -1 : 1));
    M.wild = o.nw ? Math.floor(r() * 8) * Math.PI / 4 : null;
    M.kindOf = {};
    if (!o.nw) return;
    for (let i = bots.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = bots[i]; bots[i] = bots[j]; bots[j] = t; }
    bots.forEach((id, i) => { M.kindOf[id] = M.KINDS[i % 4]; });
  }
  // kinds met so far, kept while the page is open: seen from close by, or after they have struck you or you them
  M.met = {};
  M.meet = function (c) {
    const k = M.kindOf && M.kindOf[c.id];
    if (!k || M.met[k]) return;
    M.met[k] = true;
    HK.emit('met', k, c);
  };
  // Few left: the fog hurries. From this moment (seconds into play) it stands still for no more than HURRY[0] seconds at a
  // time and closes HURRY[1] times as fast; where it is heading stays the same. Only the host says so, once, a few
  // seconds ahead (in the match state online, "hu": net.js), and every page works the rest out from that one number.
  const HURRY = [12, 1.8];
  M.hurry = function (at) {
    if (M.hurryAt != null || !(at > 0) || !M.zones.length) return;
    const now = M.zoneAt(at), out = [];
    M.hurryAt = at;
    let end = null;
    for (const z of M.zones) {
      if (z.t1 <= at) { out.push(z); continue; }
      const moves = z.r1 < z.r0 - 0.5, cut = z.t0 <= at, t0 = end == null ? (cut ? at : z.t0) : end, left = z.t1 - Math.max(z.t0, at), len = moves ? left / HURRY[1] : Math.min(left, HURRY[0]);
      if (cut) { out.push(Object.assign({}, z, { t1: at, x1: now.x, z1: now.z, r1: now.r })); out.push(Object.assign({}, z, { t0: at, x0: now.x, z0: now.z, r0: now.r, t1: at + len })); }
      else out.push(Object.assign({}, z, { t0, t1: t0 + len }));
      end = t0 + len;
    }
    M.zones = out;
    if (M.phase === 'play') HK.emit('hurry');
  };

  // o: { seed, roster: [{ id, name, color, bot, owned, local, skill }], t0 (ms, when play begins), isHost, mode, animals }
  M.start = function (o) {
    M.seed = o.seed; M.mode = o.mode || 'solo'; M.isHost = o.isHost !== false; M.t0 = o.t0; M.id = o.id || (M.id + 1);
    M.winner = null; M.spec = null; M.stop = 0; M.endT = 0;
    // for the end screen: who went out when and how (from the deaths every browser hears about, so it reads the same
    // online), and the local player's own tally
    M.log = []; M.endAt = 0; M.mine = { hits: 0, blocks: 0, parries: 0, dist: 0, ate: 0, got: {} }; M.placed = null; HK.Goals.start();
    // which three forage foods are bad this time: two deadly, one that makes you sick
    const r = HK.rng(o.seed + 17), f = HK.FORAGE.slice();
    for (let i = f.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = f[i]; f[i] = f[j]; f[j] = t; }
    M.toxic = {}; M.toxic[f[0]] = 2; M.toxic[f[1]] = 2; M.toxic[f[2]] = 1;
    M.zones = buildZones(o.seed); M.hurryAt = null;
    ownWays(o); M.crows = !!o.cr;
    M.level = HK.LEVELS[o.level] ? o.level : HK.levelOf(o.roster.filter(p => p.bot).map(p => p.skill));
    Items.genLoot(o.seed);
    HK.FX.clear(); C.arrows.length = 0;
    HK.Arena.reset(o.seed, !!o.cr);
    // who stands on which starting stone: shuffled the same way for everyone
    const order = W.marks.map((m, i) => i), rs = HK.rng(o.seed + 3);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rs() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
    M.chars.length = 0; M.me = null;
    HK.Body.clear(HK.Game.scene);
    HK.Fauna.clear(HK.Game.scene);
    o.roster.forEach((p, i) => {
      const c = new HK.Char(p.id, { name: p.name, color: p.color, bot: p.bot, owned: p.owned, local: p.local, look: p.look });
      if (p.bot && M.kindOf[p.id]) HK.Body.sign(c.look, M.kindOf[p.id]);
      if (HK.Locker) HK.Locker.dress(c, p);          // (locker.js: only how they look)
      const m = W.marks[order[i % order.length]];
      c.reset(m.x, m.y, m.z, m.yaw);
      c.frozen = true; c.inp.yaw = m.yaw; c.slot = i;
      if (p.bot && p.owned) HK.AI.initBot(c, p.skill);
      c.title = p.look && p.look.title || '';
      if (p.local) M.me = c;
      M.chars.push(c);
    });
    M.animals.length = 0;
    if (M.isHost) HK.AI.spawnAnimals(o.seed);
    M.reindex();
    M.phase = 'count';
    HK.emit('matchStart');
  };
  M.addAnimal = function (a) { M.animals.push(a); index.set(a.id, a); return a; };
  M.addAnimalGhost = function (id, kind) {
    const a = HK.AI.makeAnimal(id, kind, 0, 0, false);
    M.animals.push(a); index.set(id, a);
    return a;
  };

  // ------------------------------------------------------------------ items
  M.dropItem = function (o) {
    o.id = Items.newId(); o.mine = true;
    const it = Items.spawn(o);
    if (o.fly) it.fly = 1;
    if (M.net) M.net.itemEvent('dr', it);
    return it;
  };
  HK.on('itemRest', it => { if (M.net) M.net.itemEvent('rs', it); });
  // on the browser that simulates c: put the thing in their pack (what won't fit goes back on the ground)
  // (at: where it lay and how, [x, y, z, qx, qy, qz, qw], for the hand to reach to and for it to be drawn there until the
  // hand gets to it; armed: something was already in the right hand, so the left reaches; inHand: it went into the right)
  M.take = function (c, type, n, at) {
    const armed = !!c.item, before = c.item, left = c.give(type, n), d = HK.ITEMS[type], inHand = c.item === type && before !== type;
    if (left > 0) c.dropStack({ type, n: left }, 1.4);
    if (left < n) {
      if (c.act.type === 'idle') C.setAct(c, 'pickup', { dur: 0.26, at, armed, got: type, inHand });
      if (c.isLocal && M.mine && M.phase === 'play') M.mine.got[type] = 1;
      if (c.isLocal) { HK.emit('sfx', 'pick'); HK.emit('msg', HK.t('Picked up {what}.', { what: d.kind === 'ammo' ? HK.t(n > 1 ? '{n} arrows' : '1 arrow', { n }) : HK.t(d.name).toLowerCase() })); }
    } else if (c.isLocal) HK.emit('msg', d.kind === 'pack' ? HK.t('You already carry a backpack.') : HK.t(HK.isTouch ? 'No room for the {item}. Drop something first.' : 'No room for the {item}. Drop something first (Q).', { item: HK.t(d.name).toLowerCase() }));
  };
  const lying = it => [it.pos.x, it.pos.y, it.pos.z, it.quat.x, it.quat.y, it.quat.z, it.quat.w];
  M.lying = lying;
  // someone else took it (simulated in another browser): kept for a moment, for the pickup their next update starts
  // (net.js) to reach to where it lay
  M.seenTake = function (c, type, at) { if (c && at) c.pickNet = { at, got: type, armed: !!c.item, T: HK.now() }; };
  // host or solo: hand a loose item to c if it is still there
  M.grant = function (c, id) {
    const it = Items.get(id);
    if (!it || !c || !c.alive) return false;
    const at = lying(it);
    Items.remove(id);
    if (M.net) M.net.event(['gr', id, c.id, it.type, it.n]);
    if (c.owned) M.take(c, it.type, it.n, at); else M.seenTake(c, it.type, at);
    return true;
  };
  M.tryPickup = function (c, it) {
    if (!it || !Items.get(it.id)) return;
    if (M.net && !M.isHost) { if (!it.asked || HK.now() - it.asked > 800) { it.asked = HK.now(); M.net.event(['pk', it.id, c.id]); } return; }
    M.grant(c, it.id);
  };
  // what E would do for the local player right now
  const _eye = new THREE.Vector3(), _dir = new THREE.Vector3();
  M.target = function (c, eye, dir) {
    if (!c || !c.alive || c.sleeping || c.frozen) return null;
    if (!c.climb) {
      const it = Items.pickTarget(c.pos, eye || _eye.copy(c.eye), dir || _dir.set(Math.sin(c.yaw), 0, Math.cos(c.yaw)), 2.3);
      if (it) return { kind: 'item', it, text: HK.t('Pick up {item}', { item: HK.t(HK.ITEMS[it.type].name).toLowerCase() + (it.n > 1 ? ' ×' + it.n : '') }) };
      const t = c.climbTarget();
      if (t) return { kind: 'climb', tree: t, text: HK.t(Math.abs(c.pos.y - t.perchY) < 0.2 ? 'Climb down' : 'Climb the tree') };
    }
    return null;
  };
  M.interact = function (c, tg) {
    if (!tg) return;
    if (tg.kind === 'item') M.tryPickup(c, tg.it);
    else if (tg.kind === 'climb') {
      // (with no breath left they would slide straight back down: say so instead. Down is no effort)
      if (c.isLocal && c.stamina < 8 && c.pos.y < tg.tree.perchY - 0.5) { HK.emit('msg', HK.t('You are too out of breath to climb. Rest a moment.')); HK.emit('nostam'); }
      else c.startClimb(tg.tree);
    }
  };

  // ------------------------------------------------------------------ fighting plumbing (routes to the network online)
  M.sendClaim = function (cl) { if (M.net) M.net.event(['hit', cl]); };
  // (a hit that leaves a wound adds where it went in: its part, the spot and the way the blow was going in that part's
  // frame, and what made it; rig.js's woundAt and woundKind)
  M.sendResult = function (cl, out, tgt) { if (M.net) M.net.event(['res', cl.aid, cl.seq, cl.tid, out, HK.r2(cl.px), HK.r2(cl.py), HK.r2(cl.pz), HK.r2(cl.dx || 0), HK.r2(cl.dy || 0), HK.r2(cl.dz || 0), cl.kind === 'arrow' ? 1 : 0].concat(out === 'hit' && cl.wr ? cl.wr : [])); void tgt; };
  M.netEvent = function (ev) { if (M.net) M.net.event(ev); };
  M.hitstop = function (s) { M.stop = Math.max(M.stop, s); };

  // ------------------------------------------------------------------ deaths and the winner
  // how each death reads in the feed: whole sentences, so a translation (js/es.js) can put the words in its own order
  const HOW = { poison: '{name} ate something poisonous', hunger: '{name} ran out of food', fog: '{name} was lost to the fog', fall: '{name} fell from a height', drown: '{name} drowned', flooded: '{name} was pulled under by the flood',
    bolt: '{name} was struck by lightning', vent: '{name} stood on a steam vent', fire: '{name} was caught by the wildfire', flock: '{name} was chased down by crows',
    tree: '{name} was caught by a falling tree', crate: '{name} stood under a supply crate', herd: '{name} was run down by the herd',
    whirl: '{name} was swept away by the whirlpool' };
  // the same to the one it happened to (their own end screen and list; everyone else reads their name). THEIRS: felled by you
  const YOU = { poison: 'You ate something poisonous', hunger: 'You ran out of food', fog: 'You were lost to the fog', fall: 'You fell from a height', drown: 'You drowned', flooded: 'You were pulled under by the flood',
    bolt: 'You were struck by lightning', vent: 'You stood on a steam vent', fire: 'You were caught by the wildfire', flock: 'You were chased down by crows', tree: 'You were caught by a falling tree',
    crate: 'You stood under a supply crate', herd: 'You were run down by the herd', whirl: 'You were swept away by the whirlpool' };
  const BY = { knife: 1, sword: 1, axe: 1, spear: 1, bow: 1, fist: 1 };
  const ARENA = { bolt: 1, vent: 1, fire: 1, flock: 1, tree: 1, crate: 1, herd: 1, whirl: 1, flooded: 1 };
  M.onDeath = function (c, by, w, kind) {
    M.announceDeath(c.id, by, w, kind);
    if (M.net) M.net.event(['die', c.id, by, w, kind]);
  };
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  M.announceDeath = function (id, by, w, kind) {
    const c = M.byId(id), k = by != null ? M.byId(by) : null;
    if (!own(HOW, kind)) kind = '';
    if (!own(BY, w)) w = '';
    if (!c) return;
    if (!c.owned && c.alive) { c.alive = false; c.deadT = 0; c.lieSide = 1; C.setAct(c, 'dead', {}); }
    let text;
    // (someone who wounded them just before the arena finished the job still gets the kill)
    // (say() words it in whichever language is chosen at the time, so the end screen can be re-worded after a switch)
    const L = HK.t, name = c.name, killer = k && k.name, beast = k && k.kind, mine = c.isLocal, my = k && k.isLocal, how = () => mine ? L(YOU[kind] || 'You died') : L(HOW[kind] || '{name} died', { name });
    let say;
    if (k && k.isChar && k !== c && ARENA[kind]) { k.kills++; say = () => my ? L('{line}, with you close behind', { line: how() }) : L('{line}, with {killer} close behind', { line: how(), killer }); }
    else if (k && k.isChar && k !== c) { k.kills++; say = () => { const what = w === 'fist' ? 'fists' : w; return my ? L(BY[w] ? '{name} fell to your ' + what : 'You felled {name}', { name }) : L((mine ? 'You' : '{name}') + ' fell to {killer}' + (BY[w] ? '’s ' + what : ''), { name, killer }); }; }
    else if (k && k.isAnimal) say = () => L((mine ? 'You were' : '{name} was') + ' killed by a ' + beast, { name });
    else say = how;
    text = say();
    const left = M.aliveCount();
    if (!M.log.some(e => e.id === c.id)) M.log.push({ id: c.id, name: c.name, color: c.color, place: left + 1, t: Math.max(0, M.time()), say });
    HK.emit('feed', text, left);
    HK.emit('bell', left);
    if (c.isLocal && k && k.isChar) M.meet(k);
    if (c.isLocal) { M.place(left + 1); M.spec = k && k.isChar && k.alive ? k.id : null; HK.emit('died', text, left + 1, say); }
    if (k && k.isLocal && k !== c) HK.emit('kill', c.name);
    M.checkWin();
  };
  // the local player's tally: blows that landed, blows they stopped, meals
  HK.on('hitmark', () => { if (M.mine && M.phase === 'play') M.mine.hits++; });
  HK.on('combat', what => { if (!M.mine || M.phase !== 'play') return; if (what === 'block') M.mine.blocks++; else if (what === 'parry') M.mine.parries++; });
  HK.on('ate', () => { if (M.mine) M.mine.ate++; });
  M.aliveCount = function () { let n = 0; for (const c of M.chars) if (c.alive && c.present) n++; return n; };
  M.checkWin = function () {
    if (M.phase !== 'play' || !M.isHost) return;
    const alive = M.chars.filter(c => c.alive && c.present);
    if (alive.length <= 1 && M.chars.length > 1) M.finish(alive[0] ? alive[0].id : null);
  };
  // the local player is out of it, or has won it: into their record (core.js), once a match
  // (took part: a blow landed or stopped, or some way walked and awake for more of the match than not)
  M.tookPart = () => { const s = M.mine, t = Math.max(1, M.time()); return !!s && (s.hits > 0 || s.blocks > 0 || s.parries > 0 || (s.dist > 250 && (s.slept || 0) < t * 0.5)); };
  M.place = p => { if (!M.placed) { M.placed = { p, best: HK.recordPlace(p, M.chars.length, M.tookPart()) }; HK.Goals.over(p); } };
  M.finish = function (winnerId) {
    if (M.phase === 'end') return;
    M.phase = 'end'; M.winner = winnerId; M.endT = HK.now(); M.endAt = Math.max(0, M.time());
    const w = M.byId(winnerId);
    if (w && w.isLocal) M.place(1);
    HK.emit('matchEnd', w, w && w.isLocal);
    if (M.net && M.isHost) M.net.matchState();
  };

  // Staying in one place gives you away. A person who has not been more than STAY metres from where they were for the
  // level's "call" seconds (HK.LEVELS; asleep it counts half) has crows calling over them, and the nearest few bots free to
  // go come and look. They are told twenty seconds before, and only when there is somebody who could come, and not where the
  // fog will be next, since nobody comes there. Ten metres on, it starts again: hiding is fine, for as long as you move
  // from place to place. So does a fight: any blow between them and another contender, landed or stopped (C.fought in
  // combat.js), an animal's bite, or a bot that has set about them.
  // Only the host counts, for everybody: it alone knows what the bots are at. A guest is told by it ("cw", net.js), and
  // only a guest whose page can say the warning (c.crowOK) has anybody sent.
  // c.called: the bots on their way. c.freed: until when each of them needn't leave this person be (ai.js: letBe), which
  // lasts twenty seconds past the call and past each blow, or the first blow would send them home again.
  const STAY = 10, FREED = 20000;
  M.crowsOver = c => { HK.Sfx.play('caw'); HK.emit('msg', HK.t('Crows are gathering over you. Move on, or someone will come.'), 'bad', 7); };
  const canGo = (b, c) => b.isBot && b.alive && b.present && b.ai && b.hp > 45 && !b.sleeping && !b.climb && !b.onPlat && !/^(hide|tree|perch|down|flee)$/.test(b.ai.state) &&
    (b.ai.state !== 'fight' || b.ai.target === c) && b.belt.some(q => q && HK.ITEMS[q.type].kind === 'weapon' && HK.ITEMS[q.type].rank >= 2);
  function crows(chars) {
    const [at, few] = HK.LEVELS[M.level].call, now = HK.now(), zn = M.zone;
    for (const c of chars) if (!c.isBot) {
      const s = c.stay;
      if (!M.isHost || !c.alive || !c.present || !(c.isLocal || c.crowOK)) { c.stay = c.called = c.freed = null; continue; }
      const blow = now - c.foughtT < 6000, on = blow || chars.some(b => b.isBot && b.alive && b.present && b.ai && b.ai.state === 'fight' && b.ai.target === c);
      if (c.freed) for (const id in c.freed) if (blow && now < c.freed[id]) c.freed[id] = Math.max(c.freed[id], c.foughtT + FREED);
      if (!s || on || Math.hypot(c.pos.x - s.x, c.pos.z - s.z) > STAY) { c.stay = { x: c.pos.x, z: c.pos.z, t: 0, told: false }; c.called = null; continue; }
      s.t += c.sleeping ? 0.25 : 0.5;
      if (s.t < at - 20 || (s.told && s.t < at)) continue;
      // (nobody follows a call to where the fog is about to be: ai.js. The warning waits until the place is one they come to)
      if (Math.hypot(c.pos.x - zn.nx, c.pos.z - zn.nz) >= zn.nr) { s.t = at - 20; s.told = false; c.called = null; continue; }
      const free = !s.told || !c.called || M.stepN % 480 === 15 ? chars.filter(b => canGo(b, c)) : null;
      if (!s.told) {
        // (nobody to send: no crows, and no warning, until there is somebody; and then the twenty seconds from there)
        if (!free.length) { s.t = at - 20; continue; }
        s.told = true;
        if (c.isLocal) M.crowsOver(); else M.netEvent(['cw', c.id]);
        continue;
      }
      if (free) c.called = free.sort((p, q) => Math.hypot(p.pos.x - c.pos.x, p.pos.z - c.pos.z) - Math.hypot(q.pos.x - c.pos.x, q.pos.z - c.pos.z)).slice(0, few).map(b => b.id);
      for (const id of c.called) (c.freed || (c.freed = {}))[id] = now + FREED;
    }
  }

  // ------------------------------------------------------------------ one simulation step
  const _n = new THREE.Vector3();
  M.step = function (dt) {
    const t = M.time(), chars = M.chars, animals = M.animals;
    M.stepN = (M.stepN | 0) + 1;
    if (M.phase === 'count' && t >= 0) {
      M.phase = 'play';
      for (const c of chars) c.frozen = false;
      HK.emit('go');
    }
    for (let i = 0; i < chars.length; i++) chars[i].ppos.copy(chars[i].pos);
    for (let i = 0; i < animals.length; i++) { const a = animals[i]; (a.ppos || (a.ppos = a.pos.clone())).copy(a.pos); }
    const playing = M.phase === 'play' || M.phase === 'end';
    const zone = M.zone = M.zoneAt(Math.max(0, t));
    // brains
    if (playing) {
      for (let i = 0; i < chars.length; i++) { const c = chars[i]; if (c.owned && c.isBot && c.alive) HK.AI.botStep(c, dt, t); }
    }
    for (let i = 0; i < chars.length; i++) {
      const c = chars[i];
      if (c.owned) c.step(dt);
      else if (M.net) M.net.ghostStep(c, dt);
    }
    // bodies don't overlap
    for (let i = 0; i < chars.length; i++) {
      const a = chars[i];
      if (!a.alive || a.climb) continue;
      for (let j = i + 1; j < chars.length; j++) {
        const b = chars[j];
        if (!b.alive || b.climb || Math.abs(a.pos.y - b.pos.y) > 1.6) continue;
        const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d2 = dx * dx + dz * dz, rr = T.RADIUS * 2;
        if (d2 < rr * rr && d2 > 1e-6) {
          const d = Math.sqrt(d2), push = (rr - d) * 0.5, ux = dx / d, uz = dz / d;
          if (a.owned) { a.pos.x -= ux * push; a.pos.z -= uz * push; }
          if (b.owned) { b.pos.x += ux * push; b.pos.z += uz * push; }
        }
      }
    }
    for (let i = 0; i < animals.length; i++) {
      const a = animals[i];
      if (a.owned) { if (playing) HK.AI.animalStep(a, dt, t); }
      else if (M.net) M.net.ghostAnimal(a, dt);
      HK.Rig.solveAnimal(a, dt);
    }
    if (playing) {
      C.sweepAll(chars, animals);
      C.stepArrows(dt, chars, animals);
      C.stepThrown(chars, animals);
    }
    Items.step(dt);
    // walking into loose things knocks them along
    if (playing) {
      const now = HK.now();
      for (let i = 0; i < chars.length; i++) {
        const c = chars[i];
        // (each body checks one step in four, in turn: walking over something takes longer than that)
        if (!c.owned || !c.alive || !c.grounded || ((M.stepN + i) & 3)) continue;
        const sp = Math.hypot(c.vel.x, c.vel.z);
        if (sp < 2) continue;
        for (const it of Items.list.values()) {
          if (it.state !== 0 || it.stuck || (it.kickT && now - it.kickT < 700)) continue;
          const dx = it.pos.x - c.pos.x, dz = it.pos.z - c.pos.z;
          if (dx * dx + dz * dz > 0.16 || Math.abs(it.pos.y - c.pos.y) > 0.5) continue;
          if ((HK.ITEMS[it.type].mass || 0) < 0.3) continue;
          it.kickT = now;
          Items.kick(it, c.vel.x * 0.8 + (Math.random() - 0.5), 1 + Math.random(), c.vel.z * 0.8 + (Math.random() - 0.5));
          if (M.net) M.net.itemEvent('dr', it);
        }
      }
      // outside the fog wall
      for (let i = 0; i < chars.length; i++) {
        const c = chars[i];
        if (!c.owned || !c.alive) continue;
        const out = Math.hypot(c.pos.x - zone.x, c.pos.z - zone.z) > zone.r;
        c.inFog = out;
        if (out && M.phase === 'play') c.hurt((T.ZONE_DPS[zone.idx] || 10) * dt, { kind: 'fog', w: 'the fog' }, true);
      }
      // how long each contender has slept with nobody near enough to see them (counted down again awake): their sleep mends
      // them less and less (entity.js), and somebody comes to look (ai.js)
      if (M.stepN % 30 === 0) for (const c of chars) {
        if (!c.alive || !c.present) continue;
        if (!c.sleeping) { c.aloneT = Math.max(0, (c.aloneT || 0) - 0.5); continue; }
        let seen = false;
        for (const o of chars) if (o !== c && o.alive && o.present && !o.sleeping && Math.hypot(o.pos.x - c.pos.x, o.pos.z - c.pos.z) < 30 && W.clear(o.eye, c.eye, 0)) { seen = true; break; }
        c.aloneT = seen ? 0 : (c.aloneT || 0) + 0.5;
        if (c.isLocal && M.mine) {
          M.mine.slept = (M.mine.slept || 0) + 0.5;
          if (c.aloneT > 45 && !M.mine.toldNap) { M.mine.toldNap = true; HK.emit('msg', HK.t('The longer you sleep unseen, the less it heals you.')); }
        }
      }
      if (M.stepN % 30 === 15 && M.phase === 'play' && M.crows) crows(chars);
      // the first boar to square up to the local player: what it does, and that it stops (ai.js, on a host's page that knows)
      if (M.stepN % 15 === 4 && M.crows && M.me && M.me.alive && !M.me.sleeping && M.mine && !M.mine.toldBoar) for (const a of M.animals) if (a.alive && a.kind === 'boar') {
        const dx = M.me.pos.x - a.pos.x, dz = M.me.pos.z - a.pos.z;
        if (Math.hypot(dx, dz) < 14 && (M.isHost ? a.ai.target === M.me && a.ai.state !== 'roam' : Math.hypot(dx, dz) < 9 && Math.abs(HK.angDiff(Math.atan2(dx, dz), a.yaw)) < 0.25)) { M.mine.toldBoar = true; HK.emit('msg', HK.t('A boar! Step aside when it charges. Leave it alone and it gives up.'), 'bad', 6); break; }
      }
      // who the local player has met: near enough to make out, in plain sight and in front of them
      if (M.stepN % 30 === 7 && M.me && M.me.alive && !M.me.sleeping && t > 20) for (const c of chars) if (c.isBot && c.alive && !c.concealed) {
        const dx = c.pos.x - M.me.pos.x, dz = c.pos.z - M.me.pos.z, d = Math.hypot(dx, dz);
        if (d < 14 && (d < 3 || Math.abs(HK.angDiff(Math.atan2(dx, dz), M.me.inp.yaw)) < 0.8) && W.clear(M.me.eye, c.eye, 0)) M.meet(c);
      }
      // three or fewer left, and past the scramble: the fog hurries (M.hurry)
      if (M.isHost && M.phase === 'play' && M.hurryAt == null && t > 90 && M.chars.length > 3 && M.aliveCount() <= 3 && !(M.net && !M.net.canHurry())) { M.hurry(Math.round((t + 3) * 10) / 10); if (M.net) M.net.hurry(M.hurryAt); }
      // the arena's own dangers
      HK.Arena.step(dt, t);
      if (M.isHost && M.phase === 'play') M.checkWin();
      // how far the local player has walked (a jump of more than a step's worth is a teleport, not a walk)
      const me = M.me;
      if (me && me.alive && M.phase === 'play') HK.Goals.step(me, t);
      if (me && me.alive && M.phase === 'play' && M.mine) { const dd = Math.hypot(me.pos.x - me.ppos.x, me.pos.z - me.ppos.z); if (dd < 1.5) M.mine.dist += dd; }
    }
    void _n;
  };
})();
