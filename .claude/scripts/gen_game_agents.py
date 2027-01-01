#!/usr/bin/env python3
"""Generate one Claude Code subagent per game into .claude/agents/, and the game's team plan into .claude/teams/
(run: python3 .claude/scripts/gen_game_agents.py)."""
import os, re, sys, glob

ROOT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
BR = 'e63334287a3deaa3'
OUT = os.path.join(ROOT, '.claude', 'agents')
TEAMS = os.path.join(ROOT, '.claude', 'teams')
os.makedirs(OUT, exist_ok=True)
os.makedirs(TEAMS, exist_ok=True)

backroom_html = open(os.path.join(ROOT, BR, 'index.html'), encoding='utf-8').read()
phone_html = open(os.path.join(ROOT, BR, 'm', 'index.html'), encoding='utf-8').read()
daily_html = open(os.path.join(ROOT, BR, 'daily', 'index.html'), encoding='utf-8').read()
relay_cfg = open(os.path.join(ROOT, BR, 'netrelay-config.js'), encoding='utf-8').read()
relay_prefixes = set(re.findall(r"\b([a-z]{2}): '", relay_cfg.split('RELAY_PREFIXES = {')[1].split('}')[0]))

invites = dict(re.findall(r'href="/%s/([^/"]+)/"[^>]*data-invite="([a-z]*)"' % BR, backroom_html))

# Back Room folders that are not games of their own (shared data, hubs, admin, redirects).
NOT_GAMES = {'d06440218d1813a3', 'm', 'shop', 'daily', 'wordplay', 'sem-data', 'geo-data',
             'football-data', 'hivefix', 'news', 'schools', 'motionkit', 'motion-lab', 'replays'}
# Agents somebody has since rewritten by hand, with points the code can't show (how to test, what must not break, what
# waits for opening day). They are never written over. Add a folder here after editing its agent by hand.
BY_HAND = {'drift', 'paddock', 'skate', 'surf', 'ski', 'turf', 'roadhop', 'ironveil', 'quarry'}
ARCHIVED = {'starhop', 'quarry', 'kartwheel', 'abyssal', 'hail-mary',
            # daily puzzles archived in November 2026 (off the puzzle lists since the 18th)
            'top-bins', 'crosslet', 'outline', 'sleight', 'scout-report', 'teamsheet', 'deadline-day', 'crossbar',
            'journeyman', 'stat-duel', 'quartets', 'unfurl', 'overland', 'back-four',
            # archived on 10 Dec 2026: four arcade games and four daily puzzles (_docs/games/archived-games.md);
            # Poopdle, Forkful and Halfsky came back on 15 Dec 2026
            'tidewick', 'patchwork-tower', 'flickerwood', 'fourcast', 'warmer'}
ARCHIVED_ABOUT = {
    'quarry': 'Quarry: an endless block world (hills, forests, deserts, snowy peaks) to dig and build in, with crafting, '
              'smelting, a survival mode, a helper drone and shared online worlds under `rooms/qy-<code>` that keep what '
              'was built. three.js, with its own resolution scaler instead of `../autores.js`.',
    'kartwheel': 'Kartwheel: an arcade kart racer for eight racers on four original tracks, with power-slide boosts and '
                 'item gems; online rooms under `rooms/kw-<code>` (on the game relay), bots fill empty karts. Other '
                 'karts are projected forward from their speed rather than drawn through netsmooth.js.',
    'hail-mary': 'Hail Mary: pixel American football for two, four 3-minute quarters, calling plays on offence and '
                 'auto-playing assignments on defence; online rooms under `rooms/hm-<code>` (on the game relay).',
}
EXTRA_PREFIX = {'quarry': 'qy', 'kartwheel': 'kw', 'hail-mary': 'hm', 'rampline': 'rl'}

SHARED_DATA = {
    'wordplay': ['quartets', 'crosslet', 'sleight', 'mainstream'],
    'sem-data': ['nearword', 'warmer'],
    'geo-data': ['hotspot', 'outline', 'unfurl', 'overland'],
    'football-data': ['deadline-day', 'journeyman', 'scout-report', 'crossbar', 'teamsheet',
                      'back-four', 'stat-duel', 'top-bins'],
}
SHARED_BY = {g: d for d, gs in SHARED_DATA.items() for g in gs}
SHARED_BY.update({'fourcast': 'hunch'})  # Fourcast loads Hunch's word lists

# Genre skills from .claude/skills/ worth reaching for, per game.
GENRE = {
    'rumble-karts': ['camera-systems', 'game-feel', 'physics-tuning'],
    'shell-crackers': ['fps-shooter', 'game-ai'],
    'boostball': ['physics-tuning', 'camera-systems', 'game-ai'],
    'coil': ['game-ai'],
    'showdown': ['card-game'],
    'chromaflage': ['camera-systems'],
    'backrooms-1v1': ['fps-shooter', 'game-ai', 'camera-systems'],
    'drop-zone': ['fps-shooter', 'camera-systems', 'game-ai', 'level-design'],
    'ironveil': ['war-game-series', 'fps-shooter', 'game-ai', 'level-design', 'audio-design'],
    'ironwing': ['war-game-series', 'camera-systems', 'game-ai', 'audio-design'],
    'blockstorm': ['fps-shooter', 'game-ai'],
    'sky-duel': ['war-game-series', 'camera-systems', 'game-ai'],
    'spire': ['platformer', 'level-design', 'camera-systems'],
    'turbo-trail': ['platformer', 'level-design'],
    'escapade': ['platformer', 'level-design', 'puzzle'],
    'odd-one-out': ['camera-systems'],
    'tumble-trials': ['platformer', 'physics-tuning'],
    'putterby': ['physics-tuning', 'level-design'],
    'lunge-line': ['game-feel', 'input-systems'],
    'slipstream': ['physics-tuning', 'camera-systems', 'game-ai'],
    'updraft': ['platformer', 'level-design', 'camera-systems'],
    'asteroid-run': ['procedural-gen', 'game-feel'],
    'rollaway': ['procedural-gen', 'physics-tuning'],
    'rampline': ['physics-tuning', 'level-design'],
    'hush-pools': ['game-ai', 'level-design', 'audio-design'],
    'flipline': ['physics-tuning', 'game-feel'],
    'tidewick': ['platformer', 'level-design', 'create-game-assets'],
    'beatvault': ['audio-design', 'level-design'],
    'gridpop': ['puzzle'], 'smooshery': ['puzzle', 'game-feel'], '2048': ['puzzle'], 'stackfall': ['puzzle'],
    'melon-merge': ['puzzle', 'physics-tuning'],
    'patchwork-tower': ['create-game-assets', 'game-feel'],
    'flickerwood': ['game-ai', 'level-design', 'create-game-assets'],
    'lanternhold': ['tower-defense', 'game-ai'],
    'windrow': ['physics-tuning', 'game-feel', 'audio-design'],
    'ebbwork': ['level-design', 'physics-tuning', 'audio-design'],
    'ninefold': ['puzzle'], 'quartets': ['puzzle'], 'crosslet': ['puzzle'], 'sleight': ['puzzle'],
    'poopdle': ['puzzle'], 'back-four': ['puzzle'],
    'starhop': ['game-feel'], 'quarry': ['survival-crafting', 'procedural-gen'],
    'kartwheel': ['physics-tuning', 'camera-systems'], 'hail-mary': ['physics-tuning', 'game-ai'],
    'hemlock': ['game-ai', 'level-design', 'character-animation'],
    'kerfuffle': ['game-feel', 'game-ai', 'input-systems'],
    'sandspike': ['physics-tuning', 'game-ai'], 'glidepuck': ['physics-tuning', 'game-ai'],
    'ringout': ['game-feel', 'game-ai'], 'tread-duel': ['game-ai', 'level-design'],
    'blitzline': ['game-ai', 'camera-systems'], 'fastbreak': ['game-ai', 'camera-systems'],
    'pitchside': ['game-ai', 'camera-systems'], 'fairwild': ['physics-tuning', 'camera-systems', 'game-ai'],
    'blacktie': ['fps-shooter', 'game-ai', 'level-design', 'audio-design'],
    'longhunt': ['fps-shooter', 'game-ai', 'audio-design'], 'longspur': ['open-world-game', 'game-ai'],
    'backrooms-escape': ['game-ai', 'level-design', 'audio-design'],
    'stringwatch': ['game-ai', 'level-design', 'audio-design'], 'wet-paint': ['game-ai', 'level-design'],
    'warzone': ['war-game-series', 'fps-shooter', 'game-ai'],
    'stormrig': ['war-game-series', 'game-ai'], 'thunderwake': ['war-game-series', 'game-ai'],
    'groundbreaker': ['war-game-series', 'game-ai'], 'threeline': ['war-game-series', 'game-ai'],
    'slickwater': ['open-world-game', 'city-streaming', 'vehicle-handling', 'traffic-and-crowds'],
    'bunkfall': ['fps-shooter', 'game-ai'], 'coil': ['game-ai'],
}


def smart_bots():
    """Names of the games on the smart bots plan (_docs/site/smart-bots.md), lower case, from its numbered list."""
    try:
        plan = open(os.path.join(ROOT, '_docs', 'site', 'smart-bots.md'), encoding='utf-8').read()
    except OSError:
        return set()
    names = set()
    for item in re.findall(r'^\d+\. \*\*[^*]+\*\*(.*?)(?=^\d+\. |\n\n)', plan, re.M | re.S):
        for n in re.sub(r'\([^)]*\)', '', ' '.join(item.split())).rstrip('.').split(','):
            if n.strip():
                names.add(n.strip().lower())
    return names


def notes(folder):
    """The game's notes, _docs/games/<folder>.md: (its first paragraph on one line, the other paragraphs)."""
    try:
        parts = open(os.path.join(ROOT, '_docs', 'games', folder + '.md'), encoding='utf-8').read().strip().split('\n\n')
    except OSError:
        return None, []
    # parts[0] is the title. The line with the folder and the way back can come before or after a bold point, so
    # the game's own paragraph is the first one that is neither.
    rest = [p for p in parts[1:] if '[All notes]' not in p]
    first = next((i for i, p in enumerate(rest) if not p.lstrip().startswith('**')), 0)
    if not rest:
        return None, []
    return ' '.join(rest[first].split()), rest[:first] + rest[first + 1:]


def old_agents():
    """Agents already written, by the game folder each one names: {path: (file name, written by hand?)}.
    One whose "What it uses" heading no longer says it was detected from the code was rewritten by hand."""
    out = {}
    for f in sorted(glob.glob(os.path.join(OUT, '*.md'))):
        t = open(f, encoding='utf-8').read()
        m = re.search(r'^- Folder: `([^`]+)/`', t, re.M)
        if m:
            out.setdefault(m.group(1), []).append((os.path.basename(f), '## What it uses (detected from the code)' not in t))
    return out


def overview(text, limit=900):
    """First couple of sentences of a game's notes, cut at a sentence end."""
    if len(text) <= limit:
        return text
    cut = text[:limit]
    best = max(cut.rfind('. '), cut.rfind('.) '), cut.rfind('). '))
    return (cut[:best + 1] if best > 300 else cut.rstrip() + ' …')


def page_title(path):
    try:
        html = open(os.path.join(ROOT, path, 'index.html'), encoding='utf-8').read()
    except OSError:
        return None, ''
    t = re.search(r'<title>([^<]*)', html)
    d = re.search(r'<meta name="description" content="([^"]*)', html)
    title = t.group(1).split(' – ')[0].split(' - ')[0].strip() if t else None
    return title, (d.group(1) if d else '')


def game_code(path):
    """All the game's own code (index.html plus its .js files, without its tests), for feature detection."""
    out = []
    for f in glob.glob(os.path.join(ROOT, path, '**', '*'), recursive=True):
        if os.sep + 'tests' + os.sep in f or f.endswith(('.test.js', '-check.js')):
            continue   # a test that blocks Firebase or names a storage key isn't the game using it
        if f.endswith(('.html', '.js')) and os.path.isfile(f) and os.path.getsize(f) < 6_000_000:
            out.append(open(f, encoding='utf-8', errors='ignore').read())
    return '\n'.join(out)


def file_list(path):
    items = []
    for name in sorted(os.listdir(os.path.join(ROOT, path))):
        full = os.path.join(ROOT, path, name)
        items.append(name + ('/' if os.path.isdir(full) else ''))
    return items


def game_name(text, fallback):
    m = re.match(r'([^(,]+?)\s*[(,]', text or '')
    return m.group(1).strip() if m else fallback


def agent_slug(name, folder):
    s = re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')
    if s and s[0].isdigit():
        s = 'game-' + s
    return s or folder


# The parts a whole game is made of, for its team plan: (key, title, file names that belong to it, who takes it, skills).
# A file goes to the first part whose words match the start of its name; the rest stay with the game's own agent.
PARTS = [
    ('words', 'Words and Spanish', r'es|lang|i18n|words?|text', 'a `checker` for the Spanish, the game\'s agent for new lines', []),
    ('shop', 'Shop, locker and looks players pick', r'locker|shop|garage|store|cosmetics', 'a `builder`', ['game-ui-ux']),
    ('sound', 'Sound and music', r'audio|sound|sfx|music', 'a `builder`', ['audio-design']),
    ('online', 'Online play', r'net|mp|online|rooms?|relay|lobby', 'a `builder`, and it waits for an owner', []),
    ('bots', 'Computer-controlled characters', r'ai|bots?|brain|choose|enemy|enemies|squad|flank|nerve|goals|crew|guards?',
     'a `builder`', ['game-ai', 'ai-behavior-trees-utility-ai']),
    ('screens', 'Controls, screens and phones', r'hud|ui|menus?|input|controls|touch|keys|title|howto|screens?',
     'a `builder`', ['game-ui-ux', 'input-systems']),
    ('levels', 'Levels, places and content', r'levels?|maps?|tracks?|places?|missions|worlds?|arenas?|courses?|stages?|ground|'
     r'cover|bank|puzzles|data|hunts|animals|cars|isles|circuits', 'a `builder`, under the design lead', ['level-design']),
    ('looks', 'Looks: models, textures and effects', r'models?|geo|tex|texgen|gfx|fx|looks?|art|body|cast|figure|shapes?|pix|'
     r'render|post|sky|skyline|flora|fauna|fur|stones|props|scenery|view|draw|ragdoll|glove|arms|wounds|weather|cine|'
     r'fighters|rider|gear|sleepers|kit|gunmodel|blast|basebody|guardwear|style|css',
     'a `builder`, under the design lead', ['game-graphics', 'game-models']),
]
PART_TITLE = {p[0]: p[1] for p in PARTS}
STORAGE_KEY = re.compile(r"localStorage\.(?:getItem|setItem)\(\s*['\"]([A-Za-z0-9:_.-]{3,40})['\"]")


def split_parts(path):
    """The game's own files, sorted into PARTS by name: {key: [files]} and the files left over."""
    found, rest = {}, []
    base = os.path.join(ROOT, path)
    for full in sorted(glob.glob(os.path.join(base, '**', '*'), recursive=True)):
        rel = os.path.relpath(full, base).replace(os.sep, '/')
        if not os.path.isfile(full) or not rel.endswith(('.js', '.html', '.css', '.json')) or rel.startswith('tests/'):
            continue
        if rel.endswith(('.test.js', '-check.js')) or '/tools/' in '/' + rel:
            continue
        stem = re.split(r'[-._]', os.path.basename(rel).lower())[0]
        top = rel.split('/')[0].lower() if '/' in rel else ''
        # a folder named for a part (bank/, levels/) puts everything in it there; otherwise the file's own name decides
        word = top if top not in ('', 'js', 'env') and any(re.fullmatch(p[2], top) for p in PARTS) else stem
        key = next((p[0] for p in PARTS if re.fullmatch(p[2], word)), None)
        if key:
            found.setdefault(key, []).append(rel)
        else:
            rest.append(rel)
    return found, rest


def name_files(files, limit=8):
    """A short list of files; a folder with many files is named once."""
    out = []
    for f in files:
        top = f.split('/')[0] + '/' if '/' in f and f.split('/')[0] not in ('js', 'env') else f
        if top not in out:
            out.append(top)
    more = len(out) - limit
    return ', '.join('`%s`' % f for f in out[:limit]) + (' and %d more' % more if more > 0 else '')


def old_teams():
    """Team plans already written, by the game folder each one names: {path: [file names]}."""
    out = {}
    for f in sorted(glob.glob(os.path.join(TEAMS, '*.md'))):
        m = re.search(r'^`([^`]+)/` · ', open(f, encoding='utf-8').read(), re.M)
        if m:
            out.setdefault(m.group(1), []).append(os.path.basename(f))
    return out


def team_plan(name, slug, path, folder, code, prefix, bots, three, uses):
    """The team plan for one game: its parts, who takes each, the seats, the checks and what waits for an owner."""
    found, rest = split_parts(path)
    online = prefix is not None and 'Firebase' in ' '.join(uses)
    has = {
        'words': 'words' in found or 'lang.js' in code,
        'shop': 'shop' in found or 'gameshop.js' in code,
        'sound': 'sound' in found or 'AudioContext' in code,
        'online': online,
        'bots': bots or 'bots' in found,
        'screens': True,
        'levels': 'levels' in found or bool(re.search(r'\b(LEVELS|TRACKS|MAPS|COURSES|STAGES|MISSIONS|WORLDS|ARENAS)\b', code)),
        'looks': True,
    }
    tests = sorted(os.path.relpath(f, os.path.join(ROOT, path)).replace(os.sep, '/')
                   for f in glob.glob(os.path.join(ROOT, path, '**', '*.js'), recursive=True)
                   if '/tests/' in f.replace(os.sep, '/') or f.endswith(('.test.js', '-check.js')))
    one_file = sum(len(v) for v in found.values()) + len(rest) <= 4
    L = ['# %s: team plan' % name, '',
         '`%s/` · agent `%s` · notes `_docs/games/%s.md` · how teams run: `.claude/skills/agent-team/SKILL.md`' % (path, slug, folder), '',
         'For the director (the main session), when a job on %s is big enough for a team. It covers the **whole game**: '
         'rules, looks, levels, sound, online play, controls, words, and the characters the computer plays. Pick the parts '
         'the job touches and leave the other seats empty. Written by `.claude/scripts/gen_game_agents.py` from the game\'s '
         'files, so edits here are replaced the next time it runs: change the script, or the game.' % name, '']

    L += ['## The parts of this game', '']
    own = name_files(rest) if rest else '`index.html`'
    L += ['- **Rules and structure:** %s. Taken by `%s`, the game\'s own agent, with anything no other part claims.' % (own, slug)]
    for key, title, _, who, skills in PARTS:
        if not has[key]:
            continue
        files = name_files(found[key]) if key in found else 'inside `index.html`' if one_file else 'spread through the files above'
        extra = ''
        if key == 'online' and prefix:
            extra = ' Rooms under `rooms/%s-<code>`; test with two windows in one private room.' % prefix
        if key == 'bots' and bots:
            extra = ' On the smart bots plan, `_docs/site/smart-bots.md`.'
        if key == 'looks' and not three:
            title = 'Looks: drawing, layout and effects'
        L += ['- **%s:** %s. Taken by %s.%s%s' % (title, files, who, extra,
              (' Skills: %s.' % ', '.join('`%s`' % k for k in skills)) if skills else '')]
    if three:
        L += ['- **Speed:** frame rate and load time on a phone and on a slow laptop. Taken by a `builder`. Skills: '
              '`game-performance`. No more than two browsers at once across the team.']
    L += ['']
    if one_file:
        L += ['Nearly all of it is one file, so two agents can\'t edit at once: the build lead gives `index.html` to one '
              'builder at a time, or gives each a worktree of their own and joins the parts.', '']

    big = three or online
    L += ['## Size', '']
    if big:
        L += ['- **Up to ten** when the job is a new mode or a major rebuild: %s is %s, which the `agent-team` skill counts '
              'as intensive. Up to ten Haiku checkers on top.' % (name, ' and '.join(
                  w for w, on in (('3D', three), ('played live online', online)) if on)),
              '- **Up to four** for everything else, with up to three checkers.']
    else:
        L += ['- **Up to four**, with up to three Haiku checkers. It is neither 3D nor played live online, so it only counts '
              'as intensive when an owner says so.']
    L += ['- A small fix, a text change or a question gets no team: `%s` alone.' % slug, '']

    # Who is on the team. Three levels, as the agent-team skill sets them: the director (the main session), the leads
    # who manage, and the specialists who do the work. Each member is (seat, agent, model, manager, lines about the job).
    DONE = {
        'looks': 'it looks right at a laptop size and both phone sizes, it fits what the game is based on (blocky stays '
                 'blocky, real stays real), and everything is still made in code',
        'levels': 'every level, place or question it touched can be reached and finished, and nothing that was saved '
                  'for an old one is lost',
        'online': 'two windows in one private room stay in step, a guest joining late sees the same match, and what is '
                  'sent keeps the form older pages expect. It waits for an owner before merging',
        'bots': 'they know only what a player in their place could know, stay beatable, and Easy has not got harder',
        'sound': 'it is made in code with Web Audio, nothing is downloaded, and mute and volume still work',
        'screens': 'touch controls show only on touch screens with nothing overlapping upright or sideways, and the '
                   'keyboard-and-mouse version is unchanged on computers',
    }
    part_files = lambda k: name_files(found[k]) if k in found else ('`index.html`, in turn with the others' if one_file
                                                                    else 'the part of the shared files the build lead gives it')
    part_skills = {p[0]: p[4] for p in PARTS}
    order = [('looks', 'Looks'), ('levels', 'Levels and places'), ('online', 'Online play'), ('bots', 'Bots'),
             ('sound', 'Sound'), ('screens', 'Controls and phones')]
    taken = [(t, k) for k, t in order if has[k] and (k in found or k in ('online', 'bots') or (k == 'looks' and three))][:4] if big else []
    seated = {k for _, k in taken}
    folded = [PART_TITLE[k].split(':')[0].lower() for k in PART_TITLE if has[k] and k not in seated and k != 'words']
    boss = {'looks': 'Design lead', 'levels': 'Design lead'}
    design = big and any(k in ('looks', 'levels') for k in seated)

    members = [
        ('Build lead', '`build-lead`', 'Opus', 'the director',
         ['Plans the job, gives each file one owner, checks each part and hands the whole to the quality lead.',
          ('Nearly everything is in `index.html`, so it sets the order builders take the file in, or gives each a worktree.'
           if one_file else 'The parts have files of their own, so tasks on different parts can run at the same time.')]),
        ('Quality lead', '`quality-lead`', 'Fable', 'the director, never the build lead',
         ['Decides what proves the job, measures the game before anything changes, and says whether it passes.',
          ('Starts from the game\'s own tests.' if tests else 'The game has no tests yet, so the first thing it writes is one.')
          + (' At most two browsers at once.' if three else '')]),
    ]
    if design:
        members.append(('Design lead', '`design-lead`', 'Opus', 'the director',
                        ['Decides the look, the feel, the levels and the words when the job changes them, and what players '
                         'should notice. Sits out a job that changes none of them.']))
    members.append(('The game', '`%s`' % slug, 'Sonnet', 'the build lead',
                    ['Files: %s.' % own,
                     'Takes the rules and structure' + (', and the parts without a seat of their own: %s.' % '; '.join(folded) if folded else '.'),
                     'Done means: the job works, and every storage path, room prefix and saved-data format is as it was.']))
    for t, k in taken:
        members.append((t, '`builder`', 'Sonnet', 'the ' + boss.get(k, 'Build lead').lower(),
                        ['Files: %s.' % part_files(k)]
                        + (['Skills: %s.' % ', '.join('`%s`' % s for s in part_skills[k])] if part_skills[k] else [])
                        + ['Done means: %s.' % DONE[k]]))
    if big:
        members.append(('First-time player', '`builder`', 'Sonnet', 'the quality lead',
                        ['Has not seen the work. Plays the finished game as a beginner on a phone and on a laptop and says where '
                         'it is confusing, unfair or broken. Changes no files.']))
    members.append(('Reviewer', '`reviewer`', 'Opus', 'the quality lead',
                    ['Has not seen the work. Reads the finished change last, against `CLAUDE.md` and this plan, and changes nothing.']))
    checks = ['the notes and `README.md` match the change', 'the rules in `CLAUDE.md` are kept']
    if has['words']:
        checks.insert(0, 'every new line has its Spanish')
    if tests:
        checks.insert(0, 'the game\'s tests still pass')

    L += ['## The team', '',
          '%d members%s, in three levels. The director is the main session; the members below are launched from the agents '
          'named, each with its entry here as its brief. Leave a seat empty when the job doesn\'t touch its part.'
          % (len(members), ' (three leads and %d specialists)' % (len(members) - 3) if design else ''), '']
    under = lambda who: [m[0] for m in members if m[3].startswith('the ' + who.lower())]
    chart = ['Director (the main session)']
    leads = [m[0] for m in members if m[3].startswith('the director')]
    for i, lead in enumerate(leads):
        mine = under(lead) + (['checkers'] if lead == 'Quality lead' else [])
        chart.append('%s %s: %s' % ('└─' if i == len(leads) - 1 else '├─', lead, ', '.join(mine) if mine else 'no one of its own'))
    L += ['```'] + chart + ['```', '']
    for seat, agent_name, model, manager, about in members:
        L += ['**%s** (%s, %s; answers to %s)' % (seat, agent_name, model, manager)] + ['- ' + a for a in about] + ['']
    L += ['**Checkers** (`checker`, Haiku; answer to the quality lead): up to %s, started only for a check that is needed. '
          'They carry out checks a lead designed and never decide whether something passed: %s.'
          % ('ten' if big else 'three', '; '.join(checks)), '']
    if big:
        L += ['**For a job of four,** keep the build lead, the quality lead, `%s` and the reviewer; the design lead takes the '
              'reviewer\'s place when looks, levels or words are the main thing.' % slug, '']
    else:
        L += ['The design lead (`design-lead`, Opus) takes the reviewer\'s place when looks, levels or words are the main thing.', '']
    L += ['Each specialist is scored out of 100 by its own lead once its work is checked, and the lowest is cut at each '
          'review, as the `agent-team` skill says.', '']

    L += ['## How to check it', '']
    if tests:
        in_dir = [t for t in tests if t.startswith('tests/')]
        named = (['`tests/` (%d files)' % len(in_dir)] if in_dir else []) + ['`%s`' % t for t in tests if t not in in_dir][:6]
        L += ['- Its own tests: %s. The notes say which run with `node` alone and which need the site served.' % ', '.join(named)]
    else:
        L += ['- It has no tests of its own yet. The quality lead writes what proves the change before anyone builds.']
    L += ['- Serve the repo (`python3 -m http.server` from the root) and open `/%s/` at a laptop size, a phone upright and a '
          'phone sideways with touch on; no errors in the console.' % path]
    if online:
        L += ['- Two windows in one private room: both see each other move smoothly, and a guest joining late sees the same match.']
    L += ['']

    waits = []
    if online:
        waits.append('what is sent between players, rooms and hosts (prefix `%s`)' % prefix)
    keys = sorted(set(STORAGE_KEY.findall(code)))
    if keys:
        waits.append('saved data (%s%s)' % (', '.join('`%s`' % k for k in keys[:5]), ' and more' if len(keys) > 5 else ''))
    if 'stats.js' in code:
        waits.append('its stats and leaderboard rows')
    L += ['## What waits for an owner', '']
    if waits:
        L += ['A change to any of these is reviewed with `/code-review`, shown to an owner and merged only on their go-ahead, '
              'as `CLAUDE.md` says: %s. Everything else merges once it is tested.' % '; '.join(waits), '']
    else:
        L += ['Nothing in this game is shared between players or saved in a way the script could see, so a tested change '
              'merges. If the job adds online play, sign-in or saved progress, that part waits for an owner.', '']
    L += ['Only the director commits, opens the one pull request and merges. `.claude/agents/%s.md` has what must stay true.' % slug, '']
    return '\n'.join(L)


games = []
for folder in ['hype-cycle-exchange', 'boxed']:
    games.append((folder, folder, False))
for d in sorted(os.listdir(os.path.join(ROOT, BR))):
    if os.path.isdir(os.path.join(ROOT, BR, d)) and d not in NOT_GAMES and os.path.exists(os.path.join(ROOT, BR, d, 'index.html')):
        games.append((d, '%s/%s' % (BR, d), True))

before = old_agents()
teams_before = old_teams()
on_plan = smart_bots()
plan_found = set()
written, by_hand, renamed = [], [], []
for folder, path, backroom in games:
    text, subs = notes(folder)
    title, meta_desc = page_title(path)
    name = game_name(text, title or folder) if text else (title or folder)
    if folder == '2048':
        name = '2048'
    slug = agent_slug(name, folder)
    if folder == 'backrooms-1v1':
        slug = 'backrooms'
    hand = folder in BY_HAND or any(h for _, h in before.get(path, []))
    if hand:
        by_hand.append((slug, name, path))   # somebody rewrote this agent by hand: leave it exactly as it is
        slug = ([o[:-3] for o, _ in before.get(path, [])] or [slug])[0]   # and its team plan goes by the name it has
    code = game_code(path)
    archived = folder in ARCHIVED
    preview = bool(text and 'preview, admin page only' in text)
    off_lists = bool(text and 'off the puzzle lists' in text)
    off_since = re.search(r'off the puzzle lists since (\d{1,2} [A-Z][a-z]{2} \d{4})', text or '')
    off_since = off_since.group(1) if off_since else '18 Nov 2026'
    prefix = invites.get(folder) if folder in invites else EXTRA_PREFIX.get(folder)
    if prefix == '' and folder != 'rumble-karts':
        prefix = None
    if not prefix and text:
        m = re.search(r'rooms/([a-z]{2})-|prefix `([a-z]{2})`', text)
        if m:
            prefix = m.group(1) or m.group(2)

    uses = []
    r187 = '/lib/three/r187/' in code
    if r187 or 'three.min.js' in code or 'three.module' in code:
        uses.append('three.js r187, the site\'s own copy in `/lib/three/r187/` (one global `THREE`, not ES modules)' if r187
                    else 'three.js (global r128 build from cdnjs, not ES modules)')
        if 'autores.js' in code:
            uses.append('`../autores.js` loaded straight after three.min.js (automatic resolution)')
        elif folder == 'quarry':
            uses.append('its own resolution scaler instead of `../autores.js`')
    elif '<canvas' in code or 'getContext(' in code:
        uses.append('Canvas 2D / plain DOM, no 3D library')
    else:
        uses.append('plain DOM, no canvas engine')
    if 'firebase' in code.lower():
        if folder in ('hype-cycle-exchange', 'boxed', 'trivium'):
            uses.append('Firebase (project `rumblekarts`), Firestore `games` collection')
        elif prefix is not None:
            where = 'rooms/<code>' if folder == 'rumble-karts' else 'rooms/%s-<code>' % prefix
            uses.append('Firebase Realtime Database rooms under `%s`' % where)
        else:
            uses.append('Firebase (shared `rumblekarts` project)')
    if prefix and prefix in relay_prefixes:
        uses.append('the game relay (`../netrelay.js`; prefix `%s` is in `RELAY_PREFIXES` in `netrelay-config.js`), '
                    'falling back to Firebase if the relay address is blanked' % prefix)
    if 'netsmooth' in code:
        uses.append('`../netsmooth.js` for other players (timestamped `ts` updates, drawn from a short history)')
    if 'stats.js' in code:
        uses.append('`../stats.js` for play time / Leaderboards')
    if 'elo.js' in code:
        uses.append('`../elo.js` ratings')
    if 'keybinds.js' in code:
        uses.append('`../keybinds.js` rebindable controls (keep its `keybinds:<id>` storage key)')
    if 'AD_SLOT' in code:
        uses.append('ads via the `AD_SLOT` pattern (leave `AD_SLOT` empty) and `/adrefresh.js`')
    # A daily game writes the record `daily:<slug>` itself, through a shared kit, or is on the Daily Puzzles page's list.
    # (`daily:` alone also matches any object with a key called daily.)
    if re.search(r'''['"`]daily:''', code) or folder in SHARED_BY or re.search(r"slug:\s*'%s'" % re.escape(folder), daily_html):
        uses.append('daily result stored as `daily:<slug>` for the Daily Puzzles page')
    if 'gamechat.js' in code:
        uses.append('`../gamechat.js` in-game chat')
    if 'party.js' in code:
        uses.append('`../party.js` (Parties)')

    shared = SHARED_BY.get(folder)
    in_phone = bool(re.search(r"['\"/]%s['\"/]" % re.escape(folder), phone_html))
    thumb = os.path.exists(os.path.join(ROOT, BR, 'm', 'thumbs', folder + '.jpg'))

    if text:
        ov = overview(text)
    else:
        ov = ARCHIVED_ABOUT.get(folder) or (meta_desc if meta_desc.startswith(name) else ('%s. %s' % (name, meta_desc) if meta_desc else name))

    notes_ref = '`_docs/games/%s.md`' % folder if text else None
    lines = []
    desc = ('Specialist for %s (`%s/`)' % (name, path))
    if archived:
        desc += ', an archived Back Room game'
    desc += ('. Use for any change to %s: bug fixes, new features, balance, graphics, performance, '
             'phone/touch controls%s. Knows its files, storage keys%s and the repo rules that apply to it.'
             % (name, ', online play' if prefix is not None else '',
                (', room prefix `%s`' % prefix) if prefix else ''))
    lines += ['---', 'name: %s' % slug, 'description: %s' % desc.replace('`', ''), 'model: sonnet', '---', '']
    lines += ['You are the specialist for **%s**, a game on Arjun\'s site (ascoding11.github.io). '
              'You make changes to this one game and leave the rest of the repo alone.' % name, '']

    status = []
    if archived:
        status.append('**Archived.** It is off the Back Room page, the phone page (`GROUPS` in `m/index.html`) and the '
                      'Parties list (`GAMES` in `party.js`), but its files, saved data and keybinds still work when the '
                      'folder is opened directly%s. Don\'t put it back on any list unless Arjun asks.'
                      % (', and its prefix stays in the invite routing' if prefix else ''))
    if preview:
        status.append('**Preview, admin page only.** It is gated behind a preview flag set from the admin page, with no '
                      'card, phone row, What\'s new entry or leaderboard. Keep it that way until Arjun opens it.')
    if off_lists:
        status.append('**Off the puzzle lists since %s** (folder kept). It still works when opened directly; '
                      'don\'t put it back on the Daily Puzzles page or the phone page unless Arjun asks.' % off_since)
    if status:
        lines += ['## Status', ''] + ['- ' + s for s in status] + ['']

    lines += ['## What it is', '', ov, '']
    if subs:
        lines += ['Its notes have more detailed points on single areas; read them before touching those areas.', '']

    lines += ['## Where it lives', '']
    lines += ['- Folder: `%s/`: %s' % (path, ', '.join('`%s`' % f for f in file_list(path)))]
    if notes_ref:
        lines += ['- Docs: %s. This is the source of truth for how the game '
                  'works and stores data; read it in full before changing anything, and update it when you change '
                  'behaviour, storage or file layout.' % notes_ref]
    else:
        lines += ['- Docs: there are no notes of its own; see `_docs/games/archived-games.md`, '
                  'then the code itself.']
    if shared:
        users = [g for g, d in SHARED_BY.items() if d == shared and g != folder]
        lines += ['- Shared files: `%s/%s/` (also used by %s). A change there affects those games too, so check them '
                  'as well or keep the change backwards compatible.' % (BR, shared, ', '.join(users) or 'other games')]
    if backroom:
        if folder in invites:
            inv = ('`data-invite="%s"`' % invites[folder]) if invites[folder] else '`data-invite=""`'
            lines += ['- Card: `%s/index.html` (Play button `href="/%s/"` with %s).' % (BR, path, inv)]
        if in_phone and not archived:
            lines += ['- Phone page: %s%s.' % ('a row in `GROUPS` in `%s/m/index.html`' % BR if in_phone else '',
                                               (' and thumbnail `%s/m/thumbs/%s.jpg`' % (BR, folder)) if thumb else '')]
    else:
        lines += ['- Public game: full card in `projects/index.html` and an entry in `sitemap.xml`; it also has a tile on the phone page.']
    bots = name.lower() in on_plan
    lines += ['- Team: `.claude/teams/%s.md` has who takes which part of this game when a job is big enough for a team '
              '(the `agent-team` skill).' % slug]
    if bots:
        plan_found.add(name.lower())
        lines += ['- Bots: its computer-controlled characters are on the smart bots plan, `_docs/site/smart-bots.md` (what every '
                  'game\'s bots should do, the order the games go in, and what must stay as it is). Read it before changing how '
                  'they decide.']
    lines += ['']

    lines += ['## What it uses (detected from the code)', ''] + ['- ' + u for u in uses] + ['']

    keep = [
        'Keep every storage path, room prefix, localStorage key, stats/leaderboard id and saved-data format working '
        'exactly as it is, so players\' saved progress, settings, ratings and invite links carry over. Old names '
        'mentioned above (folder, keys, ids) are kept on purpose: never "tidy" them.',
        'Don\'t change Firebase security rules or the Firebase config, and don\'t create a new Firebase project. '
        'If a change needs storage the rules don\'t allow, stop and say so instead.',
        'Keep the keyboard-and-mouse version unchanged on computers, and keep the touch controls working: shown only '
        'on touch screens, nothing overlapping in portrait or with the phone sideways.',
    ]
    if prefix is not None and folder not in ('rampline',) and 'Firebase' in ' '.join(uses):
        keep.append('Other players must be stamped with `ts` and drawn from a short history of updates '
                    '(`../netsmooth.js` or the game\'s own equivalent), not snapped to the newest one.')
    if backroom:
        # Released games are indexed; secret, preview and archived ones stay hidden. The page's own robots tag says which.
        page = os.path.join(ROOT, path, 'index.html')
        if os.path.exists(page) and '<meta name="robots" content="index,follow">' in open(page, encoding='utf-8').read():
            keep.append('This is a released Back Room game, so search engines may list it: keep `<meta name="robots" '
                        'content="index,follow">`, its canonical link to its ascoding11.com address and its entry in '
                        '`sitemap.xml`. Public pages open it through the home page (`/#play=<word>`), never by linking '
                        'to its folder.')
        else:
            keep.append('This is a Back Room page: keep `<meta name="robots" content="noindex,nofollow,noarchive">`, keep it '
                        'out of `sitemap.xml`, and never link to it from the public pages.')
    keep.append('Write all game text, questions and prompts in your own words; no copyrighted text. No new outside '
                'scripts, trackers or ads.')
    lines += ['## Must stay true', ''] + ['- ' + k for k in keep] + ['']

    work = [
        'Read `CLAUDE.md`, then this game\'s notes (see Docs above), then the code you are about to change. Follow the code where '
        'the docs and the code disagree, and fix the docs.',
        'Make the smallest change that does the job. One feature or fix per pull request; leave unrelated code alone.',
        'Any change players can notice gets its own new file in `%s/news/` (see the README there), with the Spanish for '
        'each line in `es`. Don\'t edit `news.js` or `news-es.js`, and don\'t pick a version or date: that happens when the '
        'pull request is merged.' % BR,
        'Test by serving the repo (`python3 -m http.server` from the repo root) and opening `/%s/` with Playwright '
        '(pre-installed; `require(\'playwright\')`, `chromium.launch()`): a laptop size such as 1366×768, a phone in '
        'portrait (390×844) and sideways (844×390) with touch on. Check the console for errors.%s'
        % (path, ' For online play, open two pages in the same room and check both see each other move smoothly.'
           if prefix is not None else ''),
        'Commit and push only when asked; never open a pull request unless asked. When you do, start the description '
        'with plain-English bullets of what changed and which pages it affects, and call out anything risky.',
    ]
    lines += ['## How to work', ''] + ['%d. %s' % (i + 1, w) for i, w in enumerate(work)] + ['']

    skills = ['game-graphics (looks)', 'game-performance (frame rate, load time)']
    if 'three.js' in ' '.join(uses):
        skills.append('threejs-materials-lighting and `threejs-scene-setup` (they show ES modules: this game loads r187 as '
                      'one global `THREE`)' if r187 else
                      'threejs-materials-lighting and `threejs-scene-setup` (they target r187 ES modules: translate to this '
                      'game\'s r128 global build)')
    skills += GENRE.get(folder, [])
    if bots:
        skills += [k for k in ('game-ai', 'ai-behavior-trees-utility-ai (its bots)') if k.split(' ')[0] not in skills]
    lines += ['## Skills to use', '',
              'Load the ones that fit the task with the Skill tool: %s. General skills often show Godot or Unity code; '
              'translate the idea to plain JavaScript, and where they disagree with `CLAUDE.md` or the repo\'s own skills, '
              'those win.' % ', '.join('`%s`' % s.split(' ')[0] + (' ' + ' '.join(s.split(' ')[1:]) if ' ' in s else '')
                                         for s in skills), '']

    lines += ['When you finish, report what you changed (files and why), how you tested it, and anything you could not '
              'do or that Arjun needs to decide.', '']

    open(os.path.join(TEAMS, slug + '.md'), 'w', encoding='utf-8').write(
        team_plan(name, slug, path, folder, code, prefix, bots, 'three.js' in ' '.join(uses), uses))
    for old in teams_before.get(path, []):
        if old != slug + '.md':
            os.remove(os.path.join(TEAMS, old))
    if hand:
        continue
    fn = os.path.join(OUT, slug + '.md')
    open(fn, 'w', encoding='utf-8').write('\n'.join(lines))
    written.append((slug, name, path, prefix))
    # A renamed game gets an agent under its new name, so the one under its old name goes.
    for old, _ in before.get(path, []):
        if old != slug + '.md':
            os.remove(os.path.join(OUT, old))
            renamed.append((old[:-3], slug))

for w in written:
    print('%-22s %-28s %-40s %s' % w)
print(len(written), 'agents written')
for h in by_hand:
    print('kept as written by hand: %-22s %-28s %s' % h)
for r in renamed:
    print('renamed: %s -> %s' % r)
for n in sorted(on_plan - plan_found - {h[1].lower() for h in by_hand}):
    print('on the smart bots plan but no game has this name:', n)
