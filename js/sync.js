/* ==========================================================================
   LIVE SYNC · TROPHY NOTIFICATIONS · OPEN ON YOUR PHONE
   - GET /api/events (scripts/serve.mjs): "sync" after any tab or device saved
     its backup -> pull and merge it here within a second or two.
   - "trophy" when PlayStation sync sees a new trophy -> toast, optional sound
     and desktop notification (Data & map tools).
   - The QR dialog shows the address a phone on your Wi-Fi can open (#play).
   ========================================================================== */
(function () {
  var U = App.util, S = App.Store;
  if (location.protocol.indexOf('http') !== 0 || window.GTA_HOSTED) return;
  var LS_N = 'gta6tracker.notify.v1';
  var nset = Object.assign({ sound: true, desktop: false }, U.lsGet(LS_N, {}));
  var $ = function (s) { return document.querySelector(s); };

  /* ---------- live sync ---------- */
  var pulling = false, again = false;
  function pull() {
    if (pulling) { again = true; return; }
    pulling = true;
    fetch('api/backup' + (App.Profiles ? App.Profiles.qs() : ''), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (b) {
      if (b && b.progress && S.mergeIn(b.progress)) U.toast('Synced from another device');
    }).catch(function () {}).then(function () { pulling = false; if (again) { again = false; pull(); } });
  }

  /* ---------- trophy alerts ---------- */
  var GR = { platinum: 'Platinum', gold: 'Gold', silver: 'Silver', bronze: 'Bronze' };
  function chime(plat) {
    try {
      var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      var ctx = new A(), t0 = ctx.currentTime;
      (plat ? [659, 784, 988, 1319] : [784, 1175]).forEach(function (f, i) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
        var t = t0 + i * 0.12;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
        o.start(t); o.stop(t + 0.55);
      });
      setTimeout(function () { ctx.close(); }, 1500);
    } catch (e) {}
  }
  function trophy(t) {
    /* several open tabs: only the first one to see this trophy rings */
    var key = 'gta6tracker.lastTrophyAlert', id = String(t.id) + '|' + (t.earnedAt || '') + (t.test ? '|test' + Date.now() : '');
    try { if (localStorage.getItem(key) === id) return; localStorage.setItem(key, id); } catch (e) {}
    var g = GR[t.type] || 'Bronze', title = (t.test ? 'Test · ' : '') + g + ' trophy: ' + (t.name || '');
    U.toast(title, null, 7000);
    if (nset.sound) chime(t.type === 'platinum');
    if (nset.desktop && window.Notification && Notification.permission === 'granted' && document.hidden) {
      try { new Notification(title, { body: t.detail || '', icon: /^https:\/\//.test(t.icon || '') ? t.icon : 'assets/icons/icon-192.png', tag: 'vi-trophy-' + t.id }); } catch (e) {}
    }
  }

  /* ---------- event stream ---------- */
  if (window.EventSource) {
    var es = new EventSource('api/events');
    es.addEventListener('sync', function (e) {
      var d = {}; try { d = JSON.parse(e.data); } catch (err) {}
      if (App.Backup && d.by && d.by === App.Backup.client) return;   // our own save
      if ((d.profile || 'main') !== (App.Profiles ? App.Profiles.active() : 'main')) return;   // another profile
      pull();
    });
    es.addEventListener('trophy', function (e) { try { trophy(JSON.parse(e.data)); } catch (err) {} });
    es.addEventListener('hotkey', function (e) { try { if (App.Hotkeys) App.Hotkeys.run(JSON.parse(e.data)); } catch (err) { console.error(err); } });
  }

  /* ---------- settings in Data & map tools ---------- */
  var cs = $('#notifySound'), cd = $('#notifyDesktop');
  function saveN() { U.lsSet(LS_N, nset); }
  if (cs) { cs.checked = nset.sound; cs.onchange = function () { nset.sound = cs.checked; saveN(); if (cs.checked) chime(false); }; }
  if (cd) {
    cd.checked = nset.desktop && window.Notification && Notification.permission === 'granted';
    if (!window.Notification) { cd.disabled = true; cd.parentNode.title = 'This browser has no desktop notifications'; }
    cd.onchange = function () {
      if (!cd.checked) { nset.desktop = false; saveN(); return; }
      Notification.requestPermission().then(function (p) {
        nset.desktop = p === 'granted'; cd.checked = nset.desktop; saveN();
        U.toast(nset.desktop ? 'Desktop notifications on (shown when this tab is in the background)' : 'Notifications are blocked in the browser settings');
      });
    };
  }

  /* ---------- open on your phone ---------- */
  var dlg = document.createElement('dialog');
  dlg.className = 'editor qr-dlg';
  document.body.appendChild(dlg);
  dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
  var pb = $('#phoneBtn');
  if (pb) pb.onclick = function () {
    fetch('api/lan', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (info) {
      var urls = info && info.urls || [];
      dlg.innerHTML = '<div class="keys-in"><h2>Open on your phone</h2>' +
        (urls.length ? '<p class="muted small">Your phone must be on the same Wi-Fi as this PC. Scan the code with the camera app – it opens the <b>Play</b> view.</p>' +
          urls.map(function (u) {
            var full = u + '#play', svg = '';
            try { svg = App.QR.svg(full, 5); } catch (e) { svg = '<p class="form-error">' + U.esc(e.message) + '</p>'; }
            return '<figure class="qr-fig">' + svg + '<figcaption><code>' + U.esc(full) + '</code></figcaption></figure>';
          }).join('') +
          (urls.length > 1 ? '<p class="muted small">Several network adapters were found – use the one that starts like your Wi-Fi router (often 192.168.…).</p>' : '')
        : '<p>The server only answers this PC right now.</p>' +
          '<p class="muted small">To allow your phone: add the line <code>TRACKER_LAN=1</code> to the <code>.env</code> file in the map folder and start the tracker again ' +
          '(or run <code>node scripts/serve.mjs --lan</code>). Then open this dialog again. Windows may ask whether Node.js may use the network – allow it for private networks.</p>') +
        '<div class="keys-btns"><button class="ob-btn" data-close>Close</button></div></div>';
      dlg.showModal();
    }).catch(function () { U.toast('Start the tracker with scripts/serve.mjs to use this'); });
  };
})();
