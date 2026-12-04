/* ==========================================================================
   GLOBAL HOTKEYS – act on the current task while the game has focus
   "Start VI Map Tracker.exe" registers F9 / F10 for the whole PC and calls
   POST /api/hotkey?action=found|undo on the local server, which passes it to
   the open tracker tabs as an SSE "hotkey" event (js/sync.js hands it here).
   A Stream Deck or any tool on this PC can send the same request.
     found      mark the current task done (the marker you are looking at, the
                pinned marker or the nearest unfound of the pinned type, a
                mission or a checklist entry)
     foundnext  found, then fly to the nearest one left of that type
     next       fly to the nearest one left of the current type (like J)
     undo       undo the last found / not-found change
     route      start a route through the current type, or stop the route
     hide       hide / show found markers (like H)
     areas      area completion % on the map (like A)
     task       &sub=<type id>: make that type the current task and show it
     target     fly to the next target (next route stop, pinned marker or
                nearest one left of the current task)
     page-map | page-dashboard | page-checklist | page-platinum |
     page-missing | page-overlay | page-play   switch page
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
    if (!f) return 'No current task – pin one first';
    var subId = f.kind === 'sub' ? f.id : f.kind === 'req' ? (reqById(f.id) || {}).sub : null;
    if (subId) {
      /* the marker open in the panel wins, so "next" then "found" ticks off what you see */
      var selId = App.UI && App.UI.selected && App.UI.selected(), sel = selId && D.get(selId);
      var it = sel && sel.subcategory === subId && !S.isFound(sel.id) ? sel : f.kind === 'sub' && f.itemId && D.get(f.itemId);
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

  function curSub() {
    var selId = App.UI.selected && App.UI.selected(), sel = selId && D.get(selId);
    if (sel) return sel.subcategory;
    var f = F.get(); if (!f) return null;
    return f.kind === 'sub' ? f.id : f.kind === 'req' ? (reqById(f.id) || {}).sub : null;
  }
  function toMap() { if (App.UI.view() !== 'map') location.hash = '#map'; }
  function next() {
    if (!curSub()) return 'No current task – pin one first';
    toMap(); setTimeout(function () { App.UI.next(); }, App.UI.view() === 'map' ? 0 : 120); return null;
  }
  function foundNext() { var m = found(); if (m) return m; setTimeout(next, 60); return null; }
  function route() {
    var R = App.Route; if (!R) return null;
    if (R.active()) { R.clear(); return 'Route stopped'; }
    var sub = curSub(); if (!sub) return 'No current task – pin one first';
    toMap(); setTimeout(function () { R.start(sub); }, 120); return null;
  }
  function hide() { toMap(); var on = App.UI.status() === 'todo'; App.UI.setStatus(on ? 'all' : 'todo'); return on ? 'Showing found markers' : 'Hiding found markers'; }
  function task(ev) {
    var s = ev && D.sub(ev.sub); if (!s) return 'Unknown type';
    F.set({ kind: 'sub', id: s.id, itemId: '' });
    if (App.UI.frameSub) App.UI.frameSub(s.id);
    return 'Current task: ' + s.name;
  }
  function goTarget() {
    var t = App.Guide && App.Guide.keyTarget && App.Guide.keyTarget();
    if (!t) return 'No target – pin a task or start a route';
    App.UI.reveal(t.id); return null;
  }
  function areas() { if (!App.AreaView || !App.AreaView.togglePct) return null; toMap(); App.AreaView.togglePct(); return null; }
  var ACT = {
    found: found, foundnext: foundNext, next: next, undo: undo, route: route, hide: hide, areas: areas, task: task, target: goTarget
  };

  function run(ev) {
    if (!ev || !ev.action) return;
    /* several tabs open: only one acts. The visible tab gets a head start. */
    setTimeout(function () {
      var key = 'gta6tracker.lastHotkey', id = String(ev.id || '');
      try { if (localStorage.getItem(key) === id) return; localStorage.setItem(key, id); } catch (e) {}
      var msg;
      var a = String(ev.action);
      if (ACT[a]) msg = ACT[a](ev);
      else if (/^page-[a-z]+$/.test(a)) { location.hash = '#' + a.slice(5); return; }
      else return;
      if (msg) U.toast(msg);
    }, document.hidden ? 250 : 0);
  }

  return { run: run, found: found, undo: undo, actions: ACT };
})();
