/* ==========================================================================
   COMMAND PALETTE (Ctrl+K)
   Type a few letters and press Enter: go to a page, show / route / pin a
   type, open an area, run an action (hide done, area %, near me, undo …)
   or jump to a marker by name. ↑ ↓ to choose, Esc to close.
   ========================================================================== */
(function () {
  var U = App.util, D = App.Data, S = App.Store, M = App.Map;
  var dlg = document.createElement('dialog');
  dlg.className = 'pal-dlg'; dlg.id = 'palette';
  dlg.innerHTML = '<div class="pal"><input class="pal-q" type="search" placeholder="Type a page, type, area, action or marker…" aria-label="Command" autocomplete="off" spellcheck="false">' +
    '<ul class="pal-list" role="listbox"></ul><p class="pal-foot muted small">↑ ↓ choose · Enter run · Esc close</p></div>';
  document.body.appendChild(dlg);
  var q = dlg.querySelector('.pal-q'), ul = dlg.querySelector('.pal-list'), items = [], sel = 0;

  function norm(t) { return String(t || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, ''); }
  function centre() { var m = M.leaflet(); return m ? M.fromLL(m.getCenter()) : null; }
  function toMap() { if (App.UI.view() !== 'map') location.hash = '#map'; }

  /* everything the palette can do (built when it opens, so counts are fresh) */
  function commands() {
    var out = [];
    [['map', 'Map', 'Alt+1'], ['dashboard', 'Dashboard', 'Alt+2'], ['checklist', '100% Checklist', 'Alt+3'], ['platinum', 'Platinum', 'Alt+4'],
     ['missing', 'What’s missing', 'Alt+5'], ['overlay', 'OBS Overlay', 'Alt+6'], ['play', 'Play view (phone)', 'Alt+7']].forEach(function (v) {
      if (v[0] === 'overlay' && window.GTA_HOSTED) return;
      out.push({ kind: 'Page', label: 'Go to ' + v[1], key: v[2], run: function () { location.hash = '#' + v[0]; } });
    });
    var st = App.UI.filters().status;
    out.push({ kind: 'Action', label: st === 'todo' ? 'Show done markers again' : 'Hide done markers', key: 'H', run: function () { toMap(); App.UI.setStatus(st === 'todo' ? 'all' : 'todo'); } });
    out.push({ kind: 'Action', label: st === 'need' ? 'Show everything again' : 'Only what still counts for 100% / Platinum', key: 'N', run: function () { toMap(); App.UI.setStatus(st === 'need' ? 'all' : 'need'); } });
    if (App.AreaView && App.AreaView.togglePct) out.push({ kind: 'Action', label: 'Area completion on the map (on / off)', key: 'A', run: function () { toMap(); App.AreaView.togglePct(); } });
    if (App.Guide) out.push({ kind: 'Action', label: 'What’s near the map centre?', words: 'near me here close', run: function () { toMap(); var c = centre(); if (c) App.Guide.setHere(c); } });
    out.push({ kind: 'Action', label: 'Undo the last change', key: 'Ctrl+Z', run: function () { App.UI.undo(); } });
    out.push({ kind: 'Action', label: 'Redo', key: 'Ctrl+Y', run: function () { App.UI.redo(); } });
    if (App.Route && App.Route.active && App.Route.active()) out.push({ kind: 'Action', label: 'Stop the route', run: function () { App.Route.clear(); } });
    if (App.Focus && App.Focus.get()) out.push({ kind: 'Action', label: 'Clear the current task', run: function () { App.Focus.clear(); } });
    if (App.Settings) out.push({ kind: 'Action', label: 'Settings', words: 'backup profile phone qr notifications import export poster', run: function () { App.Settings.open(); } });
    out.push({ kind: 'Action', label: 'Quick map mode', key: 'Q', words: 'place edit markers', run: function () { toMap(); var qb = document.getElementById('quickBtn'); if (qb) qb.click(); } });
    if (App.UI.saveView) out.push({ kind: 'Action', label: 'Save these filters as a view', words: 'preset filter', run: function () { App.UI.saveView(); } });
    out.push({ kind: 'Action', label: 'Keyboard shortcuts', key: '?', run: function () { var b = document.querySelector('.keys-btn, #keysBtn, [aria-label="Keyboard shortcuts"]'); if (b) b.click(); } });

    D.categories().forEach(function (c) {
      c.subs.forEach(function (s) {
        if (!D.shown(s.id) || s.track === false) return;
        var p = D.subProgress(s.id), left = p.mapped - p.found, tile = App.Icons.tile(App.Icons.look(s), 'sm');
        var info = p.found + ' / ' + (p.total || p.mapped) + ' ' + D.verb(s.id).lower;
        if (p.mapped) out.push({ kind: 'Type', icon: tile, label: s.name, info: info, words: c.name + ' show', run: function () { App.UI.frameSub(s.id); } });
        if (left && App.Route) out.push({ kind: 'Route', icon: tile, label: 'Route: ' + s.name, info: left + ' left', words: 'route', run: function () { toMap(); App.Route.start(s.id, null, null, centre()); } });
        if (p.mapped && App.Focus) out.push({ kind: 'Task', icon: tile, label: 'Current task: ' + s.name, words: 'pin focus task', run: function () { App.Focus.set({ kind: 'sub', id: s.id, itemId: '' }); } });
      });
    });
    if (App.AreaView && App.AreaView.names) {
      var T = App.AreaView.tally();
      App.AreaView.names().forEach(function (n) {
        var a = T[n]; if (!a || !a.total) return;
        out.push({ kind: 'Area', label: n, info: a.left ? a.left + ' left' : 'all done ✓', words: 'area', run: function () { toMap(); App.AreaView.go(n); } });
      });
    }
    return out;
  }

  var all = [];
  function filter() {
    var t = norm(q.value).trim(), words = t ? t.split(/\s+/) : [];
    var hits = all.map(function (c, i) {
      var hay = norm(c.kind + ' ' + c.label + ' ' + (c.words || '')), lab = norm(c.label), score = i / 1000;
      for (var k = 0; k < words.length; k++) if (hay.indexOf(words[k]) < 0) return null;
      if (words.length && lab.indexOf(words[0]) === 0) score -= 2;
      else if (words.length && lab.indexOf(' ' + words[0]) >= 0) score -= 1;
      if (!words.length && c.kind !== 'Page' && c.kind !== 'Action') return null;    // empty: pages + actions only
      return { c: c, s: score };
    }).filter(Boolean).sort(function (a, b) { return a.s - b.s; }).map(function (x) { return x.c; }).slice(0, 12);
    /* markers by name (same search as the sidebar) */
    if (t.length >= 2 && App.MapSearch) {
      App.MapSearch.search(q.value).slice(0, 6).forEach(function (h) {
        var s = D.sub(h.i.subcategory), f = S.isFound(h.i.id);
        hits.push({ kind: 'Marker', icon: App.Icons.tile(App.Icons.look(s, h.i), 'sm'), label: h.i.name,
          info: s.name + (h.area ? ' · ' + h.area : '') + (f ? ' · ✓ ' + D.verb(s.id).lower : ''), run: function () { App.UI.reveal(h.i.id); } });
      });
    }
    items = hits; sel = 0; draw();
  }
  function draw() {
    ul.innerHTML = items.length ? items.map(function (c, i) {
      return '<li role="option" data-i="' + i + '" class="' + (i === sel ? 'on' : '') + '" aria-selected="' + (i === sel) + '">' +
        '<span class="pal-k">' + c.kind + '</span>' + (c.icon || '') + '<b>' + U.esc(c.label) + '</b>' +
        (c.info ? '<small>' + U.esc(c.info) + '</small>' : '') + (c.key ? '<kbd>' + U.esc(c.key) + '</kbd>' : '') + '</li>';
    }).join('') : '<li class="pal-none">Nothing matches</li>';
    var on = ul.querySelector('li.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  }
  function run(i) { var c = items[i]; if (!c) return; dlg.close(); setTimeout(function () { c.run(); }, 0); }

  function open() {
    if (dlg.open) return;
    all = commands(); q.value = ''; dlg.showModal(); filter(); q.focus();
  }
  q.addEventListener('input', filter);
  q.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); draw(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); draw(); }
    else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
  });
  ul.addEventListener('mousemove', function (e) { var li = e.target.closest('li[data-i]'); if (li && +li.dataset.i !== sel) { sel = +li.dataset.i; draw(); } });
  ul.addEventListener('click', function (e) { var li = e.target.closest('li[data-i]'); if (li) run(+li.dataset.i); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      if (dlg.open) dlg.close(); else if (!document.querySelector('dialog[open]')) open();
    }
  }, true);

  App.Palette = { open: open };
})();
