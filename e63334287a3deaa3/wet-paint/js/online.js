/*
 * Wet Paint: a round with other people (WP.online): two to eight of them in a room with a code, thieves against guards.
 *
 * THE RULES. The thieves work on the same three paintings together, in the same steps as in a round for one: any of them can sketch, paint or
 * hang; whoever hangs a fake has the original on their back, and has to carry it out. Every thief is dressed as one of the visitors.
 *   The thieves win when all three are out, or when the guards have arrested WRONG visitors.
 *   The guards win when they have made one catch more than there are thieves.
 *   When the museum shuts (SHUTS, by how many thieves there are) the thieves win with two out, the guards otherwise: a guard who never leaves one painting
 *   saves only that one.
 * A thief who is caught loses what they carry (it goes back on the wall, to be painted again) and is locked in the Security Office. Picking the lock takes
 * LOCK seconds; then they are somewhere else in the museum, in other clothes, so nobody sits a round out and no guard waits at the cell door.
 *
 * NOBODY IS IN CHARGE. Whatever counts is an entry in the round's log (js/net.js), and every browser works out the same state from the same
 * entries (tally(), below: it only looks at the round and the log). sync() then makes the museum on this screen agree with it.
 *   sk i          painting i has been sketched            im i v n of d   a piece of what somebody painted (js/paint.js pack())
 *   pt i v h      its copy v is ready and lasts h s       sw i            it hangs: i is on their back
 *   ou            out of the building with what they had  ar p | v x z    a guard arrested thief p, or visitor number v, standing at (x, z)
 *   fr l          out of the cell, dressed as l           nt i            the fake at i has been noticed
 *   tp r w        somebody heard of it on the radio       gn p, bk        p has left the round; is back
 * The visitors need no messages: everybody has the same timetable from the round's seed and clock (js/crowd.js). An arrest is decided on the guard's
 * screen, so what looks like a catch is one. But nobody is taken at their word: every screen checks what the others say against what it has seen of them
 * (js/fair.js), and where it could not see for itself it goes by what the rest of the room saw: see settle() below.
 *
 * WHERE THE OTHERS ARE: players/<uid>.s = "x,z,yaw,anim,has,at,prog": centimetres, hundredths of a radian, a place in ANIMS, 1 tube + 2 pad + 4 easel,
 * which painting their hands are on (-1: none) and how far the swap has got (0 to 20). About 12 a second while anything changes; drawn a tenth of a second late with ../netsmooth.js.
 *
 *   WP.online.open(code)       the card: the way in, or straight into that room
 *   WP.online.tally(round, log), WP.online.now()      for tests: the state of a round, and of this one
 * Stored in this browser: the name last used, localStorage 'wetpaint:name', and which tab this is, sessionStorage 'wetpaint:tab'.
 */
(function () {
  'use strict';
  if (window.WP_LOCKED || !window.WP || !window.WP.museum) return;
  var WP = window.WP, N = WP.net, M = WP.museum, MAP = WP.MAP, L = window.BackRoomLang, job = M.job, crowd = M.crowd, pos = M.pos, PI = Math.PI;
  var WRONG = 3, LOCK = 8, RUN = 4.07, SHUTS = [0, 480, 420, 360, 360, 330, 300, 300], SOON = 9000, VISITORS = 40, START = 30, QUIET = 45, ANIMS = [null, 'sketch', 'kneel', 'reach', 'caught', 'cheer'];
  var $ = function (id) { return document.getElementById(id); };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function hash(s) { var h = 2166136261, i; for (i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
  function empty(e) { while (e.firstChild) e.removeChild(e.firstChild); return e; }
  function put(e, t) { if (e.__t !== t) { e.__t = t; e.textContent = t; } }
  function fill(t, o) { t = L.t(t); for (var k in o) t = t.replace('{' + k + '}', o[k]); return t; }

  L.add({
    '{n}%, by {name}': '{n}\u00a0%, de {name}',
    'Play with friends': 'Juega con amigos', 'Thieves against guards, for two to eight players.': 'Ladrones contra guardias, de dos a ocho jugadores.', 'Your name': 'Tu nombre', 'Make a room': 'Crear una sala', 'Got a code?': '¿Tienes un código?', 'Join': 'Entrar', 'Back': 'Volver',
    'Connecting…': 'Conectando…', 'Room': 'Sala', 'Copy invite link': 'Copiar enlace', 'Link copied': 'Enlace copiado', 'Thieves': 'Ladrones', 'Guards': 'Guardias', 'Steal all three paintings.': 'Roba los tres cuadros.', 'Work out who is stealing.': 'Descubre quién está robando.',
    'Be a thief': 'Ser ladrón', 'Be a guard': 'Ser guardia', 'You are here': 'Estás aquí', 'you': 'tú', 'Start': 'Empezar', 'Leave the room': 'Salir de la sala', 'Send your friends the link, or tell them the code.': 'Envía el enlace a tus amigos o diles el código.',
    'Somebody has to be a guard.': 'Alguien tiene que ser guardia.', 'Somebody has to be a thief.': 'Alguien tiene que ser ladrón.', 'Waiting for {name} to start.': 'Esperando a que {name} empiece.', 'Everybody is ready when you are.': 'Todos listos: empieza cuando quieras.', 'A round is on. You are in the next one.': 'Hay una ronda en marcha. Entras en la siguiente.',
    'You are a thief': 'Eres un ladrón', 'You are a guard': 'Eres un guardia', 'Steal these three before the museum shuts. You look like any other visitor.': 'Roba estos tres antes de que cierre el museo. Pareces un visitante más.',
    'Somebody is going to steal these. Catch the thieves, not the visitors.': 'Alguien va a robar estos. Atrapa a los ladrones, no a los visitantes.', 'With you: {names}': 'Contigo: {names}', 'You are wearing: {look}': 'Llevas: {look}', 'Catches to win: {n}. Wrong arrests allowed: {m}.': 'Capturas para ganar: {n}. Arrestos equivocados permitidos: {m}.', 'Ready': 'Listo', 'Starts in {n}': 'Empieza en {n}', 'Go!': '¡Ya!',
    'The thieves win!': '¡Ganan los ladrones!', 'The guards win!': '¡Ganan los guardias!', 'All three paintings are out of the building.': 'Los tres cuadros están fuera del edificio.', 'The guards arrested three visitors.': 'Los guardias arrestaron a tres visitantes.', 'There are no guards left.': 'No quedan guardias.', 'There are no thieves left.': 'No quedan ladrones.',
    'Two out when the museum shuts is enough to win.': 'Con dos fuera cuando cierre el museo, ganas.', 'If two are gone when the museum shuts, the thieves win.': 'Si faltan dos cuando cierre el museo, ganan los ladrones.', 'Two paintings were out when the museum shut.': 'Había dos cuadros fuera cuando cerró el museo.',
    'They made {n} catches.': 'Atraparon a los ladrones {n} veces.', 'The museum shut before the thieves were done.': 'El museo cerró antes de que los ladrones acabaran.', 'Back to the room': 'Volver a la sala', 'out with {n}': 'sacó {n}', 'caught {n} times': 'atrapado {n} veces', 'caught once': 'atrapado una vez', 'never caught': 'nunca atrapado',
    'You got {name}!': '¡Atrapaste a {name}!', '{guard} caught {name}!': '¡{guard} atrapó a {name}!', '{name} was caught.': 'Atraparon a {name}.', '{name} has a painting. Cover for them!': '{name} tiene un cuadro. ¡Cúbrelo!', '{name} left the round.': '{name} dejó la ronda.', '{name} lost the connection.': '{name} perdió la conexión.', '{name} is back.': '{name} volvió.', 'You are out, in other clothes: {look}.': 'Estás fuera, con otra ropa: {look}.',
    'That was a visitor!': '¡Era un visitante!', 'They arrested the wrong person!': '¡Arrestaron a la persona equivocada!', 'You lost the connection. Trying again…': 'Se cortó la conexión. Reintentando…', 'Sides swapped for the next round.': 'Los equipos cambian en la próxima ronda.', 'Type the whole code of the room.': 'Escribe el código completo de la sala.',
    'Could not reach the game server. A school or work network may be blocking it.': 'No se pudo conectar con el servidor. Puede que la red de la escuela o del trabajo lo bloquee.', 'That room is full. Try another code.': 'Esa sala está llena. Prueba otro código.', 'You are already in this room in another tab.': 'Ya estás en esta sala en otra pestaña.'
  });

  // ==================================================================== the state of a round, from its log alone
  function closing(s) { return { win: s.w.filter(function (w) { return w.step === 4; }).length > 1 ? 't' : 'g', why: 'shut' }; }
  function need(r) { var n = 0; for (var k in r.sides) if (r.sides[k] === 't') n++; return n + 1; }
  function tally(r, log) {
    var s = { w: [0, 1, 2].map(function () { return { step: 0, by: null, hung: 0, holds: 60, v: null, painter: null, seen: false }; }), jail: {}, freed: {}, look: {}, times: {}, took: {}, gone: {}, caught: 0, wrong: 0, tip: 0, over: null, last: '', need: need(r) }, end = r.t0 + r.close * 1000, lately = {};
    function left(side) { for (var k in r.sides) if (r.sides[k] === side && !s.gone[k]) return true; return false; }
    function back(id) { s.w.forEach(function (w) { if (w.step === 3 && w.by === id) { w.step = 1; w.by = w.v = w.painter = null; w.seen = false; } }); }
    log.forEach(function (e) {
      if (s.over || !e) return; s.last = e.key; var w = s.w[e.i], side = r.sides[e.u], t = +e.t || 0, thief = side === 't' && !s.jail[e.u]; if (!side) return; if (t > end) { s.over = closing(s); return; }
      if (e.k === 'sk') { if (w && thief && w.step === 0) w.step = 1; }
      else if (e.k === 'pt') { if (w && thief && w.step === 1) { w.step = 2; w.v = String(e.v); w.painter = e.u; w.holds = clamp(+e.h || 60, 25, 170); } }
      else if (e.k === 'sw') { if (w && thief && w.step === 2) { w.step = 3; w.by = e.u; w.hung = t; } }
      else if (e.k === 'ou') { if (thief) { s.w.forEach(function (q) { if (q.step === 3 && q.by === e.u) { q.step = 4; s.took[e.u] = (s.took[e.u] || 0) + 1; } }); if (s.w.every(function (q) { return q.step === 4; })) s.over = { win: 't', why: 'all' }; } }
      else if (e.k === 'ar' && side === 'g') {
        if (e.p) { if (r.sides[e.p] !== 't' || s.jail[e.p] || s.gone[e.p] || (s.freed[e.p] && t - s.freed[e.p] < 3000)) return; s.jail[e.p] = { t: t, by: e.u }; s.caught++; s.times[e.p] = (s.times[e.p] || 0) + 1; back(e.p); if (s.caught >= s.need) s.over = { win: 'g', why: 'caught' }; }
        else { if (lately[e.v] && t - lately[e.v] < 5000) return; lately[e.v] = t; s.wrong++; if (s.wrong >= WRONG) s.over = { win: 't', why: 'wrong' }; }
      }
      else if (e.k === 'fr') { if (s.jail[e.u]) { delete s.jail[e.u]; s.freed[e.u] = t; s.look[e.u] = String(e.l); } }
      else if (e.k === 'nt') { if (w && w.step > 2) w.seen = true; }
      else if (e.k === 'tp') s.tip = t;
      else if (e.k === 'gn') { if (r.sides[e.p]) { s.gone[e.p] = true; back(e.p); if (!left('t')) s.over = { win: 'g', why: 'left' }; else if (!left('g')) s.over = { win: 't', why: 'left' }; } }
      else if (e.k === 'bk') delete s.gone[e.u];
    });
    return s;
  }

  // ==================================================================== the round on this screen
  var R = null, TYPES = crowd.looks, card = $('netCard'), guest = !!window.WP_GUEST; if (guest) document.body.classList.add('guest');
  function good(r) { return !!r && typeof r.id === 'string' && +r.t0 > 0 && +r.close > 0 && !!r.sides && Array.isArray(r.ids) && r.ids.length === 3 && r.ids.every(function (id) { return M.world.pictures.some(function (p) { return p.id === id; }); }); }
  // the round somebody is in stands in their own entry, as text (rd), and so does that it is over for them (dn)
  var rounds = Object.create(null), kept = 0, began = {}, met = {}, ended = Object.create(null), cameIn = 0;      // ended: rounds that are over on this screen, and when
  function round(s) { if (!s) return null; if (!(s in rounds)) { var r = null; if (++kept > 60) { rounds = Object.create(null); kept = 1; } try { r = JSON.parse(s); } catch (e) {} rounds[s] = good(r) ? r : null; } return rounds[s]; }
  function playing(p) { var r = p.me || p.dn ? null : round(p.rd), now = N.now(); return r && !(ended[p.rd] && now > ended[p.rd] + 6000) && r.close <= 480 && r.t0 < now + SOON + 5000 && now < r.t0 + r.close * 1000 + 5000 ? p.rd : ''; }
  // the round that is on in this room without me: the host's, or the one most of the others are in
  function current() {
    var l = N.here(), n = {}, k, of = 0, h = l[0] ? playing(l[0]) : ''; if (h) return h;
    l.forEach(function (p) { if (p.me) return; of++; k = playing(p); if (k) n[k] = (n[k] || 0) + 1; }); for (k in n) if (n[k] * 2 > of) return k; return '';
  }
  // is it a round this game would have made?
  function sound(r) {
    var ids = Object.keys(r.sides), th = ids.filter(function (id) { return r.sides[id] === 't'; }).length, tw = r.tw || '';
    return th > 0 && th < ids.length && ids.length <= N.MAX && ids.every(function (id) { return r.sides[id] === 't' || r.sides[id] === 'g'; }) && r.close === SHUTS[Math.min(th, SHUTS.length - 1)] && r.ids[0] !== r.ids[1] && r.ids[1] !== r.ids[2] && r.ids[0] !== r.ids[2] && (!tw || WP.twist.ALL.some(function (t) { return t.id === tw; }));
  }
  // is there a round for me to be in? One the host has just begun, the one I was in when this page closed, or the one the others are in
  function consider() {
    var l = N.here(), host = l[0], now = N.now(), s; l.forEach(function (p) { met[p.uid] = true; }); if (!N.room || busyNow || (R && !R.done)) return;
    function may(s) {
      var r = round(s), n = 0, of = 0, hosts = host && !host.me && playing(host) === s; if (!r || !r.sides[N.uid] || began[r.id] || now >= r.t0 + r.close * 1000) return false;
      if (s === N.had) return true; if (!sound(r)) return false;
      if (hosts && r.t0 > now - 2000 && r.t0 < now + SOON + 3000 && Object.keys(r.sides).every(function (id) { return met[id]; })) return true;
      l.forEach(function (p) { var t = playing(p); if (t && round(t).sides[p.uid]) { of++; if (t === s) n++; } });
      return n * 2 > of && ((hosts && of > 1) || (r.t0 < cameIn && l.some(function (p) { return p.rd0 === s && playing(p) === s; })));
    }
    for (var i = 0; i < l.length; i++) if ((s = playing(l[i])) && may(s)) return begin(s);
    if (N.had && N.round && !N.round.over && (round(N.had) || {}).id === N.round.id && !l.some(playing) && may(N.had)) begin(N.had);
  }
  function uids(r, side) { return Object.keys(r.sides).filter(function (id) { return r.sides[id] === side; }).sort(); }
  function firstLook(r, id) { return TYPES[(hash(r.id) + uids(r, 't').indexOf(id)) % TYPES.length]; }       // the first three thieves start in different clothes, a fourth like one of them
  function lookOf(id) { return R.st.look[id] && TYPES.indexOf(R.st.look[id]) >= 0 ? R.st.look[id] : firstLook(R.r, id); }
  function nameOf(id) { var p = N.who(id); return (p && p.n) || R.names[id] || 'Player'; }
  function secs(t) { return START + (t - R.r.t0) / 1000; }

  // where somebody starts
  function home(r, id) {
    if (r.sides[id] === 't') return quiet(hash(r.id + id), []);
    return [[22.5, 30.6, PI], [21.1, 31.4, PI], [23.9, 31.4, PI], [22.5, 32.4, PI], [20.2, 30.4, PI], [24.8, 30.4, PI], [21.4, 28.8, PI]][uids(r, 'g').indexOf(id) % 7];
  }
  function begin(s) {
    var r = round(s), me = N.uid, side = r.sides[me], now = N.now(), late = now > r.t0 + 1500, at = home(r, me); if (R) stop(); view = 'brief'; began[r.id] = true; WP.fair.places = crowd.floor.places;
    R = { r: r, id: r.id, text: s, side: side, came: now, log: [], keys: {}, st: tally(r, []), bodies: {}, names: {}, recs: {}, acts: [], bits: Object.create(null), pieces: {}, heard: {}, ok: '', no: '', spot: null, settled: 0, done: false, late: late, news: now, end: '', endAt: 0, sentAt: 0, sent: '', changed: 0, tick: 0, paint: 0, n: 0, missing: {}, off: {}, silent: 0, cried: 0, held: 0, card: 0 };      // held: when to settle what the log of a round you came back to says about you: in the cell or not, and in which clothes
    Object.keys(r.sides).forEach(function (id) { R.recs[id] = WP.fair.make(r.sides[id] === 'g', home(r, id), late ? now : r.t0, late, r.t0 - SOON); }); N.here().forEach(function (p) { R.names[p.uid] = p.n; });
    job.join({ side: side === 'g' ? 'guard' : 'thief', look: firstLook(r, me), ids: r.ids, tw: r.tw || '', shuts: r.close, at: at, rogues: null, crowd: { visitors: VISITORS, guards: 0, seed: r.seed | 0, time: Math.max(0, secs(N.now())), clock: function () { return R ? secs(N.now()) : START; } },
      need: need(r), thieves: uids(r, 't').length, LOCK: LOCK, RUN: RUN, time: function () { return R ? Math.max(0, (N.now() - R.r.t0) / 1000) : 0; }, step: step, did: did, painted: painted, arrest: arrest, freed: freed, mine: mine, busy: busy, next: next, lost: lost, prog: prog, tags: tags, marks: marks, quit: quit,
      caught: function () { return R ? R.st.caught : 0; }, age: function (f) { return f.hung ? Math.max(0, (N.now() - f.hung) / 1000) : 0; }, seed: function (w) { return hash(r.id + w.id) % 1000003; } });
    Object.keys(r.sides).forEach(function (id) { if (id !== me) body(id); });
    N.set({ rid: r.id, rd: s, dn: null, ok: '', no: '', s: null }); N.follow(r.id); if (N.now() - r.t0 > 5000) say({ k: 'bk' }); job.open(card); show();
  }
  // somewhere to be: a picture in a public room, not near any of these people. Everybody may start anywhere, so nobody knows where the thieves come in
  function quiet(n, from) {
    var all = crowd.floor.places.filter(function (q) { return q.kind === 'art' && !q.shut && q.room !== 'steps' && q.room !== 'hall'; }), best = null, bd = -1, i, q, d;
    for (i = 0; i < 24; i++) { q = all[(n + i * 53) % all.length]; d = Math.min.apply(null, [400].concat(from.map(function (p) { return (p.x - q.x) * (p.x - q.x) + (p.z - q.z) * (p.z - q.z); }))); if (d > bd) { bd = d; best = q; } if (d >= 400) break; } return [best.x, best.z, best.a];
  }
  function body(id) {
    var guard = R.r.sides[id] === 'g', p = N.who(id), wear = p && p.wr, b, was = R.bodies[id]; if (guard && !(WP.GUARDWEAR || []).some(function (g) { return g.id === wear; })) wear = 'uniform';
    if (was) crowd.drop(was.p); b = R.bodies[id] = { id: id, guard: guard, p: crowd.add(guard ? 'vale' : lookOf(id), guard, guard ? wear : null), snaps: was ? was.snaps : [], lag: was ? was.lag : NetSmooth.lag(), out: { x: -60, z: -60, h: 0 }, anim: 0, has: 0, at: -1, prog: 0, hold: 0, still: 0, busy: 0, told: '', tag: was ? was.tag : null };
    if (was) { b.p.x = was.p.x; b.p.z = was.p.z; b.out = was.out; } b.p.jailed = !!R.st.jail[id]; if (p && !was) moved(id, p); return b;
  }
  function stop() { if (!R) return; for (var k in R.bodies) if (R.bodies[k].tag) R.bodies[k].tag.remove(); R = null; }

  // ---- telling the others
  function say(e) { N.push(e); }
  function did(k, w) { if (!R || R.done) return; var i = job.wanted.indexOf(w); if (k === 'nt') { if (R.st.w[i].seen) return; } say(w ? { k: k, i: i } : { k: k }); if (k === 'sk' && Math.random() < 0.5) heard('sketch'); }
  function painted(w) {
    var i = job.wanted.indexOf(w), v = N.uid.slice(0, 5) + (++R.n) + Math.random().toString(36).slice(2, 5), s = WP.easel.pack(w.copy), of = Math.min(8, Math.ceil(s.length / N.PIECE)), l = [], n; w.v = w.drawn = v;
    for (n = 0; n < of; n++) l.push({ k: 'im', i: i, v: v, n: n, of: of, d: s.substr(n * N.PIECE, N.PIECE) }); l = N.push(l, true); say({ k: 'pt', i: i, v: v, h: w.copy.holds, im: l.join(',') });      // (the pieces are named in the line that needs them)
  }
  // a grab that the others could not have seen happen is a miss here as well
  function arrest(p) {
    var b = of(p), t = Math.round(N.now()), e = b ? { k: 'ar', p: b.id } : { k: 'ar', v: p.n, x: Math.round(pos.x * 100) / 100, z: Math.round(pos.z * 100) / 100 }; e.u = N.uid; e.t = t; mark(t); if (!N.steady() || judge(e, t) === false) return;
    WP.sound.play(b ? 'got' : 'oops'); say(e);
  }
  function freed() {
    var was = lookOf(N.uid), l = TYPES[(TYPES.indexOf(was) + 1 + Math.floor(Math.random() * (TYPES.length - 1))) % TYPES.length], at = quiet(Math.floor(Math.random() * 1e6), foes()); say({ k: 'fr', l: l }); job.become('thief', l); job.put(at[0], at[1], at[2]); job.hud(); WP.sound.play('swap'); job.toast(fill('You are out, in other clothes: {look}.', { look: L.t(job.LOOKS[l]) }));
  }
  function foes() { var k, l = []; for (k in R.bodies) if (R.bodies[k].guard) l.push(R.bodies[k].p); return l; }
  function of(p) { for (var k in R.bodies) if (R.bodies[k].p === p) return R.bodies[k]; return null; }
  // a visitor saw it and somebody told the guards. Not too often, not in the first moments, and not when a guard is there anyway
  function heard(what) { var room = MAP.at(pos.x, pos.z), now = N.now(); if (!room || now - R.r.t0 < 25000 || now - R.st.tip < QUIET * 1000 || foes().some(function (p) { return (p.x - pos.x) * (p.x - pos.x) + (p.z - pos.z) * (p.z - pos.z) < 100; })) return; say({ k: 'tp', r: room.id, w: what }); }

  // ---- and hearing from them
  /* ---- what counts
   * Everything that is said is an `act` here. It counts at once if this screen saw that it could be so, and not at all if it saw that it could not. What it
   * could not see (a line that was down, a page that came in later) goes by what the other screens make of it: each publishes which lines it believes (ok)
   * and which it does not (no) in its own entry. So no single page can make something up for everybody, or make something that happened go away. */
  N.on.log = function (key, e) {
    if (!R || R.done || R.keys[key] || !e || typeof e !== 'object' || !R.r.sides[e.u]) return; var now = N.now(), n = 0, mine = e.u === N.uid, said = N.said(e.u, key), l;
    if (e.k === 'im') { if (R.r.sides[e.u] !== 't') return; l = R.pieces[e.u] = R.pieces[e.u] || []; if (l.length >= 240) delete R.bits[l.shift()]; l.push(key); R.keys[key] = true; R.bits[key] = { u: e.u, d: String(e.d).slice(0, 2000) }; pictures(); settle(); return; }      // (the newest 240 are kept: a picture is put together as soon as the line that names its pieces is here)
    if (!(+e.t > R.r.t0 - 20000)) return;
    e.key = key; e.t = Math.min(+e.t, now + 1500); R.acts.forEach(function (a) { if (a.e.u === e.u && a.listed === said && Math.abs(a.e.t - e.t) < 20000) n++; }); if (n >= 40 && !(mine && said)) return;
    R.keys[key] = true; R.news = now; R.acts.push({ key: key, e: e, at: now, old: e.t < R.came - 500, on: false, fin: false, listed: said, v: null, said: 0 }); R.acts.sort(function (a, b) { return a.e.t - b.e.t || (a.key > b.key ? 1 : -1); }); settle();
  };
  function judge(e, at) {
    var now = N.now();
    return WP.fair.judge(e, { r: R.r, st: R.log.indexOf(e) < 0 ? R.st : tally(R.r, R.log.filter(function (q) { return q !== e; })), recs: R.recs, wanted: job.wanted, at: at, deaf: N.deaf, exits: job.OUT, looks: TYPES,
      ago: function (id) { return id === N.uid ? (N.steady() ? 0 : 1e9) : now - (R.heard[id] || R.came); },
      last: function (id) { for (var k in R.r.sides) if (k !== id && R.r.sides[k] === R.r.sides[id] && !R.st.gone[k]) return false; return true; },
      holds: function (e) { var c = copy(e); return c ? c.holds : c === undefined && now - at > 900 ? false : null; },
      again: function (e) { return R.log.some(function (q) { return q !== e && q.k === 'ar' && q.u === e.u && q.t <= e.t && e.t - q.t < 1000; }); },
      visitor: function (n, t) { var p = crowd.people.filter(function (q) { return q.n === n && !q.net && !q.guard; })[0]; return p ? crowd.there(p, secs(t)) : null; } });
  }
  // does this one count, for now? null: wait
  function weigh(a, now, here) {
    var mine = a.e.u === N.uid, who = null, of = 0, yes = 0, no = 0, old = now - a.at;
    here.forEach(function (p) { if (p.uid === a.e.u) { who = p; return; } if (p.me || p.aw || p.dn || p.rd !== R.text || !R.r.sides[p.uid]) return; of++; if (p.ok[a.key]) yes++; else if (p.no[a.key]) no++; });
    if (mine && N.said(N.uid, a.key)) return !(no > yes && (yes + no > 1 || (a.e.k === 'ar' && N.deaf(a.e.t))));      // (an arrest made while your own line was down is for the others to say)
    // is it theirs at all? Their own entry says so. Of somebody who is not here any more, and of what you said before this page was opened anew, the others know
    a.listed = a.listed || N.said(a.e.u, a.key) || ((mine || !who) && a.old && (of ? yes * 2 > of : !mine)); if (!a.listed) { if (old > 4000) a.fin = true; return false; }
    if (a.old) a.v = null; else if (a.v !== true && (!a.said || old < 1000)) { a.v = judge(a.e, a.at); a.said++; }
    if (a.v === true) return no <= yes + 1;
    if (a.v === false) return of && old > 3000 ? yes > no : false;
    if (yes * 2 > of || (a.old && yes && yes >= no) || (!of && (a.old || old > 1000))) return true; return old > 3000 ? !(no > 1 && no > yes) : a.on;
  }
  function turn(a, on) {
    var e = a.e, was = R.st, i = R.log.length, old = N.now() - e.t > 6000, p; a.on = on;
    if (on) { while (i > 0 && (R.log[i - 1].t > e.t || (R.log[i - 1].t === e.t && R.log[i - 1].key > e.key))) i--; R.log.splice(i, 0, e); } else R.log.splice(R.log.indexOf(e), 1);
    R.st = tally(R.r, R.log);
    if (on && e.k === 'ar' && !e.p && R.st.wrong > was.wrong) { p = crowd.people.filter(function (q) { return q.n === e.v && !q.net; })[0]; if (p) { i = crowd.there(p, secs(e.t)); crowd.seize(p, secs(e.t), +e.x || i.x, +e.z || i.z); crowd.rush(secs(e.t), i.x, i.z, 15, hash(e.key)); } }
    if (on && e.k === 'tp' && !old && R.side === 'g' && MAP.room[e.r]) job.tell(MAP.room[e.r], e.w === 'paint' ? 'paint' : 'sketch');
    sync(was, old);
  }
  function settle() {
    if (!R || R.done || R.settling) return; var r = R, now = N.now(), here = N.here(), ok = [], no = [], again = []; r.settling = true; r.settled = now;
    r.acts.forEach(function (a) {
      if (!a.fin && !r.done) { var on = weigh(a, now, here); if (on !== a.on) turn(a, on); if (now - a.at > 12000) a.fin = true; } if (a.e.u === N.uid) { if (a.listed && !N.said(N.uid, a.key)) again.push(a.key); return; }
      if (a.v === true || (a.on && (a.old || now - a.at > 13000))) ok.push(a.key); else if (a.v === false && a.listed && now - a.at > 1000) no.push(a.key);
    });
    r.settling = false; if (R !== r) return; if (again.length) N.adopt(again); ok = ok.slice(-100).join(); no = no.slice(-40).join(); if (ok !== r.ok || no !== r.no) { r.ok = ok; r.no = no; N.set({ ok: ok, no: no }); } ends(now, here);
  }
  // there is no way back from the end of a round: it is over once everybody else here has it so too, or has had a moment to say otherwise. Whoever has just come in waits until the whole log is here
  function ends(now, here) {
    var k = R.st.last; if (!R.st.over) { R.endAt = 0; return; } if (!R.endAt || R.end !== k) { R.endAt = now; R.end = k; }
    if (R.late && now - R.came < 5000 && (now - R.came < 1000 || now - R.news < 400)) return;
    if (now - R.endAt > 1500 || here.every(function (p) { return p.me || p.aw || p.dn || p.rd !== R.text || !R.r.sides[p.uid] || p.ok[k] || N.said(p.uid, k); })) finish();
  }
  // this screen's museum, made to agree
  function sync(was, old) {
    var st = R.st, thief = R.side === 't', me = N.uid, id, b, n, any = false;
    st.w.forEach(function (q, i) {
      var w = job.wanted[i], o = was.w[i]; w.by = q.by; if (q.step < 3 && w.fake && (w.fake.done || q.step < 2)) job.putBack(w); else if (q.step === 1 && w.step > 1) { w.step = 1; w.copy = null; }
      if (o.step > 1 && q.step < 2) w.v = w.drawn = null; w.step = q.step; if (q.step > 1 && q.v !== w.v) { w.v = q.v; w.copy = null; picture(w); }
      if (q.step > 2) { if (!w.fake) job.hang(w); if (!w.fake.done) { w.fake.done = true; w.fake.show(1); w.fake.roll.visible = false; } w.fake.hung = q.hung; w.fake.holds = job.lasting(q.holds); if (q.seen && !w.fake.noticed) w.fake.noticed = true; }
      if (old || q.step === o.step && q.seen === o.seen) return;
      if (q.step === 3 && o.step === 2 && thief && q.by !== me) job.toast(fill('{name} has a painting. Cover for them!', { name: nameOf(q.by) }));
      if (q.step === 4 && o.step === 3 && !st.over) { job.toast(thief ? (st.w.filter(function (z) { return z.step === 4; }).length > 1 ? 'Two pictures are out of the building.' : 'One picture is out of the building.') : 'A picture has left the building.', !thief); WP.sound.play(thief ? 'swap' : 'lost'); }
      if (q.seen && !o.seen) { job.noted(w.fake); WP.sound.play('found'); }
    });
    for (id in st.jail) {
      any = true; if (was.jail[id]) { if (id === me && was.over && !st.over && !job.pen) R.held = N.now() + 300; continue; } b = R.bodies[id]; n = R.bodies[st.jail[id].by];
      if (id === me) { R.spot = [pos.x, pos.z, M.me.root.rotation.y]; if (old) R.held = N.now() + 300; else if (!st.over) job.grabbed(n ? n.p : { x: pos.x, z: pos.z + 1 }); } else if (b) { b.p.jailed = true; b.hold = old ? 0 : 2.2; b.p.flee = null; }
      if (!old && id !== me) { job.toast(thief ? fill('{name} was caught.', { name: nameOf(id) }) : st.jail[id].by === me ? fill('You got {name}!', { name: nameOf(id) }) : fill('{guard} caught {name}!', { guard: nameOf(st.jail[id].by), name: nameOf(id) }), thief); if (st.jail[id].by !== me) WP.sound.play(thief ? 'oops' : 'got'); } job.forget();
    }
    for (id in was.jail) if (!st.jail[id] && id !== me) body(id);
    if (thief && was.jail[me] && !st.jail[me] && !(st.freed[me] > was.jail[me].t)) { R.held = 0; if (!st.over) job.let(R.spot); }       // (it did not happen after all)
    if (thief && old && st.look[me] !== was.look[me]) R.held = N.now() + 300;       // (caught and out again in one go: a page that came back)
    for (id in st.gone) if (!was.gone[id] && !old && id !== me && !st.over) job.toast(fill('{name} left the round.', { name: nameOf(id) }));
    if (!job.pen) job.barsUp(any); if (st.wrong > was.wrong && !old) { job.toast(thief ? 'They arrested the wrong person!' : 'That was a visitor!', !thief); if (thief) WP.sound.play('oops'); }
    job.arrests = WRONG - st.wrong; if (!st.over && !job.card) job.hud();
  }
  // what somebody painted, once all of it is here
  // the copy somebody painted, from its pieces. undefined: they are not all here. null: the picture it is a copy of is not (somebody has just come in)
  function copy(e) {
    if (e.copy) return e.copy; var w = job.wanted[e.i], s = '', r = R, l = String(e.im || '').split(',').slice(0, 8), i, q; if (!w) return undefined; for (i = 0; i < l.length; i++) { q = R.bits[l[i]]; if (!q || q.u !== e.u) return undefined; s += q.d; }
    if (!WP.ART.loaded(w.id)) { if (!w.waits) { w.waits = true; WP.ART.when(w.id, function () { w.waits = false; if (R === r) { pictures(); settle(); } }); } return null; } return e.copy = WP.easel.unpack(w.id, s);
  }
  function pictures() { job.wanted.forEach(picture); }
  function picture(w) {
    var e = null, c, f; if (!w || !w.v || w.step < 2 || w.drawn === w.v) return; R.log.forEach(function (q) { if (q.k === 'pt' && q.v === w.v && job.wanted[q.i] === w) e = q; }); if (!e) return; if (e.u === N.uid && w.copy && w.copy.like) return;
    if (!(c = copy(e))) return; w.drawn = w.v; w.copy = c; f = w.fake; if (f) { f.free(); job.fakes.splice(job.fakes.indexOf(f), 1); w.fake = null; job.hang(w); if (f.done) { w.fake.done = true; w.fake.show(1); w.fake.roll.visible = false; w.fake.hung = f.hung; w.fake.holds = f.holds; w.fake.noticed = f.noticed; } }
  }
  N.on.moved = moved; function moved(id, p) {
    var b = R && R.bodies[id], q, l, x, z; if (b && p.rid === R.id) R.heard[id] = N.now(); if (!b || p.rid !== R.id || !p.s) return; q = p.s.split(',').map(Number); if (q.length < 7 || q.some(function (v) { return !isFinite(v); })) return; x = q[0] / 100; z = q[1] / 100;
    if (!b.lag.note(p.ts, N.now())) return; if (!WP.fair.report(R.recs[id], N.now(), { t: p.ts, x: x, z: z, pose: q[3] | 0, at: q[5] | 0 }, R.st.jail[id], R.st.freed[id] || 0)) return;      // (somewhere they cannot have got to)
    l = b.snaps[b.snaps.length - 1]; if (l && Math.abs(l.x - x) + Math.abs(l.z - z) > 3) b.snaps = []; b.snaps.push({ t: p.ts, x: x, z: z, h: q[2] / 100 }); if (b.snaps.length > 40) b.snaps.shift();
    if (b.anim !== q[3]) b.busy = 0; b.anim = clamp(q[3] | 0, 0, ANIMS.length - 1); b.has = q[4] | 0; b.at = q[5] | 0; b.prog = clamp(q[6] / 20, 0, 1);
  }

  // ---- what js/heist.js asks
  function mine() { return R ? R.st.w.filter(function (w) { return w.step === 3 && w.by === N.uid; }).length : 0; }
  function busy(w) { var i = job.wanted.indexOf(w), k; for (k in R.bodies) if (!R.bodies[k].guard && R.bodies[k].at === i && ANIMS[R.bodies[k].anim] === 'kneel') return true; return false; }
  // the next step for this thief: the earliest that is still to do and that nobody is at; 3 with something to carry out; 4 when it is up to the others
  function next() { var s = 9; job.wanted.forEach(function (w) { if (w.step < 3 && !(w.step === 1 && busy(w))) s = Math.min(s, w.step); });
    if (s < 2 && mine()) return 3; if (!s && job.wanted.some(function (w, i) { return w.step === 2 && R.st.w[i].painter === N.uid; })) return 2;       // what is in your own hands first (like stage() in js/heist.js)
    if (s < 3) return s; return mine() ? 3 : job.wanted.some(function (w) { return w.step < 3; }) ? 1 : 4; }
  function lost() { return R.st.w.some(function (w) { return w.step === 3 && w.seen; }); }
  function prog(w, dt) { var i = job.wanted.indexOf(w), k, b, far = 0; for (k in R.bodies) { b = R.bodies[k]; if (!b.guard && b.at === i && ANIMS[b.anim] === 'reach') far = Math.max(far, b.prog); } return far > 0 ? w.prog + (far - w.prog) * (1 - Math.exp(-dt * 9)) : Math.max(0, w.prog - dt * 0.64); }

  function step(dt) {
    var k, b, p, o, d, now = N.now(), i; if (!R) return;
    for (k in R.bodies) {
      b = R.bodies[k]; p = b.p; o = b.out; if (R.st.gone[k] || !NetSmooth.sample(b.snaps, b.lag.time(now), o, ['x', 'z'], ['h'], 200)) { p.x = p.z = -60; continue; }
      d = Math.sqrt((o.x - p.x) * (o.x - p.x) + (o.z - p.z) * (o.z - p.z)); if (d > 3) p.go = 0; else p.go += (d / dt - p.go) * (1 - Math.exp(-dt * 10)); p.x = o.x; p.z = o.z; p.yaw = Math.atan2(Math.sin(o.h), Math.cos(o.h));
      if (b.hold > 0) b.hold -= dt; p.ctl.anim = b.hold > 0 ? 'caught' : ANIMS[b.anim]; p.tube = !!(b.has & 1); p.pad = !!(b.has & 2); p.easel = !!(b.has & 4); b.busy += dt;
      // somebody standing at a painting admires it, exactly like the visitors
      if (p.go > 0.28) b.still = 0; else if (!b.still) { b.still = 1; p.leg.t1 = crowd.time(); p.leg.place.kind = !b.guard && at(p) ? 'art' : ''; }
      // hands on a painting: what they painted comes up over it here too
      if (!b.guard && b.at >= 0 && ANIMS[b.anim] === 'reach' && job.wanted[b.at] && job.wanted[b.at].step === 2 && !job.wanted[b.at].fake) job.hang(job.wanted[b.at]);
    }
    if (R.held && now > R.held && view !== 'brief' && !R.done) { R.held = 0; if (R.side === 't') job.become('thief', lookOf(N.uid)); if (R.st.jail[N.uid] && !job.pen) job.lockUp(); }
    send(now); if (now - R.settled > 150) settle(); if (!R || R.done) return; if (now < R.r.t0) M.keys.act = false;          // you may walk about before it starts, no more
    if (R.side === 't') { if (job.act() === 'paint') { R.paint += dt; if (R.paint > 7) { R.paint = 0; heard('paint'); } } else R.paint = 0; } else witnesses();
    if (now > R.r.t0 + R.r.close * 1000 + 1200) { R.st.over = R.st.over || closing(R.st); finish(); return; }
    if ((R.tick += dt) > 1) { R.tick = 0; look(); }
    if (view === 'brief') { i = Math.ceil((R.r.t0 - now) / 1000); if (i <= 0) play(); else { put($('netReady'), fill('Ready', {}) + ' \u00b7 ' + i); } } else if (!R.started) { i = Math.ceil((R.r.t0 - now) / 1000); if (i <= 0) { R.started = true; WP.twist.count(); if (!job.today('Go!')) job.toast('Go!'); WP.sound.play('swap'); } else if (R.count !== i) { R.count = i; job.toast(fill('Starts in {n}', { n: i })); } }
  }
  function at(p) { return M.world.pictures.some(function (q) { var x = p.x - q.x, z = p.z - q.z, off = x * q.nx + z * q.nz; return off > 0.3 && off < 3 && Math.abs(x * q.nz - z * q.nx) < q.w / 2 + 0.5; }); }
  // what this screen knows of me, in the same way as of the others
  function mark(now, a, w) { if (a === undefined) { a = Math.max(0, ANIMS.indexOf(job.pose ? job.pose.anim : null)); w = job.at(); } WP.fair.report(R.recs[N.uid], now, { t: now, x: pos.x, z: pos.z, pose: a, at: w === undefined ? -1 : w }, R.st.jail[N.uid], R.st.freed[N.uid] || 0); }
  function send(now) {
    var g = job.gear, pose = job.pose, a = Math.max(0, ANIMS.indexOf(pose ? pose.anim : null)), w = job.at(), s = [Math.round(pos.x * 100), Math.round(pos.z * 100), Math.round(M.me.root.rotation.y * 100), a, (g.tube ? 1 : 0) + (g.pad ? 2 : 0) + (g.easel ? 4 : 0), w === undefined ? -1 : w, w >= 0 && job.wanted[w] ? Math.round(clamp(job.wanted[w].prog, 0, 1) * 20) : 0].join(',');
    if (s !== R.sent) { R.sent = s; R.changed = now; } if (now - R.sentAt < (now - R.changed < 500 ? 80 : 700)) return; R.sentAt = now; mark(now, a, w); N.set({ s: s });
  }
  // a visitor near enough to see a thief at it waits for a guard to come by (js/heist.js: witness, listen). Worked out by each guard's own screen
  function witnesses() {
    var k, b, p, a, best, bd; for (k in R.bodies) {
      b = R.bodies[k]; a = ANIMS[b.anim]; if (b.guard || b.p.jailed || b.busy < 1 || (a !== 'sketch' && a !== 'kneel' && (a !== 'reach' || b.at < 0)) || b.told === a + b.at) continue; p = b.p; best = null; bd = 81;
      crowd.people.forEach(function (q) { var d = (q.x - p.x) * (q.x - p.x) + (q.z - p.z) * (q.z - p.z); if (q.guard || q.net || q.trip || q.gone || d >= bd || !job.line(q.x, q.z, p.x, p.z)) return; bd = d; best = q; });
      if (best && MAP.at(p.x, p.z) && job.witness(best, p.id, a === 'kneel' ? 'paint' : a === 'reach' ? 'swap' : 'sketch', MAP.at(p.x, p.z))) b.told = a + b.at;
    }
  }
  // nobody else on their side is here just now (two on one line drop together: neither is a reason to give up the other)
  function lastOf(id) { for (var k in R.r.sides) if (k !== id && R.r.sides[k] === R.r.sides[id] && !R.st.gone[k] && !R.missing[k]) return false; return true; }
  // once a second, by whoever has been here longest (and then, should that page say nothing, the next): who has gone, and is it over?
  function look() {
    // without an answer from the server it is you who has gone, not everybody else: say nothing about them, least of all later, when the line is back
    if (!N.steady()) { R.missing = {}; R.off = {}; if (++R.silent === 3) job.toast('You lost the connection. Trying again\u2026', true); return; } R.silent = 0;
    if (R.st.gone[N.uid] && N.now() - R.cried > 3000) { R.cried = N.now(); say({ k: 'bk' }); }      // they gave you up while you were away (another app, a dead spot), and here you are
    var here = N.here(), turn = here.filter(function (p) { return p.rid === R.id && !p.aw; }).map(function (p) { return !!p.me; }).indexOf(true), id, on;
    for (id in R.r.sides) {                             // everybody is told at once; the round itself waits a little, in case they come back
      if (id === N.uid || R.st.gone[id]) { delete R.off[id]; continue; } on = here.some(function (p) { return p.uid === id && p.rid === R.id; });
      if (on) { if (R.off[id] > 1) job.toast(fill('{name} is back.', { name: nameOf(id) })); delete R.off[id]; } else if ((R.off[id] = (R.off[id] || 0) + 1) === 2) job.toast(fill('{name} lost the connection.', { name: nameOf(id) }), true);
    }
    if (turn < 0) { R.missing = {}; return; }
    for (id in R.r.sides) { if (id === N.uid || R.st.gone[id]) continue; if (here.some(function (p) { return p.uid === id && p.rid === R.id; })) { R.missing[id] = 0; continue; } if ((R.missing[id] = (R.missing[id] || 0) + 1) > (lastOf(id) ? 60 : 12) + turn * 5) {   // (the last thief or guard there is gets a minute: the round would be over for everybody, and a phone call takes that long)
        R.missing[id] = 0; say({ k: 'gn', p: id }); } }
  }
  function finish() {
    if (R.done) return; R.done = true; var o = R.st.over, won = o.win === R.side; job.arrests = WRONG - R.st.wrong; job.finish(); if (won) job.pose = { anim: 'cheer', yaw: null }; WP.sound.play(won ? 'away' : 'caught'); job.toast(o.win === 't' ? 'The thieves win!' : 'The guards win!', !won);
    if (N.round && N.round.id === R.id && !N.round.over) N.over(o.win + ' ' + o.why); N.set({ dn: 1 }); ended[R.text] = N.now(); clearTimeout(R.card); var id = R.id; R.card = setTimeout(function () { if (!R || R.id !== id) return; view = 'end'; job.open(card); show(); }, 2400); if (document.exitPointerLock) try { document.exitPointerLock(); } catch (e) {}
  }

  // ---- your own side: their names over their heads, and on the map
  function mates() { var l = [], k; for (k in R.bodies) if (R.bodies[k].guard === (R.side === 'g') && !R.st.gone[k] && R.bodies[k].p.x > -50) l.push(R.bodies[k]); return l; }
  function tags(pin) {
    if (!R) return; var on = !job.card && !R.done, l = mates(); for (var k in R.bodies) { var b = R.bodies[k], yes = on && l.indexOf(b) >= 0; if (yes && !b.tag) { b.tag = el('i', 'tag', nameOf(k)); b.tag.setAttribute('data-noi18n', ''); $('badges').appendChild(b.tag); } if (!b.tag) continue; if (b.tag.__on !== yes) { b.tag.__on = yes; b.tag.classList.toggle('on', yes); } if (yes) pin(b.tag, b.p, 1); }
  }
  function marks(g, X, Z, r) { if (!R) return; mates().forEach(function (b) { g.fillStyle = '#fff'; g.strokeStyle = MAP.PAL.ink; g.lineWidth = r * 0.5; g.beginPath(); g.arc(X(b.p.x), Z(b.p.z), r, 0, 7); g.fill(); g.stroke(); }); }

  // ==================================================================== the card
  var view = 'door', busyNow = false, shownKey = '', side = 't', PARTS = { door: $('netDoor'), room: $('netRoom'), brief: $('netBrief'), end: $('netEnd') };
  function name() { return N.clean($('netName').value); }
  function saved() { var n = null; try { n = localStorage.getItem('wetpaint:name'); } catch (e) {} return N.clean(n) || 'Player ' + Math.floor(10 + Math.random() * 90); }
  function error(t) { put($('netErr'), t || ''); $('netErr').hidden = !t; }
  function title(t, s) { put($('netT'), t); $('netT').hidden = !t; put($('netS'), s || ''); $('netS').hidden = !s; }
  function show() {
    for (var k in PARTS) PARTS[k].hidden = k !== view; card.className = view + (R && view !== 'room' && view !== 'door' ? (R.side === 'g' ? ' guard' : ' thief') : ''); $('netBack').hidden = view === 'brief' || view === 'end'; $('netNameRow').hidden = view !== 'door' && view !== 'room'; shownKey = '';
    if (view === 'door') title('Play with friends', 'Thieves against guards, for two to eight players.'); else if (view === 'room') room(); else if (view === 'brief') brief(); else if (view === 'end') results(); put($('netBack'), view === 'room' ? 'Leave the room' : 'Back'); card.scrollTop = 0;
  }
  function wait(on) { busyNow = on; ['netMake', 'netJoin'].forEach(function (id) { $(id).disabled = on; }); put($('netMake'), on ? 'Connecting\u2026' : 'Make a room'); }
  function enter(code) {                               // no code: a room of your own
    if (busyNow) return; error(''); wait(true); began = {}; met = {}; ended = Object.create(null); remember();
    N.ready().then(function () { return code || spare(0); }).then(function (c) { side = 't'; return N.join(c, { n: name() || saved(), sd: side, wr: WP.guardWear(), nw: WP.twist.green() ? 1 : null }); }).then(function () {
      wait(false); cameIn = N.now(); try { history.replaceState(null, '', location.pathname + location.search + '#wp-' + N.room); } catch (e) {} var l = N.here(), t = l.filter(function (p) { return p.sd === 't' && !p.me; }).length, g = l.filter(function (p) { return p.sd === 'g'; }).length; if (t > g) { side = 'g'; N.set({ sd: 'g' }); }
      consider(); if (!R) { view = 'room'; show(); }
    }).catch(function (e) { wait(false); error(e && e.message || 'Could not reach the game server. A school or work network may be blocking it.'); });
  }
  // a new room's code: seven letters and numbers that can't be misread for one another, and no p, which starts a party's code
  function fresh() { var abc = 'abcdefghjkmnqrstuvwxyz23456789', c = ''; crypto.getRandomValues(new Uint32Array(7)).forEach(function (n) { c += abc.charAt(n % abc.length); }); return c; }
  function spare(n) { var c = fresh(); return N.count(c).then(function (k) { return k && n < 6 ? spare(n + 1) : c; }); }
  function remember() { var n = name(); if (!n) { n = saved(); } $('netName').value = n; try { localStorage.setItem('wetpaint:name', n); } catch (e) {} }

  function room() {
    var l = N.here(), cur = current(), on = !!cur && !(R && R.text === cur), th = l.filter(function (p) { return p.sd === 't'; }), gd = l.filter(function (p) { return p.sd === 'g'; }), host = l[0], key = l.map(function (p) { return p.uid + p.sd + p.n + p.aw + !!playing(p); }).join() + on + N.up + L.get(); if (view !== 'room' || key === shownKey) return; shownKey = key;
    title('', ''); put($('netNo'), N.room || ''); [[th, 'netTh', 't'], [gd, 'netGd', 'g']].forEach(function (q) { var ul = empty($(q[1])); q[0].forEach(function (p) { var li = el('li', p.me ? 'me' : ''), n = el('b', '', p.n); n.setAttribute('data-noi18n', ''); li.appendChild(n); if (p.me) li.appendChild(el('span', '', 'you')); ul.appendChild(li); }); });
    [['netBeT', 't', 'Be a thief'], ['netBeG', 'g', 'Be a guard']].forEach(function (q) { var b = $(q[0]); b.setAttribute('aria-pressed', side === q[1]); put(b, side === q[1] ? 'You are here' : q[2]); });
    var ok = l.length > 1 && th.length && gd.length, first = host && host.me; $('netGo').hidden = !first || on; $('netGo').disabled = !ok; put($('netWait'), L.t(!N.up ? 'You lost the connection. Trying again\u2026' : on ? 'A round is on. You are in the next one.' : l.length < 2 ? 'Send your friends the link, or tell them the code.' : !gd.length ? 'Somebody has to be a guard.' : !th.length ? 'Somebody has to be a thief.' : first ? 'Everybody is ready when you are.' : fill('Waiting for {name} to start.', { name: host.n })));
  }
  N.on.people = function () { consider(); settle(); if (view === 'room') { shownKey = N.up ? shownKey : ''; room(); } };
  N.on.lists = function () { consider(); settle(); if (view === 'room') room(); };
  N.on.line = function (up) { shownKey = ''; room(); if (R && !R.done && !up) job.toast('You lost the connection. Trying again\u2026', true); };
  N.on.round = function () { consider(); if (view === 'room') { shownKey = ''; room(); } };

  function start() {
    var l = N.here(), sides = {}, n = 0, r; if (!N.host() || current()) return; l = l.filter(function (p) { return !playing(p); }); l.forEach(function (p) { sides[p.uid] = p.sd; if (p.sd === 't') n++; }); if (!n || n === l.length) return; WP.sound.play('tap');
    r = { id: Math.random().toString(36).slice(2, 10), t0: Math.round(N.now()) + SOON, seed: Math.floor(Math.random() * 1e9), tw: WP.twist.green() || l.some(function (p) { return p.nw; }) ? '' : WP.twist.pick(N.round && N.round.tw), ids: job.pick().map(function (p) { return p.id; }), close: SHUTS[Math.min(n, SHUTS.length - 1)], sides: sides }; N.start(r).catch(function () {}); begin(JSON.stringify(r));
  }
  function pics(box, end) {
    empty(box); job.wanted.forEach(function (w, i) { var q = R.st.w[i], by = q.painter === N.uid ? 'Your fake: {n}%' : fill('{n}%, by {name}', { name: nameOf(q.painter) }); box.appendChild(job.shown(w, end ? ((q.step === 4) === (R.side === 't') ? 'got' : 'not') : '', end ? by : '')); });
  }
  function brief() {
    var t = R.side === 't', with_ = uids(R.r, R.side).filter(function (id) { return id !== N.uid; }).map(nameOf); title(t ? 'You are a thief' : 'You are a guard', t ? 'Steal these three before the museum shuts. You look like any other visitor.' : 'Somebody is going to steal these. Catch the thieves, not the visitors.');
    pics($('netPics')); var ul = empty($('netTold')); if (job.twist) { var tw = el('li', 'today', job.twist.line()); tw.setAttribute('data-noi18n', ''); ul.appendChild(tw); } (t ? [fill('You are wearing: {look}', { look: L.t(job.LOOKS[lookOf(N.uid)]) }), L.t('Two out when the museum shuts is enough to win.')] : [fill('Catches to win: {n}. Wrong arrests allowed: {m}.', { n: R.st.need, m: WRONG - 1 }), L.t('If two are gone when the museum shuts, the thieves win.')]).concat(with_.length ? [fill('With you: {names}', { names: with_.join(', ') })] : []).forEach(function (s) { ul.appendChild(el('li', '', s)); }); $('netReady').focus({ preventScroll: true });
  }
  function play() { if (view !== 'brief') return; view = 'play'; job.shut(); job.hud(); if (!document.body.classList.contains('touch')) job.go(); }
  function results() {
    var o = R.st.over, won = o.win === R.side, WHY = { all: 'All three paintings are out of the building.', wrong: 'The guards arrested three visitors.', caught: fill('They made {n} catches.', { n: R.st.caught }), shut: o.win === 't' ? 'Two paintings were out when the museum shut.' : 'The museum shut before the thieves were done.', left: o.win === 't' ? 'There are no guards left.' : 'There are no thieves left.' };
    card.classList.toggle('bad', !won); title(o.win === 't' ? 'The thieves win!' : 'The guards win!', WHY[o.why]); pics($('netGot'), true); var ul = empty($('netWho'));
    uids(R.r, 't').forEach(function (id) { var li = el('li'), n = el('b', '', nameOf(id)), c = R.st.times[id] || 0, k = R.st.took[id] || 0; n.setAttribute('data-noi18n', ''); li.appendChild(n); li.appendChild(el('span', '', (k ? fill('out with {n}', { n: k }) + ', ' : '') + (c ? c === 1 ? L.t('caught once') : fill('caught {n} times', { n: c }) : L.t('never caught')))); ul.appendChild(li); }); $('netAgain').focus({ preventScroll: true });
  }
  // back to the lobby, on the other side
  function lobby() { if (R) { side = R.side === 't' ? 'g' : 't'; stop(); } N.follow(null); N.set({ rid: null, rd: null, dn: null, ok: null, no: null, s: null, sd: side, nw: WP.twist.green() ? 1 : null }); view = 'room'; job.list(); job.open(card); show(); }
  function quit() { if (R && !R.done) say({ k: 'gn', p: N.uid }); stop(); N.leave(); view = 'door'; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} if (guest) { location.href = '/e63334287a3deaa3/'; return; } job.list(); }
  function open(code) { view = N.room ? 'room' : 'door'; if (!$('netName').value) $('netName').value = saved(); error(''); job.open(card); show(); if (code) { $('netCode').value = code; enter(code); } else if (view === 'door') $('netMake').focus({ preventScroll: true }); }

  $('netMake').addEventListener('click', function () { WP.sound.play('tap'); enter(''); });
  // seven letters and numbers. A Back Room party's code is p and six more (party.js types it into this form once the page has loaded)
  function code(t) { t = String(t).toLowerCase().replace(/[^a-z0-9]/g, ''); return t.length === 7 ? t : ''; }
  $('netForm').addEventListener('submit', function (e) { e.preventDefault(); var c = code($('netCode').value); if (!c) { error('Type the whole code of the room.'); return; } WP.sound.play('tap'); if (N.room !== c) enter(c); });
  $('netName').addEventListener('change', function () { remember(); if (N.room) { N.set({ n: name() }); shownKey = ''; room(); } });
  [['netBeT', 't'], ['netBeG', 'g']].forEach(function (q) { $(q[0]).addEventListener('click', function () { if (side === q[1]) return; WP.sound.play('tap'); side = q[1]; N.set({ sd: side }); shownKey = ''; room(); }); });
  $('netCopy').addEventListener('click', function () { var b = this, u = location.origin + location.pathname + '#wp-' + N.room; function done() { put(b, 'Link copied'); setTimeout(function () { put(b, 'Copy invite link'); }, 1800); } if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(done, function () { window.prompt('', u); }); else window.prompt('', u); });
  $('netGo').addEventListener('click', start); $('netReady').addEventListener('click', play); $('netAgain').addEventListener('click', function () { WP.sound.play('tap'); lobby(); });
  $('netBack').addEventListener('click', function () { WP.sound.play('tap'); if (view === 'room') quit(); else if (guest) location.href = '/e63334287a3deaa3/'; else { error(''); job.open(); job.list(true); } });
  document.addEventListener('backroom:lang', function () { if (!card.hidden) show(); });
  WP.online = { open: open, tally: tally, now: function () { return R; }, view: function () { return view; }, RULES: { WRONG: WRONG, LOCK: LOCK, SHUTS: SHUTS, SOON: SOON } };
  var m = /^#wp-([a-z0-9]{7})$/.exec(location.hash); if (m) open(m[1]); else if (guest) open();
  if (!busyNow) $('netJoin').disabled = false;          // off in the page until here: a press before this file is in would load the page again
})();
