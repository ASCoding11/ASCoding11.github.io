// Say Squish!: the rules, played by bots in node. No page and no network. From the repo root, any of these can run side by side:
//   node e63334287a3deaa3/say-squish/tests/rules.js shows|text|fair|words|moves|kinds
// shows: whole shows for 2 to 8 people. text: everything one phone sends another, there and back, and rubbish. fair: standing still or hopping about must not win.
// words: captions, prizes, the solo jobs. moves: hands, feet and hats: feet don't slide, nothing flies off, and a photo looks the same on every phone.
const SQ = require('../core.js'), Sh = require('../show.js'), W = require('../words.js'), QR = require('../qr.js'), Mv = require('../move.js'), part = process.argv[2] || 'all'; let bad = 0;
const ok = (v, name, x) => { console.log(v ? 'ok  ' : 'FAIL', name, v ? '' : JSON.stringify(x)); if (!v) bad++; return v; }, want = p => part === 'all' || part === p;
const seats = (n, people = 0) => Array.from({ length: n }, (_, i) => ({ uid: i < people ? 'u' + i : '', name: 'P' + i, look: i, bot: i >= people }));
function play(o, inputs, each) { const M = Sh.make(o); let t = 0; while (M.ph !== 'end') { Sh.step(M, M.ph === 'play' && inputs ? inputs(M.S) : null, true); if (each) each(M); if (++t > 60 * 60 * 12) throw new Error('never ends'); } M.secs = t / 60; return M; }

if (want('shows')) {
  for (let n = 2; n <= 8; n++) {
    let worst = ''; const M = play({ seed: 40 + n, seats: seats(n), rounds: 5 }, null, M => { if (M.S) for (const p of M.S.ps) if (![p.x, p.y, p.z, p.vx, p.vz, p.smile, p.sum].every(isFinite) || Math.abs(p.x) > 9 || p.z < -0.01 || p.z > SQ.DEEP + 0.01 || p.y > 4) worst = worst || JSON.stringify([M.S.kind, p]); });
    ok(!worst, n + ' play: nobody leaves the world', worst); ok(M.pics.length === M.plan.reduce((a, p) => a + (p.shots || SQ.KINDS[p.kind].shots), 0), n + ' play: every photo is in the album', M.pics.length); ok(M.sums.every((s, i) => s === M.pics.reduce((a, p) => a + p.rows[i].pts, 0)), n + ' play: the scores are the photos added up', M.sums);
    ok(M.secs < 5 * 75 + 30, n + ' play: five rounds in about five minutes', M.secs);
  }
  const a = play({ seed: 9, seats: seats(6), rounds: 3 }), b = play({ seed: 9, seats: seats(6), rounds: 3 }); ok(a.sums.join() === b.sums.join() && Sh.packPic(a.pics[7]) === Sh.packPic(b.pics[7]), 'the same show twice is the same', [a.sums, b.sums]);
  { const K = SQ.NAMES.length; let odd = '', seenAll = 0; for (let s = 0; s < 60; s++) {
    const a = Sh.plan(s, 5), had = a.map(p => p.kind), b = Sh.plan(s + 500, 5, had), n = Math.min(5, K), first = new Set(had).size, both = new Set(had.concat(b.map(p => p.kind))).size; if (both === K) seenAll++;
    if (a[0].kind !== 'class' || a[0].shots !== 3 || first !== n || a.length !== 5 || b.length !== 5 || new Set(b.map(p => p.kind)).size !== n) odd = odd || ['kinds', a, b]; for (const l of [a, b]) if (l.some((p, i) => p.dbl !== (i === 4) || p.tw && i < Math.min(4, K))) odd = odd || ['double', l]; if (K > 5 && had.includes(b[0].kind)) odd = odd || ['starts with something old', had, b]; const c = Sh.plan(s, 1, had); if (c.length !== 1 || c[0].dbl) odd = odd || c; }
    ok(!odd, 'a first show starts with a short class photo, every round is another kind, the last one counts double', odd); ok(seenAll === 60, 'nobody needs more than two shows to see all ' + K + ' kinds', seenAll); }
  // people drop out for a bot and come back
  const M = Sh.make({ seed: 3, seats: seats(4, 4), rounds: 1 }); let k = 0; while (M.ph !== 'end') { if (k++ === 600) M.seats[2].bot = true; if (k === 1500) M.seats[2].bot = false; Sh.step(M, [null, null, null, null], true); } ok(M.sums.length === 4, 'a seat goes to a bot and back');
}
if (want('text')) {
  let big = 0, bigS = 0, bigP = 0, wrong = '';
  for (const kind of SQ.NAMES) for (const tw of SQ.TWISTS) { const M = play({ seed: 77, seats: seats(8, 8).map(s => ({ ...s, uid: 'x'.repeat(28), name: 'W'.repeat(12), bot: true })), plan: [{ kind, tw, dbl: true }] }, null, M => {
    if (M.S && M.S.tick % 23 === 0) { const t = SQ.pack(M.S), U = SQ.unpack(t); big = Math.max(big, t.length); if (!U || SQ.pack(U) !== t) wrong = wrong || kind + ' round ' + t; } });
    const s = Sh.packShow(M), u = Sh.unpackShow(s); bigS = Math.max(bigS, s.length); if (!u || Sh.packShow(u) !== s) wrong = wrong || 'show ' + s; for (const p of M.pics) { const t = Sh.packPic(p), q = Sh.unpackPic(t); bigP = Math.max(bigP, t.length); if (!q || Sh.packPic(q) !== t) wrong = wrong || 'photo ' + t; } }
  ok(!wrong, 'a round, a show and a photo come back from text exactly as they went', wrong); ok(big + bigS + bigP + 400 < 3500, 'all of it in one update stays under the relay\'s 4 KB (round ' + big + ', show ' + bigS + ', photo ' + bigP + ')');
  // carrying on from the text, as a phone that takes over does
  const S = SQ.newRound({ kind: 'selfie', n: 6, seed: 5, bots: Array(6).fill(0.5) }); for (let i = 0; i < 900; i++) SQ.step(S); const T = SQ.unpack(SQ.pack(S)); T.bots = S.bots; while (T.ph !== 'over') SQ.step(T); ok(T.shot === T.shots && T.ps.every((p, i) => p.sum >= S.ps[i].sum), 'a round goes on from its text');
  // rubbish from a stranger
  const good = [SQ.pack(S), Sh.packShow(Sh.make({ seed: 1, seats: seats(5), rounds: 3 })), Sh.packPic(play({ seed: 2, seats: seats(5), rounds: 1 }).pics[0])], fns = [SQ.unpack, Sh.unpackShow, Sh.unpackPic], rnd = SQ.rng(8); let n = 0, err = '';
  for (let i = 0; i < 6000; i++) { const w = i % 3; let t = good[w]; for (let j = 0; j < 1 + rnd() * 6; j++) { const a = Math.floor(rnd() * t.length), b = Math.floor(rnd() * 12); t = t.slice(0, a) + ['', 'zzzzzzzz', '-', ',', ';', '|', 'NaN', '9e99', '[', '"', '{}', 'null'][Math.floor(rnd() * 12)] + t.slice(a + b); } try { const q = fns[w](t); if (q) { n++; if (w === 0) { q.bots = Array(q.n).fill(0.5); for (let k = 0; k < 20; k++) SQ.step(q); SQ.solo(q, 0, { mx: 1, mz: 0, hop: true }); if (q.ps.some(p => !isFinite(p.x + p.z + p.y))) throw new Error('NaN'); } if (w === 1) { Sh.step(q, [], true); Sh.ranks(q); } if (w === 2) W.caption(q, 1, {}); } } catch (e) { err = err || e.message + ' from ' + t.slice(0, 200); } }
  ok(!err, 'rubbish never breaks anything (' + n + ' of 6000 were still readable)', err); for (const t of [null, undefined, '', '||', 5, {}, '[]', 'null', '{"l":[null],"q":[null,null],"m":[]}']) for (const f of fns) try { f(t); } catch (e) { ok(false, 'rubbish: ' + String(t), e.message); }
  ok(QR.grid('https://ascoding11.com/e63334287a3deaa3/say-squish/#sq-mop-123').length === 33 && !QR.grid('x'.repeat(400)), 'the QR code of an invite is version 4');
}
if (want('kinds')) {
  // the three rounds that keep three bits for everybody
  let odd = {}; const no = (k, x) => { odd[k] = odd[k] || x; };
  for (let r = 0; r < 24; r++) for (const kind of ['cake', 'stools', 'pile']) {
    const n = 2 + r % 7, S = SQ.newRound({ kind, n, seed: 900 + r * 13, bots: Array(n).fill(0.2 + 0.1 * (r % 7)) }); let last = 99, tall = 0;
    while (S.ph !== 'over') { SQ.step(S);
      if (kind === 'cake') { let all = 0; S.ps.forEach((p, i) => { const v = SQ.slot(S, i); all += (v >> 1) + (v & 1); if (v & 1 && (p.down > 0 || p.off)) no('cake', 'holding a slice on the floor'); }); if (all + SQ.cakeLeft(S) !== Math.round(n * 1.4) + 1) no('cake', ['slices do not add up', all, SQ.cakeLeft(S)]); const e = SQ.nap(S); if (S.ph === 'go' && S.t > SQ.WAKE && (e.wake || e.eye > 0.5)) no('cake', 'awake too early'); if (S.ph === 'go' && S.t < SQ.WAKE - 0.3 && e.eye < 0.5) no('cake', 'no warning'); }
      if (kind === 'stools') { const on = S.ps.filter(p => p.sit), seats = new Set(on.map(p => p.seat)); if (seats.size !== on.length) no('stools', 'two on one stool'); if (on.some(p => SQ.above(S, p.seat) > 0)) no('stools', 'sitting on thin air'); S.ps.forEach((p, i) => { if (!!SQ.slot(S, i) !== p.sit) no('stools', 'the bits are wrong'); }); }
      if (kind === 'pile') S.ps.forEach((p, i) => { const v = SQ.slot(S, i); tall = Math.max(tall, v); if (v && Math.abs(p.y - v * SQ.HEAD) > 0.8) no('pile', ['level and height disagree', v, p.y]); if (!p.air && !p.off && p.y > 0.4 && p.on < 0) no('pile', ['standing on nothing', p.y]); });
    }
    for (const p of S.pics) { if (kind === 'stools') { if (p.props.length > last) no('stools', 'more stools than before'); last = p.props.length; p.rows.forEach((q, i) => { if (q.pts > 0 !== !!(p.hold >> 3 * i & 7)) no('stools', 'points for standing'); }); } if (kind === 'cake') p.rows.forEach(q => { if (q.by === 99 && q.pts) no('cake', 'caught, and points all the same'); }); } if (kind === 'stools' && last !== 1) no('stools', 'it does not end with one stool');
  }
  for (const k of ['cake', 'stools', 'pile']) ok(!odd[k], k + ': the rules hold in 24 rounds with 2 to 8 people', odd[k]);
  { // you walk onto a stool with the stick held: you stay on it, and get up when you push again
    const S = SQ.newRound({ kind: 'stools', n: 2, seed: 8, bots: [null, null] }), P = S.ps[0], b = () => S.props[0]; while (S.ph !== 'go' || SQ.above(S, 0)) SQ.step(S, [null, null]); P.x = b().x + 1; P.z = b().z; P.y = 0; P.air = false; P.off = P.down = P.flat = 0; S.ps[1].x = b().x > 0 ? -1.5 : 1.5; let i = 0; while (!P.sit && i++ < 90) SQ.step(S, [{ mx: -1, mz: 0, hop: false }, null]); for (i = 0; i < 24; i++) SQ.step(S, [{ mx: -1, mz: 0, hop: false }, null]); const held = P.sit; for (i = 0; i < 6; i++) SQ.step(S, [null, null]); for (i = 0; i < 14; i++) SQ.step(S, [{ mx: 1, mz: 0, hop: false }, null]); ok(held && !P.sit, 'the stick you arrive with doesn\'t get you up again, the next push does', [held, P.sit]); }
  { const S = SQ.newRound({ kind: 'pile', n: 3, seed: 5, bots: [null, null, null] }); while (S.ph !== 'go') SQ.step(S, [null, null, null]); const [a, b, c] = S.ps; a.x = b.x = c.x = 0; a.z = b.z = c.z = 1.5; a.y = 0; b.y = SQ.HEAD; b.air = c.air = true; b.vy = c.vy = -0.1; c.y = SQ.HEAD * 2 + 0.05; b.used = c.used = true; for (let i = 0; i < 40; i++) SQ.step(S, [null, null, null]); const up = [0, 1, 2].map(i => SQ.slot(S, i)); ok(up.join() === '0,1,2', 'three on top of each other stay there', up); for (let i = 0; i < 60; i++) SQ.step(S, [{ mx: 0, mz: 0, hop: i < 3 }, null, null]); ok(S.ps.every((p, i) => SQ.slot(S, i) < 2 && p.y < SQ.HEAD * 1.2), 'when the bottom one hops, the tower is gone', S.ps.map(p => p.y)); }
}
if (want('fair')) {
  const R = 14, styles = { still: () => null, hops: (S, p) => ({ mx: Math.sin(S.tick / 40), mz: Math.cos(S.tick / 55), hop: true }), careful: (S, p) => { p.ai = S.br || null; const a = SQ.think(S, p, 0.95); S.br = p.ai; p.ai = null; return a; } };
  for (const kind of SQ.NAMES) { const res = {}; for (const s in styles) { let win = 0, mine = 0, rest = 0; for (let r = 0; r < R; r++) { const S = SQ.newRound({ kind, n: 6, seed: 300 + r * 17, bots: [null, 0.4, 0.4, 0.4, 0.4, 0.4] }); while (S.ph !== 'over') SQ.step(S, [styles[s](S, S.ps[0])]); const l = S.ps.map(p => p.sum); if (l[0] === Math.max(...l)) win++; mine += l[0]; rest += (l.reduce((a, b) => a + b) - l[0]) / 5; } res[s] = [win, mine / rest]; }
    ok(res.still[0] <= 1 && res.still[1] < 0.75, kind + ': standing still loses', res); ok(res.hops[0] <= 1 && res.hops[1] < 0.75, kind + ': hopping about all the time loses', res); ok(res.careful[1] > 1.02 && res.careful[1] > res.still[1] * 1.3, kind + ': playing it properly pays (' + res.careful[1].toFixed(2) + ' times the others)', res); }
}
if (want('words')) {
  let left = '', repeats = 0, total = 0; for (let s = 0; s < 6; s++) { const M = play({ seed: 500 + s, seats: seats(7), rounds: 5 }), used = {}, all = []; for (const p of M.pics) { const c = W.caption(p, s, used); if (/\{[^ab]\}/.test(c.t) || c.t.includes('{a}') && !(c.a >= 0) || c.t.includes('{b}') && !(c.b >= 0 && c.b < 7)) left = left || c; all.push(c.t); for (let i = 0; i < 7; i++) if (!W.tag(p.at[i], p.rows[i], p)) left = left || 'no tag'; p.cap = { k: c.k, i: c.i, a: c.a, b: c.b, v: c.v }; const q = Sh.unpackPic(Sh.packPic(p)); if (W.line(q.cap) !== c.t || q.cap.a !== c.a || q.cap.b !== c.b) left = left || ['the caption does not travel', c, q.cap]; delete p.cap; if (W.caption(q, s, {}).t !== W.caption(Sh.unpackPic(Sh.packPic(q)), s, {}).t) left = left || 'two phones, two captions'; } total += all.length; repeats += all.length - new Set(all).size;
    ok(M.aw.length >= 3 && new Set(M.aw.map(a => a[1])).size === M.aw.length && M.aw.every(a => Sh.AW[a[0]] && a[1] < 7), 'show ' + s + ': ' + M.aw.length + ' prizes, one each', M.aw); }
  ok(!left, 'every caption names somebody who is there', left); ok(repeats / total < 0.1, 'the album hardly repeats itself (' + repeats + ' of ' + total + ')'); for (const k of SQ.ORDERS) if (!W.SAY[k]) ok(false, 'words for the order ' + k);
  Sh.JOBS.forEach((j, i) => { let half = 0, own = 0; for (let r = 0; r < 8; r++) { const M = Sh.make({ seed: 60 + r, seats: seats(j.seats, 1), skill: j.skill, plan: [{ kind: j.kind, tw: j.tw || '', dbl: false }] }); let br = null, last = null; while (M.ph !== 'end') { let a = null; if (M.ph === 'play') { const p = M.S.ps[0]; if (last !== M.S) br = null; last = M.S; p.ai = br; a = SQ.think(M.S, p, 0.9); br = p.ai; p.ai = null; } Sh.step(M, [a], true); if (M.S) for (const e of M.S.ev) { if (e.k === 'board' && e.p === 0) M.boards = (M.boards | 0) + 1; if (e.k === 'flat' && e.by === 0) M.stomps = (M.stomps | 0) + 1; if (e.k === 'bonk' && e.by === 0) M.bonks = (M.bonks | 0) + 1; } } const t = Sh.ticks(M, j); half += t[0]; own += t[1]; } ok(half >= 2, 'job ' + (i + 1) + ' (' + j.n + '): a careful player gets through (' + half + ' of 8 in the top half, own goal ' + own + ' of 8)', half); });
}
if (want('moves')) {
  // whole rounds with bots at 60 and at 30 pictures a second
  for (const [tw, every] of [['', 1], ['', 2], ['moon', 1], ['ice', 1]]) {
    const V = { ps: [], tw }; let slide = 0, steps = 0, odd = '', drag = 0, planted = 0, far = 0, high = 0, n = 0, us = 0;
    play({ seed: 77, seats: seats(8), plan: [{ kind: 'class', tw, dbl: false }] }, null, M => {
      if (!M.S || M.ph !== 'play') return; if (V.S !== M.S) { V.S = M.S; V.ps = M.S.ps; } if (++n % every) return;
      const was = V.ps.map(p => p.m && p.m.F.map(f => ({ x: f.x, z: f.z, a: f.a, air: p.m.air }))), t = process.hrtime.bigint(); Mv.tick(V, every / 60); us += Number(process.hrtime.bigint() - t) / 1000;
      V.ps.forEach((p, i) => {
        if (p.off || !p.m) return; const m = p.m, o = SQ.outline(p); for (const q of [...m.hands, ...m.feet, m.hat]) for (const k in q) if (typeof q[k] === 'number' && !isFinite(q[k])) odd = odd || i + k;
        m.hands.forEach((q, s) => { far = Math.max(far, Math.hypot(q.x - (s ? 1 : -1) * o.w / o.s * 0.9, q.y - o.h / o.s * 0.18)); }); high = Math.max(high, m.hat.lift);
        m.F.forEach((f, k) => { const w = was[i] && was[i][k]; if (!w || m.air || w.air) return; if (w.a > 0 && !f.a) steps++; if (!w.a && !f.a) { planted++; const d = Math.hypot(f.x - w.x, f.z - w.z); if (Math.hypot(f.x - p.x - (k ? 1 : -1) * 0.42 * o.w / o.s, f.z - p.z) > 0.415) drag++; else slide = Math.max(slide, d); } });
      });
    });
    const name = (tw || 'floor') + (every > 1 ? ', 30 a second' : '') + ': '; ok(!odd, name + 'every number is a number', odd); ok(steps > 300, name + 'they take steps (' + steps + ')'); if (tw !== 'ice') ok(slide < 0.01 && drag < planted * 0.05, name + 'a foot on the floor stays where it is (' + slide.toFixed(3) + ', dragged ' + (100 * drag / planted).toFixed(1) + '%)');
    ok(far <= 1.31 && high <= 0.61, name + 'arms and hats stay near their owner', [far, high]); ok(us / (n / every) < 400, name + 'eight people cost next to nothing (' + Math.round(us / (n / every)) + ' millionths of a second)');
  }
  // the phone that runs the show has the photo's exact numbers, everybody else has them rounded: they must look alike
  let all = 0, off = 0, ears = 0; for (let r = 0; r < 6; r++) play({ seed: 300 + r, seats: seats(5 + r % 4), rounds: 5 }, null).pics.forEach(a => { const b = Sh.unpackPic(Sh.packPic(a)), A = a.at.map((p, i) => ({ ...p, i })), B = b.at.map((p, i) => ({ ...p, i })); A.forEach((p, i) => { if (p.off) return; const x = Mv.still(p, A, a.s), y = Mv.still(B[i], B, b.s); all++; if (x.hands.some(q => q.v)) ears++; if (x.hands.concat(x.feet).some((q, k) => { const z = y.hands.concat(y.feet)[k]; return Math.hypot(q.x - z.x, q.y - z.y) > 0.08; }) || Math.abs(x.hat.lift - y.hat.lift) > 0.08) off++; }); });
  ok(off <= all * 0.004, 'a photo looks the same on every phone (' + off + ' of ' + all + ' people differ)'); ok(ears > all * 0.01 && ears < all * 0.12, 'rabbit ears turn up now and then (' + ears + ' of ' + all + ')');
}
console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
