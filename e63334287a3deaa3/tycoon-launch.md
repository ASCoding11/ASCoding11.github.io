# Opening the tycoon games

Idle Woodshop Tycoon, Idle Mine Tycoon and Idle Garage Tycoon are admin-only previews until payments are open to everyone (see `tycoon-gate.js`).
Everything they need to go public is written here, ready to paste. **To open them:**

1. In `wallet.js` set `PAYMENTS.enabled` to `true`, and in `tycoon-gate.js` set `PREVIEW` to `false`.
2. For each game below: paste its card into the Back Room page (`index.html`) in the section named, add its row to `GROUPS` in `m/index.html` (its thumbnail is already in `m/thumbs/`), add its word to the `GO` list at the top of `404.html` (alphabetical), and save its What's new entry as `news/<game>.json`.
3. In `README.md`, take "preview, admin page only" out of each game's section, and remove the admin page's preview buttons for them.
4. Each game in its own pull request, or all three in one, either is fine.

## Idle Mine Tycoon

- Back Room section: Arcade (`gs-arcade`; add 1 to its tab count and its "N games", and add "an idle mining tycoon" to its blurb).
- Phone page: in the `'arcade'` group of `GROUPS`.
- `404.html` GO word: `motherlode`.

Back Room card:

```html
      <article class="project gc">
        <a class="shot" href="/e63334287a3deaa3/motherlode/" aria-label="Open Idle Mine Tycoon" tabindex="-1">
          <img src="/e63334287a3deaa3/motherlode/preview.jpg" alt="Idle Mine Tycoon in play: a bright cartoon mine on a sunny day. An orange lift tower stands over the shaft on the left, a mine cart train runs to a little warehouse and a yellow truck on the grass above, and underground three lit tunnels each have a manager in a bowler hat, a team of miners in yellow hard hats swinging picks, a crate of ore and green level-up buttons (LV 60, LV 52, LV 44). The cash ($2.1B) is top left with the next goal, Open Ruby Ridge." width="1920" height="1200" loading="lazy">
          <span class="gc-genre"><b style="margin:0 6px 0 -4px;padding:1px 6px;border-radius:999px;background:#d9663a;color:#fff;font-weight:700">New</b>Idle tycoon</span>
          <span class="gc-cover" aria-hidden="true">Idle Mine Tycoon</span>
        </a>
        <div class="body">
          <h3>Idle Mine Tycoon</h3>
          <p class="gc-blurb">Tap to dig, hire managers and stack shafts deeper until three mines pour out coins.</p>
          <ul class="gc-chips" aria-label="At a glance"><li>Solo</li><li>3 mines</li><li>Idle</li><li>Saves itself</li></ul>
          <details class="gc-more">
            <summary aria-label="More about Idle Mine Tycoon"><span aria-hidden="true"></span></summary>
            <div class="gc-info">
              <p class="gc-long">A bright idle mining tycoon seen as a cross-section of the mine. Miners dig ore into crates, the lift hauls it up and a minecart runs it to the truck for cash. Hire a manager for every part, catch your crew slacking off and wake them up, and build shafts deeper for richer ore.</p>
              <ul class="feats">
                <li>Three mines, Sunny Hollow, Ruby Ridge and Frostfang Peak, with 10 shafts each and 8 ores from coal to diamond</li>
                <li>Hire a manager for every shaft, the lift and the minecart, each with a timed power: Dig Rush, Express or Hustle</li>
                <li>Catch slackers napping or on their phones and tap them back to work, then hire a Foreman, a Supervisor and a break room to keep things running</li>
                <li>Upgrade x1, x10, x50 or Max; every milestone level doubles output and adds miners</li>
                <li>Cash in for Stars that raise all income, plus 25 goals and 20 trophies</li>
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

Phone row:

```js
      ['motherlode','Idle Mine Tycoon','Tap to dig, hire managers and stack shafts deeper until three mines pour out coins.',0],
```

What's new (`news/motherlode.json`):

```json
{
  "kind": "game",
  "title": "New game: Idle Mine Tycoon",
  "games": [
    "Idle Mine Tycoon"
  ],
  "img": "m/thumbs/motherlode.jpg",
  "tags": [
    "Idle Mine Tycoon",
    "Tycoon"
  ],
  "items": [
    "Idle Mine Tycoon: tap a miner and coins start flying, then build a mine ten shafts deep.",
    "Miners fill the crates, the lift hauls the ore up and a minecart runs it to the truck, so upgrade whichever part is too slow.",
    "Hire managers for every part, catch slackers napping on the job and tap them back to work, then hire a Foreman to upgrade for you.",
    "Open Ruby Ridge and Frostfang Peak, dig everything from coal to diamonds and cash in for Stars.",
    "Bright cartoon art, 25 goals, 20 trophies and touch controls for your phone."
  ],
  "es": {
    "New game: Idle Mine Tycoon": "Juego nuevo: Idle Mine Tycoon",
    "Idle Mine Tycoon": "Idle Mine Tycoon",
    "Tycoon": "Magnate",
    "Idle Mine Tycoon: tap a miner and coins start flying, then build a mine ten shafts deep.": "Idle Mine Tycoon: toca a un minero y empiezan a volar monedas; luego construye una mina de diez pozos de profundidad.",
    "Open Ruby Ridge and Frostfang Peak, dig everything from coal to diamonds and cash in for Stars.": "Abre Cresta Rubí y Pico Colmillo Helado, extrae de todo, del carbón a los diamantes, y canjea por Estrellas.",
    "Miners fill the crates, the lift hauls the ore up and a minecart runs it to the truck, so upgrade whichever part is too slow.": "Los mineros llenan las cajas, el ascensor sube el mineral y una vagoneta lo lleva al camión, así que mejora la parte que vaya demasiado lenta.",
    "Hire managers for every part, catch slackers napping on the job and tap them back to work, then hire a Foreman to upgrade for you.": "Contrata gerentes para cada parte, pilla a los vagos durmiendo en el trabajo y tócalos para que vuelvan, y luego contrata a un capataz que mejore por ti.",
    "Bright cartoon art, 25 goals, 20 trophies and touch controls for your phone.": "Dibujos alegres de colores, 25 objetivos, 20 trofeos y controles táctiles para el móvil."
  }
}
```

## Idle Woodshop Tycoon

- Back Room section: Arcade (`gs-arcade`; add 1 to its tab count and its "N games", and add "a forestry tycoon" to its blurb).
- Phone page: in the `'arcade'` group of `GROUPS`.
- `404.html` GO word: `heartwood`.

Back Room card:

```html
      <article class="project gc">
        <a class="shot" href="/e63334287a3deaa3/heartwood/" aria-label="Open Idle Woodshop Tycoon" tabindex="-1">
          <img src="/e63334287a3deaa3/heartwood/preview.jpg" alt="Idle Woodshop Tycoon in play, a bright low-poly lumber camp seen from above: the lumberjack in a yellow hard hat and red shirt stands among dashed build pads with prices (Axe, Boots, Backpack, Bigger sign), crew members carry logs from the pine trees to a red sawmill, and a line of customers waits at the striped counter beside a yellow and red truck. The cash ($109K, $1.16K a second) and the next goal, Open the Giant Redwoods, are at the top." width="1920" height="1200" loading="lazy">
          <span class="gc-genre"><b style="margin:0 6px 0 -4px;padding:1px 6px;border-radius:999px;background:#3f6b52;color:#fff;font-weight:700">New</b>Idle arcade</span>
          <span class="gc-cover" aria-hidden="true">Idle Woodshop Tycoon</span>
        </a>
        <div class="body">
          <h3>Idle Woodshop Tycoon</h3>
          <p class="gc-blurb">Chop, saw and serve a line of customers, then hire a crew to run your lumber camp. Just keep them awake.</p>
          <ul class="gc-chips" aria-label="At a glance"><li>Solo</li><li>6 woods</li><li>Idle arcade</li><li>Saves itself</li></ul>
          <details class="gc-more">
            <summary aria-label="More about Idle Woodshop Tycoon"><span aria-hidden="true"></span></summary>
            <div class="gc-info">
              <p class="gc-long">Stand next to a tree and you chop it by yourself: it wobbles with every hit, crashes down and its logs hop onto the stack on your back. Saw them into planks and serve the customers lining up at your counter, each one asking for their favourite wood. Stand on the yellow pads to hire lumberjacks, carriers, a cashier and more, plant pricier woods and open new areas. Your helpers sometimes nap on the job, so walk over and wake them up, or hire a foreman.</p>
              <ul class="feats">
                <li>Auto-chop with a real swing: every hit wobbles the tree, and the last one sends it crashing down</li>
                <li>A line of customers at your counter, each asking for a wood and paying more for the fancy ones</li>
                <li>Six woods to grow, from pine to cherry and golden trees, each worth far more than the last</li>
                <li>Hire lumberjacks, carriers, a cashier, a forklift driver and a foreman, each one bought on its own pad</li>
                <li>Helpers who nap or play on their phones: walk over to wake them for a burst of speed</li>
                <li>Your helpers keep earning at half speed while you're away, for up to 3 hours</li>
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

Phone row:

```js
      ['heartwood','Idle Woodshop Tycoon','Chop trees, serve a line of customers and hire a lumber crew. Just keep them awake.',0],
```

What's new (`news/heartwood.json`):

```json
{
  "kind": "game",
  "title": "New game: Idle Woodshop Tycoon",
  "games": ["Idle Woodshop Tycoon"],
  "img": "m/thumbs/heartwood.jpg",
  "tags": ["Idle Woodshop Tycoon", "Idle arcade"],
  "items": [
    "Idle Woodshop Tycoon: walk up to a tree and your axe chops it by itself. Every hit wobbles it, then TIMBER!",
    "Saw the logs into planks and serve the line of customers at your counter.",
    "Grow six woods, from pine to cherry and golden trees, each worth far more than the last.",
    "Hire lumberjacks, carriers, a cashier and a foreman, and wake up anyone napping on the job.",
    "Play with WASD, the mouse or a joystick on your phone."
  ],
  "es": {
    "New game: Idle Woodshop Tycoon": "Juego nuevo: Idle Woodshop Tycoon",
    "Idle Woodshop Tycoon": "Idle Woodshop Tycoon",
    "Idle arcade": "Arcade idle",
    "Idle Woodshop Tycoon: walk up to a tree and your axe chops it by itself. Every hit wobbles it, then TIMBER!": "Idle Woodshop Tycoon: acércate a un árbol y tu hacha lo tala sola. Cada golpe lo sacude y luego ¡ÁRBOL VA!",
    "Saw the logs into planks and serve the line of customers at your counter.": "Corta los troncos en tablones y atiende la fila de clientes en tu mostrador.",
    "Grow six woods, from pine to cherry and golden trees, each worth far more than the last.": "Cultiva seis maderas, del pino a los cerezos y los árboles dorados, cada una vale mucho más que la anterior.",
    "Hire lumberjacks, carriers, a cashier and a foreman, and wake up anyone napping on the job.": "Contrata leñadores, cargadores, un cajero y un capataz, y despierta a quien se duerma en el trabajo.",
    "Play with WASD, the mouse or a joystick on your phone.": "Juega con WASD, el mouse o un joystick en el teléfono."
  }
}
```

## Idle Garage Tycoon

- Back Room section: Cars (`gs-cars`; add 1 to its tab count and its "N games").
- Phone page: in the `'cars'` group of `GROUPS`.
- `404.html` GO word: `gearhead`.

Back Room card:

```html
      <article class="project gc">
        <a class="shot" href="/e63334287a3deaa3/gearhead/" aria-label="Open Idle Garage Tycoon" tabindex="-1">
          <img src="/e63334287a3deaa3/gearhead/preview.jpg" alt="Idle Garage Tycoon in play, third person, on a sunny peach-coloured lot in front of a long service center with a big blue sign: the player, a blocky character in a red shirt and yellow hair, stands on the lot while mechanics in blue overalls work in the open bays and a customer in a teal shirt walks by, with a restoration shed and a break room behind. The HUD shows $16M cash, Legendary reputation level 9, the register, the next build (Hypercar pavilion) and the objectives." width="1920" height="1200" loading="lazy">
          <span class="gc-genre"><b style="margin:0 6px 0 -4px;padding:1px 6px;border-radius:999px;background:#c99a2e;color:#fff;font-weight:700">New</b>Car tycoon</span>
          <span class="gc-cover" aria-hidden="true">Idle Garage Tycoon</span>
        </a>
        <div class="body">
          <h3>Idle Garage Tycoon</h3>
          <p class="gc-blurb">Fix cars in a shower of coins and build a rusty two-bay garage into a hypercar empire, then drive and race the cars you collect.</p>
          <ul class="gc-chips" aria-label="At a glance"><li>Solo</li><li>15 cars</li><li>Tycoon</li><li>Saves itself</li></ul>
          <details class="gc-more">
            <summary aria-label="More about Idle Garage Tycoon"><span aria-hidden="true"></span></summary>
            <div class="gc-info">
              <p class="gc-long">A bright third-person garage tycoon. Fix customers' cars with your own hands, step on glowing pads to build, then hire a crew (mechanics, a cashier, a valet, a detailer and a foreman) who run the shop without you, as long as you catch them slacking. Grow from a backyard garage to a glass showroom, a collector gallery and a second district on the coast. Your first pad is seconds away and your first mechanic under a minute.</p>
              <ul class="feats">
                <li>34 things to build, from a tool rack to a hypercar pavilion and a private marina, each springing up with confetti and a fanfare</li>
                <li>Combos for fixing cars back to back, golden lucky customers who tip big, and gift boxes that drop on the lot</li>
                <li>A glowing trail to your next goal, a "Next" bar that fills as you earn, and 37 objectives that pay out as you tick them off</li>
                <li>Hire and train eight kinds of helper you can watch at work, and catch them napping, on their phones or leaning on a car: walk up or tap them to get them back to work, twice as fast</li>
                <li>Buy wrecks and restore them in five stages, sell cars from your showroom, or keep them in a collection book of 15 cars in seven rarities</li>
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

Phone row:

```js
      ['gearhead','Idle Garage Tycoon','Fix cars for showers of coins and build a rusty garage into a hypercar empire.',1],
```

What's new (`news/gearhead.json`):

```json
{
  "kind": "game",
  "title": "New game: Idle Garage Tycoon",
  "games": [
    "Idle Garage Tycoon"
  ],
  "img": "m/thumbs/gearhead.jpg",
  "tags": [
    "Idle Garage Tycoon",
    "Tycoon"
  ],
  "items": [
    "Idle Garage Tycoon: start with a rusty two-bay garage and one old hatchback, and build it into a hypercar empire.",
    "Fix cars with your own hands and watch the coins fly in. Back-to-back jobs build a combo, and golden lucky customers tip big.",
    "Step on glowing pads to build: your first is seconds away, and every new building springs up with confetti.",
    "Hire a crew who run the garage without you, and catch them when they nap on the job.",
    "Restore wrecks, sell from your showroom and fill a collection book of 15 cars in seven rarities.",
    "Paint, tune and drive any car you own, race against your own ghost, and play on a phone with touch controls."
  ],
  "es": {
    "New game: Idle Garage Tycoon": "Juego nuevo: Idle Garage Tycoon",
    "Idle Garage Tycoon": "Idle Garage Tycoon",
    "Tycoon": "Magnate",
    "Idle Garage Tycoon: start with a rusty two-bay garage and one old hatchback, and build it into a hypercar empire.": "Idle Garage Tycoon: empieza con un taller oxidado de dos puestos y un hatchback viejo, y conviértelo en un imperio de hiperdeportivos.",
    "Fix cars with your own hands and watch the coins fly in. Back-to-back jobs build a combo, and golden lucky customers tip big.": "Arregla autos con tus propias manos y mira cómo vuelan las monedas. Los trabajos seguidos arman un combo y los clientes de la suerte dorados dejan grandes propinas.",
    "Step on glowing pads to build: your first is seconds away, and every new building springs up with confetti.": "Pisa las placas brillantes para construir: la primera está a segundos y cada edificio nuevo aparece con confeti.",
    "Restore wrecks, sell from your showroom and fill a collection book of 15 cars in seven rarities.": "Restaura chatarras, vende desde tu salón y completa un álbum de 15 autos en siete rarezas.",
    "Paint, tune and drive any car you own, race against your own ghost, and play on a phone with touch controls.": "Pinta, prepara y maneja cualquier auto tuyo, corre contra tu propio fantasma y juega en el móvil con controles táctiles.",
    "Hire a crew who run the garage without you, and catch them when they nap on the job.": "Contrata un equipo que lleve el taller sin ti y atrápalos cuando se duerman en el trabajo."
  }
}
```
