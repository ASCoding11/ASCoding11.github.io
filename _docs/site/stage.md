# stage

`stage/` · [All notes](../../README.md)

The look shared by the site's apps since December 2026: Docket, Prompted, Boxed and Hype Cycle Exchange, with their guides and the teacher
page. Warm near-black ground, Mona Sans with wide headings, surfaces told apart by fill instead of outlines, pill buttons and a floating menu.

It is three files that do the same jobs as the ones at the site's root, so the apps could change without changing the main site:

- `stage/site.css`: the base styles (the root `site.css` for everything else)
- `stage/pages.css`: the colours, type and top bar (the root `pages.css`)
- `stage/theme.js`: the Auto / Light / Dark button (the root `theme.js`). It uses the same localStorage `theme`, so the choice still carries
  between the apps and the rest of the site.

**When you change one of the root files, check whether the apps need the same change here.** The home, Web Apps, Productivity and Engineering
pages, the Back Room and the reading pages still load the root files. If the main site moves to this look, point the apps back at the root
files and delete this folder.

Pages load them with a version (`?v=20261230b`): change it in every app page when a file here changes. Don't use `tabular-nums` with Mona
Sans: it turns on slashed zeros. On touch screens the menu links, fold-out headings and chips are at least 44 px tall.

Handwriting Typewriter and Canvas Wrapped have looks of their own and load none of this.

Also on this look: `grade-planner/`, `activities-list/`, `rubric-check/`, `test-me/`, `group-board/`. (Built from the same start, December 2026: each page is still one self-contained file.)
