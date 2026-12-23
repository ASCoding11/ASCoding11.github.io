/*
 * Keeps explicit things off the Marketplace (functions/_market.js): sexual or adult items, services and wording, and
 * strong swearing. isExplicit(text) says whether a title, description, area or offer note breaks that rule.
 *
 * It reads the text the way a person would: capitals, accents, look-alike letters and digits ("s3x"), spaced or dotted
 * out words ("s e x"), stretched ones and starred-out ones ("s*x") all count. Ordinary things that share a word with
 * something rude go in SAFE (plain text) and are taken out before looking, so a "Moby Dick" paperback, "same-sex",
 * "nude heels" or an XXXL hoodie can still be sold.
 *
 * The words are in ROT13, like /namefilter.js, so this file doesn't read as a list of them (each letter moved 13 places:
 * a<->n, b<->o, ...), separated by |. To add one, put its ROT13 form in the right list, and add 1 to RULES so listings
 * that are already posted are looked at again. It only reads words: a rude photo with a clean title has to be reported,
 * or removed by an owner.
 */
// Which version of the lists a listing was last checked against (its `chk` in Firestore).
export const RULES = 1;

const rot = s => s.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97));
// Whole words.
const WORDS = rot('frk|frkk|frkl|frkv|frkkl|frkvre|frkvrfg|frkg|frkgf|frkgvat|frttf|frpxf|frkhny|frkhnyyl|ce0a|ahqrf|ahqvgl|ahqvr|ahqvfg|gbcyrff|phz|' +
  'phzf|phzzvat|phzzrq|gvgf|gvggvrf|gvggl|obbof|obbovrf|qvpxf|pbpx|pbpxf|chffl|chffvrf|zvys|tvys|qvys|nany|nahf|ohggubyr|intvan|intvany|' +
  'intvanf|ihyin|pyvg|pyvgf|pyvgbevf|ynovn|cravf|cravfrf|grfgvpyr|grfgvpyrf|fpebghz|travgnyf|travgnyvn|frzra|fcrez|obare|obaref|ubeal|' +
  'xvaxl|srgvfu|srgvfurf|oqfz|qbzvangevk|obaqntr|betl|betvrf|guerrfbzr|guerrfbzrf|afsj|rppuv|ybyv|ybyvf|ybyvpba|fubgnpba|shgn|nurtnb|' +
  'pnztvey|pnztveyf|pnzobl|ubbxref|oebgury|oebguryf|pbaqbz|pbaqbzf|ivnten|pvnyvf|fgencba|fgencbaf|kkk|encr|encrf|encrq|encvat|encvfg|' +
  'encvfgf|vaprfg|crqb|crqbf|orfgvnyvgl|ivetvavgl|ohggcyht|ohggcyhtf|fyhg|fyhgf|fyhggl|jnax|jnaxre|jnaxvat|xvxr|ergneq|ergneqrq|ergneqf|' +
  'gjng|gjngf|frkb|qrfahqb|qrfahqn|qrfahqbf|qrfahqnf|chgn|chgnf|chgb|sbyyne|grgnf|znznqn|znznqnf|iretn');
// Words that start with one of these.
const STEMS = rot('shpx|fuvg|ohyyfuvg|ovgpu|phag|avttre|avttn|snttbg|nffubyr|zbgureshpx|pbpxfhpx|qvpxurnq|cbea|znfgheong|betnfz|rwnphyng|rebgvp|' +
  'cebfgvghg|crqbcuvy|cnrqbcuvy|oybjwbo|unaqwbo|evzwbo|sbbgwbo|tnatonat|pernzcvr|qrrcguebng|phzfubg|ohxxnxr|phpxbyq|wvmm|juber|qvyqb|' +
  'ivoengbe|uragnv|shgnanev|baylsnaf|snafyl|syrfuyvtug|frkqbyy|frkgbl|frkgncr|frkpnz|frkjbex|frkfynir|frkobg|frkpung|alzcub|yncqnapr|' +
  'fgevcgrnfr|fgevcpyho');
// Anywhere inside a word.
const INSIDE = rot('shpx|cbea|qvyqb|oybjwbo|unaqwbo|pbpxfhpx|uragnv|baylsnaf');
// Words that are only rude together. A space also matches a dash or nothing at all.
const PHRASES = rot('ohgg cyht|oybj wbo|oybj wbof|unaq wbo|unaq wbof|evz wbo|sbbg wbo|wrex bss|wrexvat bss|wnpx bss|wnpxvat bss|tnat onat|qrrc guebng|' +
  'ync qnapr|ync qnaprf|fgevc pyho|fgevc grnfr|pnyy tvey|pnyy tveyf|pnz tvey|pnz tveyf|ehyr 34|k engrq|nqhyg gbl|nqhyg gblf|nqhyg ivqrb|' +
  'nqhyg ivqrbf|nqhyg svyz|nqhyg svyzf|nqhyg zbivr|nqhyg zbivrf|nqhyg pbagrag|nqhyg zntnmvar|nqhyg zntnmvarf|nqhyg qiq|nqhyg qiqf|' +
  'nqhyg ragregnvazrag|nqhygf bayl|rfpbeg freivpr|rfpbeg freivprf|rfpbeg tvey|rfpbeg tveyf|srznyr rfpbeg|znyr rfpbeg|fhtne qnqql|' +
  'fhtne qnqqvrf|fhtne zbzzl|fhtne zbzzn|srrg cvp|srrg cvpf|srrg cvpgherf|srrg cubgbf|srrg ivqrbf|sbbg cvp|sbbg cvpf|sbbg cvpgherf|' +
  'cvpf bs zl srrg|cvpgherf bs zl srrg|cubgbf bs zl srrg|qvpx cvp|qvpx cvpf|ovt qvpx|zl qvpx|lbhe qvpx|uneq qvpx|uhtr qvpx|ybat qvpx|' +
  'fznyy qvpx|fhpx qvpx|fhpxvat qvpx|nff cvp|nff cvpf|rng nff|rngvat nff|zl nff|lbhe nff|avpr nff|sng nff|cung nff|guvpx nff|' +
  'fryy zl obql|fryyvat zl obql|fryyvat zlfrys|zl bayl snaf|unccl raqvat znffntr|znffntr jvgu unccl raqvat|oneryl yrtny|tbyqra fubjre|' +
  'tybel ubyr|cynlobl zntnmvar|cynlobl zntnmvarf|cynlobl znt|cynlobl vffhr|cynlobl vffhrf|uhfgyre zntnmvar|cragubhfr zntnmvar|' +
  'purnc ubbxre|znyr fgevccre|srznyr fgevccre|fgevccre cbyr|fgevccre bhgsvg|fgevccre pbfghzr|fgevccre urryf|fgevccre fubrf|shyyl ahqr|' +
  'pbzcyrgryl ahqr|gbgnyyl ahqr|shyyl anxrq|pbzcyrgryl anxrq|gbgnyyl anxrq|ohgg anxrq|trg anxrq|trggvat anxrq');
// Only when it's the whole title or note.
const BARE = rot('qvpx|nff|obbo|gvg|ubbxre|fgevccre|oybjvr');
// One of NUDE right before one of PEOPLE, or "<picture> of ... <NUDE>".
const NUDE = rot('ahqr|anxrq|anxrl|haqerffrq|hapybgurq');
const PEOPLE = rot('cvp|cvpf|cvpgher|cvpgherf|cubgb|cubgbf|cubgbtencu|cubgbtencuf|cubgbfubbg|vzntr|vzntrf|ivqrb|ivqrbf|ivq|ivqf|frysvr|frysvrf|zbqry|' +
  'zbqryf|tvey|tveyf|obl|oblf|jbzna|jbzra|zna|zra|thl|thlf|grra|grraf|ynql|ynqvrf|zntnmvar|zntnmvarf|pnyraqne|cbfgre|cbfgref|cnvagvat|' +
  'cnvagvatf|qenjvat|qenjvatf|neg|jvsr|tveysevraq|ts');
// Second-hand underwear: one of WORN near one of UNDER, either way round.
const WORN = rot('hfrq|jbea|qvegl|hajnfurq|fzryyl|fjrngl|fgvaxl|cer jbea');
const UNDER = rot('cnagvrf|cnagl|haqrejrne|haqvrf|xavpxref|gubat|gubatf|yvatrevr');

// Ordinary phrases, taken out before looking. Apostrophes are already gone ("Dick's" is "dicks") and & is "and".
const SAFE = new RegExp('\\b(?:' + [
  '(?:same|opposite|either|mixed|the second|the fair|the fairer)[ -]sex', 'sex[ -](?:ed|education|and the city|pistols|linked|chromosomes?|determination|unknown)', 'sex ?[:=] ?(?:male|female|unknown|m|f)',
  'sexual (?:health|reproduction|selection|orientation|harassment|politics)',
  'moby[ -]dick', 'dicks (?:sporting|gift|house|drive|last resort)', '(?:from|at) dicks', '(?:magna |summa )?cum laude', '[a-z]+-cum-[a-z]+', 'sperm whales?', 'horny (?:toads?|lizards?|goat|devil)', 'pussy ?willows?', 'human bondage', 'bondage (?:pants|trousers)',
  'kinky (?:curly|straight|twists?|coily|hair|boots)', '(?:blue|great|coal|marsh|willow|crested|bearded) tits?', 'cock (?:and bull|pheasants?)', 'cock[ -]a[ -][a-z]+', '(?:go|game) ?cocks',
  'nudes (?:palette|eyeshadow|eye|lip|lipstick|collection|shades)', 'xxx[ -]?(?:l|lg|large|s|small|long|tall|wide)', 'kike hernandez', '(?:concrete|phone|controller) vibrators?', 'vibrator motors?', 'shit ?zus?', 'shitsus?', 'rape (?:seed|oil|of the lock)',
  'thong sandals?', '(?:never|not|un)(?: been)?[ -]?(?:worn|used)', 'new and unused'
].join('|') + ')\\b', 'g');

const alt = s => s.replace(/ /g, '[^a-z0-9]{0,3}');
const LEFT = '(?<![a-z0-9])', RIGHT = '(?![a-z0-9])', GAP = '[ -]+', NEAR = '[^a-z0-9.\\n]{1,3}';
// "Nude girls ballet tights" is a colour, not a picture.
const CLOTHES = '(?![ -]+(?:\\d|sizes?|shoes?|heels?|flats|pumps|sandals|boots|dress|dresses|tights|leotards?|ballet|dance|jazz|tops?|bras?|slips?|skirts?|blouses?))';
const RUDE = new RegExp([
  LEFT + '(?:' + WORDS + '|' + alt(PHRASES) + ')' + RIGHT,
  LEFT + '(?:' + STEMS + ')', '(?:' + INSIDE + ')',
  LEFT + '(?:' + NUDE + ')' + GAP + '(?:' + PEOPLE + ')' + RIGHT + CLOTHES,
  LEFT + '(?:' + PEOPLE + ')' + GAP + 'of' + GAP + '(?:[a-z]+' + GAP + '){0,3}(?:' + NUDE + ')(?=\\s*(?:$|[^a-z0-9\\s]|(?:and|in|on|or|for|at)\\b))',
  LEFT + '(?:' + alt(WORN) + ')' + NEAR + '(?:[a-z0-9]+' + NEAR + '){0,2}(?:' + UNDER + ')' + RIGHT,
  LEFT + '(?:' + UNDER + ')' + NEAR + '(?:[a-z0-9]+' + NEAR + '){0,2}(?:' + alt(WORN) + ')' + RIGHT
].join('|'));
const ONLY = new RegExp('^[^a-z0-9]*(?:' + BARE + ')[^a-z0-9]*$');
// For starred-out words: every word above of a given length (of the three-letter ones, only the first in WORDS).
const BY_LEN = {};
for (const w of new Set((STEMS + '|' + WORDS + '|' + BARE).split('|'))) if (w.length > 3 || w === rot('frk')) (BY_LEN[w.length] = BY_LEN[w.length] || []).push(w);
const STEM_SET = new Set(STEMS.split('|'));

// Cyrillic and Greek letters that look like Latin ones.
const TWINS = { 'а': 'a', 'в': 'b', 'е': 'e', 'ѕ': 's', 'і': 'i', 'ј': 'j', 'к': 'k', 'м': 'm', 'н': 'h', 'о': 'o', 'р': 'p', 'с': 'c', 'т': 't', 'у': 'y', 'х': 'x', 'α': 'a', 'ε': 'e', 'ι': 'i', 'κ': 'k', 'ν': 'v', 'ο': 'o', 'ρ': 'p', 'τ': 't', 'υ': 'u', 'χ': 'x' };
const LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '!': 'i', '|': 'l' };

function plain(s) {
  return String(s === undefined || s === null ? '' : s).normalize('NFKD').replace(/[\u0300-\u036f\u00ad\u200b-\u200f\u202a-\u202e\u2060\ufe0f\ufeff]/g, '').toLowerCase()
    .replace(/[\u0370-\u03ff\u0400-\u04ff]/g, c => TWINS[c] || c).replace(/['\u2018\u2019`\u00b4]/g, '').replace(/&/g, ' and ').replace(/[ \t]+/g, ' ');
}
// "s3x" -> "sex", but model numbers with more digits than letters ("a55", "53x") stay as they are.
function unleet(s, one) {
  return s.replace(/[a-z0-9@$!|]+/g, w => {
    const letters = (w.match(/[a-z]/g) || []).length;
    return letters === w.length || letters * 2 < w.length ? w : w.replace(/[^a-z]/g, c => (c === '1' && one) || LEET[c] || c);
  });
}
// "s e x", "s.e.x", "s-e-x" -> "sex": three or more single letters in a row.
function unspace(s) { return s.replace(/(?<![a-z0-9])[a-z0-9@$!](?:[ .\-_*/,]{1,3}[a-z0-9@$!](?![a-z0-9])){2,}/g, m => m.replace(/[ .\-_*/,]/g, '')); }
function starred(s) {
  for (const w of s.match(/(?<![a-z0-9*#])[a-z][a-z*#]*[*#][a-z*#]*/g) || []) {
    if (w.replace(/[*#]/g, '').length < 2) continue;
    // A star at the end is usually a footnote ("sizes*"), so there it only counts for the worst words.
    const re = new RegExp('^' + w.replace(/[*#]/g, '[a-z]') + '$'), end = /[*#]$/.test(w);
    if ((BY_LEN[w.length] || []).some(x => re.test(x) && (!end || STEM_SET.has(x))) || (w.endsWith('s') && (BY_LEN[w.length - 1] || []).some(x => re.test(x + 's')))) return true;
  }
  return false;
}

export function isExplicit(text) {
  const base = plain(text);
  if (!base.trim()) return false;
  if (starred(base)) return true;
  const tries = new Set();
  for (const a of [base, unspace(base)]) for (const b of [a, unleet(a, 'i'), unleet(a, 'l')]) {
    tries.add(b);
    tries.add(b.replace(/([a-wyz])\1{2,}/g, '$1$1'));   // "boooobs" (x is left alone: XXXL)
    tries.add(b.replace(/([a-wyz])\1{2,}/g, '$1'));     // "seeeex"
  }
  for (const t of tries) { const u = t.replace(SAFE, ' _ '); if (RUDE.test(u) || ONLY.test(u)) return true; }
  return false;
}
