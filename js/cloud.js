/* ==========================================================================
   LOGIN + CLOUD SAVE (the GitHub Pages version, where there is no local server)
   - Signs in with e-mail + password against Supabase Auth (plain fetch, no SDK).
   - Keeps ONE row per account in public.vi_map_saves: the same backup the
     "Download backup file" button makes (U.backupDump), saved 1.5 s after
     every change and when the tab is hidden.
   - Opening the map: an empty browser gets the cloud save; a browser that
     already has progress MERGES with it (found items are never lost).
   - Row Level Security on the table: an account can only read/write its own row.
   Config: GTA_CONFIG.cloud = { url, key } in data/config.js. No config or not
   hosted (window.GTA_HOSTED) -> this file does nothing, the local server's backup
   (js/backup.js) is used instead.
   ========================================================================== */
App.Cloud = (function () {
  var U = App.util, cfg = (window.GTA_CONFIG || {}).cloud || {};
  var on = !!(window.GTA_HOSTED && cfg.url && cfg.key);
  if (!on) return { on: false };
  var LS = 'vimap.cloud.session', PROGRESS = 'gta6tracker.progress.v1';
  var session = null, timer = null, lastSent = '', gate = null;
  var GUEST = 'vimap.guest', guest = false;            // "Try it first": no account, progress only in this browser
  try { guest = localStorage.getItem(GUEST) === '1'; } catch (e) {}
  try { session = JSON.parse(localStorage.getItem(LS)); } catch (e) {}
  var $ = function (s) { return document.querySelector(s); };

  /* ---------- Supabase REST ---------- */
  function api(path, opt) {
    opt = opt || {};
    var h = Object.assign({ apikey: cfg.key, 'Content-Type': 'application/json' }, opt.headers || {});
    if (session && opt.auth !== false) h.Authorization = 'Bearer ' + session.access_token;
    return fetch(cfg.url + path, { method: opt.method || 'GET', headers: h, body: opt.body ? JSON.stringify(opt.body) : undefined, keepalive: !!opt.keepalive })
      .then(function (r) {
        return r.text().then(function (t) {
          var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
          if (!r.ok) { var err = new Error((j && (j.msg || j.error_description || j.message || j.error)) || ('HTTP ' + r.status)); err.status = r.status; throw err; }
          return j;
        });
      });
  }
  function keep(s) {
    session = s && s.access_token ? { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at || (Date.now() / 1000 + (s.expires_in || 3600)), email: s.user && s.user.email || (session && session.email), uid: s.user && s.user.id || (session && session.uid) } : null;
    try { if (session) { localStorage.setItem(LS, JSON.stringify(session)); localStorage.removeItem(GUEST); guest = false; } else localStorage.removeItem(LS); } catch (e) {}
  }
  /* Supabase hands out a new refresh token on every refresh and refuses the old one. With several tabs open,
     only one may refresh at a time (Web Locks), and each first looks whether another tab already did it. */
  function stored() { try { return JSON.parse(localStorage.getItem(LS)); } catch (e) { return null; } }
  function refresh() {
    var s = stored();
    if (s && s.access_token && s.expires_at - Date.now() / 1000 > 90) { session = s; return Promise.resolve(); }   // another tab was first
    if (!s) { session = null; return Promise.reject(new Error('signed out')); }
    return api('/auth/v1/token?grant_type=refresh_token', { method: 'POST', auth: false, body: { refresh_token: s.refresh_token } })
      .then(keep, function (e) { if (e.status === 400 || e.status === 401) { keep(null); showGate('Your session expired – sign in again.'); } throw e; });
  }
  function fresh() {
    if (!session) return Promise.reject(new Error('signed out'));
    if (session.expires_at - Date.now() / 1000 > 90) return Promise.resolve();
    return navigator.locks ? navigator.locks.request('vimap-refresh', refresh) : refresh();
  }
  /* signing in or out in another tab: follow it here */
  window.addEventListener('storage', function (e) {
    if (e.key !== LS) return;
    var s = stored();
    if (!s && session) { session = null; clearTimeout(timer); showGate('You signed out in another tab.'); return; }
    if (s && !session) { location.reload(); return; }
    if (s) session = s;
  });

  /* ---------- save / load ---------- */
  /* each saved key remembers when it was last changed here, so two devices merge per key (U.syncMerge) */
  var STAMPS = 'vimap.cloud.stamps', stamps = {}, lastCloud = null, lastAt = 0, applying = false, booted = false, watching = false;
  var SKIP = /^gta6tracker\.(psn|layer|view)\.v1$/, rawSet = Storage.prototype.setItem, rawRemove = Storage.prototype.removeItem;
  try { stamps = JSON.parse(localStorage.getItem(STAMPS)) || {}; } catch (e) {}
  function saveStamps() { try { rawSet.call(localStorage, STAMPS, JSON.stringify(stamps)); } catch (e) {} }
  window.addEventListener('load', function () { setTimeout(function () { booted = true; }, 1500); });   // defaults written while the page starts never beat the account
  /* every change to the tracker's saved data (progress, notes, own markers, settings, overlays…) is one
     localStorage write under "gta6tracker." – stamp it, and save it to the account a second later */
  (function () {
    var P = Storage.prototype;
    function tracked(st, k) { return st === localStorage && typeof k === 'string' && k.indexOf('gta6tracker.') === 0 && !SKIP.test(k); }
    function hit(k) { if (booted && !applying) { stamps[k] = Date.now(); saveStamps(); } if (watching) schedule(); }
    P.setItem = function (k, v) {
      var t = tracked(this, k), old = t ? this.getItem(k) : null, r = rawSet.apply(this, arguments);
      if (t && old !== String(v)) hit(k); return r;
    };
    P.removeItem = function (k) {
      var t = tracked(this, k), had = t && this.getItem(k) !== null, r = rawRemove.apply(this, arguments);
      if (had) hit(k); return r;
    };
  })();
  function pull() {
    return fresh().then(function () { return api('/rest/v1/vi_map_saves?select=data,updated_at&user_id=eq.' + session.uid); })
      .then(function (rows) {
        var b = rows && rows[0] ? rows[0].data : null;
        lastAt = rows && rows[0] ? Date.parse(rows[0].updated_at) || 0 : 0;
        lastCloud = b && U.isFullBackup(b) ? b : null;
        if (lastCloud && lastCloud.data[PROGRESS]) { try { App.Store.mergeIn(JSON.parse(lastCloud.data[PROGRESS])); } catch (e) {} }   // found items: union
        return lastCloud;
      });
  }
  /* before a save: ask only when the account's save last changed (a few bytes); read all of it
     only if another device saved since this browser last read or wrote it */
  function peek() {
    if (!lastCloud || !lastAt) return pull();
    return fresh().then(function () { return api('/rest/v1/vi_map_saves?select=updated_at&user_id=eq.' + session.uid); })
      .then(function (rows) { return rows && rows[0] && Date.parse(rows[0].updated_at) === lastAt ? lastCloud : pull(); });
  }
  function merged() { return U.syncMerge({ data: U.backupDump(localStorage).data, stamps: stamps }, lastCloud, PROGRESS); }
  /* write the other device's newer keys into this browser; the page reloads to show them */
  function applyCloud(r) {
    var ks = Object.keys(r.toLocal); if (!ks.length) return 0;
    applying = true;
    ks.forEach(function (k) { if (r.toLocal[k] === null) localStorage.removeItem(k); else localStorage.setItem(k, r.toLocal[k]); stamps[k] = r.stamps[k]; });
    applying = false; saveStamps();
    return ks.length;
  }
  function reloadSynced() {
    try { if (sessionStorage.getItem('vimap.cloud.synced')) return false; sessionStorage.setItem('vimap.cloud.synced', '1'); } catch (e) { return false; }
    U.toast('Synced your changes from another device');
    setTimeout(function () { location.reload(); }, 700);
    return true;
  }
  function send(r, keepalive) {
    var o = { kind: 'vi-map-backup', app: window.GTA_APP_VERSION, savedAt: Date.now(), data: r.data, stamps: r.stamps }, at = new Date().toISOString();
    var body = JSON.stringify([r.data, r.stamps]);
    if (body === lastSent) return Promise.resolve();
    dot('busy');
    if (keepalive && body.length > 60000) keepalive = false;           // browsers cap keepalive requests at 64 KB
    return fresh().then(function () {
      return api('/rest/v1/vi_map_saves?on_conflict=user_id', { method: 'POST', keepalive: keepalive,
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: { user_id: session.uid, data: o, updated_at: at } });
    }).then(function () { lastSent = body; lastCloud = o; lastAt = Date.parse(at); status('Saved to your account ' + when(Date.now()), 'ok'); },
      function () { status('Could not reach the cloud – your progress is still saved in this browser', 'down'); });
  }
  /* save: read the account first (another device may have saved since), merge per key, then write.
     Closing the page cannot wait for a read: it merges with the last copy it read. */
  function push(keepalive) {
    if (!session || !watching) return Promise.resolve();        // never before the account's save is merged in
    if (keepalive) return send(merged(), true);
    return peek().then(function () {
      var r = merged();
      if (Object.keys(r.toLocal).length) U.toast('Another device changed something', { label: 'Show', fn: function () { pull().catch(function () {}).then(function () { applyCloud(merged()); location.reload(); }); } }, 10000);
      return send(r);
    }, function () { status('Could not reach the cloud – your progress is still saved in this browser', 'down'); });
  }
  function schedule() { if (!session) return; clearTimeout(timer); timer = setTimeout(push, 1000); }
  function empty(raw) {
    var p = null; try { p = JSON.parse(raw); } catch (e) {}
    return !p || (!Object.keys(p.found || {}).length && !Object.keys(p.trophies || {}).length && !Object.keys(p.counters || {}).length);
  }
  function when(ts) { return new Date(ts).toLocaleString([], { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }
  function dot(state, title) { var d = $('#bkDot'); if (d) { d.dataset.state = state; if (title) d.title = title; } }
  function status(t, state) { var el = $('#backupStatus'); if (el) el.textContent = t; dot(state || 'ok', t); }

  /* after sign-in (or on load with a session): bring this browser and the cloud together */
  function start() {
    started = true; hideGate(); acct();
    status('Checking your account…', 'busy');
    if (App.PSN && App.PSN.refresh) App.PSN.refresh();
    if (App.Images && App.Images.syncFiles) setTimeout(App.Images.syncFiles, 2500);
    if (App.Live && App.Live.send) setTimeout(App.Live.send, 1500);            // OBS overlay gets the summary at once
    return join();
  }
  /* fetch the account's save and merge it in; only after that may this browser save over it */
  var retry = 0;
  function join() {
    var local = localStorage.getItem(PROGRESS);
    return pull().then(function (b) {
      var first = false; try { first = !sessionStorage.getItem('vimap.cloud.loaded'); } catch (e) {}
      if (b && empty(local) && !empty(b.data[PROGRESS]) && first) {          // a new browser: take the whole save
        try { sessionStorage.setItem('vimap.cloud.loaded', '1'); } catch (e) {}
        applying = true; U.backupLoad(localStorage, b); applying = false;
        stamps = Object.assign({}, b.stamps || {}); saveStamps();
        U.toast('Progress loaded from your account');
        setTimeout(function () { location.reload(); }, 700);
        return;
      }
      if (applyCloud(merged())) { if (reloadSynced()) return; }     // at most one reload per tab, then carry on
      else try { sessionStorage.removeItem('vimap.cloud.synced'); } catch (e) {}
      if (!watching) {
        watching = true; retry = 0;
        App.Store.subscribe(schedule);
        if (App.Data) App.Data.subscribe(schedule);
        if (App.Focus) App.Focus.subscribe(schedule);
      }
      if (!b && empty(local)) { status('Signed in – nothing saved yet', 'ok'); welcome(); }
      lastSent = ''; return send(merged());
    }).catch(function () {
      if (!session) return;
      status('Could not reach your account – trying again; your progress is saved in this browser', 'down');
      setTimeout(function () { if (session && !watching) join(); }, Math.min(60000, 5000 * Math.pow(2, retry++)));
    });
  }
  /* Ctrl/Cmd + S: save to the account right now, instead of the browser's "Save page" dialog */
  document.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || String(e.key).toLowerCase() !== 's') return;
    e.preventDefault();
    if (!session) { U.toast('Saved in this browser – make a free account to keep it safe everywhere', { label: 'Create account', fn: function () { showGate('', 'up'); } }, 8000); return; }
    if (!watching) { U.toast('Still connecting to your account – your progress is safe in this browser'); return; }
    clearTimeout(timer);
    push().then(function () { if ($('#bkDot') && $('#bkDot').dataset.state === 'ok') U.toast('Saved to your account'); });
  });
  /* offline: keep going – everything stays in this browser and is sent the moment the connection is back */
  window.addEventListener('offline', function () {
    if (!session) return;
    status('Offline – your changes are kept and saved when you are back online', 'down');
    U.toast('You are offline – keep going, your changes are saved when you are back', null, 6000);
  });
  window.addEventListener('online', function () {
    if (!session || !started) return;
    if (!watching) { join(); return; }
    lastSent = ''; clearTimeout(timer);
    push().then(function () { U.toast('Back online – everything is saved'); });
  });
  /* closing the tab or the browser: send what is not saved yet (keepalive survives the page) */
  window.addEventListener('pagehide', function () { if (session && watching) { clearTimeout(timer); push(true); } });
  document.addEventListener('visibilitychange', function () {
    if (!session) return;
    if (document.hidden) { clearTimeout(timer); push(true); return; }
    if (!watching) return;
    pull().then(function () { if (applyCloud(merged())) reloadSynced(); }).catch(function () {});
  });

  /* ---------- links from Supabase e-mails: #access_token=…&type=signup|recovery (or #error=…) ----------
     read here, before the router sees the hash, then the address goes back to #map */
  var linkType = null, linkError = '', linkNote = '', started = false;
  (function () {
    var h = location.hash.slice(1); if (!/(^|&)(access_token|error|message)=/.test(h)) return;
    var p = new URLSearchParams(h);
    /* changing e-mail: the first of the two links only says "now click the other one" */
    if (p.get('message') && !p.get('access_token')) linkNote = 'One link confirmed – now click the link in your other inbox.';
    if (p.get('error')) linkError = String(p.get('error_description') || p.get('error')).replace(/\+/g, ' ');
    else if (p.get('access_token')) {
      keep({ access_token: p.get('access_token'), refresh_token: p.get('refresh_token'), expires_in: +p.get('expires_in') || 3600 });
      linkType = p.get('type') || 'signup';
    }
    history.replaceState(null, '', location.pathname + location.search + '#map');
  })();
  function who() {                       // e-mail + account id after signing in from a link
    return api('/auth/v1/user').then(function (u) { if (u && session) { session.email = u.email; session.uid = u.id; keep(session); } });
  }
  function here() { return location.origin + location.pathname; }

  /* ---------- the login screen: sign in · create account · forgot password · new password ---------- */
  var MODES = {
    'in':  { sub: 'Sign in to keep your progress safe on every device.', go: 'Sign in' },
    up:    { sub: 'Create an account – your progress is saved to it automatically.', go: 'Create account' },
    reset: { sub: 'Enter your e-mail and you get a link to choose a new password.', go: 'Send link' },
    newpw: { sub: 'Choose a new password (at least 8 characters).', go: 'Save password' },
    email: { sub: 'Your new e-mail. You get a link in both your old and new inbox – click both to confirm.', go: 'Change e-mail' }
  };
  var mode = 'in', LEGAL = '<a href="privacy.html" target="_blank" rel="noopener">Privacy Policy</a> and <a href="terms.html" target="_blank" rel="noopener">Terms</a>';
  function build() {
    gate = document.createElement('div');
    gate.className = 'login';
    gate.innerHTML =
      '<form class="login-card" novalidate>' +
        '<div class="login-brand"><span class="vi">VI</span> Map Tracker</div>' +
        '<p class="login-sub"></p>' +
        '<input type="email" name="email" placeholder="E-mail" autocomplete="username">' +
        '<div class="login-pw"><input type="password" name="password" placeholder="Password">' +
          '<button type="button" class="login-eye" aria-label="Show password" aria-pressed="false">Show</button></div>' +
        '<input type="password" name="password2" placeholder="Repeat new password" autocomplete="new-password">' +
        '<label class="login-ok"><input type="checkbox" name="agree"><span>I agree to the ' + LEGAL + '</span></label>' +
        '<p class="login-msg" role="alert"></p>' +
        '<button type="submit" class="login-go"></button>' +
        '<div class="login-links">' +
          '<button type="button" data-to="reset">Forgot password?</button>' +
          '<button type="button" data-to="up">New here? Create an account</button>' +
          '<button type="button" data-to="in">Have an account? Sign in</button>' +
          '<button type="button" data-to="cancel">Cancel</button>' +
          '<button type="button" data-to="guest" class="login-guest">Try it first – no account needed</button>' +
        '</div>' +
        '<p class="login-legal"><a href="privacy.html" target="_blank" rel="noopener">Privacy</a> · <a href="terms.html" target="_blank" rel="noopener">Terms</a></p>' +
      '</form>';
    document.body.appendChild(gate);
    var f = gate.querySelector('form');
    gate.querySelector('.login-links').onclick = function (e) {
      var b = e.target.closest('[data-to]'); if (!b) return;
      if (b.dataset.to === 'cancel') { hideGate(); if (!started && session) start(); return; }
      if (b.dataset.to === 'guest') { try { localStorage.setItem(GUEST, '1'); } catch (e2) {} hideGate(); guestStart(); return; }
      setMode(b.dataset.to); say('');
    };
    /* Show / Hide what you type (both password fields) */
    var eye = gate.querySelector('.login-eye');
    eye.onclick = function () {
      var on = f.password.type === 'password';
      f.password.type = f.password2.type = on ? 'text' : 'password';
      eye.textContent = on ? 'Hide' : 'Show'; eye.setAttribute('aria-pressed', on); eye.setAttribute('aria-label', on ? 'Hide password' : 'Show password');
      f.password.focus();
    };
    f.onsubmit = function (e) {
      e.preventDefault();
      var email = f.email.value.trim(), pw = f.password.value, m = mode;
      if (m !== 'newpw' && !/^\S+@\S+\.\S+$/.test(email)) { say('Enter your e-mail.'); return; }
      if (m === 'in' && !pw) { say('Enter your password.'); return; }
      if ((m === 'up' || m === 'newpw') && pw.length < 8) { say('Choose a password with at least 8 characters.'); return; }
      if (m === 'newpw' && pw !== f.password2.value) { say('The two passwords are not the same.'); return; }
      if (m === 'up' && !f.agree.checked) { say('Please accept the Privacy Policy and Terms first.'); return; }
      var go = f.querySelector('.login-go'); go.disabled = true; say('');
      var req = m === 'in' ? api('/auth/v1/token?grant_type=password', { method: 'POST', auth: false, body: { email: email, password: pw } })
        : m === 'up' ? api('/auth/v1/signup?redirect_to=' + encodeURIComponent(here()), { method: 'POST', auth: false,
            body: { email: email, password: pw, data: { agreed_terms_at: new Date().toISOString(), terms_version: '2026-12-11' } } })
        : m === 'reset' ? api('/auth/v1/recover?redirect_to=' + encodeURIComponent(here()), { method: 'POST', auth: false, body: { email: email } })
        : m === 'email' ? fresh().then(function () { return api('/auth/v1/user?redirect_to=' + encodeURIComponent(here()), { method: 'PUT', body: { email: email } }); })
        : fresh().then(function () { return api('/auth/v1/user', { method: 'PUT', body: { password: pw } }); });
      req.then(function (r) {
        f.password.value = ''; f.password2.value = '';
        if (m === 'reset') { say('If that e-mail has an account, a link is on its way – check your inbox (and spam).', true); return; }
        if (m === 'newpw') { U.toast('New password saved'); hideGate(); if (!started) start(); return; }
        if (m === 'email') { say('Check both inboxes and click the links. Until then you sign in with your old e-mail.', true); f.email.value = ''; return; }
        if (r && r.access_token) { keep(r); start(); return; }
        setMode('in'); say('Check your e-mail and click the link to confirm your account.', true);
      }).catch(function (err) {
        var t = String(err.message || '');
        say(/invalid login/i.test(t) ? 'Wrong e-mail or password.'
          : /not confirmed/i.test(t) ? 'Confirm your e-mail first (check your inbox).'
          : /registered|exists/i.test(t) ? 'That e-mail already has an account – sign in instead.'
          : /rate|security purposes|too many/i.test(t) ? 'Too many tries – wait a minute and try again.'
          : /weak|pwned|leaked/i.test(t) ? 'That password is too easy to guess – choose another.'
          : /same.*password|different from the old/i.test(t) ? 'Choose a password you have not used here before.'
          : t || 'Could not reach the server.');
      }).then(function () { go.disabled = false; });
    };
  }
  function setMode(m) {
    mode = m; var f = gate.querySelector('form'), M = MODES[m];
    f.dataset.mode = m;
    gate.querySelector('.login-sub').textContent = M.sub;
    f.querySelector('.login-go').textContent = M.go;
    f.email.hidden = m === 'newpw';
    f.email.placeholder = m === 'email' ? 'New e-mail' : 'E-mail';
    f.email.autocomplete = m === 'email' ? 'email' : 'username';
    f.password.parentNode.hidden = m === 'reset' || m === 'email';
    f.password.type = f.password2.type = 'password';
    var eyeB = gate.querySelector('.login-eye'); eyeB.textContent = 'Show'; eyeB.setAttribute('aria-pressed', 'false');
    f.password.placeholder = m === 'newpw' ? 'New password' : 'Password';
    f.password.autocomplete = m === 'in' ? 'current-password' : 'new-password';
    f.password2.hidden = m !== 'newpw';
    gate.querySelector('.login-ok').hidden = m !== 'up';
    var show = { reset: m === 'in', up: m === 'in', 'in': m === 'up' || m === 'reset', cancel: m === 'newpw' || m === 'email' || (guest && !session), guest: m === 'in' && !guest && !session };
    gate.querySelectorAll('.login-links [data-to]').forEach(function (b) { b.hidden = !show[b.dataset.to]; });
  }
  function showGate(msg, m, good) {
    if (!gate) build();
    setMode(m || 'in');
    say(msg || '', good);
    document.documentElement.classList.add('locked');
    gate.hidden = false;
    setTimeout(function () { var i = gate.querySelector(mode === 'newpw' ? 'input[name=password]' : 'input[name=email]'); if (i && !i.value) i.focus(); }, 50);
  }
  function say(t, good) { var m = gate && gate.querySelector('.login-msg'); if (m) { m.textContent = t; m.classList.toggle('good', !!good); } }
  function hideGate() { if (gate) gate.hidden = true; document.documentElement.classList.remove('locked'); }

  /* first visit with nothing saved: three short steps, once per browser */
  function welcome() {
    try { if (localStorage.getItem('vimap.welcomed')) return; localStorage.setItem('vimap.welcomed', '1'); } catch (e) {}
    var touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    var w = document.createElement('div'); w.className = 'login welcome';
    w.innerHTML =
      '<div class="login-card" role="dialog" aria-label="Welcome">' +
        '<div class="login-brand"><span class="vi">VI</span> Map Tracker</div>' +
        '<p class="login-sub">Your map to 100% and the Platinum in GTA VI.</p>' +
        '<ol class="welcome-steps">' +
          '<li><b>' + (touch ? 'Tap' : 'Click') + ' a marker</b> on the map and press <b>Found</b> when you have it.</li>' +
          '<li><b>What\'s missing</b> shows everything left for 100% and the Platinum.</li>' +
          (touch ? '<li><b>Search</b> finds anything – a place, a collectible, a setting.</li>' : '<li><b>Ctrl K</b> finds anything – a place, a collectible, a setting.</li>') +
        '</ol>' +
        '<button type="button" class="login-go">Start</button>' +
        '<div class="login-links"><button type="button" data-restore>Have a backup file? Restore it</button></div>' +
      '</div>';
    document.body.appendChild(w);
    var close = function () { w.remove(); };
    w.querySelector('.login-go').onclick = close;
    w.querySelector('[data-restore]').onclick = function () { close(); var b = $('#progressImport'); if (b) b.click(); };
    w.addEventListener('click', function (e) { if (e.target === w) close(); });
    w.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    setTimeout(function () { w.querySelector('.login-go').focus(); }, 50);
  }

  /* guest: the map works at once, progress stays in this browser; one friendly nudge after a few finds */
  function guestStart() {
    guest = true; acct();
    var el = $('#backupStatus'); if (el) el.textContent = '';
    dot('down', 'Saved in this browser only');
    if (empty(localStorage.getItem(PROGRESS))) welcome();
    var nudge = function () {
      try { if (localStorage.getItem('vimap.guest.nudged')) return; } catch (e) { return; }
      var p = null; try { p = JSON.parse(localStorage.getItem(PROGRESS)); } catch (e) {}
      if (!p || Object.keys(p.found || {}).length < 3) return;
      try { localStorage.setItem('vimap.guest.nudged', '1'); } catch (e) {}
      U.toast('Nice! Make a free account so your progress is safe on every device', { label: 'Create account', fn: function () { showGate('', 'up'); } }, 12000);
    };
    App.Store.subscribe(nudge);
  }

  /* ---------- your account, in Data & map tools next to the backup buttons ---------- */
  function wipeBrowser() {
    var ks = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && (k.indexOf('gta6tracker.') === 0 || k.indexOf('vimap.cloud.') === 0)) ks.push(k); }
    ks.forEach(function (k) { localStorage.removeItem(k); });
    try { indexedDB.deleteDatabase('gta6tracker'); } catch (e) {}
    try { sessionStorage.clear(); } catch (e) {}
  }
  function acct() {
    var st = $('#backupStatus'); if (!st) return;
    var old = $('#cloudAcct'); if (old) old.remove();
    var box = document.createElement('div'); box.id = 'cloudAcct'; box.className = 'cloud-acct';
    if (!session) {
      box.innerHTML =
        '<div class="cloud-acct-h"><span class="muted small"><b>Not signed in</b> · progress is saved in this browser only</span></div>' +
        '<div class="cloud-acct-b"><button type="button" data-g="up" class="primary">Create free account</button><button type="button" data-g="in">Sign in</button></div>' +
        '<p class="muted small cloud-legal"><a href="privacy.html" target="_blank" rel="noopener">Privacy Policy</a> · <a href="terms.html" target="_blank" rel="noopener">Terms</a></p>';
      box.onclick = function (e) { var b = e.target.closest('[data-g]'); if (b) showGate('', b.dataset.g); };
      st.parentNode.insertBefore(box, st);
      return;
    }
    box.innerHTML =
      '<div class="cloud-acct-h"><span class="muted small"></span><button type="button" data-a="out">Sign out</button></div>' +
      '<div class="cloud-acct-b"><button type="button" data-a="pw">Change password</button><button type="button" data-a="email">Change e-mail</button><button type="button" data-a="export">Download my data</button>' +
      '<button type="button" data-a="delete" class="danger">Delete account…</button></div>' +
      '<p class="muted small cloud-legal"><a href="privacy.html" target="_blank" rel="noopener">Privacy Policy</a> · <a href="terms.html" target="_blank" rel="noopener">Terms</a></p>';
    box.querySelector('span').innerHTML = '<b>Your account</b> · ' + U.esc(session && session.email || '');
    box.onclick = function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      var a = b.dataset.a;
      if (a === 'out') {
        clearTimeout(timer);
        push().then(function () {
          if (!confirm('Sign out? Your progress is saved in your account. This browser keeps its copy until you clear it.')) return;
          api('/auth/v1/logout', { method: 'POST' }).catch(function () {}).then(function () { keep(null); location.reload(); });
        });
      }
      if (a === 'pw') showGate('', 'newpw');
      if (a === 'email') showGate('', 'email');
      if (a === 'export') {
        var o = U.backupDump(localStorage);
        o.account = { email: session && session.email, exportedAt: new Date().toISOString() };
        U.download('vi-map-my-data-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(o, null, 2));
      }
      if (a === 'delete') {
        var t = prompt('Delete your account for good?\n\nThis removes your saved progress, pictures, PlayStation link and overlay from the server, and clears this browser. It cannot be undone.\n\nType DELETE to confirm.');
        if (t !== 'DELETE') { if (t != null) U.toast('Not deleted – type DELETE in capitals to confirm'); return; }
        clearTimeout(timer); b.disabled = true;
        fn('account', { action: 'delete' }).then(function () {
          keep(null); wipeBrowser();
          alert('Your account and its data are deleted.');
          location.replace(here());
        }).catch(function (err) { b.disabled = false; alert('Could not delete the account: ' + (err.message || err) + '\nNothing was removed – try again in a minute.'); });
      }
    };
    st.parentNode.insertBefore(box, st);
  }

  /* boot: everything else has loaded by then (this file runs before js/app.js) */
  window.addEventListener('load', function () {
    if (linkError) { showGate(/expired|invalid/i.test(linkError) ? 'That link has expired or was already used – ask for a new one.' : linkError); return; }
    if (linkType === 'recovery') { who().catch(function () {}).then(function () { showGate('', 'newpw'); }); return; }
    if (linkType) { who().then(function () { U.toast(linkType === 'email_change' ? 'Your e-mail is changed to ' + session.email : 'E-mail confirmed – welcome!'); }, function () {}).then(start); return; }
    if (linkNote) setTimeout(function () { U.toast(linkNote, null, 8000); }, 800);
    if (session) fresh().then(start, function () { if (!session) return; start(); });
    else if (guest) guestStart();
    else showGate();
  });
  if ((!session && !guest) || linkType === 'recovery') document.documentElement.classList.add('locked');
  /* call a Supabase Edge Function as the signed-in account (PSN sync: supabase/functions/psn) */
  function fn(name, body) {
    if (!session) return Promise.reject(new Error('Sign in first'));
    return fresh().then(function () { return api('/functions/v1/' + name, { method: 'POST', body: body || {} }); });
  }
  /* screenshot files in Supabase Storage: bucket vi-map-images, folder = your account id (supabase/vi_map_images.sql) */
  var BUCKET = 'vi-map-images';
  function store(method, path, body, type) {
    if (!session) return Promise.reject(new Error('Sign in first'));
    return fresh().then(function () {
      var h = { apikey: cfg.key, Authorization: 'Bearer ' + session.access_token };
      if (type) h['Content-Type'] = type;
      if (method === 'POST' && type === 'image/jpeg') h['x-upsert'] = 'true';
      return fetch(cfg.url + '/storage/v1/' + path, { method: method, headers: h, body: body });
    }).then(function (r) { if (!r.ok) throw new Error('Storage ' + r.status); return r; });
  }
  var files = {
    list: function () {
      return store('POST', 'object/list/' + BUCKET, JSON.stringify({ prefix: session.uid + '/', limit: 1000 }), 'application/json')
        .then(function (r) { return r.json(); }).then(function (l) { return l.map(function (f) { return f.name; }); });
    },
    put: function (name, blob) { return store('POST', 'object/' + BUCKET + '/' + session.uid + '/' + name, blob, 'image/jpeg'); },
    get: function (name) { return store('GET', 'object/authenticated/' + BUCKET + '/' + session.uid + '/' + name).then(function (r) { return r.blob(); }); },
    del: function (name) { return store('DELETE', 'object/' + BUCKET + '/' + session.uid + '/' + name); }
  };
  /* OBS overlay: progress summary + trophy popups in public.vi_map_live; OBS reads them with the
     secret key in the overlay URL (overlay.html?key=…, function vi_map_overlay – supabase/vi_map_live.sql) */
  var liveKey = null;
  function liveUp(row) {
    return fresh().then(function () {
      return api('/rest/v1/vi_map_live?on_conflict=user_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: Object.assign({ user_id: session.uid, updated_at: new Date().toISOString() }, row) });
    }).then(function (rows) { if (rows && rows[0] && rows[0].key) liveKey = rows[0].key; return liveKey; });
  }
  var live = {
    key: function () {
      if (!session) return Promise.reject(new Error('Sign in first'));
      if (liveKey) return Promise.resolve(liveKey);
      return fresh().then(function () { return api('/rest/v1/vi_map_live?select=key&user_id=eq.' + session.uid); })
        .then(function (rows) { return rows && rows[0] ? (liveKey = rows[0].key) : liveUp({}); });
    },
    push: function (summary) { return session ? liveUp({ summary: summary }) : Promise.resolve(); },
    alert: function (t) { return session ? liveUp({ alert: Object.assign({ at: Date.now() }, t) }) : Promise.reject(new Error('Sign in first')); },
    rotate: function () { return session ? liveUp({ key: crypto.randomUUID() }) : Promise.reject(new Error('Sign in first')); }
  };
  return { on: true, fn: fn, files: files, live: live, saveNow: function () { clearTimeout(timer); return push(); }, signedIn: function () { return !!session; }, signIn: function (m) { showGate('', m || 'in'); } };
})();
