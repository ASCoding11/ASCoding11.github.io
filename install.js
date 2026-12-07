/*
 * "Install app": lets the site be installed as an app, using /manifest.webmanifest.
 *
 *   <link rel="manifest" href="/manifest.webmanifest">   in the <head>
 *   <script src="/install.js" defer></script>            on the home page only
 *   <button type="button" id="getapp">Install app</button>   in the home page's hero, inside .hero-app
 *
 * The manifest is linked from the home, projects/, productivity/ and engineering/ pages, so Chrome's own install
 * icon in the address bar shows on all of them. The home page's hero always shows the "Install app" button, next to
 * a line saying the app is how to get the site offline. Clicking the button:
 *   - opens the browser's own install prompt, when the browser has offered one (its beforeinstallprompt event:
 *     Chrome, Edge and Android);
 *   - otherwise opens a small note under the button that says how to install in this browser (iPhone and iPad: Share,
 *     then Add to Home Screen; Safari on a Mac: File, then Add to Dock; and so on), or, in a browser that can't
 *     install apps, that opened pages still work offline there. Escape, "Got it" or a click elsewhere closes it.
 * Inside the installed app there is no button: the home page's CSS hides it there (display-mode: standalone, and the
 * is-app class this script adds) and the line says "You're in the app". Once the app has been installed from the
 * page, the button goes away too. The installed app opens the home page in its own window, and pages and games
 * opened in it work offline the same way they do in the browser (sw.js, registered by offline.js).
 * Nothing is stored and nothing is sent anywhere.
 */
(function () {
  if (window.SiteInstall) return;
  window.SiteInstall = true;
  var asked = null, tip = null;

  function btn() { return document.getElementById('getapp'); }
  function row() { var b = btn(); return b && b.parentNode; }

  // What to say when the browser hasn't offered its own install prompt.
  function how() {
    var ua = navigator.userAgent || '';
    var ios = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    var firefox = /Firefox\/|FxiOS/.test(ua), chromium = /Chrome\/|Chromium\/|CriOS|Edg/.test(ua);
    var safari = /Safari\//.test(ua) && !chromium && !firefox && !/OPR\/|SamsungBrowser/.test(ua);
    if (ios) return ['On an iPhone or iPad', 'Tap the Share button, then "Add to Home Screen".'];
    if (/Android/.test(ua)) return ['On Android', 'Open the browser\'s menu (the three dots) and tap "Install app" or "Add to Home screen".'];
    if (safari) return ['In Safari on a Mac', 'Open the File menu and choose "Add to Dock".'];
    if (firefox) return ['Firefox can\'t install apps on a computer', 'Pages you\'ve opened here still work offline in Firefox. To get the app, open this page in Chrome, Edge or Safari.'];
    return ['In this browser', 'Click the install icon at the end of the address bar, or open the browser\'s menu and choose "Install". If it\'s already installed, open it from your apps.'];
  }

  function onKey(e) { if (e.key === 'Escape' && tip) { hideTip(); var b = btn(); if (b) b.focus(); } }
  function onOut(e) {
    var t = e.target;
    if (tip && !tip.contains(t) && !(t.closest && t.closest('#getapp'))) hideTip();
  }
  function hideTip() {
    if (!tip) return;
    tip.remove(); tip = null;
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('pointerdown', onOut, true);
  }
  function showTip() {
    var r = row(); if (!r) return;
    if (tip) { hideTip(); return; }
    var t = how(), h = document.createElement('b'), p = document.createElement('span'), ok = document.createElement('button');
    tip = document.createElement('div');
    tip.className = 'app-tip';
    tip.setAttribute('role', 'dialog');
    tip.setAttribute('aria-labelledby', 'getapp-h');
    tip.setAttribute('aria-describedby', 'getapp-p');
    h.id = 'getapp-h'; h.textContent = t[0];
    p.id = 'getapp-p'; p.textContent = t[1];
    ok.type = 'button'; ok.textContent = 'Got it';
    ok.addEventListener('click', function () { hideTip(); var b = btn(); if (b) b.focus(); });
    tip.appendChild(h); tip.appendChild(p); tip.appendChild(document.createElement('br')); tip.appendChild(ok);
    r.appendChild(tip);
    ok.focus();
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onOut, true);
  }

  // Installed from this page: no button any more, and the line says so.
  function done() {
    var r = row(); hideTip();
    if (!r) return;
    var line = r.querySelector('.in-browser');
    if (line) line.innerHTML = '<b>App installed.</b> Open it from your apps, with or without internet.';
    r.classList.add('got');
  }

  function click() {
    if (!asked) { showTip(); return; }
    var p = asked; asked = null;   // a prompt can be used only once; if it's dismissed, the note above takes over
    hideTip();
    p.prompt();
    if (p.userChoice && p.userChoice.then) p.userChoice.then(function (c) { if (c && c.outcome === 'accepted') done(); }, function () {});
  }

  function wire() {
    var b = btn(), r = row(); if (!b) return;
    if ((window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true) { r.classList.add('is-app'); return; }
    b.addEventListener('click', click);
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();   // keep Chrome's own mini-bar away; the button and the address-bar icon do the asking
    asked = e; hideTip();
  });
  window.addEventListener('appinstalled', function () { asked = null; done(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
