# contact

`contact/` · [All notes](../../README.md)

the contact page, linked from the footer of every public page, from About and from the privacy policy. A form with
an optional name, an optional email for a reply, a "What's it about?" choice (kind `other`, `bug` or `idea`) and the
message. Each message is stored exactly like a note from the Back Room's feedback box (`feedback.js`): one Firestore
document in `feedback` = `{uid, ts, game: 'site', kind, box}`, with `box` = `{msg, name, contact, page}` sealed to
the admin key, so it shows on the admin page's Feedback tab with the name and email, and no rules change was needed.
The admin public key and the seal function are copied into the page (from `e63334287a3deaa3/adminkey.js`): **if the admin key is ever replaced, replace `PUB` in
`contact/index.html` too.** Shares feedback.js's limits through localStorage `fbk:sent` (one message a minute, five
a day per browser); the unsent draft is kept as `contact:draft`. A hidden `website` field catches simple bots (if
it's filled in, the page shows Thanks and sends nothing). Counted in analytics as `contact`; in `sitemap.xml`.

English and Spanish: the page loads `lang.js`, `/pages-es.js` (the top menu and footer) and `contact/es.js` (its own
words and what the form says back), with an EN | ES switch under the intro. When you change a line in the page, change
it in `es.js` too; `shop/tests/pageses.test.mjs` says which lines no longer match.
