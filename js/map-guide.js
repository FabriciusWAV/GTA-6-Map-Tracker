/* ==========================================================================
   MAP GUIDE
   - Right-click (long-press on a phone) on the map: "I'm here – what's near?"
     drops a "you are here" pin and lists the nearest things you still need
     (every type, sorted by distance) with direction and distance.
   - Edge arrow: when the next route stop or the pinned marker of your current
     task is outside the visible map, an arrow at the edge points to it.
     Click it to fly there.
   ========================================================================== */
App.Guide = (function () {
  var U = App.util, D = App.Data, S = App.Store, M = App.Map;
  var LS = 'gta6tracker.here.v1', N = 12;
  var here = U.lsGet(LS, null), box = null, pin = null, arrow = null;

  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function fmtDist(m) { return m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(m < 10000 ? 1 : 0) + ' km'; }
  /* world y points north: 0° = north, clockwise */
  function bearing(a, b) { return (Math.atan2(b.x - a.x, b.y - a.y) * 180 / Math.PI + 360) % 360; }
  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 19 20 12 16 5 20Z" fill="currentColor"/></svg>';

  /* ---------- near me ---------- */
  function nearest(from, n) {
    var need = App.UI && App.UI.needed ? App.UI.needed : function (i) { return !S.isFound(i.id); };
    return D.items().filter(function (i) { return D.shown(i.subcategory) && D.tracked(i.subcategory) && need(i); })
      .map(function (i) { return { i: i, d: dist(from, i.world) }; })
      .sort(function (a, b) { return a.d - b.d; }).slice(0, n);
  }
  function drawPin() {
    var map = M.leaflet(); if (!map) return;
    if (pin) { map.removeLayer(pin); pin = null; }
    if (!here) return;
    pin = L.marker(M.toLL(here), { icon: L.divIcon({ className: 'here-wrap', html: '<span class="here-pin" title="You are here"></span>', iconSize: [18, 18] }),
                                   interactive: false, keyboard: false, zIndexOffset: -500 }).addTo(map);
  }
  function render() {
    if (!here) { if (box) box.hidden = true; return; }
    if (!box) {
      box = document.createElement('div'); box.className = 'near-box'; box.id = 'nearBox';
      (document.querySelector('#view-map') || document.body).appendChild(box);
      box.addEventListener('click', onClick);
    }
    var list = nearest(here, N);
    box.hidden = false;
    box.innerHTML = '<div class="near-head"><span class="here-pin sm"></span><b>Near you</b><small>' + list.length + ' closest you still need</small>' +
        '<button class="near-x" data-near="close" aria-label="Close" title="Close">×</button></div>' +
      (list.length ? '<ol>' + list.map(function (r) {
        var s = D.sub(r.i.subcategory);
        return '<li><button data-near-id="' + U.esc(r.i.id) + '">' + App.Icons.tile(App.Icons.look(s, r.i), 'sm') +
          '<div class="near-t"><b>' + U.esc(r.i.name) + '</b><small>' + U.esc(s.name) + '</small></div>' +
          '<em><i class="near-dir" style="transform:rotate(' + Math.round(bearing(here, r.i.world)) + 'deg)">' + ARROW + '</i>' + fmtDist(r.d) + '</em></button></li>';
      }).join('') + '</ol>' +
      '<div class="near-btns"><button class="ob-btn" data-near="route">Route through these</button><button class="ob-btn" data-near="move">Move pin…</button></div>'
      : '<p class="muted small">Nothing left nearby – everything visible is done</p>');
  }
  function onClick(e) {
    var b = e.target.closest('[data-near-id]');
    if (b) { App.UI.reveal(b.dataset.nearId); return; }
    var a = e.target.closest('[data-near]'); if (!a) return;
    if (a.dataset.near === 'close') setHere(null);
    else if (a.dataset.near === 'move') { M.setPick(function (c) { M.setPick(null); setHere(c); }); U.toast('Click on the map where you are'); }
    else if (a.dataset.near === 'route' && App.Route) {
      var subs = {}; nearest(here, N).forEach(function (r) { subs[r.i.subcategory] = 1; });
      App.Route.start({ subs: Object.keys(subs), label: 'Near you' }, null, N, here);
    }
  }
  function setHere(c) {
    here = c ? { x: Math.round(c.x), y: Math.round(c.y) } : null;
    if (here) U.lsSet(LS, here); else try { localStorage.removeItem(LS); } catch (e) {}
    drawPin(); render();
  }

  /* right-click menu on the map */
  function context(c) {
    var map = M.leaflet(); if (!map) return;
    var el = document.createElement('div'); el.className = 'ctx-menu';
    el.innerHTML = '<button data-c="here">I’m here – what’s near?</button><button data-c="copy">Copy coordinates <small>' + c.x + ', ' + c.y + '</small></button>';
    var pop = L.popup({ closeButton: false, className: 'ctx-pop', offset: [0, -2], autoPan: false }).setLatLng(M.toLL(c)).setContent(el).openOn(map);
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-c]'); if (!b) return;
      map.closePopup(pop);
      if (b.dataset.c === 'here') setHere(c); else U.copy(c.x + ', ' + c.y, 'Copied coordinates');
    });
  }

  /* ---------- edge arrow ---------- */
  function target() {
    var r = App.Route && App.Route.active && App.Route.active();
    if (r && r.stops && r.stops.length) {
      for (var k = 0; k < r.stops.length; k++) { var it = D.get(r.stops[k]); if (it && !S.isFound(it.id)) return { it: it, why: 'Next stop' }; }
    }
    var f = App.Focus && App.Focus.get();
    if (f && f.kind === 'sub' && f.itemId) { var p = D.get(f.itemId); if (p && !S.isFound(p.id)) return { it: p, why: 'Current task' }; }
    return null;
  }
  /* what to go for next, for the Stream Deck "Next target" key and the overlay:
     next route stop › pinned marker › nearest one left of the current task.
     Distance and direction from "I'm here", else from the marker you ticked off last. */
  function keyTarget() {
    var t = target(), r = App.Route && App.Route.active && App.Route.active(), f = App.Focus && App.Focus.get();
    if (!t && f && f.kind === 'sub') {
      var from0 = fromPoint(), best = null, bd = Infinity;
      D.items().forEach(function (i) {
        if (i.subcategory !== f.id || S.isFound(i.id) || (App.UI && App.UI.kindHidden && App.UI.kindHidden(i))) return;
        var d = from0 ? dist(from0, i.world) : 0; if (d < bd) { bd = d; best = i; }
      });
      if (best) t = { it: best, why: 'Nearest left' };
    }
    if (!t) return null;
    var from = fromPoint(), out = { id: t.it.id, name: t.it.name, sub: t.it.subcategory, why: t.why };
    if (t.why === 'Next stop' && r && !here) {                   // on a route: from the stop before it (or the route's start)
      var prev = null; r.stops.forEach(function (id) { if (S.isFound(id) && D.get(id)) prev = D.get(id).world; });
      from = prev || r.start || from;
    }
    if (from) { var m = dist(from, t.it.world); out.dist = Math.round(m); out.distText = fmtDist(m); out.bearing = Math.round(bearing(from, t.it.world)); out.from = here ? 'here' : t.why === 'Next stop' ? 'route' : 'last'; }
    if (App.AreaView && App.AreaView.areaOf) out.area = App.AreaView.areaOf(t.it) || '';
    if (t.why === 'Next stop' && r) { out.stop = r.stops.filter(function (id) { return S.isFound(id); }).length + 1; out.stops = r.stops.length; }
    return out;
  }
  function fromPoint() {
    if (here && isFinite(here.x)) return here;
    var rec = S.recent(1)[0], it = rec && D.get(rec[0]);
    return it ? it.world : null;
  }

  function placeArrow() {
    var map = M.leaflet(); if (!map) return;
    var t = target(), el = map.getContainer();
    if (!arrow) {
      arrow = document.createElement('button'); arrow.className = 'edge-arrow'; arrow.hidden = true; arrow.type = 'button';
      el.appendChild(arrow);
      L.DomEvent.disableClickPropagation(arrow);
      arrow.addEventListener('click', function () { if (arrow.dataset.id) App.UI.reveal(arrow.dataset.id); });
    }
    if (!t || (App.UI && App.UI.view && App.UI.view() !== 'map')) { arrow.hidden = true; return; }
    var w = el.clientWidth, h = el.clientHeight, p = map.latLngToContainerPoint(M.toLL(t.it.world)), m = 34;
    if (p.x >= m && p.x <= w - m && p.y >= m && p.y <= h - m) { arrow.hidden = true; return; }
    /* where the line from the centre to the target leaves the (inset) map */
    var cx = w / 2, cy = h / 2, dx = p.x - cx, dy = p.y - cy;
    var s = Math.min(dx ? (w / 2 - m) / Math.abs(dx) : Infinity, dy ? (h / 2 - m) / Math.abs(dy) : Infinity);
    var x = cx + dx * s, y = cy + dy * s, ang = Math.atan2(dy, dx) * 180 / Math.PI + 90;
    var d = dist(M.fromLL(map.getCenter()), t.it.world);
    arrow.dataset.id = t.it.id;
    arrow.title = t.why + ': ' + t.it.name + ' – click to fly there';
    arrow.innerHTML = '<i style="transform:rotate(' + ang.toFixed(1) + 'deg)">' + ARROW + '</i><span>' + fmtDist(d) + '</span>';
    arrow.style.left = x + 'px'; arrow.style.top = y + 'px';
    arrow.hidden = false;
  }

  /* ---------- wiring ---------- */
  function start() {
    var map = M.leaflet(); if (!map) { setTimeout(start, 300); return; }
    drawPin(); render(); placeArrow();
    map.on('move zoom resize', placeArrow);
    S.subscribe(function () { if (here) render(); placeArrow(); });
    if (App.Focus) App.Focus.subscribe(placeArrow);
    window.addEventListener('hashchange', function () { setTimeout(placeArrow, 50); });
    /* the route box changes when a route starts or ends */
    setInterval(placeArrow, 1500);
  }
  start();

  return { context: context, setHere: setHere, nearest: nearest, keyTarget: keyTarget };
})();
