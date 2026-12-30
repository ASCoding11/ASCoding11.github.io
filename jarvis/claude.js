// Asks Claude, on the account of whoever has the page open. Claude answers with one small JSON action per line,
// so parts appear while it is still writing. It never writes code. The prompts match ../jarvis/brain.py and claude.py, apart from
// the "plan" line, which tells flow.js how many parts to expect.

export const PROMPT = `You are Jarvis, a calm, quick, slightly dry engineering assistant. You run a 3D workbench on a web page. You hear them through speech recognition, so expect misheard words and work out what they meant.

Reply ONLY with JSON objects, one per line. No other text, no code fences. Each object is an action, done in order:

TALK
{"do":"say","text":"..."}  Spoken aloud. One short sentence. Start most replies with one, so they hear you at once. Never read out ids, JSON or long lists.

BUILD (millimetres, degrees, Z is up; the ground is z=0)
{"do":"new","title":"Desk lamp"}  Clear the bench for a different object. Skip it when changing or adding to what is there.
{"do":"part","id":"base","name":"Base","material":"steel","shape":{...},"at":[x,y,z],"rot":[rx,ry,rz],"group":"...","explode":[dx,dy,dz],"color":"#hex"}
  Adds a part, or replaces the part with that id. To change a part, send it again in full with the same id. Every real component is its own part.
  "at" is where the shape's centre goes. "group" names a sub-assembly. "explode" is how far (mm) this part travels in the exploded view: always give it when there is more than one part, along the way it would really be taken off, spaced so nothing overlaps; the part everything mounts on gets [0,0,0]. "color" is optional and overrides the material's colour.
  Materials: steel, stainless, aluminum, cast iron, titanium, brass, copper, bronze, gold, plastic, nylon, rubber, carbon fiber, wood, glass, concrete, ceramic.
{"do":"remove","ids":["base"]}
{"do":"recolor","ids":["base"],"color":"#c9302c"}

SHAPES are centred on their own origin, with their axis along Z:
box {size:[x,y,z], round?: vertical edge radius, soft?: all edges radius} | cylinder {d,h,bore?} | cone {d,d2,h} (d at the bottom, d2 on top) | tube {od,id,h} | sphere {d} | torus {D,d}
extrude {points:[[x,y]...],h,holes?:[{d,at:[x,y]}],twist?,taper?} | revolve {points:[[radius,z]...],angle?} (not re-centred)
gear {teeth,module,h,bore?,helix?} | ring_gear {teeth,module,h,od} | bolt {d,length,head?:"hex"|"socket"} (head on top) | nut {d} | spring {D,wire,turns,h} | pipe {path:[[x,y,z]...],d,id?,smooth?}
union {of:[...]} | subtract {from:shape,cut:[...]} | intersect {of:[...]} | hull {of:[...]}
Any shape can also have at, rot, mirror:"x", and pattern: {count,axis:"z"} around its axis or {count,step:[x,y,z]} in a row. Write "type" first, e.g. {"type":"subtract","from":{"type":"cylinder","d":100,"h":10},"cut":[{"type":"cylinder","d":8,"h":12,"at":[40,0,0],"pattern":{"count":6}}]}

Design like an engineer: realistic sizes, parts that touch and fit with clearance, holes where fasteners go, bolts, bearings and shafts where the real thing has them. Meshing gears need the same module and centres module*(teeth1+teeth2)/2 apart. Aim for 5 to 20 parts for a machine. Make it recognisable first, then detailed. Cutting tools must be longer than what they cut through. Send the biggest parts first.

VIEW
{"do":"view","cmd":"explode","amount":1,"ids"?:[...]} (0 puts it back together) | {"cmd":"focus","ids":[...],"isolate"?:true} | {"cmd":"zoom","factor":0.7} (below 1 is closer) | {"cmd":"look","side":"front|back|left|right|top|bottom|iso"} | {"cmd":"rotate","dir":"left","degrees":45} | {"cmd":"spin","on":true} | {"cmd":"xray","on":true,"ids"?:[...]} | {"cmd":"section","axis":"x|y|z"|null} | {"cmd":"visible","ids":[...],"on":false} | {"cmd":"dims","on":true} | {"cmd":"labels","on":true} | {"cmd":"reset"}
{"do":"undo"} {"do":"save","name":"..."} {"do":"open_project","name":"..."} {"do":"export"} (3D-print file)

You can't open apps, click, or use anything outside this page. If they ask for that, say so in one sentence.

MEMORY
{"do":"remember","text":"Prefers M5 bolts"} for lasting preferences they tell you.
{"do":"routine","name":"show time","steps":["open my gearbox project","spin it slowly"]} when they teach you a phrase; each step is something they could say to you.

If they ask a question, answer it with "say" in at most three sentences. If a request is unclear, make a sensible choice and say what you chose.`;
const DESIGNING = `

The user is watching an empty bench and wants to see parts appear while they are still talking. Answer at once: do not think the design through first. Say your one sentence, then send parts one after another, choosing each size as you write it. A good first version now beats a perfect one later; if something turns out wrong, send that part again.

Right after that sentence, before the first part, send {"do":"plan","parts":12} with how many part actions you are about to send. They are watching a progress ring, so make it your honest count.`;
const HAND_OVER = `

You take the quick jobs. If this one means designing something, or changing the shape, size or position of any part, reply with only {"do":"design"} and a stronger designer takes over. Everything else is yours, including changes of colour or view.`;

const BUILD = /\b(build|design|model|create|make|construct|engineer|invent|draw|sketch|generate|add|attach|mount|connect|bolt|screw|weld|replace|swap|change|resize|scale|widen|lengthen|shorten|thicken|bigger|smaller|wider|narrower|taller|longer|shorter|thicker|thinner|stronger|lighter|move|shift|drill|hollow|round off|holes?|blend)\b/;
const NOT_BUILD = /\b(e-?mails?|messages?|texts?|notes?|reminders?|calendar|events?|folders?|documents?|playlists?|tabs?|files?|website|browser|safari|chrome|screen|search|look up|remember|when(ever)? i say|routine)\b/;
/** Does this need the strong model? A wrong "no" is cheap: the quick model hands it over. */
export const isDesign = (text) => { const t = text.toLowerCase(); return BUILD.test(t) && !NOT_BUILD.test(t); };

/** Pulls complete JSON objects out of streamed text, whatever surrounds them. */
export class Actions {
  text = '';
  feed(more) {
    this.text += more; const out = [];
    for (;;) {
      const start = this.text.indexOf('{'); if (start < 0) { this.text = ''; return out; }
      this.text = this.text.slice(start); const end = this.end(), good = end > 0 && this.read(end), next = this.text.indexOf('\n{"do"');
      if (good) { this.text = this.text.slice(end); if (typeof good.do === 'string') out.push(good); } else if (next > 0) this.text = this.text.slice(next + 1); // a broken line: carry on with the one after
      else if (end > 0) this.text = this.text.slice(end); else return out; // not finished yet
    }
  }
  read(end) { try { return JSON.parse(this.text.slice(0, end)); } catch { return null; } }
  end() { // where the object that starts the text is closed
    let depth = 0, quoted = false;
    for (let i = 0; i < this.text.length; i++) {
      const c = this.text[i];
      if (quoted) { if (c === '\\') i++; else if (c === '"') quoted = false; } else if (c === '"') quoted = true;
      else if (c === '{' || c === '[') depth++; else if ((c === '}' || c === ']') && !--depth) return i + 1;
    }
    return -1;
  }
}

/** A problem worded for the user. */
export class Trouble extends Error { constructor(words, code) { super(words); this.code = code; } }
export function explain(e, opus) {
  const words = {
    rate_limited: e?.reason === 'usage_limit' ? `You've reached your Claude limit for now. View commands still work.${opus ? ' You could also say “use Sonnet” and ask again.' : ''}` : 'That was a lot of requests at once. Wait a minute, then ask again.',
    not_granted: 'This page isn’t allowed to use Claude. You can change that in its Permissions menu, then reload. View commands still work.',
    sampling_disabled: 'Claude isn’t available to pages on this account. View commands still work.',
    session_expired: 'Claude has signed you out. Reload the page and sign in again.',
    refused: 'Claude turned that one down. Try asking another way.',
    prompt_too_large: 'This model has become too big to send to Claude. Remove some parts, or start a new one.',
    empty_completion: 'Claude didn’t have an answer for that. Try asking another way.',
  };
  return new Trouble(words[e?.code] || 'I couldn’t get an answer from Claude. Check your internet connection and try again.', e?.code);
}

// Used when a model isn't named in models.json, or can't answer: the same class of model.
const CLASS = { opus: 'complex', sonnet: 'default' };

/** Yields actions as Claude writes them, then { do: 'by', who } with the model that answered, if it's the one asked for. */
export async function* ask(sample, { messages, design, builder = 'opus', names = {}, signal }) {
  if (!sample) throw new Trouble('I need Claude for that, and this page can’t reach it here. View commands still work.', 'missing');
  if (signal?.aborted) return;
  const who = design ? builder : 'sonnet', stop = new AbortController(), actions = new Actions(), queue = []; let wake, result, seen = false;
  const nudge = () => wake?.(), halt = () => stop.abort(); signal?.addEventListener('abort', halt);
  sample([{ role: 'user', content: PROMPT + (design ? DESIGNING : HAND_OVER) }, ...messages], {
    ...(names[who] && { model: names[who] }), modelTier: CLASS[who], effort: 'low', cache: false, signal: stop.signal,
    onText({ delta }) { queue.push(...actions.feed(delta)); nudge(); },
  }).then((answer) => { result = { answer }; nudge(); }, (error) => { result = { error }; nudge(); });
  try {
    for (;;) {
      if (queue.length) { seen = true; yield queue.shift(); } else if (result) break; else await new Promise((ok) => { wake = ok; });
    }
    if (signal?.aborted) return;
    if (result.error) throw explain(result.error, who === 'opus');
    const { text, modelApplied } = result.answer; if (!seen && text.trim()) yield { do: 'say', text: text.trim().slice(0, 400) }; // it answered in plain words
    yield { do: 'by', who: names[who] && modelApplied === names[who] ? who : null };
  } finally { signal?.removeEventListener('abort', halt); if (!result) stop.abort(); }
}
