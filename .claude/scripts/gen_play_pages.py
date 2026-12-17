#!/usr/bin/env python3
"""Builds the public Games pages (play/) from play/games.json.

Writes play/index.html (the Games hub), play/<slug>/index.html (one page per game with its write-up) and
play/img/<slug>.jpg (a copy of the game's 560 x 350 phone thumbnail, so the public pages never name the Back Room
folder). Each game's Play button goes to its typed address, /<slug> (see 404.html), which opens the game on the
home page. Rerun after editing games.json:  python3 .claude/scripts/gen_play_pages.py
Then make sure every /play/ address is in sitemap.xml and _routes.json (the script prints the list).
"""
import html, json, os, shutil

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PLAY = os.path.join(ROOT, 'play')
BR = os.path.join(ROOT, 'e63334287a3deaa3')
GH = 'https://ascoding11.github.io'
CATS = ['Action', 'Racing', 'Obby', 'Sports', 'Party', 'Strategy', 'Puzzle', 'Word', 'Arcade', 'Horror', 'Chill']

e = lambda s: html.escape(s, quote=True)

HEAD = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index,follow">
<meta property="og:type" content="website">
<meta property="og:site_name" content="ASCoding">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{img}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500;600;700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@500;600&display=swap">
<script src="/theme.js"></script>
<link rel="stylesheet" href="/site.css">
<link rel="stylesheet" href="/pages.css">
<meta name="theme-color" content="#08090B">
<link rel="icon" href="/icons/favicon-96.png" type="image/png" sizes="96x96">
<link rel="icon" href="/icons/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<style>
.pg-grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:18px;margin:22px 0 46px}}
.pg-card{{display:block;border:1px solid var(--line);border-radius:16px;overflow:hidden;background:var(--panel);color:var(--ink);text-decoration:none;transition:border-color .16s,transform .16s}}
.pg-card:hover{{border-color:var(--ink-3);transform:translateY(-2px)}}
.pg-card img{{display:block;width:100%;aspect-ratio:8/5;object-fit:cover;background:var(--panel-2)}}
.pg-card div{{padding:14px 16px 16px}}
.pg-card h3{{margin:0 0 6px;font:600 19px/1.2 var(--display)}}
.pg-card p{{margin:0;color:var(--ink-2);font-size:15px;line-height:1.45}}
.pg-cat{{margin:40px 0 0;font:600 26px/1.2 var(--display)}}
.pg-hero{{display:block;width:100%;max-width:760px;aspect-ratio:8/5;object-fit:cover;border-radius:16px;border:1px solid var(--line);margin:26px 0 0}}
.pg-body{{max-width:68ch;font-size:17px;line-height:1.6}}
.pg-body h2{{font:600 24px/1.25 var(--display);margin:36px 0 10px}}
.pg-body li{{margin:6px 0}}
.pg-meta{{font:500 13px/1.4 var(--mono);color:var(--ink-2);letter-spacing:.04em;margin:14px 0 0}}
.pg-actions{{display:flex;flex-wrap:wrap;gap:12px;margin:24px 0 0}}
</style>
</head>
<body>
<div class="wrap">
  <div class="topbar">
    <a class="wordmark" href="/">ASCoding</a>
    <nav class="nav" aria-label="Site"><a href="/">Home</a><a href="/play/"{cur}>Games</a><a href="/projects/">Web Development Projects</a><a href="/productivity/">Productivity</a><a href="/engineering/">Engineering Projects</a></nav>
  </div>
'''

FOOT = '''  <footer>© 2026 ASCoding · <a href="/about/">About</a> · <a href="/contact/">Contact</a> · <a href="/privacy.html">Privacy policy</a> · <a href="/terms/">Terms</a></footer>
</div>
<script src="/analytics/tracker.js" data-site="play" defer></script>
<script src="/account/account.js" defer></script>
</body>
</html>
'''


def card(g):
    return (f'    <a class="pg-card" href="/play/{g["slug"]}/"><img src="/play/img/{g["slug"]}.jpg" alt="{e(g["name"])} screenshot" '
            f'width="560" height="350" loading="lazy"><div><h3>{e(g["name"])}</h3><p>{e(g["tag"])}</p></div></a>\n')


def main():
    games = json.load(open(os.path.join(PLAY, 'games.json')))
    os.makedirs(os.path.join(PLAY, 'img'), exist_ok=True)
    for g in games:
        shutil.copyfile(os.path.join(BR, 'm', 'thumbs', g['folder'] + '.jpg'), os.path.join(PLAY, 'img', g['slug'] + '.jpg'))

    # The hub
    desc = (f'{len(games)} free browser games made by ASCoding: shooters, racing, obbies, sports, party, puzzle, word and '
            'horror games. Play solo or online with friends, on a computer or a phone, with nothing to install.')
    out = HEAD.format(title='Free Browser Games by ASCoding', desc=e(desc), url=GH + '/play/',
                      img=f'{GH}/play/img/{games[0]["slug"]}.jpg', cur=' aria-current="page"')
    out += '''  <header>
    <p class="kicker">Free to play</p>
    <h1>Games</h1>
    <p class="intro">Every game here is made by the ASCoding team and runs right in the browser, with nothing to install.
    Most can be played alone against bots or online with friends, and they work on computers and phones.</p>
  </header>
  <section class="pg-body" aria-label="About the games">
    <p>We design each game ourselves: the names, characters, maps, art and sounds are our own, drawn and made in code.
    Many games have online rooms you can share with a code, leaderboards, and a rating for every game with a winner.
    Pick a game below to read how it plays, see its controls and tips, and start playing.</p>
  </section>
'''
    for c in CATS:
        gs = [g for g in games if g['cat'] == c]
        if not gs:
            continue
        out += f'  <h2 class="pg-cat" id="{c.lower()}">{e(c)} games</h2>\n  <div class="pg-grid">\n'
        out += ''.join(card(g) for g in gs) + '  </div>\n'
    out += FOOT
    open(os.path.join(PLAY, 'index.html'), 'w').write(out)

    # One page per game
    for g in games:
        others = [o for o in games if o['cat'] == g['cat'] and o['slug'] != g['slug']][:3]
        if len(others) < 3:
            others += [o for o in games if o['slug'] != g['slug'] and o not in others][:3 - len(others)]
        title = f'{g["name"]}: play free online | ASCoding Games'
        d = f'{g["name"]} is a free {g["cat"].lower()} game you can play in your browser. {g["tag"]}'
        out = HEAD.format(title=e(title), desc=e(d), url=f'{GH}/play/{g["slug"]}/', img=f'{GH}/play/img/{g["slug"]}.jpg', cur='')
        out += f'''  <header>
    <p class="kicker"><a href="/play/#{g["cat"].lower()}" style="color:inherit">{e(g["cat"])} game</a></p>
    <h1>{e(g["name"])}</h1>
    <p class="intro">{e(g["tag"])}</p>
    <p class="pg-meta">Players: {e(g["players"])} · Free · Runs in the browser</p>
    <div class="pg-actions"><a class="btn primary" href="/{g["slug"]}">Play {e(g["name"])}</a><a class="btn" href="/play/">All games</a></div>
    <img class="pg-hero" src="/play/img/{g["slug"]}.jpg" alt="{e(g["name"])} gameplay screenshot" width="560" height="350">
  </header>
  <article class="pg-body">
    <h2>About {e(g["name"])}</h2>
    <p>{e(g["about"])}</p>
    <h2>How to play</h2>
    <ol>
''' + ''.join(f'      <li>{e(s)}</li>\n' for s in g['how']) + f'''    </ol>
    <h2>Controls</h2>
    <p>{e(g["controls"])}</p>
    <h2>Tips</h2>
    <ul>
''' + ''.join(f'      <li>{e(s)}</li>\n' for s in g['tips']) + f'''    </ul>
    <div class="pg-actions"><a class="btn primary" href="/{g["slug"]}">Play {e(g["name"])}</a></div>
  </article>
  <h2 class="pg-cat">More games like this</h2>
  <div class="pg-grid">
''' + ''.join(card(o) for o in others) + '  </div>\n' + FOOT
        os.makedirs(os.path.join(PLAY, g['slug']), exist_ok=True)
        open(os.path.join(PLAY, g['slug'], 'index.html'), 'w').write(out)

    print('\n'.join(['/play/'] + [f'/play/{g["slug"]}/' for g in games]))


if __name__ == '__main__':
    main()
