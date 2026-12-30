/*
 * Replay clips (Back Room): records the last moments of a match in the browser and, when it ends, offers the last
 * ~15–20 seconds as a video to share or save, with an end card "Play this game now · ascoding11.com/<game>".
 * Nothing is uploaded: the clip is made on the player's own device and leaves only through the share sheet or a download.
 *
 * A game loads it with  <script src="/e63334287a3deaa3/replay.js" data-game="<folder>" defer></script>  and calls
 *   BackRoomReplay.start(canvas)   when a match or race begins (calling it again while recording does nothing),
 *   BackRoomReplay.end()           when it ends (results screen): stops recording and offers the clip,
 *   BackRoomReplay.stop()          when the player leaves without an ending (back to the menu): stops, offers nothing.
 * Used by Slipstream, Boostball and Battle Royale (search them for BackRoomReplay).
 *
 * HOW: canvas.captureStream(30) into a MediaRecorder, restarted every SEG ms so each piece is a complete, playable file;
 * only the last KEEP pieces are kept (memory stays small). At end() the newest pieces adding up to at least CLIP ms
 * are played back into a 2D canvas (at most 1280 px wide) with a small corner watermark, followed by the end card, and
 * recorded once more into one file (MP4 where the browser can record it, else WebM). Video only, no sound.
 *
 * FRAME RATE FIRST: while recording, a light monitor counts frames. If the page drops under 45 fps, recording pauses for
 * 4 s; if the game then runs at least 8 fps faster, recording is what was slowing it, so clips stay off for this visit
 * (the panel says so next time). Otherwise recording resumes. Players can switch clips off for good from the panel
 * (localStorage 'replay:on' = '0'); BackRoomReplay.setOn(true) switches them back on.
 *
 * MY REPLAYS: once a clip is made (after the match, never during play) it is also kept on this device in IndexedDB
 * ('backroom-replays': store 'meta' holds a small record with a thumbnail, store 'clips' the video), the newest
 * MAX_CLIPS clips and at most MAX_BYTES in all, oldest dropped first. Nothing is uploaded. The panel then says "Saved to
 * My replays" with a button that opens the list over the game (BackRoomReplay.showList()); the page
 * e63334287a3deaa3/replays/ shows the same list (BackRoomReplay.mountList(el)). Replays off means nothing new is kept;
 * clips already kept stay until deleted. If IndexedDB is missing, private or full, saving quietly does nothing.
 */
(function () {
  'use strict';
  if (window.BackRoomReplay) return;
  var sc = document.currentScript, GAME = (sc && sc.getAttribute('data-game')) || '';
  var SEG = 6000, KEEP = 4, CLIP = 15000, CARD = 2500, FPS = 30, OUT_W = 1280;
  var NAMES = { slipstream: ['Slipstream', 'slipstream'], boostball: ['Boostball', 'boostball'], 'drop-zone': ['Battle Royale', 'driftfall'] };
  var info = NAMES[GAME] || [GAME, GAME], URL_TXT = 'ascoding11.com/' + info[1];
  var MAX_CLIPS = 10, MAX_BYTES = 100 * 1024 * 1024, thumb = '';   // My replays: how many clips, and how much, this device keeps

  function es() {
    try { if (window.BackRoomLang && BackRoomLang.get) return BackRoomLang.get() === 'es'; } catch (e) {}
    try { var v = localStorage.getItem('lang:v1'); if (v) return v === 'es'; } catch (e) {}
    return /^es\b/i.test(navigator.language || '');
  }
  function T(en, sp) { return es() ? sp : en; }
  function on() { try { return localStorage.getItem('replay:on') !== '0'; } catch (e) { return true; } }
  function pick(list) { if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return ''; for (var i = 0; i < list.length; i++) if (MediaRecorder.isTypeSupported(list[i])) return list[i]; return ''; }
  var SRC_TYPE = pick(['video/webm;codecs=vp8', 'video/webm;codecs=vp9', 'video/webm', 'video/mp4']);
  var OUT_TYPE = pick(['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']);
  var able = !!(SRC_TYPE && OUT_TYPE && HTMLCanvasElement.prototype.captureStream);

  // ---------------- Recording ----------------
  var cv = null, stream = null, rec = null, timer = 0, segs = [], recording = false, slowOff = false, paused = false;
  function piece() {
    var chunks = [], t0 = performance.now(), r;
    try { r = new MediaRecorder(stream, { mimeType: SRC_TYPE, videoBitsPerSecond: 2500000 }); } catch (e) { return null; }
    r.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    r.onstop = function () {
      var dur = performance.now() - t0;
      if (chunks.length && dur > 400) { segs.push({ blob: new Blob(chunks, { type: SRC_TYPE }), dur: dur }); while (segs.length > KEEP) segs.shift(); }
      if (r._done) r._done();
    };
    try { r.start(); } catch (e) { return null; }
    return r;
  }
  function roll() { if (!rec || paused) return; var old = rec; rec = piece(); try { old.stop(); } catch (e) {} }
  function halt() { clearInterval(timer); timer = 0; var r = rec; rec = null; return new Promise(function (res) { if (!r || r.state === 'inactive') return res(); r._done = res; try { r.stop(); } catch (e) { res(); } setTimeout(res, 1500); }); }
  function start(canvas) {
    try {
      if (!able || !on() || slowOff) return false;
      canvas = canvas || document.querySelector('canvas'); if (!canvas) return false;
      if (recording && canvas === cv) return true;
      if (recording) halt();
      if (chip) close();   // phones: the next match has begun, so the note goes (a clip still being made is kept in My replays)
      cv = canvas; segs = []; paused = false;
      if (!stream || stream._cv !== cv) { stream = cv.captureStream(FPS); stream._cv = cv; }
      rec = piece(); if (!rec) return false;
      recording = true; timer = setInterval(roll, SEG); monitor();
      return true;
    } catch (e) { return false; }
  }
  function stop() { if (!recording) return; recording = false; halt(); segs = []; }

  // ---------------- Frame-rate guard ----------------
  var monOn = false, frames = 0, winT = 0;
  function monitor() {
    if (monOn) return; monOn = true; frames = 0; winT = performance.now();
    var probeFps = 0, probing = false, base = null;   // base: this machine's frame rate without recording, once measured
    (function tick() {
      if (!recording) { monOn = false; return; }
      frames++;
      var t = performance.now();
      if (t - winT >= 4000) {
        var fps = frames * 1000 / (t - winT); frames = 0; winT = t;
        if (document.visibilityState === 'visible') {
          if (probing) {
            probing = false;
            if (fps - probeFps >= 8) { slowOff = true; recording = false; paused = false; halt(); monOn = false; return; }
            base = fps;   // recording wasn't the problem: this machine just runs at about this rate, so don't test again unless it gets worse
            paused = false; rec = piece(); clearInterval(timer); timer = setInterval(roll, SEG);
          } else if (base === null ? fps < 45 : fps < base - 8) {
            probing = true; probeFps = fps; paused = true; clearInterval(timer); var r = rec; rec = null; try { r && r.stop(); } catch (e) {}
          }
        }
      }
      requestAnimationFrame(tick);
    })();
  }

  // ---------------- Making the clip ----------------
  function playInto(blob, x, W, H, onFrame) {
    return new Promise(function (res) {
      var v = document.createElement('video'), u = URL.createObjectURL(blob), done = false;
      v.muted = true; v.playsInline = true; v.src = u;
      function fin() { if (done) return; done = true; URL.revokeObjectURL(u); res(); }
      v.onended = fin; v.onerror = fin;
      (function draw() {
        if (done) return;
        if (v.readyState >= 2 && v.videoWidth) { x.drawImage(v, 0, 0, W, H); onFrame(); }
        requestAnimationFrame(draw);
      })();
      v.play().catch(fin);
      setTimeout(fin, SEG + 4000);   // a piece never runs longer than this
    });
  }
  function rr(x, X, Y, W, H, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
  function mark(x, W, H) {
    var s = Math.max(14, Math.round(W / 60));
    x.font = '700 ' + s + 'px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'; x.textAlign = 'right'; x.textBaseline = 'bottom';
    var w = x.measureText(URL_TXT).width; x.fillStyle = 'rgba(0,0,0,.5)'; rr(x, W - w - s * 1.6, H - s * 2.3, w + s, s * 1.7, s * 0.5); x.fill();
    x.fillStyle = '#fff'; x.fillText(URL_TXT, W - s * 1.1, H - s * 0.85);
  }
  function card(x, W, H, k) {
    var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#101830'); g.addColorStop(1, '#05070f');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.globalAlpha = Math.min(1, k * 6); x.textAlign = 'center'; x.textBaseline = 'middle';
    var s = W / 1280;
    x.fillStyle = 'rgba(255,255,255,.7)'; x.font = '700 ' + Math.round(30 * s) + 'px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'; x.fillText(info[0].toUpperCase(), W / 2, H * 0.3);
    x.fillStyle = '#fff'; x.font = '900 ' + Math.round(76 * s) + 'px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'; x.fillText(T('Play this game now', 'Juega este juego ya'), W / 2, H * 0.45);
    x.font = '800 ' + Math.round(40 * s) + 'px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
    var bw = Math.min(W * 0.92, x.measureText('▶ ' + URL_TXT).width + 100 * s), bh = 92 * s; rr(x, W / 2 - bw / 2, H * 0.6 - bh / 2, bw, bh, bh / 2); x.fillStyle = '#7dffa8'; x.fill();
    x.fillStyle = '#06210f'; x.fillText('▶ ' + URL_TXT, W / 2, H * 0.6 + 2 * s);
    x.globalAlpha = 1;
  }
  function make(list, progress) {
    var w0 = (cv && cv.width) || 1280, h0 = (cv && cv.height) || 720, W = Math.min(OUT_W, w0), H = Math.round(h0 * W / w0 / 2) * 2;
    var out = document.createElement('canvas'); out.width = W; out.height = H; var x = out.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    var st = out.captureStream(FPS), chunks = [], r = new MediaRecorder(st, { mimeType: OUT_TYPE, videoBitsPerSecond: 4000000 });
    r.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    var total = list.reduce(function (a, b) { return a + b.dur; }, 0) + CARD, t0 = performance.now();
    thumb = '';
    function tickP() {
      var e = performance.now() - t0; progress(Math.min(0.99, e / total));
      if (!thumb && e > (total - CARD) * 0.6) { try { var tc = document.createElement('canvas'); tc.width = 240; tc.height = Math.round(240 * H / W); tc.getContext('2d').drawImage(out, 0, 0, tc.width, tc.height); thumb = tc.toDataURL('image/jpeg', 0.7); } catch (er) { thumb = ' '; } }
    }
    r.start(250);
    var p = Promise.resolve();
    list.forEach(function (sg) { p = p.then(function () { return playInto(sg.blob, x, W, H, function () { mark(x, W, H); tickP(); }); }); });
    return p.then(function () {
      return new Promise(function (res) {
        var c0 = performance.now();
        (function f() { var k = (performance.now() - c0) / CARD; card(x, W, H, k); tickP(); if (k < 1) requestAnimationFrame(f); else res(); })();
      });
    }).then(function () {
      return new Promise(function (res) { r.onstop = function () { res(new Blob(chunks, { type: OUT_TYPE.split(';')[0] })); }; r.stop(); });
    });
  }
  function end() {
    var was = recording; recording = false;
    if (!was && !segs.length) return Promise.resolve(null);
    return halt().then(function () {
      var list = [], sum = 0;
      for (var i = segs.length - 1; i >= 0 && sum < CLIP; i--) { list.unshift(segs[i]); sum += segs[i].dur; }
      segs = [];
      if (sum < 4000) return null;   // too short to be worth a clip
      var ui = panel();
      return make(list, ui.progress).then(function (blob) {
        ui.ready(blob);
        // Keep it in My replays once the clip is done (the match is over by now), when the browser is next idle.
        var meta = { game: GAME, at: Date.now(), dur: sum + CARD, thumb: thumb.trim() };
        if (on()) (window.requestIdleCallback || function (f) { setTimeout(f, 300); })(function () { if (on()) keep(blob, meta).then(function (id) { if (id) ui.saved(); }); }, { timeout: 3000 });
        return blob;
      }, function () { ui.fail(); return null; });
    }).catch(function () { return null; });
  }

  // ---------------- The panel ----------------
  // On phones the results fill the screen, so the panel would cover Play again: there it waits behind a small note at the
  // top ("Replay 40%", then "Replay ready"), which opens it.
  var chip = null, box = null, hideT = 0, cleanup = null;   // cleanup: lets go of the finished clip's video so its memory is freed
  function close() { clearTimeout(hideT); if (cleanup) { var c = cleanup; cleanup = null; c(); } if (chip) { chip.remove(); chip = null; } if (box) { var b = box; box = null; b.style.opacity = '0'; setTimeout(function () { b.remove(); }, 250); } }
  function btn(label, primary) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.setAttribute('data-no-ad-refresh', '');
    b.style.cssText = 'font:700 14px/1 system-ui,-apple-system,"Segoe UI",sans-serif;padding:10px 14px;border-radius:999px;cursor:pointer;white-space:nowrap;' +
      (primary ? 'background:#7dffa8;color:#06210f;border:0' : 'background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(255,255,255,.22)');
    return b;
  }
  function panel() {
    close();
    box = document.createElement('div'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', T('Replay clip', 'Clip de repetición'));
    var small = matchMedia('(max-width:759px),(max-height:520px)').matches;
    box.style.cssText = 'position:fixed;z-index:2147483001;' + (small ? 'display:none;left:50%;top:50%;transform:translate(-50%,-50%);max-height:calc(100% - 20px);overflow:auto;box-sizing:border-box;' : 'right:18px;bottom:calc(18px + env(safe-area-inset-bottom,0px));') +
      'width:min(340px,calc(100vw - 24px));padding:12px 14px;border-radius:16px;background:rgba(10,14,28,.95);border:1px solid rgba(125,255,168,.4);' +
      'box-shadow:0 10px 40px rgba(0,0,0,.5);color:#fff;font:500 14px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;transition:opacity .25s';
    var top = document.createElement('div'); top.style.cssText = 'display:flex;align-items:center;gap:8px;margin-bottom:8px';
    var h = document.createElement('b'); h.textContent = '🎬 ' + T('Making your replay…', 'Preparando tu repetición…'); h.style.flex = '1';
    var x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', T('Close', 'Cerrar')); x.setAttribute('data-no-ad-refresh', '');
    x.style.cssText = 'background:none;border:0;color:rgba(255,255,255,.6);font-size:16px;cursor:pointer;padding:' + (small ? '10px 14px;margin:-10px -12px -10px 0' : '2px 4px'); x.onclick = close;
    top.append(h, x);
    var bar = document.createElement('div'); bar.style.cssText = 'height:6px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden';
    var fill = document.createElement('div'); fill.style.cssText = 'height:100%;width:0;background:#7dffa8;transition:width .2s'; bar.appendChild(fill);
    var body = document.createElement('div');
    var offL = document.createElement('button'); offL.type = 'button'; offL.textContent = T('Turn off replays', 'Desactivar repeticiones'); offL.setAttribute('data-no-ad-refresh', '');
    offL.style.cssText = 'margin-top:8px;background:none;border:0;padding:0;color:rgba(255,255,255,.55);font:500 12px system-ui,sans-serif;text-decoration:underline;cursor:pointer';
    offL.onclick = function () { api.setOn(false); offL.textContent = T('Replays are off. Turn them on again in My replays.', 'Repeticiones desactivadas. Actívalas otra vez en Mis repeticiones.'); };
    var savedL = document.createElement('div'); savedL.hidden = true; savedL.style.cssText = 'margin-top:8px;font:500 13px/1.35 system-ui,sans-serif;color:rgba(255,255,255,.8)';
    box.append(top, bar, body, savedL, offL); (document.body || document.documentElement).appendChild(box);
    if (small) {
      chip = document.createElement('button'); chip.type = 'button'; chip.setAttribute('data-no-ad-refresh', '');
      chip.style.cssText = 'position:fixed;z-index:2147483001;left:50%;top:calc(4px + env(safe-area-inset-top,0px));transform:translateX(-50%);height:34px;padding:0 14px;border-radius:999px;' +
        'background:rgba(10,14,28,.92);border:1px solid rgba(125,255,168,.4);color:#fff;font:700 13px/1 system-ui,-apple-system,"Segoe UI",sans-serif;white-space:nowrap;cursor:pointer';
      chip.textContent = '🎬 ' + T('Replay', 'Repetición') + ' 0%';
      chip.onclick = function () { if (chip) { chip.remove(); chip = null; } if (box) { box.style.display = 'block'; if (shown) shown(); } };
      (document.body || document.documentElement).appendChild(chip);
    }
    var shown = null;   // phones: what to do when the finished clip's panel is opened from the note
    return {
      progress: function (p) { fill.style.width = Math.round(p * 100) + '%'; if (chip) chip.textContent = '🎬 ' + T('Replay', 'Repetición') + ' ' + Math.round(p * 100) + '%'; },
      saved: function () {
        if (!box || !savedL) return;
        savedL.textContent = '';
        var o = document.createElement('button'); o.type = 'button'; o.textContent = T('My replays →', 'Mis repeticiones →'); o.setAttribute('data-no-ad-refresh', '');
        o.style.cssText = 'background:none;border:0;padding:0;margin-left:6px;color:#7dffa8;font:700 13px system-ui,sans-serif;text-decoration:underline;cursor:pointer';
        o.onclick = function () { close(); showList(); };
        savedL.append('✓ ' + T('Saved to My replays on this device', 'Guardada en Mis repeticiones en este dispositivo'), o); savedL.hidden = false;
      },
      fail: function () { h.textContent = T('Couldn\'t make the replay this time.', 'No se pudo hacer la repetición esta vez.'); bar.remove(); if (chip) close(); else hideT = setTimeout(close, 6000); },
      ready: function (blob) {
        if (!box) return;
        var ext = /mp4/.test(blob.type) ? 'mp4' : 'webm', name = 'ascoding-' + info[1] + '-replay.' + ext, url = URL.createObjectURL(blob), file = null;
        try { file = new File([blob], name, { type: blob.type }); } catch (e) {}
        h.textContent = '🎬 ' + T('Your replay is ready', 'Tu repetición está lista'); bar.remove();
        var v = document.createElement('video'); v.src = url; v.muted = true; v.loop = true; v.autoplay = !chip; v.playsInline = true;
        v.style.cssText = 'width:100%;border-radius:10px;display:block;background:#000;margin-bottom:10px;max-height:180px;object-fit:contain'; v.play().catch(function () {});
        // When the panel closes: stop the preview and release the clip (~10 MB) after a moment, so a save in progress finishes.
        cleanup = function () { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} file = null; setTimeout(function () { URL.revokeObjectURL(url); }, 10000); };
        var row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
        var share = btn('↗ ' + T('Share replay', 'Compartir'), true), save = btn(T('Save video', 'Guardar video')), cp = btn(T('Copy game link', 'Copiar enlace'));
        var text = T('Watch this, then play it yourself: ', 'Mira esto y luego juégalo tú: ') + 'https://' + URL_TXT;
        function dl() { var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); save.textContent = T('Saved ✓', 'Guardado ✓'); }
        share.onclick = function () {
          var data = { title: info[0] + ' replay', text: text };
          try { if (file && navigator.canShare && navigator.canShare({ files: [file] })) data.files = [file]; } catch (e) {}
          if (navigator.share && data.files) navigator.share(data).catch(function (e) { if (!e || e.name !== 'AbortError') dl(); });
          else dl();
          stay();
        };
        save.onclick = function () { dl(); stay(); };
        cp.onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { cp.textContent = T('Copied ✓', 'Copiado ✓'); }, function () {}); stay(); };
        row.append(share, save, cp); body.append(v, row);
        function stay() { clearTimeout(hideT); hideT = setTimeout(close, 60000); }
        if (chip) {
          chip.textContent = '🎬 ' + T('Replay ready ▸', 'Repetición lista ▸'); chip.style.background = '#7dffa8'; chip.style.color = '#06210f';
          v.pause(); shown = function () { v.play().catch(function () {}); stay(); };
        }
        hideT = setTimeout(close, 30000); box.addEventListener('pointerenter', stay);
      }
    };
  }

  // ---------------- My replays: the newest clips, kept in IndexedDB on this device ----------------
  var dbP = null;
  function db() {
    if (!dbP) {
      dbP = new Promise(function (res, rej) {
        var r;
        try { r = indexedDB.open('backroom-replays', 1); } catch (e) { return rej(e); }
        r.onupgradeneeded = function () { var d = r.result; if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'id' }); if (!d.objectStoreNames.contains('clips')) d.createObjectStore('clips'); };
        r.onsuccess = function () { var d = r.result; d.onversionchange = function () { d.close(); dbP = null; }; res(d); };
        r.onerror = function () { rej(r.error); }; r.onblocked = function () { rej(new Error('blocked')); };
        setTimeout(function () { rej(new Error('timeout')); }, 6000);
      });
      dbP.catch(function () { dbP = null; });
    }
    return dbP;
  }
  // One transaction; resolves with the result of the request fn returns (if any) once everything is written.
  function tx(stores, mode, fn) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t, out;
        try { t = d.transaction(stores, mode); out = fn(t); } catch (e) { return rej(e); }
        t.oncomplete = function () { res(out && typeof out === 'object' && 'readyState' in out ? out.result : out); };
        t.onerror = function (e) { if (e && e.preventDefault) e.preventDefault(); rej(t.error || (e && e.target && e.target.error) || new Error('error')); };
        t.onabort = function () { rej(t.error || new Error('abort')); };
      });
    });
  }
  function listMeta() {
    var have = false; try { have = !!window.indexedDB; } catch (e) {}   // with site data blocked, some browsers throw on the read itself
    if (!have) return Promise.reject(new Error('none'));
    return tx(['meta'], 'readonly', function (t) { return t.objectStore('meta').getAll(); }).then(function (a) { return (a || []).sort(function (x, y) { return y.at - x.at; }); });
  }
  function getClip(m) {
    return tx(['clips'], 'readonly', function (t) { return t.objectStore('clips').get(m.id); }).then(function (v) {
      if (!v) throw new Error('missing');
      return v.blob || new Blob([v.buf], { type: v.type || m.type });
    });
  }
  function delClip(id) { return tx(['meta', 'clips'], 'readwrite', function (t) { t.objectStore('meta').delete(id); t.objectStore('clips').delete(id); }); }
  function delAll() { return tx(['meta', 'clips'], 'readwrite', function (t) { t.objectStore('meta').clear(); t.objectStore('clips').clear(); }); }
  // Drop the oldest clips until one more of `size` bytes fits in MAX_CLIPS and MAX_BYTES (and `extra` more, after a full disk).
  function trim(size, extra) {
    return listMeta().then(function (a) {
      var n = a.length, total = a.reduce(function (s, m) { return s + (m.size || 0); }, 0), drop = [];
      while (a.length && (a.length + 1 > MAX_CLIPS || total + size > MAX_BYTES || extra > 0)) { var m = a.pop(); total -= m.size || 0; drop.push(m.id); extra--; }
      if (!drop.length) return;
      return tx(['meta', 'clips'], 'readwrite', function (t) { drop.forEach(function (id) { t.objectStore('meta').delete(id); t.objectStore('clips').delete(id); }); });
    });
  }
  function keep(blob, meta) {
    try {
      if (!window.indexedDB || !blob || !blob.size || blob.size > MAX_BYTES) return Promise.resolve(false);
      meta.id = meta.at + '-' + Math.random().toString(36).slice(2, 7); meta.size = blob.size; meta.type = blob.type;
      var put = function (val) { return tx(['meta', 'clips'], 'readwrite', function (t) { t.objectStore('meta').put(meta); t.objectStore('clips').put(val, meta.id); }); };
      return trim(blob.size, 0).then(function () { return put({ blob: blob }); }).catch(function (e) {
        // A full disk: make room once more and try again. Older Safari can't store a Blob: store its bytes instead.
        if (e && e.name === 'QuotaExceededError') return trim(blob.size, 2).then(function () { return put({ blob: blob }); });
        if (!blob.arrayBuffer) throw e;
        return blob.arrayBuffer().then(function (b) { return put({ buf: b, type: blob.type }); });
      }).then(function () { return meta.id; }, function () { return false; });
    } catch (e) { return Promise.resolve(false); }
  }

  // The list: a card per clip (newest first) with Play, Save video, Share and Delete, and Delete all at the end.
  function el(tag, css, text) { var e = document.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; }
  function gameName(g) { return (NAMES[g] || [g || T('Game', 'Juego')])[0]; }
  function clipName(m) { var d = new Date(m.at), p = function (n) { return (n < 10 ? '0' : '') + n; }; return 'ascoding-' + ((NAMES[m.game] || [0, m.game])[1] || 'game') + '-replay-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + (/mp4/.test(m.type) ? '.mp4' : '.webm'); }
  function when(t) {
    var d = new Date(t), now = new Date(), lang = es() ? 'es' : 'en';
    var time = d.toLocaleTimeString(lang, { hour: 'numeric', minute: '2-digit' });
    var y = new Date(now); y.setDate(now.getDate() - 1);
    if (d.toDateString() === now.toDateString()) return T('Today', 'Hoy') + ', ' + time;
    if (d.toDateString() === y.toDateString()) return T('Yesterday', 'Ayer') + ', ' + time;
    return d.toLocaleDateString(lang, { weekday: 'short', month: 'short', day: 'numeric' }) + ', ' + time;
  }
  function mountList(root) {
    var playing = null;   // { v, url }: the one clip playing; letting go of it frees its memory
    function stopPlaying() { if (!playing) return; var p = playing; playing = null; try { p.v.pause(); p.v.removeAttribute('src'); p.v.load(); } catch (e) {} if (p.done) p.done(); setTimeout(function () { URL.revokeObjectURL(p.url); }, 10000); }
    function note(text) { return el('p', 'margin:0 0 12px;color:rgba(255,255,255,.72);font:500 14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif', text); }
    function render() {
      stopPlaying(); root.textContent = '';
      var wrap = el('div', 'color:#fff;font:500 14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif');
      root.appendChild(wrap);
      if (!on()) {
        var off = el('div', 'display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 14px;padding:10px 12px;border-radius:12px;background:rgba(255,209,102,.1);border:1px solid rgba(255,209,102,.35)');
        var ob = btn(T('Turn replays on', 'Activar repeticiones'), true); ob.onclick = function () { api.setOn(true); render(); };
        off.append(el('span', 'flex:1;min-width:180px', T('Replays are turned off, so no new clips are made or kept.', 'Las repeticiones están desactivadas: no se hacen ni se guardan clips nuevos.')), ob);
        wrap.appendChild(off);
      }
      listMeta().then(function (a) {
        if (!a.length) {
          wrap.append(note(T('No replays yet. Slipstream, Boostball and Battle Royale make a short replay when a race or match ends (practice counts too), and it shows up here.', 'Aún no hay repeticiones. Slipstream, Boostball y Battle Royale hacen una repetición corta al terminar una carrera o partida (también en práctica), y aparece aquí.')));
          return;
        }
        wrap.append(note(T('Your newest ' + MAX_CLIPS + ' replays, kept only on this device. The oldest goes when a new one comes in.', 'Tus ' + MAX_CLIPS + ' repeticiones más nuevas, guardadas solo en este dispositivo. La más vieja se borra cuando llega una nueva.')));
        var grid = el('div', 'display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px');
        a.forEach(function (m) { grid.appendChild(item(m)); });
        var all = btn(T('Delete all replays', 'Borrar todas las repeticiones')), armed = 0;
        all.style.marginTop = '16px';
        all.onclick = function () {
          if (!armed) { armed = setTimeout(function () { armed = 0; all.textContent = T('Delete all replays', 'Borrar todas las repeticiones'); }, 4000); all.textContent = T('Tap again to delete all', 'Toca otra vez para borrar todo'); return; }
          clearTimeout(armed); armed = 0; delAll().then(render, render);
        };
        wrap.append(grid, all);
      }, function () {
        wrap.append(note(T('This browser can\'t keep replays (private browsing, or storage is full or turned off). You can still save each clip from the panel when a match ends.', 'Este navegador no puede guardar repeticiones (navegación privada, o el almacenamiento está lleno o desactivado). Aún puedes guardar cada clip desde el panel al terminar una partida.')));
      });
    }
    function item(m) {
      var c = el('div', 'background:rgba(10,14,28,.92);border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:8px');
      var shot = el('button', 'position:relative;display:block;width:100%;aspect-ratio:16/9;border:0;padding:0;border-radius:10px;overflow:hidden;cursor:pointer;background:#000 center/cover no-repeat');
      shot.type = 'button'; shot.setAttribute('aria-label', T('Play', 'Reproducir') + ' ' + gameName(m.game)); shot.setAttribute('data-no-ad-refresh', '');
      if (m.thumb) shot.style.backgroundImage = 'url("' + m.thumb + '")';
      var pl = el('span', 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:52px;height:52px;border-radius:50%;background:rgba(0,0,0,.55);border:2px solid #fff;color:#fff;font:700 22px/48px system-ui;text-align:center', '▶');
      shot.appendChild(pl);
      var head = el('div', 'display:flex;align-items:baseline;gap:8px');
      head.append(el('b', 'flex:1;font-size:15px', gameName(m.game)), el('span', 'color:rgba(255,255,255,.6);font-size:12px', Math.round((m.dur || 0) / 1000) + ' s · ' + (m.size / 1048576).toFixed(1) + ' MB'));
      var date = el('div', 'color:rgba(255,255,255,.65);font-size:13px;margin-top:-6px', when(m.at));
      var row = el('div', 'display:flex;gap:6px;flex-wrap:wrap');
      var play = btn('▶ ' + T('Play', 'Ver'), true), save = btn(T('Save video', 'Guardar video')), share = btn('↗ ' + T('Share', 'Compartir')), del = btn(T('Delete', 'Borrar'));
      [play, save, share, del].forEach(function (b) { b.style.padding = '8px 11px'; b.style.fontSize = '13px'; });
      row.append(play, save, share, del);
      c.append(shot, head, date, row);
      var blobP = null; function blob() { if (!blobP) { blobP = getClip(m); blobP.catch(function () { blobP = null; }); } return blobP; }
      // Load the clip as soon as a finger or mouse comes near, so the share sheet opens straight from the tap.
      c.addEventListener('pointerdown', function () { blob(); }, { passive: true }); c.addEventListener('pointerenter', function () { blob(); });
      var file = null; blob().then(function (b) { try { file = new File([b], clipName(m), { type: b.type }); } catch (e) {} }, function () {});
      function broken() { date.textContent = T('This clip couldn\'t be opened. Delete it to make room.', 'No se pudo abrir este clip. Bórralo para hacer espacio.'); }
      function dl(b) { var u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = clipName(m); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 30000); save.textContent = T('Saved ✓', 'Guardado ✓'); }
      function doPlay() {
        blob().then(function (b) {
          stopPlaying();
          var u = URL.createObjectURL(b), v = el('video', 'width:100%;aspect-ratio:16/9;border-radius:10px;display:block;background:#000;object-fit:contain');
          v.src = u; v.controls = true; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.autoplay = true;
          shot.replaceWith(v); v.play().catch(function () {});
          playing = { v: v, url: u, done: function () { v.replaceWith(shot); } };
        }, broken);
      }
      shot.onclick = doPlay; play.onclick = doPlay;
      save.onclick = function () { blob().then(dl, broken); };
      share.onclick = function () {
        var text = T('Watch this, then play it yourself: ', 'Mira esto y luego juégalo tú: ') + 'https://ascoding11.com/' + ((NAMES[m.game] || [0, m.game])[1] || '');
        var data = { title: gameName(m.game) + ' replay', text: text };
        try { if (file && navigator.canShare && navigator.canShare({ files: [file] })) data.files = [file]; } catch (e) {}
        if (navigator.share && data.files) navigator.share(data).catch(function (e) { if (!e || e.name !== 'AbortError') blob().then(dl, broken); });
        else blob().then(dl, broken);
      };
      del.onclick = function () { if (playing && playing.v.parentNode === c) stopPlaying(); delClip(m.id).then(render, render); };
      return c;
    }
    render();
    return { refresh: render, close: stopPlaying };
  }
  // The list over the game, opened from the clip panel (so the player stays in the game page, and in the home and
  // phone pages' full-screen layers).
  var listBox = null;
  function showList() {
    if (listBox) return;
    var o = el('div', 'position:fixed;inset:0;z-index:2147483002;overflow:auto;-webkit-overflow-scrolling:touch;background:rgba(5,8,18,.97);padding:calc(14px + env(safe-area-inset-top,0px)) 16px calc(24px + env(safe-area-inset-bottom,0px))');
    o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', T('My replays', 'Mis repeticiones'));
    var col = el('div', 'max-width:880px;margin:0 auto'), top = el('div', 'display:flex;align-items:center;gap:10px;margin-bottom:12px;color:#fff');
    var h = el('h2', 'flex:1;margin:0;font:800 22px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif', '🎬 ' + T('My replays', 'Mis repeticiones'));
    var x = btn('✕ ' + T('Close', 'Cerrar')); top.append(h, x);
    var body = el('div'); col.append(top, body); o.appendChild(col);
    (document.body || document.documentElement).appendChild(o); listBox = o;
    var l = mountList(body);
    function shut() { if (!listBox) return; l.close(); o.remove(); listBox = null; removeEventListener('keydown', key, true); }
    function key(e) { if (e.key === 'Escape') { e.stopPropagation(); shut(); } else if (!/^(Tab|Enter| )$/.test(e.key)) e.stopPropagation(); }
    x.onclick = shut; addEventListener('keydown', key, true); x.focus();
  }

  var api = {
    game: GAME, start: start, end: end, stop: stop,
    showList: showList, mountList: mountList, saved: listMeta, MAX_CLIPS: MAX_CLIPS, MAX_BYTES: MAX_BYTES,
    get recording() { return recording; }, get supported() { return able; }, get slowOff() { return slowOff; },
    setOn: function (v) { try { localStorage.setItem('replay:on', v ? '1' : '0'); } catch (e) {} if (!v) stop(); }
  };
  window.BackRoomReplay = api;
})();
