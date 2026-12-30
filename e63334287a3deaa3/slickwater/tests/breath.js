// node tests/play.js tests/breath.js: the breath held behind a scope is heard: in, out again, and a big one when it runs out
await ev(async () => { RP.Audio.init(); await __RP__.start('new'); RP.Run.quit(); RP.Talk.hush(); RP.Audio.hold(false); await RP.Audio.load(['guns']); });
const r = await ev(async () => { const A = RP.Audio, b = RP.Cam.breath, play = A.play, L = [], w = s => new Promise(r => setTimeout(r, s * 1000)), at = A.ctx.currentTime; RP.live = false; A.play = (n, o) => { if (!n.indexOf('breath')) L.push(n.slice(7)); return play(n, o); };
  const go = async (held, out, s) => { for (let i = 0; i < s * 20; i++) { b.held = held; b.out = out; A.listen(RP.R.camera); await w(.05); } };
  await go(true, false, 1); await go(false, false, 1); await go(true, false, 1); await go(false, true, 1); await go(true, false, .1); await go(false, false, 1); A.play = play; return { L, clock: A.ctx.currentTime > at }; });
log(JSON.stringify(r)); ok('in, out, in, a gasp, and a tap is only a breath in', r.L.join() === 'in,out,in,gasp,in' && r.clock);
