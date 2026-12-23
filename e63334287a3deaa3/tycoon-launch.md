# Opening the tycoon games

Idle Woodshop Tycoon (`heartwood/`), Idle Mine Tycoon (`motherlode/`) and Idle Garage Tycoon (`gearhead/`) are admin-only
previews until payments are open to everyone (see `tycoon-gate.js`). Everything they need to go public is written here,
ready to paste. Nothing in this file is live. Opening them is the owners' decision.

**For all three, once:**

1. In `wallet.js` set `PAYMENTS.enabled` to `true` (see "Server wallet" in `README.md` for what must be ready first), and
   in `tycoon-gate.js` set `PREVIEW` to `false`. The gate is shared, so the three games open together.

**For each game:**

2. Its page (`<folder>/index.html`): change `<meta name="robots" content="noindex,nofollow,noarchive">` to the two lines
   given below (indexed, with a canonical link), and take the "admin-only preview" note off the gate's script line.
3. `sitemap.xml`: add its line with the other Back Room games, with the day's date.
4. Back Room page (`index.html`): paste its card in the section named, add 1 to that section's "N games" and to the
   number on its tab button, and add the few words given to the section's blurb (with its Spanish in `es.js`).
5. `es.js`: add its Spanish lines.
6. Phone page (`m/index.html`): add its row to `GROUPS`. Its thumbnail is already in `m/thumbs/`.
7. `404.html`: add its two words to the `GO` list, so ascoding11.com/<name> opens it.
8. Games pages: add its entry to `play/games.json`, run `python3 .claude/scripts/gen_play_pages.py`, and add
   `/play/<slug>/` to `sitemap.xml` and `_routes.json`.
9. What's new: save its entry as one new file in `news/`. No version or date: the merge adds them.
10. Pictures: check that `preview.jpg` still looks like the game. If you take a new one (1920 x 1200), run
    `python3 .github/scripts/previews.py e63334287a3deaa3/<folder>` and remake the 560 x 350 thumbnail in `m/thumbs/`.
11. `README.md`: take "preview, admin page only" out of the game's section and out of the "Search engines" list, and
    remove its preview button from the admin page.

The numbers below (woods, mines, cars, goals) were checked against each game's `js/data.js` on 22 December 2026. Check
them again if the game has changed since.

## Idle Woodshop Tycoon (`heartwood/`, once called Heartwood)

- Back Room section: Arcade (`gs-arcade`). Words for its blurb: "a lumber camp to run".
- Phone page: in the `arcade` group of `GROUPS`.
- `404.html` GO words: `idle-woodshop-tycoon` and `heartwood`.

Page head:

```html
<meta name="robots" content="index,follow">
<link rel="canonical" href="https://ascoding11.com/e63334287a3deaa3/heartwood/">
```

`sitemap.xml`:

```xml
  <url><loc>https://ascoding11.github.io/e63334287a3deaa3/heartwood/</loc><lastmod>YYYY-MM-DD</lastmod><priority>0.7</priority></url>
```

Back Room card:

```html
      <article class="project gc">
        <a class="shot" href="/e63334287a3deaa3/heartwood/" aria-label="Open Idle Woodshop Tycoon" tabindex="-1">
          <img src="/e63334287a3deaa3/heartwood/preview.jpg" srcset="/e63334287a3deaa3/heartwood/preview-640.webp 640w, /e63334287a3deaa3/heartwood/preview-1280.webp 1280w, /e63334287a3deaa3/heartwood/preview.jpg 1920w" sizes="auto, (max-width:700px) 100vw, 680px" alt="Idle Woodshop Tycoon in play, a bright low-poly lumber camp on green grass seen from above: the lumberjack in a red plaid shirt and yellow hat holds a tall stack of logs between the pine trees and the sawmill, helpers carry planks, a straight line of colourful customers waits at a striped counter where a cashier serves them, and dashed yellow upgrade pads stand in groups with YOUR GEAR, CREW and SHOP painted on the ground." width="1920" height="1200" loading="lazy">
          <span class="gc-genre"><b style="margin:0 6px 0 -4px;padding:1px 6px;border-radius:999px;background:#3f6b52;color:#fff;font-weight:700">New</b>Idle arcade</span>
          <span class="gc-cover" aria-hidden="true">Idle Woodshop Tycoon</span>
        </a>
        <div class="body">
          <h3>Idle Woodshop Tycoon</h3>
          <p class="gc-blurb">Chop, saw and serve a line of customers, then hire a crew to run your lumber camp. Just keep them awake.</p>
          <ul class="gc-chips" aria-label="At a glance"><li>Solo</li><li>9 woods</li><li>6 areas</li><li>Saves itself</li></ul>
          <details class="gc-more">
            <summary aria-label="More about Idle Woodshop Tycoon"><span aria-hidden="true"></span></summary>
            <div class="gc-info">
              <p class="gc-long">Stand next to a tree and you chop it by yourself: it wobbles with every hit, crashes down and its logs hop onto the stack on your back. Saw them into planks and serve the customers lining up at your counter, each one asking for their favourite wood. Stand on the yellow pads to hire lumberjacks, carriers, a cashier and more, plant pricier woods and open new areas. Your helpers sometimes nap on the job, so walk over and wake them up, or hire a foreman.</p>
              <ul class="feats">
                <li>Auto-chop with a real swing: every hit wobbles the tree, and the last one sends it crashing down</li>
                <li>A line of customers at your counter, each asking for a wood and paying more for the fancy ones</li>
                <li>Nine woods to grow, from pine to golden trees and starwood, each worth far more than the last</li>
                <li>Six areas to open, from the Sunny Meadow to Frost Ridge and Ember Canyon</li>
                <li>Hire lumberjacks, carriers, a cashier, a forklift driver and a foreman, each one bought on its own pad</li>
                <li>Helpers who nap or play on their phones: walk over to wake them for a burst of speed</li>
                <li>Build a treehouse with your own hands, piece by piece, in the woods you choose, and ride its zip line across the camp</li>
                <li>Your helpers keep earning at half speed while you're away, for up to 3 hours</li>
                <li>Start a new camp for Legacy points that raise all your income for good</li>
              </ul>
              <p class="note">WASD or the arrow keys to walk, or hold the mouse button and point. On a phone, drag anywhere for a joystick. Works either way up. Pick Low, Medium or High graphics in Settings.</p>
            </div>
          </details>
          <div class="actions">
            <a class="btn primary" href="/e63334287a3deaa3/heartwood/">▶ Play</a>
          </div>
        </div>
      </article>
```

Spanish for the card and the phone row (`es.js`):

```js
    "Open Idle Woodshop Tycoon": "Abrir Idle Woodshop Tycoon",
    "More about Idle Woodshop Tycoon": "Más sobre Idle Woodshop Tycoon",
    "Idle arcade": "Arcade idle",
    "New · Idle arcade": "Nuevo · Arcade idle",
    "Chop, saw and serve a line of customers, then hire a crew to run your lumber camp. Just keep them awake.": "Tala, corta y atiende una fila de clientes, y luego contrata un equipo que lleve tu aserradero. Eso sí, que no se duerma.",
    "9 woods": "9 maderas",
    "6 areas": "6 zonas",
    "Stand next to a tree and you chop it by yourself: it wobbles with every hit, crashes down and its logs hop onto the stack on your back. Saw them into planks and serve the customers lining up at your counter, each one asking for their favourite wood. Stand on the yellow pads to hire lumberjacks, carriers, a cashier and more, plant pricier woods and open new areas. Your helpers sometimes nap on the job, so walk over and wake them up, or hire a foreman.": "Acércate a un árbol y lo talas sin más: se sacude con cada golpe, cae con estruendo y sus troncos saltan a la pila de tu espalda. Córtalos en tablones y atiende a los clientes que hacen fila en tu mostrador, cada uno con su madera favorita. Párate en las placas amarillas para contratar leñadores, cargadores, un cajero y más, plantar maderas más caras y abrir zonas nuevas. A veces tus ayudantes se duermen en el trabajo: acércate a despertarlos o contrata un capataz.",
    "Auto-chop with a real swing: every hit wobbles the tree, and the last one sends it crashing down": "Tala automática con hachazos de verdad: cada golpe sacude el árbol y el último lo derriba",
    "A line of customers at your counter, each asking for a wood and paying more for the fancy ones": "Una fila de clientes en tu mostrador: cada uno pide una madera y paga más por las finas",
    "Nine woods to grow, from pine to golden trees and starwood, each worth far more than the last": "Nueve maderas para cultivar, del pino a los árboles dorados y la madera estelar, cada una mucho más valiosa que la anterior",
    "Six areas to open, from the Sunny Meadow to Frost Ridge and Ember Canyon": "Seis zonas para abrir, de la pradera a Cresta Helada y el Cañón de Brasas",
    "Hire lumberjacks, carriers, a cashier, a forklift driver and a foreman, each one bought on its own pad": "Contrata leñadores, cargadores, un cajero, un montacarguista y un capataz, cada uno en su propia placa",
    "Helpers who nap or play on their phones: walk over to wake them for a burst of speed": "Ayudantes que se duermen o miran el móvil: acércate a despertarlos y trabajarán más rápido un rato",
    "Build a treehouse with your own hands, piece by piece, in the woods you choose, and ride its zip line across the camp": "Construye con tus manos una casa del árbol, pieza a pieza y de la madera que elijas, y cruza el campamento en su tirolina",
    "Your helpers keep earning at half speed while you're away, for up to 3 hours": "Tus ayudantes siguen ganando a media velocidad mientras no estás, hasta 3 horas",
    "Start a new camp for Legacy points that raise all your income for good": "Empieza un campamento nuevo y gana puntos de Legado que suben tus ingresos para siempre",
    "WASD or the arrow keys to walk, or hold the mouse button and point. On a phone, drag anywhere for a joystick. Works either way up. Pick Low, Medium or High graphics in Settings.": "WASD o las flechas para caminar, o mantén pulsado el botón del mouse y apunta. En el móvil, arrastra en cualquier parte para usar un joystick. Funciona en vertical y en horizontal. Elige gráficos bajos, medios o altos en Ajustes.",
    "Chop trees, serve a line of customers and hire a lumber crew. Just keep them awake.": "Tala árboles, atiende una fila de clientes y contrata un equipo de leñadores. Eso sí, que no se duerma.",
    "Idle Woodshop Tycoon in play, a bright low-poly lumber camp on green grass seen from above: the lumberjack in a red plaid shirt and yellow hat holds a tall stack of logs between the pine trees and the sawmill, helpers carry planks, a straight line of colourful customers waits at a striped counter where a cashier serves them, and dashed yellow upgrade pads stand in groups with YOUR GEAR, CREW and SHOP painted on the ground.": "Idle Woodshop Tycoon en juego, un aserradero alegre de pocos polígonos visto desde arriba: el leñador de camisa roja a cuadros y gorro amarillo está junto a la sierra, los ayudantes llevan pilas altas de troncos desde los pinos, una fila de clientes de colores espera en un mostrador a rayas donde atiende un cajero, y hay placas amarillas de mejora agrupadas con YOUR GEAR, CREW y SHOP pintados en el suelo.",
```

Phone row:

```js
      ['heartwood','Idle Woodshop Tycoon','Chop trees, serve a line of customers and hire a lumber crew. Just keep them awake.',0],
```

Games page (`play/games.json`):

```json
{
 "slug": "idle-woodshop-tycoon",
 "folder": "heartwood",
 "name": "Idle Woodshop Tycoon",
 "cat": "Arcade",
 "players": "1",
 "tag": "Chop, saw and sell your way from one pine tree to a lumber camp that runs itself.",
 "about": "Idle Woodshop Tycoon is a bright 3D idle game you play by walking around. Stand next to a tree and your lumberjack chops it, carry the logs to the sawmill, then serve the customers waiting at your counter. The money builds a bigger camp: helpers, new woods and six areas to open.",
 "how": [
  "Stand next to a tree to chop it, then carry the logs to the blue spot at the sawmill.",
  "Pick up the planks and stand at the counter to serve the line, then collect the cash pile.",
  "Stand on a yellow pad to pay for it: helpers, better gear, new woods and new areas."
 ],
 "controls": "WASD or the arrow keys to walk, or hold the mouse button and point. On a phone, drag anywhere for a joystick.",
 "tips": [
  "Hire a lumberjack and a carrier early, because they keep working while you serve.",
  "A cashier banks the money for you, so you never have to walk to the cash pile again."
 ]
}
```

What's new (`news/idle-woodshop-tycoon.json`):

```json
{
  "kind": "game",
  "title": "New game: Idle Woodshop Tycoon",
  "games": [
    "Idle Woodshop Tycoon:heartwood"
  ],
  "img": "m/thumbs/heartwood.jpg",
  "tags": [
    "Idle Woodshop Tycoon",
    "Idle arcade"
  ],
  "items": [
    "Walk up to a tree and your axe chops it by itself. Every hit wobbles it, then TIMBER!",
    "Saw the logs into planks and serve the line of customers at your counter.",
    "Grow nine woods, from pine to golden trees and starwood, each worth far more than the last.",
    "Hire lumberjacks, carriers, a cashier and a foreman, and wake up anyone napping on the job.",
    "Play with WASD, the mouse or a joystick on your phone."
  ],
  "es": {
    "New game: Idle Woodshop Tycoon": "Juego nuevo: Idle Woodshop Tycoon",
    "Idle Woodshop Tycoon": "Idle Woodshop Tycoon",
    "Idle arcade": "Arcade idle",
    "Walk up to a tree and your axe chops it by itself. Every hit wobbles it, then TIMBER!": "Acércate a un árbol y tu hacha lo tala sola. Cada golpe lo sacude y luego ¡ÁRBOL VA!",
    "Saw the logs into planks and serve the line of customers at your counter.": "Corta los troncos en tablones y atiende la fila de clientes en tu mostrador.",
    "Grow nine woods, from pine to golden trees and starwood, each worth far more than the last.": "Cultiva nueve maderas, del pino a los árboles dorados y la madera estelar, cada una mucho más valiosa que la anterior.",
    "Hire lumberjacks, carriers, a cashier and a foreman, and wake up anyone napping on the job.": "Contrata leñadores, cargadores, un cajero y un capataz, y despierta a quien se duerma en el trabajo.",
    "Play with WASD, the mouse or a joystick on your phone.": "Juega con WASD, el mouse o un joystick en el teléfono."
  }
}
```

## Idle Mine Tycoon (`motherlode/`, once called Motherlode)

- Back Room section: Arcade (`gs-arcade`). Words for its blurb: "a mine to dig deeper".
- Phone page: in the `arcade` group of `GROUPS`.
- `404.html` GO words: `idle-mine-tycoon` and `motherlode`.

Page head:

```html
<meta name="robots" content="index,follow">
<link rel="canonical" href="https://ascoding11.com/e63334287a3deaa3/motherlode/">
```

`sitemap.xml`:

```xml
  <url><loc>https://ascoding11.github.io/e63334287a3deaa3/motherlode/</loc><lastmod>YYYY-MM-DD</lastmod><priority>0.7</priority></url>
```

Back Room card:

```html
      <article class="project gc">
        <a class="shot" href="/e63334287a3deaa3/motherlode/" aria-label="Open Idle Mine Tycoon" tabindex="-1">
          <img src="/e63334287a3deaa3/motherlode/preview.jpg" srcset="/e63334287a3deaa3/motherlode/preview-640.webp 640w, /e63334287a3deaa3/motherlode/preview-1280.webp 1280w, /e63334287a3deaa3/motherlode/preview.jpg 1920w" sizes="auto, (max-width:700px) 100vw, 680px" alt="Idle Mine Tycoon in play, a bright cartoon cross-section of a mine: blue sky, green hills, round trees and pines on the surface, an orange headframe over the lift shaft, and a little minecart train on rails between the warehouse and a yellow truck as coins fly up. Below the grass, tunnels in orange rock where miners in yellow hard hats dig coal and copper beside wooden crates. Green level buttons and manager portraits sit on each part, and the cash counter and the current goal are at the top left." width="1920" height="1200" loading="lazy">
          <span class="gc-genre"><b style="margin:0 6px 0 -4px;padding:1px 6px;border-radius:999px;background:#d9663a;color:#fff;font-weight:700">New</b>Idle tycoon</span>
          <span class="gc-cover" aria-hidden="true">Idle Mine Tycoon</span>
        </a>
        <div class="body">
          <h3>Idle Mine Tycoon</h3>
          <p class="gc-blurb">Tap to dig, hire managers and stack shafts deeper until six mines pour out coins.</p>
          <ul class="gc-chips" aria-label="At a glance"><li>Solo</li><li>6 mines</li><li>Idle</li><li>Saves itself</li></ul>
          <details class="gc-more">
            <summary aria-label="More about Idle Mine Tycoon"><span aria-hidden="true"></span></summary>
            <div class="gc-info">
              <p class="gc-long">A bright idle mining tycoon seen as a cross-section of the mine. Miners dig ore into crates, the lift hauls it up and a minecart runs it to the truck for cash. Hire a manager for every part, catch your crew slacking off and wake them up, and build shafts deeper for richer ore.</p>
              <ul class="feats">
                <li>Six mines, from Sunny Hollow to Prism Deep, with 10 shafts each and 13 ores from coal to opal</li>
                <li>Hire a manager for every shaft, the lift and the minecart, each with a timed power: Dig Rush, Express or Hustle</li>
                <li>Catch slackers napping or on their phones and tap them back to work, hire extra hands for every shaft, then a Foreman, a Supervisor and a break room to keep things running</li>
                <li>Drive a little digger under the mine and dig up six old creatures bone by bone, from a triceratops to a dragon</li>
                <li>Upgrade x1, x10, x50 or Max; every milestone level doubles output and adds miners</li>
                <li>Cash in for Stars that raise all income and buy Star Powers, plus 39 goals and 32 trophies</li>
                <li>Earns while you're away, at half speed, for up to 3 hours, from every part with a manager</li>
                <li>Saves itself in this browser, with export and import in Settings</li>
              </ul>
              <p class="note">Mouse and keyboard, or touch on a phone: scroll or drag to move through the mine, tap a miner to dig, tap a button to upgrade. Works either way up. Pick Low, Medium or High graphics in Settings.</p>
            </div>
          </details>
          <div class="actions">
            <a class="btn primary" href="/e63334287a3deaa3/motherlode/">▶ Play</a>
          </div>
        </div>
      </article>
```

Spanish for the card and the phone row (`es.js`):

```js
    "Open Idle Mine Tycoon": "Abrir Idle Mine Tycoon",
    "More about Idle Mine Tycoon": "Más sobre Idle Mine Tycoon",
    "Idle tycoon": "Magnate idle",
    "New · Idle tycoon": "Nuevo · Magnate idle",
    "Tap to dig, hire managers and stack shafts deeper until six mines pour out coins.": "Toca para cavar, contrata gerentes y abre pozos cada vez más hondos hasta que seis minas suelten monedas sin parar.",
    "6 mines": "6 minas",
    "A bright idle mining tycoon seen as a cross-section of the mine. Miners dig ore into crates, the lift hauls it up and a minecart runs it to the truck for cash. Hire a manager for every part, catch your crew slacking off and wake them up, and build shafts deeper for richer ore.": "Un alegre magnate minero idle visto como un corte de la mina. Los mineros llenan las cajas de mineral, el ascensor lo sube y una vagoneta lo lleva al camión para cobrar. Contrata un gerente para cada parte, pilla a tu equipo holgazaneando y despiértalo, y cava pozos más hondos para sacar mineral más rico.",
    "Six mines, from Sunny Hollow to Prism Deep, with 10 shafts each and 13 ores from coal to opal": "Seis minas, de Hondonada Soleada a Abismo Prisma, con 10 pozos cada una y 13 minerales, del carbón al ópalo",
    "Hire a manager for every shaft, the lift and the minecart, each with a timed power: Dig Rush, Express or Hustle": "Contrata un gerente para cada pozo, el ascensor y la vagoneta, cada uno con un poder temporal",
    "Catch slackers napping or on their phones and tap them back to work, hire extra hands for every shaft, then a Foreman, a Supervisor and a break room to keep things running": "Pilla a los vagos durmiendo o con el móvil y tócalos para que vuelvan al trabajo, contrata ayudantes extra para cada pozo, y luego un capataz, una supervisora y una sala de descanso para que todo siga en marcha",
    "Drive a little digger under the mine and dig up six old creatures bone by bone, from a triceratops to a dragon": "Maneja una pequeña excavadora bajo la mina y desentierra hueso a hueso seis criaturas antiguas, de un triceratops a un dragón",
    "Upgrade x1, x10, x50 or Max; every milestone level doubles output and adds miners": "Mejora x1, x10, x50 o Máx; cada nivel clave duplica la producción y suma mineros",
    "Cash in for Stars that raise all income and buy Star Powers, plus 39 goals and 32 trophies": "Canjea por Estrellas que suben todos los ingresos y compran Poderes Estelares, además de 39 objetivos y 32 trofeos",
    "Earns while you're away, at half speed, for up to 3 hours, from every part with a manager": "Gana mientras no estás, a media velocidad, hasta 3 horas, con cada parte que tenga gerente",
    "Saves itself in this browser, with export and import in Settings": "Se guarda solo en este navegador, y puedes exportar e importar en Ajustes",
    "Mouse and keyboard, or touch on a phone: scroll or drag to move through the mine, tap a miner to dig, tap a button to upgrade. Works either way up. Pick Low, Medium or High graphics in Settings.": "Mouse y teclado, o táctil en el móvil: desplázate o arrastra para moverte por la mina, toca a un minero para cavar y un botón para mejorar. Funciona en vertical y en horizontal. Elige gráficos bajos, medios o altos en Ajustes.",
    "Idle Mine Tycoon in play, a bright cartoon cross-section of a mine: blue sky, green hills, round trees and pines on the surface, an orange headframe over the lift shaft, and a little minecart train on rails between the warehouse and a yellow truck as coins fly up. Below the grass, tunnels in orange rock where miners in yellow hard hats dig coal and copper beside wooden crates. Green level buttons and manager portraits sit on each part, and the cash counter and the current goal are at the top left.": "Idle Mine Tycoon en juego, un corte de una mina en dibujos alegres: cielo azul, colinas verdes, árboles redondos y pinos en la superficie, una torre naranja sobre el pozo del ascensor y un trenecito de vagonetas entre el almacén y un camión amarillo mientras saltan monedas. Bajo la hierba, túneles en roca naranja donde mineros con casco amarillo sacan carbón y cobre junto a cajas de madera. Cada parte tiene botones verdes de nivel y retratos de gerentes, y arriba a la izquierda están el dinero y el objetivo actual.",
```

Phone row:

```js
      ['motherlode','Idle Mine Tycoon','Tap to dig, hire managers and stack shafts deeper until six mines pour out coins.',0],
```

Games page (`play/games.json`):

```json
{
 "slug": "idle-mine-tycoon",
 "folder": "motherlode",
 "name": "Idle Mine Tycoon",
 "cat": "Arcade",
 "players": "1",
 "tag": "Dig ore, hire managers and build shafts ten deep across six mines.",
 "about": "Idle Mine Tycoon is an idle mining game drawn as a bright cartoon slice through the ground. Miners dig ore into crates, a lift hauls it up and a minecart runs it to the truck for cash. Tap to get it going, then hire managers so the whole mine runs without you.",
 "how": [
  "Tap a miner to dig, then tap the lift and the minecart to bring the ore up and sell it.",
  "Hire a manager for each part so it runs by itself, and upgrade whichever part is too slow.",
  "Build deeper shafts for richer ore, then open the next mine."
 ],
 "controls": "Mouse and keyboard, or touch: scroll or drag to move through the mine, tap a miner to dig, tap a button to upgrade.",
 "tips": [
  "If a crate or the pile stays full, the next part along is your bottleneck, so upgrade that one.",
  "Milestone levels double what a part makes, so finish the climb to the next one before you spread your cash."
 ]
}
```

What's new (`news/idle-mine-tycoon.json`):

```json
{
  "kind": "game",
  "title": "New game: Idle Mine Tycoon",
  "games": [
    "Idle Mine Tycoon:motherlode"
  ],
  "img": "m/thumbs/motherlode.jpg",
  "tags": [
    "Idle Mine Tycoon",
    "Tycoon"
  ],
  "items": [
    "Tap a miner and coins start flying, then build a mine ten shafts deep.",
    "Miners fill the crates, the lift hauls the ore up and a minecart runs it to the truck, so upgrade whichever part is too slow.",
    "Hire managers for every part and extra hands for every shaft, catch slackers napping on the job and tap them back to work, then hire a Foreman to upgrade for you.",
    "Open six mines, from Sunny Hollow to Prism Deep, dig 13 ores from coal to opal and cash in for Stars.",
    "Bright cartoon art, 39 goals, 32 trophies and touch controls for your phone."
  ],
  "es": {
    "New game: Idle Mine Tycoon": "Juego nuevo: Idle Mine Tycoon",
    "Idle Mine Tycoon": "Idle Mine Tycoon",
    "Tycoon": "Magnate",
    "Tap a miner and coins start flying, then build a mine ten shafts deep.": "Toca a un minero y empiezan a volar monedas; luego construye una mina de diez pozos de profundidad.",
    "Miners fill the crates, the lift hauls the ore up and a minecart runs it to the truck, so upgrade whichever part is too slow.": "Los mineros llenan las cajas, el ascensor sube el mineral y una vagoneta lo lleva al camión, así que mejora la parte que vaya demasiado lenta.",
    "Hire managers for every part and extra hands for every shaft, catch slackers napping on the job and tap them back to work, then hire a Foreman to upgrade for you.": "Contrata gerentes para cada parte y ayudantes extra para cada pozo, pilla a los vagos durmiendo en el trabajo y tócalos para que vuelvan, y luego contrata a un capataz que mejore por ti.",
    "Open six mines, from Sunny Hollow to Prism Deep, dig 13 ores from coal to opal and cash in for Stars.": "Abre seis minas, de Hondonada Soleada a Abismo Prisma, saca 13 minerales, del carbón al ópalo, y canjea por Estrellas.",
    "Bright cartoon art, 39 goals, 32 trophies and touch controls for your phone.": "Dibujos alegres de colores, 39 objetivos, 32 trofeos y controles táctiles para el móvil."
  }
}
```

## Idle Garage Tycoon (`gearhead/`, once called Gearhead)

- Back Room section: Cars (`gs-cars`). Words for its blurb: "a garage to build up".
- Phone page: in the `cars` group of `GROUPS`.
- `404.html` GO words: `idle-garage-tycoon` and `gearhead`.

Page head:

```html
<meta name="robots" content="index,follow">
<link rel="canonical" href="https://ascoding11.com/e63334287a3deaa3/gearhead/">
```

`sitemap.xml`:

```xml
  <url><loc>https://ascoding11.github.io/e63334287a3deaa3/gearhead/</loc><lastmod>YYYY-MM-DD</lastmod><priority>0.7</priority></url>
```

Back Room card:

```html
      <article class="project gc">
        <a class="shot" href="/e63334287a3deaa3/gearhead/" aria-label="Open Idle Garage Tycoon" tabindex="-1">
          <img src="/e63334287a3deaa3/gearhead/preview.jpg" srcset="/e63334287a3deaa3/gearhead/preview-640.webp 640w, /e63334287a3deaa3/gearhead/preview-1280.webp 1280w, /e63334287a3deaa3/gearhead/preview.jpg 1920w" sizes="auto, (max-width:700px) 100vw, 680px" alt="Idle Garage Tycoon in play, third person, on a sunny lot of peach tiles: a round-headed character in a red shirt and yellow cap stands in front of a glass showroom with a Tycoon Motors sign, where a white supercar and blue, pink and purple cars wait on white stands and staff in blue stand inside, with green hills, trees and candy-coloured houses behind. The cash, the next step and the 2x ad, Business, Staff and Menu buttons are along the top." width="1920" height="1200" loading="lazy">
          <span class="gc-genre"><b style="margin:0 6px 0 -4px;padding:1px 6px;border-radius:999px;background:#c99a2e;color:#fff;font-weight:700">New</b>Car tycoon</span>
          <span class="gc-cover" aria-hidden="true">Idle Garage Tycoon</span>
        </a>
        <div class="body">
          <h3>Idle Garage Tycoon</h3>
          <p class="gc-blurb">Fix cars in a shower of coins and build a rusty one-bay garage into a hypercar empire, then drive and race the cars you collect.</p>
          <ul class="gc-chips" aria-label="At a glance"><li>Solo</li><li>21 cars</li><li>Tycoon</li><li>Saves itself</li></ul>
          <details class="gc-more">
            <summary aria-label="More about Idle Garage Tycoon"><span aria-hidden="true"></span></summary>
            <div class="gc-info">
              <p class="gc-long">A bright third-person garage tycoon. Fix customers' cars with your own hands, step on glowing pads to build, then hire a crew (mechanics, a cashier, a valet, a detailer and a foreman) who run the shop without you, as long as you catch them slacking. Grow from a backyard garage to a glass showroom, a collector gallery and new districts on the coast and in the valley.</p>
              <ul class="feats">
                <li>41 pads to build and hire on, from a tool rack to a hypercar pavilion and a gigaplant, each building springing up with confetti and a fanfare</li>
                <li>Combos for fixing cars back to back, golden lucky customers who tip big, and gift boxes that drop on the lot</li>
                <li>One clear next step at a time, a glowing trail to it, and 37 objectives that pay out as you tick them off</li>
                <li>Hire and train eight kinds of helper you can watch at work, and catch them napping, on their phones or leaning on a car: walk up or tap them to get them back to work, twice as fast for a few seconds</li>
                <li>Buy wrecks and restore them in five stages, sell cars from your showroom, or keep them in a collection book of 21 cars in seven rarities</li>
                <li>Bring six rusty wrecks in an old barn back to life with your own hands: hose, scrub, build the engine, pick the paint, then drive off</li>
                <li>Paint, tune and drive any car you own, and race the Town Sprint and the Ridge Circuit against your own ghost for gold</li>
                <li>Contracts, 22 achievements, Founder Points when you start a new company, and your staff keep earning (at half speed) while you're away, for up to 3 hours</li>
              </ul>
              <p class="note">Keyboard and mouse, or touch on a phone: left thumb walks or steers, buttons for gas, brake, drift and use. Pick Low, Medium or High graphics in Settings.</p>
            </div>
          </details>
          <div class="actions">
            <a class="btn primary" href="/e63334287a3deaa3/gearhead/">▶ Play</a>
          </div>
        </div>
      </article>
```

Spanish for the card and the phone row (`es.js`):

```js
    "Open Idle Garage Tycoon": "Abrir Idle Garage Tycoon",
    "More about Idle Garage Tycoon": "Más sobre Idle Garage Tycoon",
    "Car tycoon": "Magnate de autos",
    "New · Car tycoon": "Nuevo · Magnate de autos",
    "Fix cars in a shower of coins and build a rusty one-bay garage into a hypercar empire, then drive and race the cars you collect.": "Arregla autos entre lluvias de monedas y convierte un taller oxidado de un solo puesto en un imperio de hiperdeportivos; luego maneja y corre con los autos que coleccionas.",
    "21 cars": "21 autos",
    "Tycoon": "Magnate",
    "A bright third-person garage tycoon. Fix customers' cars with your own hands, step on glowing pads to build, then hire a crew (mechanics, a cashier, a valet, a detailer and a foreman) who run the shop without you, as long as you catch them slacking. Grow from a backyard garage to a glass showroom, a collector gallery and new districts on the coast and in the valley.": "Un alegre magnate de taller en tercera persona. Arregla los autos de los clientes con tus propias manos, pisa las placas brillantes para construir y contrata un equipo (mecánicos, un cajero, un valet, un detallista y un capataz) que lleve el taller sin ti, siempre que lo pilles holgazaneando. Pasa de un taller de barrio a una sala de exhibición de cristal, una galería de colección y barrios nuevos en la costa y en el valle.",
    "41 pads to build and hire on, from a tool rack to a hypercar pavilion and a gigaplant, each building springing up with confetti and a fanfare": "41 placas para construir y contratar, de un estante de herramientas a un pabellón de hiperdeportivos y una gigaplanta; cada edificio aparece con confeti y fanfarria",
    "Combos for fixing cars back to back, golden lucky customers who tip big, and gift boxes that drop on the lot": "Combos por arreglar autos seguidos, clientes de la suerte dorados que dejan grandes propinas y cajas de regalo que caen en el patio",
    "One clear next step at a time, a glowing trail to it, and 37 objectives that pay out as you tick them off": "Un siguiente paso claro cada vez, un rastro brillante que lleva a él y 37 objetivos que pagan al completarlos",
    "Hire and train eight kinds of helper you can watch at work, and catch them napping, on their phones or leaning on a car: walk up or tap them to get them back to work, twice as fast for a few seconds": "Contrata y entrena a ocho tipos de ayudante que ves trabajar, y píllalos durmiendo, con el móvil o recostados en un auto: acércate o tócalos para que vuelvan al trabajo, el doble de rápido unos segundos",
    "Buy wrecks and restore them in five stages, sell cars from your showroom, or keep them in a collection book of 21 cars in seven rarities": "Compra chatarras y restáuralas en cinco etapas, vende autos en tu sala o guárdalos en un álbum de 21 autos en siete rarezas",
    "Bring six rusty wrecks in an old barn back to life with your own hands: hose, scrub, build the engine, pick the paint, then drive off": "Devuelve la vida con tus manos a seis chatarras oxidadas de un viejo granero: lava, talla, arma el motor, elige la pintura y sal a manejar",
    "Paint, tune and drive any car you own, and race the Town Sprint and the Ridge Circuit against your own ghost for gold": "Pinta, prepara y maneja cualquier auto tuyo, y corre el Sprint del pueblo y el Circuito Ridge contra tu propio fantasma por el oro",
    "Contracts, 22 achievements, Founder Points when you start a new company, and your staff keep earning (at half speed) while you're away, for up to 3 hours": "Contratos, 22 logros, puntos de fundador al empezar una empresa nueva, y tu personal sigue ganando (a media velocidad) mientras no estás, hasta 3 horas",
    "Keyboard and mouse, or touch on a phone: left thumb walks or steers, buttons for gas, brake, drift and use. Pick Low, Medium or High graphics in Settings.": "Teclado y mouse, o táctil en el móvil: el pulgar izquierdo camina o gira, y hay botones para acelerar, frenar, derrapar y usar. Elige gráficos bajos, medios o altos en Ajustes.",
    "Fix cars for showers of coins and build a rusty garage into a hypercar empire.": "Arregla autos entre lluvias de monedas y convierte un taller oxidado en un imperio de hiperdeportivos.",
    "Idle Garage Tycoon in play, third person, on a sunny lot of peach tiles: a round-headed character in a red shirt and yellow cap stands in front of a glass showroom with a Tycoon Motors sign, where a white supercar and blue, pink and purple cars wait on white stands and staff in blue stand inside, with green hills, trees and candy-coloured houses behind. The cash, the next step and the 2x ad, Business, Staff and Menu buttons are along the top.": "Idle Garage Tycoon en juego, en tercera persona, en un patio soleado de baldosas color durazno: un personaje de cabeza redonda, camisa roja y gorra amarilla está frente a una sala de exhibición de cristal con el letrero Tycoon Motors, donde un superdeportivo blanco y autos azules, rosas y morados esperan en plataformas blancas, con personal de azul dentro y colinas verdes, árboles y casas de colores detrás. Arriba están el dinero, el siguiente paso y los botones de anuncio 2x, Negocio, Personal y Menú.",
```

Phone row:

```js
      ['gearhead','Idle Garage Tycoon','Fix cars for showers of coins and build a rusty garage into a hypercar empire.',1],
```

Games page (`play/games.json`):

```json
{
 "slug": "idle-garage-tycoon",
 "folder": "gearhead",
 "name": "Idle Garage Tycoon",
 "cat": "Racing",
 "players": "1",
 "tag": "Fix cars, build a hypercar dealership and race what you collect.",
 "about": "Idle Garage Tycoon is a third-person 3D game about growing a garage. Repair customers' cars, step on pads to put up new buildings and hire staff who keep the shop going. Restore wrecks, sell from a glass showroom, or keep the best cars to paint, tune and race.",
 "how": [
  "Walk up to a customer's car and fix it for cash, then collect from the register.",
  "Follow the glowing trail to the next pad and stand on it to build.",
  "Hire staff to run the bays, then restore and sell cars or take your own to the track."
 ],
 "controls": "WASD to walk or drive and the mouse to look. On a phone, the left thumb walks or steers, with buttons for gas, brake, drift and use.",
 "tips": [
  "Fix cars back to back: the combo makes each job pay more.",
  "Wake a slacking worker yourself and they work twice as fast for a few seconds."
 ]
}
```

What's new (`news/idle-garage-tycoon.json`):

```json
{
  "kind": "game",
  "title": "New game: Idle Garage Tycoon",
  "games": [
    "Idle Garage Tycoon:gearhead"
  ],
  "img": "m/thumbs/gearhead.jpg",
  "tags": [
    "Idle Garage Tycoon",
    "Tycoon"
  ],
  "items": [
    "Start with a rusty one-bay garage and one old hatchback, and build it into a hypercar empire.",
    "Fix cars with your own hands and watch the coins fly in. Back-to-back jobs build a combo, and golden lucky customers tip big.",
    "Hire a crew who run the garage without you, and catch them when they nap on the job.",
    "Restore wrecks, sell from your showroom and fill a collection book of 21 cars in seven rarities.",
    "Open the old barn and rebuild six rusty cars with your own hands, from a tiny bubble car to a long record breaker, then drive every one.",
    "Paint, tune and drive any car you own, race against your own ghost, and play on a phone with touch controls."
  ],
  "es": {
    "New game: Idle Garage Tycoon": "Juego nuevo: Idle Garage Tycoon",
    "Idle Garage Tycoon": "Idle Garage Tycoon",
    "Tycoon": "Magnate",
    "Start with a rusty one-bay garage and one old hatchback, and build it into a hypercar empire.": "Empieza con un taller oxidado de un solo puesto y un hatchback viejo, y conviértelo en un imperio de hiperdeportivos.",
    "Fix cars with your own hands and watch the coins fly in. Back-to-back jobs build a combo, and golden lucky customers tip big.": "Arregla autos con tus propias manos y mira cómo vuelan las monedas. Los trabajos seguidos arman un combo y los clientes de la suerte dorados dejan grandes propinas.",
    "Hire a crew who run the garage without you, and catch them when they nap on the job.": "Contrata un equipo que lleve el taller sin ti y píllalo cuando se duerma en el trabajo.",
    "Restore wrecks, sell from your showroom and fill a collection book of 21 cars in seven rarities.": "Restaura chatarras, vende en tu sala y completa un álbum de 21 autos en siete rarezas.",
    "Open the old barn and rebuild six rusty cars with your own hands, from a tiny bubble car to a long record breaker, then drive every one.": "Abre el viejo granero y reconstruye con tus manos seis autos oxidados, de un diminuto auto burbuja a un largo rompe récords, y manéjalos todos.",
    "Paint, tune and drive any car you own, race against your own ghost, and play on a phone with touch controls.": "Pinta, prepara y maneja cualquier auto tuyo, corre contra tu propio fantasma y juega en el móvil con controles táctiles."
  }
}
```
