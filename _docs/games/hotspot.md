# Hotspot

`e63334287a3deaa3/hotspot/` · [All notes](../../README.md)

Hotspot (Back Room), a daily "find the mystery country" game like Globle: every guess is coloured on the globe from
cream (far) to deep red (next door) by the distance between the nearest points of the two borders, the list keeps
the nearest at the top, and guesses are unlimited (give up is offered after 10). Small countries get a ring on the
globe; tapping a guessed one or its row shows it. Hooks: `add('wins')`, `max('streak')`, `min('guesses')` on a daily
win.

**Spanish:** `es.js` (loaded between `countries.js` and `geo.js`) has its words and, with Spanish on, swaps each
shown country name for the browser's Spanish name (`Intl.DisplayNames`), keeping the English name as an alias so
both can be typed; guesses are still saved by id. The names follow the language the page was opened in.

**Looks:** `locker.js` (see `pagelooks.js`) draws globe styles (the globe's `skin`, see `geo-data/` below), markers
on the country tapped or guessed last, and win effects, played once the globe has turned to the answer. A globe
style paints only the sea and the countries not guessed yet, in colours well clear of the heat colours and the
green; guessed countries go on top, in the game's exact colours.
