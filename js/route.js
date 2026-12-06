/* ==========================================================================
   ROUTE PLANNER
   "Route to the nearest unfound" (marker panel / current task) plans a short
   path through the N nearest unfound markers of one type – or, from the Area
   box, through everything still needed in one area (several types at once):
     nearest-neighbour order from the start point, then 2-opt to remove
     crossings (open path, start fixed). Straight-line distances in metres –
     the game's roads are not known, so treat it as an order, not a GPS.
   Drawn on the map as a line with numbered stops; found stops tick off live.
   Saved in gta6tracker.route.v1 so it survives a reload.
   ========================================================================== */
App.Route = (function () {
  var U = App.util, D = App.Data, S = App.Store, M = App.Map;
  var LS = 'gta6tracker.route.v1', SIZES = [5, 10, 15, 20, 30];
  var st = U.lsGet(LS, null), layer = null, box = null, open = true;
  if (st && st.sub && !st.subs) st.subs = [st.sub];                    // routes saved before multi-type routes
  if (st && (!Array.isArray(st.subs) || !st.subs.length || !st.subs.every(function (s) { return D.sub(s); }) || !Array.isArray(st.stops))) st = null;
  function label() { return st.label || (st.subs.length === 1 ? D.sub(st.subs[0]).name : st.subs.length + ' types'); }
  /* what a route may visit: unfound markers of its types (and, for an area route, in that area and still needed) */
  function candidates(spec) {
    return D.items().filter(function (i) {
      if (!i.world || S.isFound(i.id) || spec.subs.indexOf(i.subcategory) < 0) return false;
      if (App.UI && App.UI.kindHidden && App.UI.kindHidden(i)) return false;           // e.g. knife flights switched off
      if (spec.area && (!App.AreaView || App.AreaView.areaOf(i) !== spec.area)) return false;
      if (spec.area && App.UI && App.UI.needed && !App.UI.needed(i)) return false;
      return true;
    });
  }

  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function fmt(m) { return m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(m < 10000 ? 1 : 0) + ' km'; }
  function save() { U.lsSet(LS, st); }

  /* ---------- planning ---------- */
  function plan(spec, from, n) {
    var cand = candidates(spec);
    cand.sort(function (a, b) { return dist(from, a.world) - dist(from, b.world); });
    return order(from, cand.slice(0, n)).map(function (i) { return i.id; });
  }
  /* nearest neighbour from `from`, then 2-opt; items need .world {x, y}. Pure – tests/route.test.mjs uses it. */
  function order(from, cand) {
    var order = [], pos = from, left = cand.slice();
    while (left.length) {                                   // nearest neighbour
      var bi = 0, bd = Infinity;
      left.forEach(function (it, i) { var d = dist(pos, it.world); if (d < bd) { bd = d; bi = i; } });
      var nx = left.splice(bi, 1)[0]; order.push(nx); pos = nx.world;
    }
    var pts = [from].concat(order.map(function (i) { return i.world; })), items = [null].concat(order), better = true, guard = 0;
    while (better && guard++ < 50) {                        // 2-opt on an open path (start fixed, end free)
      better = false;
      for (var i = 1; i < pts.length - 1; i++) {
        for (var k = i + 1; k < pts.length; k++) {
          var nextK = k + 1 < pts.length;
          var before = dist(pts[i - 1], pts[i]) + (nextK ? dist(pts[k], pts[k + 1]) : 0);
          var after = dist(pts[i - 1], pts[k]) + (nextK ? dist(pts[i], pts[k + 1]) : 0);
          if (after + 0.01 < before) {
            reverse(pts, i, k); reverse(items, i, k); better = true;
          }
        }
      }
    }
    return items.slice(1);
  }
  /* metres of the shortest open path through all items (each item tried as the start). Pure. */
  function pathLen(items) {
    var best = items.length ? Infinity : 0;
    items.forEach(function (s) {
      var o = order(s.world, items.filter(function (x) { return x !== s; })), L = 0, p = s.world;
      o.forEach(function (it) { L += dist(p, it.world); p = it.world; });
      if (L < best) best = L;
    });
    return best;
  }
  /* sets: [{ name, done, len }] → names to keep when `need` sets are enough:
     finished sets first, then the shortest of the rest. Pure. */
  function pickShortest(sets, need) {
    var done = sets.filter(function (s) { return s.done; }), rest = sets.filter(function (s) { return !s.done; });
    rest.sort(function (a, b) { return a.len - b.len; });
    return done.concat(rest.slice(0, Math.max(0, need - done.length))).map(function (s) { return s.name; });
  }
  function reverse(a, i, k) { while (i < k) { var t = a[i]; a[i] = a[k]; a[k] = t; i++; k--; } }

  /* start(subId | { subs: [...], label, area }, fromItemId, n, fromWorld) */
  function start(what, fromId, n, fromWorld) {
    var spec = typeof what === 'string' ? { subs: [what] } : what;
    var it = fromId && D.get(fromId);
    var from = it ? it.world : fromWorld && isFinite(fromWorld.x) ? { x: Math.round(fromWorld.x), y: Math.round(fromWorld.y) } : M.fromLL(M.leaflet().getCenter());
    n = n || (st && st.n) || (spec.subs.length > 1 ? 15 : 10);
    var stops = plan(spec, from, n);
    var name = spec.label || (spec.subs.length === 1 ? D.sub(spec.subs[0]).name : 'these types');
    if (!stops.length) { U.toast('Nothing left to find in ' + name); return; }
    st = { subs: spec.subs, label: spec.label || '', area: spec.area || '', n: n, start: { x: from.x, y: from.y }, stops: stops, at: Date.now() };
    open = true; save();
    if (App.UI) { spec.subs.forEach(function (s) { App.UI.showSub(s); }); if (App.UI.view() !== 'map') location.hash = '#map'; }
    draw(); render();
    setTimeout(function () {
      M.invalidate();
      M.frame([{ world: from }].concat(stops.map(D.get).filter(Boolean)));
    }, 40);
  }
  function replan() {
    if (!st) return;
    var found = st.stops.filter(function (id) { return S.isFound(id); });
    var last = found.length ? D.get(found[found.length - 1]) : null;   // continue from the last stop you ticked off
    var from = last ? last.world : st.start;
    var stops = plan(st, from, st.n);
    if (!stops.length) { U.toast('Nothing left to find in ' + label()); return; }
    st.start = { x: from.x, y: from.y }; st.stops = stops; st.at = Date.now(); save(); draw(); render();
    M.frame([{ world: from }].concat(stops.map(D.get).filter(Boolean)));
  }
  function clear() { st = null; save(); draw(); render(); }
  function next() {
    if (!st) return null;
    for (var i = 0; i < st.stops.length; i++) if (!S.isFound(st.stops[i]) && D.get(st.stops[i])) return st.stops[i];
    return null;
  }

  /* ---------- map drawing ---------- */
  function draw() {
    var map = M.leaflet(); if (!map) return;
    if (layer) { map.removeLayer(layer); layer = null; }
    if (!st) return;
    layer = L.layerGroup().addTo(map);
    var items = st.stops.map(D.get).filter(Boolean);
    var all = [st.start].concat(items.map(function (i) { return i.world; })).map(M.toLL);
    L.polyline(all, { color: '#d0577f', weight: 2, opacity: .35, dashArray: '4 6', interactive: false }).addTo(layer);
    /* remaining path: from the last found stop (or the start) through the unfound ones */
    var lastDone = -1; items.forEach(function (it, i) { if (S.isFound(it.id)) lastDone = i; });
    var rest = [lastDone >= 0 ? items[lastDone].world : st.start].concat(items.filter(function (it) { return !S.isFound(it.id); }).map(function (i) { return i.world; }));
    if (rest.length > 1) L.polyline(rest.map(M.toLL), { color: '#d0577f', weight: 3.5, opacity: .95, interactive: false, className: 'rt-line' }).addTo(layer);
    L.marker(M.toLL(st.start), { icon: L.divIcon({ className: 'rt-wrap', html: '<span class="rt-start">Start</span>', iconSize: [0, 0] }), interactive: false, keyboard: false }).addTo(layer);
    var nx = next();
    items.forEach(function (it, i) {
      var done = S.isFound(it.id);
      var m = L.marker(M.toLL(it.world), {
        icon: L.divIcon({ className: 'rt-wrap', html: '<span class="rt-n' + (done ? ' done' : '') + (it.id === nx ? ' next' : '') + '">' + (done ? '✓' : i + 1) + '</span>', iconSize: [18, 18], iconAnchor: [-4, 24] }),
        zIndexOffset: 2000, title: (i + 1) + '. ' + it.name, keyboard: false
      }).addTo(layer);
      m.on('click', function () { if (App.UI) App.UI.select(it.id, false); });
    });
  }

  /* ---------- route box on the map ---------- */
  function render() {
    if (!box) {
      box = document.createElement('div'); box.className = 'rt-box'; box.id = 'routeBox';
      document.querySelector('.map-wrap').appendChild(box);
      box.addEventListener('click', onClick);
      box.addEventListener('change', function (e) { if (e.target.id === 'rtN' && st) { st.n = +e.target.value; replan(); } });
    }
    if (!st) { box.hidden = true; box.innerHTML = ''; return; }
    var multi = st.subs.length > 1, sub = D.sub(st.subs[0]), items = st.stops.map(D.get).filter(Boolean);
    var done = items.filter(function (i) { return S.isFound(i.id); }).length, nx = next();
    var pos = st.start, total = 0, left = 0, legs = items.map(function (it) {
      var d = dist(pos, it.world); pos = it.world; total += d; return d;
    });
    var lastDone = -1; items.forEach(function (it, i) { if (S.isFound(it.id)) lastDone = i; });
    pos = lastDone >= 0 ? items[lastDone].world : st.start;
    items.forEach(function (it) { if (!S.isFound(it.id)) { left += dist(pos, it.world); pos = it.world; } });
    var complete = done === items.length;
    box.hidden = false;
    box.classList.toggle('min', !open);
    box.innerHTML =
      '<div class="rt-head">' + (multi ? '<span class="rt-multi" aria-hidden="true">' + st.subs.length + '</span>' : App.Icons.tile(App.Icons.look(sub), 'sm')) +
        '<div class="rt-t"><small>Route' + (multi ? ' · ' + st.subs.length + ' types' : '') + '</small><b>' + U.esc(label()) + '</b></div>' +
        '<span class="rt-cnt' + (complete ? ' ok' : '') + '">' + done + ' / ' + items.length + '</span>' +
        '<button class="rt-ic" data-rt="toggle" title="' + (open ? 'Collapse' : 'Expand') + '" aria-label="' + (open ? 'Collapse route' : 'Expand route') + '">' + (open ? '▾' : '▸') + '</button>' +
        '<button class="rt-ic" data-rt="clear" title="Clear route" aria-label="Clear route">✕</button></div>' +
      (open ? (complete
        ? '<p class="rt-done">Route complete ✓</p><div class="rt-acts"><button class="rt-b primary" data-rt="replan">Plan the next ' + st.n + '</button></div>'
        : '<div class="rt-sum">' + fmt(left) + ' left · ' + fmt(total) + ' total <span class="muted" title="Straight-line distance between the stops">(straight line)</span></div>' +
          '<ol class="rt-list">' + items.map(function (it, i) {
            var f = S.isFound(it.id);
            return '<li class="' + (f ? 'done' : '') + (it.id === nx ? ' next' : '') + '"><button data-rt-go="' + U.esc(it.id) + '"><span class="rt-i">' + (f ? '✓' : i + 1) + '</span>' +
              (multi ? App.Icons.tile(App.Icons.look(D.sub(it.subcategory), it), 'sm') : '') +
              '<span class="rt-nm">' + U.esc(it.name) + (it.approx ? ' <em title="Approximate position">≈</em>' : '') + '</span><small>' + fmt(legs[i]) + '</small></button></li>';
          }).join('') + '</ol>' +
          '<div class="rt-acts"><button class="rt-b primary" data-rt="next"' + (nx ? '' : ' disabled') + '>Go to next</button>' +
            '<button class="rt-b" data-rt="replan" title="Plan again from your last found stop">Re-plan</button>' +
            '<label class="rt-sz" title="How many stops">Stops <select id="rtN">' + SIZES.map(function (n) { return '<option' + (n === st.n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label></div>')
        : '');
  }
  function onClick(e) {
    var b = e.target.closest('[data-rt],[data-rt-go]'); if (!b) return;
    if (b.dataset.rtGo) { if (App.UI) App.UI.select(b.dataset.rtGo, true); return; }
    var a = b.dataset.rt;
    if (a === 'clear') clear();
    else if (a === 'toggle') { open = !open; render(); }
    else if (a === 'replan') replan();
    else if (a === 'next') { var id = next(); if (id && App.UI) App.UI.select(id, true); }
  }

  /* any [data-route-sub] button (marker panel, current task) starts a route */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-route-sub]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    start(b.dataset.routeSub, b.dataset.routeFrom || null);
  });

  var redrawT = null;
  function refresh() { clearTimeout(redrawT); redrawT = setTimeout(function () { draw(); render(); }, 30); }
  S.subscribe(function (ch) {
    if (!st) return;
    refresh();
    if (ch && ch.type === 'found' && st.stops.indexOf(ch.id) >= 0 && S.isFound(ch.id)) {
      var nx = next();
      if (!nx) U.toast('Route complete ✓ – ' + st.stops.length + ' ' + label());
    }
  });
  D.subscribe(refresh);
  /* wait for the map to exist (app.js runs M.init before us) */
  setTimeout(function () { draw(); render(); }, 0);

  return { start: start, clear: clear, replan: replan, next: next, order: order, pathLen: pathLen, pickShortest: pickShortest, fmt: fmt, active: function () { return st; } };
})();
