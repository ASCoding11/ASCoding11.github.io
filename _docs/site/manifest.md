# manifest.webmanifest

`manifest.webmanifest` · [All notes](../../README.md)

`manifest.webmanifest`, `install.js`, `icons/`: the site as an installable app (named "ASCoding": the manifest's
`name` and `short_name`, plus `apple-mobile-web-app-title` and `application-name` on the four linking pages, since
iPhone and iPad otherwise name the icon after the page title). The home, `projects/`, `productivity/` and
`engineering/` pages link `/manifest.webmanifest` (plus the favicon, `theme-color` and Apple touch icon from
`icons/`), so Chrome and Edge show their install icon in the address bar there and Android offers Add to Home
screen. The app's `id`, `start_url` and `scope` are all `/`: it opens the home page in its own window, keeps the
whole site in that window, and works offline through the same `sw.js` (registered by `offline.js` on the home page).
It is a separate app from the phone page's "ASCoding games" (`e63334287a3deaa3/m/manifest.webmanifest`, whose `id`
is its own start address), so both can be installed. `install.js` (deferred `<script>`, home page only) runs the
"Install app" button in the home page's hero (`#getapp`, inside `.hero-app`, beside a line saying the app is the way
to have the site offline). In a browser the button is always there. Clicking it opens the browser's own install
prompt when the browser has offered one (its `beforeinstallprompt` event: Chrome, Edge and Android); otherwise it
opens a short note under the button that says how to install in that browser (iPhone and iPad: Share, then Add to
Home Screen; Safari on a Mac: File, then Add to Dock; Firefox on a computer can't install apps, so the note says
opened pages still work offline there). Escape, "Got it" or a click elsewhere closes the note. Inside the installed
app the button is hidden and the line says "You're in the app"; once the app has been installed from the page, the
button goes away too. Nothing is stored or sent. `icons/app.svg` (rounded) and `icons/app-maskable.svg` (full-bleed,
for Android's shaped icons) are the sources; the PNGs were made from them with `rsvg-convert` (192 and 512, maskable
512, Apple 180). Change the SVGs and remake the PNGs to change the icon. The logo is centred in every app icon by
its outline (equal black margin left and right, top and bottom), not by the line between the tiger and the bird,
which sits a little left of centre as a result; keep it that way when the icon changes, or it looks lopsided on a
home screen. The logo is 80% of the icon's height in the normal icons (10% black above and below), and in the
maskable one as big as it can be while staying inside Android's safe circle (every part of it within 200 of the 512
px icon's centre), so no phone's icon shape cuts it off. The browser-tab icon is different: `icons/favicon-32.png`,
`icons/favicon-96.png` and `/favicon.ico` (16, 32 and 48 px) have a transparent background and are cropped to the
logo so it fills the tab. They were made from `icons/app-512.png` with Python's Pillow: the black connected to the
edges keyed out (edge pixels unmixed from black so there's no dark fringe), then cropped to the logo with a 2%
margin on a square canvas. Pages link the two PNGs, not `app.svg` (which has the black background). `/favicon.ico`
is the icon browsers ask for by themselves on pages that don't link one, such as the Back Room games. Remake all
three when the icon changes.

**Share previews and icons on public pages:** every public page in `sitemap.xml` has a `<meta name="description">`,
a canonical link, Open Graph tags (`og:type`, `og:site_name`, `og:title`, `og:description`, `og:url` equal to the
canonical, `og:image`) and a `twitter:card`, and links the three icon lines from `icons/` (the two favicon PNGs and
the Apple touch icon). Pages with a `preview.jpg` (1920 × 1200) use it as `og:image` with `summary_large_image`;
About, Contact and the Marketplace use `icons/app-512.png` with `summary`. When adding a public page, copy these
from a page like `productivity/index.html`. Never add them to the Back Room.
