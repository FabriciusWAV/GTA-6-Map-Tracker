/* ==========================================================================
   PROFILES – separate progress for another playthrough (or another player)
   Loaded right after util.js, before anything reads progress.
   Each profile has its own: progress, current task, activity log, session,
   route. Shared by all profiles: your markers, notes, screenshots, filters,
   overlays and the PlayStation link (PSN trophies belong to the account).
   Switching stashes the live keys under gta6tracker.p.<id>.<key>, loads the
   other profile's and reloads the page. Server backups are kept per profile
   (data/backups/profiles/<id>; the first profile stays in data/backups).
   ========================================================================== */
App.Profiles = (function () {
  var U = App.util, REG = 'gta6tracker.profiles.v1';
  var KEYS = ['gta6tracker.progress.v1', 'gta6tracker.focus.v1', 'gta6tracker.activity.v1', 'gta6tracker.session.v1', 'gta6tracker.route.v1'];
  var reg = U.lsGet(REG, null);
  if (!reg || !Array.isArray(reg.list) || !reg.list.length) reg = { active: 'main', list: [{ id: 'main', name: 'Main' }] };
  if (!reg.list.some(function (p) { return p.id === reg.active; })) reg.active = reg.list[0].id;

  function raw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function stashKey(id, k) { return 'gta6tracker.p.' + id + '.' + k.replace(/^gta6tracker\./, ''); }
  function saveReg() { U.lsSet(REG, reg); }
  function byId(id) { return reg.list.filter(function (p) { return p.id === id; })[0]; }
  function slug(name) {
    var base = U.slug(name).replace(/^-+|-+$/g, '').slice(0, 24) || 'profile', id = base, n = 1;
    while (byId(id) || id === 'main') id = base + '-' + (++n);
    return id;
  }

  function switchTo(id) {
    if (id === reg.active || !byId(id)) return;
    KEYS.forEach(function (k) { put(stashKey(reg.active, k), raw(k)); put(k, raw(stashKey(id, k))); });
    reg.active = id; saveReg();
    try { sessionStorage.removeItem('gta6tracker.restored'); } catch (e) {}
    location.hash = '#map';
    location.reload();
  }

  /* another tab switched profile: this tab's progress keys now belong to the other profile, so reload */
  window.addEventListener('storage', function (e) {
    if (e.key !== REG) return;
    var n = U.lsGet(REG, null);
    if (n && n.active !== reg.active) location.reload(); else if (n) reg = n;
  });

  return {
    active: function () { return reg.active; },
    activeName: function () { return (byId(reg.active) || {}).name || reg.active; },
    list: function () { return reg.list.slice(); },
    many: function () { return reg.list.length > 1; },
    /* query string for the server backup API */
    qs: function () { return reg.active === 'main' ? '' : '?profile=' + encodeURIComponent(reg.active); },
    create: function (name) {
      name = String(name || '').trim().slice(0, 40); if (!name) return null;
      var p = { id: slug(name), name: name }; reg.list.push(p); saveReg(); return p;
    },
    rename: function (id, name) { var p = byId(id); name = String(name || '').trim().slice(0, 40); if (p && name) { p.name = name; saveReg(); } },
    remove: function (id) {
      if (id === reg.active || reg.list.length < 2) return false;
      KEYS.forEach(function (k) { put(stashKey(id, k), null); });
      reg.list = reg.list.filter(function (p) { return p.id !== id; }); saveReg(); return true;
    },
    switchTo: function (id) {
      /* save this profile's backup first, then switch */
      if (App.Backup && App.Backup.saveNow) App.Backup.saveNow().then(function () { switchTo(id); }, function () { switchTo(id); });
      else switchTo(id);
    }
  };
})();
