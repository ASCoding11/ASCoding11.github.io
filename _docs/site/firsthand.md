# firsthand

`firsthand/` · [All notes](../../README.md)

Firsthand (**preview, admin page only**: `window.FH_PREVIEW` at the top of its `index.html` sends anyone without the
`firsthand:preview` flag, which the admin page's card and College tab set, to `/productivity/`; `noindex`, out of
the sitemap, no card). Two real college applications, Nico's to UChicago and Arjun's to Princeton, with notes beside
the essays on what works and what they'd change, a comparison of what the two schools ask for, common questions with
the checked basics and each person's own answer, and a form to ask for help. Plain JavaScript, no framework.

- `kit.js` is shared with the admin page's College tab: the shape of the content (written out at its top), the
  limits, `tidy()` (checks anything loaded), and `marks()`, which finds each note's words in the essay. `page.js`
  draws the page, always as text and never as HTML. `content.js` is the real content, and it's public, so **don't
  put essays or personal details in it by hand**: it's made by the College tab when both are ready. It has the
  names, the schools, what each essay asks (in our words) and the questions' basics; their own answers, results and
  essays are empty until then.
- `sample.js` is made-up text that fills the gaps in the preview only, tagged "Sample" (there's a switch in the
  preview bar). It's never loaded once `FH_PREVIEW` is false, when empty parts are simply left out. The preview also
  shows the draft being typed on the College tab in the same browser, as it's typed.
- The form seals each request to the admin key in the browser and saves it as a `feedback` note (`game: 'college'`,
  `kind: 'other'`, the usual fields and limits, shared one-a-minute and five-a-day counts), so **no rules to add**.
  The text being typed stays in that tab (sessionStorage `firsthand:ask`).
- The facts (dates, essay limits, test policies) were checked in December 2026 and change every year; check them
  again each summer. To publish, follow the checklist on the College tab. Its first point matters most: not before
  every decision is in and neither of them is still sending these essays anywhere.
