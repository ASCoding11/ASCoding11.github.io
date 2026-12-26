/*
 * Talk (RP.Talk): people saying things to each other, in the street, in a car, by phone. It runs written scenes line by line,
 * lets a crash or something more important cut in and then picks up again, offers choices, and plays a voice where there is one.
 *
 * WRITING. Scenes stand in js/story/lines/<mission>.js as plain text, the Spanish straight under each line:
 *
 *   RP.Talk.write('borrowed-time', `
 *   == open story                         a scene, 'borrowed-time/open'. Words after the name: story, chat (as it is), bark: how
 *                                         important; once; any (a different one of its versions each time); cool=20 (s between)
 *   odell phone: Where are you?           who, by what (phone radio loud tape, or nothing: in person), (mood)
 *     > ¿Dónde estás?
 *   jonah (caught): Traffic.
 *     > Tráfico.
 *   [wait 0.8]                            also: [do gate 2] tells the mission · [set told] [set !told] · [save met] stays in the save
 *   {?told} odell phone: ...              only when told is set; {?!told}, {?a !b}. Works on any line, action or answer
 *   ? 8                                   a choice, with 8 s to make it. - an answer, * the one that's taken when time runs out
 *   - Tell him the truth -> truth         plays scene 'truth' of this mission, then goes on below. No arrow: just goes on
 *     > Dile la verdad
 *   * Say nothing
 *     > No digas nada
 *   ! The vault gets power at ten past four.   never said: what the slide shows when the player skips the scene (js/story/skip.js).
 *     > La bóveda recibe luz a las cuatro y diez.   It belongs to its part: from the start or the last question to the next one or the end
 *   == open~2                             a second version, for when open has been heard already (a retry). ~3 and so on
 *   `);
 *
 * A line that ends in — is cut off by the next one. Never write names of keys into a line. Under 110 letters a line.
 *
 * USING.  RP.Talk.play('borrowed-time/open', { do: { gate: function (n) {} }, then: fn }) -> a run: { done, stop() }
 *         RP.Talk.bark('crash')  a short shout of the mission's own, or from 'any'; dropped when somebody is talking
 *         RP.Talk.as.odell = actor   who that is in the world just now (its mouth moves, and you have to be near enough)
 *         RP.Talk.flag(name), .set(name, v)   what the scenes know · .forget(mission) when a mission is over
 *         RP.Talk.busy(min)  somebody is talking (at least that important: 0 bark, 1 chat, 2 story) · .hush() stops everything
 *         RP.Talk.ready(mission) loads its voices · .skip() goes to the next line (the Use key does, in a scene that holds you: .scene()) · .pick(i) answers · .check() lists mistakes
 *         RP.Talk.short()  leaves the scene that holds you: the slide, then all it does ([do], [set], [save]) at once, up to its next question (js/story/skip.js)
 *         .ahead(run) what is still to be said up to there · .rush(run) does it without saying it · .asks(run) a question is up · .mute() cuts the voice off
 * EVENTS  'line' { who, name, text, via, mood, dur } or null (HUD) · 'choice' { opts: [text], left, time } or null · 'talk' name, args
 *         'speech' true/false (the mix makes room). Without RP.HUD.line it uses 'sub'; without RP.HUD.choice it shows its own box.
 * VOICES  assets/story/voice/<en|es>.json says, for each mission, which file and where in it each line is; no file, no voice: then
 *         a line lasts as long as it takes to read. Made by tools/story/voice.py. They're synthetic, not actors.
 */
(function () {
  'use strict';
  var T = RP.Talk = { S: {}, as: {}, run: null, wait: [], heard: {}, last: {}, flags: {}, now: null, hold: 0, t: 0, errors: [], choice: null, voices: {}, bufs: {} };
  T.NAMES = { buyer: 'Customer', mara: 'Mara', jonah: 'Jonah', odell: 'Odell', nell: 'Nell', dov: 'Dov', fenn: 'Fenn', hale: 'Hale', marlow: 'Marlow', stroud: 'Stroud', walter: 'Walter', pete: 'Pete', cole: 'Cole', philippa: 'Philippa', bestman: 'Best man', usher: 'Usher', usher2: 'Gerald', guard: 'Guard', clerk: 'Clerk', desk: 'Receptionist', guest: 'Guest', scanner: 'Patrol radio', bastion: 'Bastion radio', officer: 'Officer', gus: 'Gus', boyle: 'Boyle', pike: 'Pike', crew: 'Crew', news: 'News', host: 'Host', fare: 'Passenger', auctioneer: 'Auctioneer', seller: 'Seller', captain: 'Captain', someone: 'Someone', leonard: 'Leonard', skip: 'Skip', ray: 'Ray', enzo: 'Enzo', finch: 'Finch', cyril: 'Cyril', bernard: 'Bernard', milton: 'Milton', alma: 'Alma', lou: 'Lou', stan: 'Stan', theo: 'Theo', ruth: 'Ruth', ida: 'Ida', winnie: 'Winnie', sal: 'Sal', carmine: 'Carmine', bea: 'Bea', ines: 'Ines', vell: 'Mr. Vell', osk: 'Mr. Osk', dot: 'Dot', amos: 'Amos', vera: 'Vera', otto: 'Otto', edith: 'Edith', lyle: 'Lyle', boyd: 'Boyd', marisol: 'Marisol' };
  var PRIO = { bark: 0, chat: 1, story: 2 }, VIA = { phone: 1, radio: 1, loud: 1, tape: 1, wall: 1 };   // (wall: whispered to the tiles of the arch under Grand Central, and heard in the corner across)
  var FAR = 20;                       // m: further than this a person can't be heard; the scene waits for you
  var READ = 15.5, LEAST = 1.15;      // letters a second to read by, and the shortest line, s

  // ------------------------------------------------------------------ writing: text -> scenes
  function bad(at, msg) { T.errors.push(at + ': ' + msg); }
  function cond(s) { var m = /^\{\?([^}]*)\}\s*/.exec(s); return m ? [s.slice(m[0].length), m[1].trim().split(/\s+/)] : [s, null]; }
  T.write = function (mission, text) {
    var sc = null, prev = null, ask = null, es = {}, L = text.split('\n');
    L.forEach(function (raw, i) {
      var s = raw.trim(), at = mission + ':' + (i + 1), m, c; if (!s || s[0] === '#') return;
      if (s.slice(0, 2) === '==') {
        var w = s.slice(2).trim().split(/\s+/), key = mission + '/' + w[0]; if (T.S[key]) bad(at, 'scene ' + key + ' written twice');
        sc = T.S[key] = { key: key, of: mission, L: [], prio: 1, at: at }; prev = ask = null;
        w.slice(1).forEach(function (o) { if (PRIO[o] != null) sc.prio = PRIO[o]; else if (o === 'once' || o === 'any') sc[o] = true; else if ((m = /^cool=([\d.]+)$/.exec(o))) sc.cool = +m[1]; else bad(at, 'what is "' + o + '"?'); });
        return;
      }
      if (!sc) return bad(at, 'a line before any scene');
      if (s[0] === '>') { if (!prev || prev.es) return bad(at, 'Spanish with nothing above it'); prev.es = s.slice(1).trim(); es[prev.en] = prev.es; return; }
      c = cond(s); s = c[0];
      if (s[0] === '!') { ask = null; prev = { sum: true, en: s.slice(1).trim(), when: c[1], at: at }; sc.L.push(prev); return; }   // (never said: the slide shows it when the scene is skipped)
      if (s[0] === '[') {
        m = /^\[(\w+)\s*([^\]]*)\]$/.exec(s); if (!m || !/^(wait|do|set|save|go|stop)$/.test(m[1])) return bad(at, 'unknown action ' + s);
        sc.L.push({ act: m[1], arg: m[2].trim(), when: c[1], at: at }); prev = ask = null; return;
      }
      if (s[0] === '?') { ask = { ask: [], time: parseFloat(s.slice(1)) || 0, when: c[1], at: at }; sc.L.push(ask); prev = null; return; }
      if ((s[0] === '-' || s[0] === '*') && ask) {
        m = /^[-*]\s*(.*?)(?:\s*->\s*(\S+))?$/.exec(s); prev = { en: m[1], to: m[2] ? (m[2].indexOf('/') < 0 ? mission + '/' : '') + m[2] : null, def: s[0] === '*', when: c[1], at: at }; ask.ask.push(prev); return;
      }
      m = /^(\w+)(?: (phone|radio|loud|tape|wall))?(?: \(([^)]*)\))?: (.+)$/.exec(s); if (!m) return bad(at, "can't read: " + s);
      if (!T.NAMES[m[1]]) bad(at, 'who is ' + m[1] + '?');
      ask = null; prev = { who: m[1], via: m[2] || null, mood: m[3] || null, en: m[4], when: c[1], at: at }; sc.L.push(prev);
    });
    if (window.BackRoomLang) BackRoomLang.add(es);
  };
  T.hash = function (who, s) { var h = 2166136261, i; s = who + '|' + s; for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  // everything wrong with what has been written: [] when all is well (tests/story-check.js)
  T.check = function () {
    var E = T.errors.slice(), k;
    for (k in T.S) T.S[k].L.forEach(function (l) {
      (l.ask || (l.en ? [l] : [])).forEach(function (x) {
        if (!x.es) E.push(x.at + ': no Spanish'); if (x.en.length > 110) E.push(x.at + ': ' + x.en.length + ' letters, too long'); if (x.es && x.es.length > 130) E.push(x.at + ': Spanish too long (' + x.es.length + ')');
        if (x.to && !T.S[x.to]) E.push(x.at + ': no scene ' + x.to);
      });
      if (l.ask) { if (l.ask.length < 2 || l.ask.length > 4) E.push(l.at + ': ' + l.ask.length + ' answers'); if (l.time && !l.ask.some(function (o) { return o.def; })) E.push(l.at + ': no answer for when time runs out'); }
      if (l.act === 'go' && !T.S[(l.arg.indexOf('/') < 0 ? T.S[k].of + '/' : '') + l.arg]) E.push(l.at + ': no scene ' + l.arg);
    });
    return E;
  };

  // ------------------------------------------------------------------ what the scenes know
  function saved() { return RP.part('story', { flags: {} }).flags; }
  T.flag = function (n) { return n in T.flags ? T.flags[n] : saved()[n]; };
  T.set = function (n, v) { T.flags[n] = v === undefined ? true : v; };
  T.save = function (n, v) { saved()[n] = v === undefined ? true : v; RP.writeSave(); };
  function ok(w) { return !w || w.every(function (n) { return n[0] === '!' ? !T.flag(n.slice(1)) : !!T.flag(n); }); }
  T.forget = function (m) { for (var k in T.heard) if (k.indexOf(m + '/') === 0) { delete T.heard[k]; delete T.last[k]; } T.flags = {}; };

  // ------------------------------------------------------------------ choosing what to play
  function versions(key) { var L = T.S[key] ? [T.S[key]] : [], i = 2; while (T.S[key + '~' + i]) L.push(T.S[key + '~' + i++]); return L; }
  function choose(key) {
    var V = versions(key); if (!V.length) { console.error('[talk] no scene ' + key); return null; } var n = T.heard[key] || 0, a = V[0];
    if (a.once && n >= V.length) return null; if (a.cool && T.last[key] != null && T.t - T.last[key] < a.cool) return null;
    var i = Math.min(n, V.length - 1); if (a.any && V.length > 1) {                                                // every one once before any comes back, and never the same twice running
      var b = T.last[key + '#']; if (!b || !b.length) { b = V.map(function (x, j) { return j; }).filter(function (j) { return j !== T.last[key + '=']; }); T.last[key + '#'] = b; } i = b.splice(Math.floor(Math.random() * b.length), 1)[0]; T.last[key + '='] = i;
    }
    T.heard[key] = n + 1; T.last[key] = T.t; return V[i];
  }
  T.play = function (key, o) {
    o = o || {}; var P = T.S[key] ? T.S[key].prio : 1, r = { key: key, o: o, prio: o.prio == null ? P : o.prio, i: 0, up: [], done: false, stop: function () { end(r, true); } };
    if (!r.prio && T.busy(0)) { r.done = true; return r; }                    // a shout never waits for its turn
    r.sc = choose(key); if (!r.sc) { r.done = true; if (o.then) o.then(false); return r; }
    r.L = r.sc.L; if (!T.bufs[lang() + '/' + r.sc.of]) T.ready(r.sc.of);
    if (!T.run) T.run = r; else if (r.prio > T.run.prio) { cut(); if (T.run.prio) T.wait.unshift(T.run); else close(T.run); T.run = r; } else { T.wait.push(r); T.wait.sort(function (a, b) { return b.prio - a.prio; }); }
    return r;
  };
  // (the mission's own before anybody's; <name>m is Mara's, when you are her)
  T.bark = function (name) {
    var m = RP.G.mission && RP.G.mission.id, her = RP.G.player && RP.G.player.who === 'mara', k = [m && her && m + '/' + name + 'm', m && m + '/' + name, her && 'any/' + name + 'm', 'any/' + name].filter(function (q) { return q && T.S[q]; })[0]; return k ? T.play(k, { prio: 0 }) : null;
  };
  T.busy = function (min) { return !!(T.run && T.run.prio >= (min || 0)); };
  // the old HUD keeps up to two subtitles: take ours down when the next line comes, or when the talk stops
  function unsub() { var L = RP.HUD && !RP.HUD.line && RP.HUD.subs; if (L && T.shown) L.forEach(function (s) { if (s.text === T.shown) s.t = 0; }); T.shown = ''; }
  T.hush = function () { unsub(); cut(); if (T.run) close(T.run); T.wait.forEach(close); T.wait = []; T.run = null; ask(null); T.hold = 0; };
  function close(r) { r.done = true; r.dead = true; }
  function end(r, stopped) {
    if (r.done) return; r.done = true; if (T.run === r) { cut(); ask(null); T.run = T.wait.shift() || null; if (T.run) T.hold = Math.max(T.hold, 0.5); } else T.wait = T.wait.filter(function (x) { return x !== r; });
    if (!stopped && r.o.then) r.o.then(true);
  }

  // ------------------------------------------------------------------ one line after another
  function where(id) { var a = T.as[id]; if (!a) return null; return a.pos || a.position || (a.root && a.root.position) || null; }
  // (somebody of ours whom you have driven away from doesn't wait to be come back to: they ring you up and go on)
  var OURS = { nell: 1, odell: 1, fenn: 1, dov: 1, jonah: 1, mara: 1 };
  function rings(l) { var p = RP.G.player, w = l.via || !OURS[l.who] || !p || !p.car || p.who === l.who ? null : where(l.who); return !!w && !(T.as[l.who].car && T.as[l.who].car === p.car) && Math.hypot(w.x - p.pos.x, w.z - p.pos.z) > FAR * 1.5; }
  function near(l) {
    var p = RP.G.player, w = l.via ? null : where(l.who); if (!w || !p || p.who === l.who) return true; if (p.car && T.as[l.who].car === p.car) return true;
    var dx = w.x - p.pos.x, dz = w.z - p.pos.z; return dx * dx + dz * dz < FAR * FAR;
  }
  // (cut: the line in the air stops. Afterwards it goes on where it was, never from its start again (unless not even a word of it was out); when half of it or more was heard, it's left at that)
  function rest(text, h) {                // where to go on in a text of which the share h was heard: the next sentence if it begins soon, or else the word it was at. -> [the share, the words]
    var at = h * text.length, m, re = /[.!?…,:;—]["”»]?\s+/g, i = -1; while ((m = re.exec(text))) { var e = m.index + m[0].length; if (e >= at - 2 && e < at + text.length * 0.2 && e < text.length - 3) { i = e; break; } }
    if (i < 0) i = (text.lastIndexOf(' ', at) + 1) || text.indexOf(' ') + 1; return i > 0 ? [i / text.length, '… ' + text.slice(i)] : [0, text];
  }
  function cut() {
    var n = T.now, c = T.choice; if (c) { c.run.i--; ask(null); } if (!n) return; if (n.src) try { n.src.stop(); } catch (e) {} var h = n.skip + (1 - n.skip) * Math.min(1, n.t / n.dur); if (T.run && n.of === T.run && h < 0.5) { T.run.i = n.i; T.run.heard = n.t < 0.4 ? n.skip : h; } T.now = null; RP.emit('line', null); RP.emit('speech', false);
  }
  function say(r, l) {
    var text = RP.t(l.en), v = voice(r.sc.of, l), q = r.heard ? rest(text, r.heard) : [0, text]; r.heard = 0; text = q[1]; if (v && q[0]) { v.from += v.dur * q[0]; v.dur *= 1 - q[0]; } var dur = v ? v.dur : Math.max(LEAST, text.length / READ + 0.55), tail = /—$/.test(l.en) ? -0.12 : 0.28;
    var n = T.now = { of: r, l: l, i: r.i - 1, t: 0, skip: q[0], dur: dur, len: dur + tail, src: v ? sound(v, l) : null }, a = T.as[l.who] || !l.via && RP.G.player && RP.G.player.who === l.who && RP.G.player;
    if (a) { var ac = a.actor || a; if (ac.say) try { ac.say(dur, l.mood); } catch (e) { console.error(e); } }
    var o = { who: l.who, name: RP.t(T.NAMES[l.who] || l.who), text: text, via: l.via === 'wall' ? 'tape' : l.via || (rings(l) ? 'phone' : l.via), mood: l.mood, dur: dur }; RP.emit('line', o); RP.emit('speech', true);
    if (!(RP.HUD && RP.HUD.line)) { unsub(); T.shown = o.name + ': ' + text; RP.emit('sub', T.shown, dur + 0.3); } T.said = (T.said || 0) + 1; return n;
  }
  function act(r, l) {
    var a = l.arg.split(/\s+/);
    if (l.act === 'wait') { T.hold = +a[0] || 0; return; }
    if (l.act === 'set' || l.act === 'save') { a.forEach(function (n) { T[l.act](n.replace('!', ''), n[0] !== '!'); }); return; }
    if (l.act === 'stop') { r.up = []; r.i = r.L.length; return; }
    if (l.act === 'go') { call(r, (l.arg.indexOf('/') < 0 ? r.sc.of + '/' : '') + l.arg); return; }
    var f = r.o.do && r.o.do[a[0]]; RP.emit('talk', a[0], a.slice(1)); if (f) f.apply(null, a.slice(1));
  }
  function call(r, key) { var s = choose(key); if (!s) return; r.up.push([r.sc, r.L, r.i]); r.sc = s; r.L = s.L; r.i = 0; }
  // what comes next in a scene, read without playing it: one line, answer or slide line after another, null at the end
  function reader(r) {
    var L = r.L, of = r.sc.of, i = r.i, up = r.up.map(function (u) { return [u[0].of, u[1], u[2]]; }), n = 0; return function () {
      for (;;) {
        if (++n > 600) return null; if (i >= L.length) { var u = up.pop(); if (!u) return null; of = u[0]; L = u[1]; i = u[2]; continue; } var l = L[i++]; if (!ok(l.when)) continue; if (l.act === 'stop') return null;
        if (l.act === 'go') { var k = (l.arg.indexOf('/') < 0 ? of + '/' : '') + l.arg, V = versions(k), s = V[Math.min(T.heard[k] || 0, V.length - 1)]; if (s) { up.push([of, L, i]); of = s.of; L = s.L; i = 0; } continue; }
        if (!l.act) return l;
      }
    };
  }
  function asks(r) { var q = reader(r), l; while ((l = q())) { if (l.ask) return true; if (l.who) return false; } return false; }
  // ---- leaving a scene early (js/story/skip.js): T.ahead(r): what a skip from here would leave out: { L: the lines, sums: the slide's, those already passed too }, up to the next question or the end.
  // T.rush(r): on to there without a word. What the scene does is done, one thing a step; the line that asks you something is said. -> true when you are asked
  T.ahead = function (r) { var o = { L: [], sums: (r.sums || []).slice() }, q = reader(r), l; if (T.now && T.now.of === r) o.L.push(T.now.l); while ((l = q())) { if (l.ask) { o.L.pop(); break; } (l.sum ? o.sums : o.L).push(l); } return o; };
  T.rush = function (r) { T.mute(); r.heard = 0; T.hold = 0; T.fast = true; try { next(r); } finally { T.fast = false; } if (!T.now) T.hold = 0; return !!(T.now || T.choice); };
  T.mute = function () { var n = T.now; if (!n) return; if (n.src) try { n.src.stop(); } catch (e) {} T.now = null; RP.emit('line', null); RP.emit('speech', false); };
  T.asks = asks;
  function next(r) {
    for (var n = 0; n < 40; n++) {
      if (r.done || T.run !== r) return;
      if (r.i >= r.L.length) { var u = r.up.pop(); if (!u) { end(r); return; } r.sc = u[0]; r.L = u[1]; r.i = u[2]; continue; }
      var l = r.L[r.i++]; if (!ok(l.when)) continue;
      if (l.sum) { (r.sums = r.sums || []).push(l); continue; }
      if (l.ask) { r.sums = null; r.part = (r.part || 0) + 1; ask(r, l); return; }
      if (l.act) { act(r, l); if (T.fast) { T.hold = 0; if (l.act === 'do') return; continue; } if (T.hold > 0) return; continue; }
      if (T.fast) { if (asks(r)) { say(r, l); return; } continue; }
      if (!near(l) && !rings(l) && (r.lone = (r.lone || 0) + 0.25) < (r.tired ? 1 : 12)) { r.i--; T.hold = 0.25; return; }          // they are too far away: wait for you, but not for ever, and only once in a conversation
      if (r.lone > 3) RP.emit('waited', l.who, r.sc.key, r.lone); if (r.lone >= 12) r.tired = true; r.lone = 0; say(r, l); return;
    }
  }
  // While a scene holds you (K.lock) the Use key, or its button on a phone, goes on to the next line. T.scene(): is there one that could be moved along.
  // A line stands for a moment first, so that the press which began the scene, or a double tap, jumps over nothing
  T.scene = function () { var K = RP.Story; return !!(K && K.locked && T.run && !T.choice); };
  T.step = function (dt) {
    T.t += dt; if (T.leaving && T.leaving(dt)) return; var r = T.run, n = T.now, c = T.choice;
    if ((n ? n.of === r && n.t > 0.35 : T.hold > 0) && T.scene() && RP.In && RP.In.take && RP.In.take('interact')) T.skip();   // (in a silence it goes on to the next line. Taken, last of all: after the last line you are free, and the same press would open a car in the next step of the same picture)
    if (n) { n.t += dt; if (n.t < n.len) return; T.now = null; RP.emit('line', null); RP.emit('speech', false); }
    if (RP.Story && RP.Story.black && RP.Story.black()) return;   // (the room is still coming in: on a slow connection the first lines were said to a black screen)
    if (T.hold > 0) { T.hold -= dt; return; }
    if (c) { if (c.time) { c.left -= dt; if (c.left <= 0) T.pick(c.def); } return; }
    if (r) next(r);
  };
  T.skip = function () { var n = T.now; if (!n) { T.hold = Math.min(T.hold, 0); return; } if (n.src) try { n.src.stop(); } catch (e) {} n.t = n.len; };

  // ------------------------------------------------------------------ choices
  function ask(r, l) {
    if (!r) { if (T.choice) { T.choice = null; RP.emit('choice', null); box(null); } return; }
    var o = l.ask.filter(function (x) { return ok(x.when); }), d = 0; if (!o.length) return; o.forEach(function (x, i) { if (x.def) d = i; });
    T.choice = { run: r, L: o, opts: o.map(function (x) { return RP.t(x.en); }), time: l.time, left: l.time, def: d }; RP.emit('choice', T.choice); if (!(RP.HUD && RP.HUD.choice)) box(T.choice);
  }
  T.pick = function (i) { var c = T.choice; if (!c || !c.L[i]) return false; ask(null); T.picked = c.L[i].en; RP.emit('picked', c.L[i].en, i); if (c.L[i].to) call(c.run, c.L[i].to); return true; };
  // (our own plain box, until the screens part draws a better one)
  var el = null, KEYS = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 }, padWas = 0;
  function box(c) {
    if (!c) { if (el) el.style.display = 'none'; return; }
    if (!el) {
      el = document.createElement('div'); el.id = 'talkBox'; el.setAttribute('data-noi18n', ''); el.setAttribute('data-no-ad-refresh', ''); el.setAttribute('role', 'group');
      el.style.cssText = 'position:fixed;left:50%;bottom:21%;transform:translateX(-50%);z-index:30;display:none;width:min(440px,86vw);font:600 15px/1.3 system-ui,sans-serif;color:#fff'; document.body.appendChild(el);
    }
    el.innerHTML = '<div style="height:3px;background:#fff3;margin-bottom:6px"><i style="display:block;height:3px;background:#f2c14e;width:100%"></i></div>'; el.firstChild.style.visibility = c.time ? 'visible' : 'hidden';
    c.opts.forEach(function (t, i) { var b = document.createElement('button'); b.type = 'button'; b.style.cssText = 'display:block;width:100%;min-height:44px;margin:0 0 6px;padding:8px 12px;text-align:left;font:inherit;color:#fff;background:#14181ee0;border:1px solid #ffffff38;border-radius:6px;pointer-events:auto'; b.textContent = (i + 1) + '   ' + t; b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); T.pick(i); }); el.appendChild(b); });
    el.style.display = 'block';
  }
  if (typeof window.addEventListener === 'function') window.addEventListener('keydown', function (e) { if (T.choice && KEYS[e.code] != null && !e.repeat && T.pick(KEYS[e.code])) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  function pad() {                                                             // the cross on a gamepad: left, up, right, down
    var g = navigator.getGamepads ? navigator.getGamepads()[0] : null, now = 0, B = [14, 12, 15, 13]; if (g) B.forEach(function (b, i) { if (g.buttons[b] && g.buttons[b].pressed) now |= 1 << i; });
    var hit = now & ~padWas; padWas = now; if (T.choice && hit) for (var i = 0; i < 4; i++) if (hit & 1 << i) { T.pick(i); return; }
  }

  // ------------------------------------------------------------------ voices
  function lang() { return window.BackRoomLang && BackRoomLang.get && BackRoomLang.get() === 'es' ? 'es' : 'en'; }
  // A mission's lines are one mp3 of frames that are all alike (voice.py: 24 kbit/s, 24 kHz: 72 bytes for 24 ms, and no header), kept as it came, 1 to 2 MB. Each line is
  // cut out and unpacked when it is said: unpacked whole, a mission would be 90 MB.
  var FB = 72, FT = 0.024, LATE = 1105 / 24000;
  // ALWAYS: asked for when a game starts, and kept. SOON: kept too, but asked for by who says them (sights.js in a car, cards.js before the first card): 2 MB that not everybody hears.
  var ALWAYS = ['any', 'calls', 'errands', 'sights', 'orders', 'boxes'], SOON = ['ways', 'road', 'cards'], late = [];
  T.ready = function (mission) {
    var g = lang(), id = g + '/' + mission; if (ALWAYS.concat(SOON).indexOf(mission) < 0) { late = late.filter(function (k) { return k !== id; }).concat(id); while (late.length > 3) delete T.bufs[late.shift()]; }   // (the three last stories: a megabyte each, fetched again when one is played again)
    if (T.bufs[id]) return T.bufs[id].p;
    var rec = T.bufs[id] = { b: null }, base = 'assets/story/voice/', list = T.voices[g] || (T.voices[g] = fetch(base + g + '.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).catch(function (e) { delete T.voices[g]; throw e; }));   // (what a weak signal lost is asked for again by the next scene: T.play)
    return (rec.p = list.then(function (V) { var v = V[mission], A = RP.Audio; if (!v || !A || !A.ctx) { if (v) delete T.bufs[id]; return false; } var n = 0; for (var h in v.at) n += v.at[h][0];   /* (where every line begins, added up: a new recording gets a new address, so nobody hears an old file with new places) */ return fetch(base + v.file + '?v=' + Math.round(n * 10)).then(function (r) { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(function (b) { rec.b = b; rec.at = v.at; return true; }); }).catch(function (e) { console.warn('[talk] voices of ' + mission + ': ' + e); if (T.bufs[id] === rec) delete T.bufs[id]; return false; }));
  };
  function voice(mission, l) { var r = T.bufs[lang() + '/' + mission], a = r && r.b && r.at[T.hash(l.who, l.en)]; return a && RP.settings.voices !== false ? { b: r.b, from: a[0], dur: a[1] } : null; }
  function sound(v, l) {
    var A = RP.Audio, c = A && A.ctx; if (!c || !A.master) return null;
    var s = c.createBufferSource(), g = c.createGain(), end = s, f, off = false, a = Math.max(0, Math.floor(v.from / FT) - 2); g.gain.value = l.via ? 0.9 : 1;
    function filter(type, hz, q) { f = c.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q || 0.7; end.connect(f); end = f; }
    if (l.via === 'phone') { filter('highpass', 380); filter('lowpass', 3300); } else if (l.via === 'radio') { filter('highpass', 520); filter('lowpass', 2700, 1.2); } else if (l.via === 'loud') { filter('bandpass', 1300, 0.9); } else if (l.via === 'tape') { filter('highpass', 160); filter('lowpass', 3000); } else if (l.via === 'wall') { filter('highpass', 240); filter('lowpass', 4200); }
    end.connect(g); var w = l.via ? null : where(l.who), p = RP.G.player;
    if (w && p && p.who !== l.who && !(p.car && T.as[l.who].car === p.car)) { var n = c.createPanner(); n.panningModel = 'equalpower'; n.refDistance = 5; n.rolloffFactor = 0.7; n.positionX.value = w.x; n.positionY.value = (w.y || 0) + 1.6; n.positionZ.value = w.z; g.connect(n); n.connect(A.master); } else g.connect(A.master);
    c.decodeAudioData(v.b.slice(a * FB, Math.ceil((v.from + v.dur + LATE) / FT + 2) * FB)).then(function (b) { if (off) return; s.buffer = b; s.start(0, v.from - a * FT + LATE, v.dur + 0.03); }).catch(function (e) { console.warn('[talk] ' + e); });
    return { stop: function () { off = true; if (s.buffer) s.stop(); } };
  }

  // ------------------------------------------------------------------ the world cuts in
  RP.on('crash', function (e) {
    var p = RP.G.player; if (!p || !e || !p.car || e.v !== p.car || !(e.dv > 5)) return; var r = T.run;
    if (!(r && r.prio && T.now)) { T.bark('crash'); return; }
    T.run = null; T.bark('crash'); var w = T.run; T.run = r; if (!w) return; cut(); T.run = w; T.wait.unshift(r); T.hold = 0.35;      // (nobody is interrupted unless there is something to say)
  });
  RP.sys.add('talk', { order: 85, start: function () { RP.after(8, function () { ALWAYS.forEach(T.ready); }); }, clear: function () { T.hush(); T.as = {}; T.flags = {}; }, step: T.step, frame: function () { pad(); var c = T.choice; if (c && c.time && el && el.style.display === 'block') el.firstChild.firstChild.style.width = Math.max(0, c.left / c.time * 100) + '%'; } });
})();
