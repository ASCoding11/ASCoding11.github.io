// Scribble Live: one player draws a word, the others guess it in the chat. Friends are written into the test's own database
const R = 'rooms/sk-testroom/players/';
const friend = async (t, n, j = 9e13) => { await t.db.write([[R + n, { n, c: '#2b3bdc', x: 0, z: 0, h: 0, ts: 9e13, av: 321, j }]], null); await t.run(300); };
const room = async t => { await t.page.fill('#name', 'Tester'); await t.page.fill('#room', 'testroom'); await t.press('#joinRoom'); await t.needs(() => __sk.G.host && __sk.G.rs.ph === 'lobby', 9000, 'could not open a room'); };
const go = async t => { await t.press('#startBtn'); await t.needs(() => __sk.G.rs.ph === 'choose', 3000, 'the game did not start'); };
const pick = async t => { await t.press('#ov .choices button'); await t.needs(() => __sk.G.rs.ph === 'draw' && !document.querySelector('#tools').hidden, 3000, 'it was never time to draw'); };
const theirs = t => t.needs(() => __sk.G.rs.ph === 'draw' && __sk.G.rs.dr !== __sk.Net.uid, 40000, 'the friend’s turn never came');     // (their word is picked for them after 15 s)
const word = t => t.eval(() => __sk.turnWord(__sk.G.rs));
const say = async (t, w) => { await t.press('#chatIn'); await t.page.keyboard.type(w); if (t.touch) await t.press('#chatForm button'); else await t.key('Enter'); await t.run(200); };
const spot = (t, x, y) => t.eval(([x, y]) => { const b = document.querySelector('#cv').getBoundingClientRect(); return [b.x + b.width * x / 800, b.y + b.height * y / 600]; }, [x, y]);
const line = async (t, x0, y0, x1, y1) => t.drag(...await spot(t, x0, y0), ...await spot(t, x1, y1), 200);
const dots = (t, l) => t.eval(l => l.map(([x, y]) => [...document.querySelector('#cv').getContext('2d').getImageData(x, y, 1, 1).data].slice(0, 3).join()), l);
const last = t => t.eval(() => { const r = __sk.G.rs; r.rn = r.set.r; r.oi = r.ord.length - 1; r.ends = __sk.Net.now() + 300; });    // the last turn is nearly over

export default {
  ready: () => window.__sk && __sk.TOPICS.length > 10,
  start: async t => { await room(t); await friend(t, 'Bo'); await t.fits('lobby'); await go(t); await pick(t); },
  playing: () => __sk.G.screen === 'game' && /choose|draw|reveal/.test(__sk.G.rs.ph), now: () => [__sk.G.rs.tn, __sk.G.rs.ph, __sk.Pen.ops.length, __sk.G.rs.sc],
  play: async t => { await line(t, 200, 150, 600, 450); await t.press('#pal button:nth-child(4)'); await line(t, 600, 150, 200, 450); await t.db.write([[R + 'Bo/gk', '1.9000']], null); await t.needs(() => __sk.G.rs.ph === 'reveal', 3000, 'the turn did not end when everyone had guessed'); },
  more: async t => { await theirs(t); await t.fits('guessing'); await say(t, 'zebra crossing'); await say(t, await word(t)); await t.needs(() => __sk.G.rs.ph === 'reveal', 3000, 'my guess did not end the turn'); },
  restart: async t => { await last(t); await t.needs(() => __sk.G.rs.ph === 'over', 9000, 'the game never ended'); await t.fits('results'); await t.needs(() => __sk.G.rs.ph === 'lobby', 16000, 'it did not go back to the lobby'); await go(t); },
  fresh: () => { const r = __sk.G.rs; return r.rn === 1 && r.oi === 0 && Object.values(r.sc).every(v => v === 0) && __sk.Paint.str === ''; },
  toSave: async t => { await t.press('#leaveBtn'); await t.needs(() => __sk.G.screen === 'menu', 2000, 'Leave does not leave'); await t.press('.arr[data-p="e"][data-d="1"]'); },
  saves: ['sketchy:name', 'sketchy:room', 'sketchy:av'], saved: () => [document.querySelector('#name').value, document.querySelector('#room').value, localStorage['sketchy:av'], document.querySelector('#avBig').toDataURL().length],

  rules: {
    'a quick guess scores more, and the artist gets the average': async t => {
      await room(t); await friend(t, 'Bo', 1); await friend(t, 'Cy'); await go(t); await theirs(t); await t.needs(() => __sk.Net.now() - __sk.G.rs.t0 >= 40000, 41000, 'the clock stands still');
      const w = await word(t); t.check(!(await t.text('#word')).toLowerCase().includes(w), 'the word is there for all to read'); await say(t, `is it a ${w}?`); t.same([await t.text('#wordHint'), await t.text('#word')], ['You got it!', w], 'after the right guess');
      await t.needs(() => __sk.G.rs.ph === 'reveal', 41000, 'the time never ran out');      // 60 + 440 x half the time left; Cy guessed nothing
      t.same(await t.eval(() => [...document.querySelectorAll('#ov .pts li')].map(l => l.textContent)), ['Tester+280', 'Bo ✏️+140', 'Cy+0'], 'the points for the turn'); t.same(await t.text('#ov .w'), w, 'the word shown at the end');
    },
    'a near miss is called close, and nobody can give the word away': async t => {
      await room(t); await friend(t, 'Bo', 1); await friend(t, 'Cy'); await go(t); await theirs(t); const w = await word(t), sent = () => t.db.at(R + t.uid).m || '', near = w.slice(0, -1) + (w.endsWith('x') ? 'y' : 'x');
      await say(t, 'zebra crossing'); t.check(!/is close!/.test(await t.text('#log')), 'a wild guess is called close'); await say(t, near); t.check((await t.text('#log')).includes(near + ' is close!'), `“${near}” for “${w}” is not called close`);
      await say(t, `psst ${w} psst`); t.check(sent().includes('zebra crossing') && !sent().includes(`psst ${w}`), 'a line with the word in it: the others were sent ' + sent()); t.same(await t.eval(() => __sk.G.rs.gd), {}, 'who has guessed it so far');
      await say(t, w); await t.run(4500); await say(t, `yes ${w} it is`); await say(t, 'that was fun'); t.check(sent().includes('that was fun') && !sent().includes(`yes ${w}`), 'after guessing it: the others were sent ' + sent()); t.same(await t.eval(() => Object.keys(__sk.G.rs.gd).length), 1, 'players who guessed it');
    },
    'the most points win, and the same points share the place': async t => {
      await room(t); await friend(t, 'Bo'); const end = async pts => { await go(t); await t.eval(pts => { __sk.G.rs.sc = { [__sk.Net.uid]: pts, Bo: 700 }; }, pts); await pick(t); await last(t); await t.needs(() => __sk.G.rs.ph === 'over', 9000, 'the game never ended'); await t.run(100); return t.eval(() => [document.querySelector('#ov h2').textContent, ...[...document.querySelectorAll('#ov .podium .pl')].map(p => p.querySelector('.nm').textContent + ' ' + p.querySelector('.blk').textContent)]); };
      t.same(await end(900), ['You win!', 'Bo 2', 'Tester 1'], 'with 900 against 700'); await t.needs(() => __sk.G.rs.ph === 'lobby', 16000, 'no lobby afterwards');
      t.same(await end(700), ['It\'s a tie!', 'Bo 1', 'Tester 1'], 'with 700 each'); await t.needs(() => __sk.G.rs.ph === 'lobby', 16000, 'no lobby afterwards'); t.same(await end(100), ['Bo wins!', 'Tester 2', 'Bo 1'], 'with 100 against 700');
    },
    'brush, fill, undo and clear do what they say': { sizes: ['computer', 'phone'], test: async t => {
      await room(t); await friend(t, 'Bo'); await go(t); await pick(t); const see = () => dots(t, [[400, 300], [100, 500]]), white = '255,255,255', black = '0,0,0', red = '239,31,31';
      await line(t, 200, 300, 600, 300); t.same(await see(), [black, white], 'after a line across the middle'); await t.press('#tFill'); await t.press('#pal button:nth-child(3)'); await t.tapAt(...await spot(t, 100, 500)); t.same(await see(), [black, red], 'after filling the rest with red');
      await t.press('#tUndo'); t.same(await see(), [black, white], 'after Undo'); await t.press('#tClear'); t.same(await see(), [white, white], 'after Clear');
    } },
  },
  online: {
    join: async (t, r) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', r); await t.press('#joinRoom'); await t.needs(() => __sk.G.screen === 'game', 9000, 'could not get into the room: ' + await t.text('#netMsg')); }, players: () => __sk.liveIds().length,
    // the picture is the same in both windows, the word is not told, and a right guess counts in both
    then: async (a, b, both) => {
      await go(a); await both(2500); await pick(a); await both(500); const w = await word(a); a.check(!(await b.text('#word')).toLowerCase().includes(w), 'the word is there for the guesser to read');
      await line(a, 200, 300, 600, 300); await a.press('#pal button:nth-child(3)'); await a.press('#tFill'); await a.tapAt(...await spot(a, 100, 500)); await both(1500);
      const pic = t => t.eval(() => { let h = 0; for (const v of new Uint32Array(document.querySelector('#cv').getContext('2d').getImageData(0, 0, 800, 600).data.buffer)) h = Math.imul(h ^ v, 16777619); return h; }); a.same(await dots(b, [[400, 300], [100, 500]]), ['0,0,0', '239,31,31'], 'the line and the fill in the other window'); a.same(await pic(b), await pic(a), 'the picture in the other window, pixel for pixel');
      await say(b, w); a.need(await both(4000, async () => await a.eval(() => __sk.G.rs.ph) === 'reveal' && await b.eval(() => __sk.G.rs.ph) === 'reveal'), 'the right guess did not end the turn in both windows'); await both(200);
      const pts = t => t.eval(() => __sk.liveIds().map(p => __sk.G.rs.sc[p.uid])), p = await pts(a); a.check(p[0] > 400 && p[0] === p[1], 'the points for artist and guesser: ' + p); a.same(await pts(b), p, 'the points in the other window');
    },
  },
  breaks: [
    { name: 'a late guess is worth as much', find: 'round5(60+440*(1-rs.gd[uid]/T))', put: 'round5(60+440)', test: 'a quick guess scores more, and the artist gets the average' },
    { name: 'the artist gets nothing', find: 'const dp=Object.keys(rs.gd).length?round5(sum/Math.max(1,possible.size)):0;', put: 'const dp=0;', test: 'a quick guess scores more, and the artist gets the average' },
    { name: 'the word can be sent to everyone', find: "if(containsWord(raw,word)){chatLine(Net.uid,text,false,'(only you can see this)');return}", put: '', test: 'a near miss is called close, and nobody can give the word away' },
    { name: 'a tie has one winner', find: 'const tie=ranked.length>1&&rk[1]===1;', put: 'const tie=false;', test: 'the most points win, and the same points share the place' },
    { name: 'Undo does nothing', find: 'undo(){', put: 'undo(){return;', test: 'brush, fill, undo and clear do what they say', size: 'phone' },
    { name: 'the drawing is never sent', find: "o['g'+i]=part||null;", put: '', test: 'online' },
    { name: 'the room is not remembered', find: "store.set('room',code);", put: '' },
    { name: 'points carry over to the next game', find: 'rs.sc={};for(const p of live)rs.sc[p.uid]=0;', put: '' },
  ],
};
