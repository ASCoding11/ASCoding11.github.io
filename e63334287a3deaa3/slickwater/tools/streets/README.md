# Streets: how the pictures are made

Needs Python 3 with numpy and Pillow. All sources are CC0 (`credits/streets.md`).

    mkdir src && cd src && python3 -I ../fetch.py && cd ..     # downloads the photographs (about 100 MB, not kept in the repo)
    python3 -I leaves.py src out [cells]                       # 16 cells of leaves: assets/streets/leaves.2048.webp, leaves.low.webp
    python3 -I surf.py src out                                 # barks, paint, film, boards: assets/streets/surf.512.webp, surf.low.webp

The cells of the leaf sheet, in order: plane, locust, pear, oak, ginkgo, cherry, elm, box, ivy, umbel, grass, straw, fern, yew, herb, blossom. `js/city/trees.js` and `js/city/park.js` use them by name.

`surf.py` prints the average colour of every surface. When one changes, copy its line into `P.MEAN` in `js/city/pool.js` and raise `VERSION` there, or barks and paint come out in the wrong colour.

Where the woods of Central Park are, and how thick, is `RP.Park.wood(x, z)` in `js/city/park.js` (`LAWN` and `THICK` list the open lawns and the thickets).
