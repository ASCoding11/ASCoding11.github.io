# Opening the tycoon games

Heartwood, Motherlode and Gearhead are admin-only previews until payments are open to everyone (see `tycoon-gate.js`).
Everything they need to go public is written here, ready to paste. **To open them:**

1. In `wallet.js` set `PAYMENTS.enabled` to `true`, and in `tycoon-gate.js` set `PREVIEW` to `false`.
2. For each game below: paste its card into the Back Room page (`index.html`) in the section named, add its row to `GROUPS` in `m/index.html` (its thumbnail is already in `m/thumbs/`), add its word to the `GO` list at the top of `404.html` (alphabetical), and save its What's new entry as `news/<game>.json`.
3. In `README.md`, take "preview, admin page only" out of each game's section, and remove the admin page's preview buttons for them.
4. Each game in its own pull request, or all three in one, either is fine.

## Motherlode

- Back Room section: Arcade (`gs-arcade`; add 1 to its tab count and its "N games", and add "an idle mining tycoon" to its blurb).
- Phone page: in the `'arcade'` group of `GROUPS`.
- `404.html` GO word: `motherlode`.

Back Room card:

```html
      <article class="project gc">
        <a class="shot" href="/e63334287a3deaa3/motherlode/" aria-label="Open Motherlode" tabindex="-1">
          <img src="/e63334287a3deaa3/motherlode/preview.jpg" alt="Motherlode in play, a cut-away view of a mine under snowy mountains: a red steel headframe and a town on the surface, a lift shaft on the left with its cage half way down, and four lamp-lit tunnels where teams of miners in hard hats dig coal, copper, iron and silver from the rock face. Each tunnel has a mine cart, wooden supports and a bin of ore by the lift. Shaft plates with level badges sit on the left and the cash, income and boost timers are at the top." width="1920" height="1200" loading="lazy">
          <span class="gc-genre"><b style="margin:0 6px 0 -4px;padding:1px 6px;border-radius:999px;background:#d9663a;color:#fff;font-weight:700">New</b>Idle tycoon</span>
          <span class="gc-cover" aria-hidden="true">Motherlode</span>
        </a>
        <div class="body">
          <h3>Motherlode</h3>
          <p class="gc-blurb">Dig deeper, hire managers and run three mines from a single pickaxe to robot drills.</p>
          <ul class="gc-chips" aria-label="At a glance"><li>Solo</li><li>3 mines</li><li>Idle</li><li>Saves itself</li></ul>
          <details class="gc-more">
            <summary aria-label="More about Motherlode"><span aria-hidden="true"></span></summary>
            <div class="gc-info">
              <p class="gc-long">An idle mining tycoon drawn as a cut-away of the whole mine. Miners dig ore into bins, the lift hauls it up and the warehouse sells it. Upgrade whichever part is holding the others back, open deeper shafts and watch the tunnels change from pickaxes to robot drills.</p>
              <ul class="feats">
                <li>35 ores across three mines: Greenfield (15 shafts), Golden Canyon with its smelter, and Frostpeak with its thaw racks</li>
                <li>Managers who run a department for you, each with a timed ability such as Blast the face or Rush order</li>
                <li>24 research upgrades in five branches, and a Charter you buy by redeveloping a mine</li>
                <li>Rare specimens to find (1 in 200 per miner per dig), 22 goals and 19 achievements</li>
                <li>Earns while you're away, at half speed, for up to 24 hours, from every department that has a manager</li>
                <li>Saves itself in this browser, with export and import in Settings</li>
              </ul>
              <p class="note">Mouse and keyboard, or touch on a phone: drag to look around, pinch or scroll to zoom, tap a plate to upgrade. Works either way up. Pick Low, Medium or High graphics in Settings.</p>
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
      ['motherlode','Motherlode','Dig deeper, hire managers and run three mines from a single pickaxe to robot drills.',0],
```

What's new (`news/motherlode.json`):

```json
{
  "kind": "game",
  "title": "New game: Motherlode",
  "games": ["Motherlode"],
  "img": "m/thumbs/motherlode.jpg",
  "tags": ["Motherlode", "Tycoon"],
  "items": [
    "Motherlode: run a mine seen in cut-away, from one shaft and a pickaxe to fifteen shafts of robot drills.",
    "Miners fill the bins, the lift hauls the ore up and the warehouse sells it, so upgrade whichever part is slowing the rest.",
    "Hire managers to keep it running while you're away, and use their abilities to blast the face or rush an order.",
    "Open Golden Canyon and Frostpeak, find 35 ores and hunt for rare specimens.",
    "Research, redevelop mines for a Charter of lasting bonuses, and play on a phone with touch controls."
  ],
  "es": {
    "New game: Motherlode": "Juego nuevo: Motherlode",
    "Motherlode": "Motherlode",
    "Tycoon": "Magnate",
    "Motherlode: run a mine seen in cut-away, from one shaft and a pickaxe to fifteen shafts of robot drills.": "Motherlode: dirige una mina vista en corte, desde un pozo y un pico hasta quince pozos con taladros robóticos.",
    "Miners fill the bins, the lift hauls the ore up and the warehouse sells it, so upgrade whichever part is slowing the rest.": "Los mineros llenan los contenedores, el ascensor sube el mineral y el almacén lo vende, así que mejora la parte que frena a las demás.",
    "Hire managers to keep it running while you're away, and use their abilities to blast the face or rush an order.": "Contrata gerentes para que todo siga funcionando cuando no estás y usa sus habilidades para volar el frente o acelerar un pedido.",
    "Open Golden Canyon and Frostpeak, find 35 ores and hunt for rare specimens.": "Abre Cañón Dorado y Picohelado, encuentra 35 minerales y busca ejemplares raros.",
    "Research, redevelop mines for a Charter of lasting bonuses, and play on a phone with touch controls.": "Investiga, reurbaniza minas para conseguir una Carta de bonos permanentes y juega en el móvil con controles táctiles."
  }
}
```

## Heartwood

- Back Room section: Arcade (`gs-arcade`; add 1 to its tab count and its "N games", and add "a forestry tycoon" to its blurb).
- Phone page: in the `'arcade'` group of `GROUPS`.
- `404.html` GO word: `heartwood`.

Back Room card:

```html
      <article class="project gc">
        <a class="shot" href="/e63334287a3deaa3/heartwood/" aria-label="Open Heartwood" tabindex="-1">
          <img src="/e63334287a3deaa3/heartwood/preview.jpg" alt="Heartwood in play, a low-poly logging camp seen from above on a sunny day: lumberjacks in hard hats carry logs out of a fenced clearing at the edge of a pine, birch and oak forest, an orange and a blue logging truck loaded with logs drive down a grey gravel road, a red-roofed open sawmill with a spinning blade and planks on its conveyor stands beside a dark-roofed red workshop with stacks of planks, a cabin, a tool shed, a bunkhouse, a white company office with a red flag, a big grey warehouse and a buyer's truck pulling away with '+$1.84K' floating over it. A greenhouse and a nursery bed sit by the trees. The cash ($2.09M, $2.01K a second), the next goal and a dock of department buttons frame the view." width="1920" height="1200" loading="lazy">
          <span class="gc-genre"><b style="margin:0 6px 0 -4px;padding:1px 6px;border-radius:999px;background:#3f6b52;color:#fff;font-weight:700">New</b>Tycoon</span>
          <span class="gc-cover" aria-hidden="true">Heartwood</span>
        </a>
        <div class="body">
          <h3>Heartwood</h3>
          <p class="gc-blurb">Start with one axe and one pine. Build a timber company that runs itself.</p>
          <ul class="gc-chips" aria-label="At a glance"><li>Solo</li><li>3 forests</li><li>Idle tycoon</li><li>Saves itself</li></ul>
          <details class="gc-more">
            <summary aria-label="More about Heartwood"><span aria-hidden="true"></span></summary>
            <div class="gc-info">
              <p class="gc-long">Chop your first tree by hand, carry the logs to a roadside stand and sell them. Then hire lumberjacks, haulers and managers until the whole camp runs without you: crews walk to ripe trees and fell them, trucks haul the logs, the sawmill cuts planks and the workshop turns them into furniture, and it keeps earning while you're away.</p>
              <ul class="feats">
                <li>Six departments to upgrade, from one lumberjack and a wheelbarrow to logging crews, trucks, a twin saw line and a furniture factory, with milestones that double their speed</li>
                <li>Ten tools, from a basic axe to an autonomous harvester; the crew gets the same kit</li>
                <li>Three forests that all keep working: Pinewood Valley, the autumn Amberfall Hills (build a log flume) and Giantwood Reach, with redwoods hundreds of years old</li>
                <li>Managers with abilities on a timer, one-off builds, customer contracts and a red dot that shows what's holding the camp back</li>
                <li>Rare golden-bark and ancient trees (odds shown in the journal), 20 achievements and a Legacy restart that makes every run faster</li>
                <li>Earns at half speed while you're away (managed departments only, up to 24 hours)</li>
              </ul>
              <p class="note">Mouse and keyboard (click a tree to chop, drag to move, Q and E to turn, wheel to zoom, Space for the next step), or touch on a phone: tap to chop, drag and pinch, with turn and zoom buttons. Works either way up. Pick Low, Medium or High graphics in Settings.</p>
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
      ['heartwood','Heartwood','Start with one axe and one pine, and grow a timber company that runs itself.',0],
```

What's new (`news/heartwood.json`):

```json
{
  "kind": "game",
  "title": "New game: Heartwood",
  "games": ["Heartwood"],
  "img": "m/thumbs/heartwood.jpg",
  "tags": ["Heartwood", "Tycoon"],
  "items": [
    "Heartwood: start with one axe and one pine tree and grow a timber company that runs itself.",
    "Lumberjacks fell the trees, trucks haul the logs, the sawmill cuts planks and the workshop makes furniture, so upgrade whichever part is slowing the rest.",
    "Hire managers to keep the camp earning while you're away, and use their abilities for a short boost.",
    "Open Amberfall Hills and Giantwood Reach, unlock ten tools and hunt for rare golden-bark and ancient trees.",
    "Take on contracts, restart for Legacy bonuses, and play on a phone with touch controls."
  ],
  "es": {
    "New game: Heartwood": "Juego nuevo: Heartwood",
    "Heartwood": "Heartwood",
    "Tycoon": "Magnate",
    "Heartwood: start with one axe and one pine tree and grow a timber company that runs itself.": "Heartwood: empieza con un hacha y un pino y haz crecer una maderera que funciona sola.",
    "Lumberjacks fell the trees, trucks haul the logs, the sawmill cuts planks and the workshop makes furniture, so upgrade whichever part is slowing the rest.": "Los leñadores talan los árboles, los camiones llevan los troncos, el aserradero corta tablones y el taller hace muebles, así que mejora la parte que frena a las demás.",
    "Hire managers to keep the camp earning while you're away, and use their abilities for a short boost.": "Contrata gerentes para que el campamento siga ganando cuando no estás y usa sus habilidades para un impulso corto.",
    "Open Amberfall Hills and Giantwood Reach, unlock ten tools and hunt for rare golden-bark and ancient trees.": "Abre las Colinas de Ámbar y el Bosque de Gigantes, desbloquea diez herramientas y busca árboles raros de corteza dorada y ancestrales.",
    "Take on contracts, restart for Legacy bonuses, and play on a phone with touch controls.": "Cumple contratos, vuelve a empezar para ganar bonos de Legado y juega en el móvil con controles táctiles."
  }
}
```

## Gearhead

- Back Room section: Cars (`gs-cars`; add 1 to its tab count and its "N games").
- Phone page: in the `'cars'` group of `GROUPS`.
- `404.html` GO word: `gearhead`.

Back Room card:

```html
      <article class="project gc">
        <a class="shot" href="/e63334287a3deaa3/gearhead/" aria-label="Open Gearhead" tabindex="-1">
          <img src="/e63334287a3deaa3/gearhead/preview.jpg" alt="Gearhead in play, third person, on a big asphalt lot in front of a long white service center with a navy sign reading GEARHEAD SERVICE CENTER: a blocky character in a pink shirt and yellow cap stands beside a gold sports car with a rear wing and black roof, while mechanics in blue overalls work on customer cars in the open bays behind and a green coupe waits in the lot. A glass tower rises behind the garage under a blue sky. The HUD shows $16.2M cash, income per second, Legendary reputation level 9, the cash register and Maple Street garage on the left, the objective Build the hypercar pavilion at the top, and Business, Cars, Dealer, Contracts and Settings buttons top right." width="1920" height="1200" loading="lazy">
          <span class="gc-genre"><b style="margin:0 6px 0 -4px;padding:1px 6px;border-radius:999px;background:#c99a2e;color:#fff;font-weight:700">New</b>Car tycoon</span>
          <span class="gc-cover" aria-hidden="true">Gearhead</span>
        </a>
        <div class="body">
          <h3>Gearhead</h3>
          <p class="gc-blurb">Turn a rusty two-bay garage into a hypercar empire, then drive and race the cars you collect.</p>
          <ul class="gc-chips" aria-label="At a glance"><li>Solo</li><li>15 cars</li><li>Tycoon</li><li>Saves itself</li></ul>
          <details class="gc-more">
            <summary aria-label="More about Gearhead"><span aria-hidden="true"></span></summary>
            <div class="gc-info">
              <p class="gc-long">A third-person garage tycoon. Fix customers' cars with your own hands, step on glowing pads to build, hire mechanics so the shop runs without you, and grow from a backyard garage to a glass showroom, a collector gallery and a second district on the coast.</p>
              <ul class="feats">
                <li>28 things to build, from a tool rack to a hypercar pavilion and a private marina, and the garage itself is rebuilt as it grows</li>
                <li>Mechanics, salespeople, restorers and factory workers you can watch at work</li>
                <li>Buy wrecks and restore them in five stages, sell cars from your showroom, or keep them</li>
                <li>A collection book of 15 cars in seven rarities, each with its own paint, wheels, spoiler and performance parts</li>
                <li>Drive any car you own around town, and race the Town Sprint and the Ridge Circuit against your own ghost for gold</li>
                <li>Contracts, 24 objectives, 20 achievements, and Founder Points when you start a new company</li>
                <li>Your staff keep earning (at half speed) while you're away, for up to a day</li>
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
      ['gearhead','Gearhead','Build a rusty garage into a hypercar empire, then drive and race the cars you collect.',1],
```

What's new (`news/gearhead.json`):

```json
{
  "kind": "game",
  "title": "New game: Gearhead",
  "games": ["Gearhead"],
  "img": "m/thumbs/gearhead.jpg",
  "tags": ["Gearhead", "Tycoon"],
  "items": [
    "Gearhead: start with a rusty two-bay garage and one old hatchback, and build it into a hypercar empire.",
    "Fix cars with your own hands, step on glowing pads to build, and hire mechanics so the shop runs without you.",
    "Restore wrecks, sell from your showroom and fill a collection book of 15 cars in seven rarities.",
    "Paint, tune and drive any car you own, and race the Town Sprint and the Ridge Circuit against your own ghost.",
    "Open Harbor Row on the coast, found new companies for Founder Points, and play on a phone with touch controls."
  ],
  "es": {
    "New game: Gearhead": "Juego nuevo: Gearhead",
    "Gearhead": "Gearhead",
    "Tycoon": "Magnate",
    "Gearhead: start with a rusty two-bay garage and one old hatchback, and build it into a hypercar empire.": "Gearhead: empieza con un taller oxidado de dos puestos y un hatchback viejo, y conviértelo en un imperio de hiperdeportivos.",
    "Fix cars with your own hands, step on glowing pads to build, and hire mechanics so the shop runs without you.": "Arregla autos con tus propias manos, pisa las placas brillantes para construir y contrata mecánicos para que el taller funcione sin ti.",
    "Restore wrecks, sell from your showroom and fill a collection book of 15 cars in seven rarities.": "Restaura chatarras, vende desde tu salón y completa un álbum de 15 autos en siete rarezas.",
    "Paint, tune and drive any car you own, and race the Town Sprint and the Ridge Circuit against your own ghost.": "Pinta, prepara y maneja cualquier auto tuyo, y corre el Sprint del pueblo y el Circuito Ridge contra tu propio fantasma.",
    "Open Harbor Row on the coast, found new companies for Founder Points, and play on a phone with touch controls.": "Abre Harbor Row en la costa, funda empresas nuevas para ganar puntos de fundador y juega en el móvil con controles táctiles."
  }
}
```
