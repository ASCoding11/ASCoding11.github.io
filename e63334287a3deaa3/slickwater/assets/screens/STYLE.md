# The look of the screens: the Dial

One look for the title, the HUD, both maps, the phone and every menu. `three-looks.jpg` shows the three directions that were tried over the running game.

## Why this one
Mara and Jonah's father opened safes. The one shape the story owns is a **safe dial**: a ring of ticks with one mark that says *here*. It is also the best shape for what a HUD has to show: health, speed, time left and the way north are all "how far round".

- **A, Enamel** (street-sign plates): loud, and it fights with the real street signs in the picture.
- **B, Sundown** (purple and orange, skyscraper letters): it is what everybody expects of this kind of game, and its map was hard to read.
- **C, Dial**: quietest, and nobody else's. Its weakness was a plain title, which is why the bowl of the *d* in the name is a dial now.

What is still weak: chalk on a white wall at noon leans on its shadow; and ticks are a finer reading than a solid bar (that is why low health turns red *and* blinks, and why nothing depends on counting them).

## Colours (`game.css`, `:root`)
| | | |
|---|---|---|
| `--night` | `#10151b` | behind words, always almost black, never blue |
| `--chalk` | `#eef0ec` | words, ticks, health |
| `--lamp` | `#ff9a3c` | **one thing at a time: this is it.** The goal, the way there, what is chosen. Never decoration |
| `--red` | `#ff4b45` | danger, always with a shape or a movement as well |
| `--patrol` | `#6fb6ff` | City Patrol, and nothing else |
| `--mara`, `--jonah` | `#8bd3c7`, `#e8cf7a` | their names in talk, their marks |

## Letters
**Jost** (600; 500 for lesser figures) for names, headings and figures. **Hanken Grotesk** for everything one reads. Sentence case, no capitals for show, no wide spacing. In the HUD 16 px or more on a computer, 14 on a phone; figures that change are all one width.

## Shapes
- **Circles are instruments**: the small map, speed, the weapon wheel, the title. Ticks 2 px wide, every fifth longer. One lamp triangle is the index.
- **Plates** (3 px corners) carry words over the street: talk, the next turn, keys. No outlines, no glass, no blur, no pills.
- **Menus are words.** A 4 px notch of lamp light stands where you are. A box is only for the one thing a screen is for.
- **The menus are a sheet of night down the left side**; the city goes on beside it.
- Icons: 24 x 24, one line 1.8 wide with round ends (`js/icons.js`); clues are solid, because they are read at 24 px. No emoji.

## How it behaves
The middle is for aiming. Things show when they change and go quiet after: hint 9 s, street 4.5 s, money 5 s, weapon 6 s after the last shot. Full health is dim; it lights up when it changes. Nothing flashes more than three times a second, and `prefers-reduced-motion` stops the title's dial from turning.

## The phone

The home screen is the dial: the apps stand round it and the chosen one turns to the lamp at the top. Inside an app there are only lists of rows with the lamp notch at the left, the same as the menus, so wheel, keys, pad and fingers work alike everywhere. The camera's finder is the third dial: its ring turns as you zoom.
