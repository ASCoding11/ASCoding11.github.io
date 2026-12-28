/*
 * Deepword Unlimited: one free Daily Dive a day for everyone, and everything else (Practice, Past dives) for players who
 * have paid for it once. This file knows whether this player may play on; index.html draws the screen (#unlock) and asks.
 *
 * THE SWITCH is OPEN below. false: nobody is limited and this file does nothing. true: the limit is on for everyone and the
 * pass is on sale. The server has its own copy (functions/_passes.js, deepword_unlimited.open): flip both in one commit
 * (e63334287a3deaa3/shop/tests/pass.test.mjs fails while they disagree), and only once a real payment has worked, or
 * players lose Practice with no way to get it back. Raise the ?v= on this file's tag in index.html at the same time.
 *
 *   ?unlimited=preview   shows a captain (the owners, captains.js) the limit in this tab while OPEN is false, to try it out.
 *                        For anyone else, signed out included, it does nothing: no price, no screen, Practice stays open.
 *                        on() below is that rule. ?unlimited=off ends it. The server sells only to captains until its switch is on.
 *
 * WHO HAS IT: the server says (entitlements/{uid}, written only by the Stripe webhook): GET /api/owned with the player's own
 * sign-in, at the start of a visit (a yes is asked about again after 12 hours) and right after a payment. The last yes is
 * kept in this browser with the account it belongs to (localStorage deepword:pass { u, t }), so an owner can play offline
 * and Practice doesn't blink at the start; it counts for 30 days without the server, and never for another account. A
 * refund takes it back at the next look. After a payment (localStorage deepword:pass-paid, the time) the screen waits for the
 * webhook for up to 30 minutes instead of offering the pass again, so nobody pays twice while it is on its way. Captains have it. The questions are in the page, so someone who edits the page can
 * still play them: this keeps the game honest for players, it isn't a vault.
 *
 * The account is the site's own Google sign-in (Firebase's default app, as in account/account.js), so a player signed in
 * anywhere on the site is signed in here, on every device.
 */
(function () {
  'use strict';
  var OPEN = false;
  var PRICE = '$3.99', SKU = 'deepword_unlimited';
  var KEY = 'deepword:pass', PREVIEW = 'deepword:pass-preview', PAID = 'deepword:pass-paid', FRESH = 12 * 3600e3, KEEP = 30 * 864e5;
  var API = /(^|\.)ascoding11\.com$/.test(location.hostname) ? '/api/' : 'https://ascoding11.com/api/';
  var preview = false;
  try {
    if (/[?&]unlimited=preview(&|$)/.test(location.search)) sessionStorage.setItem(PREVIEW, '1');
    else if (/[?&]unlimited=off(&|$)/.test(location.search)) sessionStorage.removeItem(PREVIEW);
    preview = sessionStorage.getItem(PREVIEW) === '1';
  } catch (e) {}
  var ACTIVE = OPEN || preview;   // somebody to ask about: start() finds out who is playing. on() says whether the limit is there for them

  function read() { try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && typeof o.u === 'string' && o.u && Date.now() - o.t < KEEP ? o : null; } catch (e) { return null; } }
  function keep(uid) { try { if (uid) { localStorage.setItem(KEY, JSON.stringify({ u: uid, t: Date.now() })); localStorage.removeItem(PAID); } else localStorage.removeItem(KEY); } catch (e) {} }

  function paid() { try { var t = +localStorage.getItem(PAID) || 0; return t > 0 && Date.now() - t < 30 * 60000; } catch (e) { return false; } }

  var fns = [], uid = null, captain = false, C = null, was;   // uid: null until the account is known, '' signed out
  function on() { return OPEN || (preview && captain); }   // while the switch is off, only a captain who asked for the preview sees any of it
  function can() { if (!on() || (captain && !preview)) return true; var o = read(); return !!o && (uid === null || o.u === uid); }
  function key() { return can() + '|' + uid + '|' + on(); }
  function tell() { var now = key(); if (now === was) return; was = now; fns.forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); }
  function has(items) { return !!items && Object.prototype.hasOwnProperty.call(items, SKU); }

  // ---------- The server's answer ----------
  function look() {   // with the player's own sign-in: what somebody has bought is theirs to ask about, nobody else's
    var u = uid, o = read();
    if (!on() || !u || (captain && !preview) || (o && o.u === u && Date.now() - o.t < FRESH)) return Promise.resolve(can());
    return boot().then(function () { var g = user(); return g && g.uid === u && u === uid ? mine(g) : can(); }).catch(function () { return can(); });   // offline or busy: the last yes stands
  }
  function call(path, u, body) {
    return u.getIdToken().then(function (t) {
      var h = { Authorization: 'Bearer ' + t }; if (body) h['Content-Type'] = 'application/json';
      return fetch(API + path, { method: body ? 'POST' : 'GET', headers: h, body: body ? JSON.stringify(body) : undefined });
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) {
      if (r.ok) return d;
      var e = new Error(d.error || 'Something went wrong. Try again in a minute.'); e.reason = d.owned ? 'owned' : d.reason || ''; throw e;
    }); });
  }
  function mine(u) {
    var at = Date.now();
    return call('owned', u).then(function (d) {
      var n = read();
      if (has(d.items)) keep(u.uid); else if (!n || n.u !== u.uid || n.t < at) keep('');   // a yes saved while this (older) no was on its way stands
      uid = u.uid; tell(); return can();   // can(): a captain has it without buying
    });
  }

  // ---------- The account: the site's Google sign-in ----------
  var cfg = null, authP = null, auth = null;
  function load(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { s.remove(); no(new Error('Couldn\'t load sign-in. Check your connection.')); }; document.head.appendChild(s); }); }
  function google(u) { return u && !u.isAnonymous && (u.providerData || []).some(function (p) { return p && p.providerId === 'google.com'; }) ? u : null; }
  function boot() {   // got ready when the screen opens, so the sign-in window can open straight from the press
    if (authP) return authP;
    authP = (window.firebase && firebase.auth ? Promise.resolve() : (window.firebase ? Promise.resolve() : load(cfg.sdk + 'firebase-app-compat.js')).then(function () { return load(cfg.sdk + 'firebase-auth-compat.js'); })).then(function () {
      if (!firebase.apps.length) firebase.initializeApp(cfg.firebase);
      auth = firebase.auth();
      return new Promise(function (ok) { var s = auth.onAuthStateChanged(function () { s(); ok(); }); });
    });
    authP.catch(function () { authP = null; });
    return authP;
  }
  function user() { return auth ? google(auth.currentUser) : null; }
  function signIn() {   // call it straight from a press, after boot()
    var p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    return auth.signInWithPopup(p).then(function (r) {
      var u = google(r.user); if (!u) return null;
      if (cfg.onSignIn) cfg.onSignIn();
      return C ? C.check().then(function () { return u; }) : u;   // so a captain is known as one before anything is offered
    }, function (e) {
      var c = (e && e.code) || '';
      if (/popup-closed-by-user|cancelled-popup-request/.test(c)) return null;
      throw new Error(/popup-blocked/.test(c) ? 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.'
        : /network/.test(c) ? 'Couldn\'t reach Google. Check your connection and try again.' : 'Sign-in didn\'t work. Please try again.');
    });
  }

  // ---------- Buying ----------
  function buy(u, still) {   // still(): false once the player has left the screen, and then the page stays where it is
    var b = new URL(location.origin + location.pathname); if (preview) b.searchParams.set('unlimited', 'preview');
    return call('checkout', u, { sku: SKU, back: b.toString(), lang: window.BackRoomLang ? BackRoomLang.get() : undefined }).then(function (d) {
      if (!/^https:\/\/checkout\.stripe\.com\//.test(d.url || '')) throw new Error('Something went wrong. Try again in a minute.');
      if (still && !still()) return;
      try { (window.top || window).location.href = d.url; } catch (e) { location.href = d.url; }   // a game open inside the Back Room page uses the whole tab
    });
  }
  // Back from Stripe (?purchase=success or cancel): said once, and the address is tidied.
  var back = (function () {
    var q = new URLSearchParams(location.search), st = q.get('purchase');
    if (q.get('sku') !== SKU || (st !== 'success' && st !== 'cancel')) return '';
    if (st === 'success') try { localStorage.setItem(PAID, String(Date.now())); } catch (e) {}
    q.delete('purchase'); q.delete('sku');
    try { history.replaceState(history.state, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); } catch (e) {}
    return st;
  })();
  // The webhook gives the pass a few seconds after the payment. -> true once it is there; false after 45 s, signed out, or
  // once still() says the player has left the screen.
  function arrive(still) {
    var end = Date.now() + 45000;
    return boot().then(function poll() {
      var u = user(); if (!u) return false;
      return mine(u).catch(function () { return false; }).then(function (y) {
        return y || Date.now() > end || (still && !still()) ? y : new Promise(function (r) { setTimeout(r, 2000); }).then(poll);
      });
    });
  }

  window.DeepwordPass = {
    active: ACTIVE, on: on, price: PRICE, back: back, paid: paid, can: can, look: look, boot: boot, user: user, signIn: signIn, mine: mine, buy: buy, arrive: arrive,
    onChange: function (f) { fns.push(f); },
    start: function (o) {   // index.html, once: { firebase, sdk, onSignIn }
      cfg = o; if (!ACTIVE) return;
      was = key();
      var go = function () {
        C = window.BackRoomCaptains; if (!C) return;
        var now = function () { uid = C.account(); captain = C.captain(); tell(); look(); };
        C.ready.then(now); C.onAccount(now); C.onChange(now);
      };
      if (window.BackRoomCaptains) go(); else load('/e63334287a3deaa3/captains.js').then(go, function () {});
    }
  };
})();
