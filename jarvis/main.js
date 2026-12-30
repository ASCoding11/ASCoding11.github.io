// Ties the browser version together: what you say or type -> what happens. The same behaviour as ../jarvis/app.py.
import { $, COMMANDS, STATES, UNSURE, addPart, bench, command as look, list, load, note, printFile, ready, remove, showState, ui } from './bench.js';
import { alike, misheardWake, normalize, parse, wake } from './grammar.js';
import { Scene, slug } from './scene.js';
import { Actions, PROMPT, Trouble, ask, isDesign } from './claude.js';
import { flow } from './flow.js';
import { rough, wanted, write } from './prompt.js';
import { Rooms } from './rooms.js';
import { Sheet, asPaste } from './sheet.js';
import { alone, designs, readyMade } from './alone.js';
import { simple } from './simple.js';
import { Store, here } from './store.js';
import { Ears } from './listen.js';
import { Mouth } from './talk.js';
import { across, arrived, newKey, unwrap, wrap } from './door.js';
import { carried, carry, shared, sharedAt, website } from './where.js';
import { DOUBT_LASTS, PHRASES, STOP, SURE, TEST, TRY, decide, odds, passes } from './voice/voicelock.js';

const PATIENCE = 4000, STAY_AWAKE = 45000, MOST_TURNS = 6, inClaude = !!window.claude, claude = window.claude ?? alone;
const scene = new Scene(), store = new Store(shared ? alone : claude), rooms = new Rooms(claude), ears = new Ears(claude), mouth = new Mouth();
if (window.jarvis) Object.assign(window.jarvis, { mouth, ui }); // for tests
const sampling = Promise.resolve(claude?.use('sample')).catch(() => null), saving = Promise.resolve(claude?.use('downloads')).catch(() => null);
const models = !inClaude ? {} : fetch(new URL('./models.json', import.meta.url)).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
let awakeUntil = 0, job = null, enrolling = false, doubt = null, maybe = null, jobs = [], history = [], sent = 0, partErrors = {}, greeted = false, hello = '', guest = false; // guest: the last to speak may not be you, since anyone is allowed to
const unbuilt = new Set(), sleep = (ms) => new Promise((ok) => { setTimeout(ok, ms); });

// ---------- on the screen ----------
Object.assign(STATES, { off: 'Click the dial to talk', enrolling: 'Listening to you' });
ui.built = (n, id, error) => { unbuilt.delete(n); if (!error) flow.land(id); else if (scene.parts.some((p) => p.id === id)) partErrors[id] = error; };
function rest() {
  if (!enrolling) ui.progress = null;
  const mode = enrolling ? 'enrolling' : job ? 'working' : !ears.listening ? 'off' : performance.now() < awakeUntil ? 'awake' : 'asleep';
  if (mode !== ui.mode) { ui.mode = mode; ui.busy = mode === 'working' || flow.on; ui.hasMic = ears.available || mode !== 'off'; showState(); list(); }
}
const stayAwake = () => { awakeUntil = performance.now() + STAY_AWAKE; };
/** short: the same without names, for a page whose voice can only say recorded lines. */
function say(text, short) { forgetMaybe(); $('reply').textContent = `${hello} ${text}`.trim(); hello = ''; mouth.say(text, short); }
function showHeard(text, by) { $('heard').textContent = text; if (by) { const s = document.createElement('small'); s.textContent = by; $('heard').append(s); } }
let keepSoon;
function changed(fit) { load(scene, fit); keep(); }
function keep() { clearTimeout(keepSoon); keepSoon = setTimeout(() => here.set('bench', scene.state()), 400); }
claude?.hot?.snapshot?.(() => scene.state());
addEventListener('pagehide', () => here.set('bench', scene.state()));

// ---------- hearing ----------
/** margin: how clearly it was you. Undefined when anyone may talk, null when the voice check couldn't tell. */
async function heard(text, margin, { keen = false, word = false } = {}) {
  const awake = performance.now() < awakeUntil || !!job || sheet.listening, ignore = (why) => { if (!mouth.talking) { ui.shut = performance.now() + 1600; note(why, 1600); } };
  if (margin === null) return ignore('Not sure whose voice, ignored');
  const before = doubt && performance.now() - doubt.at < DOUBT_LASTS * 1000 ? doubt.margin : null, who = margin === undefined ? 'you' : decide(margin, before);
  if (who === 'other') return ignore('Not your voice, ignored');
  let [called, rest] = wake(text); if (mouth.last && alike(text.toLowerCase(), mouth.last.toLowerCase()) > 0.75) return; // Jarvis heard itself
  const stops = parse(rest, scene)?.[0]?.do === 'stop'; if (who === 'unsure' && awake && margin >= STOP && stops) return hush();
  if (margin === undefined && (mouth.talking || performance.now() - mouth.quietSince < 700) && !called && !stops) return; // most likely Jarvis's own voice
  if (!called) { const guess = misheardWake(text, scene); if (guess) [called, rest] = [true, guess]; }
  if (!awake && !called) return;
  if (who === 'unsure') {
    sheet.wait(); // if you're in the middle of a prompt, it won't start writing before you've said that again
    if (mouth.talking && before === null) return; // most likely Jarvis's own voice
    stayAwake(); if (before === null) { doubt = { margin, at: performance.now() }; say(word ? 'Say that again, in a whole sentence?' : 'Say that again?'); } else { doubt = null; maybe = rest; $('reply').textContent = UNSURE; $('mine').hidden = false; }
    return;
  }
  doubt = null; if (keen) ears.remember(); if (door && margin !== undefined && !stops) { if (!/^(please )?(just )?(stay|let me stay) here\b/i.test(rest)) return goHome(rest); door = null; stayAwake(); return say('Right away.'); }
  stayAwake(); mouth.hush(); guest = margin === undefined; hello = greet(); if (hello) mouth.say(hello, 'Welcome.'); if (!rest) { forgetMaybe(); showHeard('Jarvis'); $('reply').textContent = hello; hello = ''; ui.level = 1; return; }
  await command(rest, 0, true);
}
/** Once a visit, the first time it knows your voice. */
function greet() { if (greeted || guest) return ''; greeted = true; const name = here.get('name') || rooms.name; return name ? `Welcome, ${name}.` : 'Welcome back.'; }

const forgetMaybe = () => { maybe = null; $('mine').hidden = true; };
$('mine').onclick = () => { const text = maybe; if (text === null) return; ears.remember(2, true); if (door) return goHome(text); if (text) command(text).then(rest); else { forgetMaybe(); $('reply').textContent = 'Yes?'; } }; // you said the last two tries were you

/** One thing you said or typed. spoken: you may have more to say. */
async function command(text, depth = 0, spoken = false) {
  if (!spoken && !depth) guest = false;
  if (ui.welcome) { welcome(false); here.set('met', true); look('spin', { on: false }); list(); }
  stayAwake(); forgetMaybe(); showHeard(text); $('reply').textContent = ''; if (!depth) last = text;
  const routine = normalize(text).replace(/^(?:start |run |do |activate )/, ''), steps = depth ? null : Object.hasOwn(store.about.routines, routine) && store.about.routines[routine];
  if (steps) { say(`${routine[0].toUpperCase()}${routine.slice(1)}.`, 'Right away.'); for (const s of steps) await command(s, 1); return; }
  if (sheet.take(text, spoken)) return rooms.close(); if (!inClaude && wanted(text)) return borrow(text, asPaste(text));
  const place = rooms.find(text), own = place && (await store.named(text)); if (place && !own) return visit(place); rooms.close(); if (own) return void (await act({ do: 'open_project', name: own })); // a project of yours comes before a place with the same name
   const called = spokenName(text); if (called) { here.set('name', called); greeted = true; say(`Welcome, ${called}.`, 'Welcome.'); return; }
  const actions = parse(text, scene);
  if (!actions && sheet.open) return sheet.change(text); if (!actions) jobs.push(text); else if (job && actions.some((a) => ['undo', 'redo', 'new', 'open_project', 'remove', 'recolor'].includes(a.do))) jobs.push(actions); // these would clash with what Claude is building: wait your turn
  else return perform(actions);
  work();
}
async function perform(actions) {
  if (actions.some((a) => ['new', 'remove', 'recolor', 'open_project'].includes(a.do))) scene.checkpoint();
  for (const a of actions) try { await act(a); } catch (e) { say(e.message); }
}
const spokenName = (text) => normalize(text).match(/^(?:please )?(?:call me|my name is|my name's) ([\p{L}' -]{1,30})$/u)?.[1].replace(/(^|[ -])\p{L}/gu, (c) => c.toUpperCase());
async function visit(place) {
  if (place === 'leave') return rooms.close(); if (guest && rooms.mine) return say('I only open those for you. Turn the voice check back on, under “My voice”.');
  sheet.close(); const says = await rooms.open(place); if (says) say(says, !rooms.mine ? 'Taking you there now.' : says.includes('button') ? 'Click the button to open it.' : 'Here it is.');
}
function hush() { mouth.hush(); jobs = []; sheet.cancel(); job?.abort(); flow.end(false); look('spin', { on: false }); }

// ---------- doing ----------
async function act(a, fromClaude = false) {
  switch (a.do) {
    case 'say': say(String(a.text ?? '').slice(0, 600)); break;
    case 'part': { const p = scene.put(a); delete partErrors[p.id]; unbuilt.add(++sent); addPart(p, { n: sent }); keep(); break; }
    case 'remove': remove(scene.remove(a.ids || [])); keep(); break;
    case 'recolor': if (/^#[0-9a-f]{6}$/i.test(a.color)) { scene.recolor(a.ids || [], a.color); changed(); } break;
    case 'new': scene.show({ title: String(a.title ?? '').slice(0, 80), parts: [] }); changed(true); break;
    case 'view': { const { do: _, cmd, ...options } = a; if (!Object.hasOwn(COMMANDS, cmd)) return `there is no view command called ${cmd}`; if (!scene.parts.length && !fromClaude) say('The bench is empty. Tell me what to build.'); else look(cmd, options); break; }
    case 'undo': case 'redo': if (scene[a.do]()) changed(); else say(`There's nothing to ${a.do}.`); break;
    case 'save': {
      if (!scene.parts.length) throw new Error('There’s nothing on the bench to save.');
      const name = String(a.name || scene.title || 'Untitled').slice(0, 80), title = name[0].toUpperCase() + name.slice(1); await store.save(title, scene.parts); scene.title = title; $('title').textContent = title; keep(); say(`Saved as ${title}.`, 'Saved.'); break;
    }
    case 'open_project': { const p = await store.load(String(a.name ?? '')); if (!p) return void say(`I can't find a project called ${a.name}.`, 'I can’t find a project by that name.'); scene.show(p); changed(true); say(`Here's ${scene.title}.`, 'Here it is.'); break; }
    case 'export': await printOut(); break;
    case 'remember': await store.remember(a.text ?? ''); break;
    case 'routine': await store.routine(normalize(String(a.name ?? '')), (Array.isArray(a.steps) ? a.steps : []).slice(0, 12).map((s) => String(s).slice(0, 300))); break;
    case 'builder': if (!inClaude) return void say('Claude isn’t connected to this page.'); here.set('builder', a.name); say(a.name === 'opus' ? 'Opus will do the designing.' : 'Sonnet will do the designing.'); break;
    case 'mute': mute(a.on); break;
    case 'sleep': awakeUntil = 0; break;
    case 'stop': hush(); break;
    case 'open': { const room = rooms.called(String(a.name ?? '')); if (!room) return `there is no place called ${a.name}`; await visit(room); break; }
    case 'plan': break; // how many parts to expect: think() takes it
    default: return `there is no action called ${a.do}`;
  }
}
async function printOut() {
  if (!scene.parts.length) throw new Error('There’s nothing on the bench to export.');
  await ready(); const files = await saving; if (!files) throw new Error(shared ? 'Claude doesn’t let shared pages save files.' : 'This page can’t save files here.');
  try { await files.save({ filename: `${slug(scene.title) || 'model'}.stl`, data: new Blob([printFile()]) }); say('Saved a 3D print file. It’s in your downloads.'); } catch (e) {
    if (e?.code !== 'declined') throw new Error('The 3D print file didn’t save. Try again.');
  }
}
function mute(on) { mouth.mute(on); $('mute').setAttribute('aria-pressed', on); $('mute').textContent = on ? 'Muted' : 'Mute'; }

// ---------- thinking ----------
async function work() { // one request at a time
  while (!job && jobs.length) {
    const next = jobs.shift(), mine = (job = new AbortController()); rest();
    try { await (typeof next === 'function' ? next(mine.signal) : Array.isArray(next) ? perform(next) : think(next, mine.signal)); if (mine.signal.aborted) say('Stopped.'); } catch (e) { if (!(e instanceof Trouble)) console.error(e); if (!shared || !signIn(e.code)) say(e instanceof Trouble ? e.message : 'Something went wrong with that. Try saying it another way.'); }
    flow.end(false); job = null; stayAwake(); rest(); // it has ended already, unless something went wrong
  }
}
const sheet = new Sheet({ canAsk: inClaude, talking: () => ears.talking || !!ears.guess, say, run(task) { jobs.push(task); work(); }, needs: async () => { await store.ready(); return { sample: await sampling, names: await models, notes: store.about.memory.slice(-40) }; }, closed: list });
function context(text) {
  const { memory, routines } = store.about, listed = (xs) => [...xs].join(', ') || 'none';
  return `What you remember about the user:\n${memory.slice(-40).map((m) => `- ${m}`).join('\n') || '- nothing yet'}\nRoutines: ${listed(Object.keys(routines))}\nSaved projects: ${listed(store.names.values())}\n${inClaude && rooms.all.length ? `Places you can open for them, with {"do":"open","name":"..."}: ${listed(rooms.all.map((r) => r.title))}\n` : ''}On the bench now: ${JSON.stringify({ title: scene.title, parts: scene.parts })}\n\nThe user says: ${text}`;
}
async function think(text, signal) {
  if (!inClaude) return manage(text, signal);
  await store.ready(); scene.checkpoint(); partErrors = {}; let design = isDesign(text), repairs = 0, by, fresh = true; const muddled = design && rough(text), said = [], sample = await sampling, names = await models, builder = here.get('builder', 'opus');
  flow.begin(design ? 'design' : 'question', text, muddled ? [] : ['clear']); const clear = muddled ? await tidyUp(text, sample, names, signal) : null; if (signal.aborted) return;
  const turns = [{ role: 'user', content: context(clear ? `${clear}\n(In their own words: “${text}”)` : text) }], who = () => { const n = design ? builder : 'sonnet'; return names[n] ? n[0].toUpperCase() + n.slice(1) : 'Claude'; };
  for (let turn = 0; turn < MOST_TURNS && !signal.aborted; turn++) {
    const reply = [], results = []; let built = false, handOver = false; if (fresh) flow.to('think', `${who()} is thinking`); const slow = setTimeout(() => say('Give me a moment to work that out.'), PATIENCE);
    try {
      for await (const a of ask(sample, { messages: [...history.slice(-12), ...turns], design, builder, names, signal })) {
        if (signal.aborted) return; clearTimeout(slow);
        if (a.do === 'by') { by = a.who ? `${design ? 'Designed' : 'Answered'} by ${a.who[0].toUpperCase()}${a.who.slice(1)}` : names.opus ? 'Another Claude model answered' : ''; continue; }
        if (a.do === 'design' && !design) { design = handOver = true; flow.begin('design', '', ['clear']); break; } // the quick model says this needs the strong one
        if (fresh) { fresh = false; flow.to('draw', `${who()} is ${design ? 'designing it' : 'answering'}`); } if (a.do === 'plan') { flow.expect(Number(a.parts)); continue; }
        reply.push(JSON.stringify(a)); if (a.do === 'say' && typeof a.text === 'string') said.push(a.text); built ||= a.do === 'part';
        try { const got = await act(a, true); if (got) results.push(got); } catch (e) { results.push(`${a.do} failed: ${e.message}`); }
      }
    } finally { clearTimeout(slow); }
    if (handOver) continue;
    if (built) {
      for (let i = 0; i < 600 && unbuilt.size && !signal.aborted; i++) await sleep(50); unbuilt.clear(); flow.to('check', 'Checking that everything fits together'); // 30 seconds at most
      if (Object.keys(partErrors).length && repairs++ < 2) { flow.to('check', 'Fixing a part that didn’t work'); results.push(`These parts could not be built. Send each one again, corrected, with no other text: ${JSON.stringify(partErrors)}`); partErrors = {}; }
    }
    if (!results.length) break;
    turns.push({ role: 'assistant', content: reply.join('\n') || '{}' }, { role: 'user', content: results.join('\n') });
  }
  if (signal.aborted) return; flow.end();
  history = [...history, { role: 'user', content: text }, { role: 'assistant', content: JSON.stringify({ do: 'say', text: said.join(' ').slice(0, 500) || 'Done.' }) }].slice(-12); if (by) showHeard($('heard').firstChild?.textContent || text, by);
  const broken = scene.parts.filter((p) => partErrors[p.id]).map((p) => p.name); if (broken.length) say(`I couldn't make ${broken.slice(0, 3).join(' or ')} work. Try describing it differently.`, 'I couldn’t make part of that work. Try describing it differently.');
}

// ---------- other people, each with their own Claude account ----------
let last = ''; // what they asked for last, so it isn't lost when the page reloads
/** Asks them to sign in, if that's what is missing. */
function signIn(code) {
  const refused = code === 'not_granted'; if (!refused && code !== 'missing' && code !== 'session_expired') return false;
  if (last) here.set('asked', last); $('sign-in').hidden = false; $('empty').hidden = true; $('sign-in-go').hidden = refused; $('sign-in-again').className = refused ? '' : 'quiet'; $('sign-in-again').textContent = refused ? 'Ask me again' : 'I’m signed in';
  $('sign-in-title').textContent = refused ? 'Let Jarvis use your Claude account' : 'Sign in with your Claude account';
  $('sign-in-why').textContent = `Jarvis designs with your own account. What you ask for counts towards your plan, and nobody else’s. ${refused ? 'You said no when Claude asked. It will ask once more, unless you turned it off in this page’s Permissions menu.' : 'Once you’ve signed in, come back here.'}`;
  return true;
}
const closeSignIn = () => { $('sign-in').hidden = true; list(); };
$('sign-in-close').onclick = closeSignIn; $('sign-in-again').onclick = () => location.reload();
function welcomeOthers() {
  $('show-voice').hidden = true; $('own').hidden = $('show-website').hidden = false; $('show-website').href = website; $('words').placeholder = 'type here'; STATES.off = 'Type what you want'; showState();
  const text = carried(location.hash) || here.get('asked', ''); here.set('asked', null);
  if (text) { $('words').value = text; $('words').focus(); $('reply').textContent = 'Press Return, and I’ll do this with your Claude account.'; try { history.replaceState(null, '', location.pathname); } catch { /* it only tidies the address */ } }
  sampling.then((sample) => { if (!sample) { last = text; signIn('missing'); } });
}

// ---------- from the website to your own page ----------
let door = inClaude ? null : here.get('own'); // on the website: where your own page is, if you've set that up in this browser
if (door?.hello && here.get('name')) mouth.extra[`Welcome, ${here.get('name')}.`] = door.hello;
/** On your own page: makes the setup that the website needs, and copies it. */
async function setUpWebsite() {
  const key = here.get('key') ?? newKey(), name = here.get('name') || rooms.name || '', show = (phrase, small, copied) => panel({ title: 'Know me on ascoding11.com', phrase, note: small, choices: [...(copied ? [['Open the website', website]] : [['Try again', setUpWebsite]]), ['Back', () => voicePanel()]] });
  if (!here.set('key', key)) return show('This browser won’t let me keep that.', 'The website needs a key that this page remembers.');
  try { await navigator.clipboard.writeText(wrap({ link: rooms.self, key, name, hello: name ? await mouth.recording(`Welcome, ${name}.`) : null, voice: ears.profile, others: ears.others, strict: ears.strict })); } catch { return show('This browser won’t let me copy.', 'Allow the clipboard for this page, then try again.'); }
  show('Copied. Open the website, then press ⌘V.', 'You only do this once in each browser. After that, the website listens when you open it. When it hears you, it brings you here with what you said. The copy has your voiceprint in it, so don’t paste it anywhere else.', true);
}
/** On the website: takes the setup you paste, anywhere on the page. */
addEventListener('paste', (e) => {
  if (inClaude) return; const setup = unwrap(e.clipboardData?.getData('text/plain') ?? ''); if (setup === null) return; e.preventDefault();
  if (!setup || !ears.adopt(setup)) return panel({ title: 'Your own page', phrase: 'I can’t use that.', note: 'On your own Jarvis page, open “My voice” and copy it again.' });
  door = { link: setup.link, key: setup.key, hello: setup.hello }; here.set('anyone', null); if (setup.name) { here.set('name', setup.name); if (setup.hello) mouth.extra[`Welcome, ${setup.name}.`] = setup.hello; }
  panel({ title: 'Your own page', phrase: 'I know you here now.', note: here.set('own', door) ? 'Talk to me here, and I’ll open your own page with what you said. To stay on this one, say “stay here”.' : LOST, choices: [LISTEN, ['Undo', () => { ears.forget(); forgetDoor(); }]] });
});
function forgetDoor() { door = null; here.set('own', null); voicePanel('I won’t open your own page any more.'); }
async function goHome(text) {
  const { link, key } = door, words = greet() || 'Welcome back.'; door = null; ears.stop(); showHeard(text || 'Jarvis'); $('reply').textContent = `${words} Opening your own page.`; mouth.hush(); mouth.say(words, 'Welcome.');
  await Promise.race([mouth.done(), sleep(2500)]); location.assign(across({ link, key }, text));
}
/** Starts listening by itself if the browser allows that. If not, any click will do. */
async function listenAtOnce() {
  if (!(await ears.found) || !ears.checks) return; const allowed = await navigator.permissions?.query({ name: 'microphone' }).catch(() => null);
  if (allowed?.state === 'granted') try { await ears.start(); $('reply').textContent = 'Talk to me, and I’ll open your own page.'; return; } catch (e) { console.warn(e); }
  listenOnClick('Click anywhere, then talk to me. I’ll open your own page.');
}
function listenOnClick(words) {
  if (words) $('reply').textContent = words;
  const start = (e) => { if (ears.listening || e.target.closest?.('button, a, input, textarea, [role=dialog]')) return; removeEventListener('click', start); toggle(); }; addEventListener('click', start);
}
/** On your own page: you came from the website. The words are only carried out if it had this page's key. */
async function arrive({ key, at, text }) {
  if (at <= here.get('came', 0)) return; await rooms.ready; // you only reloaded the page
  if (key !== here.get('key')) { if (text) { $('words').value = text; $('words').focus(); $('reply').textContent = 'Press Return, and I’ll do this.'; } return; }
  here.set('came', at); guest = false; const words = greet(); await ears.found; if (ears.available) listenOnClick();
  if (!text) { $('reply').textContent = `${words} Click anywhere and talk to me.`.trim(); mouth.say(words, 'Welcome.'); return; }
  hello = words; showHeard(text); await command(text, 0, true); rest();
}

// ---------- without Claude ----------
/** Has a long or muddled request put clearly first. If that fails, your own words will do. */
async function tidyUp(text, sample, names, signal) {
  flow.to('clear', 'Making your words into a clear prompt');
  try { const { text: clear } = await write(sample, { speech: text, use: 'bench', names, signal, onText: (t) => { flow.tidy(`${t} `); flow.part(1 - Math.exp((-1.6 * t.length) / text.length), '', true); } }); if (!signal.aborted) showHeard(clear); return clear; } catch (e) { console.warn(e); return null; }
}

/** A single shape, or a ready-made design. For anything else, help with asking Claude in another tab. */
async function manage(text, signal) {
  await ready(); const one = simple(text, Math.max(0, ...[...bench.values()].map((i) => i.info.max[2])), scene.parts.map((p) => p.name));
  if (one) { scene.checkpoint(); say(one.says, one.add ? 'I’ve added it.' : 'Here it is.'); if (!one.add) await act({ do: 'new', title: one.title }); await act({ do: 'part', ...one.part }); return; }
  const saved = await store.named(text); if (saved) return void await act({ do: 'open_project', name: saved });
  const d = await readyMade(text); if (!d) { if (door) return goHome(text); say(sharedAt ? 'That one needs Claude. You can carry on with your own account.' : 'That one needs Claude. Take my question over, and bring back its answer.'); borrow(text); return; }
  scene.checkpoint(); say(d.says); await act({ do: 'new', title: d.title }); flow.begin('ready', text); flow.expect(d.parts.length); flow.to('draw', 'I have a design for that'); for (const p of d.parts) { if (signal.aborted) return; await act({ do: 'part', ...p }); await sleep(90); }
  for (let i = 0; i < 600 && unbuilt.size && !signal.aborted; i++) await sleep(50); flow.end();
}
/** paste: what to take over to Claude, if you want a prompt and not a design. Null if you haven't said what it's for. */
function borrow(text, paste) {
  if (door) return goHome(text);
  if (paste === null) return say('Tell me what the prompt is for, all in one go.'); if (paste) say(sharedAt ? 'Claude can write that, with your own account.' : 'Claude can write that. Take what you said over to it.');
  const note = (words) => { $('borrow-note').textContent = words; }; for (const e of [$('borrow-answer'), $('borrow-build'), document.querySelector('[for=borrow-answer]')]) e.hidden = !!paste; $('borrow-answer').value = ''; $('borrow').hidden = false; $('empty').hidden = true; $('borrow-ask').hidden = $('borrow-new').hidden = false; $('borrow-ask').textContent = 'Copy my question';
  note(paste ? 'I can’t write prompts on this page by myself. Claude can, and a free account will do.' : 'I can’t design new things on this page by myself. Claude can, and a free account will do.');
  if (sharedAt) { // the copy of Jarvis on claude.ai, where they sign in with their own account
    const go = $('borrow-go'), byHand = [$('borrow-ask'), $('borrow-new'), $('borrow-answer'), $('borrow-build'), document.querySelector('[for=borrow-answer]')].filter((e) => !e.hidden); for (const e of byHand) e.hidden = true;
    go.hidden = $('borrow-hand').hidden = false; go.href = sharedAt + carry(text); go.onclick = () => { navigator.clipboard?.writeText(text).catch(() => {}); }; $('borrow-title').textContent = 'Sign in with your Claude account';
    $('borrow-hand').onclick = () => { go.hidden = $('borrow-hand').hidden = true; for (const e of byHand) e.hidden = false; };
    note(`${paste ? 'Writing a prompt' : 'Designing something new'} takes Claude, and everyone uses their own account for that. Jarvis opens on claude.ai with what you asked for. If it’s missing there, paste it: the button copies it too.`);
  }
  $('borrow-ask').onclick = async () => { try { await navigator.clipboard.writeText(paste || `${PROMPT}\n\n${context(text)}`); $('borrow-ask').textContent = 'Copied'; note(paste ? 'Now paste it into Claude. Its answer is your prompt.' : 'Now paste it into Claude, and copy its whole answer.'); } catch { note('This browser won’t let me copy. Allow the clipboard for this page, then try again.'); } };
  $('borrow-build').onclick = async () => {
    const got = new Actions().feed(`${$('borrow-answer').value}\n`); if (!got.length) return note('I can’t find a design in that. Paste Claude’s whole answer, from the first { to the last }.');
    closeBorrow(); partErrors = {}; unbuilt.clear(); scene.checkpoint(); for (const a of got) try { await act(a, true); } catch (e) { say(e.message); }
    for (let i = 0; i < 600 && unbuilt.size; i++) await sleep(50); const broken = scene.parts.filter((p) => partErrors[p.id]).map((p) => p.name); if (broken.length) say(`I couldn’t make ${broken.slice(0, 3).join(' or ')} work. Ask Claude to send ${broken.length > 1 ? 'those parts' : 'that part'} again.`, 'I couldn’t make part of that work. Ask Claude to send it again.');
  };
}
function closeBorrow() { $('borrow').hidden = true; list(); }
$('borrow-close').onclick = closeBorrow;

// ---------- listening on and off ----------
const WHY = {
  not_granted: `The microphone is blocked for this page. Allow it in ${inClaude ? 'the page’s Permissions menu or in Chrome’s settings' : 'your browser, from the icon beside the page’s address'}. A school laptop may not let you. You can type instead.`, unavailable: `Talking isn’t available ${inClaude ? 'on this account or ' : ''}in this browser. You can type instead.`,
  rate_limited: 'The microphone is busy. Close other tabs that are listening, then try again.', upstream_error: 'I lost the microphone. Click the dial to try again.', hidden: 'I stopped listening when you left this page. Click the dial to carry on.', click: 'Click the dial, then talk to me.', time_limit: 'I’ve been listening for an hour. Click the dial to carry on.',
};
ears.on.words = (text, margin, more) => heard(text, margin, more).catch(console.error).then(rest);
ears.on.state = (state, reason) => { if (state === 'listening') stayAwake(); if (WHY[reason]) $('reply').textContent = WHY[reason]; rest(); };
ui.bands = () => ears.bands();
ears.on.level = (v, talking) => { ui.level = Math.max(ui.level, talking ? v : v * 0.25); };
ears.found.then(() => { ui.mode = ''; rest(); }); rooms.says = say; rooms.ready.then(() => { $('show-rooms').hidden = !rooms.mine; });

function toggle() { // called straight from a click or key press, which the browser needs for the microphone
  if (enrolling) return;
  if (!ears.available) { $('reply').textContent = shared ? 'Here you type. To talk to me, choose “Talk to Jarvis”.' : inClaude ? 'I can’t listen here yet. Talking needs Chrome on a computer, and can take a few seconds to connect. You can type instead.' : 'I can’t listen in this browser. Talking needs Chrome on a computer. You can type instead.'; $('words').focus(); return; }
  if (ears.listening) { if (performance.now() < awakeUntil) ears.stop(); else { stayAwake(); rest(); } return; }
  if (!ears.enrolled && !here.get('anyone')) { voicePanel(); return; }
  mouth.hush(); $('reply').textContent = ''; ears.start().catch((e) => { console.warn(e); if (!['stopped', 'dismissed'].includes(e?.code)) $('reply').textContent = e?.code ? WHY[e.code] || WHY.upstream_error : microphoneTrouble(e); });
}
const microphoneTrouble = (e) => (e?.name === 'NotAllowedError' ? WHY.not_granted : e?.name === 'NotFoundError' ? 'I can’t find a microphone on this computer.' : 'The voice check didn’t start, so I’m not listening. Reload the page to try again, or let anyone talk under “My voice”.');

// ---------- learning your voice ----------
/** choices: [words, what it does or where it goes], the main one first. */
function panel({ title, phrase, note: small = '', choices = [], bar = null }) {
  $('enroll').hidden = false; $('empty').hidden = true; $('enroll-title').textContent = title; $('phrase').textContent = phrase; $('enroll-note').textContent = small; $('enroll-bar').hidden = bar === null; $('enroll-bar').value = bar ?? 0;
  $('enroll-choices').replaceChildren(...choices.map(([words, job], i) => { const link = typeof job === 'string', b = document.createElement(link ? 'a' : 'button'); b.textContent = words; b.className = i ? 'quiet' : ''; if (link) Object.assign(b, { href: job, target: '_blank', rel: 'noopener' }); else b.onclick = job; return b; }));
}
function closePanel() { ears.giveUp?.(); $('enroll').hidden = true; list(); }
function voicePanel(small) {
  if (!ears.available) { panel({ title: 'Your voice', phrase: 'I can’t listen here. You can type instead.', note: `Talking needs ${inClaude ? 'this page open in Claude, in ' : ''}Chrome on a computer.` }); return; }
  const setAnyone = (on) => { here.set('anyone', on || null); ears.stop(); }, n = ears.others.length, them = n > 1 ? `${n} other voices` : 'the other voice';
  if (!ears.enrolled) { panel({ title: 'Teach Jarvis your voice', phrase: 'Read 12 short lines, and I’ll ignore everyone else.', note: small || `It takes about a minute. Read them where you’ll use me, at your normal distance. Your voiceprint stays in this browser. While I’m listening, sound goes to ${inClaude ? 'Claude’s dictation' : 'the company that makes your browser (Google, for Chrome)'}, which turns it into words.`, choices: [['Start reading', () => learnVoice()], ['Let anyone talk', () => { setAnyone(true); closePanel(); toggle(); }]] }); return; }
  panel({
    title: 'Your voice', phrase: ears.checks ? 'I only answer to you.' : 'Right now, anyone can talk to me.',
    note: small || (n ? `I also know ${them}, so I can tell you apart.` : ears.checks && !ears.tested ? 'I haven’t tested myself on you yet. The test makes it much harder for someone who sounds like you to get past.' : 'If I ignore you, or someone else gets past me, choose it below.'),
    choices: [...(ears.checks ? [[ears.tested ? 'Test me again' : 'Test me', () => testVoice()]] : [['Only answer to me', () => { setAnyone(false); voicePanel(); }]]), ['Teach me again', () => learnVoice()], ...(rooms.self ? [HOME] : []), ...(door ? [['Stop opening my own page', forgetDoor]] : []), ...(ears.checks ? [['Someone gets past', getsPast], ['You ignore me', ignoresMe], ['Let anyone talk', () => { setAnyone(true); voicePanel(); }]] : []), ...(n ? [[`Forget ${them}`, () => { ears.forgetOthers(); voicePanel(); }]] : []), ['Forget my voice', () => { ears.forget(); voicePanel('Your voiceprint is deleted. To set it up again, read the 12 lines.'); }]],
  });
}
const stricter = (by) => { ears.strict = Math.round((ears.strict + by) * 2) / 2; voicePanel(by > 0 ? 'I’m stricter now. Have them try again.' : 'I’m less strict now. Try again.'); };
function getsPast() {
  const more = ears.strict < 1.5; if (!ears.tested) { panel({ title: 'Someone gets past', phrase: 'Let me test myself on you first.', note: 'You say 20 short things, and I set how strict to be from your own voice. You don’t need the other person for this.', choices: [['Test me', () => testVoice()], ...(more ? [['Be stricter', () => stricter(0.5)]] : []), ['Learn their voice', () => learnVoice(true)], ['Back', () => voicePanel()]] }); return; }
  panel({ title: 'Someone gets past', phrase: 'Have them try.', note: `Ask them first. They read 10 lines, and I count how often I’d take them for you. If they get past, I get stricter. I don’t keep their voice.${more ? ' Or I can be stricter without hearing them, but then I may ignore you more often.' : ''} If you sound very alike, I can learn their voice too, and keep it in this browser.`, choices: [['Have them try', () => testVoice(true)], ...(more ? [['Be stricter', () => stricter(0.5)]] : []), ['Learn their voice', () => learnVoice(true)], ['Back', () => voicePanel()]] });
}
function ignoresMe() {
  const less = ears.strict > -1; panel({ title: 'You ignore me', phrase: 'Teach me again where you use me.', note: `This helps most if you’ve moved, or changed your microphone. ${ears.tested ? 'If it only happens now and then, test me again. ' : ''}When I ask who’s talking, clicking “That was me” helps too.${less ? ' I can also be less strict, but then someone else may get past me.' : ''}`, choices: [['Teach me again', () => learnVoice()], ...(ears.tested ? [['Test me again', () => testVoice()]] : []), ...(less ? [['Be less strict', () => stricter(-0.5)]] : []), ['Back', () => voicePanel()]] });
}
/** Has you, or someone else, read lines from the screen. read(show) does the listening, and done(what it gives) shows the result. */
async function reading(lines, title, read, done) {
  ears.stop(); mouth.hush(); here.set('resume', Date.now()); panel({ title: 'One moment', phrase: 'Waiting for the microphone' }); // Claude reloads the page when you allow it; see the end of this file
  ears.on.loading = (got, total) => { if (enrolling) return; panel({ title: 'One moment', phrase: 'Getting the voice check ready', note: `${Math.round(got / 1e6)} of ${Math.round(total / 1e6)} MB. It’s only this slow the first time.`, bar: got / total }); };
  try {
    const got = await read((i, small) => { enrolling = true; ui.progress = i / lines.length; rest(); panel({ title, phrase: lines[i], note: small, bar: i / lines.length }); }); enrolling = false; done(got);
  } catch (e) { if (e?.name !== 'AbortError') { console.warn(e); await sleep(e?.name === 'NotAllowedError' ? 1500 : 0); voicePanel(microphoneTrouble(e)); } if (e?.name === 'NotAllowedError') { enrolling = false; rest(); return; } } // perhaps the reload is still to come
  here.set('resume', null); enrolling = false; rest();
}
const HOME = ['Know me on ascoding11.com', () => setUpWebsite()], LISTEN = ['Start listening', () => { closePanel(); toggle(); }], LOST = 'This browser won’t let me keep that, so I’ll have to learn it again next time.';
/** other: it's someone to keep out who reads the lines. */
const learnVoice = (other = false) => reading(PHRASES, other ? 'Have them read this aloud' : 'Read this aloud', (show) => ears.enroll(show, other), ({ kept, same }) => {
  const lost = kept ? '' : LOST;
  if (same) voicePanel('That sounded just like you, so I didn’t save it. The other person has to read all 12 lines, with nobody else talking.');
  else if (other) panel({ title: 'Got it', phrase: 'I’ll ignore them from now on.', note: lost, choices: [LISTEN, ['Keep someone else out', () => learnVoice(true)]] });
  else { here.set('anyone', null); panel({ title: 'Got it', phrase: 'I’ll only answer to you.', note: `${lost || (here.get('name') || rooms.name ? '' : 'Say “call me” and your name, and I’ll greet you by it.')} Next, let me test myself: say 20 short things, and I’ll set how strict to be from your own voice.`.trim(), choices: [['Test me', () => testVoice()], LISTEN] }); }
});
/** Tests the voice check on you, which also sets how strict it is. other: on someone else, to see whether they get past. */
const testVoice = (other = false) => reading(other ? TRY : TEST, other ? 'Have them say this' : 'Say this', (show) => ears.test(show, other), ({ before, after, kept }) => {
  const n = after.length, count = (margins) => margins.filter((m) => m - ears.strict >= 0).length, times = (k) => (k ? `${k} time${k === 1 ? '' : 's'}` : 'never'), lost = kept ? '' : ` ${LOST}`, sentences = (margins) => odds(margins.filter((_, i) => (other ? TRY : TEST)[i].length >= 10).map((m) => m - ears.strict));
  if (other) {
    const [first, now] = [before, after].map((ms) => passes(ms.map((m) => m - ears.strict))), [was, chance] = [before, after].map(sentences), sure = chance <= SURE;
    const how = sure ? 'From how far off they sounded, I’d keep out at least 99 of 100 whole sentences they say.' : chance < 0.02 ? 'But they sound a lot like you, so I can’t promise to keep out 99 of 100 sentences they say.' : `But they sound a lot like you: about ${Math.round(chance * 100)} in 100 of their sentences would get past.`;
    panel({ title: 'Someone else tried', phrase: now ? `They still get past ${times(now)} in ${n}.` : first ? 'They got past, so I’m stricter now.' : !sure ? `They didn’t get past, in ${n} tries.` : `They never got past, in ${n} tries.`, note: (now ? 'You two sound very alike to me. I can learn their voice as well, which helps, but it won’t be perfect.' : `${first ? `They passed ${times(first)} in ${n}. ` : ''}${how}${!sure ? ' I can learn their voice as well, which helps.' : was > SURE ? ' I got a little stricter to be sure of that, so I may ask you to repeat yourself more.' : ' I haven’t kept anything of their voice.'}`) + lost, choices: [...(now || !sure ? [['Learn their voice', () => learnVoice(true)]] : [LISTEN]), ['Try someone else', () => testVoice(true)], ['Back', () => voicePanel()]] }); return;
  }
  const knew = count(after), ignored = after.filter((m) => decide(m - ears.strict) === 'other').length, good = knew >= n / 2 && ignored <= n / 10, words = after.filter((m, i) => m < ears.strict && TEST[i].length < 10).length, through = sentences(after);
  panel({ title: 'How well I know you', phrase: `I knew you ${knew} times out of ${n}.`, note: (good ? `${`From here, about ${Math.min(99, Math.floor(through * 100))} in 100 whole sentences would get through` + (knew < n ? ', some at the second try. ' : '. ')}${words * 2 >= n - knew && words ? 'Single words are harder, so say a few more when you can. ' : ''}I’ve set how strict I am from this, so someone who sounds like you has a much harder time.` : 'That isn’t good enough. Read the 12 lines again, where you’ll use me and at your normal distance, then test me again.') + lost, choices: good ? [LISTEN, ...(rooms.self ? [HOME] : []), ['Have someone else try', () => testVoice(true)], ['Test me again', () => testVoice()]] : [['Teach me again', () => learnVoice()], ['Test me again', () => testVoice()]] });
});

// ---------- help ----------
const HELP = { 'Move around': ['Blow it up', 'Put it back together', 'Zoom in', 'Zoom out', 'Spin it slowly', 'Show me the top', 'Show everything'], 'Look inside': ['X-ray', 'Make it solid', 'Cut it in half', 'Close the cut', 'Show me the measurements', 'Hide the measurements'], 'Prompts': ['Make me a prompt'], 'Your work': ['Undo', 'Start over', 'Save this', 'Export it as an STL', 'Stop'] };
async function help() {
  const section = (name, items, make) => { const d = document.createElement('div'), h = document.createElement('h3'), ul = document.createElement('ul'); h.textContent = name; ul.append(...items.map((t) => { const li = document.createElement('li'), b = document.createElement('button'); b.textContent = t; b.onclick = () => { $('help').hidden = true; command(make(t)); }; li.append(b); return li; })); d.append(h, ul); return d; };
  const build = inClaude ? ['Build me a drone with four motors', 'Make the base wider', 'Add six bolts around the edge'] : (await designs()).map((d) => d.title);
  const draw = () => $('help-list').replaceChildren(section('Build', build, (t) => (inClaude ? t : `Build me a ${t.toLowerCase()}`)), ...Object.entries(HELP).map(([n, xs]) => section(n, xs, (t) => t)), ...(rooms.all.length ? [section('ASCoding', rooms.mine ? ['Open everything', ...rooms.all.slice(0, 5).map((r) => `Open ${r.title}`), 'Go back to the bench'] : rooms.all.map((r) => `Open ${r.title}`), (t) => t)] : []), section('Saved projects', [...store.names.values(), 'Sample gearbox'], (t) => (t === 'Sample gearbox' ? 'Open the sample project' : `Open the ${t} project`)));
  draw(); rooms.close(); $('help').hidden = false; $('help-close').focus(); await store.ready(); draw();
}

// ---------- clicks and keys ----------
$('type').onsubmit = (e) => { e.preventDefault(); const text = $('words').value.trim(); $('words').value = ''; if (text) { mouth.hush(); command(text.slice(0, 2000)).then(rest); } };
$('empty').onclick = (e) => { if (e.target.dataset.say) command(e.target.dataset.say).then(rest); };
$('talk-button').onclick = toggle; $('show-voice').onclick = () => voicePanel(); $('enroll-close').onclick = closePanel; $('show-help').onclick = help; $('show-rooms').onclick = () => { guest = false; visit('everything'); }; $('help-close').onclick = () => { $('help').hidden = true; };
$('mute').onclick = () => mute(!mouth.muted); $('whole-screen').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { $('reply').textContent = 'Full screen isn’t available here.'; });
addEventListener('keydown', (e) => {
  const busy = e.target.closest?.('input, textarea, button, [role=dialog]');
  if (e.key === 'Escape') { if (!$('help').hidden) $('help').hidden = true; else if (!$('borrow').hidden) closeBorrow(); else if (!$('sign-in').hidden) closeSignIn(); else if (!$('enroll').hidden) closePanel(); else if (rooms.now) rooms.close(); else if (sheet.open) sheet.close(); else hush(); } else if (e.key === '/' && !busy) { e.preventDefault(); $('words').focus(); } else if (e.key === ' ' && !busy && !e.repeat) { e.preventDefault(); toggle(); }
});

// ---------- start ----------
function welcome(on) { ui.welcome = on; $('tries').hidden = !on; $('ideas').hidden = on; } // the first visit starts with a model to play with
async function start(before) {
  const last = before?.parts ? before : here.get('bench'); mute(mouth.muted); welcome(!here.get('met') && !last?.parts?.length);
  scene.show(last?.parts ? last : ui.welcome ? await (await fetch(new URL('./sample.json', import.meta.url))).json() : { title: '', parts: [] }); load(scene, true); if (ui.welcome) look('spin', { on: true, speed: 0.3 });
  setInterval(rest, 1000); rest(); if (shared) welcomeOthers(); else if (inClaude) { const came = arrived(location.hash); if (came) arrive(came).catch(console.error); } else if (door) listenAtOnce();
  // Claude reloads the page after you allow the microphone
  if (Date.now() - here.get('resume', 0) < 120000) { here.set('resume', null); await ears.found; voicePanel('Press “Start reading” to carry on.'); }
  else if (ears.outdated && !here.get('anyone') && (await ears.found)) voicePanel('I’m now much better at telling people apart, but I have to hear you once more. Read them where you’ll use me, at your normal distance.');
}
if (claude?.hot?.ready) claude.hot.ready(start); else start(claude?.hot?.data);
