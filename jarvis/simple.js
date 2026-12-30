// Single shapes the page can make without Claude: "a gear with 24 teeth", "a steel box 100 by 50 by 20",
// "add a red ball". Anything it doesn't fully understand is left for Claude.
import { COLORS, normalize } from './grammar.js';

const M = 'steel|stainless|aluminum|aluminium|cast iron|titanium|brass|copper|bronze|gold|plastic|nylon|rubber|carbon fiber|wood|wooden|glass|concrete|ceramic', SAME = { aluminium: 'aluminum', wooden: 'wood' };
const UNIT = { mm: 1, millimeter: 1, millimetre: 1, cm: 10, centimeter: 10, centimetre: 10, m: 1000, meter: 1000, metre: 1000, in: 25.4, inch: 25.4, inche: 25.4, foot: 304.8, feet: 304.8 };
const U = Object.keys(UNIT).sort((a, b) => b.length - a.length).join('|');
const SAYS = { wide: 'w', width: 'w', across: 'w', diameter: 'w', thick: 'h', thickness: 'h', tall: 'h', high: 'h', height: 'h', long: 'l', length: 'l', deep: 'd', depth: 'd', teeth: 'n', tooth: 'n', turn: 'n', turns: 'n' };
const r = (x) => Math.round(x * 100) / 100;
// Each gives [shape, height], from w (across), h (tall), l (long), d (deep), n (teeth or turns). A long thing lies in the way people mean it: a rod stands up.
const MAKE = {
  box: ({ w = 80, l, d, h = 50 }) => [{ type: 'box', size: [w, d ?? l ?? w, h] }, h], cube: ({ w, l, h }) => { const s = w ?? h ?? l ?? 60; return [{ type: 'box', size: [s, s, s] }, s]; },
  plate: ({ w = 120, l, d, h = 8 }) => [{ type: 'box', size: [w, d ?? l ?? w * 0.6, h], round: r(Math.min(6, w / 10)) }, h],
  cylinder: ({ w = 50, h, l }) => [{ type: 'cylinder', d: w, h: h ?? l ?? 80 }, h ?? l ?? 80], rod: ({ w = 12, h, l }) => [{ type: 'cylinder', d: w, h: l ?? h ?? 150 }, l ?? h ?? 150],
  disc: ({ w = 100, h = 10 }) => [{ type: 'cylinder', d: w, h }, h], ball: ({ w, h }) => [{ type: 'sphere', d: w ?? h ?? 60 }, w ?? h ?? 60], cone: ({ w = 60, h, l }) => [{ type: 'cone', d: w, d2: 0, h: h ?? l ?? 80 }, h ?? l ?? 80],
  tube: ({ w = 40, h, l }) => [{ type: 'tube', od: w, id: r(w * 0.8), h: l ?? h ?? 120 }, l ?? h ?? 120], ring: ({ w = 80 }) => [{ type: 'torus', D: r(w * 0.85), d: r(w * 0.15) }, r(w * 0.15)],
  gear: ({ n = 24, w, h = 12 }) => { const teeth = Math.min(200, Math.max(8, Math.round(n))), module = w ? r(w / (teeth + 2)) : 2; return [{ type: 'gear', teeth, module, h, bore: r(Math.max(4, teeth * module * 0.2)) }, h]; },
  bolt: ({ w = 8, l, h }) => [{ type: 'bolt', d: w, length: l ?? h ?? r(w * 5), head: 'hex' }, l ?? h ?? r(w * 5)], nut: ({ w = 8 }) => [{ type: 'nut', d: w }, r(w * 0.8)],
  spring: ({ w = 30, h, l, n = 8 }) => { const tall = h ?? l ?? 80; return [{ type: 'spring', D: w, wire: r(w / 10), turns: Math.min(40, Math.max(2, n)), h: tall }, tall]; },
};
const NAMES = { block: 'box', brick: 'box', sheet: 'plate', shaft: 'rod', bar: 'rod', pole: 'rod', axle: 'rod', pin: 'rod', disk: 'disc', sphere: 'ball', pipe: 'tube', donut: 'ring', torus: 'ring', cog: 'gear', screw: 'bolt', ...Object.fromEntries(Object.keys(MAKE).map((k) => [k, k])) };
const START = /^(?:build|design|make|create|model|draw|sketch|give|show|i want|i need|add|put|place)(?: me| us)?(?: (?:a|an|another|one|some))? /, NOUN = new RegExp(`\\b(${Object.keys(NAMES).join('|')})\\b`);

/** Returns { title, says, add, part } or null. `top` is how high the bench is already stacked, `taken` the part names in use. */
export function simple(text, top = 0, taken = []) {
  let t = normalize(text.replace(/(\d)\s*[x×]\s*(?=\d)/gi, '$1 by ')); const verb = t.match(START); if (!verb) return null; const add = /^(?:add|put|place)/.test(verb[0]); t = t.slice(verb[0].length).replace(/ (?:on top(?: of (?:it|that|this|them|everything))?|to (?:it|that|this))$/, '');
  const noun = t.match(NOUN)?.[1]; if (!noun) return null; t = t.replace(noun, ' ');
  const material = t.match(new RegExp(`\\b(${M})\\b`))?.[1]; if (material) t = t.replace(material, ' '); const color = Object.keys(COLORS).find((c) => new RegExp(`\\b${c}\\b`).test(t)); if (color) t = t.replace(color, ' ');
  const size = {}, three = t.match(new RegExp(`(\\d+(?:\\.\\d+)?) ?(${U})?s? by (\\d+(?:\\.\\d+)?) ?(${U})?s?(?: by (\\d+(?:\\.\\d+)?) ?(${U})?s?)?(?= |$)`));
  if (three) { const u = UNIT[three[6]] ?? UNIT[three[4]] ?? UNIT[three[2]] ?? 1; size.w = three[1] * u; size[three[5] ? 'd' : 'h'] = three[3] * u; if (three[5]) size.h = three[5] * u; t = t.replace(three[0], ' '); }
  t = t.replace(new RegExp(`\\bm?(\\d+(?:\\.\\d+)?) ?(${U})?s? ?(?:in )?(${Object.keys(SAYS).join('|')})?(?= |$)`, 'g'), (_, n, u, what) => { const k = SAYS[what] ?? 'w'; size[k === 'w' && size.w ? 'h' : k] = n * (k === 'n' ? 1 : UNIT[u] ?? 1); return ' '; });
  if (t.replace(/\b(?:with|and|of|that|is|a|an|it|its|out|made|by|color(?:ed)?|project|please|big|small|simple|plain)\b/g, ' ').trim() || Object.values(size).some((v) => !(v > 0 && v <= 5000))) return null; // there's more to it than this can do
  const [shape, tall] = MAKE[NAMES[noun]](size), base = noun[0].toUpperCase() + noun.slice(1); let name = base, i = 2; while (taken.includes(name)) name = `${base} ${i++}`;
  return { title: base, add, says: add ? `Added ${/^[aeiou]/.test(noun) ? 'an' : 'a'} ${noun}.` : `One ${noun}.`, part: { id: name, name, material: SAME[material] ?? material ?? (color ? 'plastic' : 'steel'), ...(color && { color: COLORS[color] }), shape, at: [0, 0, r((add ? top : 0) + tall / 2)], explode: [0, 0, add ? r(tall + 40) : 0] } };
}
