// Puts every online game through the same bad days and says what broke.
//   node .claude/scripts/online/run.mjs                      every game (about an hour and a half; run it in the background)
//   node .claude/scripts/online/run.mjs spire coil           only these
//   STEPS=drop5,drop30 node .claude/scripts/online/run.mjs   only these steps (join always runs first)
//   COMPUTER=1  computers only: no phone screens, and no locked phone
//   SKEW=90000  the phone's own clock is 90 seconds fast
//   OUT=file.json  also saves everything;  SLOTS=2  two games at a time (each has three browsers)
// Nothing here touches the live database: see lab.mjs.
import fs from 'node:fs';
import { startLab, sleep, until, turn, COMPUTER } from './lab.mjs';
import { GAMES } from './games.mjs';
import { newPlayer, openGame, join, view, says, nodes, roomOf } from './play.mjs';

const only = process.argv.slice(2), bad = only.filter(d => !GAMES[d]); if (bad.length) { console.error('No such online game: ' + bad.join(', ')); process.exit(2); }
const FULL = /full|llen|already has|ya tiene/i;
const STEPS = (process.env.STEPS || 'traffic,slow,drop5,drop30,drop90,lock,reload,host,empty,full,wrong').split(','), on = s => STEPS.includes(s) && !(COMPUTER && s === 'lock');
const all = {};

async function check(d) {
  const g = GAMES[d], out = { game: g.n, on: g.on, faults: [], notes: {} }, lab = await startLab(), code = 'lab' + Math.floor(Math.random() * 900 + 100);
  const fault = (step, what) => { out.faults.push({ step, what }); }, note = (k, v) => { out.notes[k] = v; };
  // Does everyone in the room see everyone else, by the right name, and agree who runs it?
  const agree = async (ps, step, ms = 15000) => {
    let last = ''; const t0 = Date.now();
    const ok = await until(async () => {
      const v = await Promise.all(ps.map(view)), why = [];
      v.forEach((a, i) => { if (!a.in) why.push(`${ps[i].tag} is not in the room`); v.forEach((b, j) => { if (i !== j && b.uid) { if (!(b.uid in a.who)) why.push(`${ps[i].tag} can't see ${ps[j].tag}`); else if (a.who[b.uid] !== ps[j].shown && a.who[b.uid] !== '*') why.push(`${ps[i].tag} sees ${ps[j].tag} as "${a.who[b.uid]}", not "${ps[j].shown}"`); } }); });
      const hosts = new Set(v.map(a => a.host).filter(Boolean)); if (hosts.size > 1) why.push('they disagree about who runs the round');
      last = why.join('; '); return !why.length;
    }, ms, 500);
    if (!ok) fault(step, last); else note(step + ' ok after', ((Date.now() - t0) / 1000).toFixed(1) + ' s'); return !!ok;
  };
  const whole = async (p, before, step) => {   // is the player's own entry in the room still all there?
    const v = (await nodes(lab, d, code))[p.uid]; if (!v) return fault(step, `${p.tag} has no entry in the room`);
    const lost = Object.keys(before).filter(k => !(k in v) && ['n', 'c', 'j', 'ts', 'x', 'z', 'h'].includes(k)); if (lost.length) fault(step, `${p.tag}'s entry came back without ${lost.join(', ')}`);
  };
  try {
    const a = await newPlayer(lab, d, { name: 'Ann', phone: true, skew: +process.env.SKEW || 0 }), b = await newPlayer(lab, d, { name: 'Ben' }), c = g.max > 2 ? await newPlayer(lab, d, { name: 'Ben' }) : null;
    Object.assign(a, { tag: 'Ann', shown: 'Ann' }); Object.assign(b, { tag: 'Ben', shown: 'Ben' }); if (c) Object.assign(c, { tag: 'the second Ben', shown: 'Ben' });
    const enter = async p => { await openGame(p, d); const t0 = Date.now(); if (!await join(p, code)) { fault('join', `${p.tag} could not join: ${(await says(p)).join(' / ')}`); return false; } note('join ' + p.tag, ((Date.now() - t0) / 1000).toFixed(1) + ' s'); p.uid = (await view(p)).uid; return true; };
    if (!await enter(a) || !await enter(b)) throw new Error('nobody to test with');
    await agree([a, b], 'join'); if (c && await enter(c)) await agree([a, b, c], 'late joiner with the same name');
    let room = c ? [a, b, c] : [a, b]; if (g.start) { await g.start(room, sleep, until); await sleep(6000); await agree(room, 'start'); }
    if (on('traffic')) {
      const s0 = room.map(p => ({ ...p.line.bytes, n: p.line.msgs.up })); await sleep(15000);
      note('traffic, KB a minute each', room.map((p, i) => ({ up: Math.round((p.line.bytes.up - s0[i].up) * 4 / 1024), down: Math.round((p.line.bytes.down - s0[i].down) * 4 / 1024), sends: ((p.line.msgs.up - s0[i].n) / 15).toFixed(1) + '/s' })));
    }
    if (on('slow')) { room.forEach(p => p.line.slow(500, 500)); await sleep(12000); await agree(room, 'slow signal'); room.forEach(p => p.line.slow(0)); }
    for (const [s, secs, how] of [['drop5', 5, 'stall'], ['drop30', 30, 'cut'], ['drop90', 90, 'stall']]) if (on(s)) {
      const before = (await nodes(lab, d, code))[b.uid] || {}; b.line[how](); await sleep(secs * 1000); if (secs >= 30) note(`told after ${secs} s without a connection`, await says(b)); b.line.restore();
      if (secs >= 30) await sleep(8000); await agree(room, `${secs} s without a connection`, 25000); await whole(b, before, `${secs} s without a connection`);
    }
    if (on('lock')) { const before = (await nodes(lab, d, code))[a.uid] || {}; await a.lock(40000); await sleep(4000); await agree(room, 'phone locked for 40 s', 25000); await whole(a, before, 'phone locked for 40 s'); }
    if (on('reload')) {
      const p = c || b; await p.reload(); await until(() => p.eval(j => { const e = document.getElementById(j); return !!e && !e.disabled; }, p.ids.join), 45000); await sleep(3000);
      note('after a reload', (await view(p)).in ? 'back in the room by itself' : 'at the menu: ' + (await says(p)).join(' / '));
      if (!(await view(p)).in) { await join(p, code, p.shown); } if ((await view(p)).uid !== p.uid) fault('reload', 'came back as somebody else'); await agree(room, 'reload in the middle', 20000);
    }
    if (on('host') && room.length > 2) {
      const h = (await view(a)).host, gone = room.find(p => p.uid === h) || room[0]; note('has a host', !!h); room = room.filter(p => p !== gone); await gone.leave(); const t0 = Date.now();
      await agree(room, 'the host closes the tab', 25000);
      const v = await until(async () => { const w = await Promise.all(room.map(view)); return w.every(x => !(gone.uid in x.who)) && (!h || w.every(x => x.host !== gone.uid) && w.some(x => x.host === x.uid)) && w; }, 25000, 400);
      if (!v) fault('the host closes the tab', h ? 'nobody took over from the host' : 'the player who left is still shown'); else note('host replaced after', ((Date.now() - t0) / 1000).toFixed(1) + ' s');
    }
    if (g.on === 'relay') { const big = Math.max(...await Promise.all(room.map(p => p.eval(() => __lab.big || 0).catch(() => 0)))); note('biggest message to the relay', big + ' bytes'); if (big > 4096) fault('traffic', `a message of ${big} bytes: the relay hangs up on more than 4096`); }
    if (on('empty')) { for (const p of room) await p.leave().catch(() => {}); await sleep(5000); const left = Object.keys(await nodes(lab, d, code)); if (left.length) fault('everyone leaves', `${left.length} left behind in the room: ` + left.map(u => [a, b, c].find(p => p && p.uid === u)?.tag || u).join(', ')); }
    for (const p of lab.players.splice(0)) await p.close();
    for (const p of [a, b, c]) if (p && p.errors.length) fault('page errors', p.tag + ': ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
    if (on('full') || on('wrong')) {
      const p = await newPlayer(lab, d, { name: 'Dee' }); p.tag = 'Dee'; await openGame(p, d);
      if (on('full') && !g.watch) {
        const crowd = await Promise.all(Array.from({ length: g.max }, async (_, i) => { const s = lab.stranger(g.on, roomOf(d, 'full1')), now = Date.now(); s.node = { n: 'P' + i, c: '#ffffff', x: 0, y: 0, z: 0, h: 0, ts: now, j: now - 60000 + i }; await s.set('players/' + s.uid, s.node); return s; }));
        const beat = setInterval(() => crowd.forEach(s => s.set('players/' + s.uid, { ...s.node, ts: Date.now() })), 2000), got = await join(p, 'full1', 'Dee', 9000), m = await says(p); clearInterval(beat);
        // The tool presses Join without opening the panel it is in, so the answer can be in a part of the page that isn't showing.
        if (!got && !m.some(t => FULL.test(t))) m.push(...await p.eval(() => [...document.querySelectorAll('[id*=msg i],[class*=msg i],[id*=status i],[role=status],[role=alert]')].map(e => e.textContent.trim()).filter(Boolean).slice(0, 4)));
        note('full room says', got ? 'let in' : m); if (got) fault('full room', `a room of ${g.max} let one more in`); else if (!m.some(t => FULL.test(t))) fault('full room', 'no message that it is full: ' + m.join(' / ')); await Promise.all(crowd.map(s => s.close()));
        await p.reload(); await until(() => p.eval(j => { const e = document.getElementById(j); return !!e && !e.disabled; }, p.ids.join), 45000);
      }
      if (on('wrong')) { const got = await join(p, 'nobody9', 'Dee', 12000); await sleep(2500); note('a code nobody is using says', [got ? 'opens a new room' : 'refused', ...(await says(p))]); }
    }
  } catch (e) { fault('the test stopped', String(e.message || e).split('\n')[0].slice(0, 300)); }
  if (lab.blocked.size) out.blocked = [...lab.blocked]; await lab.stop(); return out;
}

const queue = Object.keys(GAMES).filter(d => !only.length || only.includes(d)), slots = +process.env.SLOTS || 1;
await Promise.all(Array.from({ length: slots }, async () => { for (let d; (d = queue.shift());) {
  const free = await turn(slots), t0 = Date.now(), r = all[d] = await check(d); free();
  console.log(`\n${r.faults.length ? 'FAULTS' : 'FINE  '} ${d} (${Math.round((Date.now() - t0) / 1000)} s)`); for (const f of r.faults) console.log(`   ${f.step}: ${f.what}`); for (const [k, v] of Object.entries(r.notes)) console.log(`     · ${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(all, null, 1));
} }));
process.exit(Object.values(all).some(r => r.faults.length) ? 1 : 0);
