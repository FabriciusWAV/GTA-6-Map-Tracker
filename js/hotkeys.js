/* ==========================================================================
   GLOBAL HOTKEYS – act on the current task while the game has focus
   "Start VI Map Tracker.exe" registers F9 / F10 for the whole PC and calls
   POST /api/hotkey?action=found|undo on the local server, which passes it to
   the open tracker tabs as an SSE "hotkey" event (js/sync.js hands it here).
   A Stream Deck or any tool on this PC can send the same request.
     found  mark the current task done (the pinned marker – or the nearest
            unfound of the pinned type – a mission or a checklist entry)
     undo   undo the last found/not-found change
   ========================================================================== */
App.Hotkeys = (function () {
  var U = App.util, D = App.Data, S = App.Store, F = App.Focus;

  function reqById(id) {
    var r = null; D.completion().groups.forEach(function (g) { g.items.forEach(function (x) { if (x.id === id) r = x; }); });
    return r;
  }
  function nearestUnfound(subId) {
    var L = App.Map.leaflet && App.Map.leaflet(), from = L ? App.Map.fromLL(L.getCenter()) : null, best = null, bd = Infinity;
    D.items().forEach(function (i) {
      if (i.subcategory !== subId || S.isFound(i.id)) return;
      var d = from ? Math.hypot(i.world.x - from.x, i.world.y - from.y) : 0;
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }

  /* returns a short message for the toast */
  function found() {
    var f = F.get();
    if (!f) return 'No current task – pin one with 📌 first';
    var subId = f.kind === 'sub' ? f.id : f.kind === 'req' ? (reqById(f.id) || {}).sub : null;
    if (subId) {
      var it = f.kind === 'sub' && f.itemId && D.get(f.itemId);
      if (!it || S.isFound(it.id)) it = nearestUnfound(subId);
      if (!it) return 'Every ' + ((D.sub(subId) || {}).name || 'marker') + ' is already ' + D.verb(subId).lower;
      S.setFound(it.id, true);
      return null;                                   // js/app.js shows "✓ Completed: …" with an Undo button
    }
    if (f.kind === 'mission' || f.kind === 'clitem') {
      var d = F.describe(f) || {};
      if (S.isFound(f.id)) return d.title + ' is already done';
      S.setFound(f.id, true);
      return '✓ ' + (d.title || 'Done');
    }
    return 'This task can’t be ticked off with a hotkey';
  }

  /* the activity log is shared by every tab, so any tab can undo the latest change */
  function undo() {
    var L = App.Activity ? App.Activity.list() : [], i;
    for (i = 0; i < L.length && L[i].undone; i++);
    if (i >= L.length) return 'Nothing to undo';
    App.Activity.undo(i); return null;
  }

  function run(ev) {
    if (!ev || !ev.action) return;
    /* several tabs open: only one acts. The visible tab gets a head start. */
    setTimeout(function () {
      var key = 'gta6tracker.lastHotkey', id = String(ev.id || '');
      try { if (localStorage.getItem(key) === id) return; localStorage.setItem(key, id); } catch (e) {}
      var msg;
      if (ev.action === 'found') msg = found();
      else if (ev.action === 'undo') msg = undo();
      else return;
      if (msg) U.toast(msg);
    }, document.hidden ? 250 : 0);
  }

  return { run: run, found: found, undo: undo };
})();
