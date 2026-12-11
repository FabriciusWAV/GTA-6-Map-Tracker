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
    try { if (session) localStorage.setItem(LS, JSON.stringify(session)); else localStorage.removeItem(LS); } catch (e) {}
  }
  function fresh() {
    if (!session) return Promise.reject(new Error('signed out'));
    if (session.expires_at - Date.now() / 1000 > 90) return Promise.resolve();
    return api('/auth/v1/token?grant_type=refresh_token', { method: 'POST', auth: false, body: { refresh_token: session.refresh_token } })
      .then(keep, function (e) { if (e.status === 400 || e.status === 401) { keep(null); showGate('Your session expired – sign in again.'); } throw e; });
  }

  /* ---------- save / load ---------- */
  function dump() { var o = U.backupDump(localStorage); return o; }
  function pull() {
    return fresh().then(function () { return api('/rest/v1/vi_map_saves?select=data,updated_at&user_id=eq.' + session.uid); })
      .then(function (rows) { return rows && rows[0] ? rows[0].data : null; });
  }
  function push(keepalive) {
    if (!session) return Promise.resolve();
    var o = dump(), body = JSON.stringify(o.data);
    if (body === lastSent) return Promise.resolve();
    dot('busy');
    return fresh().then(function () {
      return api('/rest/v1/vi_map_saves?on_conflict=user_id', { method: 'POST', keepalive: keepalive,
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: { user_id: session.uid, data: o, updated_at: new Date().toISOString() } });
    }).then(function () { lastSent = body; status('Saved to your account ' + when(Date.now()), 'ok'); },
      function () { status('Could not reach the cloud – your progress is still saved in this browser', 'down'); });
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(push, 1500); }
  function empty(raw) {
    var p = null; try { p = JSON.parse(raw); } catch (e) {}
    return !p || (!Object.keys(p.found || {}).length && !Object.keys(p.trophies || {}).length && !Object.keys(p.counters || {}).length);
  }
  function when(ts) { return new Date(ts).toLocaleString([], { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }
  function dot(state, title) { var d = $('#bkDot'); if (d) { d.dataset.state = state; if (title) d.title = title; } }
  function status(t, state) { var el = $('#backupStatus'); if (el) el.textContent = t; dot(state || 'ok', t); }

  /* after sign-in (or on load with a session): bring this browser and the cloud together */
  function start() {
    hideGate(); acct();
    status('Checking your account…', 'busy');
    if (App.PSN && App.PSN.refresh) App.PSN.refresh();
    if (App.Images && App.Images.syncFiles) setTimeout(App.Images.syncFiles, 2500);
    if (App.Live && App.Live.send) setTimeout(App.Live.send, 1500);            // OBS overlay gets the summary at once
    return pull().then(function (b) {
      var local = localStorage.getItem(PROGRESS);
      if (b && U.isFullBackup(b) && empty(local) && !empty(b.data[PROGRESS])) {
        try { if (sessionStorage.getItem('vimap.cloud.loaded')) return; sessionStorage.setItem('vimap.cloud.loaded', '1'); } catch (e) {}
        U.backupLoad(localStorage, b);
        U.toast('Progress loaded from your account');
        setTimeout(function () { location.reload(); }, 700);
        return;
      }
      if (b && U.isFullBackup(b) && b.data[PROGRESS]) {
        try { if (App.Store.mergeIn(JSON.parse(b.data[PROGRESS]))) U.toast('Progress synced from your account'); } catch (e) {}
      }
      App.Store.subscribe(schedule);
      if (App.Data) App.Data.subscribe(schedule);
      if (App.Focus) App.Focus.subscribe(schedule);
      if (!b && empty(local)) { status('Signed in – nothing saved yet', 'ok'); welcome(); }
      return push();
    }).catch(function (e) { if (session) status('Could not reach the cloud – your progress is still saved in this browser', 'down'); });
  }
  document.addEventListener('visibilitychange', function () {
    if (!session) return;
    if (document.hidden) { clearTimeout(timer); push(true); return; }
    pull().then(function (b) {
      if (b && U.isFullBackup(b) && b.data[PROGRESS] && App.Store.mergeIn(JSON.parse(b.data[PROGRESS]))) U.toast('Progress synced from another device');
    }).catch(function () {});
  });

  /* ---------- the login screen ---------- */
  function showGate(msg) {
    if (!gate) {
      gate = document.createElement('div');
      gate.className = 'login';
      gate.innerHTML =
        '<form class="login-card" novalidate>' +
          '<div class="login-brand"><span class="vi">VI</span> Map Tracker</div>' +
          '<p class="login-sub">Sign in to keep your progress safe on every device.</p>' +
          '<input type="email" name="email" placeholder="E-mail" autocomplete="username" required>' +
          '<input type="password" name="password" placeholder="Password" autocomplete="current-password" minlength="6" required>' +
          '<p class="login-msg" role="alert"></p>' +
          '<button type="submit" class="login-go">Sign in</button>' +
          '<button type="button" class="login-switch">New here? Create an account</button>' +
        '</form>';
      document.body.appendChild(gate);
      var f = gate.querySelector('form'), mode = 'in';
      gate.querySelector('.login-switch').onclick = function () {
        mode = mode === 'in' ? 'up' : 'in';
        f.querySelector('.login-go').textContent = mode === 'in' ? 'Sign in' : 'Create account';
        this.textContent = mode === 'in' ? 'New here? Create an account' : 'Have an account? Sign in';
        f.password.autocomplete = mode === 'in' ? 'current-password' : 'new-password';
        say('');
      };
      f.onsubmit = function (e) {
        e.preventDefault();
        var email = f.email.value.trim(), pw = f.password.value;
        if (!/^\S+@\S+\.\S+$/.test(email)) { say('Enter your e-mail.'); return; }
        if (pw.length < 6) { say('The password needs at least 6 characters.'); return; }
        var go = f.querySelector('.login-go'); go.disabled = true; say('');
        var req = mode === 'in'
          ? api('/auth/v1/token?grant_type=password', { method: 'POST', auth: false, body: { email: email, password: pw } })
          : api('/auth/v1/signup', { method: 'POST', auth: false, body: { email: email, password: pw } });
        req.then(function (r) {
          if (r && r.access_token) { keep(r); f.password.value = ''; start(); return; }
          say('Check your e-mail and click the link to confirm, then sign in here.', true);
          gate.querySelector('.login-switch').click();
        }).catch(function (err) {
          var m = String(err.message || '');
          say(/invalid login/i.test(m) ? 'Wrong e-mail or password.' : /not confirmed/i.test(m) ? 'Confirm your e-mail first (check your inbox).' : /registered|exists/i.test(m) ? 'That e-mail already has an account – sign in instead.' : m || 'Could not reach the server.');
        }).then(function () { go.disabled = false; });
      };
    }
    say(msg || '');
    document.documentElement.classList.add('locked');
    gate.hidden = false;
    setTimeout(function () { var i = gate.querySelector('input[name=email]'); if (i && !i.value) i.focus(); }, 50);
  }
  function say(t, good) { var m = gate && gate.querySelector('.login-msg'); if (m) { m.textContent = t; m.classList.toggle('good', !!good); } }
  function hideGate() { if (gate) gate.hidden = true; document.documentElement.classList.remove('locked'); }

  /* first visit with nothing saved: offer to bring the backup file from the local tracker */
  function welcome() {
    U.toast('New here? Restore the backup file from your PC tracker', { label: 'Restore…', fn: function () { var b = $('#progressImport'); if (b) b.click(); } }, 12000);
  }

  /* account line + sign out, in Data & map tools next to the backup buttons */
  function acct() {
    var st = $('#backupStatus'); if (!st || $('#cloudAcct')) return;
    var row = document.createElement('div'); row.id = 'cloudAcct'; row.className = 'cloud-acct';
    row.innerHTML = '<span class="muted small"></span><button type="button">Sign out</button>';
    row.querySelector('span').textContent = 'Signed in as ' + (session && session.email || '');
    row.querySelector('button').onclick = function () {
      clearTimeout(timer);
      push().then(function () {
        if (!confirm('Sign out? Your progress is saved in your account. This browser keeps its copy until you clear it.')) return;
        api('/auth/v1/logout', { method: 'POST' }).catch(function () {}).then(function () { keep(null); location.reload(); });
      });
    };
    st.parentNode.insertBefore(row, st);
  }

  /* boot: everything else has loaded by then (this file runs before js/app.js) */
  window.addEventListener('load', function () {
    if (session) fresh().then(start, function () { if (!session) return; start(); });
    else showGate();
  });
  if (!session) document.documentElement.classList.add('locked');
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
    alert: function (t) { return session ? liveUp({ alert: Object.assign({ at: Date.now() }, t) }) : Promise.reject(new Error('Sign in first')); }
  };
  return { on: true, fn: fn, files: files, live: live, saveNow: function () { clearTimeout(timer); return push(); }, signedIn: function () { return !!session; } };
})();
