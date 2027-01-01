"""street.py <out folder> [voices] [dispatch]: what people shout in the street (guards, robbers, the City Patrol, passers-by, drivers) and the one voice on the radio (A.say and A.patrol in js/audio.js).
The words are the game's own: said.js reads them out of the running game into said.json, so what is heard is what the subtitle says. The dispatcher's sentences are recorded in
pieces ("All cars to", a corner, "They're dangerous.") and put together in the game, from 300 streets, 26 words of traffic and 30 cars."""
import json, os, re, sys, numpy as np
from scipy import signal as S
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut import SR, Pack, average, filt
G = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'said.json')))
# who says it: always one man and one woman, so that the voice fits the person (js/audio.js: sexOf)
WHO = dict(guard=[('am_fenrir', 1.15), ('af_kore', 1.12)], crooks=[('am_michael', 1.14), ('af_aoede', 1.16)], police=[('am_michael', 1.2), ('af_sarah', 1.15)], crowd=[('am_puck', 1.15), ('af_nicole', 1.1)], driver=[('am_puck', 1.2), ('af_aoede', 1.2)], radio=[('bf_emma', 1.16)])
SAID = dict(guard=dict(G['guard'], out=['You can\'t be in here.', 'This floor is closed. Turn around.']), police=dict(G['police'], stop=['City Patrol! Stop right there!', 'Hold it! Do not move!'], got=['That\'s it. You\'re coming with us.']),
    crowd=dict(G['crowd'], fright=['Somebody call the police!', 'Oh my God, run!', 'Get inside! Get inside!'], gun=['They\'ve got a gun!', 'Okay, okay, take it easy!'], car=['Are you out of your mind?', 'This is a sidewalk!'], rob=['Hey! That\'s mine!', 'Stop, thief!']),
    driver=dict(horn=['Come on, move it!', 'It\'s green, pal! Green!', 'Pick a lane!'], hit=['My car! Look at my car!', 'You better have insurance!'], taken=['Hey! That\'s my car!', 'What are you doing? Get off!']))
CALM = {'see', 'hear', 'lost', 'calm', 'out', 'chat', 'see_crooks', 'hear_crooks', 'lost_crooks', 'calm_crooks'}
# said faster than this, a speech recognizer hears 'Do close', 'A turnaround', 'Screen pal'
SLOW = {'Man down!': .84, 'Too close, too close!': .84, 'Hey! Turn around!': .92, "It's green, pal! Green!": .84}
def words(t): return re.sub(r'[^.!?]*\{p\}[^.!?]*[.!?]?', '', t).replace('\u2019', "'").replace('Un-be-lievable', 'Unbelievable').strip()      # (a street in a shout is left out: nobody recorded three hundred of them shouting)
NTH = 'zeroth first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth'.split(); TEN = 'x x twent thirt fort fift sixt sevent eight'.split()
def nth(n): return NTH[n] if n < 20 else TEN[n // 10] + 'ieth' if n % 10 == 0 else TEN[n // 10] + 'y-' + NTH[n % 10]
LONG = {'St': 'Street', 'Av': 'Avenue', 'Pl': 'Place', 'Ln': 'Lane', 'Sq': 'Square', 'E': 'East', 'W': 'West', 'N': 'North', 'S': 'South'}
def spoken(n):
    """'W 42 St': two pieces, 'west' and 'forty-second street'; everything else whole"""
    n = n.replace("St Mark's", "Saint Mark's").replace('FDR', 'F D R').replace('MacDougal', 'Mac Doogal'); m = re.match(r'(?:[EW] )?(\d+) (St|Av)( S)?$', n)
    return nth(int(m[1])).capitalize() + ' ' + LONG[m[2]] + (' South' if m[3] else '') if m else re.sub(r'^Av (.)$', r'Avenue \1', n) if re.match(r'^Av .$', n) else ' '.join(LONG.get(w, w) for w in n.split()).replace('Houston', 'Howston')
def pieces():
    """{clip: words} and, for every sentence, the clips it is made of ('{p}' a corner, '{c}' a car)"""
    C = {'and': 'and', 'E': 'East', 'W': 'West'}; L = {}; n = 0
    for t in G['radio']:
        L[t] = []
        for w in re.split(r'(\{[pc]\})', t.replace('\u2019', "'")):
            if w[:1] == '{': L[t].append(w); continue
            w = re.sub(r'^[\s.,]+', '', w).strip()
            if w: C['s%d' % n] = w if w[-1] in '.!?,' else w + ','; L[t].append('s%d' % n); n += 1
    for c in G['cars']: C['c:' + c.replace(', tagged', '')] = c.replace(', tagged', '').replace('Pesca 125', 'Pesca one twenty-five')
    for q in G['streets']: C['p:' + re.sub(r'^[EW] (?=\d)', '', q)] = spoken(q)
    return C, L
def shout(y, loud):
    """nobody can make this voice shout, but a shout is also a shape: less chest, a lot of 2 to 3 kHz, squeezed hard"""
    y = filt(y, 'highpass', 150 if loud else 100)
    if loud: y = y + filt(filt(y, 'highpass', 1400), 'lowpass', 3600) * 1.1; r = np.sqrt((y ** 2).mean()); y = np.tanh(y / r * .55)
    return y
def walkie(y): y = filt(filt(y, 'highpass', 420), 'lowpass', 3000); r = np.sqrt((y ** 2).mean()); return np.tanh(y / r * .7)      # (the set's hiss lies under the whole sentence: js/audio.js)
def one(a):
    import speak; from band import limiter; g, k, t, v = a; crooks = 'crooks' in k; who, sp = WHO['crooks' if crooks else g][v]
    w = speak.say(t, who, 1.4 if t in ('East', 'West') and g == 'radio' else sp * (.94 if k in CALM else SLOW.get(t, 1)), threads=1)
    if t == 'East' and g == 'radio': w = w[:-3360].copy(); w[-240:] *= np.linspace(1, 0, 240)      # (its t let go sounds like 'Easter Fifty-third Street': cut off before that)
    y = S.resample_poly(w, 147, 80)[:, None]; y = walkie(y) if g == 'radio' else shout(y, k not in CALM)
    for _ in range(2): y = limiter(y * 10 ** ((-18 - average(np.concatenate([y, y]) if len(y) < SR * .5 else y)) / 20))
    return y
if __name__ == '__main__':
    from radio import index, crc; from multiprocessing import Pool
    out = sys.argv[1]; what = sys.argv[2:] or ['voices', 'dispatch']
    with Pool(4) as pool:
        if 'voices' in what:
            p = Pack('voices', 1, '40k', .06, hz=24000); T = {}; L = [(g, k, words(t), v) for g, K in SAID.items() for k, X in K.items() for t in X for v in (0, 1)]
            Y = pool.map(one, L, 4); i = 0
            for g, K in SAID.items():
                for k, X in K.items():
                    for j, t in enumerate(X):
                        for v in (0, 1): p.add('say.%s.%s.%d.%d' % (g, k, j, v), Y[i]); i += 1
                        T['%s.%s.%d' % (g, k, j)] = t
            q = p.write(out); q['v'] = crc(out + '/voices.mp3'); q['said'] = T; index(out, voices=q); print(q['len'], 's', os.path.getsize(out + '/voices.mp3') // 1000, 'KB', len(q['clips']), 'clips')
        if 'dispatch' in what:
            C, L = pieces(); p = Pack('dispatch', 1, '16k', .06, hz=16000)
            for n, y in zip(C, pool.map(one, [('radio', 'x', t, 0) for t in C.values()], 4)): p.add('air.' + n, y)
            q = p.write(out); q['v'] = crc(out + '/dispatch.mp3'); q['said'] = L; index(out, dispatch=q); print(q['len'], 's', os.path.getsize(out + '/dispatch.mp3') // 1000, 'KB', len(q['clips']), 'clips')
