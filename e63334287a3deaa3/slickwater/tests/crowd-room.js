// node tests/play.js tests/crowd-room.js (Q=low TOUCH=1, and Q=medium): the far crowd keeps room for the bodies this device fetches and six more, not for all of them, and everybody who comes is in it
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await RP.Chars.loadLate(); });
const s = () => ev(() => { const B = RP.Chars.BODIES, m = RP.R.scene.getObjectByName('crowd'), g = m.geometry; return { q: RP.R.qname, layers: RP.Crowd.layers, coming: RP.Chars.coming.length, guest: RP.Chars.KINDS.guest.length, shapes: Object.keys(RP.Crowd.shapes).length, leftV: m.unusedVertexCount, leftI: m.unusedIndexCount, V: g.attributes.position && g.attributes.position.count, mb: +(Object.values(g.attributes).concat(g.index || []).reduce((s, a) => s + a.array.byteLength, 0) / 1048576).toFixed(2) }; });
log(JSON.stringify(await s()));
const full = () => ev(async () => { const G = RP.G; G.loading = true; for (let i = 0; i < 70; i++) { RP.Crowd.update(0.2); if (i % 5 === 0) await new Promise(f => setTimeout(f, 40)); } G.loading = false; }); await full(); const a = await s(); log(JSON.stringify(a));
ok('everybody who came is in', a.shapes >= a.guest + 3); ok('with room to spare', a.leftV > 3600 * 4);
// six more, as missions bring them
await ev(async () => { const B = RP.Chars.BODIES, L = Object.keys(B).filter(n => B[n].ny && !RP.Chars.template(n)).slice(0, 6); await Promise.all(L.map(n => RP.Chars.fetch(n).catch(() => {}))); }); await full(); const b = await s(); log('with six more', JSON.stringify(b)); ok('they fit too', b.shapes >= b.guest + 3 && b.V === a.V);
await ev(async () => { RP.Clock.set(13); await __RP__.go(300, 300, 0); __RP__.step(20); }); await shot('crowd-now'); ok('drawn', await ev(() => RP.Crowd.drawn) > 0);
