/* ==========================================================================
   MAP ENGINE — Leaflet in GTA VI game coordinates (metres)
   --------------------------------------------------------------------------
   Coordinate system (same as gtadb.org):
     world x/y in metres, origin at the map centre, y points NORTH,
     full extent -16384 … +16384 m (32,768 m).
     CRS.Simple: Z0 = 1024 px for the whole world (32 m per unit),
     Z6 = 2 px per metre (native tile maximum), Z7 = smooth 2x upscaling.
     maxZoom and disableClusteringAtZoom must be whole numbers: markercluster builds its grid levels from them.
   Base layers:
     "tiles"  – self-hosted GTADB day tiles  (tiles/day/{z}/{z},{y},{x}.jpg)
     "poster" – the official Leonida poster, placed via its calibrated
                world bounds (GTA_CONFIG.map.poster.world)
   Every marker is stored/rendered in world metres, so both layers line up.
   ========================================================================== */
App.Map = (function () {
  var U = App.util, D = App.Data, S = App.Store, cfg = window.GTA_CONFIG;
  var HALF = 16384, MPU = 32;                       // metres per CRS unit at Z0
  var TILE_RANGES = {                               // existing day tiles per zoom (inclusive)
    0: [0, 2, 0, 3], 1: [1, 5, 1, 6], 2: [2, 10, 2, 12], 3: [4, 20, 4, 25],
    4: [8, 41, 8, 51], 5: [17, 83, 17, 103], 6: [34, 167, 34, 206]
  };
  var LS_LAYER = 'gta6tracker.layer.v1', LS_VIEW = 'gta6tracker.view.v1';

  var map, cluster, base = null, layerName = U.lsGet(LS_LAYER, 'tiles') === 'poster' ? 'poster' : 'tiles';
  var markers = new Map(), selectedId = null, addMode = false, handlers = {}, lastItems = [];
  var touched = false, pickFn = null, dragOn = false, pad = { left: 0, right: 0, bottom: 0 };

  /* ---------- projection ---------- */
  function toLL(w) { return L.latLng((w.y - HALF) / MPU, (w.x + HALF) / MPU); }
  function fromLL(ll) { return { x: Math.round(ll.lng * MPU - HALF), y: Math.round(ll.lat * MPU + HALF) }; }
  function boundsLL(b) { return L.latLngBounds(toLL({ x: b.minX, y: b.minY }), toLL({ x: b.maxX, y: b.maxY })); }
  // area covered by real tiles (from the Z6 tile range: 4 CRS units per Z6 tile)
  var CONTENT = L.latLngBounds([-(TILE_RANGES[6][3] + 1) * 4, TILE_RANGES[6][0] * 4], [-TILE_RANGES[6][2] * 4, (TILE_RANGES[6][1] + 1) * 4]);
  var WORLD = L.latLngBounds([-1024, 0], [0, 1024]);

  /* "Reduce motion" in the system settings: jump instead of flying */
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  function fitOpts(extra) {
    var o = { paddingTopLeft: [pad.left + 20, 20], paddingBottomRight: [pad.right + 20, 20] };
    for (var k in extra) o[k] = extra[k];
    return o;
  }

  /* ---------- tile layer: lazy, bounded, no 404s ---------- */
  var DayTiles = L.GridLayer.extend({
    createTile: function (c, done) {
      var r = TILE_RANGES[c.z];
      if (!r || c.x < r[0] || c.x > r[1] || c.y < r[2] || c.y > r[3]) {
        var empty = document.createElement('div');
        setTimeout(function () { done(null, empty); }, 0);   // outside the map: no request
        return empty;
      }
      var img = document.createElement('img');
      img.alt = ''; img.decoding = 'async'; img.draggable = false;
      img.onload = function () { img.onload = img.onerror = null; done(null, img); };
      img.onerror = function () { img.onload = img.onerror = null; img.style.visibility = 'hidden'; done(null, img); };
      img.src = cfg.map.tiles.url.replace(/\{z\}/g, c.z).replace('{x}', c.x).replace('{y}', c.y);
      return img;
    }
  });
  function tileLayer() {
    return new DayTiles({
      // minNativeZoom 0: below Z0 (small phones) Leaflet scales the Z0 tiles down instead of asking for Z-1
      tileSize: 256, minZoom: -2, minNativeZoom: 0, maxNativeZoom: 6, maxZoom: 7, noWrap: true, bounds: WORLD,
      keepBuffer: 4, updateWhenZooming: false, className: 'day-tiles',
      attribution: cfg.map.tiles.attribution
    });
  }

  /* ---------- poster layer (optional / user-uploaded replacement) ---------- */
  function idb() {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error('no idb'));
      var r = indexedDB.open('gta6tracker', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function idbOp(mode, fn) {
    return idb().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction('kv', mode), st = tx.objectStore('kv'), req = fn(st);
        tx.oncomplete = function () { res(req && req.result); };
        tx.onerror = function () { rej(tx.error); };
      });
    });
  }
  var idbGet = function (k) { return idbOp('readonly', function (s) { return s.get(k); }).catch(function () { return null; }); };
  var idbSet = function (k, v) { return idbOp('readwrite', function (s) { return s.put(v, k); }); };
  var idbDel = function (k) { return idbOp('readwrite', function (s) { return s.delete(k); }).catch(function () {}); };

  function posterLayer() {
    return idbGet('mapImage').then(function (stored) {
      var url = stored && stored.dataUrl ? stored.dataUrl : cfg.map.poster.image;
      return L.imageOverlay(url, boundsLL(cfg.map.poster.world), { className: 'map-img', attribution: cfg.map.poster.attribution });
    });
  }

  function setBase(name) {
    layerName = name === 'poster' ? 'poster' : 'tiles';
    U.lsSet(LS_LAYER, layerName);
    var p = layerName === 'tiles' ? Promise.resolve(tileLayer()) : posterLayer();
    return p.then(function (layer) {
      if (base) map.removeLayer(base);
      base = layer.addTo(map);
      if (base.bringToBack) base.bringToBack();
      handlers.onLayer && handlers.onLayer(layerName);
    });
  }

  /* ---------- markers ---------- */
  /* Blip marker: small coloured tile + recreated glyph (see js/icons.js). */
  function icon(item) {
    var sub = D.sub(item.subcategory), f = S.isFound(item.id), look = App.Icons.look(sub, item);
    var cls = 'mk' + (f ? ' found' : '') + (f && S.foundAt(item.id) >= todayStart() ? ' today' : '') + (item.id === selectedId ? ' sel' : '') + (item.verification === 'demo' ? ' demo' : '') + (item.approx ? ' approx' : '');
    if (look.sheet) cls += ' mk-spr';
    return L.divIcon({
      className: 'mk-wrap',
      html: '<div class="' + cls + '" style="--bg:' + look.bg + ';--fg:' + look.fg + '">' + (look.sheet ? App.Icons.sprite(look.sheet) : App.Icons.svg(look.glyph)) +
            (f ? '<i class="mk-check">' + App.Icons.svg('check') + '</i>' : '') +
            '<span class="sr">' + U.esc(item.name + (sub ? ' – ' + sub.name : '') + (f ? ', done' : '')) + '</span></div>',   // what a screen reader says
      iconSize: [24, 24], iconAnchor: [12, 12]
    });
  }
  function todayStart() { var t = new Date(); t.setHours(0, 0, 0, 0); return t.getTime(); }
  /* what is inside a cluster: [{ sub, n, left }] biggest first */
  function clusterTypes(cl) {
    var by = {};
    cl.getAllChildMarkers().forEach(function (m) {
      var it = D.get(m.options.itemId); if (!it) return;
      var t = by[it.subcategory] || (by[it.subcategory] = { sub: D.sub(it.subcategory), n: 0, left: 0 });
      t.n++; if (!S.isFound(it.id)) t.left++;
    });
    return Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.n - a.n; });
  }
  function clusterTip(cl) {
    var types = clusterTypes(cl), left = 0;
    var rows = types.slice(0, 6).map(function (t) {
      left += t.left;
      return '<li>' + App.Icons.tile(App.Icons.look(t.sub), 'sm') + '<span>' + t.n + ' × ' + U.esc(t.sub.name) + '</span>' +
        (t.left ? '<em>' + t.left + ' left</em>' : '<em class="ok">✓</em>') + '</li>';
    }).join('');
    types.slice(6).forEach(function (t) { left += t.left; });
    return '<ul>' + rows + '</ul>' + (types.length > 6 ? '<small>+ ' + (types.length - 6) + ' more types</small>' : '') +
      '<small class="cl-tip-sum">' + (left ? left + ' still to do' : 'All done here') + '</small>';
  }
  function clusterIcon(cl) {
    var kids = cl.getAllChildMarkers(), n = kids.length;
    var found = kids.filter(function (m) { return S.isFound(m.options.itemId); }).length;
    var size = n < 10 ? 28 : n < 100 ? 32 : 38;
    /* one type only: show that type's colour and icon */
    var first = kids[0] && D.get(kids[0].options.itemId), one = first && kids.every(function (m) { var x = D.get(m.options.itemId); return x && x.subcategory === first.subcategory; });
    if (one) {
      /* mixed kinds (e.g. bridges and jumps among Stunts): use the type's own icon */
      var fk = App.Icons.lookKey(first), same = kids.every(function (m) { return App.Icons.lookKey(D.get(m.options.itemId)) === fk; });
      var look = App.Icons.look(D.sub(first.subcategory), same ? first : null);
      return L.divIcon({
        className: 'mk-wrap',
        html: '<div class="cl cl-one' + (found === n ? ' all' : '') + (look.sheet ? ' mk-spr' : '') + '" style="width:' + size + 'px;height:' + size + 'px;--bg:' + look.bg + ';--fg:' + look.fg + '">' +
              (look.sheet ? App.Icons.sprite(look.sheet) : App.Icons.svg(look.glyph)) + '<b class="cl-n">' + n + '</b>' +
              (found && found < n ? '<i style="--p:' + Math.round(found / n * 100) + '"></i>' : '') +
              (found === n ? '<em class="cl-ok">' + App.Icons.svg('check') + '</em>' : '') + srCluster(n, found, D.sub(first.subcategory)) + '</div>',
        iconSize: [size, size]
      });
    }
    return L.divIcon({
      className: 'mk-wrap',
      html: '<div class="cl' + (found === n ? ' all' : '') + '" style="width:' + size + 'px;height:' + size + 'px"><b>' + n + '</b>' +
            (found && found < n ? '<i style="--p:' + Math.round(found / n * 100) + '"></i>' : '') +
            (found === n ? '<em class="cl-ok">' + App.Icons.svg('check') + '</em>' : '') + srCluster(n, found) + '</div>',
      iconSize: [size, size]
    });
  }
  function srCluster(n, found, sub) {
    return '<span class="sr">' + U.esc(n + ' ' + (sub ? sub.name : 'places') + ', ' + found + ' done – open to zoom in') + '</span>';
  }

  var CALM_ZOOM = 1.5;
  /* Place names on the map, like a real map app: the big regions when zoomed out,
     the neighbourhoods (data/areas.js) in between, nothing up close where the markers need the room. */
  var REGIONS = { 'Vice City': [0.680, 0.505], 'Port Gellhorn': [0.255, 0.380], 'Ambrosia': [0.585, 0.345],
    'Mount Kalaga': [0.496, 0.226], 'Grassrivers': [0.452, 0.662], 'Leonida Keys': [0.430, 0.850] };
  function placeNames() {
    var P = cfg.map.poster && cfg.map.poster.world; if (!P || !window.GTA_AREAS) return;
    map.createPane('names'); map.getPane('names').style.zIndex = 450; map.getPane('names').style.pointerEvents = 'none';
    var at = function (a) { return toLL({ x: P.minX + a[0] * (P.maxX - P.minX), y: P.maxY - a[1] * (P.maxY - P.minY) }); };
    var put = function (name, a, cls) {
      L.marker(at(a), { pane: 'names', interactive: false, keyboard: false,
        icon: L.divIcon({ className: 'map-name ' + cls, html: '<span>' + U.esc(name) + '</span>', iconSize: [0, 0] }) }).addTo(map);
    };
    Object.keys(REGIONS).forEach(function (n) { put(n, REGIONS[n], 'mn-region'); });
    Object.keys(window.GTA_AREAS).forEach(function (n) { if (!REGIONS[n] && n !== 'Mount Kalaga National Park') put(n, window.GTA_AREAS[n], 'mn-area'); });
  }

  var HOVER = !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);
  function init(el, h) {
    handlers = h || {};
    map = L.map(el, {
      crs: L.CRS.Simple, minZoom: -1, maxZoom: 7, zoomSnap: 0.25, zoomDelta: 0.5,
      wheelPxPerZoomLevel: 90, wheelDebounceTime: 30, attributionControl: false, zoomControl: false,
      maxBounds: CONTENT.pad(0.25), maxBoundsViscosity: 0.8
    });
    L.control.zoom({ position: 'topright' }).addTo(map);
    L.control.attribution({ position: 'bottomleft', prefix: false }).addTo(map);
    map.fitBounds(CONTENT, fitOpts());               // cluster layer needs a view before markers are added
    /* reopen where you left off (centre + zoom) */
    var sv = U.lsGet(LS_VIEW, null);
    if (sv && isFinite(sv.lat) && isFinite(sv.lng) && isFinite(sv.z) && CONTENT.pad(0.25).contains([sv.lat, sv.lng])) {
      map.setView([sv.lat, sv.lng], Math.max(-1, Math.min(7, sv.z)), { animate: false });
      touched = true;
    }
    var viewTimer = null;
    map.on('moveend', function () {
      if (!touched) return;
      clearTimeout(viewTimer);
      viewTimer = setTimeout(function () { var c = map.getCenter(); U.lsSet(LS_VIEW, { lat: +c.lat.toFixed(4), lng: +c.lng.toFixed(4), z: map.getZoom() }); }, 400);
    });
    cluster = L.markerClusterGroup({
      showCoverageOnHover: false, maxClusterRadius: 46, disableClusteringAtZoom: 5,   // must be an integer (markercluster grid levels)
      spiderfyOnMaxZoom: true, chunkedLoading: true, iconCreateFunction: clusterIcon
    });
    map.addLayer(cluster);
    /* zoomed out the map stays calm: clusters are small quiet dots, numbers and rings come back as you zoom in */
    var calmZ = function () { var z = map.getZoom(); el.classList.toggle('map-calm', z < CALM_ZOOM); el.classList.toggle('map-mid', z >= CALM_ZOOM && z < 3.5); };
    map.on('zoomend', calmZ); calmZ();
    placeNames();
    if (HOVER) {
      cluster.on('clustermouseover', function (e) {
        e.layer.unbindTooltip().bindTooltip(clusterTip(e.layer), { direction: 'top', offset: [0, -16], className: 'cl-tip', opacity: 1 }).openTooltip();
      });
      cluster.on('clustermouseout', function (e) { e.layer.closeTooltip(); });
      cluster.on('animationend', function () { map.eachLayer(function (l) { if (l.getAllChildMarkers) l.closeTooltip && l.closeTooltip(); }); });
    }
    map.on('click', function (e) {
      if (pickFn) { pickFn(fromLL(e.latlng)); return; }
      if (addMode && handlers.onPick) { var c = fromLL(e.latlng); setAddMode(false); handlers.onPick(c); }
    });
    map.on('mousemove', function (e) { handlers.onCursor && handlers.onCursor(fromLL(e.latlng), map.getZoom()); });
    map.on('contextmenu', function (e) { handlers.onContext && handlers.onContext(fromLL(e.latlng)); });
    /* Shift + drag draws a box (instead of Leaflet's box zoom); handlers.onBox gets its world bounds */
    map.boxZoom.disable();
    el.addEventListener('mousedown', function (e) {
      if (!e.shiftKey || e.button !== 0 || !handlers.onBox || pickFn || addMode) return;
      e.preventDefault(); e.stopPropagation();
      var r0 = el.getBoundingClientRect(), x0 = e.clientX - r0.left, y0 = e.clientY - r0.top;
      var box = document.createElement('div'); box.className = 'sel-box'; el.appendChild(box);
      map.dragging.disable();
      function mv(ev) {
        var x = ev.clientX - r0.left, y = ev.clientY - r0.top;
        box.style.left = Math.min(x, x0) + 'px'; box.style.top = Math.min(y, y0) + 'px';
        box.style.width = Math.abs(x - x0) + 'px'; box.style.height = Math.abs(y - y0) + 'px';
      }
      function up(ev) {
        document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up);
        box.remove(); map.dragging.enable();
        var x = ev.clientX - r0.left, y = ev.clientY - r0.top;
        if (Math.abs(x - x0) < 6 || Math.abs(y - y0) < 6) return;
        var a = fromLL(map.containerPointToLatLng([x0, y0])), b = fromLL(map.containerPointToLatLng([x, y]));
        handlers.onBox({ minX: Math.min(a.x, b.x), maxX: Math.max(a.x, b.x), minY: Math.min(a.y, b.y), maxY: Math.max(a.y, b.y) }, { x: ev.clientX, y: ev.clientY });
      }
      document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
    }, true);
    ['wheel', 'mousedown', 'touchstart'].forEach(function (ev) {
      el.addEventListener(ev, function () { touched = true; }, { passive: true });
    });
    if (window.ResizeObserver) new ResizeObserver(function () {
      map.invalidateSize();
      if (!touched && el.clientWidth) map.fitBounds(CONTENT, fitOpts({ animate: false }));
    }).observe(el);
    return setBase(layerName);
  }

  /* mouse hover preview: name, type, done or not, first screenshot */
  function markerTip(it) {
    var sub = D.sub(it.subcategory), f = S.isFound(it.id), vb = D.verb(it.subcategory);
    var im = (it.images || []).filter(function (x) { return !x.spoiler; })[0], src = im ? U.safeUrl(im.thumbnailUrl || im.url) : '';
    var note = App.Notes ? App.Notes.get(it.id) : '';
    return (src ? '<img src="' + U.esc(src) + '" alt="" loading="lazy">' : '') +
      '<b>' + U.esc(it.name) + '</b><small>' + U.esc(sub ? sub.name : '') + ' · <span class="' + (f ? 'ok' : '') + '">' + (f ? '✓ ' + vb.done : vb.not) + '</span></small>' +
      (note ? '<small class="mk-tip-note">' + U.esc(note.length > 80 ? note.slice(0, 80) + '…' : note) + '</small>' : '');
  }

  function render(items) {
    lastItems = items || [];
    if (!cluster) return;
    cluster.clearLayers(); markers.clear();
    var ms = lastItems.map(function (it) {
      var drag = dragOn && (it.origin === 'user' || it.approx);
      var m = L.marker(toLL(it.world), { icon: icon(it), itemId: it.id, title: HOVER ? '' : it.name, alt: it.name, riseOnHover: true, draggable: drag });
      if (HOVER) m.on('mouseover', function () {
        var html = markerTip(it);
        if (m.getTooltip()) m.setTooltipContent(html); else m.bindTooltip(html, { direction: 'top', offset: [0, -14], className: 'mk-tip', opacity: 1 });
        m.openTooltip();
      });
      if (drag) m.on('dragend', function () { handlers.onMove && handlers.onMove(it.id, fromLL(m.getLatLng())); });
      m.on('click', function () { handlers.onSelect && handlers.onSelect(it.id); });
      markers.set(it.id, m);
      return m;
    });
    cluster.addLayers(ms);
  }

  function refresh(id) {
    var m = markers.get(id), it = D.get(id);
    if (m && it) { m.setIcon(icon(it)); cluster.refreshClusters(m); }
  }

  function select(id, fly) {
    var prev = selectedId; selectedId = id;
    if (prev) refresh(prev);
    if (id) refresh(id);
    if (id && fly) {
      var it = D.get(id);
      touched = true;
      if (it) {
        var z = Math.max(map.getZoom(), it.approx ? 4 : 5.5);
        /* centre the marker in the part of the map not covered by panels (side panels on desktop, bottom sheet on phones) */
        var pt = map.project(toLL(it.world), z).add([(pad.right - pad.left) / 2, pad.bottom / 2]);
        if (still && still.matches) map.setView(map.unproject(pt, z), z, { animate: false });
        else map.flyTo(map.unproject(pt, z), z, { duration: 0.7 });
      }
    }
  }

  function frame(items) {
    if (!items.length) return false;
    touched = true;
    var b = L.latLngBounds(items.map(function (i) { return toLL(i.world); }));
    if (still && still.matches) map.fitBounds(b, fitOpts({ maxZoom: 5, animate: false }));
    else map.flyToBounds(b, fitOpts({ maxZoom: 5, duration: 0.7 }));
    return true;
  }

  function setAddMode(on) {
    addMode = !!on;
    map.getContainer().classList.toggle('adding', addMode);
    handlers.onAddMode && handlers.onAddMode(addMode);
  }

  return {
    init: init, render: render, refresh: refresh, select: select, frame: frame,
    setAddMode: setAddMode, isAddMode: function () { return addMode; },
    setPick: function (fn) { pickFn = fn || null; map.getContainer().classList.toggle('adding', !!pickFn); },
    setDraggable: function (on) { dragOn = !!on; render(lastItems); },
    flash: function (id) {
      var m = markers.get(id); if (!m) return;
      var el = m.getElement && m.getElement(); if (el) { el.classList.add('flash'); setTimeout(function () { el.classList.remove('flash'); }, 900); }
    },
    setBase: setBase, layer: function () { return layerName; },
    loadImageFile: function (file) {
      return U.readFile(file, true).then(function (url) { return idbSet('mapImage', { dataUrl: url, name: file.name }); })
        .then(function () { return setBase('poster'); });
    },
    resetImage: function () { return idbDel('mapImage').then(function () { return setBase(layerName); }); },
    invalidate: function () { map && map.invalidateSize(); },
    fitAll: function () { map.fitBounds(CONTENT, fitOpts()); },
    setPadding: function (p) { for (var k in p) pad[k] = p[k]; },
    toLL: toLL, fromLL: fromLL, leaflet: function () { return map; },
    /* small second map (Play view): same tiles, one marker, no clustering */
    mini: function (el) {
      var m = L.map(el, { crs: L.CRS.Simple, minZoom: -1, maxZoom: 7, zoomSnap: 0.25, zoomControl: false, attributionControl: false,
        maxBounds: CONTENT.pad(0.25), maxBoundsViscosity: 0.8 });
      tileLayer().addTo(m);
      m.fitBounds(CONTENT);
      var mk = null;
      return {
        map: m,
        show: function (item, zoom) {
          if (mk) { m.removeLayer(mk); mk = null; }
          if (!item) return;
          mk = L.marker(toLL(item.world), { icon: icon(item), interactive: false }).addTo(m);
          m.setView(toLL(item.world), zoom || 4.5, { animate: false });
        },
        invalidate: function () { m.invalidateSize(); }
      };
    }
  };
})();
