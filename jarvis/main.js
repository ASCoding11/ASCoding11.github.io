// Ties the browser version together: what you say or type -> what happens. The same behaviour as ../jarvis/app.py.
import { $, COMMANDS, STATES, UNSURE, addPart, bench, command as look, list, load, note, printFile, ready, remove, showState, ui } from './bench.js';
import { alike, misheardWake, normalize, parse, wake } from './grammar.js';
import { Scene, slug } from './scene.js';
import { Actions, PROMPT, Trouble, ask, isDesign } from './claude.js';
import { alone, designs, readyMade } from './alone.js';
import { simple } from './simple.js';
import { Store, here } from './store.js';
import { Ears } from './listen.js';
import { Mouth } from './talk.js';
import { DOUBT_LASTS, KEEN, PHRASES, STOP, decide } from './voice/voicelock.js';

const PATIENCE = 4000, STAY_AWAKE = 45000, MOST_TURNS = 6, inClaude = !!window.claude, claude = window.claude ?? alone;
const scene = new Scene(), store = new Store(claude), ears = new Ears(claude), mouth = new Mouth(claude, () => ears.listening);
const sampling = Promise.resolve(claude?.use('sample')).catch(() => null), saving = Promise.resolve(claude?.use('downloads')).catch(() => null);
const models = !inClaude ? {} : fetch(new URL('./models.json', import.meta.url)).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
let awakeUntil = 0, job = null, enrolling = false, doubt = null, maybe = null, jobs = [], history = [], sent = 0, partErrors = {};
const unbuilt = new Set(), sleep = (ms) => new Promise((ok) => { setTimeout(ok, ms); });

// ---------- on the screen ----------
Object.assign(STATES, { off: 'Click the dial to talk', enrolling: 'Listening to you' });
ui.built = (n, id, error) => { unbuilt.delete(n); if (error && scene.parts.some((p) => p.id === id)) partErrors[id] = error; };
function rest() {
  if (!enrolling) ui.progress = null;
  const mode = enrolling ? 'enrolling' : job ? 'working' : !ears.listening ? 'off' : performance.now() < awakeUntil ? 'awake' : 'asleep';
  if (mode !== ui.mode) { ui.mode = mode; ui.busy = mode === 'working'; ui.hasMic = ears.available || mode !== 'off'; showState(); list(); }
}
const stayAwake = () => { awakeUntil = performance.now() + STAY_AWAKE; };
function say(text) { forgetMaybe(); $('reply').textContent = text; mouth.say(text); }
function showHeard(text, by) { $('heard').textContent = text; if (by) { const s = document.createElement('small'); s.textContent = by; $('heard').append(s); } }
let keepSoon;
function changed(fit) { load(scene, fit); keep(); }
function keep() { clearTimeout(keepSoon); keepSoon = setTimeout(() => here.set('bench', scene.state()), 400); }
claude?.hot?.snapshot?.(() => scene.state());
addEventListener('pagehide', () => here.set('bench', scene.state()));

// ---------- hearing ----------
/** margin: how clearly it was you. Undefined when anyone may talk, null when the voice check couldn't tell. */
async function heard(text, margin) {
  const awake = performance.now() < awakeUntil || !!job, ignore = (why) => { if (!mouth.talking) { ui.shut = performance.now() + 1600; note(why, 1600); } };
  if (margin === null) return ignore('Not sure whose voice, ignored');
  const before = doubt && performance.now() - doubt.at < DOUBT_LASTS * 1000 ? doubt.margin : null, who = margin === undefined ? 'you' : decide(margin, before);
  if (who === 'other') return ignore('Not your voice, ignored');
  let [called, rest] = wake(text); if (mouth.last && alike(text.toLowerCase(), mouth.last.toLowerCase()) > 0.75) return; // Jarvis heard itself
  const stops = parse(rest, scene)?.[0]?.do === 'stop'; if (who === 'unsure' && awake && margin >= STOP && stops) return hush();
  if (margin === undefined && (mouth.talking || performance.now() - mouth.quietSince < 700) && !called && !stops) return; // most likely Jarvis's own voice
  if (!called) { const guess = misheardWake(text, scene); if (guess) [called, rest] = [true, guess]; }
  if (!awake && !called) return;
  if (who === 'unsure') {
    if (mouth.talking && before === null) return; // most likely Jarvis's own voice
    stayAwake(); if (before === null) { doubt = { margin, at: performance.now() }; say('Say that again?'); } else { doubt = null; maybe = rest; $('reply').textContent = UNSURE; $('mine').hidden = false; }
    return;
  }
  doubt = null; if (margin >= KEEN) ears.remember();
  stayAwake(); mouth.hush(); if (!rest) { forgetMaybe(); showHeard('Jarvis'); $('reply').textContent = ''; ui.level = 1; return; }
  await command(rest);
}

const forgetMaybe = () => { maybe = null; $('mine').hidden = true; };
$('mine').onclick = () => { const text = maybe; if (text === null) return; ears.remember(2, true); if (text) command(text).then(rest); else { forgetMaybe(); $('reply').textContent = 'Yes?'; } }; // you said the last two tries were you

/** One thing you said or typed. */
async function command(text, depth = 0) {
  if (ui.welcome) { welcome(false); here.set('met', true); look('spin', { on: false }); list(); }
  stayAwake(); forgetMaybe(); showHeard(text); $('reply').textContent = '';
  const spoken = normalize(text).replace(/^(?:start |run |do |activate )/, ''), steps = depth ? null : Object.hasOwn(store.about.routines, spoken) && store.about.routines[spoken];
  if (steps) { say(`${spoken[0].toUpperCase()}${spoken.slice(1)}.`); for (const s of steps) await command(s, 1); return; }
  const actions = parse(text, scene);
  if (!actions) jobs.push(text); else if (job && actions.some((a) => ['undo', 'redo', 'new', 'open_project', 'remove', 'recolor'].includes(a.do))) jobs.push(actions); // these would clash with what Claude is building: wait your turn
  else return perform(actions);
  work();
}
async function perform(actions) {
  if (actions.some((a) => ['new', 'remove', 'recolor', 'open_project'].includes(a.do))) scene.checkpoint();
  for (const a of actions) try { await act(a); } catch (e) { say(e.message); }
}
function hush() { mouth.hush(); jobs = []; job?.abort(); look('spin', { on: false }); }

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
      const name = String(a.name || scene.title || 'Untitled').slice(0, 80), title = name[0].toUpperCase() + name.slice(1); await store.save(title, scene.parts); scene.title = title; $('title').textContent = title; keep(); say(`Saved as ${title}.`); break;
    }
    case 'open_project': { const p = await store.load(String(a.name ?? '')); if (!p) return void say(`I can't find a project called ${a.name}.`); scene.show(p); changed(true); say(`Here's ${scene.title}.`); break; }
    case 'export': await printOut(); break;
    case 'remember': await store.remember(a.text ?? ''); break;
    case 'routine': await store.routine(normalize(String(a.name ?? '')), (Array.isArray(a.steps) ? a.steps : []).slice(0, 12).map((s) => String(s).slice(0, 300))); break;
    case 'builder': if (!inClaude) return void say('Claude isn’t connected to this page.'); here.set('builder', a.name); say(a.name === 'opus' ? 'Opus will do the designing.' : 'Sonnet will do the designing.'); break;
    case 'mute': mute(a.on); break;
    case 'sleep': awakeUntil = 0; break;
    case 'stop': hush(); break;
    default: return `there is no action called ${a.do}`;
  }
}
async function printOut() {
  if (!scene.parts.length) throw new Error('There’s nothing on the bench to export.');
  await ready(); const files = await saving; if (!files) throw new Error('This page can’t save files here.');
  try { await files.save({ filename: `${slug(scene.title) || 'model'}.stl`, data: new Blob([printFile()]) }); say('Saved a 3D print file. It’s in your downloads.'); } catch (e) {
    if (e?.code !== 'declined') throw new Error('The 3D print file didn’t save. Try again.');
  }
}
function mute(on) { mouth.mute(on); $('mute').setAttribute('aria-pressed', on); $('mute').textContent = on ? 'Muted' : 'Mute'; }

// ---------- thinking ----------
async function work() { // one request at a time
  while (!job && jobs.length) {
    const next = jobs.shift(), mine = (job = new AbortController()); rest();
    try { await (Array.isArray(next) ? perform(next) : think(next, mine.signal)); if (mine.signal.aborted) say('Stopped.'); } catch (e) { if (!(e instanceof Trouble)) console.error(e); say(e instanceof Trouble ? e.message : 'Something went wrong with that. Try saying it another way.'); }
    job = null; stayAwake(); rest();
  }
}
function context(text) {
  const { memory, routines } = store.about, listed = (xs) => [...xs].join(', ') || 'none';
  return `What you remember about the user:\n${memory.slice(-40).map((m) => `- ${m}`).join('\n') || '- nothing yet'}\nRoutines: ${listed(Object.keys(routines))}\nSaved projects: ${listed(store.names.values())}\nOn the bench now: ${JSON.stringify({ title: scene.title, parts: scene.parts })}\n\nThe user says: ${text}`;
}
async function think(text, signal) {
  if (!inClaude) return manage(text, signal);
  await store.ready(); scene.checkpoint(); partErrors = {}; let design = isDesign(text), repairs = 0, by; const said = [], turns = [{ role: 'user', content: context(text) }], sample = await sampling, names = await models;
  for (let turn = 0; turn < MOST_TURNS && !signal.aborted; turn++) {
    const reply = [], results = []; let built = false, handOver = false; const slow = setTimeout(() => say('Give me a moment to work that out.'), PATIENCE);
    try {
      for await (const a of ask(sample, { messages: [...history.slice(-12), ...turns], design, builder: here.get('builder', 'opus'), names, signal })) {
        if (signal.aborted) return; clearTimeout(slow);
        if (a.do === 'by') { by = a.who ? `${design ? 'Designed' : 'Answered'} by ${a.who[0].toUpperCase()}${a.who.slice(1)}` : names.opus ? 'Another Claude model answered' : ''; continue; }
        if (a.do === 'design' && !design) { design = handOver = true; break; } // the quick model says this needs the strong one
        reply.push(JSON.stringify(a)); if (a.do === 'say' && typeof a.text === 'string') said.push(a.text); built ||= a.do === 'part';
        try { const got = await act(a, true); if (got) results.push(got); } catch (e) { results.push(`${a.do} failed: ${e.message}`); }
      }
    } finally { clearTimeout(slow); }
    if (handOver) continue;
    if (built) {
      for (let i = 0; i < 600 && unbuilt.size && !signal.aborted; i++) await sleep(50); unbuilt.clear(); // 30 seconds at most
      if (Object.keys(partErrors).length && repairs++ < 2) { results.push(`These parts could not be built. Send each one again, corrected, with no other text: ${JSON.stringify(partErrors)}`); partErrors = {}; }
    }
    if (!results.length) break;
    turns.push({ role: 'assistant', content: reply.join('\n') || '{}' }, { role: 'user', content: results.join('\n') });
  }
  if (signal.aborted) return;
  history = [...history, { role: 'user', content: text }, { role: 'assistant', content: JSON.stringify({ do: 'say', text: said.join(' ').slice(0, 500) || 'Done.' }) }].slice(-12); if (by) showHeard($('heard').firstChild?.textContent || text, by);
  const broken = scene.parts.filter((p) => partErrors[p.id]).map((p) => p.name); if (broken.length) say(`I couldn't make ${broken.slice(0, 3).join(' or ')} work. Try describing it differently.`);
}

// ---------- without Claude ----------
/** A single shape, or a ready-made design. For anything else, help with asking Claude in another tab. */
async function manage(text, signal) {
  await ready(); const one = simple(text, Math.max(0, ...[...bench.values()].map((i) => i.info.max[2])), scene.parts.map((p) => p.name));
  if (one) { scene.checkpoint(); say(one.says); if (!one.add) await act({ do: 'new', title: one.title }); await act({ do: 'part', ...one.part }); return; }
  const saved = await store.named(text); if (saved) return void await act({ do: 'open_project', name: saved });
  const d = await readyMade(text); if (!d) { say('That one needs Claude. Take my question over, and bring back its answer.'); borrow(text); return; }
  scene.checkpoint(); say(d.says); await act({ do: 'new', title: d.title }); for (const p of d.parts) { if (signal.aborted) return; await act({ do: 'part', ...p }); await sleep(90); }
}
function borrow(text) {
  const note = (words) => { $('borrow-note').textContent = words; }; $('borrow-answer').value = ''; $('borrow').hidden = false; $('empty').hidden = true; $('borrow-ask').textContent = 'Copy my question';
  note('I can’t design new things on this page by myself. Claude can, and a free account will do.');
  $('borrow-ask').onclick = async () => { try { await navigator.clipboard.writeText(`${PROMPT}\n\n${context(text)}`); $('borrow-ask').textContent = 'Copied'; note('Now paste it into Claude, and copy its whole answer.'); } catch { note('This browser won’t let me copy. Allow the clipboard for this page, then try again.'); } };
  $('borrow-build').onclick = async () => {
    const got = new Actions().feed(`${$('borrow-answer').value}\n`); if (!got.length) return note('I can’t find a design in that. Paste Claude’s whole answer, from the first { to the last }.');
    closeBorrow(); partErrors = {}; unbuilt.clear(); scene.checkpoint(); for (const a of got) try { await act(a, true); } catch (e) { say(e.message); }
    for (let i = 0; i < 600 && unbuilt.size; i++) await sleep(50); const broken = scene.parts.filter((p) => partErrors[p.id]).map((p) => p.name); if (broken.length) say(`I couldn’t make ${broken.slice(0, 3).join(' or ')} work. Ask Claude to send ${broken.length > 1 ? 'those parts' : 'that part'} again.`);
  };
}
function closeBorrow() { $('borrow').hidden = true; list(); }
$('borrow-close').onclick = closeBorrow;

// ---------- listening on and off ----------
const WHY = {
  not_granted: `The microphone is blocked for this page. Allow it in ${inClaude ? 'the page’s Permissions menu or in Chrome’s settings' : 'your browser, from the icon beside the page’s address'}. A school laptop may not let you. You can type instead.`, unavailable: `Talking isn’t available ${inClaude ? 'on this account or ' : ''}in this browser. You can type instead.`,
  rate_limited: 'The microphone is busy. Close other tabs that are listening, then try again.', upstream_error: 'I lost the microphone. Click the dial to try again.', hidden: 'I stopped listening when you left this page. Click the dial to carry on.', time_limit: 'I’ve been listening for an hour. Click the dial to carry on.',
};
ears.on.words = (text, margin) => heard(text, margin).catch(console.error).then(rest);
ears.on.state = (state, reason) => { if (state === 'listening') stayAwake(); if (WHY[reason]) $('reply').textContent = WHY[reason]; rest(); };
ui.bands = () => ears.bands();
ears.on.level = (v, talking) => { ui.level = Math.max(ui.level, talking ? v : v * 0.25); };
ears.found.then(() => { ui.mode = ''; rest(); });

function toggle() { // called straight from a click or key press, which the browser needs for the microphone
  if (enrolling) return;
  if (!ears.available) { $('reply').textContent = inClaude ? 'I can’t listen here yet. Talking needs Chrome on a computer, and can take a few seconds to connect. You can type instead.' : 'I can’t listen in this browser. Talking needs Chrome on a computer. You can type instead.'; $('words').focus(); return; }
  if (ears.listening) { if (performance.now() < awakeUntil) ears.stop(); else { stayAwake(); rest(); } return; }
  if (!ears.enrolled && !here.get('anyone')) { voicePanel(); return; }
  mouth.hush(); $('reply').textContent = ''; ears.start().catch((e) => { console.warn(e); if (!['stopped', 'dismissed'].includes(e?.code)) $('reply').textContent = e?.code ? WHY[e.code] || WHY.upstream_error : microphoneTrouble(e); });
}
const microphoneTrouble = (e) => (e?.name === 'NotAllowedError' ? WHY.not_granted : e?.name === 'NotFoundError' ? 'I can’t find a microphone on this computer.' : 'The voice check didn’t start, so I’m not listening. Reload the page to try again, or let anyone talk under “My voice”.');

// ---------- learning your voice ----------
/** choices: [words, what it does], the main one first. */
function panel({ title, phrase, note: small = '', choices = [], bar = null }) {
  $('enroll').hidden = false; $('empty').hidden = true; $('enroll-title').textContent = title; $('phrase').textContent = phrase; $('enroll-note').textContent = small; $('enroll-bar').hidden = bar === null; $('enroll-bar').value = bar ?? 0;
  $('enroll-choices').replaceChildren(...choices.map(([words, job], i) => { const b = document.createElement('button'); b.textContent = words; b.className = i ? 'quiet' : ''; b.onclick = job; return b; }));
}
function closePanel() { ears.giveUp?.(); $('enroll').hidden = true; list(); }
function voicePanel(small) {
  if (!ears.available) { panel({ title: 'Your voice', phrase: 'I can’t listen here. You can type instead.', note: `Talking needs ${inClaude ? 'this page open in Claude, in ' : ''}Chrome on a computer.` }); return; }
  const setAnyone = (on) => { here.set('anyone', on || null); ears.stop(); }, n = ears.others.length, them = n > 1 ? `${n} other voices` : 'the other voice';
  if (!ears.enrolled) { panel({ title: 'Teach Jarvis your voice', phrase: 'Read 12 short lines, and I’ll ignore everyone else.', note: small || `It takes about a minute. Read them where you’ll use me, at your normal distance. Your voiceprint stays in this browser. While I’m listening, sound goes to ${inClaude ? 'Claude’s dictation' : 'the company that makes your browser (Google, for Chrome)'}, which turns it into words.`, choices: [['Start reading', () => learnVoice()], ['Let anyone talk', () => { setAnyone(true); closePanel(); toggle(); }]] }); return; }
  panel({
    title: 'Your voice', phrase: ears.checks ? 'I only answer to you.' : 'Right now, anyone can talk to me.',
    note: small || (n ? `I also know ${them}, so I can tell you apart.` : 'If I ignore you, or someone else gets past me, choose it below.'),
    choices: [...(ears.checks ? [] : [['Only answer to me', () => { setAnyone(false); voicePanel(); }]]), ['Teach me again', () => learnVoice()], ...(ears.checks ? [['Someone gets past', getsPast], ['You ignore me', ignoresMe], ['Let anyone talk', () => { setAnyone(true); voicePanel(); }]] : []), ...(n ? [[`Forget ${them}`, () => { ears.forgetOthers(); voicePanel(); }]] : []), ['Forget my voice', () => { ears.forget(); voicePanel('Your voiceprint is deleted. To set it up again, read the 12 lines.'); }]],
  });
}
const stricter = (by) => { ears.strict = Math.round((ears.strict + by) * 2) / 2; voicePanel(by > 0 ? 'I’m stricter now. Have them try again.' : 'I’m less strict now. Try again.'); };
function getsPast() {
  const more = ears.strict < 1.5; panel({ title: 'Someone gets past', phrase: more ? 'I can be stricter.' : 'I’m as strict as I can be.', note: `${more ? 'You don’t need them for this. I may ignore you a little more often, mostly when you’re far away or say a single word. ' : ''}I can also learn their voice, if they read the 12 lines. Ask them first. Their voiceprint stays in this browser too.`, choices: [...(more ? [['Be stricter', () => stricter(0.5)]] : []), ['Learn their voice', () => learnVoice(true)], ['Back', () => voicePanel()]] });
}
function ignoresMe() {
  const less = ears.strict > -1; panel({ title: 'You ignore me', phrase: 'Teach me again where you use me.', note: `This helps most if you’ve moved, or changed your microphone.${less ? ' I can also be less strict, but then someone else may get past me.' : ''}`, choices: [['Teach me again', () => learnVoice()], ...(less ? [['Be less strict', () => stricter(-0.5)]] : []), ['Back', () => voicePanel()]] });
}
/** other: it's someone to keep out who reads the lines. */
async function learnVoice(other = false) {
  ears.stop(); mouth.hush(); here.set('resume', Date.now()); panel({ title: 'One moment', phrase: 'Waiting for the microphone' }); // Claude reloads the page when you allow it; see the end of this file
  ears.on.loading = (got, total) => { if (enrolling) return; panel({ title: 'One moment', phrase: 'Getting the voice check ready', note: `${Math.round(got / 1e6)} of ${Math.round(total / 1e6)} MB. It’s only this slow the first time.`, bar: (12 * got) / total }); };
  try {
    const { kept, same } = await ears.enroll((i, small) => { enrolling = true; ui.progress = i / PHRASES.length; rest(); panel({ title: other ? 'Have them read this aloud' : 'Read this aloud', phrase: PHRASES[i], note: small, bar: i }); }, other), lost = kept ? '' : 'This browser won’t let me keep the voiceprint, so I’ll have to learn it again next time.', listen = ['Start listening', () => { closePanel(); toggle(); }];
    enrolling = false;
    if (same) voicePanel('That sounded just like you, so I didn’t save it. The other person has to read all 12 lines, with nobody else talking.');
    else if (other) panel({ title: 'Got it', phrase: 'I’ll ignore them from now on.', note: lost, choices: [listen, ['Keep someone else out', () => learnVoice(true)]] });
    else { here.set('anyone', null); panel({ title: 'Got it', phrase: 'I’ll only answer to you.', note: lost, choices: [listen] }); }
  } catch (e) { if (e?.name !== 'AbortError') { console.warn(e); await sleep(e?.name === 'NotAllowedError' ? 1500 : 0); voicePanel(microphoneTrouble(e)); } if (e?.name === 'NotAllowedError') { enrolling = false; rest(); return; } } // perhaps the reload is still to come
  here.set('resume', null); enrolling = false; rest();
}

// ---------- help ----------
const HELP = { 'Move around': ['Blow it up', 'Put it back together', 'Zoom in', 'Zoom out', 'Spin it slowly', 'Show me the top', 'Show everything'], 'Look inside': ['X-ray', 'Make it solid', 'Cut it in half', 'Close the cut', 'Show me the measurements', 'Hide the measurements'], 'Your work': ['Undo', 'Start over', 'Save this', 'Export it as an STL', 'Stop'] };
async function help() {
  const section = (name, items, make) => { const d = document.createElement('div'), h = document.createElement('h3'), ul = document.createElement('ul'); h.textContent = name; ul.append(...items.map((t) => { const li = document.createElement('li'), b = document.createElement('button'); b.textContent = t; b.onclick = () => { $('help').hidden = true; command(make(t)); }; li.append(b); return li; })); d.append(h, ul); return d; };
  const build = inClaude ? ['Build me a drone with four motors', 'Make the base wider', 'Add six bolts around the edge'] : (await designs()).map((d) => d.title);
  const draw = () => $('help-list').replaceChildren(section('Build', build, (t) => (inClaude ? t : `Build me a ${t.toLowerCase()}`)), ...Object.entries(HELP).map(([n, xs]) => section(n, xs, (t) => t)), section('Saved projects', [...store.names.values(), 'Sample gearbox'], (t) => (t === 'Sample gearbox' ? 'Open the sample project' : `Open the ${t} project`)));
  draw(); $('help').hidden = false; $('help-close').focus(); await store.ready(); draw();
}

// ---------- clicks and keys ----------
$('type').onsubmit = (e) => { e.preventDefault(); const text = $('words').value.trim(); $('words').value = ''; if (text) { mouth.hush(); command(text.slice(0, 2000)).then(rest); } };
$('empty').onclick = (e) => { if (e.target.dataset.say) command(e.target.dataset.say).then(rest); };
$('talk-button').onclick = toggle; $('show-voice').onclick = () => voicePanel(); $('enroll-close').onclick = closePanel; $('show-help').onclick = help; $('help-close').onclick = () => { $('help').hidden = true; };
$('mute').onclick = () => mute(!mouth.muted); $('whole-screen').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { $('reply').textContent = 'Full screen isn’t available here.'; });
addEventListener('keydown', (e) => {
  const busy = e.target.closest?.('input, textarea, button, [role=dialog]');
  if (e.key === 'Escape') { if (!$('help').hidden) $('help').hidden = true; else if (!$('borrow').hidden) closeBorrow(); else if (!$('enroll').hidden) closePanel(); else hush(); } else if (e.key === '/' && !busy) { e.preventDefault(); $('words').focus(); } else if (e.key === ' ' && !busy && !e.repeat) { e.preventDefault(); toggle(); }
});

// ---------- start ----------
function welcome(on) { ui.welcome = on; $('tries').hidden = !on; $('ideas').hidden = on; } // the first visit starts with a model to play with
async function start(before) {
  const last = before?.parts ? before : here.get('bench'); mute(mouth.muted); welcome(!here.get('met') && !last?.parts?.length);
  scene.show(last?.parts ? last : ui.welcome ? await (await fetch(new URL('./sample.json', import.meta.url))).json() : { title: '', parts: [] }); load(scene, true); if (ui.welcome) look('spin', { on: true, speed: 0.3 });
  setInterval(rest, 1000); rest();
  // Claude reloads the page after you allow the microphone
  if (Date.now() - here.get('resume', 0) < 120000) { here.set('resume', null); await ears.found; voicePanel('Press “Start reading” to carry on.'); }
  else if (ears.outdated && !here.get('anyone') && (await ears.found)) voicePanel('I’m now much better at telling people apart, but I have to hear you once more. Read them where you’ll use me, at your normal distance.');
}
if (claude?.hot?.ready) claude.hot.ready(start); else start(claude?.hot?.data);
