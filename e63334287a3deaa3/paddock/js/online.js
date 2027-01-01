/*
 * Full Paddock: racing other people. The page to join a room, the room itself, and the race's other half: putting what
 * net.js hears onto the cars in Game, and running the computer cars when it is this browser's turn. Everyone races a
 * standard car, whatever they own, so nobody can bring a faster one.
 */
(function () {
  'use strict';
  const Game = window.Game, Mn = window.Menus, Net = window.Net; if (!Game || !Mn || !Net) return;
  const FP = window.FP, Snd = window.Snd, { save, store, X, fmt, ord } = Game, { h, fill, show, sheet, closeDlg, top, seg, opt, mapOf, num, noT, plain, carName, cr } = Mn, $ = (id) => document.getElementById(id), TAU = Math.PI * 2;
  const LOAD = 13000, WAIT = 25000, SLOW = 60000, rnd = (a) => a[Math.floor(Math.random() * a.length)], newId = () => Math.round(Net.now()).toString(36) + Math.floor(Math.random() * 1296).toString(36), LIGHT = { morning: 'Morning', day: 'Midday', evening: 'Evening', night: 'Night' };
  let mine = { c: save.car, p: save.own[save.car].paint }, seen = '', busy = false, sig = '', firstF = 0;
  const G = () => Game.g && Game.g.cfg.net ? Game.g : null, r2 = (v) => Math.round((v || 0) * 100) / 100, r3 = (v) => Math.round((v || 0) * 1000) / 1000;
  const fits = (id) => !Net.rd || !Net.rd.cl || FP.carOf(id).c === Net.rd.cl;
  const settle = () => { if (!fits(mine.c)) { const was = (save.last.cls || {})[Net.rd.cl], c = FP.hasCar(was) && fits(was) ? was : fits(save.car) ? save.car : FP.CARS.find((k) => fits(k.id)).id; mine = { c, p: (save.own[c] || FP.carOf(c)).paint }; Net.dirty = true; } };

  /* ---------- what this browser sends ---------- */
  Net.node = () => {
    const g = G(), c = g && g.me, o = { n: Net.cleanName(save.name) || 'Driver', c: 0, x: 0, z: 0, h: 0, ts: Math.round(Net.now()), j: Net.j, cr: mine.c, pt: mine.p, r: '', hd: document.hidden || (g && g.rep) ? 1 : 0 };
    if (c) { Object.assign(o, { x: r2(c.x), z: r2(c.z), h: r3(FP.wrap(c.h)), vx: r2(c.vx), vz: r2(c.vz), w: r3(c.r), st: r2(c.st), th: r2(c.thr), br: r2(c.brk), d: r2(c.dist), l: c.lap, f: r3(c.done), b: r3(c.best), r: g.cfg.net });
      const b = g.r.cars.map((q, i) => q.bot && !q.remote ? [i, r2(q.x), r2(q.z), r3(FP.wrap(q.h)), r2(q.vx), r2(q.vz), r3(q.r), r2(q.dist), q.lap, r3(q.done), r3(q.best)].join() : 0).filter(Boolean); if (b.length) o.bt = b.join(';'); }
    if (Net.rd && Net.refs && Net.host) o.rd = Net.rd; return o;
  };

  /* ---------- the race, every frame ---------- */
  // who drives the computer cars: the longest-standing racer whose page is showing
  const runner = (id) => { const g = G(), p = Net.people().find((q) => q.me ? g && !document.hidden && !g.rep : q.r === id && !q.hd); return p || null; };
  function drive(c, i, g) { // take a computer car over where it is
    const r = g.r; c.remote = false; if (r.go && c.u > 1) { const [d, lat, u] = [c.dist, c.lat, c.u]; c.place(g.t, d, lat, u); c.fresh = 1; c.pv = null; c.lapT = c.lap ? r.time - (d - (c.lap - 1) * g.t.L) / Math.max(10, u) : 0; } const q = g.cfg.grid[i], D = r.ai[i] = new FP.Driver(c, g.t, q.s, FP.hash(g.cfg.net + i), r.grip); if (r.go) D.react = 0;
  }
  function put(c, o, dt, g) { // a car somebody else is driving
    c.lap = o.l; if (o.f) c.done = o.f; if (o.b) c.best = o.b; if (g.rep) return; Net.move(o, dt); const t = g.t; c.x = o.x; c.z = o.z; c.h = o.h; c.vx = o.vx; c.vz = o.vz; c.r = o.w; c.locate(t); c.dist = o.d + o.v * o.age; c.y = t.y(c.idx, c.uu, c.lat) + 0.03; const sh = Math.sin(c.h), ch = Math.cos(c.h), s = c.s, u0 = c.u; c.u = c.vx * sh + c.vz * ch; c.v = c.vx * ch - c.vz * sh;
    c.gacc = (c.gacc || 0) + (Math.max(-12, Math.min(8, (c.u - u0) / Math.max(dt, 0.004))) - (c.gacc || 0)) * Math.min(1, dt * 5); const k = s.c.race ? 0.35 : 0.8; c.pitch = -c.gacc * 0.0042 * k; c.roll = c.u * c.r * 0.0062 * k; c.st = o.st == null ? Math.max(-0.5, Math.min(0.5, c.r * s.wb / Math.max(6, c.u))) : o.st; c.thr = o.gas == null ? (c.gacc > -1 ? 0.9 : 0) : o.gas; c.brk = o.br == null ? (c.gacc < -3 ? 0.6 : 0) : o.br;
    let n = 1; const rp = (k) => Math.abs(c.u) / s.r * s.g[k - 1] * 60 / TAU; while (n < s.n && rp(n) > s.up[n - 1] * 0.95) n++; c.gear = c.u < -1 ? -1 : n; c.rpm = g.r.go ? Math.max(s.idle, Math.min(s.red, rp(n))) : s.idle; c.w.fill(c.u / s.r); c.skid[2] = c.skid[3] = Math.abs(c.v) > 2.5 ? Math.abs(c.v) : 0; c.off = 0; c.hit = 0; c.scr = 0;
  }
  let tags = null; const V3 = new window.THREE.Vector3();
  Game.on.net = (g, dt) => {
    const rd = g.cfg.rd, r = g.r, run = runner(rd.id), bots = run && !run.me ? run.bots : null, clock = (Net.now() - rd.t0) / 1000; if (!r.go) r.count = Math.max(1e-4, -clock); else if (Math.abs(r.time - clock) > 0.12) r.time = clock;
    g.cfg.grid.forEach((q, i) => { const c = r.cars[i]; if (c.me) return; c.bot = q.s != null; if (c.bot && run && run.me) { if (c.remote) drive(c, i, g); c.gone = false; return; } if (c.bot && !c.remote) { c.remote = true; r.ai[i] = null; }
      let o = c.bot ? bots && bots[i] : Net.others.get(q.u); if (o && !c.bot && (!Net.fresh(o) || o.r !== rd.id)) o = null; if (o) { c.gone = !c.bot && o.hd; put(c, o, dt, g); c.lost = 0; } else { c.lost = (c.lost || 0) + dt; if (r.go && c.lost > (r.time < 12 ? 12 : 2)) { c.gone = true; if (!c.done) c.dist = -1e6; } } });
    // names over the people
    if (!tags) { tags = document.createElement('div'); tags.id = 'tags'; $('hud').prepend(tags); } const L = g.cfg.grid.map((q, i) => [q, i]).filter(([q]) => q.s == null && q.u !== Net.uid); while (tags.children.length < L.length) tags.append(document.createElement('span')); while (tags.children.length > L.length) tags.lastChild.remove();
    L.forEach(([q, i], k) => { const c = r.cars[i], e = tags.children[k], cam = Game.cam; V3.set(c.x, c.y + 1.75, c.z); const d = V3.distanceTo(cam.position); V3.project(cam); const on = !c.gone && !g.rep && !g.res && d < 90 && V3.z < 1; e.style.display = on ? '' : 'none'; if (!on) return; if (e.textContent !== q.n) e.textContent = q.n; e.style.opacity = d > 60 ? (90 - d) / 30 : 1; e.style.transform = `translate(${((V3.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - V3.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; });
  };

  /* ---------- the host's side ---------- */
  const lobby = (o) => { Net.rd = Net.cleanRd(Object.assign({}, Net.rd, { s: 'l', grid: null, at: 0, t0: 0 }, o, { id: newId() })); if (Net.isOpen()) Net.rd.at = Math.round(Net.now() + WAIT); Net.dirty = true; settle(); };
  const pickOpen = () => { const t = rnd(FP.TRACKS.filter((q) => !Net.rd || q.id !== Net.rd.t)), cl = t.oval ? 'race' : rnd(FP.CLASSES.filter((c) => FP.CARS.filter((k) => k.c === c.id).length > 2)).id; return { t: t.id, laps: Math.max(2, Math.round(5200 / FP.track(t.id).L)), cl: FP.CLASSES.some((c) => c.id === cl) ? cl : '', tod: '', wet: !t.oval && Math.random() < 0.15 ? 1 : 0, fill: 1, lv: 1 }; };
  function startRace() {
    const R = Net.rd, ppl = Net.people().slice(0, Net.MAX).sort(() => Math.random() - 0.5), nos = new Set(), no = () => { let n; do n = 2 + Math.floor(Math.random() * 97); while (nos.has(n)); nos.add(n); return n; }, ok = (c) => !R.cl || FP.carOf(c).c === R.cl;
    const grid = ppl.map((p) => { let c = p.me ? mine.c : p.cr; if (!ok(c)) c = FP.CARS.find((k) => ok(k.id)).id; return { u: p.id, c, p: p.me ? mine.p : p.pt, no: no(), n: p.me ? Net.cleanName(save.name) || 'Driver' : p.n }; });
    if (R.fill && grid.length < Net.MAX) grid.unshift(...FP.field({ id: mine.c, n: Net.MAX - grid.length, how: R.cl ? 'class' : 'mix', level: R.lv, seed: newId() }).reverse().map((q, i) => ({ u: 'bot' + i, c: q.id, p: q.paint, no: no(), n: q.name, s: r2(q.skill), t: R.cl ? {} : q.tune })));
    Net.rd = Net.cleanRd(Object.assign({}, R, { id: newId(), s: 'r', grid, at: 0, t0: Math.round(Net.now() + LOAD) })); Net.dirty = true; firstF = 0;
  }
  // is anybody still racing? (a minute after the first person home, the rest have had their chance)
  function racing() { const R = Net.rd; if (!R || R.s !== 'r') return false; if (Net.now() < R.t0 + 15000) return true; const g = G(), on = (g && !g.me.done && g.cfg.net === R.id ? 1 : 0) + [...Net.others.values()].filter((o) => Net.fresh(o) && o.r === R.id && !o.f).length, done = (g && g.me.done && g.cfg.net === R.id) || [...Net.others.values()].some((o) => o.r === R.id && o.f); if (done && !firstF) firstF = Net.now(); return on > 0 && !(firstF && Net.now() - firstF > SLOW); }

  /* ---------- keeping up with the room, five times a second ---------- */
  setInterval(() => {
    if (!Net.refs || busy) return; const ppl = Net.people(), host = ppl[0]; if (!host.me && host.rd && (!Net.rd || host.rd.id !== Net.rd.id || host.rd.at !== Net.rd.at)) { Net.rd = host.rd; firstF = 0; settle(); } const R = Net.rd; if (!R) return;
    if (host.me && Net.isOpen()) { if (R.s === 'l' && !R.at) lobby(pickOpen()); else if (R.s === 'l' && Net.now() > R.at) startRace(); else if (R.s === 'r' && !racing() && !(G() && !G().res)) { if (!Net.after) Net.after = Net.now(); if (Net.now() - Net.after > 6000) { Net.after = 0; lobby(pickOpen()); } } else Net.after = 0; }
    const N = Net.rd; if (N.s === 'r' && N.id !== seen) { seen = N.id; if (N.grid.some((g) => g.u === Net.uid) && Net.now() - N.t0 < 20000) return void toGrid(N); }
    const left = Math.max(0, Math.ceil((N.t0 - Net.now()) / 1000)); if (Mn.cur === 'pre' && G()) { const e = $('nCount'); if (e) e.textContent = left > 4 ? X('Lights in {n} seconds', { n: left - 4 }) : ''; if (left <= 5) Mn.begin(); }
    if (Mn.cur === 'room') { const s = JSON.stringify([ppl.map((p) => [p.id, p.n, p.cr, p.pt, p.r === N.id && !p.f]), N.id, N.at, racing(), mine]); if (s !== sig) { sig = s; room(); } const e = $('nAt'); if (e && N.at) e.textContent = X('Next race in {n} seconds', { n: Math.max(0, Math.ceil((N.at - Net.now()) / 1000)) }); }
  }, 200);
  function toGrid(R) {
    const t = FP.trackOf(R.t), i = R.grid.findIndex((g) => g.u === Net.uid), g = R.grid[i], ppl = R.grid.filter((q) => q.s == null).length; closeDlg(); if (Game.g && Game.g.rep) Game.g.rep = null;
    Mn.pre({ mode: 'race', net: R.id, rd: R, grid: R.grid, track: R.t, car: { id: g.c, tune: g.t, paint: g.p, no: g.no }, laps: R.laps, tod: R.tod || undefined, wet: R.wet, title: t.n, goal: X(R.laps === 1 ? 'One lap' : '{n} laps', { n: R.laps }) + '. ' + (ppl > 1 ? X('{n} people in this race.', { n: ppl }) + ' ' : '') + X('You start {p}.', { p: ord(i + 1) }), extra: h('p', { id: 'nCount', class: 'goal', style: 'font-weight:800;margin-top:12px' }), from: () => Net.refs ? room() : online() });
  }

  /* ---------- screens ---------- */
  const said = (e) => X(e && e.message || 'Something went wrong.');
  function out() { Net.leave(); seen = ''; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } }
  async function enter(code, note, btns) {
    if (busy) return; busy = true; save.name = Net.cleanName($('nName').value) || save.name || 'Driver' + (10 + Math.floor(Math.random() * 90)); $('nName').value = save.name; store(); note.textContent = X('Finding a room'); btns.forEach((b) => { b.disabled = true; });
    try { mine = { c: save.car, p: save.own[save.car].paint }; Net.after = 0; if (code == null) await Net.quick(); else await Net.join(code); const p = Net.people().find((q) => !q.me && q.rd); if (p) { Net.rd = p.rd; seen = p.rd.s === 'r' ? p.rd.id : ''; settle(); } else { Net.rd = null; lobby(Net.isOpen() ? pickOpen() : { t: 'larkfield', laps: 3, cl: '', fill: 1, lv: 1 }); } try { history.replaceState(null, '', '#' + Net.room); } catch (e) { } busy = false; room(); }
    catch (e) { Net.leave(); note.textContent = said(e); btns.forEach((b) => { b.disabled = false; }); } finally { busy = false; }
  }
  function online(code) {
    Game.unload(); Mn.hideMenu(); if (Net.refs) out(); const note = h('p', { class: 'goal', role: 'status', style: 'min-height:1.4em;margin:14px 0 0' }), name = h('input', { type: 'text', id: 'nName', maxlength: '14', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Your name' }), room = h('input', { type: 'text', id: 'nCode', maxlength: '20', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', 'aria-label': 'Room code' }); name.value = save.name; if (code) room.value = code;
    const word = () => rnd(['apex', 'pitlane', 'chicane', 'gravel', 'hairpin', 'podium']) + '-' + (100 + Math.floor(Math.random() * 900)); let B; const a = h('button', { class: 'cta', 'data-f': !code, on: () => enter(null, note, B) }, 'Race whoever is here'), b = h('button', { class: code ? 'cta' : 'gh', 'data-f': !!code, on: () => enter(Net.cleanRoom(room.value) || word(), note, B) }, code ? 'Join the room' : 'Open the room'); B = [a, b];
    show('online', h('section', { class: 'page' }, top('Race online', Mn.home), h('div', { class: 'cols' }, h('div', {}, h('h3', { class: 'sub' }, 'Your name'), name, h('h3', { class: 'sub', style: 'margin-top:26px' }, 'Open races'), h('p', { class: 'note', style: 'margin-top:0' }, 'A new circuit and a new kind of car every race. Computer drivers fill the empty places on the grid.'), a, note), h('div', {}, h('h3', { class: 'sub' }, 'Race your friends'), h('p', { class: 'note', style: 'margin-top:0' }, 'Type the code a friend gave you. Leave it empty to make a new room, then send them the link.'), room, h('div', { class: 'acts' }, b), h('p', { class: 'note', style: 'margin-top:22px' }, 'Up to eight people. Everybody drives standard cars, whatever is in their garage, so the fastest driver wins.')))), { back: Mn.home });
  }
  function room() {
    Game.unload(); const R = Net.rd, ppl = Net.people(), host = ppl[0].me, open = Net.isOpen(), on = racing() || (R.s === 'r' && Net.now() < R.t0 + 15000), t = FP.trackOf(R.t), leave = () => { out(); online(); }, set = (k) => (v) => { const o = { [k]: v }; if (k === 't' && FP.trackOf(v).oval) o.wet = 0; lobby(o); room(); }, get = (k) => () => R[k], keepY = Mn.cur === 'room' ? $('room').scrollTop : 0;
    const link = h('button', { class: 'gh sm', on: () => { const u = location.origin + location.pathname + '#' + Net.room, ok = () => { link.textContent = X('Link copied'); }; if (navigator.clipboard) navigator.clipboard.writeText(u).then(ok, () => prompt(X('Send this link:'), u)); else prompt(X('Send this link:'), u); } }, 'Copy invite link');
    const people = h('div', { class: 'ppl' }, ppl.map((p) => { const c = p.me ? mine.c : p.cr; return h('div', { class: 'pp' }, h('i', { style: 'background:' + (p.me ? mine.p : p.pt) }), noT(h('b', {}, p.me ? Net.cleanName(save.name) : p.n)), h('span', {}, noT(h('span', {}, carName(c)))), h('em', {}, p.me && host ? 'You, host' : p.me ? 'You' : p === ppl[0] ? 'Host' : p.r === R.id && !p.f ? 'Racing' : '')); }));
    const car = h('button', { class: 'pick', on: () => Mn.cars({ all: true, sel: mine.c, fit: (id) => fits(id), title: 1, back: room, pick: (id, paint) => { mine = { c: id, p: paint }; save.last.cls = Object.assign({}, save.last.cls, { [FP.carOf(id).c]: id }); store(); Net.dirty = true; room(); } }) }, h('span', {}, noT(h('b', {}, carName(mine.c))), h('span', { class: 'dim' }, 'Your car for this race')), h('u', {}, 'Change'));
    const cls = R.cl ? FP.CLASSES.find((c) => c.id === R.cl).n : 'Any car', say = [X(R.laps === 1 ? 'One lap' : '{n} laps', { n: R.laps }), X(cls), R.tod && X(LIGHT[R.tod]), R.wet && X(R.wet > 0.7 ? 'Rain' : 'Damp')].filter(Boolean).join(' · '), sel = (list, k) => { const s = h('select', { onchange: (e) => set(k)(e.target.value) }, list.map(([v, n]) => h('option', { value: v, selected: R[k] === v }, n))); return s; };
    const left = h('div', {}, h('div', { class: 'rnd big' }, mapOf(R.t), noT(h('b', {}, t.n)), h('span', {}, plain(say))), host && !open && !on && h('div', {}, opt('Circuit', sel(FP.TRACKS.map((q) => [q.id, q.n]), 't')), opt('Cars', sel([['', 'Any car'], ...FP.CLASSES.map((c) => [c.id, c.n])], 'cl')), opt('Laps', seg([1, 2, 3, 5, 8, 12].map((n) => [n, String(n)]), get('laps'), set('laps'))), opt('Light', seg([['', 'Usual'], ['morning', 'Morning'], ['day', 'Midday'], ['evening', 'Evening'], ['night', 'Night']], get('tod'), set('tod'))), opt('Weather', seg([[0, 'Dry'], [0.5, 'Damp', t.oval], [1, 'Rain', t.oval]], get('wet'), set('wet'))), opt('Empty places', seg([[1, 'Computer drivers'], [0, 'Leave empty']], get('fill'), set('fill'))), R.fill && opt('Their pace', seg(FP.LEVELS.map((l, i) => [i, l.n]), get('lv'), set('lv')))));
    const right = h('div', {}, h('h3', { class: 'sub' }, X(ppl.length === 1 ? 'Only you so far' : '{n} people here', { n: ppl.length })), people, car, on ? h('p', { class: 'goal' }, 'A race is on. You are in the next one.') : open ? h('p', { class: 'goal', id: 'nAt', style: 'font-weight:800' }) : host ? h('div', { class: 'acts' }, h('button', { class: 'cta', 'data-f': true, disabled: ppl.length === 1 && !R.fill, on: () => { startRace(); } }, 'Start the race')) : h('p', { class: 'goal' }, X('{n} picks the race and starts it.', { n: ppl[0].n })), h('p', { class: 'note' }, open ? 'Open room. It starts by itself.' : [X('Room code:'), ' ', noT(h('b', { class: 'code' }, Net.room.slice(3)))]));
    show('room', h('section', { class: 'page' }, top(open ? 'Open race' : 'Your room', leave, link), h('div', { class: 'cols' }, left, right)), { back: leave }); $('room').scrollTop = keepY;
  }

  /* ---------- after the flag ---------- */
  function table(g) { const L = g.r.laps * g.t.L, now = g.r.time, rows = g.r.cars.filter((c) => c.done || !c.gone).map((c) => ({ c, out: !c.done, t: c.done || now + Math.max(0, L - c.dist) / Math.max(15, c.dist / Math.max(1, now)) })).sort((a, b) => (a.out - b.out) || a.t - b.t); return { rows, el: h('table', { class: 'res' }, h('thead', {}, h('tr', {}, ['', 'Driver', 'Time', 'Best lap'].map((q) => h('th', {}, q)))), h('tbody', {}, rows.map((q, i) => h('tr', { class: q.c.me ? 'me' : null }, h('td', {}, String(i + 1)), noT(h('td', {}, q.c.name, h('div', { class: 'c' }, FP.fullName(q.c.s.c)))), q.out ? h('td', {}, 'Still racing') : noT(h('td', {}, i ? '+' + (q.t - rows[0].t).toFixed(3) : fmt(q.t))), noT(h('td', {}, q.c.best ? fmt(q.c.best) : '–')))))) }; }
  let tmr = 0; function done(g) {
    clearInterval(tmr); const place = () => table(g).rows.findIndex((q) => q.c.me) + 1, n = g.r.cars.length, p = place(), pay = FP.racePay(g.t.L * g.r.laps / 1000, n, g.cfg.rd.lv, p); if (n > 1) { save.money += pay; } save.st.races++; if (p === 1 && n > 1) save.st.wins++; store(); try { window.BackRoomStats && (BackRoomStats.add('races', 1), p === 1 && n > 1 && BackRoomStats.add('wins', 1)); } catch (e) { }
    Mn.hideMenu(); const head = h('h2', {}), body = h('div', {}), draw = () => { const T = table(g), q = T.rows.findIndex((k) => k.c.me) + 1; head.textContent = q === 1 ? X('You win') : X('{n} of {m}', { n: ord(q), m: n }); body.replaceChildren(T.el); return T.rows.every((k) => !k.out); };
    draw(); show('res', h('section', {}, h('div', { class: 'in' }, head, h('p', { class: 'dim', style: 'margin:0 0 14px' }, X('{t}, best lap {b}', { t: fmt(g.me.done), b: fmt(g.me.best || NaN) })), n > 1 && Mn.payBox([[X('{n} place', { n: ord(p) }), pay]]), body, h('div', { class: 'acts' }, h('button', { class: 'cta', 'data-f': true, on: room }, 'Back to the room'), h('button', { class: 'gh', on: () => Mn.replay() }, 'Replay'), h('button', { class: 'gh', on: () => { out(); Mn.home(); } }, 'Leave')))));
    tmr = setInterval(() => { if (Game.g !== g || Mn.cur !== 'res') return clearInterval(tmr); if (!g.rep && draw()) clearInterval(tmr); }, 700);
  }
  Object.assign(Mn, { online, room, netDone: done, netOut: () => { if (Net.refs) out(); } });
  { const m = window.PADDOCK_ONLINE && /^#(fp-[a-z0-9-]+)$/i.exec(location.hash); if (m) setTimeout(() => online(Net.cleanRoom(m[1])), 120); }
})();
