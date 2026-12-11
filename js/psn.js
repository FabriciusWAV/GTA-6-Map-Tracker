/* ==========================================================================
   PLAYSTATION TROPHY SYNC (browser side)
   scripts/psn.mjs reads your PSN trophy list; this file matches it to the
   55 trophies in data/trophies.js by name and marks earned ones as done
   everywhere (Platinum page, dashboard, top bar, OBS overlay).
   - PSN only ever ADDS unlocks; your own ticks are never removed.
   - Names that don't match can be paired by hand on the Platinum page
     (stored in gta6tracker.psnMap.v1, included in the auto-backup).
   ========================================================================== */
App.PSN = (function () {
  var U = App.util, D = App.Data;
  var LS_CACHE = 'gta6tracker.psn.v1', LS_MAP = 'gta6tracker.psnMap.v1';
  var st = U.lsGet(LS_CACHE, null), reachable = null, subs = new Set(), byLocal = {}, byReq = {}, inGame = null, busy = false;
  /* hosted version: the psn Edge Function (supabase/functions/psn) instead of the local server */
  var CLOUD = !!(App.Cloud && App.Cloud.on);
  if (location.protocol.indexOf('http') !== 0 || (window.GTA_HOSTED && !CLOUD)) reachable = false;
  var OFFLINE = CLOUD ? 'PlayStation sync is not reachable right now – try again in a minute' : 'PSN needs the tracker server (node scripts/serve.mjs)';
  function call(action, body) {
    if (CLOUD) return App.Cloud.fn('psn', Object.assign({ action: action }, body || {}));
    var path = 'api/psn/' + action;
    var opt = action === 'status' ? { cache: 'no-store' } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) };
    return fetch(path, opt).then(function (r) { if (!r.ok) throw 0; return r.json(); });
  }

  function norm(s) { return String(s || '').toLowerCase().replace(/[’‘`´]/g, "'").replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ''); }
  function manual() { var m = U.lsGet(LS_MAP, {}); return m && typeof m === 'object' ? m : {}; }

  /* local trophy id -> PSN trophy */
  function rebuild() {
    byLocal = {}; byReq = {}; inGame = null;
    var list = (st && st.trophies) || []; if (!list.length) return;
    var map = manual(), used = {}, byName = {};
    list.forEach(function (p) { byName[norm(p.name)] = p; });
    var locals = D.trophies();
    locals.forEach(function (t) {                       // hand-picked pairs first
      var m = map[t.id]; if (m == null) return;
      var p = list.filter(function (x) { return x.id === +m; })[0];
      if (p) { byLocal[t.id] = p; used[p.id] = 1; } else if (+m === -1) byLocal[t.id] = null;
    });
    locals.forEach(function (t) {
      if (t.id in byLocal) return;
      var p = byName[norm(t.name)];
      if (!p && (t.requirement || {}).type === 'allTrophies') p = list.filter(function (x) { return x.type === 'platinum'; })[0];
      if (p && !used[p.id]) { byLocal[t.id] = p; used[p.id] = 1; }
    });
    /* trophy progress = the game's own counter for a 100% line (e.g. Cunning Stunts 24/250 -> Stunts 24).
       An earned trophy without a progress value means at least its goal was reached. */
    locals.forEach(function (t) {
      var p = byLocal[t.id], r = t.requirement || {}; if (!p) return;
      if (r.type === 'completion') { inGame = p.earned ? 100 : p.progress; return; }
      if (r.type !== 'goal' || !r.id) return;
      var v = p.progress != null ? +p.progress : null;
      if (p.earned) v = Math.max(v || 0, r.count || 0);
      if (v != null && !(byReq[r.id] >= v)) byReq[r.id] = v;
    });
  }
  function emit() { rebuild(); subs.forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); }

  function set(s) {
    st = s; if (s) U.lsSet(LS_CACHE, { configured: s.configured, ok: s.ok, error: s.error, syncedAt: s.syncedAt, title: s.title, trophies: s.trophies });
    emit();
  }
  function fetchStatus() {
    if (reachable === false && (location.protocol.indexOf('http') !== 0 || (window.GTA_HOSTED && !CLOUD))) return;
    if (CLOUD && !App.Cloud.signedIn()) return;
    call('status')
      .then(function (s) { reachable = true; set(s); if (s.syncing) setTimeout(fetchStatus, 2000); })
      .catch(function () { reachable = false; emit(); });
  }
  function sync() {
    if (busy) return; busy = true; emit();
    call('sync')
      .then(function (s) {
        reachable = true; busy = false; set(s);
        U.toast(s.error ? 'PSN: ' + s.error : 'PSN synced – ' + earnedCount() + ' trophies earned');
      })
      .catch(function () { reachable = false; busy = false; emit(); U.toast(OFFLINE); });
  }
  function connect(value) {
    if (busy) return; busy = true; emit();
    call('connect', { npsso: value }).then(function (s) {
      reachable = true; busy = false; set(s);
      U.toast(s.error ? 'PSN: ' + s.error : 'PlayStation connected' + (s.title ? ' – ' + earnedCount() + ' trophies earned' : ''));
    }).catch(function () { reachable = false; busy = false; emit(); U.toast(OFFLINE); });
  }
  function disconnect() {
    if (!confirm('Disconnect PlayStation? The saved login is deleted' + (CLOUD ? '' : ' from this computer') + '. Trophies already ticked by hand stay ticked.')) return;
    call('disconnect').then(function (s) { set(s); U.toast('PlayStation disconnected'); }).catch(function () {});
  }
  function earnedCount() { return ((st && st.trophies) || []).filter(function (p) { return p.earned; }).length; }

  /* every view asks D.trophyProgress -> PSN unlocks count as done */
  var orig = D.trophyProgress;
  D.trophyProgress = function (t, depth) {
    var p = orig.call(D, t, depth), x = byLocal[t.id];
    if (!x) return p;
    p = Object.assign({}, p, { psnId: x.id });
    if (x.earned) { p.done = true; p.cur = p.max; p.psn = true; p.psnAt = x.earnedAt; }
    else if (x.progress != null && x.target && x.target === p.max && x.progress > p.cur) p.cur = x.progress;
    return p;
  };

  /* ---------- Platinum page card ---------- */
  function ago(ts) { return ts ? U.timeAgo(ts) : 'never'; }
  function steps() {
    return '<ol class="psn-steps">' +
      '<li>Sign in at <a href="https://www.playstation.com" target="_blank" rel="noopener noreferrer">playstation.com</a> in your normal browser.</li>' +
      '<li>In the same browser open <a href="https://ca.account.sony.com/api/v1/ssocookie" target="_blank" rel="noopener noreferrer">ca.account.sony.com/api/v1/ssocookie</a> and copy the 64-character <code>npsso</code> value.</li>' +
      '<li>Paste it below and click <b>Connect</b>. Trophies are then checked every 5 minutes.</li></ol>' +
      '<form class="psn-form" data-psn-form><input type="password" name="npsso" autocomplete="off" spellcheck="false" placeholder="Paste your NPSSO token (64 characters)" aria-label="NPSSO token">' +
      '<button class="ob-btn primary sm"' + (busy ? ' disabled' : '') + '>' + (busy ? 'Connecting…' : 'Connect') + '</button></form>' +
      '<p class="psn-fine">The token works like a password for your PlayStation account. ' + (CLOUD ? 'It is used once to sign in to PlayStation and then thrown away – only the login it creates is kept, encrypted, in a part of your account the page itself can never read. You can disconnect at any time.' : 'It is saved only on this computer (in the <code>.env</code> file) and never shown again.') + ' ' +
      'This uses the unofficial API of the PlayStation app (read-only, your own trophies), which Sony does not officially support.</p>';
  }
  function cardHtml() {
    var head = '<div class="psn-head"><span class="psn-logo" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M9.5 4.2v15.2l3.4 1.1V7.8c0-.6.3-1 .7-.8.6.2.7.8.7 1.4v5.1c2.1 1 3.8 0 3.8-2.7 0-2.8-1-4-3.9-5-1.1-.4-3.2-1-4.7-1.6Zm4.1 14.1 5.5-2c.6-.2.7-.5.2-.7-.5-.2-1.4-.1-2 .1l-3.7 1.3v-2.1l.2-.1s1.1-.4 2.6-.5c1.5-.2 3.3 0 4.7.6 1.6.5 1.8 1.2 1.4 1.8-.4.5-1.5.9-1.5.9l-7.4 2.7v-2Zm-10.2-.2c-1.7-.5-2-1.5-1.2-2.1.7-.5 1.9-.9 1.9-.9l5-1.8v2l-3.6 1.3c-.6.2-.7.5-.2.7.5.2 1.4.1 2-.1l1.8-.7v1.9l-.4.1c-1.8.3-3.7.2-5.3-.4Z"/></svg></span>' +
      '<div class="psn-t"><b>PlayStation trophy sync</b> <span class="psn-beta" title="Uses an unofficial PlayStation interface – it may stop working">beta</span>';
    if (reachable === false) return '<div class="psn-card off">' + head + '<small>' + (CLOUD ? 'Not reachable right now – it tries again by itself.' : 'Needs the tracker server – start it with <code>node scripts/serve.mjs</code>.') + '</small></div></div></div>';
    if (CLOUD && !App.Cloud.signedIn()) return '<div class="psn-card setup">' + head + '<small>Sign in to tick off your PlayStation trophies automatically.</small> <button type="button" class="psn-link" data-psn-signin>Sign in or create an account</button></div></div></div>';
    if (!st) return '<div class="psn-card">' + head + '<small>Checking…</small></div></div></div>';
    if (!st.configured) return '<div class="psn-card setup">' + head + '<small>Not connected. Unlocked trophies can be ticked off automatically from your PSN account.</small>' +
      (st.error ? '<small class="psn-err">' + U.esc(st.error) + '</small>' : '') + '</div>' +
      '<button class="ob-btn ghost sm" data-psn-sync>Check again</button></div>' + steps() + '</div>';
    var btn = '<button class="ob-btn sm" data-psn-sync' + (busy || st.syncing ? ' disabled' : '') + '>' + (busy || st.syncing ? 'Syncing…' : 'Sync now') + '</button>';
    if (st.error && !st.title) return '<div class="psn-card bad">' + head + '<small class="psn-err">' + U.esc(st.error) + '</small></div>' + btn + '</div>' +
      (/NPSSO|login failed/.test(st.error) ? steps() : '') + '</div>';
    if (!st.title) return '<div class="psn-card">' + head + '<small>Connected · ' + U.esc(st.error || 'GTA VI not found') + '</small></div>' + btn + '</div></div>';
    var locals = D.trophies(), matched = locals.filter(function (t) { return byLocal[t.id]; });
    var miss = locals.filter(function (t) { return !byLocal[t.id]; });
    var taken = {}; matched.forEach(function (t) { taken[byLocal[t.id].id] = 1; });
    var free = st.trophies.filter(function (p) { return !taken[p.id]; });
    return '<div class="psn-card ok">' + head +
      '<small><span class="psn-dot"></span>Connected · ' + U.esc(st.title.name) + (st.title.platform ? ' (' + U.esc(st.title.platform) + ')' : '') +
      ' · <b>' + earnedCount() + ' / ' + st.trophies.length + '</b> earned on PSN · synced ' + ago(st.syncedAt) + '</small>' +
      (st.error ? '<small class="psn-err">Last check failed: ' + U.esc(st.error) + '</small>' : '') + '</div>' + btn +
      '<button class="ob-link psn-dc" data-psn-disconnect>Disconnect</button></div>' +
      (miss.length ? '<details class="psn-match"><summary>' + miss.length + ' of ' + locals.length + ' trophies could not be matched by name – pair them by hand</summary><ul>' +
        miss.map(function (t) {
          return '<li><span class="medal m-' + U.esc(t.grade || 'bronze') + '"></span><b>' + U.esc(t.name) + '</b><select data-psn-map="' + U.esc(t.id) + '"><option value="">— pick the PSN trophy —</option>' +
            '<option value="-1">Not on PSN (ignore)</option>' + free.map(function (p) {
              return '<option value="' + p.id + '">' + U.esc(p.name || '(hidden)') + ' · ' + U.esc(p.type) + '</option>'; }).join('') + '</select></li>';
        }).join('') + '</ul>' +
        (Object.keys(manual()).length ? '<button class="ob-link" data-psn-reset>Reset hand-picked pairs</button>' : '') + '</details>'
        : '<p class="psn-fine">All ' + locals.length + ' trophies matched.' + (Object.keys(manual()).length ? ' <button class="ob-link" data-psn-reset>Reset hand-picked pairs</button>' : '') + '</p>') +
      '</div>';
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-psn-sync]')) { e.preventDefault(); sync(); }
    if (e.target.closest('[data-psn-signin]')) { e.preventDefault(); App.Cloud.signIn('up'); }
    if (e.target.closest('[data-psn-reset]')) { e.preventDefault(); U.lsSet(LS_MAP, {}); emit(); }
    if (e.target.closest('[data-psn-disconnect]')) { e.preventDefault(); disconnect(); }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target.closest('[data-psn-form]'); if (!f) return;
    e.preventDefault();
    var v = f.npsso.value.trim(); f.npsso.value = '';
    if (v) connect(v);
  });
  document.addEventListener('change', function (e) {
    var s = e.target.closest('[data-psn-map]'); if (!s || !s.value) return;
    var m = manual(); m[s.dataset.psnMap] = +s.value; U.lsSet(LS_MAP, m); emit();
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) fetchStatus(); });
  setInterval(function () { if (!document.hidden) fetchStatus(); }, CLOUD ? 150000 : 60000);

  rebuild();
  setTimeout(fetchStatus, 0);
  return {
    status: function () { return st; }, sync: sync, cardHtml: cardHtml, refresh: fetchStatus,
    earned: function (localId) { var x = byLocal[localId]; return !!(x && x.earned); },
    /* the game's count for a 100% requirement (or null), and the in-game 100% % from A Long Road */
    reqValue: function (reqId) { return byReq[reqId] != null ? byReq[reqId] : null; },
    inGamePct: function () { return inGame; },
    subscribe: function (f) { subs.add(f); return function () { subs.delete(f); }; }
  };
})();
