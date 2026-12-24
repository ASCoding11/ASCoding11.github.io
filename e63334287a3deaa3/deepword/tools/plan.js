/*
 * The year plan: which eight questions the Daily Dive asks on each day.
 *     node plan.js                    read calendar.txt, check it and write ../plan.js (exit 1, nothing written, on a problem)
 *     node plan.js check              only check
 *     node plan.js fill <from> <to> [dates file]    write new days (YYYYMMDD) at the end of calendar.txt, for next year:
 *                                     one question per category, the ones asked longest ago (or never) first, questions
 *                                     alike kept weeks apart; then read them through and run it without arguments
 * calendar.txt is the plan to read and edit, a block a day:
 *     2027-05-04 Tue | May the 4th
 *       557 pop | Name a Star Wars character
 *       …eight lines: the question's position in the bank, its category, the question (checked), * after the position
 *       when it is there for the date
 * To change a day, swap a line for another question. Never touch a day that has come: divers' saved dives and the
 * "other divers today" count belong to its eight questions. Leave a week between an edit and the day it changes.
 * A dates file has lines `MM-DD | theme | 557 1402` (or YYYY-MM-DD): questions to put on a date; at most three count.
 * A line `later | 1402 1403` in it names questions to ask only when the category has nothing else (the hardest ones).
 * ../plan.js holds only the numbers; the page falls back to its old seeded pick for days outside the plan.
 */
'use strict';
const fs = require('fs'), path = require('path');
const CAL = path.join(__dirname, 'calendar.txt'), OUT = path.join(__dirname, '..', 'plan.js'), MAX_THEMED = 3, PER_DAY = 8;
const g = require('./game.js').load({ files: 'none', plan: false }), P = g.P;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], iso = k => k.slice(0, 4) + '-' + k.slice(4, 6) + '-' + k.slice(6), key = n => new Date(n * 864e5).toISOString().slice(0, 10).replace(/-/g, '');
const wd = k => DAYS[new Date(g.dayNum(k) * 864e5).getUTCDay()];

function read() {
  const days = [], errors = []; let d = null;
  if (fs.existsSync(CAL)) fs.readFileSync(CAL, 'utf8').split('\n').forEach((raw, i) => {
    const l = raw.trim(), at = 'calendar.txt:' + (i + 1) + ': '; if (!l || l[0] === '#') return;
    let m = /^(\d{4})-(\d\d)-(\d\d)\s+(\w{3})(?:\s*\|\s*(.*))?$/.exec(l);
    if (m) { d = { day: m[1] + m[2] + m[3], theme: m[5] || '', q: [], at }; days.push(d); if (wd(d.day) !== m[4]) errors.push(at + iso(d.day) + ' is a ' + wd(d.day)); return; }
    m = /^(\d+)(\*?)\s+(\w+)\s*\|\s*(.+)$/.exec(l);
    if (!m || !d) { errors.push(at + 'not a day or a question: ' + l); return; }
    const p = P[+m[1]];
    if (!p) errors.push(at + 'there is no question ' + m[1]); else if (p.q !== m[4]) errors.push(at + 'question ' + m[1] + ' is "' + p.q + '"'); else if (p.cat !== m[3]) errors.push(at + 'question ' + m[1] + ' is in ' + p.cat);
    d.q.push({ i: +m[1], themed: !!m[2] });
  });
  return { days, errors };
}
function check(days, errors, index) {
  const last = new Map(); let prev = null, soonest = Infinity, repeats = 0; const cats = Object.keys(g.CATS).length;
  for (const d of days) {
    if (prev && g.dayNum(d.day) !== g.dayNum(prev) + 1) errors.push(d.at + iso(d.day) + ' does not follow ' + iso(prev)); prev = d.day;
    if (d.q.length !== PER_DAY) errors.push(d.at + iso(d.day) + ' has ' + d.q.length + ' questions');
    if (new Set(d.q.map(x => x.i)).size !== d.q.length) errors.push(d.at + iso(d.day) + ' asks a question twice');
    if (d.q.every(x => P[x.i]) && new Set(d.q.map(x => P[x.i].cat)).size < Math.min(cats, PER_DAY)) errors.push(d.at + iso(d.day) + ' does not have one question from every category');
    if (d.q.filter(x => x.themed).length > MAX_THEMED) errors.push(d.at + iso(d.day) + ' has more than ' + MAX_THEMED + ' questions for its theme: people who do not know the theme need the rest');
    for (const x of d.q) { const n = g.dayNum(d.day); if (last.has(x.i)) { repeats++; soonest = Math.min(soonest, n - last.get(x.i)); } last.set(x.i, n); const p = P[x.i]; if (p && index && !index[p.L]) errors.push(d.at + 'question ' + x.i + ' has no answer file in bank/'); }
  }
  return { asked: last.size, repeats, soonest };
}

// ------------------------------------------------------------------ fill
// Questions alike: the same list, or the same kind of word puzzle. They are kept as far apart as the deck allows.
function family(p) {
  const q = p.q.toLowerCase();
  if (p.cat === 'words') { const m = /hiding|rhymes|ends? (in|with)|starts? with|means|letter|double|contain|came from|vowel/.exec(q); return 'w:' + (m ? m[0].replace(/^ends? .*/, 'end').replace(/^starts? .*/, 'start') : p.L); }
  if (p.cat === 'geo') { const m = /\b(country|capital|river|lake|island|mountain|landmark)\b/.exec(q); if (m) return 'g:' + m[1]; if (/\b(city|cities|town|towns)\b/.test(q)) return 'g:city'; }
  const kin = KIN[p.cat] || [], n = kin.findIndex(re => re.test(q));
  return n < 0 ? p.cat + ':' + p.L : p.cat + '#' + n;
}
// The kinds of question a category has many of; the first that fits a question is its family.
const KIN = {
  sports: [/played for/, /soccer (player|goal|coach|star)|played, soccer/, /soccer club/, /stadium|arena|ballpark|track/, /\bteams?\b/, /\bword\b/, /exercise|stretch|workout/, /athlete|sports star|someone (who|in)|legend/, /player|quarterback|receiver|running back|pitcher|goalie|driver|wrestler|sprinter|\bfamous\b/, /something/, /\b(sport|game|race)\b/],
  pop: [/famous person called/, /movie (that starts|with)/, /\bmovie\b(?!,)/, /tv show/, /\bshow\b(?!,)/, /song (that|with|from the)|hit song/, /\bsong\b/, /pok[eé]mon/, /video game|\bgame (you|people|made)/, /\b(book|novel|poem|comic|manga)\b/, /character/, /singer|band|rapper|musician|guitarist|drummer|music act/, /real or made-up|from a (movie|story|book|show|cartoon)/, /famous|actor|actress|star\b/],
  animals: [/name (starts|ends)|letters in its name|in its name|double/, /real or made up|famous/, /lives? (in|on|deep|around)|might see|find in/, /\bdog\b/, /\bdinosaur|prehistoric/, /\bbird|owl|duck|eagle/, /part of a|body part/, /(red|blue|green|yellow|orange|pink|black|white|brown|golden) /, /animal (that|with|whose|people|many)/],
  food: [/brand|chain|store/, /(food|dish)[^,]* (from|in the|in new|in texas|in hawaii)|\b(thai|korean|vietnamese|spanish|german|british|brazilian|filipino|jewish|indian|mexican|italian|french|chinese|japanese|irish|russian)\b/, /would (put|add)|you put|put on|add to/, /flavor/, /menu|order/, /(made|make) (with|from|by)|with .* in it/, /starts with|ends in|letters|in its name/, /for a|for the/, /that is|with a|you (peel|chop|eat|drink)/, /a kind of/],
  science: [/scientist or inventor|scientist|inventor|physicist|chemist|astronomer/, /science word|word/, /starts with|ends in/, /made of/, /something with|something that has/, /something shaped/, /part of/, /something that/, /tree|flower|plant/, /something (you|people|in)/],
  life: [/last name/, /first name|boy's name|girl's name/, /brand|company|store/, /\bjob\b/, /shade of|color/, /\bmodel of|vehicle|train/, /something (that is|usually)|something (red|blue|pink|yellow)/, /something people do|something kids do/, /you'd (see|find)/, /that (smells|comes)/, /a kind of/, /something (you|people|kids)/, /something that/],
};
const STOP = new Set('name a an the of or and in on at to for with that you is it its something somewhere someone would find see people thing things from by your do can are made used kind type famous any one word words'.split(' '));
const subject = p => new Set(p.q.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z ]/g, ' ').split(' ').map(w => w.replace(/s$/, '')).filter(w => w.length > 2 && !STOP.has(w)));
function fill(from, to, datesFile) {
  const { days, errors } = read(); if (errors.length) return { errors };
  const cats = Object.keys(g.CATS), a = g.dayNum(from), z = g.dayNum(to), last = new Map();
  for (const d of days) for (const x of d.q) last.set(x.i, g.dayNum(d.day));
  if (!days.length || g.dayNum(days[days.length - 1].day) !== a - 1) if (days.length) return { errors: ['the calendar ends on ' + iso(days[days.length - 1].day) + ', so the next day to fill is ' + iso(key(g.dayNum(days[days.length - 1].day) + 1))] };
  const pins = new Map(), theme = new Map(), pinned = new Set(), later = new Set();
  if (datesFile) for (const raw of fs.readFileSync(datesFile, 'utf8').split('\n')) {
    const l = raw.trim(); if (!l || l[0] === '#') continue; const [d, th, qs] = l.split('|').map(s => s.trim());
    if (d === 'later') { for (const i of th.split(/\s+/).map(Number)) { if (!P[i]) return { errors: ['later: no question ' + i] }; later.add(i); } continue; }
    for (let n = a; n <= z; n++) { const k = key(n); if (d === iso(k) || d === iso(k).slice(5)) { theme.set(n, th); for (const i of (qs || '').split(/\s+/).filter(Boolean).map(Number)) { if (!P[i]) return { errors: [d + ': no question ' + i] }; if (pinned.has(i)) continue; const m = pins.get(n) || new Map(); if (m.size >= MAX_THEMED || m.has(P[i].cat)) continue; m.set(P[i].cat, i); pins.set(n, m); pinned.add(i); } } }
  }
  const rng = g.mulberry32(g.strHash('deepword-plan-' + from)), chosen = new Map(); for (let n = a; n <= z; n++) chosen.set(n, new Map(pins.get(n) || []));
  for (const cat of cats) {
    const free = []; for (let n = a; n <= z; n++) if (!chosen.get(n).has(cat)) free.push(n);
    // the deck: questions never asked first, then the ones asked longest ago; a question comes back only when the deck runs out
    const all = P.filter(p => p.cat === cat && !pinned.has(p.i) && (g.index[p.L] ? g.index[p.L][1] >= 15 : false)); if (!all.length) return { errors: ['no questions in ' + cat] };
    let deck = []; const rank = all.map(p => ({ p, l: last.has(p.i) ? last.get(p.i) : -1, r: rng() })).sort((x, y) => later.has(x.p.i) - later.has(y.p.i) || x.l - y.l || x.r - y.r);
    while (deck.length < free.length) deck = deck.concat(rank.slice(0, free.length - deck.length).map(x => ({ p: x.p, l: x.l })));
    const fam = new Map(); for (const x of deck) { x.f = family(x.p); x.s = subject(x.p); fam.set(x.f, (fam.get(x.f) || 0) + 1); }
    const when = new Map(); for (let n = a; n <= z; n++) { const i = chosen.get(n).get(cat); if (i != null) { const f = family(P[i]); (when.get(f) || when.set(f, []).get(f)).push(n); } }
    for (const n of free) {
      const today = new Set(); for (const [c, i] of chosen.get(n)) if (c !== cat) for (const w of subject(P[i])) today.add(w);
      let best = null, bs = -Infinity; const left = z - n + 1;
      for (const x of deck) {
        const gap = Math.min(...(when.get(x.f) || [-9999]).map(d => Math.abs(d - n))), want = left / fam.get(x.f); // how far apart this family should be
        let s = Math.min(gap / Math.max(1, want), 1.6) + rng() * 0.35 + Math.min(0.6, fam.get(x.f) / left);
        if (x.l >= 0 && n - x.l < 120) s -= 4 + (120 - (n - x.l)) / 60; // asked not long ago
        if (gap <= 2) s -= 2; for (const w of x.s) if (today.has(w)) { s -= 1.5; break; }
        if (s > bs) { bs = s; best = x; }
      }
      deck.splice(deck.indexOf(best), 1); chosen.get(n).set(cat, best.p.i); fam.set(best.f, fam.get(best.f) - 1); (when.get(best.f) || when.set(best.f, []).get(best.f)).push(n);
    }
  }
  const out = [];
  for (let n = a; n <= z; n++) {
    const k = key(n), m = chosen.get(n), order = g.shuffle([...m.keys()], g.mulberry32(g.strHash('deepword-order-' + k))), p = pins.get(n) || new Map();
    out.push(iso(k) + ' ' + wd(k) + (theme.get(n) ? ' | ' + theme.get(n) : '')); for (const c of order) out.push('  ' + m.get(c) + (p.has(c) ? '*' : '') + ' ' + c + ' | ' + P[m.get(c)].q); out.push('');
  }
  return { errors: [], text: out.join('\n') };
}

function main() {
  const [cmd, ...a] = process.argv.slice(2);
  if (cmd === 'fill') {
    if (!/^\d{8}$/.test(a[0]) || !/^\d{8}$/.test(a[1])) { console.error('usage: node plan.js fill <YYYYMMDD> <YYYYMMDD> [dates file]'); process.exit(1); }
    const r = fill(a[0], a[1], a[2]); if (r.errors.length) { console.error(r.errors.join('\n')); process.exit(1); }
    fs.appendFileSync(CAL, r.text + '\n'); console.log('calendar.txt: added ' + iso(a[0]) + ' to ' + iso(a[1]) + '; read it through, then run node plan.js'); return;
  }
  const { days, errors } = read(), s = check(days, errors, g.index);
  if (!days.length) errors.push('calendar.txt has no days');
  if (errors.length) { console.error(errors.slice(0, 40).join('\n') + '\n' + errors.length + ' problems; nothing written'); process.exit(1); }
  const from = days[0].day, text = '/* Deepword\'s year plan: the eight questions of each day (positions in the bank), written by tools/plan.js from\n   tools/calendar.txt. Do not edit by hand. */\nwindow.DW_PLAN={from:' + JSON.stringify(from) + ',days:"' + days.map(d => d.q.map(x => x.i).join(',')).join(';') + '"};\n';
  if (cmd !== 'check') fs.writeFileSync(OUT, text); else if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== text) { console.error('../plan.js is not what calendar.txt gives (run node plan.js)'); process.exit(1); }
  console.log('ok: ' + days.length + ' days (' + iso(from) + ' to ' + iso(days[days.length - 1].day) + '), ' + s.asked + ' different questions, ' + (s.repeats ? s.repeats + ' asked again, the soonest after ' + s.soonest + ' days' : 'none asked twice') + ', ' + days.filter(d => d.q.some(x => x.themed)).length + ' dates with a theme');
}
module.exports = { read, check, fill, CAL, OUT };
if (require.main === module) main();
