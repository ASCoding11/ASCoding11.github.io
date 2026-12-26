"""passers.py <out folder> [group ...]: what one overhears in passing (js/passers.js), by the kind of people a district has. All of it written here; the voices are a
computer's (speak.py) and nobody is given an accent that isn't the voice's own. LINES: group -> [(voices that may say it: f, m, or es for a line in Spanish; p on the phone, t to somebody
beside them, c called out to everybody; when: '' always, 'd' by day, 'n' after dark, 'w' working days, 'e' weekends), words]. A line is a snatch: it starts anywhere and needs no answer."""
import sys, os, zlib, subprocess, numpy as np
from scipy import signal as S
from cut import SR, Pack, filt, average
F = [('af_bella', 1.06), ('af_nicole', 1.08), ('af_kore', 1.05), ('bf_emma', 1.04), ('af_aoede', 1.06)]; M = [('am_puck', 1.08), ('am_michael', 1.06), ('bm_george', 1.04), ('bm_fable', 1.05), ('am_fenrir', 1.05)]; ES = dict(f=[('ef_dora', 1.05)], m=[('em_alex', 1.05)])
LINES = dict(
    times=[
        ('f t', '', "Which way is up? No, on the map. Up."), ('m t', '', "I thought it would be bigger. Is there a bigger one?"), ('f p', '', "Mum, I'm standing in it. No, in it. It's all signs."), ('m c', 'd', "Bus tours! Uptown, downtown, sit on the roof! Next one's leaving now!"),
        ('f t', 'n', "The second half was better. The first half had a boat in it."), ('m t', '', "Forty dollars. For a photograph with a pigeon."), ('m c', '', "Comedy tonight! Free to get in, hard to get out!"), ('f t', '', "Don't stop walking. If you stop, somebody dances at you."),
        ('m p', '', "I'm under the big screen. Which one? The one with a shoe on it."), ('f t', 'e', "We've got two hours, then dinner, then feet up. That's the plan.")],
    office=[
        ('f p', 'w', "No, the meeting about the meeting is at two. The meeting is at three."), ('m t', 'w', "Fourteen dollars for a salad. I had to build it myself."), ('m p', 'w', "I'm in the lift. No, I'm outside. I'm saying I'm in the lift."), ('f t', 'w', "He replied to everyone. Four thousand people know about his knee."),
        ('m p', '', "Can you hear me? I'm walking. Everybody's walking."), ('f p', 'd', "Put it in the shared folder. The other shared folder."), ('m t', 'w', "I have eleven minutes for lunch and nine of them are this queue."), ('f t', '', "She's leaving to open a candle shop. Same as the last one."),
        ('m c', 'd', "Hot dogs, pretzels, cold water! One dollar water!"), ('f p', 'n', "I'm just leaving now. I've been just leaving since six.")],
    bankers=[
        ('m p', 'w', "It isn't a loss. It's a profit that hasn't happened yet."), ('f p', 'w', "Sell it. No. Wait. Who told you that? Sell it."), ('m t', 'w', "I sleep four hours. I put it on my card."), ('f t', 'w', "They took away the free fruit. That's how you know."),
        ('m p', 'w', "Tell him I'm on the other line. This is the other line."), ('f t', '', "That's the building. My grandfather washed those windows."), ('m t', 'e', "It's so quiet down here at the weekend. Where do they put everybody?"), ('f p', 'w', "I need it by nine. No, today's nine."),
        ('m c', 'w', "Coffee, coffee! Egg and cheese! Next, please, next!"), ('m t', '', "Hale's buying again. Whole street this time. Nobody asks what with.")],
    village=[
        ('f t', '', "So the poem is about soup, but it's also about her father."), ('m t', '', "I've lived here since you could afford to."), ('f p', '', "I'm not lost. I'm on West Fourth and West Tenth. Yes, they cross."), ('m t', 'n', "They play till two. Don't clap in the solo. Well, clap a bit."),
        ('f t', 'd', "I've got a paper due at five, and I've got a title."), ('m p', '', "It's a studio. The bed's in the kitchen. No, the kitchen's in the bed."), ('f t', '', "That dog has an agent."), ('m t', '', "This used to be a record shop. That used to be a record shop. I used to work in a record shop."),
        ('f t', 'n', "One more, then home. That's what we said at the last one."), ('m t', 'd', "He's beaten me at chess every Tuesday for nine years. He's eleven.")],
    les=[
        ('m t', 'n', "The band's on at eleven. So, one."), ('f t', '', "Best dumplings in the city. No sign. If you ask, he shuts the door."), ('f p', 'n', "I'm outside. I'm the one outside. There's forty of us outside."), ('m t', '', "My grandmother paid thirty a month for that window. And she complained."),
        ('m p', '', "The bike's gone. No, they left the lock. They left a very nice lock."), ('f t', '', "It's vintage. That's why it smells."), ('es f p', '', "Sí, mamá, ya comí. No, mamá, eso también es comida."), ('es m t', '', "Te lo digo en serio, ese gato paga alquiler."),
        ('m t', 'd', "They haven't picked up the rubbish since Monday. It's got a view now."), ('f t', 'n', "I can feel that bass in my teeth.")],
    china=[
        ('m c', 'd', "Fresh fish! Shrimp, crab, very fresh! Look, still moving!"), ('f c', 'd', "Three for five! Oranges, three for five! Sweet ones!"), ('m c', 'd', "Lychee, mango, best price! Taste one, taste one!"), ('f t', '', "Tap it. If it sounds hollow, it's a good one. No, the melon, not the man."),
        ('m t', '', "Upstairs. The good one is always upstairs."), ('f p', '', "I'm bringing the duck. A whole duck. Yes, on the subway."), ('f t', 'd', "She says two pounds. That's a three-pound two pounds."), ('m p', '', "Get the ginger from the lady, not from the shop. The lady!"),
        ('f t', 'n', "We ordered for four. There are two of us. It'll be fine."), ('m c', 'd', "Watch your back! Boxes coming through! Watch your back!")],
    park=[
        ('f t', '', "Breathe out on the hill. This is the hill? This is the hill."), ('m p', '', "He's fine. He ate a stick. It was quite a long stick."), ('f t', 'e', "Whose turn is it to carry the blanket? It's always my turn."), ('m t', '', "That's a hawk. He lives on Fifth. He has a better address than you."),
        ('f c', 'd', "Biscuit! Biscuit, leave it! Biscuit, that's somebody's lunch!"), ('m t', 'd', "One more lap, and then I'll have a doughnut to cancel it."), ('f p', '', "I can't hear any cars. No, I'm still in the city. I'm in the middle of it."), ('m t', '', "The turtles go under for the winter. I'd like to do that."),
        ('f t', '', "Six miles round. We've done one, and I've met God.")],
    uptown=[
        ('f p', '', "The doorman knows. The doorman always knows."), ('m t', '', "She's four and she's on two waiting lists."), ('f t', '', "He walks nine dogs. He knows all their names and none of ours."), ('m p', '', "It's got a view of the park. If you lean. A lot."),
        ('es f t', '', "Mi abuela dice que va a llover. Y mi abuela no falla."), ('m t', 'd', "I only came out for milk. That was at ten."), ('f t', 'd', "The museum's free if you look as if you've paid."), ('m t', 'e', "Bagel first. Then we talk about it."),
        ('f p', 'n', "Text me when you're in the taxi. Text me when you're out of the taxi.")],
    any=[
        ('m p', '', "You're breaking up. No, not us. The phone."), ('f p', '', "I'm two minutes away. Yes, I know what I said two minutes ago."), ('m p', '', "Did you feed the fish? How many times?"), ('f p', '', "He said he'd call, so I've changed my number."),
        ('m t', '', "Every bridge shut, and nobody's looking at a single one of them."), ('f t', '', "They say it's for inspection. My cousin says it's for money."), ('m p', '', "I'm on foot. Because it's faster. Because everything's faster."), ('f t', '', "It's the shoes. I bought them for sitting down.")])
def one(a):
    import speak; from band import limiter; g, i, v, sp, t, called = a; y = S.resample_poly(speak.say(t, v, sp * (.98 if not called else 1), threads=1), 147, 80)[:, None]; y = filt(y, 'highpass', 130 if called else 95)
    if called: y = y + filt(filt(y, 'highpass', 1300), 'lowpass', 3600) * .8; r = np.sqrt((y ** 2).mean()); y = np.tanh(y / r * .5)
    y = limiter(y * 10 ** ((-20 - average(y)) / 20)); return y
if __name__ == '__main__':
    from radio import index, crc; from multiprocessing import Pool
    out = sys.argv[1]; J = []; W = {}
    for g in sys.argv[2:] or LINES:
        n = dict(f=zlib.crc32(g.encode()) % 5, m=zlib.crc32(g.encode()) % 5); W[g] = []
        for i, (who, when, t) in enumerate(LINES[g]):
            q = who.split(); s = q[-2]; V = ES[s] if q[0] == 'es' else F if s == 'f' else M; v = V[n[s] % len(V)]; n[s] += 1; J.append((g, i, v[0], v[1], t, q[-1] == 'c')); W[g].append([s, q[-1], when])
    with Pool(4) as pool: R = pool.map(one, J, 2)
    for g in W:
        p = Pack('pass.' + g, 1, '40k', .08, 24000)
        for a, y in zip(J, R): a[0] == g and p.add('pass.%s.%d' % (g, a[1]), y)
        i = p.write(out); i['v'] = crc('%s/pass.%s.mp3' % (out, g)); i['who'] = W[g]; index(out, **{'pass.' + g: i}); print(g, i['len'], 's', os.path.getsize('%s/pass.%s.mp3' % (out, g)) // 1000, 'KB', flush=True)
