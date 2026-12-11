/* ==========================================================================
   AUTOMATIC BACKUP (needs scripts/serve.mjs)
   - Every change is saved to the server 1.5 s later: data/backups/latest.json
     plus one snapshot per day (30 days kept).
   - Opening the map with EMPTY progress (cleared browser data, new browser)
     restores the latest backup automatically.
   - Data & map tools ▸ Backup lists daily snapshots to restore by hand.
   Backed up: progress (found, trophies, counters), your own markers, your
   screenshot notes, quick-mode and filter settings. Uploaded image FILES are
   copied to data/backups/images by App.Images (js/gallery.js).
   ========================================================================== */
(function () {
  var U = App.util, S = App.Store, D = App.Data;
  if (location.protocol.indexOf('http') !== 0 || window.GTA_HOSTED) return;
  var KEYS = { progress: 'gta6tracker.progress.v1', focus: 'gta6tracker.focus.v1', userMarkers: 'gta6tracker.userMarkers.v1', images: 'gta6tracker.images.v1',
    quick: 'gta6tracker.quick.v1', filters: 'gta6tracker.filters.v1', notes: 'gta6tracker.notes.v1', activity: 'gta6tracker.activity.v1', missing: 'gta6tracker.missing.v1', clFilter: 'gta6tracker.clFilter.v1', notify: 'gta6tracker.notify.v1', play: 'gta6tracker.play.v1', presets: 'gta6tracker.presets.v1', goal: 'gta6tracker.goal.v1', here: 'gta6tracker.here.v1',
    overlays: 'gta6tracker.overlays.v1', psnMap: 'gta6tracker.psnMap.v1', overlayMaker: 'gta6tracker.overlayMaker.v1' };
  var timer = null, available = true, lastSaved = null;
  /* each open tab has an id, so live sync (js/sync.js) can ignore its own saves */
  var CLIENT = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  function PQ() { return App.Profiles ? App.Profiles.qs() : ''; }       // ?profile=… (js/profiles.js)
  var $ = function (s) { return document.querySelector(s); };

  function raw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function collect() {
    var o = { version: 1, app: window.GTA_APP_VERSION, savedAt: Date.now() };
    Object.keys(KEYS).forEach(function (k) { var v = raw(KEYS[k]); if (v) { try { o[k] = JSON.parse(v); } catch (e) {} } });
    if (!o.progress) o.progress = { version: 1, found: {}, trophies: {}, counters: {} };
    return o;
  }
  function isEmpty(p) {
    return !p || (!Object.keys(p.found || {}).length && !Object.keys(p.trophies || {}).length && !Object.keys(p.counters || {}).length);
  }
  function apply(b) {
    Object.keys(KEYS).forEach(function (k) { if (b[k] != null) U.lsSet(KEYS[k], b[k]); });
  }
  /* status text in Data & map tools + the dot in the header: ok (green) · busy (amber) · off / down (red) */
  var lastState = 'ok';
  function status(t, state) {
    state = state || 'ok';
    if (state === 'down' && lastState !== 'down') U.toast('Backup server not reachable – your progress is still saved in this browser', null, 6000);
    else if (lastState === 'down' && state === 'ok') U.toast('Backup server is back – progress saved');
    if (state !== 'busy') lastState = state;
    var el = $('#backupStatus'); if (el) el.textContent = t;
    var d = $('#bkDot'); if (d) { d.dataset.state = state || 'ok'; d.title = t + ' – click for backup options'; }
  }
  function when(ts) { return new Date(ts).toLocaleString([], { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }

  function save() {
    if (!available) return Promise.resolve();
    var d = $('#bkDot'); if (d) d.dataset.state = 'busy';
    return fetch('api/backup' + PQ(), { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Client-Id': CLIENT }, body: JSON.stringify(collect()) })
      .then(function (r) {
        if (r.status === 404 || r.status === 405) { available = false; status('Auto-backup off – start scripts/serve.mjs', 'off'); return; }
        if (!r.ok) { status('Auto-backup failed (' + r.status + ') – your progress is still saved in this browser', 'down'); return; }
        if (r.ok) { lastSaved = Date.now(); status('Auto-backup: saved ' + when(lastSaved)); return r.json(); }
      })
      .then(function (j) { if (j && j.progress && S.mergeIn(j.progress)) U.toast('Progress synced from another browser'); })
      .catch(function () { status('Auto-backup: server not reachable – your progress is still saved in this browser', 'down'); });
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(save, 1000); }
  App.Backup = { schedule: schedule, client: CLIENT, saveNow: function () { clearTimeout(timer); return save(); } };

  /* ---- startup: restore if this browser has nothing ---- */
  var local = null; try { local = JSON.parse(raw(KEYS.progress)); } catch (e) {}
  fetch('api/backup' + PQ(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (b) {
    if (b && b.progress && isEmpty(local) && !isEmpty(b.progress)) {
      try { if (sessionStorage.getItem('gta6tracker.restored')) return; sessionStorage.setItem('gta6tracker.restored', '1'); } catch (e) {}
      apply(b);
      U.toast('Progress restored from backup (' + when(b.savedAt) + ')');
      setTimeout(function () { location.reload(); }, 900);
      return;
    }
    status(b ? 'Auto-backup: last saved ' + when(b.savedAt) : 'Auto-backup on – first backup after your next change');
    /* this browser may be behind (another browser, or the map opened on another port): merge, never overwrite */
    if (b && b.progress && S.mergeIn(b.progress)) U.toast('Progress synced from the backup');
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) return;
      fetch('api/backup' + PQ(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (x) { if (x && x.progress && S.mergeIn(x.progress)) U.toast('Progress synced from another browser'); }).catch(function () {});
    });
    S.subscribe(schedule); D.subscribe(schedule);
    if (App.Images) App.Images.subscribe(schedule);
    if (App.Focus) App.Focus.subscribe(schedule);
    if (!isEmpty(local)) schedule();
  }).catch(function () { available = false; status('Auto-backup off – start scripts/serve.mjs', 'off'); });
  /* the dot opens Data & map tools at the backup buttons */
  var dot = $('#bkDot');
  if (dot) dot.onclick = function () {
    if (App.Settings) App.Settings.open('backup');
  };

  /* ---- manual restore from a daily snapshot ---- */
  var btn = $('#backupRestore');
  if (btn) btn.onclick = function () {
    fetch('api/backup/list' + PQ(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (list) {
      if (!list.length) { U.toast('No server backups yet'); return; }
      var pick = prompt('Restore which backup? Type a number:\n\n' + list.slice(0, 15).map(function (f, i) {
        return (i + 1) + ') ' + f.file.replace('progress-', '').replace('.json', '') + '  (' + Math.round(f.size / 1024) + ' KB)';
      }).join('\n'));
      var f = list[(parseInt(pick, 10) || 0) - 1]; if (!f) return;
      fetch(f.url, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (b) {
        if (!confirm('Replace your current progress with the backup from ' + when(b.savedAt) + '? Your current state is backed up first.')) return;
        clearTimeout(timer); save();
        setTimeout(function () { apply(b); location.reload(); }, 600);
      });
    });
  };
})();
