/*
 * Bounties for Nell (BIBLE.md 7): people who owe the block, brought to the diner alive and embarrassed. Four, each with his own way of not coming:
 *   walk    he runs away, at the speed of a tired man, and it's a conversation   · drive   he gets into his car and flees, politely
 *   talk    he has to be talked to                                               · care    he comes, if you drive so that he can sing
 * Side jobs in the mission runner (kind 'side'). Lines: lines/bounties.js; {?her} there is Mara.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, G = RP.G;
  function look(id, body) { if (RP.Chars && RP.Chars.KINDS) RP.Chars.KINDS[id] = [body]; }
  function bounty(b) {
    var who = b.who; look(who, b.body);
    function home() { return K.curb('diner'); }
    // along the pavement from where he stood: f metres on
    function on(f) { return K.spot('', b.at, 12 + f, 4.6); }
    function aboard(mm) { var v = K.car0(); if (v && T.as[who] !== v) { K.gone(mm, who); T.as[who] = v; v.car = v; } }
    // what stands about there while he's there (b.dress), out of the Yards part's models
    function dress(mm) { if (!b.dress || !RP.Yard || !RP.Yard.lot || mm.lot) return; try { var c = K.curb(b.at), L = RP.Yard.lot('bounty', { x: c.x + Math.sin(c.yaw) * 12, z: c.z + Math.cos(c.yaw) * 12, yaw: c.yaw }); b.dress(L); L.done(); L.near(true); mm.lot = L; } catch (e) { console.error(e); } }
    function strip(mm) { if (mm && mm.lot) { mm.lot.drop(); mm.lot = null; } }
    var steps = [
      { id: 'word', text: b.find, at: function () { return K.now.men[who] ? K.now.men[who].pos : on(0); },
        enter: function (mm) { T.set('her', K.who() === 'mara'); T.set('note', false); dress(mm); K.face(K.person(mm, who, on(0))); if (b.kind === 'drive') K.car(mm, 'his', 'hatch', at(b.at, 20), '#c7a24a'); if (!K.car0()) K.car(mm, 'ride', 'saloon', at(b.at, -10), '#5b6470');
          K.say(mm, 'open'); K.use(mm, 'word', function () { return mm.men[who] && mm.men[who].pos; }, 'Have a word', 0, function () { K.face(mm.men[who]); K.say(mm, 'word', { then: function () { mm.met = true; } }); }, function () { return !!mm.said.open && !G.player.vehicle; }); },
        check: function (mm) { return mm.met; } }
    ];
    if (b.kind === 'walk') steps.push({ id: 'walk', text: 'Keep up with him', sub: 'It should not be hard.', checkpoint: true, at: function () { return K.now.men[who] ? K.now.men[who].pos : on(0); },
      enter: function (mm) { K.unuse(mm, 'word'); K.person(mm, who, on(0)); mm.f = 0; mm.hop = 0; K.say(mm, 'walk', { then: function () { mm.tired = true; } }); },
      check: function (mm, dt) {
        var m = mm.men[who]; if (!m) return true; if (mm.tired) { m.path = null; K.face(m); return true; }
        if (K.to(m.pos) > 17) { m.path = null; m.wait = 9; return false; }          // (he waits. He's got manners, and a stitch)
        var g = on(mm.f + 14); if (Math.hypot(g.x - m.pos.x, g.z - m.pos.z) < 9) { mm.f += 14; g = on(mm.f + 14); } go(mm, m, g, 2.1, dt);
        return false;
      } });
    if (b.kind === 'drive') steps.push({ id: 'flee', text: 'Stay on his tail', sub: 'He will give up before you do.', checkpoint: true, at: function () { return K.now.cars.his ? K.now.cars.his.pos : null; },
      enter: function (mm) {
        K.unuse(mm, 'word'); var v = K.car(mm, 'his', 'hatch', at(b.at, 20), '#c7a24a'); if (mm.retry && !K.car0()) K.sit(K.car(mm, 'ride', 'saloon', at(b.at, -10), '#5b6470')); K.gone(mm, who); T.as[who] = v; mm.near = 0; mm.gone = false;
        mm.go = K.drive(mm, v, { to: K.curb(b.run), speed: 11, wild: 0.2 }).o; K.say(mm, 'flee');
      },
      check: function (mm, dt) {
        var v = mm.cars.his, d = K.off(v), c = K.car0(); if (d > 150) { mm.go.speed = 0; if (!T.busy()) K.bark('lost'); } else mm.go.speed = 11;
        if (c && d < 24) mm.near += dt; K.meter('He is getting nervous', Math.min(1, mm.near / 32)); if (mm.near > 16) K.once(mm, 'flee2'); K.fill(mm, dt, 18, mm.said.flee3 ? 'flee4' : 'flee3'); if (mm.near < 32 || T.busy()) return false; K.meter(null); K.halt(v); return true;
      }, fail: function (mm) { return mm.cars.his && mm.cars.his.dead ? 'Three hundred umbrellas, all over the street' : null; } });
    steps.push({ id: 'in', text: b.kind === 'drive' ? 'Pull up beside him' : 'Let him in. Any car will do', checkpoint: true, at: function () { var m = K.now.men[who], h = K.now.cars.his, r = K.now.cars.ride; return !K.car0() && r && !r.dead ? r.pos : m ? m.pos : h ? h.pos : on(0); },
      enter: function (mm) {
        K.unuse(mm, 'word'); mm.aboard = false; if (b.kind === 'drive') { var h = K.car(mm, 'his', 'hatch', at(b.at, 20), '#c7a24a'); K.halt(h); K.say(mm, 'caught', { then: function () { mm.ready = true; } }); T.as[who] = h; } else { mm.ready = true; K.person(mm, who, on(0)); }
        if (!K.car0() && !(mm.cars.ride && !mm.cars.ride.dead && K.off(mm.cars.ride) < 90)) { var c = mm.retry ? at(b.at, 4) : K.curb(G.player.pos); if (mm.cars.ride) K.put(mm.cars.ride, c); else K.car(mm, 'ride', 'saloon', c, '#5b6470'); }
      },
      check: function (mm, dt) {
        var m = mm.men[who], v = K.car0(), h = mm.cars.his; if (!v && m) K.along(mm, who, dt, 2);
        if (!mm.ready || !v || v === h || K.speed() > 1.5) return false; if (h) return K.off(h) < 16; var d = m ? K.to(m.pos) : 0; if (d < 4) return true; if (d > 45) { mm.wait = 0; return false; } go(mm, m, v.pos, 2.6, dt); mm.wait = (mm.wait || 0) + dt; return mm.wait > 5 + d;   // (he comes to the car; and if something is in his way, he's in it all the same)
      } });
    steps.push({ id: 'ride', text: 'Take him to Nell', sub: b.kind === 'care' ? 'Gently. No knocks, no hard braking.' : '', checkpoint: true, at: function () { return home(); },
      enter: function (mm) { strip(mm); if (!K.car0()) K.sit(mm.cars.ride || K.car(mm, 'ride', 'saloon', at(b.at, -10), '#5b6470')); aboard(mm); mm.care = 1; mm.v0 = 0; mm.still = 8; mm.far = Math.max(300, K.to(home())); },
      check: function (mm, dt) {
        var v = K.car0(), sp = K.speed(), l; if (!v) return false; aboard(mm); { var n = mm.talks || 0; mm.still = T.busy() ? 0 : mm.still + dt; if (n < 3 && mm.still > 5 && 1 - K.to(home()) / mm.far > [0.04, 0.32, 0.6][n]) { mm.talks = n + 1; mm.still = 0; K.say(mm, 'ride' + (n + 1)); } }
        if (b.kind === 'care') {
          l = (mm.v0 - sp) / dt; if (l > 8.5 && l < 60) { mm.care -= dt * 0.35; if (mm.care <= 0) K.once(mm, 'spent'); else if (!T.busy()) K.bark('rough'); } mm.v0 = sp; K.meter('Comfort', Math.max(0, mm.care), mm.care < 0.5);
          if (mm.said.ride3 && mm.care > 0.5 && K.to(home()) < mm.far * 0.3 && !T.busy() && K.once(mm, 'note')) T.set('note', true);
        }
        if (!(K.near(home(), 14) && sp < 1.5 && !T.busy(1))) return false; K.meter(null); return true;
      }, fail: function () { var v = K.car0(); return v && v.dead ? b.lost : null; } });
    steps.push({ id: 'end', sights: false, text: '', at: null,
      enter: function (mm) { var v = K.car0(); if (v) K.halt(v); delete T.as[who]; K.lock(true); K.face(K.person(mm, 'nell', K.spot('street', 'diner', 2, 4.4))); K.person(mm, who, K.spot('street2', 'diner', 3.6, 4.4)); K.face(mm.men[who], mm.men.nell && mm.men.nell.pos); K.say(mm, 'end', { then: function () { mm.over = true; } }); },
      check: function (mm) { if (!mm.over) return false; K.lock(false); var v = K.car0(); if (v) v.ctl = null; return true; } });
    K.mission({ id: b.id, num: 0, title: b.title, kind: 'side', giver: 'nell', at: b.at, needs: b.needs, pay: b.pay, blurb: b.blurb, steps: steps, clear: function (mm) { strip(mm); delete T.as[who]; }, medals: b.medals || [] });
  }
  function chairs(L) { L.paint('patch', -5.9, 0, 2.2, 6.4, 0, { c: '#7d2b2f', y: 0.02 }); for (var i = 0; i < 11; i++) L.add('foldchair', -5.4 - (i % 2) * 0.95, -2.7 + Math.floor(i / 2) * 1.05, Math.PI / 2 + (i * 7 % 5 - 2) * 0.05, { solid: false }); }
  // on foot to somewhere, round what's in the way
  function go(mm, m, g, pace, dt) { m.wait = 9; m.pace = pace; if ((mm.hop = (mm.hop || 0) - dt) > 0) return; mm.hop = 0.5; var P = RP.W && RP.W.path && RP.W.path(m.pos.x, m.pos.z, g.x, g.z, 2500, m.pos.y); m.path = P && P.length > 1 ? P : [{ x: g.x, z: g.z }]; m.pathI = P && P.length > 1 && !P.snapped ? 1 : 0; m.stuckT = 0; }
  function at(p, f) { var c = K.curb(p); return { x: c.x + Math.sin(c.yaw) * f, y: c.y, z: c.z + Math.cos(c.yaw) * f, yaw: c.yaw }; }

  bounty({ id: 'bounty-soup', title: 'Forty Soups', who: 'leonard', body: 'nym06', kind: 'walk', at: 'tompkins', needs: ['lunch-rush'], pay: 500, find: 'Find Leonard', lost: 'Leonard is walking home. Slowly',
    blurb: 'Leonard ordered forty soups and never paid. Nell doesn’t want him hurt. She wants him in the kitchen, feeling awful.' });
  bounty({ id: 'bounty-chairs', title: 'Eleven Chairs', who: 'ray', body: 'nym02', kind: 'talk', at: 'stMarks', dress: chairs, needs: ['slow-tail'], pay: 500, find: 'Find the man with the chairs', lost: 'Ray says the chairs were insured',
    blurb: 'Eleven folding chairs from your father’s funeral never went back to the church. Somebody is selling them as antiques.' });
  bounty({ id: 'bounty-umbrellas', title: 'Rain or Shine', who: 'skip', body: 'nym11', kind: 'drive', at: 'unionSquare', run: 'soho', needs: ['shopping-list'], pay: 700, find: 'Find the umbrella man', lost: 'He has gone home by bus. With an umbrella',
    blurb: 'A man takes the umbrellas from Nell’s stand on Mondays, and sells them to the same people when it rains.' });
  bounty({ id: 'bounty-tenor', title: 'One Note', who: 'enzo', body: 'nym06', kind: 'care', at: 'littleItaly', needs: ['evidence'], pay: 800, find: 'Find Enzo', lost: 'Enzo is on his way home, singing',
    blurb: 'Enzo sings at three in the morning. The whole block would like him to stop. He would like that, too.', medals: [{ id: 'note', text: 'The note: he found it', test: function () { return T.flag('note'); } }] });
})();
