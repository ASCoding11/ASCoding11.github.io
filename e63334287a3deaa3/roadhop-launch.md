# Opening Road Rascals

Road Rascals (`roadhop/`) is an admin-only preview while the owners test it (`window.RH_PREVIEW` at the top of its
`index.html`). Everything it needs to go public is written here, ready to paste. Nothing in this file is live. Opening it
is the owners' decision.

1. `roadhop/index.html`: set `window.RH_PREVIEW` to `false` (that also removes the "Unlock everything" testing switch, and turns on stats.js, the rating and party chat, and
   makes "Copy invite link" use the home page's `#cr-<code>` address) and swap the robots line for:

```html
<meta name="robots" content="index,follow">
<link rel="canonical" href="https://ascoding11.com/e63334287a3deaa3/roadhop/">
```

2. `index.html` here (the Back Room page), Arcade section (`gs-arcade-sec`): paste the card, add 1 to the section's
   "N games" and to the count in the intro line, and add "a road to hop across" to the section's blurb. The blurb and the
   intro have Spanish in `gamesearch.js` and `es.js`; the Spanish words are "una calle que cruzar a saltos".

```html
      <article class="project gc">
        <a class="shot" href="/e63334287a3deaa3/roadhop/" aria-label="Open Road Rascals" tabindex="-1">
          <img src="/e63334287a3deaa3/roadhop/preview.jpg" srcset="/e63334287a3deaa3/roadhop/preview-640.webp 640w, /e63334287a3deaa3/roadhop/preview-1280.webp 1280w, /e63334287a3deaa3/roadhop/preview.jpg 1920w" sizes="auto, (max-width:700px) 100vw, 680px" alt="Road Rascals in play on Maple Row, seen from behind and above: a capybara with an orange on its head lands on a floating maple leaf in the middle of a race, a goose at its side, a cat and a dog to the left and a camel up ahead by the road. A lorry and a red car go by on pale green ground dotted with orange maples and red parasols, with a railway beyond. The race order is listed at the top right." width="1920" height="1200" loading="lazy">
          <span class="gc-genre"><b style="margin:0 6px 0 -4px;padding:1px 6px;border-radius:999px;background:#0d6b52;color:#fff;font-weight:700">New</b>Road hopper</span>
          <span class="gc-cover" aria-hidden="true">Road Rascals</span>
        </a>
        <div class="body">
          <h3>Road Rascals</h3>
          <p class="gc-blurb">Hop across roads, canals and rails. Don’t dawdle.</p>
          <ul class="gc-chips" aria-label="At a glance"><li class="on">Online · up to 8</li><li>Bots</li><li style="color:color-mix(in srgb,#0d6b52 70%,var(--ink));background:color-mix(in srgb,#0d6b52 13%,var(--panel));border-color:color-mix(in srgb,#0d6b52 42%,transparent)">New · Daily course</li></ul>
          <details class="gc-more">
            <summary aria-label="More about Road Rascals"><span aria-hidden="true"></span></summary>
            <div class="gc-info">
              <p class="gc-long">Look both ways, then hop. Cross roads, canals and railways one row at a time while a street sweeper closes in behind you. Hop as far as you can on your own, race five bots, or meet up to seven other players on the same course with the same traffic.</p>
              <ul class="feats">
                <li>Five worlds, each with its own trick: Maple Row’s canal boats and traffic lights, Snowdrop’s sliding ice, the Dusty Mile’s quicksand, Lantern Quay’s sinking pontoons, and Orbit Nine’s walkways and launch pads</li>
                <li>32 characters to unlock with coins you pick up; some change the whole course, like the owl who turns out the lights or the panda who turns the traffic into lunch</li>
                <li>Race to row 60, or play Last one standing, where you can shove each other</li>
                <li>Online for up to 8: Quick match, or a room for friends with an invite link; bots fill the gaps</li>
                <li>A new daily course, the same for everyone, with one ranking and a ghost to chase</li>
                <li>Missions, and a marker on the course where your best run ended</li>
                <li>2 players on one keyboard, first to 3</li>
              </ul>
              <p class="note">Arrow keys or WASD on a computer. On a phone, tap to hop and swipe to go another way. Your coins, characters and bests save in this browser.</p>
            </div>
          </details>
          <div class="actions">
            <a class="btn primary" href="/e63334287a3deaa3/roadhop/" data-invite="cr">▶ Play</a>
          </div>
        </div>
      </article>
```

3. `es.js`: add

```js
    // Road Rascals
    "Open Road Rascals": "Abrir Road Rascals",
    "More about Road Rascals": "Más sobre Road Rascals",
    "Road hopper": "Cruzar calles",
    "New · Daily course": "Nuevo · Recorrido del día",
    "Road Rascals in play on Maple Row, seen from behind and above: a capybara with an orange on its head lands on a floating maple leaf in the middle of a race, a goose at its side, a cat and a dog to the left and a camel up ahead by the road. A lorry and a red car go by on pale green ground dotted with orange maples and red parasols, with a railway beyond. The race order is listed at the top right.": "Road Rascals en juego en Paseo del Arce, visto desde atrás y arriba: una capibara con una naranja en la cabeza cae sobre una hoja de arce flotante en plena carrera, con un ganso al lado, un gato y un perro a la izquierda y un camello más adelante junto a la calle. Pasan un camión y un coche rojo entre arces naranjas y sombrillas rojas sobre un suelo verde pálido, con una vía de tren al fondo. El orden de la carrera aparece arriba a la derecha.",
    "Hop across roads, canals and rails. Don’t dawdle.": "Cruza calles, canales y vías a saltos. Sin entretenerte.",
    "Look both ways, then hop. Cross roads, canals and railways one row at a time while a street sweeper closes in behind you. Hop as far as you can on your own, race five bots, or meet up to seven other players on the same course with the same traffic.": "Mira a ambos lados y salta. Cruza calles, canales y vías de tren fila a fila mientras una barredora se te echa encima. Llega lo más lejos que puedas a solas, corre contra cinco bots o juega con hasta siete personas más en el mismo recorrido y con el mismo tráfico.",
    "Five worlds, each with its own trick: Maple Row’s canal boats and traffic lights, Snowdrop’s sliding ice, the Dusty Mile’s quicksand, Lantern Quay’s sinking pontoons, and Orbit Nine’s walkways and launch pads": "Cinco mundos, cada uno con su truco: barcos y semáforos en Paseo del Arce, hielo que resbala en Copo Blanco, arenas movedizas en la Milla Polvorienta, pontones que se hunden en Muelle Farol, y cintas y plataformas de despegue en Órbita Nueve",
    "32 characters to unlock with coins you pick up; some change the whole course, like the owl who turns out the lights or the panda who turns the traffic into lunch": "32 personajes que se desbloquean con las monedas que recoges; algunos cambian todo el recorrido, como el búho que apaga las luces o el panda que convierte el tráfico en almuerzo",
    "Race to row 60, or play Last one standing, where you can shove each other": "Corre hasta la fila 60, o juega a El último en pie, donde pueden empujarse",
    "Online for up to 8: Quick match, or a room for friends with an invite link; bots fill the gaps": "En línea para hasta 8: Partida rápida o una sala para amigos con enlace; los bots completan los huecos",
    "A new daily course, the same for everyone, with one ranking and a ghost to chase": "Un recorrido nuevo cada día, igual para todos, con un solo ranking y un fantasma que perseguir",
    "Missions, and a marker on the course where your best run ended": "Misiones, y una marca en el recorrido donde terminó tu mejor partida",
    "2 players on one keyboard, first to 3": "2 jugadores en un teclado, a 3 rondas",
    "Arrow keys or WASD on a computer. On a phone, tap to hop and swipe to go another way. Your coins, characters and bests save in this browser.": "Flechas o WASD en una computadora. En un teléfono, toca para saltar y desliza para ir a otro lado. Tus monedas, personajes y récords se guardan en este navegador.",
    "Hop across roads, canals and rails, alone or online against up to seven others. Don’t dawdle.": "Cruza calles, canales y vías a saltos, a solas o en línea contra hasta siete rivales. Sin entretenerte.",
```

4. `m/index.html`: add the row to the arcade group of `GROUPS`, and `cr:'roadhop'` to `PREFIX`. The thumbnail is already in
   `m/thumbs/`.

```js
      ['roadhop','Road Rascals','Hop across roads, canals and rails, alone or online against up to seven others. Don’t dawdle.',0],
```

5. `index.html` at the site root: in the invite chain (`data-invite`), add `/^cr-/.test(room)?'cr':` before the last test.
6. `404.html`: add `road-rascals roadhop` to `GO`.
7. `gamesearch.js`: add the search words, and `'roadhop': 'os2'` to `HOW`.

```js
    'roadhop': 'road crossing cross street traffic hop hopper jump cars trains animals endless arcade race',
```

8. `hot.js`: `cr: ['roadhop', 'Road Rascals']`. `playingnow.js`, in `CAP`: `cr: { m: 8, l: 9000, q: 1 }`. `social.js` and
   `party.js`, one row each:

```js
    { k: 'cr', n: 'Road Rascals', d: 'roadhop', room: ROOM },
    { k: 'cr', n: 'Road Rascals', d: 'roadhop', max: 8, nk: 'roadhop:name' },
```

9. `leaderboard.js`: the entry for `GAMES`, its Spanish, `roadhop: 'best'` in `TOP_PICK` and `roadhop: 50` in `TOP_MIN`.
   `stats.js`: add `'roadhop'` to `RATED`.

```js
    // Road Rascals: best and daily are rows hopped in one run (a hop takes an eighth of a second, and the courses get hard long
    // before the limit here); wins are online rounds with another person in them, botwins rounds against Normal or Hard bots.
    // The quickest round takes over 15 seconds.
    { d: 'roadhop', n: 'Road Rascals', st: [
      { k: 'elo', l: 'Elo', f: 'elo', lo: 100, hi: 3000 },
      { k: 'best', l: 'Best run', chip: 'Best run', f: 'n', u: 'row', hi: 5000 },
      { k: 'daily', l: 'Best daily course run', chip: 'Daily best', f: 'n', u: 'row', hi: 5000 },
      { k: 'wins', l: 'Online rounds won (all time)', chip: 'Online wins', f: 'n', u: 'win', rate: 1 / 15 },
      { k: 'botwins', l: 'Rounds won against bots (all time)', chip: 'Bot wins', f: 'n', u: 'win', rate: 1 / 15 }] },
      'Best run': 'Mejor partida', 'Best daily course run': 'Mejor recorrido del día', 'Daily best': 'Récord del día', 'Online rounds won (all time)': 'Rondas en línea ganadas (histórico)', 'Rounds won against bots (all time)': 'Rondas ganadas contra bots (histórico)',
```

10. `miles.js`: the rule and the badge picture.

```js
    'roadhop': { best: { div: 0.5, cap: 1000 }, daily: { div: 1, cap: 300 }, wins: [20, 2000], botwins: [5, 750] },
    'roadhop': { c: '#0D6B52', e: '<path d="M2.6 12.6h10.8" stroke="#fff" stroke-width="1.3" stroke-dasharray="2.4 1.5"/><path d="M4 10.2C5 4.6 11 4.6 12 10.2" fill="none" stroke="#fff" stroke-width=".9" stroke-dasharray="1.2 1.2"/><rect x="5.6" y="4.6" width="4.8" height="4.8" rx="1.2" fill="#C98B52"/><circle cx="8" cy="4" r="1.5" fill="#FF9A2E"/>' },
```

11. `sitemap.xml` (with the day's date) and `_routes.json` (`"/play/road-rascals/"`):

```xml
  <url><loc>https://ascoding11.github.io/play/road-rascals/</loc><lastmod>YYYY-MM-DD</lastmod><priority>0.8</priority></url>
  <url><loc>https://ascoding11.github.io/e63334287a3deaa3/roadhop/</loc><lastmod>YYYY-MM-DD</lastmod><priority>0.7</priority></url>
```

12. `play/games.json`: add this, then run `python3 .claude/scripts/gen_play_pages.py`.

```json
{
 "slug": "road-rascals",
 "folder": "roadhop",
 "name": "Road Rascals",
 "cat": "Arcade",
 "players": "1 to 8 online, 2 on one keyboard, or solo",
 "tag": "Hop across roads, canals and railways before the street sweeper catches up.",
 "about": "Road Rascals is a quick arcade game about crossing one more row. You hop a step at a time over traffic, canals and railway lines through five worlds, each with its own trick, from ice that slides you along to pontoons that sink. Play for distance on your own, take on the daily course that everyone shares, race five bots, or meet up to seven other players online on the same course with the same traffic.",
 "how": [
  "Hop forward one row at a time and wait for a gap in the traffic.",
  "Cross water by landing on boats, rafts and floating leaves, and step off before they carry you away.",
  "Keep moving: a street sweeper follows you and speeds up the further you get.",
  "Pick up coins and finish missions to unlock 32 characters."
 ],
 "controls": "Arrow keys or WASD to hop. On a phone, tap to hop forward and swipe to go another way. With two players on one keyboard, one uses WASD and the other the arrows. Keys can be changed.",
 "tips": [
  "Press the next hop while you are still in the air and it happens the moment you land.",
  "The crossing lights flash before every train. If they start, wait a row back.",
  "In Last one standing, hopping into a rival pushes them one step the way you were going."
 ]
}
```

13. What's new: save this as `news/road-rascals.json`. No version or date: the merge adds them.

```json
{
  "kind": "game",
  "title": "Road Rascals: hop across roads, canals and rails",
  "cover": "Hop. Dodge. Don’t dawdle.",
  "games": [
    "Road Rascals:roadhop"
  ],
  "img": "m/thumbs/roadhop.jpg",
  "tags": [
    "Road Rascals",
    "Arcade",
    "Online"
  ],
  "items": [
    "Hop row by row through five worlds, from canal boats on Maple Row to launch pads on Orbit Nine, with a street sweeper right behind you.",
    "Race up to seven other players online on the same course, or shove them in Last one standing. Bots fill the gaps.",
    "Everyone gets the same daily course, with one ranking and a ghost to chase.",
    "Unlock 32 characters with coins you pick up. Some change the whole course: the panda turns the traffic into lunch.",
    "Two of you can play on one keyboard."
  ],
  "es": {
    "Road Rascals: hop across roads, canals and rails": "Road Rascals: cruza calles, canales y vías a saltos",
    "Hop. Dodge. Don’t dawdle.": "Salta. Esquiva. No te entretengas.",
    "Road Rascals": "Road Rascals",
    "Arcade": "Arcade",
    "Online": "En línea",
    "Hop row by row through five worlds, from canal boats on Maple Row to launch pads on Orbit Nine, with a street sweeper right behind you.": "Salta fila a fila por cinco mundos, desde los barcos de Paseo del Arce hasta las plataformas de despegue de Órbita Nueve, con una barredora pisándote los talones.",
    "Race up to seven other players online on the same course, or shove them in Last one standing. Bots fill the gaps.": "Corre en línea contra hasta siete personas en el mismo recorrido, o empújalas en El último en pie. Los bots completan los huecos.",
    "Everyone gets the same daily course, with one ranking and a ghost to chase.": "Todos tienen el mismo recorrido del día, con un solo ranking y un fantasma que perseguir.",
    "Unlock 32 characters with coins you pick up. Some change the whole course: the panda turns the traffic into lunch.": "Desbloquea 32 personajes con las monedas que recoges. Algunos cambian todo el recorrido: el panda convierte el tráfico en almuerzo.",
    "Two of you can play on one keyboard.": "Dos personas pueden jugar en un teclado."
  }
}
```

14. `README.md`: take "preview, admin page only" out of the game's section and out of the "Search engines" list. Remove
    the preview button from the admin page, and update `.claude/agents/road-rascals.md`.
15. Check that `preview.jpg` still looks like the game. If you take a new one, run
    `python3 .github/scripts/previews.py e63334287a3deaa3/roadhop` and remake the thumbnail in `m/thumbs/`.
