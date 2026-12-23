"""street.py <out folder>: what people shout in the street: guards, the City Patrol, passers-by, drivers, and the patrol's own radio (A.say in js/audio.js).
Every line is spoken by each voice of its group. The words are ours; the voices are a computer's (speak.py)."""
import sys, os, numpy as np
from scipy import signal as S
from cut import SR, Pack, filt, shelf, average
WHO = dict(guard=[('am_fenrir', 1.15), ('am_michael', 1.12), ('af_kore', 1.12)], police=[('am_michael', 1.2), ('af_sarah', 1.15), ('am_fenrir', 1.2)], crowd=[('af_bella', 1.15), ('am_puck', 1.15), ('af_nicole', 1.1), ('bm_george', 1.1)], driver=[('am_puck', 1.2), ('af_aoede', 1.2)], radio=[('bf_emma', 1.12)])
SAID = dict(
    guard=dict(spot=['Contact, contact!', 'I see someone, weapon out!', 'Hey! Stop right there!'], see=['Who is that over there?', 'You there! Stay where you are.'], hear=['Did you hear that?', 'Going to take a look.'], lost=['Lost visual.', 'Where did they go?', 'Spread out, find them.'], calm=['Must have been nothing.', 'All quiet. Back to it.'], down=['Man down!', 'We lost one!'], reload=['Reloading!', 'Changing mag!'], nade=['Grenade out!', 'Flush them!'], flank=['Moving round the side.', 'Flanking left!', 'I will go wide.'], cover=['Get to cover!'], out=['You can\'t be in here.', 'This floor is closed. Turn around.']),
    police=dict(stop=['City Patrol! Stop right there!', 'Hold it! Do not move!'], hands=['Hands! Let me see your hands!', 'On the ground, now!'], run=['They\'re running!', 'On foot, on foot!'], pull=['Pull the car over!', 'Driver, stop the vehicle.'], lost=['Lost them. Check the corners.', 'Anybody got eyes on them?'], cuffs=['You\'re done. Hands behind your back.', 'Easy way or hard way. Good choice.'], shot=['Shots fired!', 'Get down, everybody down!']),
    crowd=dict(fright=['Somebody call the police!', 'Oh my God, run!', 'Get inside! Get inside!'], bump=['Hey! Watch it!', 'Excuse you!', 'Seriously?'], gun=['They\'ve got a gun!', 'Okay, okay, take it easy!'], car=['Are you out of your mind?', 'This is a sidewalk!'], rob=['Hey! That\'s mine!', 'Stop, thief!']),
    driver=dict(horn=['Come on, move it!', 'It\'s green, pal! Green!', 'Pick a lane!'], hit=['My car! Look at my car!', 'You better have insurance!'], taken=['Hey! That\'s my car!', 'What are you doing? Get off!']),
    radio=dict(up1=['Central to all units. We have a report of a disturbance. Nearest car, respond.'], up2=['All units, suspect is confirmed. Move in.'], up3=['Central, send more cars. Block the avenues.'], up4=['Air unit is up. Keep eyes on the suspect.'], up5=['Every unit in the city, respond. Close the bridges.'], lost=['All units, we have lost them. Search the area.'], clear=['Central to all units. Call it off. Back to your posts.'], mark=['We have a match on the car. All units, look for it.']))
# what the older guards' radio in js/ai.js says, word for word, so that it is heard as well as read
SAID['radio'].update(a1=['Control to all teams: intruder on the grounds.'], a3=['Bringing in the response team. Hold them there.'], a4=['Send the elite squad. Now.'], d0=['Control: we have lost them. Search the area.'], d1=['Control: sweep the area, stay sharp.'], d2=['Control: all clear, back to posts.'])
CALM = {'see', 'hear', 'lost', 'calm', 'out', 'cuffs'}
def shout(y, loud):
    """nobody can make this voice shout, but a shout is also a shape: less chest, a lot of 2 to 3 kHz, squeezed hard"""
    y = filt(y, 'highpass', 150 if loud else 100)
    if loud: y = y + filt(filt(y, 'highpass', 1400), 'lowpass', 3600) * 1.1; r = np.sqrt((y ** 2).mean()); y = np.tanh(y / r * .55)
    return y
def walkie(y): y = filt(filt(y, 'highpass', 420), 'lowpass', 3000); r = np.sqrt((y ** 2).mean()); y = np.tanh(y / r * .7); n = np.random.default_rng(3).normal(0, 1, (len(y) + int(.16 * SR), 1)); n = filt(filt(n, 'highpass', 900), 'lowpass', 3000) * .05; n[:int(.05 * SR)] *= 3; n[-int(.1 * SR):] *= 4; n[:len(y) + int(.05 * SR)][int(.05 * SR):] += y; return n
def one(a):
    import speak; from band import limiter; g, k, j, t, v = a; who, sp = WHO[g][v]
    y = S.resample_poly(speak.say(t, who, sp * (.94 if k in CALM else 1), threads=1), 147, 80)[:, None]; y = walkie(y) if g == 'radio' else shout(y, k not in CALM)
    for _ in range(2): y = limiter(y * 10 ** ((-18 - average(np.concatenate([y, y]) if len(y) < SR * .5 else y)) / 20))
    return y
if __name__ == '__main__':
    from radio import index, crc; from multiprocessing import Pool
    out = sys.argv[1]; p = Pack('voices', 1, '56k', .06); T = {}; L = [(g, k, j, t, v) for g, K in SAID.items() for k, X in K.items() for j, t in enumerate(X) for v in range(len(WHO[g]))]
    with Pool(4) as pool:
        for (g, k, j, t, v), y in zip(L, pool.map(one, L, 4)): p.add('say.%s.%s.%d.%d' % (g, k, j, v), y); T['%s.%s.%d' % (g, k, j)] = t
    i = p.write(out); i['v'] = crc(out + '/voices.mp3'); i['said'] = T; index(out, voices=i); print(i['len'], 's', os.path.getsize(out + '/voices.mp3') // 1000, 'KB', len(i['clips']), 'clips')
