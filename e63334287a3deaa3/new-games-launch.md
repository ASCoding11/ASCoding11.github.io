# Opening Full Paddock

Full Paddock (`paddock/`) has never been public. Its save sync, `preview.jpg` and thumbnails are already in. When an owner
says to open it:

1. `paddock/index.html`: `PADDOCK_PREVIEW` to `false`; robots to `index,follow`; under it
   `<link rel="canonical" href="https://ascoding11.com/e63334287a3deaa3/paddock/">`. Add that address to `sitemap.xml`.
2. **Card** in `index.html` (copy Slipstream's markup), genre "Racing". Blurb: "Every kind of car, eight circuits, one of
   you." Recount the section's games.
3. **Phone row** in `m/index.html` `GROUPS`: `['paddock','Full Paddock','Circuit racing with 27 cars of every kind.',1],`
4. **Typed address** in `404.html`: `paddock` and `full-paddock` in `GO`. **Invites**: `fp: 'paddock'` in the prefix lists of
   the root `index.html` and `m/index.html`, and `data-invite="fp"` on the Play button (the relay already knows `fp`).
5. `feedback.js` `['paddock', 'Full Paddock']`; `gamesearch.js`
   `'paddock': 'racing cars circuit track driving simulator time trial ghost'`; `miles.js` needs a badge.
6. `play/games.json` (then `python3 .claude/scripts/gen_play_pages.py`), a `kind: "game"` What's new entry in `news/`, and
   take the preview notes out of `README.md` and `.claude/agents/full-paddock.md`, and its button off the admin page.
