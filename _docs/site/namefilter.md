# namefilter.js

`namefilter.js` · [All notes](../../README.md)

`namefilter.js` (site root): the name filter. Every page where players pick a name others can see loads it with a
plain `<script src="/namefilter.js"></script>` right after `<meta charset>` (every Back Room game, the Back Room and
phone pages, Hype Cycle Exchange, Boxed and the home page, where only the ascoding11.com landing redirect comes
before it; not the admin page). `NameFilter.clean(name)` masks rude words at the start of a word after their first
letter (`F***face`), the same way and with the same look-alike digits as `social.js`'s and `leaderboard.js`'s
`mask`, and turns a name that hides one of the worst words some other way (`f.u.c.k`, `fuuuck`, `xfuckx`) into
`Player`; clean names come back unchanged. On its own it cleans the name boxes the games use (`#name`, `#inName`,
`#joinName`, `#hostName`, `#newName`, `#ptyName`, or any `input[data-name-filter]`, such as the Online name box) on
load, on blur or change, and on any click, Enter or submit before the game's own handlers run, so Play, Join and
Host always read a cleaned name; it doesn't change a name while it's being typed. `social.js`, `party.js`,
`leaderboard.js` and `stats.js` also pass every name through it in their `cleanName`, so names other people already
saved are masked where those panels show them. A new game gets it by using one of those ids for its name box (or
`data-name-filter`) and adding the script tag. The word lists are stored in ROT13; the comment at the top of the
file says how to add words, and which list also looks for words hidden inside names.

**What it covers:** rude words in English and Spanish, and phone numbers. Accented letters count as the plain letter,
except ñ, which is its own letter. A rude word also counts after a digit, at a capital in the middle of a name
(`BigDog` is two words) and after decorative x's; any rude word spelled out a letter at a time turns the name into
`Player`. A phone number is seven or more digits with at most three spaces, dots, dashes or brackets between them: its
digits are starred, and a name that is nothing but a number becomes `Player`. Scores with commas, two years, runs such as
1234567 and numbers with only one or two different digits are left alone.

**Three lists:** `WORDS` match the start of a word, `WHOLE` only a whole word (real names start the same way), and
`WORST` anywhere in the name. A few real names and ordinary words are still masked because they are also rude words;
words that are mostly real names are left off on purpose, so check real names, Spanish ones too, before adding one.

**The server's copy:** `functions/_wallet.js` has the same code as `nameClean`, for the shop's gift notes and names, with
the lists in `functions/_namefilter.js`. After any change here run `node e63334287a3deaa3/shop/tools/server-data.js`, copy
the code between `norm()` and `clean()` across if it changed, and run `e63334287a3deaa3/shop/tests/server.test.mjs`, which
compares the two.
