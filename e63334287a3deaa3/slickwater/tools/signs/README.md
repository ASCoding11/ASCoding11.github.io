# The shop signs

`names1.txt` to `names5.txt`: `kinds|neighbourhoods|words|small line|font|style|ground/letters/second colour`; `names6.txt`: signs read from the top down.
Every name is made up. Before adding some, check them against the real ones (step 1 of `tools/shops/README.md` has the lists): a name that only says what a shop is ("PIZZA") is fine,
a real shop's own name is not.

Styles: p painted, b lit box, c raised letters lit from inside, h letters with light behind them, n neon, g gold leaf on glass, a awning, v plain letters on the wall.
Neighbourhoods are in `tools/shops/build.py` (`area`); `*` is anywhere.

`node make.js <work>` draws them with `signs.html` (Google Fonts), `python3 -I pack.py <work> assets/tex [sheets]` turns them into sheets of distances. At most 640 names, 48 upright.
The order of the names is what `shops.bin` counts by, so run `tools/shops/build.py` after every change here.
