/* Crosswind flight school and challenges: what each flight is, the steps it goes through, and how it is scored. js/flights.js runs them.
   A step: { id, text, keys: [action ids], mark: { ias (kt), alt (ft above the sea), vs (fpm), hdg (deg) }, to(sim, m) -> point to steer to,
   until(sim, m), fail(sim, m) -> why or null, hold: s the condition must stay true, land: the touchdown step, stop: the roll-out step }.
   Words: calm, one instruction at a time; the keys are drawn beside the text for whatever the player is holding, so text never names them. */
(function () {
  'use strict';
  const { KT, FT, FPM, DEG, wrap } = CW;

  // ---------------------------------------------------------------- what a step asks of the aircraft
  const o = s => s.craft.out, k = s => s.craft.controls;
  const kt = s => o(s).ias / KT, altFt = s => o(s).alt / FT, fpm = s => o(s).vs / FPM, gsKt = s => o(s).gs / KT;
  const aglFt = s => o(s).agl / FT, up = s => !o(s).onGround && o(s).agl > 3;
  const near = (a, b, d) => Math.abs(a - b) <= d;
  const hdgOff = (s, deg) => Math.abs(wrap(o(s).hdg - deg * DEG)) / DEG;
  const bankDeg = s => o(s).bank / DEG;
  const g = {};
  const approach = s => CW.nav.approach(s.craft.pos, s.tuned, g);
  const landed = (s, m) => !!m.report;
  const stopped = (s, m) => !!m.report && o(s).onGround && o(s).gs < 1.5;
  // a way point in a field's own (u, v)
  const at = (id, u, v) => CW.FIELDS[id].at(u, v, {});
  const dist = (s, p) => Math.hypot(s.craft.pos.x - p.x, s.craft.pos.z - p.z);
  const lowFail = ft => (s) => aglFt(s) < ft && !o(s).onGround ? 'low' : null;

  const offRunway = (s, m) => m.report && !m.report.onRunway ? 'offrunway' : null;
  // flown far past the runway without landing on it
  const flewPast = (s, m) => { if (m.report) return offRunway(s, m); const a = approach(s); return a.toThr < -(CW.FIELDS[s.tuned.field].len + 900) && Math.abs(a.across) < 800 ? 'missed' : null; };

  // the last steps of every flight that ends on a runway
  const flare = text => ({ id: 'flare', text: text || 'Just above the runway, ease the nose up and wait.', keys: ['noseUp', 'thrDown'], land: true, until: landed, fail: flewPast });
  const stop = () => ({ id: 'stop', text: 'Brake gently and stop on the runway.', keys: ['brake', 'thrDown'], stop: true, until: stopped, fail: offRunway });
  const idle = () => ({ id: 'idle', text: 'Over the fence now: take the power right off.', keys: ['thrDown'], mark: { ias: 60 }, until: s => k(s).throttle < 0.12 || o(s).onGround, fail: flewPast });
  const onPath = (id, text, mark, m2) => ({ id, text, keys: ['noseDown', 'noseUp', 'thrUp', 'thrDown'], mark, until: s => approach(s).toThr < (m2 || 500), fail: flewPast });

  // ---------------------------------------------------------------- scores, all 0..100
  const landingScore = (s, m) => m.report ? m.report.points : 0;
  // how well a height, speed or heading was held: 100 for none off on average, 40 at the edge of what is allowed
  const heldScore = (s, m) => Math.round(100 - 60 * Math.min(1, m.devN ? m.dev / m.devN : 0));
  const dev = (m, v) => { m.dev = (m.dev || 0) + Math.min(1.5, Math.abs(v)); m.devN = (m.devN || 0) + 1; };

  // ---------------------------------------------------------------- the school: Primer at Alder Green, runway 33, unless said
  const school = { craft: 'primer', field: 'alder', runway: '33', time: 'day', weather: 'clear', wind: { dir: 330, kt: 4 } };
  const opt = o => Object.assign({}, school, o);
  const farms = o => opt(Object.assign({ start: 'air', x: 8200, z: 4600, hdgDeg: 330 }, o));

  CW.LESSONS = [
    { id: 'takeoff', name: 'Taxi and take off', blurb: 'Roll from the apron to the runway, then fly.', craft: 'primer', options: opt({ start: 'park' }), steps: [
      { id: 'roll', text: 'Release the parking brake and add a little power.', keys: ['parkBrake', 'thrUp'], to: () => at('alder', -260, 75), until: s => o(s).gs > 2 },
      { id: 'taxi', text: 'Taxi to the yellow line, then follow it. Keep it slow.', keys: ['yawL', 'yawR', 'thrDown', 'brake'], to: () => at('alder', -255, 75), until: s => dist(s, at('alder', -260, 75)) < 30 || dist(s, at('alder', 60, 75)) < 90 },
      { id: 'hold', text: 'Follow the taxiway to the far end. Stay under 20 knots.', keys: ['yawL', 'yawR', 'thrDown', 'brake'], to: () => at('alder', 485, 75), until: s => dist(s, at('alder', 485, 75)) < 32 },
      { id: 'line', text: 'Turn onto the runway and point along the white line.', keys: ['yawL', 'yawR'], to: () => at('alder', 440, 0), mark: { hdg: 330 }, until: s => { const r = CW.nav.onRunway(s.craft.pos.x, s.craft.pos.z, o(s).hdg); return !!r && r.end.id === '33' && Math.abs(r.across) < 6 && hdgOff(s, 330) < 12; } },
      { id: 'power', text: 'Full power. Keep the white line under your nose.', keys: ['thrUp', 'yawL', 'yawR'], mark: { ias: 55 }, until: s => kt(s) >= 52 || up(s) },
      { id: 'rotate', text: 'Ease the nose up and let it fly off.', keys: ['noseUp'], mark: { ias: 55 }, until: s => up(s) && aglFt(s) > 30 },
      { id: 'climb', text: 'Climb to 1,300 feet, about 75 knots.', keys: ['noseUp', 'noseDown'], mark: { ias: 75, alt: 1310 }, until: s => altFt(s) >= 1300 }
    ], score: () => 90 },

    { id: 'level', name: 'Straight and level', blurb: 'Hold a height and a speed with small movements.', craft: 'primer', options: farms({ altFt: 2200, kt: 80 }), steps: [
      { id: 'climb', text: 'Add power and climb gently to 2,500 feet.', keys: ['thrUp', 'noseUp'], mark: { alt: 2500 }, until: s => near(altFt(s), 2500, 90) },
      { id: 'speed', text: 'Level off there. Set the power for 95 knots.', keys: ['noseDown', 'thrUp', 'thrDown'], mark: { alt: 2500, ias: 95 }, until: s => near(altFt(s), 2500, 130) && near(kt(s), 95, 6), hold: 3 },
      { id: 'keep', text: 'Hold both. Trim away any push you need.', keys: ['trimUp', 'trimDown', 'noseUp', 'noseDown'], mark: { alt: 2500, ias: 95 }, until: (s, m) => { dev(m, (altFt(s) - 2500) / 130); return near(altFt(s), 2500, 130) && near(kt(s), 95, 8); }, hold: 20 }
    ], score: heldScore },

    { id: 'turns', name: 'Turns', blurb: 'Bank to turn, roll out on a heading, keep your height.', craft: 'primer', options: farms({ altFt: 2500, kt: 90 }), steps: [
      { id: 'bank', text: 'Bank left to about 30 degrees, then hold it.', keys: ['rollL', 'noseUp'], until: s => bankDeg(s) < -20 && bankDeg(s) > -45, hold: 2 },
      { id: 'west', text: 'Level the wings on heading 240.', keys: ['rollL', 'rollR'], mark: { hdg: 240 }, until: s => hdgOff(s, 240) < 8 && Math.abs(bankDeg(s)) < 8, hold: 1.5 },
      { id: 'east', text: 'Now turn right, the short way, to heading 060.', keys: ['rollR', 'noseUp'], mark: { hdg: 60 }, until: s => hdgOff(s, 60) < 8 && Math.abs(bankDeg(s)) < 8, hold: 1.5 },
      { id: 'back', text: 'Turn left to 330 and keep 2,500 feet.', keys: ['rollL', 'noseUp'], mark: { hdg: 330, alt: 2500 }, until: (s, m) => { dev(m, (altFt(s) - 2500) / 250); return hdgOff(s, 330) < 8 && Math.abs(bankDeg(s)) < 8 && near(altFt(s), 2500, 250); }, hold: 2 }
    ], score: heldScore },

    { id: 'stall', name: 'Slow flight and stalls', blurb: 'Feel the wing give up, and get it back.', craft: 'primer', options: farms({ altFt: 4000, kt: 80 }), steps: [
      { id: 'slow', text: 'Power off. Hold your height by easing the nose up.', keys: ['thrDown', 'noseUp'], mark: { ias: 65, alt: 4000 }, until: s => k(s).throttle < 0.12 && kt(s) < 70, fail: lowFail(700) },
      { id: 'flaps', text: 'Lower all the flaps.', keys: ['flapsDown'], until: s => k(s).flaps >= s.spec.flaps.length - 1, fail: lowFail(700) },
      { id: 'stall', text: 'Keep easing back until the warning horn sounds.', keys: ['noseUp'], mark: { ias: 45 }, until: (s, m) => { if (!(o(s).stalled || o(s).warn || kt(s) < 44)) return false; m.from = altFt(s); return true; }, fail: lowFail(700) },
      { id: 'recover', text: 'Nose down first. Then full power.', keys: ['noseDown', 'thrUp'], mark: { ias: 65 }, until: (s, m) => { m.lost = Math.max(m.lost || 0, m.from - altFt(s)); return !o(s).stalled && !o(s).warn && kt(s) > 60 && k(s).throttle > 0.8; }, fail: lowFail(500) },
      { id: 'away', text: 'Raise the flaps and climb away.', keys: ['flapsUp', 'noseUp'], mark: { ias: 74 }, until: s => k(s).flaps === 0 && fpm(s) > 100, hold: 3, fail: lowFail(400) }
    ], score: (s, m) => Math.round(100 - Math.min(40, Math.max(0, (m.lost || 0) - 100) / 10)) },

    { id: 'descent', name: 'Descending', blurb: 'Go down at a chosen rate, then level off.', craft: 'primer', options: farms({ altFt: 3000, kt: 95 }), steps: [
      { id: 'begin', text: 'Less power. Let the nose settle into a descent.', keys: ['thrDown'], mark: { vs: -500 }, until: s => fpm(s) < -300 },
      { id: 'rate', text: 'Hold 500 feet a minute down at 80 knots.', keys: ['noseUp', 'noseDown', 'thrUp', 'thrDown'], mark: { vs: -500, ias: 80 }, until: (s, m) => { dev(m, (fpm(s) + 500) / 250); return near(fpm(s), -500, 250) && near(kt(s), 80, 9); }, hold: 12, fail: s => altFt(s) < 1400 ? 'low' : null },
      { id: 'level', text: 'Level off at 1,800 feet. Add power early.', keys: ['thrUp', 'noseUp'], mark: { alt: 1800, vs: 0 }, until: s => near(altFt(s), 1800, 120) && Math.abs(fpm(s)) < 250, hold: 5, fail: s => altFt(s) < 1200 ? 'low' : null }
    ], score: heldScore },

    { id: 'landing', name: 'Landing', blurb: 'Down the path, onto the numbers, and stop.', craft: 'primer', options: opt({ start: 'final', finalNm: 2 }), steps: [
      onPath('path', 'Keep two white and two red lights beside the runway.', { ias: 65 }),
      idle(), flare(), stop()
    ], score: landingScore },

    { id: 'crosswind', name: 'Crosswind landing', blurb: 'The wind wants you off the line. Do not let it.', craft: 'primer', options: opt({ start: 'final', finalNm: 2, wind: { dir: 260, kt: 12 } }), steps: [
      { id: 'crab', text: 'Wind from the left. Point a little into it.', keys: ['rollL', 'rollR'], mark: { ias: 65 }, until: s => approach(s).toThr < 1500 && Math.abs(g.across) < 30, fail: flewPast },
      onPath('path', 'Hold the centreline all the way down.', { ias: 65 }, 400),
      flare('Low down, straighten the nose with rudder, then ease up.'), stop()
    ], score: landingScore },

    { id: 'instruments', name: 'Instrument approach', blurb: 'Low cloud. Fly the needles until the lights appear.', craft: 'primer', options: opt({ field: 'merrin', runway: '27', start: 'final', finalNm: 8, weather: 'low', wind: { dir: 270, kt: 6 } }), steps: [
      { id: 'catch', text: 'Centre the two magenta diamonds. Add power for 90 knots.', keys: ['thrUp', 'rollL', 'rollR', 'noseUp'], mark: { ias: 90, hdg: 270 }, until: s => { const a = approach(s); return Math.abs(a.loc) < 1.2 * DEG && Math.abs(a.gs) < 0.4 * DEG && kt(s) > 75; }, hold: 6, fail: flewPast },
      { id: 'follow', text: 'Small corrections. Keep both diamonds in the middle.', keys: ['rollL', 'rollR', 'thrUp', 'thrDown'], mark: { ias: 90 }, until: (s, m) => { const a = approach(s); dev(m, a.loc / (2 * DEG)); return a.toThr < 2400; }, fail: flewPast },
      { id: 'slow', text: 'Slow to 65 knots and lower the flaps.', keys: ['thrDown', 'flapsDown'], mark: { ias: 65 }, until: s => (k(s).flaps >= 2 && kt(s) < 78) || approach(s).toThr < 500, fail: flewPast },
      flare('Runway in sight. Power off, then ease the nose up.'), stop()
    ], score: (s, m) => Math.round(landingScore(s, m) * 0.7 + heldScore(s, m) * 0.3) }
  ];

  // ---------------------------------------------------------------- challenges
  CW.CHALLENGES = [
    { id: 'highstone', name: 'Highstone in the morning', blurb: 'A short gravel strip, uphill, in a mountain valley.', craft: 'tussock',
      options: { craft: 'tussock', field: 'highstone', runway: '02', start: 'air', x: -5141, z: -3618, altFt: 4500, hdgDeg: 20, kt: 65, time: 'day', weather: 'clear', wind: { dir: 340, kt: 7 } }, steps: [
      { id: 'valley', text: 'Fly up the valley to the gravel strip.', keys: ['rollL', 'rollR', 'thrUp', 'thrDown'], to: () => at('highstone', -900, 0), mark: { ias: 60 }, until: s => approach(s).toThr < 1800, fail: flewPast },
      { id: 'slow', text: 'All the flaps, 50 knots, a steep steady path.', keys: ['flapsDown', 'thrDown'], mark: { ias: 50 }, until: s => approach(s).toThr < 250, fail: flewPast },
      flare('The strip climbs: ease up firmly, power off.'), stop()
    ], score: landingScore },

    { id: 'gale', name: 'Isobar in a crosswind', blurb: 'Sixty-four tonnes and twenty-eight knots from the side.', craft: 'isobar',
      options: { craft: 'isobar', field: 'merrin', runway: '27', start: 'final', finalNm: 6, time: 'day', weather: 'scattered', wind: { dir: 180, kt: 28, gust: 7 }, turb: 0.4 }, steps: [
      { id: 'crab', text: 'Wind from the left. Point into it and hold the line.', keys: ['rollL', 'rollR', 'thrUp', 'thrDown'], mark: { ias: 137 }, until: s => approach(s).toThr < 700, fail: flewPast },
      flare('At 30 feet, straighten with rudder and ease back.'), stop()
    ], score: landingScore },

    { id: 'glide', name: 'Engine out over the farms', blurb: 'The engine stops. Alder Green is within reach, just.', craft: 'primer',
      options: { craft: 'primer', field: 'alder', runway: '33', start: 'air', x: 6000, z: 5500, altFt: 3500, hdgDeg: 61, kt: 95, time: 'day', weather: 'scattered', wind: { dir: 330, kt: 6 } }, failAt: 10, steps: [
      { id: 'cruise', text: 'Enjoy the farms. Watch the engine.', keys: ['rollL', 'rollR'], until: s => !o(s).engines[0] },
      { id: 'glide', text: 'Engine out. Hold 68 knots: that glides furthest.', keys: ['noseUp', 'noseDown'], mark: { ias: 68 }, until: s => near(kt(s), 68, 7), hold: 3 },
      { id: 'field', text: 'Turn for Alder Green. Flaps only when you are sure.', keys: ['rollL', 'rollR', 'flapsDown'], mark: { ias: 68 }, to: () => at('alder', 0, 0), until: s => { const r = CW.nav.onRunway(s.craft.pos.x, s.craft.pos.z, o(s).hdg, 120); return o(s).agl < 40 && !!r; }, fail: offRunway },
      flare(), stop()
    ], score: landingScore },

    { id: 'nightils', name: 'Night ILS in low cloud', blurb: 'Dark, thick cloud, and a runway you see late.', craft: 'isobar',
      options: { craft: 'isobar', field: 'merrin', runway: '09', start: 'final', finalNm: 9, time: 'night', weather: 'low', wind: { dir: 90, kt: 6 } }, steps: [
      { id: 'follow', text: 'Keep both magenta diamonds in the middle.', keys: ['rollL', 'rollR', 'noseUp', 'noseDown', 'thrUp', 'thrDown'], mark: { ias: 137 }, until: s => approach(s).toThr < 1000, fail: flewPast },
      flare('Lights ahead. At 30 feet, power off and ease back.'), stop()
    ], score: landingScore },

    { id: 'island', name: 'Island run', blurb: 'Take off from Alder Green, land on Gannet, against the clock.', craft: 'primer', limit: 900, goal: ['gannet', '06'],
      options: { craft: 'primer', field: 'alder', runway: '15', start: 'runway', time: 'day', weather: 'scattered', wind: { dir: 120, kt: 9 } }, steps: [
      { id: 'away', text: 'Full power, then ease the nose up at 55 knots.', keys: ['thrUp', 'noseUp'], mark: { ias: 55 }, until: s => aglFt(s) > 300 },
      { id: 'cross', text: 'Turn for Gannet Island. Follow the arrow.', keys: ['rollL', 'rollR'], to: () => at('gannet', -2200, 0), mark: { alt: 1500 }, until: s => dist(s, at('gannet', 0, 0)) < 3500 },
      { id: 'join', text: 'Come in from the south-west. Slow down, flaps down.', keys: ['thrDown', 'flapsDown'], to: () => at('gannet', -1100, 0), mark: { ias: 65 }, until: s => { const r = CW.nav.onRunway(s.craft.pos.x, s.craft.pos.z, o(s).hdg, 200); return o(s).agl < 40 && !!r && r.field.id === 'gannet'; }, fail: offRunway },
      flare(), stop()
    ], score: (s, m) => Math.max(0, Math.round(landingScore(s, m) - Math.max(0, s.t - 420) / 12)) },

    { id: 'precision', name: 'On the numbers', blurb: 'Touch down on the aiming mark and stop close by.', craft: 'tussock',
      options: { craft: 'tussock', field: 'alder', runway: '15', start: 'final', finalNm: 2, time: 'day', weather: 'clear', wind: { dir: 150, kt: 7 } }, steps: [
      onPath('path', 'Aim at the two wide white bars.', { ias: 50 }, 250),
      flare('Power off. Touch down right on the bars.'), stop()
    ], score: (s, m) => { const r = m.report; if (!r) return 0; const past = r.along + r.roll - CW.FIELDS[r.field].aim; return Math.max(0, Math.round(r.points - Math.max(0, Math.abs(r.aimOff) - 15) / 2 - Math.max(0, past - 250) / 3)); } }
  ];
})();
