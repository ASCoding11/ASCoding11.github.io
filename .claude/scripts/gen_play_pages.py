#!/usr/bin/env python3
"""Builds the public Games pages (play/) from play/games.json.

Writes play/index.html (the Games hub), play/<slug>/index.html (one page per game with its write-up) and
play/img/<slug>.jpg (a copy of the game's 560 x 350 phone thumbnail, so the public pages never name the Back Room
folder), play/img/<slug>.webp (the same picture at half the download, which the pages show) and play/img/<slug>-1280.webp
(a copy of its preview-1280.webp, for the big picture on a computer). The .webp needs Pillow (pip install pillow), and only
when a thumbnail has changed or a game is new. Each game's Play button goes to /#play=<word>, where 404.html sends the game's typed address, so the
home page opens the game without a "not found" answer on the way. Rerun after editing games.json:  python3 .claude/scripts/gen_play_pages.py
Then make sure every /play/ address is in sitemap.xml and _routes.json (the script prints the list).

The hub's search box and tabs are play/find.js. Each card carries what the search needs: data-also (the game's other
names: today's Back Room name and its old ones) and data-words (its search words and how it's played), both read from
the lists in the Back Room's gamesearch.js, so rerun this after changing those too.
"""
import filecmp, html, json, os, re, shutil

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PLAY = os.path.join(ROOT, 'play')
BR = os.path.join(ROOT, 'e63334287a3deaa3')
GH = 'https://ascoding11.github.io'
COM = 'https://ascoding11.com'  # the main address, for the canonical link and og:url (_docs/site/search-engines.md)
CATS = ['Shooter', 'Racing', 'Obby', 'Party', 'Puzzle', 'Sports', 'Fighting', 'Arcade', 'Horror']   # the Back Room's game types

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
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Mona+Sans:wdth,wght@75..125,400..800&display=swap">
<script src="/theme.js"></script>
<link rel="stylesheet" href="/site.css?v=20261231a">
<link rel="stylesheet" href="/pages.css?v=20261231a">
<meta name="theme-color" content="#0A0808">
<link rel="icon" href="/icons/favicon-96.png" type="image/png" sizes="96x96">
<link rel="icon" href="/icons/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<style>
.pg-grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;margin:18px 0 0}}
.pg-card{{display:block;border-radius:18px;overflow:hidden;background:var(--panel);color:var(--ink);text-decoration:none;transition:background-color .16s,transform .2s var(--ease)}}
@media (hover:hover) and (pointer:fine){{.pg-card:hover{{background:var(--panel-2);transform:translateY(-3px)}}}}
.pg-card img{{display:block;width:100%;height:auto;aspect-ratio:8/5;object-fit:cover;background:var(--panel-2)}}
.pg-card div{{padding:14px 18px 18px}}
.pg-card h3{{margin:0 0 6px;font:expanded 680 18px/1.2 var(--head);letter-spacing:-.028em}}
.pg-card p{{margin:0;color:var(--ink-2);font-size:14.5px;line-height:1.45}}
.pg-cat{{margin:56px 0 0;scroll-margin-top:84px}}
.pg-hero{{display:block;width:100%;height:auto;aspect-ratio:8/5;max-height:640px;object-fit:cover;border-radius:28px;margin:30px 0 0}}
.pg-meta{{font-size:14px;font-weight:500;color:var(--ink-3);margin:12px 0 0}}
.pg-actions{{display:flex;flex-wrap:wrap;gap:10px;margin:22px 0 0}}
.pg-body{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;font-size:16.5px;line-height:1.65}}
.pg-body > section{{background:var(--panel);border-radius:18px;padding:26px 28px}}
.pg-body > section.wide,.pg-body > .pg-actions{{grid-column:1/-1}}
.pg-body > .pg-actions{{margin:10px 0 0}}
.pg-body h2{{font-size:21px;margin:0 0 10px}}
.pg-body p{{margin:0}}
.pg-body ol,.pg-body ul{{margin:0;padding-left:20px}}
.pg-body li{{margin:6px 0}}
.pg-body li::marker{{color:var(--accent)}}
.pg-about{{max-width:44em;margin:64px 0 0;color:var(--ink-2);font-size:15.5px}}
@media (max-width:760px){{.pg-body{{grid-template-columns:minmax(0,1fr)}}.pg-body > section{{padding:22px 20px}}.pg-hero{{border-radius:18px}}}}
</style>
</head>
<body>
<div class="wrap">
  <div class="topbar">
    <a class="wordmark" href="/">ASCoding</a>
    <nav class="nav" aria-label="Site"><a href="/">Home</a><a href="/play/"{cur}>Games</a><a href="/projects/">Web Apps</a><a href="/productivity/">Productivity</a><a href="/engineering/">Engineering</a></nav>
  </div>
'''

FOOT = '''  </main>
  <footer>© 2026 ASCoding · <a href="/about/">About</a> · <a href="/outreach/">Outreach</a> · <a href="/contact/">Contact</a> · <a href="/privacy.html">Privacy policy</a> · <a href="/terms/">Terms</a></footer>
</div>
<script src="/analytics/tracker.js" data-site="play" defer></script>
<script src="/account/account.js" defer></script>
</body>
</html>
'''


# The hub's search box and tabs (play/find.js), only on the hub
FIND_CSS = '''.pg-find{margin:8px 0 0}
.pg-box{display:flex;align-items:center;gap:12px;min-height:58px;padding:0 10px 0 22px;border:2px solid transparent;border-radius:999px;background:var(--panel);transition:border-color .16s}
.pg-box:focus-within{border-color:var(--accent)}
.pg-box svg{flex:none;color:var(--ink-2)}
.pg-box input{flex:1;min-width:0;padding:13px 0;border:0;outline:0;background:transparent;color:var(--ink);font:inherit;font-size:17px}
.pg-box input::placeholder{color:var(--ink-2)}
.pg-box input::-webkit-search-cancel-button{display:none}
.pg-x{flex:none;width:40px;height:40px;border:0;border-radius:999px;background:var(--panel-2);color:var(--ink-2);font-size:22px;line-height:1;cursor:pointer}
@media (hover:hover) and (pointer:fine){.pg-x:hover{color:var(--ink)}}
.pg-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 0}
.pg-tab{flex:none;min-height:42px;padding:0 18px;border:0;border-radius:999px;background:var(--panel-2);color:var(--ink-2);font:600 14.5px/1 var(--body,inherit);white-space:nowrap;cursor:pointer}
@media (hover:hover) and (pointer:fine){.pg-tab:hover{color:var(--ink)}}
.pg-tab[aria-pressed="true"]{background:var(--ink);color:var(--ground)}
.pg-tab small{margin-left:7px;font-size:12px;opacity:.85}
.pg-msg{margin:18px 0 0;color:var(--ink-2);font-size:16px}
.pg-more{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;margin:18px 0 0}
.pg-more p{margin:0;color:var(--ink-2);font-size:15px}
.pg-more .btn{font-family:inherit;cursor:pointer}
.pg-find :focus-visible:not(input){outline:2px solid var(--accent);outline-offset:2px}
.pg-find [hidden],.pg-off{display:none!important}
@media (max-width:640px){.pg-tabs{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-inline:calc(50% - 50vw);padding-inline:calc(50vw - 50%)}.pg-tabs::-webkit-scrollbar{display:none}}
'''


# The search words of each game, from the lists at the top of the Back Room's gamesearch.js and the phone page's names.
def search_words():
    src = open(os.path.join(BR, 'gamesearch.js')).read()
    phone = open(os.path.join(BR, 'm', 'index.html')).read()

    def block(name):
        m = re.search(r'var ' + name + r' = \{\n(.*?)\n  \};', src, re.S)
        return m.group(1)

    pairs = lambda name: dict(re.findall(r"'([a-z0-9-]+)': '([^']*)'", block(name)))
    old = {k: re.findall(r"'([^']+)'", v) for k, v in re.findall(r"'([a-z0-9-]+)': \[([^\]]*)\]", block('OLD_NAMES'))}
    how = dict(re.findall(r"(\w): '([^']*)'", re.search(r'var HOW_WORDS = \{(.*?)\};', src).group(1)))
    now = dict((f, n.replace("\\'", "'")) for f, n in re.findall(r"^\s*\['([a-z0-9-]+)','((?:[^'\\]|\\.)*)'", phone, re.M))
    keys, plays = pairs('KEYWORDS'), pairs('HOW')
    return {f: {'also': [n for n in [now.get(f)] + old.get(f, []) if n],
                # (this page is public and indexed: no other company's game name on it, so gamesearch.js's LIKE isn't read)
                'words': ' '.join([keys.get(f, '')] + [how.get(c, '') for c in plays.get(f, '')]).strip()}
            for f in set(keys) | set(old) | set(now)}


def hub_card(g, find):
    w = find.get(g['folder'], {'also': [], 'words': ''})
    also = '|'.join(n for n in w['also'] if n != g['name'])
    return card(g).replace('<a class="pg-card"', f'<a class="pg-card" data-also="{e(also)}" data-words="{e(w["words"])}"', 1)


def play_words(games):
    """The word after /#play= for each game: its slug, or the one 404.html turns an old name into."""
    src = open(os.path.join(ROOT, '404.html'), encoding='utf-8').read()
    go = set(' '.join(re.findall(r"'([^']*)'", re.search(r'var GO = \((.*?)\)\.split', src, re.S).group(1))).split())
    old = dict(re.findall(r"'?([a-z0-9-]+)'?: '([a-z0-9-]+)'", re.search(r'var OLD = \{(.*?)\}', src, re.S).group(1)))
    words = {g['slug']: old.get(g['slug'], g['slug']) for g in games}
    lost = [s for s, w in words.items() if w not in go]
    assert not lost, f'not in the GO list in 404.html: {lost}'
    return words


def small_picture(g):
    """Copies the game's 560 x 350 thumbnail (link previews and old browsers use it) and saves it again as WebP, about
    half the size, for the pages themselves. A thumbnail that hasn't changed keeps the WebP it has."""
    src = os.path.join(BR, 'm', 'thumbs', g['folder'] + '.jpg')
    jpg = os.path.join(PLAY, 'img', g['slug'] + '.jpg')
    webp = jpg[:-4] + '.webp'
    if os.path.exists(webp) and os.path.exists(jpg) and filecmp.cmp(src, jpg, shallow=False):
        return
    from PIL import Image
    Image.open(src).convert('RGB').save(webp, 'WEBP', quality=80, method=6)
    shutil.copyfile(src, jpg)   # last, so a run that stops above tries again next time


def webp_source(g):
    return f'<source type="image/webp" srcset="/play/img/{g["slug"]}.webp">'


def card(g):
    return (f'    <a class="pg-card" href="/play/{g["slug"]}/"><picture>{webp_source(g)}<img src="/play/img/{g["slug"]}.jpg" alt="{e(g["name"])} screenshot" '
            f'width="560" height="350" loading="lazy"></picture><div><h3>{e(g["name"])}</h3><p>{e(g["tag"])}</p></div></a>\n')


def main():
    games = json.load(open(os.path.join(PLAY, 'games.json')))
    odd = [g['slug'] for g in games if g['cat'] not in CATS]
    assert not odd, f'no such type in CATS: {odd}'
    words = play_words(games)
    os.makedirs(os.path.join(PLAY, 'img'), exist_ok=True)
    for g in games:
        small_picture(g)
        # the same picture, sharp enough for the big one at the top of the game's page on a computer
        shutil.copyfile(os.path.join(BR, g['folder'], 'preview-1280.webp'), os.path.join(PLAY, 'img', g['slug'] + '-1280.webp'))

    # The hub
    desc = (f'{len(games)} free browser games by ASCoding: shooters, racing, obbies, sports, puzzles and more. Play solo or '
            'online with friends, on a phone or computer.')
    out = HEAD.format(title='Free Browser Games by ASCoding', desc=e(desc), url=COM + '/play/',
                      img=f'{GH}/play/img/{games[0]["slug"]}.jpg', cur=' aria-current="page"')
    out = out.replace('</style>', FIND_CSS + '</style>', 1)
    out += '''  <main>
  <header class="page-head">
    <div class="title">
      <p class="kicker">Free to play</p>
      <h1>Games</h1>
    </div>
    <div class="lead">
      <p class="intro">Every game here is made by the ASCoding team and runs right in the browser, with nothing to install.
      Most can be played alone against bots or online with friends, and they work on computers and phones.</p>
    </div>
  </header>
'''
    find = search_words()
    out += '  <div class="pg-find" id="find"></div>\n'   # find.js fills it
    for c in CATS:
        gs = [g for g in games if g['cat'] == c]
        if not gs:
            continue
        out += f'  <h2 class="pg-cat" id="{c.lower()}">{e(c)} games</h2>\n  <div class="pg-grid">\n'
        out += ''.join(hub_card(g, find) for g in gs) + '  </div>\n'
    out += '''  <section class="pg-about" aria-label="About the games">
    <p>We design each game ourselves: the names, characters, maps, art and sounds are our own, drawn and made in code.
    Many games have online rooms you can share with a code, leaderboards, and a rating for every game with a winner.
    Pick a game above to read how it plays, see its controls and tips, and start playing.</p>
  </section>
'''
    out += FOOT.replace('<script src="/analytics/', '<script src="/gamefind.js?v=20261223b" defer></script>\n<script src="/play/find.js?v=20261225a" defer></script>\n<script src="/analytics/', 1)
    open(os.path.join(PLAY, 'index.html'), 'w').write(out)

    # One page per game
    for g in games:
        others = [o for o in games if o['cat'] == g['cat'] and o['slug'] != g['slug']][:3]
        if len(others) < 3:
            others += [o for o in games if o['slug'] != g['slug'] and o not in others][:3 - len(others)]
        # what the game is, in the words people search for ("search" in the JSON); Google cuts a title at about 60
        title = f'{g["name"]}: {g["search"]}' if g.get('search') else f'{g["name"]}: play free online | ASCoding Games'
        assert len(title) <= 60, f'title over 60 characters: {title}'
        d = f'{g["name"]} is a free {g["cat"].lower()} game you can play in your browser. {g["tag"]}'
        out = HEAD.format(title=e(title), desc=e(d), url=f'{COM}/play/{g["slug"]}/', img=f'{GH}/play/img/{g["slug"]}.jpg', cur='')
        out += f'''  <main>
  <header class="page-head">
    <div class="title">
      <p class="kicker"><a href="/play/#{g["cat"].lower()}" style="color:inherit">{e(g["cat"])} game</a></p>
      <h1>{e(g["name"])}</h1>
    </div>
    <div class="lead">
      <p class="intro">{e(g["tag"])}</p>
      <p class="pg-meta">Players: {e(g["players"])} · Free · Runs in the browser</p>
    <div class="pg-actions"><a class="btn primary" href="/#play={words[g["slug"]]}">Play {e(g["name"])}</a><a class="btn" href="/play/">All games</a></div>
    </div>
    <picture><source media="(min-width:700px) and (hover:hover)" type="image/webp" srcset="/play/img/{g["slug"]}-1280.webp">{webp_source(g)}<img class="pg-hero" src="/play/img/{g["slug"]}.jpg" alt="{e(g["name"])} gameplay screenshot" width="560" height="350"></picture>
  </header>
  <article class="pg-body">
    <section class="wide">
    <h2>About {e(g["name"])}</h2>
    <p>{e(g["about"])}</p>
    </section>
    <section>
    <h2>How to play</h2>
    <ol>
''' + ''.join(f'      <li>{e(s)}</li>\n' for s in g['how']) + f'''    </ol>
    </section>
    <section>
    <h2>Controls</h2>
    <p>{e(g["controls"])}</p>
    </section>
    <section class="wide">
    <h2>Tips</h2>
    <ul>
''' + ''.join(f'      <li>{e(s)}</li>\n' for s in g['tips']) + f'''    </ul>
    </section>
    <div class="pg-actions"><a class="btn primary" href="/#play={words[g["slug"]]}">Play {e(g["name"])}</a></div>
  </article>
  <h2 class="pg-cat">More games like this</h2>
  <div class="pg-grid">
''' + ''.join(card(o) for o in others) + '  </div>\n' + FOOT
        os.makedirs(os.path.join(PLAY, g['slug']), exist_ok=True)
        open(os.path.join(PLAY, g['slug'], 'index.html'), 'w').write(out)

    print('\n'.join(['/play/'] + [f'/play/{g["slug"]}/' for g in games]))


if __name__ == '__main__':
    main()
