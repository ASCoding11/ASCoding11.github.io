# logo

`logo/` · [All notes](../../README.md)

the ASCoding logo (the tiger, the phoenix and the AS letters) in two versions that differ only in one colour:
`as-logo-light-mode` has the letters and the tiger's stripes in black, for light backgrounds, and
`as-logo-dark-mode` has them in white, for dark ones. Each comes as an SVG (1314 × 1009, about 8 KB: an orange
layer, #EF9438, a maroon layer, #74140D, and the black or white layer on top, traced from the original picture of
the logo) and as a PNG twice that size (2628 × 2018, transparent background) for places that can't take an SVG. The
site uses the SVGs as CSS backgrounds, so each page downloads only the one for its theme: the white version by
default, since these pages are dark unless Light is picked, and the black one when it is
(`:root[data-theme="light"]`). The logo is in the top bar of the home page and of every page that loads `pages.css`
(`.wordmark::before`, 36 × 28 px, hanging 4 px over the line above and below so the bar is no taller than it was
with the old dot), and large in the home page hero, beside the name, or above it on screens up to 860 px wide or
taller than they are wide (`.hero-logo`, inside the `<h1>` and sized in em so it grows and shrinks with the name,
with `aria-hidden` since the name says the same; the name tops out at 218 px so the two always fit the 1180 px
column). The favicon and app icons in `icons/` are separate and unchanged. To change the logo, replace both SVGs
(and PNGs) under the same names, keeping the two versions identical apart from that one colour.
