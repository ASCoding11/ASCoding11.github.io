/*
 * Forty Paces between the arch and the cathedral (RP.TailBeats, used by tail.js): seven things to notice or decide, one every
 * twenty to thirty seconds, so that following him is never only walking.
 *
 *   paper   he drops a list by the fountain: pick it up while nobody looks. Having it, you know where he went if you ever lose him
 *   twin    at the stall a second man like him takes up a like case. Ours has his in the left hand; the other goes off west
 *   shade   a man in a peaked cap follows you up the street: stand with people till he has gone by, or take him down
 *   door    he comes back down a stair with nowhere to go: two doorways, one with somebody in it
 *   cut     he takes the lane: go after him, or cut the corner through the garden, past a lookout
 *   hail    somebody knows your face: answer quietly, or they say it louder
 *   walk    nothing to stand behind on the terrace but two people out walking: keep beside them
 *
 * tl.bt[id] is null (to come), 0 (now), 1 (well done), -1 (not), 2 (passed over: a start from a later step). A wrong one costs suspicion or
 * time (sus, tl.hot), and counts: tl.w is the mistakes in hand, shown as crosses beside the meter. A right one takes one off. At one he looks
 * round; at two he is wary, and you may not walk within WARY metres of him; at three (four on Easy) he is gone, and it is a retry. One slip is
 * paid for once: a beat that fails because somebody noticed you is a mistake and not a notice as well (slip), what a mistake adds to the meter
 * can't turn into a notice for a few seconds (tl.fair), and a shot or a fall that counts as a notice is not a mistake too. A checkpoint keeps
 * the beats that are over (keep) and the count (m.own.w), which comes back as one at most. All clocks are in seconds.
 */
(function () {
  'use strict';
  var T = THREE, W = RP.W, G = RP.G, IDS = ['paper', 'twin', 'shade', 'door', 'cut', 'hail', 'walk'], LAST = [0, 0, 1, 3, 7, 7, 7];   // (how many are behind you when each step starts)
  var DOOR = { x: -5.75, z: -75.7 }, TAKEN = { x: -11.0, z: -78 }, CAFE = { x: 30, z: -48.8 };
  var B = RP.TailBeats = { IDS: IDS, DOOR: DOOR, TAKEN: TAKEN, CAFE: CAFE }, X, SHEET = null;
  function flat(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }
  function own(m, id) { return m.tl.bt[id] === 0; }
  function begin(m, id, text, sub, say, d) { var tl = m.tl; tl.bt[id] = 0; tl.bT = 0; tl.bN = tl.n; tl.saw = 0; tl.live = [id, text, sub, m.step]; RP.HUD.objective(text, sub); if (say) RP.emit('sub', say, d || 4.5, true); }
  // ---- mistakes
  var WHY = { paper: 'You left what he dropped', twin: 'You went after the wrong man', shade: 'He has told the others about you', door: 'You were not out of sight in time', cut: 'You fell behind at the corner', hail: 'Everybody turned to look', walk: 'Nobody else on the terrace but you' };
  B.WARY = 10; B.full = function () { return RP.settings.difficulty === 'easy' ? 4 : 3; };
  function count(m, id, good) {
    var tl = m.tl, a = tl.him, full = B.full(); if (good) { if (tl.w > 0) { tl.w--; tl.note = RP.t('Well done: mistakes {n} of {m}', { n: tl.w, m: full }); tl.noteT = 4; } return; }
    if (!(tl.bump > 0)) { tl.why2 = WHY[id]; tl.bump = 2.5; } tl.w++; tl.fair = G.time + 5; if (id === 'twin') tl.out = 0;
    if (tl.w >= full) {
      if (RP.Run.cpS && RP.Run.cpS.own) RP.Run.cpS.own.w = 1;
      tl.line = 'He knows he is followed'; tl.good = false; tl.rise = true; if (a.mode !== 'wait') X.bolt(m, a); RP.Audio.ui('alert');
      return RP.Run.lose('He knows he is followed', RP.t(full === 4 ? 'That was the fourth mistake: {why}. Waiting too long counts as a wrong choice too. Read the line under the goal: each right choice takes a mistake away.' : 'That was the third mistake: {why}. Waiting too long counts as a wrong choice too. Read the line under the goal: each right choice takes a mistake away.', { why: RP.t(tl.why2 || WHY[id]) }));
    }
    tl.note = RP.t(tl.w > 1 ? 'Mistake {n} of {m}: he is wary, stay ten metres back' : 'Mistake {n} of {m}: he has sensed something', { n: tl.w, m: full }); tl.noteT = 6.5;
    if (a.mode === 'walk') { a.mode = 'stop'; a.t = 0; a.stop = { stop: 1.5, look: 'back' }; a.from = a.yaw + Math.PI; a.glance = 12; }   // (stands a moment, then looks round: that look costs nothing)
  }
  // being noticed is what fails these two: then it is the mistake, and not one of the three notices as well
  B.slip = function (m) { var tl = m.tl, id = own(m, 'door') ? 'door' : own(m, 'cut') && tl.garden ? 'cut' : ''; if (!id || tl.cold) return false; tl.why2 = id === 'door' ? WHY.door : 'You were seen in the garden'; tl.bump = 2.5; end(m, id, false); return true; };
  function end(m, id, good, call, say, free) {
    var tl = m.tl; tl.bt[id] = good ? 1 : -1; tl.tip = ''; tl.gap = 0; if (!tl.mk) G.objPos = null; if (tl.ask && RP.Run.interact === tl.ask) RP.Run.interact = null; tl.ask = null;
    if (call) RP.emit('callout', call); if (say) RP.emit('sub', say, 4.2, true);
    if (!free) count(m, id, good);
    if (!tl.cold && !m.losing) { var s = m.def.steps[m.step]; RP.HUD.objective(s.text, s.sub); }
  }
  // costs suspicion, said on the line under the meter; never enough by itself to be noticed
  function sus(m, v, why) { var tl = m.tl; tl.meter = Math.max(tl.meter, Math.min(0.9, tl.meter + v)); tl.bump = 2.5; tl.why2 = why; RP.Audio.ui('tick'); }
  function ask(m, label, at, r, fn) { var tl = m.tl; if (tl.ask && RP.Run.interact === tl.ask || tl.cold) return; RP.Run.interactable(label, at, r, fn); tl.ask = RP.Run.interact; }
  function sheet() {
    if (!SHEET) SHEET = [new T.BoxGeometry(0.3, 0.012, 0.4), new T.MeshLambertMaterial({ color: RP.col('#f4efe2') })];
    var o = new T.Mesh(SHEET[0], SHEET[1]); o.userData.is = 'sheet'; return o;
  }

  B.setup = function (m, x, step, was) {
    X = x; var tl = m.tl, c; tl.bt = {}; tl.tip = ''; tl.bump = 0; tl.hot = false; tl.ask = null;
    IDS.forEach(function (id, i) { var k = was && was.b && was.b[id]; tl.bt[id] = i < LAST[step] ? k === 1 || k === -1 ? k : 2 : null; });
    tl.list = tl.bt.paper === 1; tl.hot = tl.bt.shade === -1; tl.w = was && typeof was.w === 'number' && was.w > 0 ? 1 : 0; tl.note = ''; tl.noteT = 0; tl.fair = 0;
    c = tl.twin = x.folk({ x: 3.5, z: -34.3, yaw: Math.PI }, { body: 'civm2', tint: x.RED }); c.brain = function (o, dt) { x.brain(m, tl.twin, dt); }; c.mode = 'wait'; tl.extras.push(c);
    c = tl.sitter = x.folk({ x: TAKEN.x - 0.35, z: TAKEN.z, yaw: Math.PI / 2 }, { body: 'civf2', tint: '#ead9c4' }); tl.extras.push(c);
    var L = [-12.4, -37.6, null, -1.57, -1.57], g = tl.shade = x.lookout(m, L), idle = g.brain; g.brain = function (o, dt) { shade(m, g, idle, dt); };
    if (step === 2 && tl.bt.twin === null) dress(m);
  };
  B.keep = function (m) { var o = {}; IDS.forEach(function (id) { var v = m.tl.bt[id]; if (v === 1 || v === -1) o[id] = v; }); return o; };
  B.clear = function (tl) { if (tl.sheet && tl.sheet.parent) tl.sheet.parent.remove(tl.sheet); if (tl.leaf && tl.leaf.parent) tl.leaf.parent.remove(tl.leaf); };
  // he is given his hat and his case while the arch still hides him
  function dress(m) { var c = m.tl.twin; if (c.dressed) return; c.dressed = true; X.hat(c); X.carry(c, X.caseMesh(), 'hand_r'); }

  // the man in the cap: some way behind you until he has lost you, or has seen enough
  function shade(m, g, idle, dt) {
    var tl = m.tl, p = G.player, s = tl.bt.shade; g.spy = 0; g.lk = 1; if (s === null || s === 2) return idle(g, dt);
    var to = s === 0 ? p.pos : g.past || (g.past = { x: -13, z: -90 }), d = flat(g.pos, to);
    if (s === 0 ? d > (g.slow ? 9.5 : 7.5) : d > 1.2 && !(g.stuckT > 4)) { g.slow = false; var v = RP.AI.goTo(g, to.x, to.z, dt); RP.AI.moveBody(g, v.dx, v.dz, s === 0 ? d > 14 ? 2.6 : 1.9 : 2, dt, true); }
    else { g.slow = true; g.speed = RP.M.approach(g.speed, 0, 8, dt); if (s === 0) g.yaw = RP.M.approachAngle(g.yaw, Math.atan2(p.pos.x - g.pos.x, p.pos.z - g.pos.z), 3, dt); }
  }
  B.down = function (m, g) {   // (taken down: nobody follows you now)
    var tl = m.tl; if (g !== tl.shade) return false; if (own(m, 'shade')) end(m, 'shade', true, 'Nobody is following you now'); else if (tl.bt.shade === null) tl.bt.shade = 1; return true;
  };

  B.step = function (m, dt) {
    var tl = m.tl, a = tl.him, p = G.player, bt = tl.bt, AT = X.AT, i = a.i, walking = a.mode === 'walk';
    var L = tl.live; if (L && L[3] !== m.step && !m.losing && !tl.cold) { L[3] = m.step; if (own(m, L[0])) RP.HUD.objective(L[1], L[2]); }   // (a new step's goal does not wipe out the one in hand)
    tl.nook = flat(p.pos, DOOR) < 1 && Math.abs(p.pos.y - 9.1) < 1.5 && p.speed < 1; if (tl.scold > 0) tl.scold -= dt;
    if (m.losing || tl.cold) return; tl.bT = (tl.bT || 0) + dt; tl.gap = (tl.gap == null ? 9 : tl.gap) + dt; var next = tl.gap > 3.2;   // (never two radio lines on top of each other)
    var seen = tl.eyes.length > 0 || m.looks.some(function (g) { return g.alive && g.spy > 0; });

    // ---- the list he drops
    if (bt.paper === null && i > AT.fountain) {
      var o = tl.sheet = sheet(), y = W.ground(-5.1, -14.4, W.terrainH(-5.1, -14.4) + 1.4).y; o.position.set(-5.1, y + 0.02, -14.4); o.rotation.y = 0.5; RP.R.scene.add(o);
      begin(m, 'paper', 'Pick up what he dropped', 'A sheet of paper, by the fountain. Nobody must see you bend for it.', 'Radio: He has dropped something by the fountain. I do like an untidy man.');
    }
    if (own(m, 'paper')) {
      ask(m, 'Pick up the paper', tl.sheet.position, 1.9, function () {
        var out = tl.eyes.length > 0 && !tl.blend || m.looks.some(function (g) { return g.alive && g.spy > 0; }) && !tl.blend; tl.list = true; tl.sheet.parent.remove(tl.sheet);
        if (out) sus(m, 0.3, 'Somebody saw you pick it up');
        end(m, 'paper', !out, out ? '' : 'Nobody saw that', 'Radio: A shopping list. Lemons, a stair that goes nowhere, and the back of the cathedral. If you lose him, we know where to look.');
      });
      if (!tl.mk) G.objPos = tl.sheet.position; if (bt.paper === 0 && (tl.bT > 34 || i > AT.stall)) { tl.sheet.parent.remove(tl.sheet); end(m, 'paper', false, '', 'Radio: The wind has it now. We shall have to do this the hard way.'); }
    }

    // ---- two men, two hats, two cases
    if (bt.twin === null && i >= AT.fountain - 1) dress(m);
    if (next && bt.twin === null && bt.paper !== 0 && (i === AT.stall && a.mode === 'stop' || i > AT.stall)) begin(m, 'twin', 'Which one is ours?', 'Two men, two hats, two cases. Ours carries his in his left hand.', 'Radio: Now there are two of him. Ours has the case in his left hand. He always does.', 5.5);
    if (own(m, 'twin')) {
      var c = tl.twin;
      if (i > AT.stall && walking && !c.off) { c.off = true; tl.bT = 0; X.start(c, [{ x: -7, z: -39.6 }, { x: -16, z: -39.6 }, { x: -23, z: -40 }], 0, 1.55); c.glance = 99; }
      if (c.off) {
        var q = flat(p.pos, c.pos); if (p.pos.x < -11 && p.pos.z < -33 && q < 17 && c.pos.x < -13) end(m, 'twin', false, '', 'Radio: Right hand. That is the stand-in, and he is enjoying it. Ours went up the main street.');
        else if (p.pos.z < -42.5 && p.pos.x > -9 || tl.bT > 26 && tl.clear && p.pos.x > -9) end(m, 'twin', true, 'Left hand. That is him');   // (up the main street after ours, or hanging back with him in sight)
        else if (tl.bT > 40) { end(m, 'twin', false, '', '', true); bt.twin = 2; }   // (after neither: passed over)
      }
    }

    // ---- the man behind you
    if (next && bt.shade === null && bt.twin !== 0 && i >= AT.stair - 1 && !tl.shade.dead) {
      if (!tl.shade.alive) bt.shade = 1; else { begin(m, 'shade', 'Shake off the man behind you', 'He wears a peaked cap. Stand with people until he gives up.', 'Radio: Peaked cap, behind you. He is following you following him.'); tl.pass = 0; }
    }
    if (own(m, 'shade')) {
      tl.tip = 'A man is following you: stand with people'; tl.pass = tl.blend && !tl.nook && flat(p.pos, tl.shade.pos) < 11 ? tl.pass + dt : 0;
      if (tl.pass > 2.6) end(m, 'shade', true, 'He has lost sight of you', 'Radio: He is looking for one man, not three. Let him walk by.');
      else if (tl.bT > 27) { tl.hot = true; sus(m, 0.25, 'He has told the others about you'); end(m, 'shade', false, '', 'Radio: He has told the lookouts what you look like. They will be quicker from here.'); }
    }

    // ---- he is coming back, and there are two doorways
    if (next && bt.door === null && bt.shade !== 0 && i > AT.stair) begin(m, 'door', 'He will be back: get into a doorway', 'There are two at the foot of the stair. One has somebody in it.', 'Radio: That stair goes nowhere. He will be back. Get into a doorway. An empty one.');
    if (own(m, 'door')) {
      if ((tl.nook || tl.blend) && a.pos.x < 4 && flat(p.pos, a.pos) < 26) tl.saw += dt;
      if (flat(p.pos, TAKEN) < 1.5 && !(tl.scold > 0) && !tl.cross) { tl.cross = true; tl.scold = 4; tl.sitter.yaw = Math.atan2(p.pos.x - tl.sitter.pos.x, p.pos.z - tl.sitter.pos.z); RP.emit('sub', 'Townsperson: Do you mind? I live here!', 3.5, true); sus(m, 0.3, 'That doorway was taken'); }
      if (i > AT.back) { var hid = !tl.cross && tl.saw > 0.6; end(m, 'door', hid && tl.n === tl.bN, hid && tl.n === tl.bN ? 'He walked right past you' : '', '', hid && tl.n !== tl.bN); }
    }

    // ---- the lane, or the garden
    if (next && bt.cut === null && bt.door !== 0 && i >= AT.lane) { begin(m, 'cut', 'The lane, or the garden?', 'He has taken the lane. The garden on the right is shorter, but a lookout stands over it.', 'Radio: The lane, or the short way through the garden. The garden has a lookout. The lane has him.'); tl.told0 = m.looks[3].told; }
    if (own(m, 'cut')) {
      if (!tl.mk) G.objPos = tl.garden || p.pos.x > 7 || p.pos.z > -58 ? null : tl.mouth || (tl.mouth = new T.Vector3(8, W.ground(8, -62.8, W.terrainH(8, -62.8) + 1.4).y, -62.8));   // (where the lane begins)
      if (p.pos.x > 5 && p.pos.x < 27 && p.pos.z > -57 && p.pos.z < -47 && !tl.garden) { tl.garden = true; tl.bN = tl.n; tl.told0 = m.looks[3].told; }
      var here = flat(p.pos, CAFE) < 9;
      if (tl.garden && (m.looks[3].told && !tl.told0 || tl.n > tl.bN)) end(m, 'cut', false, '', '', tl.n > tl.bN);
      else if (tl.garden && here && i <= AT.crest) { tl.ahead = true; a.glance = 30; end(m, 'cut', true, 'You are ahead of him', 'Radio: Ahead of him. He only ever looks behind.'); }
      else if (!tl.garden && p.pos.x > 14) end(m, 'cut', true, 'Right behind him'); else if (i > AT.crest + 1 || here && i > AT.crest) end(m, 'cut', false);
    }

    // ---- somebody who knows your face
    if (bt.hail === null && bt.cut !== 0 && a.pos.x > 56) bt.hail = 2;
    if (next && bt.hail === null && bt.cut !== 0 && bt.cut !== null && (i >= AT.crest || tl.ahead) && flat(p.pos, CAFE) < 14) {
      var w = null, wd = 9; G.civilians.forEach(function (e) { var r = flat(e.pos, CAFE); if (e.talk && e.state === 'idle' && r < 2 && r < wd) { wd = r; w = e; } });
      if (!w) bt.hail = 2; else { tl.crier = w; begin(m, 'hail', 'Somebody knows your face', 'Go and answer quietly, or they will say it louder.', 'Townsperson: You there! I know that face. Where do I know it from?'); }
    }
    if (own(m, 'hail')) {
      w = tl.crier; w.yaw = RP.M.approachAngle(w.yaw, Math.atan2(p.pos.x - w.pos.x, p.pos.z - w.pos.z), 4, dt); if (!tl.mk) G.objPos = w.pos;
      ask(m, 'Answer quietly', w.pos, 2.6, function () { end(m, 'hail', true, '', 'Townsperson: The man from the lemon stall! Of course. Forgive me.'); });
      if (bt.hail === 0 && tl.bT > 14) { sus(m, 0.35, 'Everybody turned to look'); end(m, 'hail', false, '', 'Townsperson: YOU! IN THE SUIT! Now he is deaf as well.'); }
    }

    // ---- open stone, and two people out for a walk
    if (next && bt.walk === null && bt.hail !== 0 && bt.hail !== null && a.pos.x > 40 && i >= AT.crest) {
      tl.pair = G.civilians.filter(function (e) { return e.talk && e.state === 'idle' && Math.hypot(e.pos.x - 44, e.pos.z + 39.6) < 2; });
      if (tl.pair.length < 2) bt.walk = 2; else begin(m, 'walk', 'Keep beside the two walking', 'Nothing up here is tall enough to hide behind, and he will look round.', 'Radio: Open ground from here on. Those two are out for a walk. So are you.');
    }
    // (he stands about at the terrace, his back to you, until you have had time to get there: a caller ignored is not the walkers missed as well)
    if (i === AT.terrace && a.pos.x > 40 && a.mode === 'stop' && a.t < 0.9 && (tl.hold || 0) < 36 && (own(m, 'hail') || own(m, 'walk') && tl.saw < 2.5 && tl.bT < 22 || bt.walk === null && bt.hail !== null && bt.hail !== 2)) { tl.hold = (tl.hold || 0) + dt; a.t = Math.min(a.t, 0.6); }
    // (they set off when you join them, or without you; only those two will do, and only walking)
    var by = tl.pair && bt.walk !== 2 ? Math.min(flat(p.pos, tl.pair[0].pos), flat(p.pos, tl.pair[1].pos)) : 99;
    if (bt.walk !== null && tl.pair && bt.walk !== 2 && !tl.strolling && (by < 2.6 || tl.bT > 17 || bt.walk !== 0)) {
      tl.strolling = true; tl.pair.forEach(function (e, n) { e.talk = false; e.brain = function (o, s) { X.brain(m, e, s); }; X.start(e, [{ x: 50.5, z: -39.8 + n * 1.5 }], 0, 1.2); e.glance = 99; });
    }
    tl.join = own(m, 'walk') && by < 9;   // (sent to the two walking, who stand a few metres from him: going up to them is not walking up behind him, tail.js)
    if (own(m, 'walk')) {
      if (tl.strolling && tl.blend && by < 2.8) tl.saw += dt;
      if (tl.saw > 2.5) end(m, 'walk', true, 'Three friends out walking');
      else if (tl.n > tl.bN) end(m, 'walk', false, '', '', true);   // (noticed on the way to them: that is paid for already)
      else if (i > AT.terrace + 1 || tl.bT > 24) { if (tl.clear && flat(p.pos, a.pos) < 34) sus(m, 0.25, 'Nobody else on the terrace but you'); end(m, 'walk', false, '', 'Radio: One man alone on an empty terrace. He will remember that.'); }
    }
  };

  // ------------------------------------------------------------------ the blue door, which opens for her
  // the painted door stays where it is: over it a dark opening, and a leaf that swings away into it
  var AT = { x: 36.52, y: 3.15, z: 9.64 }, LEAF = null;   // (made once)
  B.door = function (m, c, t, dt) {   // t: seconds since she got to it; true once she is in and it has shut (no c: only the door, for somebody coming out, door.js)
    var tl = m.tl, k = RP.M.clamp(t / 0.8, 0, 1) - RP.M.clamp((t - 2.5) / 0.7, 0, 1); k = k * k * (3 - 2 * k);
    if (!LEAF) {
      var g = LEAF = new T.Group(), dark = new T.Mesh(new T.PlaneGeometry(1.22, 2.2), new T.MeshBasicMaterial({ color: RP.col('#0a0c10') })), leaf = new T.Group(), M = function (h) { return new T.MeshLambertMaterial({ color: RP.col(h) }); }, blue = M('#2b4552'), deep = M('#223843');
      dark.position.y = 1.1; g.add(dark); leaf.position.set(-0.61, 0, 0.012); g.add(leaf); var s = new T.Mesh(new T.BoxGeometry(1.22, 2.2, 0.02), blue); s.position.set(0.61, 1.1, 0); leaf.add(s);
      [0.33, 0.89].forEach(function (x) { [0.5, 1.5].forEach(function (y) { var q = new T.Mesh(new T.BoxGeometry(0.4, 0.8, 0.03), deep); q.position.set(x, y, 0); leaf.add(q); }); });
      g.position.set(AT.x, AT.y, AT.z); g.userData.is = 'door';
    }
    if (!tl.leaf) { tl.leaf = LEAF; RP.R.scene.add(LEAF); }
    tl.leaf.visible = k > 0.001; tl.leaf.children[1].scale.x = Math.max(0.08, Math.cos(k * 1.5));
    if (c && t > 0.7 && c.alive) { c.speed = 1.1; c.yaw = RP.M.approachAngle(c.yaw, Math.PI, 6, dt); c.pos.x = RP.M.approach(c.pos.x, AT.x, 1.2, dt); c.pos.z -= 1.1 * dt; if (c.pos.z < AT.z - 0.45) return 'in'; }
    return t > 3.2;
  };
})();
