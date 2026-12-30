// Turns rough speech into a clear prompt. The wording it asks Claude to follow is in rules.js, and the owner's copy has their own (mine.rules.js).
import { Trouble, explain } from './claude.js';
import { rules } from './rules.js';

/** "bench" tidies a long request for the 3D bench. */
const BENCH = 'The prompt is for a designer who builds 3D models from simple solids and can see the model that is on the bench. Say what to build or change. Keep every size, count, material, colour and position exactly as said, and the names of parts as heard.';
export const brief = ({ use, ...how } = {}) => rules({ use: use === 'bench' ? BENCH : use, ...how });
/** What to send Claude: a new prompt from speech, or one change to the prompt there is. */
export const request = ({ speech, prompt, change, ...how }) => `${brief(how)}\n\n${change ? `Here is the current prompt. Make only the change asked for and return the whole updated prompt.\n<prompt>\n${prompt}\n</prompt>\n<change>\n${change}\n</change>` : `Rewrite this speech as a prompt:\n<speech>\n${speech}\n</speech>`}`;

export async function write(sample, { names = {}, signal, onText = () => {}, ...what }) {
  if (!sample) throw new Trouble('I need Claude to write a prompt, and this page can’t reach it here.', 'missing');
  let answer; try { answer = await sample(request(what), { ...(names.sonnet && { model: names.sonnet }), modelTier: 'default', cache: false, signal, onText: ({ text }) => { if (text !== 'Thinking...') onText(text); } }); } catch (e) { throw explain(e); }
  const text = answer.text.trim(); if (!text) throw explain({ code: 'empty_completion' }); return { text, cut: !!answer.truncated };
}

const FILL = '(?:(?:a|an|the|another|my|new|good|great|better|nice|clear|quick|short|brief|long|longer|detailed|thorough|full|claude|claude code|code|coding|chat) )*';
const ASK = new RegExp(`^(?:(?:please|ok|okay|hey|now|so|um|uh|can you|could you|would you|will you|i want you to|i want to|i'd like (?:you )?to|i need you to|let's|help me) )*(?:(?:make|write|create|draft|build|generate|give|do|start|prepare) (?:me |us )?|i (?:want|need) )${FILL}prompt\\b`, 'i');
const TURN = /^(?:please )?(?:turn|make|rewrite|change) (?:this|that|the following|what i(?:'m| am) (?:about to )?say(?:ing)?) (?:in)?to (?:a |an )?(?:\w+ )?prompt\b/i;
/** "Make me a prompt for ...": what they said it's about ('' if nothing yet), and what kind. Null if it isn't that. */
export function wanted(text) {
  const t = text.trim().replaceAll('’', "'").replace(/^[\s,.]+/, '').replace(/([a-z]),(?= )/gi, '$1'), m = t.match(ASK) || t.match(TURN) || t.match(/^(?:new )?prompt(?= ?:)/i); if (!m) return null;
  const rest = text.trim().replaceAll('’', "'"), at = rest.toLowerCase().indexOf('prompt') + 6, head = m[0].toLowerCase(); let speech = rest.slice(at).replace(/^[\s:,.\-]+/, ''), use = /\bchat\b/.test(head) ? 'chat' : 'code';
  const who = speech.match(/^(?:for|to give(?: to)?) (claude code|(?:any |a |an ordinary |another )?(?:chat ?bot|chat|chat ?gpt|gemini|claude(?! code)))\b[\s:,.\-]*/i); if (who) { use = /code/i.test(who[1]) ? 'code' : 'chat'; speech = speech.slice(who[0].length); }
  speech = speech.replace(/^(?:that|which|to|for|about|saying|asking(?: it)?(?: to)?)\b[\s:,]*/i, (w) => (/^(?:for|about)/i.test(w) ? w : '')); return { speech: speech.trim(), use, len: /\b(?:detailed|thorough|long|longer|full)\b/.test(head) ? 'full' : 'short' };
}
/** Is this long or muddled enough to be worth tidying before it goes to the designer? */
export const rough = (text) => { const n = text.trim().split(/\s+/).length; return n >= 16 || (n >= 8 && /\b(?:um+|uh+|er+|actually|no wait|wait no|i mean|you know|kind of|sort of|basically|or rather|scratch that)\b/i.test(text)); };
