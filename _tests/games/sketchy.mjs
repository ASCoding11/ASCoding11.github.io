// Scribble Live: one player draws a word, the others guess it in the chat. Friends are written into the test's own database
const R = 'rooms/sk-testroom/players/';
const friend = async (t, n, j = 9e13, r = R) => { await t.db.write([[r + n, { n, c: '#2b3bdc', x: 0, z: 0, h: 0, ts: 9e13, av: 321, j }]], null); await t.run(300); };
const room = async t => { await t.page.fill('#name', 'Tester'); await t.page.fill('#room', 'testroom'); await t.press('#joinRoom'); await t.needs(() => __sk.G.host && __sk.G.rs.ph === 'lobby', 9000, 'could not open a room'); };
const go = async t => { await t.press('#startBtn'); await t.needs(() => __sk.G.rs.ph === 'choose', 3000, 'the game did not start'); };
const pick = async t => { await t.press('#ov .choices button'); await t.needs(() => __sk.G.rs.ph === 'draw' && !document.querySelector('#tools').hidden, 3000, 'it was never time to draw'); };
const theirs = t => t.needs(() => __sk.G.rs.ph === 'draw' && __sk.G.rs.dr !== __sk.Net.uid, 40000, 'the friend’s turn never came');     // (their word is picked for them after 15 s)
const word = t => t.eval(() => __sk.turnWord(__sk.G.rs));
const say = async (t, w) => { await t.press('#chatIn'); await t.page.keyboard.type(w); if (t.touch) await t.press('#chatForm button'); else await t.key('Enter'); await t.run(200); };
const spot = (t, x, y) => t.eval(([x, y]) => { const b = document.querySelector('#cv').getBoundingClientRect(); return [b.x + b.width * x / 800, b.y + b.height * y / 600]; }, [x, y]);
const line = async (t, x0, y0, x1, y1) => t.drag(...await spot(t, x0, y0), ...await spot(t, x1, y1), 200);
const dots = (t, l) => t.eval(l => l.map(([x, y]) => [...document.querySelector('#cv').getContext('2d').getImageData(x, y, 1, 1).data].slice(0, 3).join()), l);
const bye = async (t, n) => { await t.db.write([[R + n + '/bye', 1]], null); await t.db.write([[R + n, null]], null); };     // pressing Leave: the page says so just before its entry goes (without that it may be a lost signal, and the game waits)
const guessed = async (t, all) => {      // everyone has guessed it, so the turn is over
  const [tn, dr] = await t.eval(() => [__sk.G.rs.tn, __sk.G.rs.dr]); await t.db.write(all.filter(n => n !== dr).map(n => [R + n + '/gk', tn + '.9000']), null); if (dr !== t.uid) await say(t, await word(t)); await t.needs(() => __sk.G.rs.ph === 'reveal', 3000, 'the turn did not end when everyone had guessed');
};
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
    'the host picks the words, how many to choose from, the time and the hints': async t => {
      const mine = ['tree frog', 'doodlebug', 'windmill', 'moon base', 'paperclip'], put = (id, v) => t.page.selectOption(id, String(v)), shown = () => t.eval(() => [...document.querySelectorAll('#word .bl')].map(e => e.textContent.trim()));
      await room(t); await friend(t, 'Bo'); await put('#sWc', 2); await put('#sTime', 30); await put('#sHn', 5); await t.page.fill('#sCw', mine.join(', ')); await t.press('#sCo'); await go(t); await t.press('#ov .choices button');
      const two = await t.eval(() => { const s = __sk.G.rs; return __sk.choicesFor(s); }); t.check(two.length === 2 && two[0] !== two[1] && two.every(w => mine.includes(w)), 'the words to choose from: ' + two); await t.needs(() => __sk.G.rs.ph === 'draw', 3000, 'it was never time to draw'); t.check(+(await t.text('#clock')) <= 30, 'the clock starts at ' + await t.text('#clock')); await t.db.write([[R + 'Bo/gk', '1.9000']], null);
      // Bo draws and you guess: letters come one by one, in their places, never more than half of them
      await theirs(t); const w = [...(await word(t)).replace(/ /g, '')]; t.check(mine.includes(await word(t)), 'the word that was picked for Bo: ' + await word(t)); t.same(await shown(), w.map(() => ''), 'the letters at the start'); await t.run(8000); const some = (await shown()).filter(Boolean).length; await t.run(20000); const l = await shown(), n = l.filter(Boolean).length;
      t.check(some > 0 && n > some && n <= w.length / 2, `letters of “${w.join('')}” after 8 seconds: ${some}, after 28: ${n}`); t.check(l.every((c, i) => !c || c === w[i]), `the letters ${JSON.stringify(l)} are not those of “${w.join('')}”`); t.same(await t.eval(() => __sk.G.rs.ph), 'draw', 'after 28 of the 30 seconds'); await t.needs(() => __sk.G.rs.ph === 'reveal', 3000, 'the time was not up after 30 seconds');
    },
    'two votes put a player out of the room, and out they stay': async t => {
      const here = () => t.eval(() => [...document.querySelectorAll('#players .pl-row .nm')].map(e => e.textContent.split(' ')[0]).sort()), out = () => t.eval(() => __sk.G.screen === 'menu'), vote = async n => { await t.db.write([[R + n + '/vk', t.uid]], null); await t.run(700); };
      await room(t); for (const n of ['Bo', 'Cy', 'Di']) await friend(t, n); t.same(await here(), ['Bo', 'Cy', 'Di', 'Tester'], 'who is in the room'); await t.press('#players .pl-row[data-uid=Bo]'); await t.press('#pmenu .bad'); await t.run(500); t.same(await here(), ['Cy', 'Di', 'Tester'], 'who is in the room after the host put Bo out'); await go(t); t.check(!await t.eval(() => __sk.G.rs.ord.includes('Bo')), 'Bo, who was put out, still gets a turn');
      await vote('Cy'); t.same(await out(), false, 'out of the room after one vote'); await vote('Di'); t.same(await out(), true, 'out of the room after two votes'); t.check(!t.db.at(R + t.uid), 'you are still in the room for the others'); await t.db.write([[R + 'Cy/vk', null], [R + 'Di/vk', null]], null); await t.press('#joinRoom'); await t.run(3000); t.same(await out(), true, 'out of the room after trying to come back'); t.check(await t.text('#netMsg'), 'it does not say why you can’t come back');
      await t.page.fill('#room', 'another'); await t.press('#joinRoom'); await t.needs(() => __sk.G.screen === 'game', 9000, 'you can’t get into any other room either');
    },
    'when the artist leaves the turn ends and the game goes on, until you are alone': async t => {
      await room(t); await friend(t, 'Bo', 1); await friend(t, 'Cy'); await go(t); await theirs(t); t.same(await t.eval(() => __sk.G.rs.dr), 'Bo', 'who draws first'); const w = await word(t); await t.run(3000); await bye(t, 'Bo'); await t.run(600);
      t.same(await t.eval(() => [__sk.G.rs.ph, document.querySelector('#ov .w') && document.querySelector('#ov .w').textContent]), ['reveal', w], 'after the artist left: the turn, and the word it was'); await t.needs(() => __sk.G.rs.ph === 'choose', 8000, 'nobody else got a turn'); t.check(await t.eval(() => __sk.G.rs.dr === __sk.Net.uid), 'it is not your turn'); await pick(t);
      await bye(t, 'Cy'); await t.needs(() => __sk.G.rs.ph === 'lobby', 9000, 'everybody left and the game goes on without them'); await t.press('#startBtn'); await t.run(500); t.same(await t.eval(() => __sk.G.rs.ph), 'lobby', 'Start with nobody else there'); await friend(t, 'Di'); await go(t); t.same(await t.eval(() => [__sk.G.rs.rn, __sk.G.rs.ord.length]), [1, 2], 'the round and the players of the next game');
    },
    'Play joins the fullest public room that has a place, and it starts by itself': async t => {
      const pub = n => `rooms/sk-pub-${n}/players/`; await friend(t, 'Al', 9e13, pub(1)); for (const n of ['Bo', 'Cy']) await friend(t, n, 9e13, pub(3)); for (let i = 0; i < 12; i++) await friend(t, 'Full' + i, 9e13, pub(4));
      await t.page.fill('#name', 'Tester'); await t.press('#quick'); await t.needs(() => __sk.G.screen === 'game' && __sk.G.host && __sk.G.rs.as, 9000, 'Play leads to no room'); t.same(await t.eval(() => __sk.G.room), 'sk-pub-3', 'the room'); t.check(!await t.seen('#startBtn'), 'a public room has a Start button');
      const at = await t.eval(() => Math.round((__sk.G.rs.as - __sk.Net.now()) / 1000)); t.check(at > 3 && at < 30, `it starts in ${at} seconds`); await t.run((at - 2) * 1000); t.same(await t.eval(() => __sk.G.rs.ph), 'lobby', 'two seconds before that'); await t.needs(() => __sk.G.rs.ph === 'choose', 4000, 'the game never starts by itself'); t.same(await t.eval(() => __sk.G.rs.ord.length), 3, 'players in the game');
    },
    'everyone draws once a round, in the order they came, and a latecomer is in from the next round': async t => {
      await room(t); await friend(t, 'Bo', 1); await friend(t, 'Cy'); await t.page.selectOption('#sRounds', '2'); await go(t); const turns = [], all = ['Bo', 'Cy'], name = u => u === t.uid ? 'you' : u;
      for (let i = 0; i < 7; i++) {
        await t.needs(() => /choose|over/.test(__sk.G.rs.ph), 9000, 'there was no next turn'); if (await t.eval(() => __sk.G.rs.ph) === 'over') break; await t.run(100); const [dr, two, chip] = await t.eval(() => [__sk.G.rs.dr, __sk.choicesFor(__sk.G.rs), document.querySelector('#roundChip').textContent]); turns.push(chip.replace(/\D+/g, ' ').trim() + ' ' + name(dr));
        // nobody presses a word here: after 15 seconds one of those on offer is taken
        await t.run(13500); t.same(await t.eval(() => __sk.G.rs.ph), 'choose', 'after 13.5 seconds to choose'); await t.needs(() => __sk.G.rs.ph === 'draw', 3000, 'no word was picked after 15 seconds'); const w = await word(t); t.check(two.includes(w), `the word picked for ${name(dr)}, “${w}”, was not on offer: ${two}`);
        if (i === 1) { await friend(t, 'Di', 9.1e13); all.push('Di'); } await guessed(t, all);
      }
      t.same(turns, ['1 2 Bo', '1 2 you', '1 2 Cy', '2 2 Bo', '2 2 you', '2 2 Cy', '2 2 Di'], 'the round and who draws, turn by turn'); await t.needs(() => __sk.G.rs.ph === 'over', 9000, 'the game goes on after the last round'); await t.run(100);
      t.same((await t.eval(() => [...document.querySelectorAll('#ov .podium .nm')].map(e => e.textContent))).length, 3, 'places on the podium'); t.check(await t.eval(() => __sk.G.rs.sc.Di > 0), 'the latecomer has no points');
    },
    'the rubber, the brush sizes and the keys do what they say': async t => {
      const thick = y => t.eval(y => { const d = document.querySelector('#cv').getContext('2d').getImageData(400, y - 30, 1, 60).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 128) n++; return n; }, y), at = async (x, y) => (await dots(t, [[x, y]]))[0], black = '0,0,0', white = '255,255,255', red = '239,31,31', wide = [], two = [], undo = async () => { await t.page.keyboard.press('Control+z'); await t.run(50); };
      await room(t); await friend(t, 'Bo'); await go(t); await pick(t);
      for (let i = 0; i < 5; i++) { await t.key(String(i + 1)); await line(t, 200, 60 + i * 90, 600, 60 + i * 90); wide.push(await thick(60 + i * 90)); } t.check(wide[0] > 1 && wide.every((v, i) => !i || v > wide[i - 1] * 1.3), 'lines with the keys 1 to 5 are this many dots thick: ' + wide);
      await t.press('#tClear'); for (const i of [0, 4]) { await t.press(`#sizes button[data-s="${i}"]`); await line(t, 200, 100 + i * 50, 600, 100 + i * 50); two.push(await thick(100 + i * 50)); } t.same(two, [wide[0], wide[4]], 'the thinnest and the thickest line with the buttons');
      await t.key('e'); await line(t, 400, 250, 400, 350); t.same([await at(400, 300), await at(300, 300)], [white, black], 'after the rubber went across the line: where it went, and beside it'); await undo(); t.same(await at(400, 300), black, 'the line after Ctrl+Z');
      await t.key('f'); await t.press('#pal button:nth-child(3)'); await t.tapAt(...await spot(t, 100, 500)); t.same(await at(700, 500), red, 'the rest after filling with F'); await t.press('#tErase'); await t.tapAt(...await spot(t, 100, 500)); t.same([await at(100, 500), await at(700, 500)], [white, red], 'after a dab with the rubber: there, and further on');
      await t.key('b'); await line(t, 200, 500, 600, 500); await t.press('#pal button:nth-child(14)'); await line(t, 200, 550, 600, 550); t.same(await at(400, 550), await t.eval(() => getComputedStyle(document.querySelector('#pal button:nth-child(14)')).backgroundColor.replace(/[^\d,]/g, '')), 'a line with the brush again');
      // in the chat they are only letters
      await t.key('3'); const was = await t.eval(() => [__sk.Pen.tool, __sk.Pen.size, __sk.Pen.ops.length]); await t.key('Enter'); await t.page.keyboard.type('feb 15'); await undo(); t.same(await t.eval(() => [__sk.Pen.tool, __sk.Pen.size, __sk.Pen.ops.length]), was, 'tool, size and strokes after typing in the chat');
    },
    'when the host leaves somebody else carries the game on, with the same turns and points': async t => {
      await room(t); await friend(t, 'Bo', 1); await friend(t, 'Cy'); t.check(await t.seen('#startBtn'), 'the host has no Start button');
      // Bo is the host now: the room is as Bo’s page says it is
      const host = f => t.eval(f).then(rs => t.db.write([[R + 'Bo/rs', rs], [R + 'Bo/he', 5]], null)); await host(() => { const r = JSON.parse(JSON.stringify(__sk.G.rs)); r.set.r = 5; return JSON.stringify(r); }); await t.run(600);
      t.same(await t.eval(() => [__sk.G.host, document.querySelector('#sRounds').value, document.querySelector('#sRounds').disabled, !!document.querySelector('#startBtn')]), [false, '5', true, false], 'as a guest: host, rounds, whether they are locked, a Start button');
      await host(() => { const r = JSON.parse(JSON.stringify(__sk.G.rs)); __sk.startGame(r, __sk.liveIds(), __sk.Net.now()); Object.assign(r, { ph: 'reveal', wr: 'lamp', rn: 2, ends: __sk.Net.now() + 5000 }); r.sc = { Bo: 300, Cy: 205, [__sk.Net.uid]: 510 }; return JSON.stringify(r); }); await t.run(600); t.same(await t.eval(() => __sk.G.rs.ph), 'reveal', 'the game that Bo started');
      const see = () => t.eval(() => { const r = __sk.G.rs; return [r.set.r, r.rn, r.ord, r.sc.Bo, r.sc.Cy, r.sc[__sk.Net.uid]]; }), was = await see(); await bye(t, 'Bo'); await t.run(1000); t.check(await t.eval(() => __sk.G.host), 'nobody is the host any more'); t.same(await see(), was, 'rounds, round, turns and points after the host left');
      await t.needs(() => __sk.G.rs.ph === 'choose', 8000, 'the game stands still without its host'); t.same(await t.eval(() => [__sk.G.rs.rn, __sk.G.rs.dr === __sk.Net.uid]), [2, true], 'the round, and whether it is your turn'); await pick(t); t.check(/510/.test(await t.text(`#players .pl-row[data-uid="${t.uid}"]`)), 'your row in the list: ' + await t.text(`#players .pl-row[data-uid="${t.uid}"]`));
      const sent = JSON.parse(t.db.at(R + t.uid).rs || 'null'); t.check(sent && sent.ph === 'draw' && sent.sc.Cy === 205, 'the others are not told how the game goes on'); await guessed(t, ['Cy']); await theirs(t); t.same(await t.eval(() => __sk.G.rs.dr), 'Cy', 'who draws next');
    },
    'an artist whose line drops has 15 seconds to come back': async t => {
      const now = () => t.eval(() => [__sk.G.rs.ph, __sk.G.rs.dr]), drop = n => t.db.write([[R + n, null]], null);      // (no word of goodbye: the line, not Leave)
      await room(t); await friend(t, 'Bo', 1); await friend(t, 'Cy', 2); await go(t); await theirs(t); const w = await word(t); await drop('Bo'); await t.run(12000); t.same(await now(), ['draw', 'Bo'], 'twelve seconds after the line dropped');
      await friend(t, 'Bo', 1); await t.run(12000); t.same(await now(), ['draw', 'Bo'], 'twelve seconds after coming back'); await drop('Bo'); await t.run(12000); t.same(await now(), ['draw', 'Bo'], 'twelve seconds after it dropped again'); await t.needs(() => __sk.G.rs.ph === 'reveal', 5000, 'the game waits for ever for somebody who has gone'); await t.run(100); t.same(await t.text('#ov .w'), w, 'the word it was');
      // a page opened afresh has neither the word nor the picture: that turn is over
      await t.needs(() => __sk.G.rs.dr === 'Cy' && __sk.G.rs.ph === 'draw', 30000, 'the next one never drew'); await t.run(2000); t.same(await now(), ['draw', 'Cy'], 'two seconds into the next turn'); await drop('Cy'); await t.run(1000); await friend(t, 'Cy', 9e13); await t.run(500); t.same(await now(), ['reveal', 'Cy'], 'after the artist opened the page again');
    },
    'the chat stars rude words, takes out links and numbers, and a muted player is not heard': async t => {
      const rude = 'fuvg'.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97)), sent = () => t.db.at(R + t.uid).m || '', log = () => t.text('#log'); let n = 0;      // (kept as the game keeps them, so this file has none in it)
      const hear = async s => { n++; await t.db.write([[R + 'Bo/m', JSON.stringify([[n, s, 0, 0]])]], null); await t.run(300); }, mute = async () => { await t.press('#players .pl-row[data-uid=Bo]'); await t.press('#pmenu button:not(.bad)'); await t.run(300); };
      await room(t); await friend(t, 'Bo'); await say(t, `oh ${rude} a peacock`); await say(t, 'see www.example.com or call 555 123 4567'); const m = sent(); t.check(m.includes('oh s') && m.includes('a peacock') && !m.includes(rude), 'the others were sent ' + m); t.check(m.includes('see ') && !/example|4567/.test(m), 'with a link and a number the others were sent ' + m);
      await hear(`my ${rude} is at bad.example.com`); const l = await log(); t.check(l.includes('is at') && !l.includes(rude) && !l.includes('bad.example'), 'what came from a page that cleans nothing: ' + l); await hear('hello from Bo'); t.check((await log()).includes('hello from Bo'), 'what a friend says is not there');
      await mute(); await hear('can you hear me'); t.check(!(await log()).includes('can you hear me'), 'a muted player is still heard'); await mute(); await hear('and now'); t.check((await log()).includes('and now'), 'after Unmute the player is still not heard');
      await t.run(5000); for (const s of ['one', 'two', 'three', 'four', 'five']) await say(t, s); t.check(sent().includes('"four"') && !sent().includes('"five"'), 'five lines at once: the others were sent ' + sent()); t.same(await t.page.inputValue('#chatIn'), 'five', 'what waits in the box'); await t.run(4000); await t.key('Enter'); t.check(sent().includes('"five"'), 'it can’t be sent a moment later either');
    },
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
    { name: 'the room’s own words are mixed with all the others', find: 'if(set.co&&custom.length>=3)return custom;', put: '', test: 'the host picks the words, how many to choose from, the time and the hints' },
    { name: 'every turn lasts as long', find: 'rs.ends=now+rs.set.t*1000;', put: 'rs.ends=now+80000;', test: 'the host picks the words, how many to choose from, the time and the hints' },
    { name: 'no hints', find: 'const cap=Math.max(0,Math.min(rs.set.hn,', put: 'const cap=Math.max(0,Math.min(0,', test: 'the host picks the words, how many to choose from, the time and the hints' },
    { name: 'one vote is enough', find: 'function kickNeed(n){return Math.max(2,Math.ceil((n-1)/2))}', put: 'function kickNeed(n){return 1}', test: 'two votes put a player out of the room, and out they stay' },
    { name: 'whoever was put out comes straight back', find: "try{sessionStorage.setItem('sketchy:kicked:'+G.room,String(Date.now()))}catch(e){}", put: '', test: 'two votes put a player out of the room, and out they stay' },
    { name: 'the turn goes on without its artist', find: 'if(ag||allIn||', put: 'if(allIn||', test: 'when the artist leaves the turn ends and the game goes on, until you are alone' },
    { name: 'a turn goes on for nobody', find: '||tooFew(rs,live)){endTurn(', put: '){endTurn(', test: 'when the artist leaves the turn ends and the game goes on, until you are alone' },
    { name: 'Play takes the first room', find: 'if(n<MAX_ROOM&&n>bn){bn=n;best=i}', put: '', test: 'Play joins the fullest public room that has a place, and it starts by itself' },
    { name: 'a public room never starts', find: 'else if(now>=rs.as){startGame(rs,live,now);ch=true}', put: '', test: 'Play joins the fullest public room that has a place, and it starts by itself' },
    { name: 'a latecomer never gets a turn', find: 'rs.ord=live.map(p=>p.uid).slice(0,MAX_ROOM);oi=0;', put: 'oi=0;', test: 'everyone draws once a round, in the order they came, and a latecomer is in from the next round' },
    { name: 'one round too few', find: 'if(rs.rn>rs.set.r){', put: 'if(rs.rn>=rs.set.r){', test: 'everyone draws once a round, in the order they came, and a latecomer is in from the next round' },
    { name: 'every brush is as thick', find: 'ctx.lineWidth=SIZES[o.z];', put: 'ctx.lineWidth=SIZES[1];', test: 'the rubber, the brush sizes and the keys do what they say' },
    { name: 'the rubber paints', find: "const c=this.tool==='eraser'?0:this.col;", put: 'const c=this.col;', test: 'the rubber, the brush sizes and the keys do what they say' },
    { name: 'letters in the chat change the tool', find: 'if(typing||!Pen.canDraw())return;', put: 'if(!Pen.canDraw())return;', test: 'the rubber, the brush sizes and the keys do what they say' },
    { name: 'a new host starts again from the lobby', find: 'G.rs=G.rs||newLobby(G.isPublic);', put: 'G.rs=newLobby(G.isPublic);', test: 'when the host leaves somebody else carries the game on, with the same turns and points' },
    { name: 'a lost line counts as leaving', find: 'const AWAY_MS=15000;', put: 'const AWAY_MS=0;', test: 'an artist whose line drops has 15 seconds to come back' },
    { name: 'the game waits for ever for a lost artist', find: 'const AWAY_MS=15000;', put: 'const AWAY_MS=9e9;', test: 'an artist whose line drops has 15 seconds to come back' },
    { name: 'the turn goes on with an artist who lost the word', find: "||rs.ph==='draw'&&!!j&&j!==G.dr.j}", put: '}', test: 'an artist whose line drops has 15 seconds to come back' },
    { name: 'what others send is not cleaned', find: 'const text=Censor.clean(str(x[1],120)),', put: 'const text=str(x[1],120),', test: 'the chat stars rude words, takes out links and numbers, and a muted player is not heard' },
    { name: 'Mute does nothing', find: 'if(!text||G.muted.has(uid))continue;', put: 'if(!text)continue;', test: 'the chat stars rude words, takes out links and numbers, and a muted player is not heard' },
    { name: 'a line too many is lost', find: "if(G.sendRate.length>=4){toast('Slow down a little!');return}", put: "if(G.sendRate.length>=4){inp.value='';return}", test: 'the chat stars rude words, takes out links and numbers, and a muted player is not heard' },
    { name: 'the drawing is never sent', find: "o['g'+i]=part||null;", put: '', test: 'online' },
    { name: 'the room is not remembered', find: "store.set('room',code);", put: '' },
    { name: 'points carry over to the next game', find: 'rs.sc={};for(const p of live)rs.sc[p.uid]=0;', put: '' },
  ],
};
