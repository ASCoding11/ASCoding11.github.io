/*
 * Back Room feedback box.
 *
 *   <script src="/e63334287a3deaa3/feedback.js" defer></script>
 *
 * Puts a suggestion box at the very top of the page (the first thing in #home or .wrap): a
 * small heading, "Add any suggestions or report any errors", over one empty text box that
 * says "Suggestion here...". Nothing has to be picked first. The box grows and a Send button
 * appears once it has the cursor or some text in it. (It used to be a bar that opened into a
 * form asking for the kind of note, the game, a name and a way to reply; notes from this box
 * are stored the same way with game and kind both "other" and the name and reply left empty.)
 *
 * Each note becomes one Firestore document in `feedback` (same `rumblekarts` project as
 * the games): {uid, ts, game, kind, box}, with uid the sender's Firebase account, ts set by
 * the server, and box = {msg, name, contact, page} sealed to the admin public key
 * (adminkey.js, loaded when a note is sent), so only someone with both admin codes can read
 * the message, on the Feedback tab of the Back Room's admin page. game and kind stay plain
 * so the list can be filtered. (Notes sent before this change are plain
 * {msg, game, kind, name, contact, page, uid, ts}; the admin page shows both.) The
 * browser signs in first (a Google account from account.js if there is one, otherwise the
 * same anonymous account the games use). Nothing is saved until the `feedback` block from
 * README.md is added to the Firestore rules; until then the box says feedback isn't
 * switched on yet.
 *
 * Limits here are only manners (one note a minute, five a day per browser); the rules do
 * the real checking of keys, types and sizes.
 *
 * Anything with a data-feedback-open attribute (the "Want more games?" button under the games
 * on the Back Room and phone pages) scrolls to the box and puts the cursor in it; so does
 * window.BackRoomFeedback.open().
 *
 * Any element with data-bring-back (the end of the games on the Back Room and phone pages) gets the small "Ask for a
 * game back" form: pick an archived game (ARCHIVED below), optionally say what to change, and it's sent as an ordinary
 * note with kind 'idea', game = the archived folder and the sealed message starting "Bring back: " (see mountBack).
 * Above it, the same element gets a "What game do you want us to make?" form: a one-line name and an optional
 * description box, sent as a note with kind 'idea', game 'other' and the sealed message starting "New game idea: ",
 * with "Description: ..." on the next line when they wrote one (see mountNew).
 *
 * Loaded with data-list-only (as the admin page does), it only shares the game lists.
 */
(function () {
  var CFG = { apiKey: 'AIzaSyDZD_Ku8cixteXfwkDYzGv3GKiZFF8sRSM', authDomain: 'rumblekarts.firebaseapp.com', projectId: 'rumblekarts' };
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var DOCS = 'projects/' + CFG.projectId + '/databases/(default)/documents';

  // Back Room game folders, in the order of the Back Room page. Add new games here. 'site' (first) is for notes about
  // the website itself, e.g. from the home page's #new view; it passes the rules' [a-z0-9-] check like the folders.
  var GAMES = [
    ['site', 'The website, not a game'],
    ['rumble-karts', 'Rumble Karts'], ['shell-crackers', 'Shell Crackers'], ['backrooms-1v1', 'Backrooms 1v1–4v4'],
    ['slipstream', 'Slipstream'], ['paddock', 'Full Paddock'], ['boostball', 'Boostball'], ['coil', 'Slither Snake'], ['ski', 'Powder Flip'], ['trivium', 'Trivium'],
    ['showdown', 'Showdown'], ['chromaflage', 'Chromaflage'], ['spire', 'Spire'], ['turbo-trail', 'Turbo Trail'],
    ['escapade', 'Escapade'], ['updraft', 'Updraft'], ['odd-one-out', 'Props vs Hunters'], ['tumble-trials', 'Tumble Trials'],
    ['puffer-party', 'Puffer Party'], ['say-squish', 'Say Squish!'], ['keyed-up', 'Keyed Up'], ['drift', 'Slide Squad'], ['blockstorm', 'Blockstorm'], ['lanternhold', 'Tower Defense'], ['bunkfall', 'Bed Battles'], ['hush-pools', 'Dark Splash'], ['sky-duel', 'Sky Duel'], ['threeline', 'Threeline'], ['stormrig', 'Stormrig'], ['longspur', 'Longspur'], ['groundbreaker', 'Groundbreaker'], ['thunderwake', 'Thunderwake'], ['hemlock', 'Starving Trials'], ['ironveil', 'WWII: Frontline'], ['warzone', 'WWII Frontline: Crossroads'], ['putterby', 'Putt Putt'], ['kerfuffle', 'Smash Dudes'], ['fairwild', 'Golf Tour'], ['surf', 'Greenroom'], ['skate', 'Curb Club'], ['blitzline', 'Blitzline'], ['fastbreak', 'Fastbreak'], ['pitchside', 'Pitchside'], ['ironwing', 'WWII: Ironwing'], ['slickwater', 'Grand Burglary'], ['daily', 'Daily Puzzles (any daily puzzle)'], ['other', 'Something else (the site, parties…)']
  ];
  // Archived Back Room games (README: Archived Back Room games), by folder, with 'p' on the daily puzzles. The "Ask for a
  // game back" form at the end of the games (any element with data-bring-back) lists them, and the admin page names
  // notes about them from here. They're kept out of GAMES, so the admin page's stats are unchanged. When a game comes
  // back, take its row out of here (and add it to GAMES if it's a game, not a daily puzzle). The Archive tab (archive.js) lists
  // exactly these, so a game taken out of here leaves the Archive too.
  var ARCHIVED = [
    ['abyssal', 'Abyssal'], ['flickerwood', 'Flickerwood'], ['hail-mary', 'Hail Mary'],
    ['kartwheel', 'Kartwheel'], ['patchwork-tower', 'Patchwork Tower'], ['quarry', 'Quarry'], ['starhop', 'Starhop'],
    ['tidewick', 'Tidewick'],
    ['back-four', 'Back Four', 'p'], ['crossbar', 'Crossbar', 'p'], ['crosslet', 'Crosslet', 'p'], ['deadline-day', 'Deadline Day', 'p'],
    ['fourcast', 'Fourcast', 'p'], ['journeyman', 'Journeyman', 'p'], ['outline', 'Outline', 'p'],
    ['overland', 'Overland', 'p'], ['quartets', 'Quartets', 'p'], ['scout-report', 'Scout Report', 'p'],
    ['sleight', 'Sleight', 'p'], ['stat-duel', 'Stat Duel', 'p'], ['teamsheet', 'Teamsheet', 'p'], ['top-bins', 'Top Bins', 'p'],
    ['unfurl', 'Unfurl', 'p'], ['warmer', 'Warmer', 'p']
  ];
  // A request from that form is an ordinary note (kind 'idea', game = the archived folder) whose sealed message starts
  // with this, so the admin page can mark and filter it.
  var BACK = 'Bring back: ';
  var NEWG = 'New game idea: ';   // the start of a note from the new-game idea box (mountBack), so the admin page can tell them apart
  var KINDS = [['idea', 'Idea or change'], ['bug', 'Bug'], ['other', 'Something else']];
  var MAX = { msg: 1000, name: 40, contact: 80, page: 200 };
  var GAP = 60e3, PER_DAY = 5;
  var IDEA = { name: 200, desc: 700 };   // new-game idea form: name and description lengths (together well under MAX.msg)
  var DESC = '\nDescription: ';
  // Spanish (lang.js): this script's words.
  (function es(n) {
    if (!window.BackRoomLang) { if (n < 100) setTimeout(function () { es(n + 1); }, 100); return; }
    BackRoomLang.add({
      'Suggestions': 'Sugerencias', 'Add any suggestions or report any errors': 'Deja una sugerencia o avisa de un error', 'Suggestion here...': 'Escribe tu sugerencia...',
      'Send': 'Enviar', 'Only the site\'s team can read these. Please don\'t put passwords or anything private in it.':
        'Solo el equipo del sitio puede leerlas. No pongas contraseñas ni nada privado.',
      'Thanks!': '¡Gracias!', 'We\'ll read it.': 'Lo vamos a leer.', 'Send another': 'Enviar otra', 'Write a few words first.': 'Primero escribe algunas palabras.',
      'That\'s {n} notes from this browser today. Thanks! Try again tomorrow.': 'Ya van {n} notas desde este navegador hoy. ¡Gracias! Vuelve a intentarlo mañana.',
      'You just sent one. Wait {n} seconds and try again.': 'Acabas de enviar una. Espera {n} segundos y vuelve a intentarlo.', 'Sending…': 'Enviando…',
      'Suggestions aren\'t switched on yet. They still have to be turned on, so nothing was sent. Your message is kept here; try again another day.':
        'Las sugerencias todavía no están activadas. Todavía hay que activarlas, así que no se envió nada. Tu mensaje queda guardado aquí; inténtalo otro día.',
      'Too many people are signing in right now. Wait a minute and try again.': 'Hay demasiada gente iniciando sesión ahora. Espera un minuto y vuelve a intentarlo.',
      'Couldn\'t send it. Check your connection and try again.': 'No se pudo enviar. Revisa tu conexión y vuelve a intentarlo.',
      'Ask for a game back': 'Pedir que vuelva un juego', 'Miss a game we took away? Ask for it back': '¿Extrañas un juego que quitamos? Pide que vuelva',
      'Pick a game': 'Elige un juego', 'Games': 'Juegos', 'Daily puzzles': 'Puzles diarios', 'Ask for it back': 'Pedir que vuelva',
      'Anything you\'d change in it? (optional)': '¿Algo que le cambiarías? (opcional)', 'Pick a game first.': 'Primero elige un juego.',
      'Ask for another': 'Pedir otro',
      'What game do you want us to make?': '¿Qué juego quieres que hagamos?', 'Send idea': 'Enviar idea', 'Suggest another': 'Sugerir otro',
      'e.g. a tennis game you can play with friends': 'p. ej. un juego de tenis para jugar con amigos', 'Type the game you want first.': 'Primero escribe el juego que quieres.',
      'Describe it: how you play, what makes it fun (optional)': 'Descríbelo: cómo se juega, qué lo hace divertido (opcional)'
    });
  })(0);

  window.BackRoomFeedback = {
    games: GAMES.map(function (g) { return g.slice(); }), kinds: KINDS.map(function (k) { return k.slice(); }),
    archived: ARCHIVED.map(function (g) { return g.slice(); }), backPrefix: BACK, newPrefix: NEWG
  };
  var me = document.currentScript;
  var BASE = (me && me.src ? new URL(me.src, location.href).pathname : '/e63334287a3deaa3/feedback.js').replace(/[^/]*$/, '');
  if (me && me.hasAttribute('data-list-only')) return;

  function store(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
    } catch (e) { return null; }
  }
  var memSent = [];
  function sentTimes() {
    var t = Date.now(), a;
    try { a = JSON.parse(store('fbk:sent') || '[]'); } catch (e) { a = []; }
    if (!Array.isArray(a)) a = [];
    a = a.concat(memSent).map(Number).filter(function (x) { return x > t - 864e5 && x <= t + 6e4; });
    return a.sort(function (x, y) { return x - y; });
  }
  function noteSent() {
    var a = sentTimes(); a.push(Date.now()); memSent = a.slice(-PER_DAY);
    store('fbk:sent', JSON.stringify(memSent));
  }
  // The manners check shared by the box, the bring-back form and send(): '' when a note may go now, else why not.
  function tooSoon() {
    var t = sentTimes(), now = Date.now();
    if (t.length >= PER_DAY) return 'That\'s ' + PER_DAY + ' notes from this browser today. Thanks! Try again tomorrow.';
    if (t.length && now - t[t.length - 1] < GAP) return 'You just sent one. Wait ' + Math.ceil((GAP - (now - t[t.length - 1])) / 1000) + ' seconds and try again.';
    return '';
  }
  function failText(err) {
    var c = (err && err.code) || '';
    if (c === 'denied') return 'Suggestions aren\'t switched on yet. They still have to be turned on, so nothing was sent. Your message is kept here; try again another day.';
    if (c === 'busy') return 'Too many people are signing in right now. Wait a minute and try again.';
    return 'Couldn\'t send it. Check your connection and try again.';
  }
  function cut(s, n) {
    s = String(s || '').replace(/\r\n?/g, '\n').trim();
    if (s.length > n) { s = s.slice(0, n); if (/[\ud800-\udbff]$/.test(s)) s = s.slice(0, -1); s = s.trim(); }
    return s;
  }

  function start() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-bring-back]'), mountBack);
    if (document.getElementById('fbk')) return;
    var host = document.getElementById('home') || document.querySelector('.wrap');
    if (!host) return;

    var css = document.createElement('style');
    css.textContent =
      '.fbk{margin:12px 0 0;color:var(--ink,#16201b);font-family:var(--body,system-ui,sans-serif);font-size:14px;line-height:1.45}' +
      '#home > .fbk{margin:0 0 16px}' +
      '.fbk *{box-sizing:border-box}.fbk [hidden]{display:none!important}' +
      '.fbk form{display:grid;gap:6px;margin:0}' +
      '.fbk-lab{display:flex;align-items:baseline;gap:10px;margin:0;font-family:var(--mono,monospace);font-size:11.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-2,#4a5751)}' +
      '.fbk-cnt{margin-left:auto;font-weight:500;letter-spacing:0;text-transform:none}' +
      '.fbk-cnt.hi{color:var(--down,#b42318)}' +
      '.fbk textarea{display:block;width:100%;font:inherit;font-size:16px;line-height:1.4;color:var(--ink,#16201b);background:var(--panel,#fff);border:1px solid var(--line,#d3dad2);border-radius:12px;padding:10px 12px;min-height:46px;height:46px;resize:vertical;transition:height .15s ease}' +
      '.fbk textarea::placeholder{color:var(--ink-2,#4a5751);opacity:.75}' +
      '.fbk[data-on] textarea{height:104px}' +
      '.fbk textarea:focus{outline:2px solid var(--accent,#1d6a4b);outline-offset:0;border-color:transparent}' +
      '.fbk-acts{display:none;flex-wrap:wrap;align-items:center;gap:8px 12px}' +
      '.fbk[data-on] .fbk-acts,.fbk-done .fbk-acts{display:flex}' +
      '.fbk-acts button{font:inherit;font-weight:600;font-size:15px;min-height:40px;padding:7px 18px;border-radius:9px;border:1px solid var(--line,#d3dad2);background:var(--panel-2,#f6f8f4);color:var(--ink,#16201b);cursor:pointer}' +
      '.fbk-acts .fbk-send{background:var(--accent,#1d6a4b);border-color:var(--accent,#1d6a4b);color:var(--accent-ink,#fff)}' +
      '.fbk-acts button[disabled]{opacity:.6;cursor:default}' +
      '.fbk-msg{margin:0;flex:1 1 220px;font-size:13px;color:var(--ink-2,#4a5751);overflow-wrap:anywhere}' +
      '.fbk-msg.err{color:var(--down,#b42318)}' +
      '.fbk-done{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;border:1px solid var(--line,#d3dad2);border-radius:12px;background:var(--panel,#fff);padding:10px 14px}' +
      '.fbk-done p{margin:0;flex:1 1 220px}' +
      '.fbk-done b{color:var(--accent,#1d6a4b)}' +
      '@media (prefers-reduced-motion: reduce){.fbk textarea{transition:none}}';
    document.head.appendChild(css);

    // One heading and one empty box: no kind or game to pick first. Notes are stored as before, with game and kind
    // both "other" (the admin page's filters still work), and no name or reply field.
    var FINE = 'Only the site\'s team can read these. Please don\'t put passwords or anything private in it.';
    var box = document.createElement('div');
    box.id = 'fbk'; box.className = 'fbk'; box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'Suggestions');
    box.innerHTML =
      '<form novalidate>' +
        '<label class="fbk-lab" for="fbk-ta"><span>Add any suggestions or report any errors</span><span class="fbk-cnt" aria-hidden="true"></span></label>' +
        '<textarea id="fbk-ta" name="msg" rows="1" maxlength="' + MAX.msg + '" placeholder="Suggestion here..."></textarea>' +
        '<div class="fbk-acts"><button type="submit" class="fbk-send">Send</button><p class="fbk-msg" role="status" aria-live="polite"></p></div>' +
      '</form>' +
      '<div class="fbk-done" hidden><p><b>Thanks!</b> We\'ll read it.</p><div class="fbk-acts"><button type="button" class="fbk-again">Send another</button></div></div>';

    var $ = function (s) { return box.querySelector(s); };
    var form = $('form'), done = $('.fbk-done');
    var ta = form.elements.msg, send = $('.fbk-send'), msg = $('.fbk-msg'), cnt = $('.fbk-cnt');

    function count() { var n = ta.value.length; cnt.textContent = n > MAX.msg - 200 ? n + ' / ' + MAX.msg : ''; cnt.classList.toggle('hi', n > MAX.msg - 50); }
    function say(t, err) { msg.textContent = t || FINE; msg.classList.toggle('err', !!err); }
    // The box grows and shows Send once it has the cursor or some text in it.
    function show() { box.toggleAttribute('data-on', document.activeElement === ta || !!ta.value || send.disabled || msg.classList.contains('err')); }

    ta.value = store('fbk:draft') || '';
    count(); say(''); show();

    // "Tell Arjun" buttons elsewhere on the page (data-feedback-open) bring the box into view and put the cursor in it.
    // A value on the attribute (data-feedback-open="Puzzles: ") starts an empty box with that text, so the note says
    // what it's about; it isn't saved as a draft until they type, and a note that is only that text isn't sent.
    var preset = '';
    function openHere(start) {
      var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      box.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
      if (form.hidden) { done.hidden = true; form.hidden = false; }
      if (typeof start === 'string' && start && !ta.value.trim()) { preset = String(start).slice(0, 60); ta.value = preset; count(); }
      ta.focus({ preventScroll: true });
      try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) {}
      show();
    }
    window.BackRoomFeedback.open = openHere;
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest && e.target.closest('[data-feedback-open]');
      if (t) { e.preventDefault(); openHere(t.getAttribute('data-feedback-open') || ''); }
    });
    ta.addEventListener('focus', show);
    ta.addEventListener('blur', function () { setTimeout(show, 150); });   // after a click on Send has landed
    ta.addEventListener('input', function () { count(); store('fbk:draft', ta.value ? ta.value.slice(0, MAX.msg) : null); if (msg.classList.contains('err')) say(''); show(); });
    box.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.activeElement === ta) { e.stopPropagation(); ta.blur(); } });
    $('.fbk-again').addEventListener('click', function () { done.hidden = true; form.hidden = false; say(''); ta.focus(); show(); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (send.disabled) return;
      var text = cut(ta.value, MAX.msg);
      if (!text || (preset && text === cut(preset, MAX.msg))) { say('Write a few words first.', true); ta.value = ''; count(); ta.focus(); show(); return; }
      var soon = tooSoon();
      if (soon) { say(soon, true); show(); return; }
      var doc = { msg: text, game: 'other', kind: 'other', name: '', contact: '', page: String(location.pathname || '/').slice(0, MAX.page) };
      send.disabled = true; send.textContent = 'Sending…'; say('');
      submit(doc).then(function () {
        noteSent(); store('fbk:draft', null);
        ta.value = ''; count();
        form.hidden = true; done.hidden = false; done.querySelector('.fbk-again').focus({ preventScroll: true });
      }, function (err) {
        say(failText(err), true);
      }).then(function () { send.disabled = false; send.textContent = 'Send'; show(); });
    });

    host.insertBefore(box, host.firstChild);
  }

  // ---- Firebase: reuse the page's app and account if there is one, else sign in like the games do ----
  function load(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(fail('net')); };
      document.head.appendChild(s);
    });
  }
  function fail(code) { var e = new Error(code); e.code = code; return e; }
  function timeout(p, ms) { return Promise.race([p, new Promise(function (_, rej) { setTimeout(function () { rej(fail('net')); }, ms); })]); }
  var booting = null;
  function user() {
    if (booting) return booting;
    booting = (async function () {
      if (window.SiteAccount && SiteAccount.boot) { try { await timeout(SiteAccount.boot(), 12000); } catch (e) {} }
      if (!window.firebase) await load(SDK + 'firebase-app-compat.js');
      if (!firebase.auth) await load(SDK + 'firebase-auth-compat.js');
      var app = firebase.apps.filter(function (a) { return a.options.apiKey === CFG.apiKey; })[0] ||
        firebase.initializeApp(CFG, firebase.apps.length ? 'feedback' : undefined);
      var auth = app.auth();
      // Signing in can take 10-20 s on a slow phone on school Wi-Fi: give it 25 s, like the games.
      await timeout(new Promise(function (r) { var s = auth.onAuthStateChanged(function () { s(); r(); }); }), 25000);
      if (auth.currentUser) return auth.currentUser;
      try { return (await timeout(auth.signInAnonymously(), 25000)).user; }
      catch (e) { throw fail(/too-many|quota/.test(e && e.code || '') ? 'busy' : /network/.test(e && e.code || '') || e.code === 'net' ? 'net' : 'auth'); }
    })();
    booting.catch(function () { booting = null; });
    return booting;
  }
  function rid() {
    var a = new Uint8Array(20), c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', s = '';
    crypto.getRandomValues(a); for (var i = 0; i < a.length; i++) s += c[a[i] % c.length];
    return s;
  }
  // The admin public key and BackRoomSeal (adminkey.js), loaded the first time a note is sent.
  var keyP = null;
  function sealer() {
    if (window.BackRoomSeal) return Promise.resolve(window.BackRoomSeal);
    if (!keyP) {
      keyP = new Promise(function (res, rej) {
        var s = document.createElement('script'); s.src = BASE + 'adminkey.js';
        s.onload = function () { if (window.BackRoomSeal) res(window.BackRoomSeal); else rej(fail('net')); };
        s.onerror = function () { rej(fail('net')); };
        document.head.appendChild(s);
      });
      keyP.catch(function () { keyP = null; });
    }
    return keyP;
  }
  async function submit(doc) {
    var u = await user();
    var seal = await timeout(sealer(), 12000);
    var box = await seal({ msg: doc.msg, name: doc.name, contact: doc.contact, page: doc.page });
    var token = await timeout(u.getIdToken(), 12000);
    // Only the game and kind stay readable (for filtering); the message, name, reply field and page are sealed.
    var fields = { game: { stringValue: doc.game }, kind: { stringValue: doc.kind }, box: { stringValue: box } };
    fields.uid = { stringValue: u.uid };  // the rules require it to be the signed-in account, so a repeat sender can be spotted
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 15000);
    var r;
    try {
      r = await fetch('https://firestore.googleapis.com/v1/' + DOCS + ':commit', {
        method: 'POST', signal: ctl && ctl.signal,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ writes: [{
          update: { name: DOCS + '/feedback/' + rid(), fields: fields },
          updateTransforms: [{ fieldPath: 'ts', setToServerValue: 'REQUEST_TIME' }],
          currentDocument: { exists: false }
        }] })
      });
    } catch (e) { throw fail('net'); } finally { clearTimeout(timer); }
    if (r.ok) return;
    throw fail(r.status === 403 ? 'denied' : r.status === 429 ? 'busy' : 'net');
  }

  // For other scripts (school.js's "Add your school", the shop, the bring-back form): send one note the same way the
  // box does, with the same limits. send('text') files it under game and kind 'other'; send({ game, kind, msg }) files
  // it under a game folder from GAMES or ARCHIVED and a kind from KINDS (anything else becomes 'other').
  // Resolves when it's saved; rejects with err.code 'empty', 'limit' (too many notes), 'denied', 'busy' or 'net'.
  function known(list, v) { return list.some(function (x) { return x[0] === v; }); }
  window.BackRoomFeedback.send = function (note) {
    var o = note && typeof note === 'object' ? note : { msg: note };
    var msg = cut(o.msg, MAX.msg);
    if (!msg) return Promise.reject(fail('empty'));
    if (tooSoon()) return Promise.reject(fail('limit'));
    var game = known(GAMES, o.game) || known(ARCHIVED, o.game) ? o.game : 'other';
    var kind = known(KINDS, o.kind) ? o.kind : 'other';
    return submit({ msg: msg, game: game, kind: kind, name: '', contact: '', page: String(location.pathname || '/').slice(0, MAX.page) })
      .then(function () { noteSent(); });
  };

  // ---- "Ask for a game back": a small form in any element with data-bring-back (the end of the games on the Back
  // Room and phone pages, inside their "Want more games?" note, so Edit layout moves them together). Pick an archived
  // game, optionally say what to change, and it goes as one note through send(): kind 'idea', game = the folder, and the
  // sealed message "Bring back: <name>", plus "Changes: ..." on the next line. Same limits as the box.
  function mountBack(host) {
    if (!host || host.hasAttribute('data-bb-ready')) return;
    host.setAttribute('data-bb-ready', '');
    if (!document.getElementById('brb-css')) {
      var css = document.createElement('style'); css.id = 'brb-css';
      css.textContent =
        // In a flex note, the form takes a line of its own even if the note's own styles load after this runs (the home
        // page's copy of the Back Room loads games.css late, so the check below can miss it).
        ':has(> .brb){flex-wrap:wrap}' +
        '.brb{flex:1 0 100%;min-width:0;margin-top:2px;padding-top:12px;border-top:1px solid var(--line,#d3dad2);color:var(--ink,#16201b);font-family:var(--body,system-ui,sans-serif);font-size:14px;line-height:1.45}' +
        '.brb *{box-sizing:border-box}.brb [hidden]{display:none!important}' +
        '.brb form{display:grid;gap:8px;margin:0}' +
        '.brb-lab{margin:0;font-family:var(--mono,monospace);font-size:11.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-2,#4a5751)}' +
        '.brb-row{display:flex;flex-wrap:wrap;gap:8px}' +
        '.brb-new{margin-bottom:14px}' +
        '.brb input[type=text]{flex:1 1 200px;min-width:0;min-height:40px;font:inherit;font-size:16px;color:var(--ink,#16201b);background:var(--panel,#fff);border:1px solid var(--line,#d3dad2);border-radius:999px;padding:6px 14px}' +
        '.brb input[type=text]::placeholder{color:var(--ink-2,#4a5751);opacity:.75}.brb input[type=text]:focus{outline:2px solid var(--accent,#1d6a4b);outline-offset:0;border-color:transparent}' +
        '.brb select{flex:1 1 200px;min-width:0;min-height:40px;font:inherit;font-size:16px;color:var(--ink,#16201b);background:var(--panel,#fff);border:1px solid var(--line,#d3dad2);border-radius:999px;padding:6px 14px}' +
        '.brb textarea{display:block;width:100%;font:inherit;font-size:16px;line-height:1.4;color:var(--ink,#16201b);background:var(--panel,#fff);border:1px solid var(--line,#d3dad2);border-radius:12px;padding:8px 12px;height:64px;resize:vertical}' +
        '.brb textarea::placeholder{color:var(--ink-2,#4a5751);opacity:.75}' +
        '.brb select:focus-visible,.brb textarea:focus{outline:2px solid var(--accent,#1d6a4b);outline-offset:0;border-color:transparent}' +
        '.brb button{flex:0 0 auto;min-height:40px;padding:6px 16px;border-radius:999px;border:1px solid var(--line,#d3dad2);background:transparent;color:var(--ink,#16201b);font:600 14px/1 var(--body,system-ui,sans-serif);cursor:pointer}' +
        '.brb button:hover{border-color:var(--ink-3,#7a857f)}.brb button[disabled]{opacity:.6;cursor:default}' +
        '.brb-msg{margin:0;font-size:13px;color:var(--ink-2,#4a5751);overflow-wrap:anywhere}.brb-msg:empty{display:none}.brb-msg.err{color:var(--down,#b42318)}' +
        '.brb-done{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}.brb-done p{margin:0;flex:1 1 220px;color:var(--ink-2,#4a5751)}.brb-done b{color:var(--accent,#1d6a4b)}' +
        '@media (max-width:560px){.brb button{flex:1 1 100%}}';
      document.head.appendChild(css);
    }
    // Inside the flex "Want more games?" note, the form takes a line of its own under it.
    if (host.parentNode && host.parentNode.nodeType === 1 && /flex/.test(getComputedStyle(host.parentNode).display)) host.parentNode.style.flexWrap = 'wrap';
    host.classList.add('brb');
    host.setAttribute('role', 'region'); host.setAttribute('aria-label', 'Ask for a game back');
    var T = function (en) { return window.BackRoomLang ? BackRoomLang.t(en) : en; };
    var opts = function (p) {
      return ARCHIVED.filter(function (g) { return !!g[2] === p; }).map(function (g) { return '<option value="' + g[0] + '">' + g[1] + '</option>'; }).join('');
    };
    host.innerHTML =
      // Ideas for a new game: a one-line name and an optional description, sent as an ordinary note (kind 'idea',
      // game 'other', "New game idea: ..." and "Description: ..." on the next line).
      '<div class="brb-new"><form novalidate>' +
        '<label class="brb-lab" for="brb-n">What game do you want us to make?</label>' +
        '<div class="brb-row"><input type="text" id="brb-n" name="idea" maxlength="' + IDEA.name + '" autocomplete="off" data-noi18n>' +
          '<button type="submit" class="brb-nsend" data-noi18n>Send idea</button></div>' +
        '<textarea name="desc" rows="3" maxlength="' + IDEA.desc + '" aria-label="Description (optional)" data-noi18n></textarea>' +
        '<p class="brb-msg" role="status" aria-live="polite" data-noi18n></p>' +
      '</form>' +
      '<div class="brb-done" hidden><p><b>Thanks!</b> We\'ll read it.</p><button type="button" class="brb-nagain">Suggest another</button></div></div>' +
      '<form class="brb-back" novalidate>' +
        '<label class="brb-lab" for="brb-g">Miss a game we took away? Ask for it back</label>' +
        '<div class="brb-row"><select id="brb-g" name="game" data-noi18n><option value="">Pick a game</option>' +
          '<optgroup data-l="Games">' + opts(false) + '</optgroup><optgroup data-l="Daily puzzles">' + opts(true) + '</optgroup></select>' +
          '<button type="submit" class="brb-send" data-noi18n>Ask for it back</button></div>' +
        '<textarea name="msg" rows="2" maxlength="' + (MAX.msg - 60) + '" placeholder="Anything you\'d change in it? (optional)" hidden></textarea>' +
        '<p class="brb-msg" role="status" aria-live="polite" data-noi18n></p>' +
      '</form>' +
      '<div class="brb-done brb-bdone" hidden><p><b>Thanks!</b> We\'ll read it.</p><button type="button" class="brb-again">Ask for another</button></div>';
    var form = host.querySelector('form.brb-back'), done = host.querySelector('.brb-bdone');
    var sel = form.elements.game, ta = form.elements.msg, send = form.querySelector('.brb-send'), msg = form.querySelector('.brb-msg');
    mountNew(host.querySelector('.brb-new'));
    // The game names are left alone (data-noi18n on the menu); its few words, the button and the messages are put in
    // the player's language here, again when they switch it.
    var first = sel.options[0], groups = sel.querySelectorAll('optgroup'), last = null;
    function words() {
      first.textContent = T('Pick a game'); send.textContent = send.disabled ? T('Sending…') : T('Ask for it back');
      Array.prototype.forEach.call(groups, function (g) { g.label = T(g.getAttribute('data-l')); });
      if (last) msg.textContent = T(last);
    }
    function say(t, err) { last = t || null; msg.textContent = t ? T(t) : ''; msg.classList.toggle('err', !!err); }
    words(); document.addEventListener('backroom:lang', words);
    // An unsent request is kept (localStorage fbk:back) like the box's draft.
    try { var d = JSON.parse(store('fbk:back') || 'null'); if (d && known(ARCHIVED, d.g)) { sel.value = d.g; ta.value = String(d.m || '').slice(0, MAX.msg - 60); } } catch (e) {}
    function keep() { store('fbk:back', sel.value || ta.value ? JSON.stringify({ g: sel.value, m: ta.value.slice(0, MAX.msg - 60) }) : null); }
    function showTa() { ta.hidden = !sel.value && !ta.value; }
    showTa();
    sel.addEventListener('change', function () { keep(); showTa(); say(''); });
    ta.addEventListener('input', function () { keep(); if (msg.classList.contains('err')) say(''); });
    host.querySelector('.brb-again').addEventListener('click', function () { done.hidden = true; form.hidden = false; say(''); sel.focus(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (send.disabled) return;
      var g = ARCHIVED.filter(function (x) { return x[0] === sel.value; })[0];
      if (!g) { say('Pick a game first.', true); sel.focus(); return; }
      var soon = tooSoon(); if (soon) { say(soon, true); return; }
      var more = cut(ta.value, MAX.msg - 60);
      send.disabled = true; words(); say('');
      window.BackRoomFeedback.send({ game: g[0], kind: 'idea', msg: BACK + g[1] + (more ? '\nChanges: ' + more : '') }).then(function () {
        sel.value = ''; ta.value = ''; store('fbk:back', null); showTa();
        form.hidden = true; done.hidden = false; done.querySelector('.brb-again').focus({ preventScroll: true });
      }, function (err) {
        say(err && err.code === 'limit' ? (tooSoon() || failText(err)) : failText(err), true);
      }).then(function () { send.disabled = false; words(); });
    });
  }
  // The new-game idea box at the top of the same note: type the game you want, Send idea. Kept as a draft in
  // localStorage fbk:idea until it's sent, like the other forms; same limits as the box.
  function mountNew(box) {
    var T = function (en) { return window.BackRoomLang ? BackRoomLang.t(en) : en; };
    var form = box.querySelector('form'), done = box.querySelector('.brb-done'), inp = form.elements.idea, ta = form.elements.desc;
    var send = form.querySelector('.brb-nsend'), msg = form.querySelector('.brb-msg'), last = null;
    function words() {
      inp.placeholder = T('e.g. a tennis game you can play with friends');
      ta.placeholder = T('Describe it: how you play, what makes it fun (optional)');
      send.textContent = send.disabled ? T('Sending…') : T('Send idea');
      if (last) msg.textContent = T(last);
    }
    function say(t, err) { last = t || null; msg.textContent = t ? T(t) : ''; msg.classList.toggle('err', !!err); }
    words(); document.addEventListener('backroom:lang', words);
    // The name stays a plain string in fbk:idea (as before); the description is kept in fbk:ideadesc.
    inp.value = String(store('fbk:idea') || '').slice(0, IDEA.name);
    ta.value = String(store('fbk:ideadesc') || '').slice(0, IDEA.desc);
    inp.addEventListener('input', function () { store('fbk:idea', inp.value ? inp.value.slice(0, IDEA.name) : null); if (msg.classList.contains('err')) say(''); });
    ta.addEventListener('input', function () { store('fbk:ideadesc', ta.value ? ta.value.slice(0, IDEA.desc) : null); if (msg.classList.contains('err')) say(''); });
    box.querySelector('.brb-nagain').addEventListener('click', function () { done.hidden = true; form.hidden = false; say(''); inp.focus(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (send.disabled) return;
      var idea = cut(inp.value, IDEA.name).replace(/\s+/g, ' '), more = cut(ta.value, IDEA.desc);
      if (!idea || idea.length < 3) { say('Type the game you want first.', true); inp.focus(); return; }
      var soon = tooSoon(); if (soon) { say(soon, true); return; }
      send.disabled = true; words(); say('');
      window.BackRoomFeedback.send({ game: 'other', kind: 'idea', msg: NEWG + idea + (more ? DESC + more : '') }).then(function () {
        inp.value = ''; ta.value = ''; store('fbk:idea', null); store('fbk:ideadesc', null);
        form.hidden = true; done.hidden = false; done.querySelector('.brb-nagain').focus({ preventScroll: true });
      }, function (err) {
        say(err && err.code === 'limit' ? (tooSoon() || failText(err)) : failText(err), true);
      }).then(function () { send.disabled = false; words(); });
    });
  }
  window.BackRoomFeedback.mountBack = mountBack;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
