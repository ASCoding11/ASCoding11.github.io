/*
 * Renders every sound of tests/sound.html and measures it: nobody has to listen to find a sound that is missing, silent,
 * too loud, clipped, late or cut off. Needs a web server on the repo's root: python3 -m http.server 8971
 *
 *   node tests/sound-check.js                      everything, about half a minute; exit code 1 if something is wrong
 *   node tests/sound-check.js "own|burst"          only the names that match ("event", "Park", "ui")
 *   WAV=/tmp/w node tests/sound-check.js gunfight   also writes the sounds as WAV files    WHERE=room  D=60  WALL=1  the place, metres, a wall between
 *
 * M is the loudest 0.4 s and S the loudest 0.1 s in LUFS (what an ear calls loud), at volume 1. Whether a sound is any GOOD is not in here.
 */
const { chromium } = require('playwright'), fs = require('fs'); const only = process.argv[2] ? new RegExp(process.argv[2]) : null, E = process.env;
// what each kind may measure: [quietest S, loudest S, latest start in s]
const RULE = [/* a train comes in */ [/^A station/, -36, -15, 2], [/^a police car, yelping/, -33, -22, 3], [/^own suppressed/, -30, -18, .03], [/^(own|burst)/, -17, -6, .03], [/^far /, -34, -16, .6], [/^other/, -23, -8, .06], [/^walk/, -42, -26, .06], [/^sneak/, -56, -34, .06], [/^run/, -36, -22, .06], [/^explosion$/, -14, -5, .06], [/^explosion far/, -28, -12, .8], [/^car hit hard/, -20, -7, .06], [/^window/, -24, -13, .06], [/^mech/, -40, -24, .08], [/^(impact|ricochet|body)/, -38, -18, .06], [/^breath/, -48, -28, .25], [/^near miss/, -26, -14, .03], [/^punch/, -24, -14, .03], [/^ui/, -44, -24, .05], [/^(horn|police)/, -36, -18, .15], [/^(Central Park, 2|The memorial|Times Square, 4)/, -48, -26, 2], [/^(Times|Midtown|Down|China|West|Central|Hudson|A |Grand|Subway|In a)/, -42, -18, 2], [/^score/, -30, -17, 2], [/^sting/, -28, -15, 2], [/^says/, -30, -14, .3], [/^street (skate|hammer)/, -40, -20, .3], [/^(drive|a .*pass|a police)/, -30, -14, 3], [/^event/, -48, -18, 6], [/^on: tube/, -52, -35, .4], [/^on: /, -44, -20, .4], [/^then: /, -46, -17, 2.2], [/^thing: (squelch|crackle|drip|page|chair)/, -60, -24, .1], [/^thing/, -44, -15, .2], [/^gunfight/, -14, -6, .05], [/./, -46, -10, .1]];
(async () => {
  const b = await chromium.launch(), errs = [], t0 = Date.now(), port = E.PORT || 8971, open = async () => {
    const p = await b.newPage(); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 300)); }); p.on('pageerror', e => errs.push('PAGE ' + String(e.stack || e).slice(0, 500)));
    await p.goto(`http://127.0.0.1:${port}/e63334287a3deaa3/slickwater/tests/sound.html`); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await p.evaluate(o => window.__set(o), { d: +(E.D || 4), wall: !!E.WALL, where: E.WHERE || 'street' }); return p;
  };
  const first = await open(), all = (await first.evaluate(() => window.__cases())).filter(c => !only || only.test(c.name)), P = [first], out = []   /* (one page: with several, Chromium's positioned sounds wait for each other for ever) */; let i = 0, bad = 0;
  await Promise.all(P.map(async p => { while (i < all.length) { const k = i++; out[k] = await Promise.race([p.evaluate(([n, w]) => window.__render(n, w), [all[k].name, !!E.WAV]), new Promise(r => setTimeout(r, 15000, null))]); if (!out[k]) { errs.push('stuck: ' + all[k].name); out[k] = { name: all[k].name, S: -99, M: -99, peak: -99, start: 0, len: 0, hz: 0, low: 0, high: 0, missing: [], dropped: 0 }; return; } } }));
  if (E.WAV) fs.mkdirSync(E.WAV, { recursive: true });
  for (const m of out) {
    const r = RULE.find(q => q[0].test(m.name)), w = []; if (m.peak > -0.2) w.push('CLIPS'); if (!E.D && !E.WALL) { if (m.S < r[1]) w.push('TOO QUIET (' + r[1] + ')'); if (m.S > r[2]) w.push('TOO LOUD (' + r[2] + ')'); if (m.start > r[3]) w.push('LATE'); } if (m.missing.length) w.push('MISSING ' + m.missing); if (m.S < -60) w.push('SILENT'); if (w.length) bad++;
    console.log(`${m.name.padEnd(20)} S ${String(m.S).padStart(6)}  M ${String(m.M).padStart(6)}  peak ${String(m.peak).padStart(6)}  from ${m.start.toFixed(2)} for ${m.len.toFixed(2)} s  ${String(m.hz).padStart(5)} Hz  low ${String(m.low).padStart(3)}% high ${String(m.high).padStart(3)}%  ${E.MS ? m.ms + ' ms  ' : ''}${m.dropped ? 'dropped ' + m.dropped + '  ' : ''}${w.join(' ')}`);
    if (E.WAV && m.wav) fs.writeFileSync(`${E.WAV}/${m.name.replace(/\W+/g, '_')}.wav`, Buffer.from(m.wav, 'base64'));
  }
  if (errs.length) console.log('ERRORS\n' + [...new Set(errs)].slice(0, 8).join('\n')); console.log(`${out.length} sounds, ${bad} to look at, ${((Date.now() - t0) / 1000).toFixed(0)} s`); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
