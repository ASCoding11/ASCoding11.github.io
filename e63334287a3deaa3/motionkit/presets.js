/*
 * Styles for MotionKit: named slider settings to start from. MotionKit.STYLES[id].sliders is an ordinary slider set, and
 * MotionKit.mix(style, amount, sliders...) lays your own settings over a style at any strength.
 *
 * The numbers follow research/technique.md and research/biomechanics.md: weight goes into the wind-up and recovery and not the
 * strike, freezes stay under half a second, realistic work stays near 50 and cartoons push past 75.
 */
(function (f) { if (typeof module === 'object' && module.exports) module.exports = f; else f(window.MotionKit); })(function (MK) {
  'use strict';
  var L = MK.STYLE_LIST = [
    { id: 'natural', name: 'As performed', note: 'The capture itself, nothing pushed.', sliders: {} },
    { id: 'real', name: 'Realistic game', note: 'Quick to start, honest weight, small follow-through. Sports and shooters.', sliders: { windup: 34, snap: 56, recover: 44, overlap: 12, loose: 8, overshoot: 18, impact: 56, effort: 55, hold: 8 } },
    { id: 'snappy', name: 'Snappy action', note: 'Almost no wind-up, a freeze on contact, quick recovery.', sliders: { windup: 12, snap: 72, hold: 24, recover: 34, pop: 24, follow: 62, exaggerate: 60, overlap: 18, power: 60, legPush: 60, gravity: 62, crouch: 24 } },
    { id: 'fighter', name: 'Fighting game', note: 'Big readable poses, long freeze, the hit held.', sliders: { windup: 30, snap: 88, hold: 52, recover: 46, pop: 46, load: 68, follow: 66, power: 72, reach: 62, exaggerate: 68, effort: 80, fps: 60 } },
    { id: 'brute', name: 'Heavy brute', note: 'Slow to load, slow to recover, the ground shakes.', sliders: { weight: 88, speed: 42, windup: 66, recover: 68, load: 66, power: 70, impact: 82, legPush: 42, bounce: 62, hipSway: 66, armsOut: 66, stance: 66, overlap: 30, hold: 34, follow: 66, effort: 75 }, body: 'brute' },
    { id: 'light', name: 'Light and quick', note: 'Weight off, up on the toes.', sliders: { weight: 18, speed: 58, bounce: 62, legPush: 62, lift: 60, impact: 30, recover: 34, windup: 32, snap: 62, overlap: 10 } },
    { id: 'cartoon', name: 'Cartoon', note: 'Pushed poses, squash and stretch, everything trails.', sliders: { exaggerate: 82, squash: 52, pop: 48, overlap: 34, loose: 18, overshoot: 48, hold: 18, load: 76, follow: 74, crouch: 74, legPush: 64, hang: 34, bounce: 72, lift: 64, effort: 85, armSwing: 60 }, body: 'cartoon' },
    { id: 'rubberhose', name: 'Rubber hose', note: '1930s cartoons: bendy limbs, a bounce on every beat.', sliders: { exaggerate: 78, rubber: 78, squash: 62, overlap: 58, loose: 34, overshoot: 60, bounce: 88, elbows: 36, hipSway: 72, lift: 68, bend: 72, fps: 60, goofy: 14, load: 78, follow: 78 }, body: 'ink' },
    { id: 'anime', name: 'Anime', note: 'Long load, one violent frame, then a held pose.', sliders: { windup: 58, snap: 96, hold: 60, recover: 56, pop: 72, load: 78, follow: 82, power: 80, reach: 64, exaggerate: 74, hang: 58, legPush: 74, gravity: 60, lean: 60, fps: 60, effort: 90 } },
    { id: 'stopmotion', name: 'Stop motion', note: 'Twelve poses a second, each one a little off, no blur.', sliders: { fps: 20, boil: 34, pop: 22, exaggerate: 62, overlap: 0, loose: 0, bounce: 58, impact: 58 }, body: 'clay' },
    { id: 'platformer', name: 'Platformer', note: 'Leaves the ground at once, floats at the top, drops fast.', sliders: { crouch: 12, legPush: 80, gravity: 66, hang: 72, impact: 34, recover: 20, windup: 10, squash: 36, bounce: 58, speed: 56, lift: 62, exaggerate: 64, overlap: 16, snap: 70 }, body: 'chibi' },
    { id: 'superhero', name: 'Superhero', note: 'Huge jumps, a hard landing, chest first.', sliders: { legPush: 100, gravity: 46, crouch: 72, impact: 84, hang: 26, bend: 36, look: 58, armsOut: 58, stance: 60, stride: 64, power: 74, snap: 74, hold: 34, follow: 60, load: 62, exaggerate: 62, weight: 58 } },
    { id: 'dumb', name: 'Dumb puncher', note: 'Swings from way back, misses the brakes, nearly falls over.', sliders: { wild: 92, load: 84, follow: 92, windup: 64, snap: 56, recover: 66, power: 74, overlap: 30, loose: 22, overshoot: 45, goofy: 16, effort: 95, elbows: 38 } },
    { id: 'goofy', name: 'Goofy', note: 'Head and elbows with a mind of their own.', sliders: { goofy: 78, loose: 30, overshoot: 55, overlap: 36, bounce: 76, lift: 72, armSwing: 72, hipSway: 70, wild: 46, exaggerate: 64 } },
    { id: 'ragdoll', name: 'Half rag doll', note: 'Party-game wobble: every joint on a soft spring.', sliders: { loose: 92, overshoot: 62, overlap: 62, goofy: 22, uneven: 16, head: 76, wild: 52, recover: 62, follow: 78, impact: 72, bend: 66 }, body: 'bean' },
    { id: 'robot', name: 'Robot', note: 'Moves one thing at a time and stops dead.', sliders: { pop: 88, twist: 12, bend: 8, head: 8, hipSway: 12, overlap: 0, loose: 0, follow: 14, armSwing: 42, bounce: 28, effort: 0, exaggerate: 46, windup: 42, recover: 40 }, body: 'robot' },
    { id: 'moon', name: 'On the Moon', note: 'One sixth of the gravity. The push takes just as long, the air does not.', sliders: { gravity: 0, legPush: 56, impact: 22, bounce: 72, armsOut: 58, stride: 60, lift: 58 } },
    { id: 'tired', name: 'Exhausted', note: 'Low, late and dragging.', sliders: { speed: 36, lean: 66, look: 28, lift: 18, armSwing: 28, bounce: 60, weight: 70, overlap: 42, loose: 22, overshoot: 10, bend: 68, recover: 72, legPush: 30, low: 10, snap: 34, power: 34, windup: 62 } },
    { id: 'old', name: 'Old', note: 'Short careful steps, stiff back, late hands.', sliders: { speed: 32, stride: 24, lift: 24, twist: 18, bend: 40, lean: 68, look: 58, low: 14, armSwing: 26, elbows: 64, tremble: 14, legPush: 22, crouch: 30, snap: 24, power: 28, recover: 76, uneven: 14 } },
    { id: 'scared', name: 'Scared', note: 'Small, tucked in and shaking.', sliders: { tremble: 58, low: 22, lean: 58, armsOut: 12, elbows: 84, stride: 36, speed: 62, twist: 34, head: 78, armSwing: 32, power: 26, reach: 34, load: 34, recover: 30 } },
    { id: 'sneaky', name: 'Sneaky', note: 'Bent knees, high feet, soft landings.', sliders: { low: 48, lean: 64, lift: 74, speed: 40, impact: 8, bounce: 34, stride: 62, elbows: 72, armSwing: 44, look: 60, pop: 26, exaggerate: 60 } },
    { id: 'swagger', name: 'Swagger', note: 'Chest up, hips and shoulders rolling.', sliders: { hipSway: 78, twist: 72, lean: 40, look: 60, armsOut: 64, speed: 44, stance: 58, armSwing: 62, overlap: 26, loose: 12, bounce: 60, load: 60, recover: 58 } }
  ];
  var by = MK.STYLES = {}; L.forEach(function (s) { by[s.id] = s; });
  // a style at a strength (0 to 1), with any number of slider sets over it. Later ones win
  MK.mix = function (style, amount) {
    var o = {}, s = by[style], k, i, a = amount === undefined ? 1 : amount; if (s) for (k in s.sliders) { var d = MK.SLIDER[k].def, v = d + (s.sliders[k] - d) * a; if (k === 'fps') v = a > 0.4 ? s.sliders[k] : 100; o[k] = Math.round(v); }
    for (i = 2; i < arguments.length; i++) if (arguments[i]) for (k in arguments[i]) o[k] = arguments[i][k]; return o;
  };
  // characters for the playground and for a first try in a game: a body, a style and a recipe for each job
  MK.CHARACTERS = [
    { id: 'default', name: 'Everyday', body: 'dummy', style: 'real', roles: {} },
    { id: 'brawler', name: 'Brawler', body: 'brute', style: 'brute', roles: { idle: 'guard', walk: 'walkHeavy', heavy: 'smash', light: ['haymaker', 'dumbPunch'], emote: 'walkBeatChest' } },
    { id: 'toon', name: 'Toon', body: 'cartoon', style: 'cartoon', roles: { walk: 'doubleBounce', run: 'runKnees', sprint: 'scramble', jump: 'cartoonJump', heavy: 'dumbPunch', throw: 'bigThrow', emote: 'danceSilly' } },
    { id: 'ninja', name: 'Ninja', body: 'runner', style: 'snappy', roles: { idle: 'guard', walk: 'sneak', run: 'sneakRun', light: ['jab', 'cross', 'uppercut'], kick: 'spinKick', heavy: 'risingUppercut' } },
    { id: 'clay', name: 'Clay man', body: 'clay', style: 'stopmotion', roles: { walk: 'walkFunny', emote: 'danceSilly' } },
    { id: 'zombie', name: 'Zombie', body: 'hero', style: 'natural', roles: { idle: 'idleZombie', walk: 'walkZombie', run: 'runZombie', light: ['streetPunch'], heavy: 'haymaker' } },
    { id: 'hero', name: 'Superhero', body: 'hero', style: 'superhero', roles: { run: 'runF', heavy: 'risingUppercut', kick: 'jumpKick', jump: 'groundPound' } },
    { id: 'wobbler', name: 'Wobbler', body: 'bean', style: 'ragdoll', roles: { walk: 'walkFunny2', run: 'runWild', light: ['dumbPunch'], emote: 'danceWild' } }
  ];

  // ---------------------------------------------------------------- plain words: "high jump, leg push 36 but 25 arm swing, more gravity"
  var WORDS = {
    speed: 'speed|overall speed|tempo', windup: 'wind-up|windup|wind up|wind-up time|anticipation', snap: 'strike speed|punch speed|kick speed|throw speed|swing speed|snap', hold: 'hit pause|hit stop|hitstop|hit-stop|freeze|hold', recover: 'recovery|recovery time|recover', pop: 'pose to pose|snappy|snappiness|pop',
    gravity: 'gravity', legPush: 'leg push|leg power|push off|push-off|impulse|jump power|jump height|spring', crouch: 'crouch|crouch before the jump|dip', impact: 'landing hardness|landing|impact|hit the ground|land|landing force', hang: 'hang time|hang|float', power: 'body behind it|power|hip power|force', weight: 'body weight|weight|heavy|heaviness',
    armSwing: 'arm swing|arm swings|arms swing|arms', elbows: 'elbow bend|elbows|elbow', armsOut: 'arms out|arms wide', twist: 'torso twist|twist|hip twist|shoulder twist', bend: 'spine bend|back bend|spine|bend', lean: 'lean|leaning', hipSway: 'hip sway|hips|sway', head: 'head movement|head bob|head', look: 'chin|look up', bounce: 'bounce|bounciness|bob', stride: 'step length|stride|stride length|step size|steps', lift: 'foot lift|knee lift|feet lift|high knees', stance: 'feet apart|stance|stance width', low: 'knee bend|squat|knees',
    load: 'wind-up size|coil|load', wild: 'wild swing|wild|dumb|dumbness|haymaker', follow: 'follow through|follow-through|followthrough', reach: 'reach', aimUp: 'aim height|aim up', aimSide: 'aim side',
    exaggerate: 'exaggeration|exaggerate|exaggerated', overlap: 'drag|overlap|trailing|lag', loose: 'looseness|loose|floppy|floppiness|rag doll', overshoot: 'overshoot|springy|springiness', squash: 'squash and stretch|squash|stretch', rubber: 'rubber limbs|rubber|stretchy arms|stretchy', goofy: 'goofy|goofiness|silly', uneven: 'uneven steps|uneven|limp', tremble: 'tremble|shaking|shake', fps: 'frame rate|framerate|fps', boil: 'clay jitter|jitter|boil|wobble', fist: 'fists|hands', effort: 'effort in the face|effort|face'
  }, SAY = []; Object.keys(WORDS).forEach(function (id) { WORDS[id].split('|').forEach(function (w) { SAY.push([w, id]); }); SAY.push([id.toLowerCase(), id]); }); SAY.sort(function (a, b) { return b[0].length - a[0].length; });
  var MOVEWORD = { jump: 'jumpHigh', punch: 'cross', kick: 'roundhouse', throw: 'throwGame', walk: 'walk', run: 'run', sprint: 'sprint', roll: 'roll', dodge: 'roll', dance: 'danceSilly', idle: 'idle', stand: 'idle', wave: 'wave', land: 'jumpHigh', fall: 'facePlant', sneak: 'sneak', flip: 'backflip', sword: 'sword1', pitch: 'pitch', slip: 'banana', 'dumb punch': 'dumbPunch', 'high jump': 'jumpHigh' };
  var AMOUNT = [[/\b(no|zero|without)\b/, 0], [/\b(a lot more|much more|way more|really)\b/, 88], [/\b(max|maximum|full|total)\b/, 100], [/\b(a bit more|slightly more|a little more)\b/, 62], [/\b(a bit less|slightly less|a little less)\b/, 40], [/\b(a lot less|much less|way less|barely|tiny)\b/, 12], [/\b(more|high|big|hard|harder|higher|bigger|strong|long|longer|fast|faster)\b/, 74], [/\b(less|low|small|soft|softer|lower|smaller|weak|short|shorter|slow|slower|little)\b/, 27]];
  function word(t, w) { var i = t.indexOf(w), a, b; while (i >= 0) { a = i ? t[i - 1] : ' '; b = t[i + w.length] || ' '; if (!/[a-z0-9]/.test(a) && !/[a-z0-9]/.test(b)) return i; i = t.indexOf(w, i + 1); } return -1; }
  MK.recipe.say = function (txt) {
    var t = ' ' + String(txt || '') + ' ', out = MK.recipe.read(/[=]/.test(t) ? t : ''), low, list, i, k; out.unknown = []; out.style = null; if (/[=]/.test(t)) return out; low = t.toLowerCase().replace(/[’']/g, '').replace(/\s+/g, ' ');
    // a style or a body, if it is called one
    var st = /\b(?:style|feel)[: ]+([a-z -]+)|\b(?:like|in) (?:a |an |the )?([a-z -]+?)(?: style| feel|,|$)/.exec(low); L.forEach(function (s) { [s.name.toLowerCase(), s.id].forEach(function (n) { if (!out.style && (word(low, n + ' style') >= 0 || (st && word(st[1] || st[2] || '', n) >= 0))) { out.style = s.id; low = low.replace(n + ' style', ' '); } }); });
    // the move: the longest name that appears
    var names = Object.keys(MOVEWORD).map(function (w) { return [w, MOVEWORD[w]]; }).concat(MK.order.map(function (id) { return [MK.moves[id].label.toLowerCase().replace(/ \(.*\)/, ''), id]; }), MK.order.map(function (id) { return [id.toLowerCase(), id]; })).sort(function (a, b) { return b[0].length - a[0].length; });
    for (k = 0; k < names.length; k++) if (/ /.test(names[k][0])) { i = word(low, names[k][0]); if (i >= 0) { out.move = names[k][1]; low = low.slice(0, i) + '#' + low.slice(i + names[k][0].length); break; } }      // a name of several words first, so 'dumb punch' is not read as a slider
    var parts = low.split(/[,;\n]|\band\b|\bbut\b|\bwith\b|\bthen\b|\. /), wait = null, loneId = null; for (i = 0; i < parts.length; i++) {
      var s = ' ' + parts[i] + ' ', found = [], nums = [], m, r = /(^|[^a-z0-9])(\d+(?:\.\d+)?)(?=[^a-z0-9]|$)/g, u = s; while ((m = r.exec(s))) nums.push([m.index, clampN(+m[2])]);
      for (k = 0; k < SAY.length; k++) { var at = word(u, SAY[k][0]); if (at >= 0) { found.push([at, SAY[k][1]]); u = u.slice(0, at) + SAY[k][0].replace(/./g, '~') + u.slice(at + SAY[k][0].length); k--; if (found.length > 12) break; } } found.sort(function (a, b) { return a[0] - b[0]; });
      if (!out.move) for (k = 0; k < names.length; k++) if (word(u.replace(/~/g, '#'), names[k][0]) >= 0) { out.move = names[k][1]; break; }
      if (found.length && nums.length) { var before = nums[0][0] < found[0][0]; found.forEach(function (f, x) { var n = nums[Math.min(x, nums.length - 1)]; if (x < nums.length) out.sliders[f[1]] = n[1]; }); if (before && nums.length > found.length) wait = nums[nums.length - 1][1]; continue; }
      if (found.length) { var q = null; if (wait !== null) { q = wait; wait = null; } else for (k = 0; k < AMOUNT.length; k++) if (AMOUNT[k][0].test(u)) { q = AMOUNT[k][1]; break; } if (q !== null) found.forEach(function (f) { out.sliders[f[1]] = q; }); else loneId = found[0][1]; continue; }
      if (nums.length) { if (loneId) { out.sliders[loneId] = nums[0][1]; loneId = null; } else wait = nums[0][1]; continue; }
      if (parts[i].trim() && !out.move) out.unknown.push(parts[i].trim());
    } return out;
  };
  function clampN(v) { return Math.max(0, Math.min(100, v)); }

  // ---------------------------------------------------------------- a whole character as text: what the playground copies, and what a game loads
  //   character: Toon
  //   body: cartoon head=60 shirt=#f2c230
  //   walk: doubleBounce exaggerate=82
  //   punches: jab snap=70 | cross snap=70 | hook
  // MotionKit.character.read(text) -> { name, body, props, looks, kit }, and kit goes straight into new MotionKit.Actor(figure.body, kit)
  var ROLE = { punches: 'light', punch: 'light', light: 'light', 'big punch': 'heavy', heavy: 'heavy', standing: 'idle', idle: 'idle', celebrate: 'emote', emote: 'emote', dodge: 'roll', roll: 'roll', 'running jump': 'runJump', 'get hit': 'hurt', 'knocked out': 'ko', 'get up': 'getUp', walk: 'walk', run: 'run', sprint: 'sprint', jump: 'jump', kick: 'kick', throw: 'throw', 'all moves': 'all', all: 'all' }, NAME = { light: 'punches', heavy: 'big punch', idle: 'standing', emote: 'celebrate', roll: 'dodge', runJump: 'running jump', hurt: 'get hit', ko: 'knocked out', getUp: 'get up', all: 'all moves' };
  MK.character = {
    write: function (c) {
      var o = ['character: ' + (c.name || 'Untitled')], b = 'body: ' + (c.body || 'dummy'), k; for (k in c.props || {}) if (Math.round(c.props[k]) !== 50) b += ' ' + k + '=' + Math.round(c.props[k]); for (k in c.looks || {}) b += ' ' + k + '=#' + ('000000' + c.looks[k].toString(16)).slice(-6); o.push(b);
      // what every move shares goes on one line, and each move's own line only says where it differs
      var list = [], same = {}, kit = {}, id, need = function (x) { x = typeof x === 'string' ? MK.recipe.read(x) : x; var s = {}, a = c.kit.all || {}; for (id in a) s[id] = a[id]; for (id in x.sliders || {}) s[id] = x.sliders[id]; x = { move: x.move, sliders: s }; list.push(x); return x; };
      for (k in c.kit) if (k !== 'all') kit[k] = Array.isArray(c.kit[k]) ? c.kit[k].map(need) : need(c.kit[k]);
      MK.SLIDERS.forEach(function (s) { var n = {}, on = 0, best = null; list.forEach(function (x) { if (MK.moves[x.move] && !MK.applies(s, MK.moves[x.move])) return; var v = x.sliders[s.id]; v = v === undefined ? s.def : Math.round(v); on++; n[v] = (n[v] || 0) + 1; if (best === null || n[v] > n[best]) best = v; }); if (best !== null && +best !== s.def && n[best] > on / 2) same[s.id] = +best; });
      if (list.length && list.every(function (x) { return x.sliders.mirror; })) same.mirror = true;
      var one = function (x) { var d = {}, c1 = MK.moves[x.move], t; MK.SLIDERS.forEach(function (s) { if (c1 && !MK.applies(s, c1)) return; var v = x.sliders[s.id] === undefined ? s.def : Math.round(x.sliders[s.id]), b = same[s.id] === undefined ? s.def : same[s.id]; if (v !== b) d[s.id] = v; }); t = x.move; for (id in d) t += ' ' + id + '=' + d[id]; if (x.sliders.mirror && !same.mirror) t += ' mirror=1'; var jj = MK.recipe.write('', { joints: x.sliders.joints }).trim(); return jj ? t + ' ' + jj : t; };
      if (Object.keys(same).length) o.push('all moves: ' + MK.recipe.write('', same).trim()); for (k in kit) o.push((NAME[k] || k) + ': ' + (Array.isArray(kit[k]) ? kit[k].map(one).join(' | ') : one(kit[k]))); return o.join('\n');
    },
    read: function (txt) {
      var c = { name: '', body: 'dummy', props: {}, looks: {}, kit: {} }, any = false, under = {}, over = null, i; String(txt || '').split(/\n/).forEach(function (l) {
        var m = /^\s*([a-z ]+?)\s*:\s*(.+?)\s*$/i.exec(l); if (!m) return; var k = m[1].toLowerCase(), v = m[2]; if (k === 'character' || k === 'name') { c.name = v.slice(0, 40); return; }
        if (k === 'body') { any = true; v.split(/\s+/).forEach(function (w, i) { var n = /^(\w+)=(#?)([\w.]+)$/.exec(w); if (!n) { if (!i && /^\w+$/.test(w)) c.body = w; } else if (n[2]) { if (/^[0-9a-f]{6}$/i.test(n[3])) c.looks[n[1]] = parseInt(n[3], 16); } else if (!isNaN(+n[3])) c.props[n[1]] = clampN(+n[3]); }); return; }
        if (k === 'style') { m = /^(\w+)(?:\s+(\d+)%?)?$/.exec(v.toLowerCase()); if (m && MK.STYLES[m[1]]) { any = true; under = MK.mix(m[1], m[2] === undefined ? 1 : clampN(+m[2]) / 100); } return; }
        var r = ROLE[k]; if (!r) return; any = true; if (r === 'all') { over = MK.recipe.read('x ' + v).sliders; return; } var list = v.split('|').map(function (x) { var y = MK.recipe.read(x), z; if (!MK.moves[y.move]) { z = MK.recipe.say(x); if (z.move) y = z; } return y; }).filter(function (x) { return x.move && MK.moves[x.move]; }).map(function (x) { return { move: x.move, sliders: x.sliders }; }); if (list.length) c.kit[r] = r === 'light' ? list : list[0];
      }); for (i in over || {}) under[i] = over[i]; if (Object.keys(under).length) c.kit.all = under; return any ? c : null;
    }
  };
  return MK;
});
