// Commands Jarvis understands by itself: instant, and without asking Claude. A port of ../jarvis/grammar.py;
// tests/page.test.mjs runs both on the same sentences, so change them together.
// parse() returns a list of actions (see claude.js for the format), or null when Claude should handle it.
const NUM = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fifteen: 15, twenty: 20, thirty: 30, 'forty five': 45, 'forty-five': 45, sixty: 60, ninety: 90, 'one eighty': 180, 'a hundred and eighty': 180 };
const FILLER = /\b(please|now|okay|ok|hey|um|uh|just|can you|could you|would you|will you|i want you to|i want to|i'd like to|let's|lets|go ahead and|for me|sir)\b/g;
// What "zoom in" really gets heard as: "soon in", "tuning", "doom and", "two men", "tune Ann"... Only used in front of "on".
const ZOOMISH = '(?!turn|tube|tub|sub|sup|sur|zoom out)(?:[zsdtj](?:oo|u)\\w*|two|2|simon|do(?= then))(?: (?:in|an|ann|and|men|then))?';
const IT = '(?:it|this|that|them|everything|all|all of it|the model|the whole thing|the whole model|the assembly|the design)';
const VIEWS = { front: 'front', back: 'back', rear: 'back', left: 'left', 'left side': 'left', right: 'right', 'right side': 'right', side: 'right', top: 'top', above: 'top', bottom: 'bottom', below: 'bottom', underneath: 'bottom', isometric: 'iso', iso: 'iso', corner: 'iso', home: 'iso' };
export const COLORS = { red: '#c9302c', orange: '#e8772e', yellow: '#e9c229', green: '#2f8f4e', blue: '#2a62b8', purple: '#6f42a8', pink: '#dd6f9b', white: '#f2f2ee', black: '#1f2022', gray: '#84898d', grey: '#84898d', silver: '#c9ced2', gold: '#e0b13c', brown: '#7a5132' };
const longest = (o) => Object.keys(o).sort((a, b) => b.length - a.length);

/** How alike two texts are, from 0 to 1: twice the matching letters over all the letters (Python's difflib). */
export function alike(a, b) {
  const total = a.length + b.length; if (!total) return 1;
  const count = (a1, a2, b1, b2) => {
    let best = 0, x = a1, y = b1, row = {};
    for (let i = a1; i < a2; i++) { const next = {}; for (let j = b1; j < b2; j++) if (a[i] === b[j]) { const k = (next[j] = (row[j - 1] || 0) + 1); if (k > best) { best = k; x = i - k + 1; y = j - k + 1; } } row = next; }
    return best && best + count(a1, x, b1, y) + count(x + best, a2, y + best, b2);
  };
  return (2 * count(0, a.length, 0, b.length)) / total;
}

export function normalize(text) {
  let t = text.toLowerCase().replaceAll('’', "'").replace(/[^\p{L}\p{N}_\s'\-.]/gu, ' ').replace(/\.(?!\d)/g, ' ');
  t = t.replace(/\b(?:blew|blowed|blowing) (it|this|that|up)\b/g, 'blow $1'); // common mishearings
  t = t.replace(/\b(?:zooming|zoomin|zumin|zuman|suman|sumin|sumanon|doom in|tomb in|zoom it)(?: in)?(?: on)?(?= (?:on |the ))/g, 'zoom in').replaceAll('zoom in the ', 'zoom in on the ');
  return t.replace(/\s+/g, ' ').trim().replace(new RegExp(`^${ZOOMISH} (?:on|out)(?: the)? (?=\\w)`), 'zoom in on the ');
}

/** The rest of the sentence, if it starts with a word that sounds like "Jarvis" and then a command we know. */
export function misheardWake(text, scene) {
  const [first, ...more] = normalize(text).split(' '), rest = more.join(' ');
  return rest && alike(first, 'jarvis') >= 0.4 && parse(rest, scene)?.length ? rest : null;
}

/** [was "Jarvis" said?, the rest of the sentence]. Forgives mishearings such as "Jervis" or "Jarvus". */
export function wake(text, word = 'jarvis') {
  const trim = (s) => s.replace(/^[ ,.!?]+|[ ,.!?]+$/g, '');
  for (const [i, w] of normalize(text).split(' ').slice(0, 3).entries()) {
    if (w.replace(/['s]+$/, '') === word || alike(w, word) >= 0.72) { const at = text.toLowerCase().indexOf(w), end = at + w.length; return [true, trim((i ? text.slice(0, at) : '') + text.slice(end))]; }
  }
  return [false, text.trim()];
}

const stem = (w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
const words = (s) => s.toLowerCase().split(/[\s\-_]+/).filter((w) => w && !['the', 'a', 'an', 'my', 'all', 'of', 'part', 'parts', 'every'].includes(w)).map(stem);

/** Ids of the parts a phrase refers to: "wheels" finds wheel-1 to wheel-4, "crank shaft" finds the crankshaft. */
export function findParts(phrase, parts) {
  const want = words(phrase); if (!want.length || !parts.length) return [];
  const scored = parts.map((p) => {
    let best = 0;
    for (const label of [p.name || '', p.id, p.group || '']) {
      const have = words(label).filter((w) => !/^\d+$/.test(w) || want.includes(w)); if (!have.length) continue;
      const hits = want.filter((w) => Math.max(...have.map((h) => alike(w, h))) >= 0.8).length;
      best = Math.max(best, (hits / want.length) * (0.8 + 0.2 * Math.min(1, want.length / have.length)), 0.95 * alike(want.join(''), have.join('')));
    }
    return [best, p.id];
  }), top = Math.max(...scored.map((s) => s[0]));
  return top >= 0.66 ? scored.filter((s) => s[0] >= top - 0.02).map((s) => s[1]) : [];
}

function number(s) {
  const m = s.match(/\d+(?:\.\d+)?/); if (m) return Number(m[0]);
  const k = longest(NUM).find((w) => new RegExp(`\\b${w}\\b`).test(s)); return k ? NUM[k] : null;
}

const made = new Map();
const full = (pattern, t) => { if (!made.has(pattern)) made.set(pattern, new RegExp(`^(?:${pattern})$`)); return t.match(made.get(pattern)); };
const view = (cmd, options) => ({ do: 'view', cmd, ...options });

function clause(t, { parts }) {
  /** An action on named parts; null (ask Claude) if there's no such part. */
  const target = (name, make) => { const ids = findParts(name, parts); return ids.length ? make(ids) : null; };
  let m;

  if (full("stop|halt|freeze|cancel|cancel that|never ?mind|quiet|be quiet|shut up|enough|stop it|stop that|stop talking|abort", t)) return { do: 'stop' };
  if (full("go to sleep|sleep|stop listening|that's all|that will be all|that'll be all|goodbye|good night|dismissed", t)) return { do: 'sleep' };
  if ((m = full('(mute|unmute)(?: yourself| the voice)?|turn (?:your|the) voice (off|on)', t))) return { do: 'mute', on: m[1] === 'mute' || m[2] === 'off' };
  if ((m = full('(?:use|switch to|build with|design with) (opus|sonnet)(?: (?:for|to) .*)?', t))) return { do: 'builder', name: m[1] };

  // Exploded view
  const boom = '(?:blow(?: (?:it|this|that|them|everything))? up|explode|expand|take apart|pull apart|spread out|break apart|separate)';
  m = full(`${boom}(?: ${IT})?(?: (?:up|out|apart))?(?: to expand(?: ${IT})?)?( more| further| a bit| a little| slightly| halfway| less| all the way)?`, t)
    || full(`(?:blow|take|pull|break|spread) ${IT} (?:up|apart|out)(?: to expand(?: ${IT})?| and expand(?: ${IT})?)?( more| further| a bit| a little| slightly| halfway| less| all the way)?`, t)
    || full('(?:show(?: me)? )?(?:an |the )?exploded view()', t);
  if (m) {
    const how = (m[1] || '').trim();
    if (how === 'more' || how === 'further') return view('explode', { by: 0.5 });
    if (how === 'less') return view('explode', { by: -0.4 });
    return view('explode', { amount: { halfway: 0.5, 'a bit': 0.4, 'a little': 0.4, slightly: 0.4, 'all the way': 1.5 }[how] ?? 1 });
  }
  m = full('(?:blow up|explode|expand|take apart|pull apart) (?:the )?(.+)', t) || full('blow (?:the )?(.+) up', t);
  if (m) return target(m[1], (ids) => (ids.length > 1 ? view('explode', { amount: 1, ids }) : view('focus', { ids, isolate: true })));
  if (full(`(?:put (?:${IT} )?(?:back )?together(?: again)?|put ${IT} back(?: together)?|collapse(?: ${IT})?|assemble(?: ${IT})?|reassemble(?: ${IT})?|close ${IT}(?: up| back up)?|un ?explode(?: ${IT})?|bring ${IT} (?:back )?together)`, t)) return view('explode', { amount: 0 });

  // Camera
  const amount = (far, bit, usual) => (t.includes('lot') ? far : t.includes('bit') || t.includes('little') ? bit : usual);
  if (full('(?:zoom out|further away|farther away|back up|pull back|move back)( a bit| a little| more| a lot| further)?', t)) return view('zoom', { factor: amount(2.2, 1.2, 1.5) });
  if (full(`(?:zoom in|closer|get closer|move closer|come closer|magnify|enlarge)(?: on)?(?: ${IT})?( a bit| a little| more| a lot| closer| further)?`, t)) return view('zoom', { factor: amount(0.45, 0.83, 0.67) });
  if (full(`(?:zoom to fit|fit(?: ${IT})?(?: (?:to|on) (?:the )?screen)?|reset(?: the)? (?:view|camera)|show (?:me )?everything|show all|show me the whole thing|center ${IT}|unhide everything|unhide all)`, t)) return view('reset');
  m = full(`(?:show me |look at |view |go to |from |see |give me |switch to )?(?:${IT} )?(?:from )?(?:the )?(${longest(VIEWS).join('|')})(?: view| of it)?`, t);
  if (m && !['left', 'right', 'back'].includes(t)) return view('look', { side: VIEWS[m[1]] });
  m = full(`(?:rotate|turn|spin|orbit|tilt)(?: ${IT})?(?: to)?(?: the)? (left|right|up|down)(?: by)?(.*)`, t);
  if (m) return view('rotate', { dir: m[1], degrees: number(m[2]) || (m[2].includes('bit') || m[2].includes('little') ? 15 : 45) });
  if (full(`(?:turn|flip|spin|rotate) ${IT} (?:around|over)`, t) && !t.startsWith('spin')) return view('rotate', { dir: t.includes('over') ? 'down' : 'left', degrees: 180 });
  if (full(`stop (?:spinning|rotating|turning)(?: ${IT})?`, t)) return view('spin', { on: false });
  if (full(`(?:keep )?(?:spin|spinning|rotate|rotating)(?: ${IT})?(?: around)?( slowly| fast| faster| slower)?`, t)) return view('spin', { on: true, speed: t.includes('fast') ? 2.2 : t.includes('slow') ? 0.5 : 1 });
  // What's visible
  if (full(`(?:x ?-?ray|see through|x ?-?ray (?:view|vision|mode)|(?:make|turn) ${IT} (?:transparent|see through|see-through|clear)|show (?:me )?(?:the )?(?:inside|insides)|look inside)`, t)) return view('xray', { on: true });
  if ((m = full('make (?:the )?(.+?) (?:transparent|see through|see-through|clear)', t))) return target(m[1], (ids) => view('xray', { on: true, ids }));
  if (full(`(?:make ${IT} solid(?: again)?|solid(?: view)?|(?:turn off|stop|no|exit) x ?-?ray.*)`, t)) return view('xray', { on: false });
  if (full(`(?:cut|slice|section|split) ${IT} (?:in half|open|down the middle|in two)|(?:show (?:me )?(?:a |the )?)?(?:cross|section|cross-section|cutaway)(?: section)?(?: view)?|cut ?away`, t)) return view('section', { axis: 'y' });
  if ((m = full(`(?:cut|slice|section|split) ${IT} (?:along|across|through|on) (?:the )?([xyz])(?: axis)?`, t))) return view('section', { axis: m[1] });
  if (full(`(?:close (?:the )?(?:cut|section)|remove (?:the )?(?:cut|section)|(?:un ?cut|un ?section) ?(?:${IT})?|(?:turn off|stop|exit) (?:the )?(?:section|cross section|cross-section|cutaway)(?: view)?)`, t)) return view('section', { axis: null });
  if ((m = full('(show|hide|turn on|turn off|display|remove)(?: me)?(?: the| all the| all)? (measurements?|dimensions?|sizes?|labels?|names?|edges|lines)', t)))
    return view('md'.includes(m[2][0]) || m[2].startsWith('size') ? 'dims' : m[2] === 'edges' || m[2] === 'lines' ? 'edges' : 'labels', { on: ['show', 'turn on', 'display'].includes(m[1]) });
  if ((m = full('(?:show(?: me)? only|only show(?: me)?|isolate) (?:the )?(.+)', t))) return target(m[1], (ids) => view('focus', { ids, isolate: true }));
  if ((m = full('hide (?:the )?(.+)', t))) return target(m[1], (ids) => view('visible', { ids, on: false }));
  if ((m = full('(?:unhide|show|bring back) (?:the )?(.+)', t))) return target(m[1], (ids) => view('visible', { ids, on: true }));

  // Changes to the project
  if (full(`(?:undo(?: ${IT}| the last (?:one|thing|step))?|go back(?: one)?(?: step)?|take that back)`, t)) return { do: 'undo' };
  if (full(`redo(?: ${IT})?`, t)) return { do: 'redo' };
  if (full('(?:start over|clear (?:the )?(?:bench|table|screen|workbench|everything|it)|new (?:project|model|design)|start (?:a )?new (?:project|model|design)|clean slate)', t)) return { do: 'new', title: '' };
  if ((m = full(`save(?: ${IT}| this project| the project| my work)?(?: (?:as|under|and call it)(?: the)? (.+))?`, t))) return { do: 'save', name: m[1] || '' };
  if ((m = full('(?:open|load|bring up|pull up)(?: (?:the|my))? (?:project(?: called)? (.+)|(.+) project)', t))) return { do: 'open_project', name: m[1] || m[2] };
  if (full(`(?:export|print|3d print|save)(?: ${IT})?(?: (?:as|for|to|an?))*(?: (?:stl|3d print(?:ing|er)?|print file|stl file|a 3d print file))|export(?: ${IT})?|make (?:me )?(?:an? )?(?:stl|3d print)(?: file)?`, t)) return { do: 'export' };
  if ((m = full(`(?:make|paint|color|turn) (?:the )?(.+?) (${Object.keys(COLORS).join('|')})`, t))) { const ids = full(IT, m[1]) ? parts.map((p) => p.id) : findParts(m[1], parts); return ids.length ? { do: 'recolor', ids, color: COLORS[m[2]] } : null; }
  if ((m = full('(?:remove|delete|get rid of|take off|take away) (?:the )?(.+)', t))) return target(m[1], (ids) => ({ do: 'remove', ids }));
  // Last, because "show me the ..." could be almost anything
  if ((m = full('(?:zoom(?: in)?(?: closer)? (?:on|onto|to|into|at)|zoom in|focus(?: in)? on|look (?:closer )?at|go to|move to|center on|closer look at|get closer to|find|highlight|enlarge|show me) (?:the |my )?(.+)', t))) return target(m[1], (ids) => view('focus', { ids }));
  return null;
}

export function parse(text, scene) {
  const t = normalize(text).replace(FILLER, ' ').replace(/\s+/g, ' ').replace(/^[ \-']+|[ \-']+$/g, ''); if (!t) return [];
  const whole = clause(t, scene); if (whole) return [whole];
  const pieces = t.split(/\b(?:and then|then|and)\b/).map((p) => p.trim()).filter(Boolean); if (pieces.length < 2) return null;
  const actions = pieces.map((p) => clause(p, scene)); return actions.every(Boolean) ? actions : null;
}
