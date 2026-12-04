/* ==========================================================================
   AREA OVERVIEW (sidebar)
   Splits the map into areas by the nearest named place (data/areas.js:
   Little Cuba, Ocean Beach, Grassrivers …) and shows what is still unfound
   there, across every tracked type. Follows the map centre, or pick an area
   from the list. The chosen area is outlined on the map.
   Areas are approximate: a marker belongs to the closest place label.
   ========================================================================== */
App.AreaView = (function () {
  var U = App.util, D = App.Data, S = App.Store, M = App.Map, cfg = window.GTA_CONFIG;
  var LS = 'gta6tracker.areas.v1';
  var ui = Object.assign({ open: false, showAll: false, pct: false }, U.lsGet(LS, {}));
  var P = cfg.map.poster.world;
  var AREAS = Object.keys(window.GTA_AREAS || {}).map(function (name) {
    var a = window.GTA_AREAS[name];
    return { name: name, w: { x: P.minX + a[0] * (P.maxX - P.minX), y: P.maxY - a[1] * (P.maxY - P.minY) } };
  });
  if (!AREAS.length) return null;
  var cache = new Map(), pinned = null, here = null, layer = null;

  function save() { U.lsSet(LS, { open: ui.open, showAll: ui.showAll, pct: ui.pct }); }
  function nearest(w) {
    var best = null, bd = Infinity;
    AREAS.forEach(function (a) { var d = (a.w.x - w.x) * (a.w.x - w.x) + (a.w.y - w.y) * (a.w.y - w.y); if (d < bd) { bd = d; best = a; } });
    return best;
  }
  function areaOf(it) {
    var k = it.id + '|' + it.world.x + '|' + it.world.y, a = cache.get(k);
    if (!a) { a = nearest(it.world).name; cache.set(k, a); }
    return a;
  }
  function counted(it) { return it.world && D.tracked(it.subcategory) && D.shown(it.subcategory); }
  /* per area: { name: { left, total, subs: { subId: [unfound items] } } } */
  function tally() {
    var out = {};
    AREAS.forEach(function (a) { out[a.name] = { name: a.name, w: a.w, left: 0, total: 0, subs: {} }; });
    D.items().forEach(function (it) {
      if (!counted(it)) return;
      var o = out[areaOf(it)]; o.total++;
      if (S.isFound(it.id)) return;
      o.left++; (o.subs[it.subcategory] = o.subs[it.subcategory] || []).push(it);
    });
    return out;
  }
  function current() { return pinned || here; }

  /* ---------- sidebar ---------- */
  var box = document.createElement('details');
  box.className = 'av'; box.id = 'areaBox'; box.open = ui.open;
  var anchor = document.getElementById('focusBar');
  anchor.parentNode.insertBefore(box, anchor.nextSibling);
  box.addEventListener('toggle', function () { ui.open = box.open; save(); draw(); });

  function render() {
    var T = tally(), cur = current(), a = cur && T[cur];
    var subs = a ? Object.keys(a.subs).map(function (id) { return { sub: D.sub(id), list: a.subs[id] }; })
      .sort(function (x, y) { return y.list.length - x.list.length; }) : [];
    var all = Object.keys(T).map(function (k) { return T[k]; }).filter(function (x) { return x.total; })
      .sort(function (x, y) { return y.left - x.left || x.name.localeCompare(y.name); });
    box.innerHTML = '<summary><span class="av-pin" aria-hidden="true">⌖</span><span class="av-s"><small>' + (pinned ? 'Area' : 'Area at map centre') + '</small>' +
        '<b>' + U.esc(cur || '–') + '</b></span><span class="av-left' + (a && !a.left ? ' ok' : '') + '">' + (a ? (a.left ? a.left + ' left' : 'All found ✓') : '') + '</span></summary>' +
      '<div class="av-body">' +
        (pinned ? '<button class="av-follow" data-av="follow">↺ Follow the map again</button>' : '') +
        (a ? (subs.length ? '<ul class="av-subs">' + subs.map(function (x) {
          return '<li>' + App.Icons.tile(App.Icons.look(x.sub), 'sm') + '<span class="av-nm">' + U.esc(x.sub.name) + '</span><b>' + x.list.length + '</b>' +
            '<button class="link" data-av-show="' + U.esc(x.sub.id) + '" title="Show these on the map">Show</button>' +
            '<button class="link" data-av-route="' + U.esc(x.sub.id) + '" title="Route through them, starting in ' + U.esc(cur) + '">Route</button></li>';
        }).join('') + '</ul>' + '<div class="av-all-row"><button class="av-all-btn" data-av="showall">Show everything left here</button>' +
          '<button class="av-all-btn" data-av="routeall" title="One route through everything still needed for 100% in ' + U.esc(cur) + ', all types mixed">Route through all of it</button></div>'
          : '<p class="muted small">Nothing left to find here 🎉</p>') : '') +
        '<button class="av-more" data-av="list">' + (ui.showAll ? '▾' : '▸') + ' All areas (' + all.filter(function (x) { return x.left; }).length + ' with something left)</button>' +
        (ui.showAll ? '<ul class="av-list">' + all.map(function (x) {
          return '<li class="' + (x.name === cur ? 'on' : '') + (x.left ? '' : ' ok') + '"><button data-av-area="' + U.esc(x.name) + '"><span>' + U.esc(x.name) + '</span>' +
            '<b>' + (x.left || '✓') + '</b><small>/ ' + x.total + '</small></button></li>';
        }).join('') + '</ul>' : '') +
        '<p class="av-note">Areas are approximate – each marker counts for the nearest named place.</p>' +
      '</div>';
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-av],[data-av-show],[data-av-route],[data-av-area]'); if (!b) return;
    e.preventDefault();
    var T, a;
    if (b.dataset.avArea) {
      pinned = b.dataset.avArea; render(); draw();
      a = tally()[pinned]; frameArea(a, null);
    } else if (b.dataset.av === 'follow') { pinned = null; here = centreArea(); render(); draw(); }
    else if (b.dataset.av === 'list') { ui.showAll = !ui.showAll; save(); render(); }
    else if (b.dataset.av === 'showall') { T = tally(); a = T[current()]; Object.keys(a.subs).forEach(function (s) { App.UI.showSub(s); }); frameArea(a, null); }
    else if (b.dataset.av === 'routeall') {
      T = tally(); a = T[current()];
      var ar = AREAS.filter(function (x) { return x.name === current(); })[0];
      if (a && ar && App.Route) App.Route.start({ subs: Object.keys(a.subs), label: 'Everything in ' + a.name, area: a.name }, null, 20, ar.w);
    }
    else if (b.dataset.avShow) { a = tally()[current()]; App.UI.showSub(b.dataset.avShow); frameArea(a, b.dataset.avShow); }
    else if (b.dataset.avRoute) {
      a = AREAS.filter(function (x) { return x.name === current(); })[0];
      if (a && App.Route) App.Route.start(b.dataset.avRoute, null, null, a.w);
    }
  });
  function frameArea(a, subId) {
    if (!a) return;
    var list = [];
    Object.keys(a.subs).forEach(function (s) { if (!subId || s === subId) list = list.concat(a.subs[s]); });
    if (App.UI && App.UI.view() !== 'map') location.hash = '#map';
    var keep = pinned; pinned = a.name;                     // flying there must not switch the area under us
    setTimeout(function () { M.invalidate(); if (!M.frame(list.length ? list : [{ world: a.w }])) M.frame([{ world: a.w }]); }, 40);
    if (!keep) { render(); draw(); }
  }

  /* ---------- map outline of the chosen area ---------- */
  function hull(pts) {                                      // monotone chain convex hull
    pts = pts.slice().sort(function (a, b) { return a.x - b.x || a.y - b.y; });
    if (pts.length < 3) return pts;
    function cross(o, a, b) { return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); }
    var lo = [], up = [];
    pts.forEach(function (p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
    for (var i = pts.length - 1; i >= 0; i--) { var p = pts[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  function draw() {
    var map = M.leaflet(); if (!map) return;
    if (layer) { map.removeLayer(layer); layer = null; }
    var cur = current(); if (!cur || !box.open) return;
    var a = AREAS.filter(function (x) { return x.name === cur; })[0]; if (!a) return;
    layer = L.layerGroup().addTo(map);
    var pts = D.items().filter(function (it) { return counted(it) && areaOf(it) === cur; }).map(function (it) { return it.world; }).concat([a.w]);
    var h = hull(pts);
    if (h.length >= 3) L.polygon(h.map(M.toLL), { color: '#c9934b', weight: 1.5, opacity: .7, fillOpacity: .06, dashArray: '5 5', interactive: false }).addTo(layer);
    L.marker(M.toLL(a.w), { icon: L.divIcon({ className: 'rt-wrap', html: '<span class="av-label">' + U.esc(cur) + '</span>', iconSize: [0, 0] }), interactive: false, keyboard: false }).addTo(layer);
  }

  /* ---------- area percentages on the map (button next to Detailed/Poster, key A) ---------- */
  var pctLayer = null, pctBtn = null;
  function pctColor(p) { return 'hsl(' + Math.round(p * 1.2) + ', 62%, 46%)'; }      // 0% red -> 100% green
  function drawPct() {
    var map = M.leaflet(); if (!map) return;
    if (pctLayer) { map.removeLayer(pctLayer); pctLayer = null; }
    if (pctBtn) { pctBtn.classList.toggle('on', ui.pct); pctBtn.setAttribute('aria-pressed', ui.pct); }
    document.body.classList.toggle('area-pct-on', !!ui.pct);
    if (!ui.pct) return;
    var T = tally();
    pctLayer = L.layerGroup().addTo(map);
    Object.keys(T).forEach(function (k) {
      var a = T[k]; if (!a.total) return;
      var p = Math.round((a.total - a.left) / a.total * 100);
      L.marker(M.toLL(a.w), {
        icon: L.divIcon({ className: 'ap-wrap', iconSize: [0, 0],
          html: '<button class="ap" style="--c:' + pctColor(p) + '" data-ap="' + U.esc(a.name) + '" title="' + U.esc(a.name) + ': ' + (a.total - a.left) + ' of ' + a.total + ' done · ' + a.left + ' left">' +
                '<b>' + p + '%</b><span>' + U.esc(a.name) + '</span></button>' }),
        keyboard: false, zIndexOffset: 2000
      }).on('click', function () { go(a.name); }).addTo(pctLayer);
    });
  }
  function togglePct(on) { ui.pct = on == null ? !ui.pct : !!on; save(); drawPct(); U.toast(ui.pct ? 'Area completion on (A)' : 'Area completion off'); }
  /* open the area box on one area and frame it (command palette, area labels) */
  function go(name) {
    var a = tally()[name]; if (!a) return;
    box.open = ui.open = true; save();
    pinned = name; render(); draw(); frameArea(a, null);
  }

  function centreArea() { var map = M.leaflet(); return map ? nearest(M.fromLL(map.getCenter())).name : null; }
  var t = null;
  function refresh() { clearTimeout(t); t = setTimeout(function () { render(); }, 80); }
  function init() {
    var map = M.leaflet(); if (!map) { setTimeout(init, 50); return; }
    here = centreArea(); render(); draw();
    var sw = document.getElementById('layerSwitch');
    if (sw) {
      pctBtn = document.createElement('button'); pctBtn.type = 'button'; pctBtn.className = 'ap-toggle';
      pctBtn.title = 'Show how much of each area is done (A)'; pctBtn.textContent = 'Areas %';
      pctBtn.onclick = function () { togglePct(); };
      sw.appendChild(pctBtn);
    }
    drawPct();
    map.on('moveend', function () {
      if (pinned) return;
      var n = centreArea(); if (n !== here) { here = n; render(); draw(); }
    });
  }
  var pt = null;
  S.subscribe(function () { refresh(); if (ui.pct) { clearTimeout(pt); pt = setTimeout(drawPct, 200); } });
  D.subscribe(function () { cache.clear(); refresh(); draw(); });
  init();

  return { areaOf: areaOf, tally: tally, go: go, togglePct: togglePct, names: function () { return AREAS.map(function (a) { return a.name; }); } };
})();
