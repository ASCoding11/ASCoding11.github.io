// Walter's postcards in the real game (node tests/play.js tests/story-cards.js; EACH=1 all of them, otherwise the first two): the card is asked for, the phone's camera shows it in the corner,
// a picture from the wrong side says which way to go, the one from his spot is taken, the back of the card and Nell come, and the next card is asked for.
const ALL = !!process.env.EACH;
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); document.getElementById('fade').style.transition = 'none'; const s = RP.part('story', { flags: {} }); s.cards = { i: 0 }; const done = RP.Run.done; RP.Run.done = id => id === 'lunch-rush' || id === 'borrowed-time' || done(id); window.TOAST = []; RP.on('toast', t => TOAST.push(String(t))); });
const n = await ev(() => RP.Story.cards.LIST.length); ok('there are twelve cards', n === 12);
ok('each has its words and its back', await ev(() => { const X = RP.Story.cards; return X.LIST.every(c => RP.Talk.S['cards/' + c[0]] && X.BACK[c[0]] && X.WHERE[c[0]]); }));
for (let i = 0; i < (ALL ? n : 2); i++) {
  const r = await ev(async i => {
    const X = RP.Story.cards, c = X.LIST[i], P = RP.G.player, R = __RP__, S = RP.part('story', {}), o = { id: c[0] }; S.cards.i = i; await R.go(c[1], c[2], c[3]); if (RP.Police) RP.Police.off = true;
    for (let k = 0; k < 80 && !X.now(); k++) { X.next(); R.sim(30); } o.asked = !!X.now(); for (let k = 0; k < 60 && RP.Talk.busy(); k++) R.sim(30); if (!o.asked) return o;
    const pose = (f, turn) => { P.pos.set(c[1] - Math.sin(c[3]) * f, 0, c[2] - Math.cos(c[3]) * f); P.pos.y = RP.W.ground(P.pos.x, P.pos.z, 3).y; RP.Cam.yaw = c[3] + (turn || 0); RP.Cam.pitch = c[4]; };
    const snap = async () => { const n0 = RP.Phone.cam.n; RP.Phone.cam.want = true; for (let k = 0; k < 40 && RP.Phone.cam.n === n0; k++) { R.step(1); await new Promise(q => setTimeout(q, 60)); } R.step(3); };
    RP.Phone.open('camera'); R.step(2); if (!RP.Phone.cam.on) { RP.Phone.nav('a'); R.step(2); } o.cam = RP.Phone.cam.on; o.look = [X.look(c[1] - Math.sin(c[3]) * 20, c[2] - Math.cos(c[3]) * 20, c[3]), X.look(c[1], c[2], c[3] + 0.6), X.look(c[1], c[2], c[3]), X.look(c[1] + 300, c[2], c[3])];
    if (o.cam) { TOAST.length = 0; pose(20); await snap(); o.toast = TOAST.slice(); pose(0); R.step(2); }
    return o;
  }, i);
  ok(r.id + ': asked for', r.asked); ok(r.id + ': says what to do ' + JSON.stringify(r.look), r.look && r.look[0] === 'closer' && r.look[1] === 'turnright' && r.look[2] === 'good' && r.look[3] === null);
  ok(r.id + ': a picture from too far back says so (' + r.toast + ')', r.cam && r.toast.length > 0); await shot('card-' + r.id + '-finder');
  const w = await ev(async ([i, n]) => { const R = __RP__, S = RP.part('story', {}), cash = RP.Cash.n; RP.Phone.cam.want = true; for (let k = 0; k < 40 && S.cards.i === i; k++) { R.step(1); await new Promise(q => setTimeout(q, 60)); } R.sim(200); return { next: S.cards.i, paid: RP.Cash.n - cash, talk: RP.Talk.busy() }; }, [i, n]);
  ok(r.id + ': the picture from his spot counts ' + JSON.stringify(w), w.next === i + 1 && w.paid > 0 && w.talk); await shot('card-' + r.id + '-back');
}
