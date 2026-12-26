// The car a mission leaves you with (node tests/play.js tests/left-cars.js): one of it when the mission is begun again on the spot, and it goes like any other car once you are far from it
const here = () => ev(() => RP.Vehicles.list.filter(v => /duchess|coupe/.test(v.type) && v.mission).length), go = k => ev(async k => { RP._noDraw = true; for (let i = 0; i < k; i++) { __RP__.step(6); await new Promise(f => setTimeout(f, 10)); } RP._noDraw = false; }, k);
await ev(async () => { await __RP__.start('new'); }); await go(60); ok('the first mission has its car', await ev(() => RP.Run.cur && RP.Run.cur.id === 'borrowed-time') && await here() === 1);
await ev(() => { RP.Run.quit(); }); await go(5); ok('you keep the car you sit in', await ev(() => !!RP.G.player.vehicle));
await ev(() => { RP.Run.start('borrowed-time', 0); }); await go(80); ok('begun again there is still one', await here() === 1);
await ev(() => { RP.Run.quit(); const p = RP.G.player; if (p.vehicle) RP.Vehicles.exit(p); }); await go(30); ok('it stands where you left it', await here() === 1);
await ev(async () => { const p = RP.G.player.pos, s = RP.Roads.snap(p.x - 500, p.z - 300); await __RP__.go(s.x, s.z, s.yaw); }); await go(60); ok('and is cleared away once you are gone', await here() === 0);
