# terms

`terms/` · [All notes](../../README.md)

the Terms of use, a plain reading page like About (`.guide` styles), linked from the footer of every public page
next to the privacy policy ("Terms") and from the top of `privacy.html`. It covers ages (under 13: no sign-in,
Marketplace or purchases; under 18: ask a parent before paying), fair play and what may be posted, the Marketplace
(sales are between buyer and seller), purchases (no cash value, final unless the law says otherwise, matching the
shop's "All sales are final"), ads, other people's content, no guarantees, and changes.

It says the site is run by two students, Arjun and Nico (first names only, Arjun's decision, 25 Dec 2026; it named
only Arjun before), to match About.

**It is a draft in our own words, not legal advice**: the owners should review it, and keep it in step with
`privacy.html`, the Marketplace rules and the shop whenever those change (update its "Last updated" date too). It is
in `_routes.json` (so its canonical link points at ascoding11.com) but not in `sitemap.xml`; add it there if it
should be indexed. Counted in analytics as `terms`. `privacy.html` also has sections for Prompted, buying items, the
Marketplace and children (added with the terms, same caveat).

English and Spanish: the page loads `lang.js`, `/pages-es.js` (the top menu and footer) and `terms/es.js`, with an
EN | ES switch under the intro. The Spanish says it is a translation and that the original is in English. **When you
change a line here, change it in `es.js` too, with the date**; `shop/tests/pageses.test.mjs` says which lines no longer
match (a line that doesn't match shows in English).
