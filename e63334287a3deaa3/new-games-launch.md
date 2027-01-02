# Opening Patch Attack

Patch Attack (`turf/`, rooms `pa-`) is an admin-only preview: an owner wants to test it first (23 December 2026). It
was public for a short while that day, so everything it needs was already written once and is in the repo's history.
Opening it is the owners' decision. Nothing in this file is live.

The release commit holds the ready-made card, phone row, typed addresses, search words, Leaderboards boards, miles,
Party, Online, Hot right now and suggestion box rows, Spanish, sitemap and Games page entry:

| Game | Release commit | What's new commit |
|---|---|---|
| Patch Attack | `1eca0df` (a merge; compare with its first parent) | `013f147` |

1. In its `index.html` set `TURF_PREVIEW` to `false`, and change the robots line back to
   `<meta name="robots" content="index,follow">` with
   `<link rel="canonical" href="https://ascoding11.com/e63334287a3deaa3/<folder>/">` under it.
2. Put its shared lines back. From the repo root, with `R=1eca0df`:

   ```bash
   git diff $R^1 $R -- 404.html _routes.json sitemap.xml play/games.json e63334287a3deaa3/{es,feedback,gamesearch,hot,leaderboard,miles,party,playingnow,social}.js e63334287a3deaa3/index.html e63334287a3deaa3/m/index.html | git apply --3way
   ```

   Where a line has changed since, git marks the conflict: keep what is there now and add the game. The invite code
   (`pa`) in `index.html` and `m/index.html` was left in, so skip that. Recount the "N games" numbers.
3. Run `python3 .claude/scripts/gen_play_pages.py`.
4. Check that `preview.jpg` and `m/thumbs/<folder>.jpg` still look like the game, and that the card's words, the Games
   page and the Spanish still match it: it may have changed while it was a preview.
5. What's new: write a new file in `news/` (see its README). The old text is in the What's new commit.
6. `README.md` and `.claude/agents/`: take out "preview, admin page only" and the preview note, and take its button off
   the admin page. When every game here is open, delete this file.
