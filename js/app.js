(function () {
  var U = App.util, D = App.Data, S = App.Store, M = App.Map, V = App.Views;
  var $ = function (s) { return document.querySelector(s); };
  var LS_F = 'gta6tracker.filters.v1';

  /* ---------------- filter state ---------------- */
  function allSubIds() { return D.categories().reduce(function (a, c) { return a.concat(c.subs.map(function (s) { return s.id; })); }, []); }
  var saved = U.lsGet(LS_F, null) || {};
  var F = {
    subs: new Set(Array.isArray(saved.subs) ? saved.subs : allSubIds().filter(function (id) { return !D.sub(id).defaultOff; })),
    status: ['all', 'todo', 'done', 'need'].indexOf(saved.status) >= 0 ? saved.status : 'all',
    collapsed: saved.collapsed || {}
  };
  /* categories added after the filters were saved are switched on automatically
     (`known` = every category that existed when the filters were last saved) */
  (function () {
    if (!Array.isArray(saved.subs)) return;
    var known = Array.isArray(saved.known) ? saved.known : saved.subs.concat(['safehouses', 'garages', 'story-missions', 'optional-missions', 'stranger-missions',
      'illegal-operations', 'bank-jobs', 'payday-loans', 'smash-n-grabs', 'vaults', 'stick-ups', 'fences', 'races', 'drone-trials', 'shooting-ranges',
      'golf-courses', 'pool-tables', 'basketball-hoops', 'arcades', 'meditation-spots', 'cocaine-flamingos', 'collectible-cards', 'waink-locations',
      'magazines', 'kenton-shipwrecks', 'underwater-discoveries', 'stunts', 'points-of-interest', 'landmarks']);   // categories before "known" existed
    allSubIds().forEach(function (id) { if (known.indexOf(id) < 0 && !D.sub(id).defaultOff) F.subs.add(id); });
  })();
  function saveF() { U.lsSet(LS_F, { subs: Array.from(F.subs), known: allSubIds(), status: F.status, collapsed: F.collapsed }); }
  saveF();

  var selected = null, view = 'map';

  /* ---------------- personal notes per marker (backed up with the rest) ---------------- */
  var LS_NOTES = 'gta6tracker.notes.v1';
  function notes() { var o = U.lsGet(LS_NOTES, {}); return o && typeof o === 'object' ? o : {}; }
  function noteOf(id) { return notes()[id] || ''; }
  function setNote(id, text) {
    var o = notes(); text = String(text || '').slice(0, 2000);
    if (text.trim()) o[id] = text; else delete o[id];
    U.lsSet(LS_NOTES, o); if (App.Backup) App.Backup.schedule();
  }
  function itemLink(id) { return location.origin + location.pathname + '#map/' + encodeURIComponent(id); }

  /* "Needed": a type is finished when its 100% target is met AND no trophy still needs more of it.
     Types that count for nothing (points of interest, landmarks) are finished too. */
  var metCache = null;
  function subMet(s) {
    if (s.track === false) return true;
    var req = reqForSub(s.id), done;
    if (req) done = D.reqProgress(req).done;
    else { var p = D.subProgress(s.id); done = p.total > 0 && p.found >= p.total; }
    if (!done) return false;
    return !D.trophies().some(function (t) {
      var r = t.requirement || {};
      if (r.type === 'goal' && req && r.id === req.id) return !D.trophyProgress(t).done;
      if (r.type === 'subcategory' && [].concat(r.ids || r.id || []).indexOf(s.id) >= 0) return !D.trophyProgress(t).done;
      return false;
    });
  }
  function metSubs() {
    if (!metCache) {
      metCache = new Set();
      D.categories().forEach(function (c) { c.subs.forEach(function (s) { if (subMet(s)) metCache.add(s.id); }); });
    }
    return metCache;
  }
  function needed(i) { return !S.isFound(i.id) && !metSubs().has(i.subcategory); }
  function passStatus(i) {
    if (F.status === 'need') return needed(i);
    return F.status === 'all' || (F.status === 'done') === S.isFound(i.id);
  }
  function visible() { return D.items().filter(function (i) { return F.subs.has(i.subcategory) && D.shown(i.subcategory) && passStatus(i); }); }

  /* ---------------- Map Index (sidebar) ---------------- */
  var I = App.Icons;
  function subLook(s) { return I.look(s); }
  function catLook(c) { return { glyph: c.blip, bg: c.color, fg: '#ffffff' }; }
  /* progress of a row: against the 100% TARGET when the category is a 100% requirement */
  function subCount(s) {
    var p = D.subProgress(s.id), req = reqForSub(s.id);
    if (s.track === false) return null;
    if (req) { var rp = D.reqProgress(req); return { cur: Math.min(Math.round(rp.cur), req.target), max: req.target }; }
    return p.total ? { cur: Math.min(p.found, p.total), max: p.total } : null;
  }
  function countHtml(s, p) {
    if (s.track === false) return '<span class="mi-cnt">' + (p.mapped ? p.mapped.toLocaleString('en-US') : '—') + '</span>';
    var req = reqForSub(s.id);
    if (req) {
      var rp = D.reqProgress(req);
      return '<span class="mi-cnt' + (rp.done ? ' done' : '') + '" title="' + req.target + ' needed for 100%' + (req.total ? ' · ' + req.total + ' exist' : '') +
        ' · ' + p.mapped + ' on the map">' + '<b>' + Math.round(rp.cur) + '</b>/' + req.target + '</span>';
    }
    if (!p.total) return '<span class="mi-cnt mi-none">—</span>';
    return '<span class="mi-cnt' + (p.found === p.total ? ' done' : '') + '"><b>' + p.found + '</b>/' + p.total + '</span>';
  }
  function renderTree() {
    metCache = null;
    var met = metSubs();
    $('#catTree').innerHTML = D.categories().map(function (c) {
      var cp = { found: 0, total: 0 };
      c.subs.forEach(function (s) { var k = subCount(s); if (k) { cp.found += k.cur; cp.total += k.max; } });
      var onN = c.subs.filter(function (s) { return F.subs.has(s.id); }).length;
      return '<section class="mi-grp' + (F.collapsed[c.id] ? ' collapsed' : '') + '" data-cat="' + c.id + '">' +
        '<div class="mi-head" data-act="collapse" role="button" tabindex="0" aria-expanded="' + !F.collapsed[c.id] + '">' +
          I.tile(catLook(c), 'sm') +
          '<span class="mi-name">' + U.esc(c.name) + '</span>' +
          (cp.total ? '<span class="mi-cnt"><b>' + cp.found + '</b>/' + cp.total + '</span>' : '') +
          '<button class="mi-eye' + (onN ? '' : ' off') + '" data-act="cat-eye" title="' + (onN ? 'Hide' : 'Show') + ' all ' + U.esc(c.name) + '" aria-pressed="' + !!onN + '">' + I.svg(onN ? 'eye' : 'eyeoff') + '</button>' +
          '<span class="mi-caret" aria-hidden="true">' + '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 9.5h10L12 15z"/></svg></span>' +
        '</div>' +
        /* types you have finished for 100% (and Platinum) sink to the bottom of their group */
        '<ul class="mi-list">' + c.subs.map(function (s, i) { return { s: s, i: i, m: s.track !== false && met.has(s.id) }; })
          .sort(function (a, b) { return (a.m - b.m) || (a.i - b.i); }).map(function (x) {
          var s = x.s, p = D.subProgress(s.id), on = F.subs.has(s.id);
          return '<li class="mi-row' + (on ? '' : ' off') + (x.m ? ' met' : '') + (p.total && p.found === p.total && s.track !== false ? ' done' : '') + '" data-act="sub" data-sub="' + s.id + '" role="button" tabindex="0" aria-pressed="' + on + '"' +
            (x.m ? ' title="Done for 100%' + (p.found < p.mapped ? ' – ' + (p.mapped - p.found) + ' more on the map, not needed' : '') + '"' : '') + '>' +
            I.tile(subLook(s)) +
            '<span class="mi-name">' + U.esc(s.name) + '</span>' +
            countHtml(s, p) +
            (p.mapped ? '<button class="mi-loc" data-act="locate" title="Show ' + U.esc(s.name) + ' on the map">' + I.svg('locate') + '</button>' : '<span class="mi-loc-sp"></span>') +
            '<span class="mi-eye' + (on ? '' : ' off') + '" aria-hidden="true">' + I.svg(on ? 'eye' : 'eyeoff') + '</span>' +
          '</li>';
        }).join('') + '</ul></section>';
    }).join('');
  }

  function treeAct(t) {
    var cat = D.cat(t.closest('[data-cat]').dataset.cat), act = t.dataset.act, row = t.closest('[data-sub]');
    if (act === 'collapse') { F.collapsed[cat.id] = !F.collapsed[cat.id]; saveF(); renderTree(); return; }
    if (act === 'cat-eye') {
      var anyOn = cat.subs.some(function (s) { return F.subs.has(s.id); });
      cat.subs.forEach(function (s) { if (anyOn) F.subs.delete(s.id); else if (!s.defaultOff) F.subs.add(s.id); });
    }
    if (act === 'sub') { var id = row.dataset.sub; if (F.subs.has(id)) F.subs.delete(id); else F.subs.add(id); }
    if (act === 'locate') {
      var sid = row.dataset.sub; F.subs.add(sid);
      frameBy(function (i) { return i.subcategory === sid; }, D.sub(sid).name);
      closeSidebarMobile();
    }
    saveF(); renderTree(); renderMap();
  }
  $('#catTree').addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]'); if (t) { e.stopPropagation(); treeAct(t); }
  });
  $('#catTree').addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-act]')) { e.preventDefault(); treeAct(e.target); }
  });

  function frameBy(pred, label, quiet) {
    var list = D.items().filter(pred), vis = list.filter(passStatus);
    if (!list.length) { if (!quiet) U.toast('No mapped locations for ' + label + ' yet'); return; }
    M.frame(vis.length ? vis : list);
  }

  /* ---------------- status: Complete / Incomplete / show found ---------------- */
  function renderStatus() {
    var o = D.overall();
    $('#cntAll').textContent = o.mapped.toLocaleString('en-US');
    $('#cntDone').textContent = o.found.toLocaleString('en-US');
    $('#cntTodo').textContent = (o.mapped - o.found).toLocaleString('en-US');
    var nEl = $('#cntNeed'); if (nEl) nEl.textContent = D.items().filter(function (i) { return D.shown(i.subcategory) && needed(i); }).length.toLocaleString('en-US');
    document.querySelectorAll('#statusSeg button').forEach(function (b) {
      var on = b.dataset.status === F.status; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    });
  }
  function setStatus(s) { F.status = s; saveF(); renderStatus(); renderMap(); }
  $('#statusSeg').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (b) setStatus(b.dataset.status);
  });
  $('#showAll').onclick = function () { F.subs = new Set(allSubIds().filter(function (id) { return !D.sub(id).defaultOff; })); saveF(); renderTree(); renderMap(); };
  $('#hideAll').onclick = function () { F.subs.clear(); saveF(); renderTree(); renderMap(); };

  /* panel collapse */
  function setPanel(open) {
    $('#sidebar').classList.toggle('closed', !open);
    $('#sbOpen').hidden = open;
    M.setPadding({ left: open ? $('#sidebar').offsetWidth + 12 : 0 });
  }
  $('#sbCollapse').onclick = function () { setPanel(false); };
  $('#sbOpen').onclick = function () { setPanel(true); };

  /* ---------------- map ---------------- */
  function renderMap() {
    metCache = null;
    M.render(visible());
    var empty = $('#emptyMap');
    if (!D.items().length) {
      empty.hidden = false;
      empty.innerHTML = '<b>No verified locations loaded yet.</b><br>Add entries to <code>data/markers.js</code>, import a JSON/CSV file, or place markers yourself from <em>Data &amp; map tools</em>.' +
'';
    } else empty.hidden = true;
  }

  /* ---------------- detail panel (compact) ---------------- */
  function reqForSub(subId) {
    var r = null; D.completion().groups.forEach(function (g) { g.items.forEach(function (x) { if (x.sub === subId && x.unit !== 'percent') r = x; }); });
    return r;
  }
  function renderPanel() {
    var p = $('#panel'), it = selected && D.get(selected);
    if (!it) { p.hidden = true; return; }
    var ae = document.activeElement, keepNote = ae && ae.id === 'pNote' && p.dataset.item === it.id ? [ae.selectionStart, ae.selectionEnd] : null;
    if (keepNote) setNote(it.id, ae.value);
    p.dataset.item = it.id;
    var cat = D.cat(it.category), sub = D.sub(it.subcategory), f = S.isFound(it.id), img = U.safeUrl(it.image, true);
    var srcUrl = it.source && /^https?:\/\//i.test(it.source.url) ? it.source.url : '';
    var tracked = D.tracked(it.subcategory), sp = D.subProgress(sub.id), req = reqForSub(sub.id);
    p.hidden = false;
    p.innerHTML =
      '<div class="pn-head">' +
        App.Icons.tile(App.Icons.look(sub, it), 'lg' + (f ? ' found' : '')) +
        '<div class="pn-title"><div class="pn-kicker">' + U.esc(cat.name) + ' · ' + U.esc(sub.name) + '</div><h2>' + U.esc(it.name) + '</h2></div>' +
        (tracked ? App.Focus.pin('sub', sub.id, f ? '' : it.id) : '') +
        '<button class="pn-close" id="pClose" aria-label="Close">' + '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z"/></svg></button>' +
      '</div>' +
      '<div class="gal" id="pGal"></div>' +
      '<div class="panel-body">' +
        '<div class="badges">' +
          '<span class="badge v-' + it.verification + '">' + U.esc(D.verifLabel(it.verification)) + '</span>' +
          (it.approx ? '<span class="badge v-approx" title="' + (it.near ? 'Within ~50 m of a named landmark' : 'Position is area-level only') + '">' + (it.near ? '≈ Near ' + U.esc(it.near) : '≈ Area only') + '</span>' : '') +
          (tracked ? '<span class="badge ' + (f ? 'is-found' : 'is-todo') + '">' + (f ? 'Found ' + U.timeAgo(S.foundAt(it.id)) : 'Not found') + '</span>' : '') +
        '</div>' +
        (tracked ? '<button class="btn-found' + (f ? ' is-found' : '') + '" id="pFound">' + App.Icons.svg('check') + '<span>' + (f ? 'Found' : 'Mark as Found') + '</span>' + (f ? '<small>Undo</small>' : '<kbd>F</kbd>') + '</button>' +
          '<div class="pn-mini">' +
            (!f ? '<button id="pFoundNext" title="Mark found and fly to the nearest unfound of this type (Shift+F)">Found &amp; next <kbd>⇧F</kbd></button>' : '') +
            (sp.found < sp.mapped ? '<button id="pNext" title="Fly to the nearest unfound ' + U.esc(sub.name) + ' (J)">Next unfound <kbd>J</kbd></button>' : '') +
          '</div>' +
          '<div class="pn-prog"><span>' + U.esc(sub.name) + '</span><b>' + sp.found + ' / ' + (sp.total || sp.mapped) + '</b>' + (req ? '<small>' + req.target + ' needed for 100%</small>' : '') +
          '<div class="bar"><i style="width:' + U.pct(sp.found, sp.total || sp.mapped) + '%"></i></div></div>' +
          (sp.found < sp.mapped ? '<button class="pn-route" data-route-sub="' + U.esc(sub.id) + '" data-route-from="' + U.esc(it.id) + '" title="Plan a route through the nearest markers you have not found yet">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="19" r="2.2"/><circle cx="18" cy="5" r="2.2"/><path d="M8.2 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.8"/></svg><span>Route to the nearest unfound</span></button>' : '') : '') +
        (it.approx ? '<p class="approx-note">' + (it.near ? U.esc(it.description) : 'Area only – use the hint below.') + ' Drag the marker in Quick map mode (Q) to pin the exact spot.</p>' : '') +
        (it.location ? '<h3>Location</h3><p>' + U.esc(it.location) + '</p>' : '') +
        (it.description && !it.approx ? '<h3>Description</h3><p>' + U.esc(it.description) + '</p>' : '') +
        (it.hints.length ? '<h3>Hints</h3><ul class="hints">' + it.hints.map(function (h) { return '<li>' + U.esc(h) + '</li>'; }).join('') + '</ul>' : '') +
        '<h3>My note</h3><textarea class="pn-note" id="pNote" rows="2" maxlength="2000" placeholder="e.g. needs a boat · come back at night">' + U.esc(noteOf(it.id)) + '</textarea>' +
        (it.wiki ? '<p class="meta"><a href="' + U.esc(it.wiki) + '" target="_blank" rel="noopener noreferrer">IGN guide for this location ↗</a></p>' : '') +
        '<p class="meta">' + (it.source ? 'Source: ' + (srcUrl ? '<a href="' + U.esc(srcUrl) + '" target="_blank" rel="noopener noreferrer">' + U.esc(it.source.label || srcUrl) + '</a>' : U.esc(it.source.label)) + '<br>' : '') +
          '<button class="pn-coords" id="pCoords" title="Copy coordinates">X ' + it.world.x + ' · Y ' + it.world.y + ' m</button> · <code>' + U.esc(it.id) + '</code>' +
          ' · <button class="pn-coords" id="pLink" title="Copy a link that opens this marker">Copy link</button></p>' +
        (it.origin === 'user' ? '<div class="panel-actions"><button id="pEdit">Edit</button><button id="pDelete" class="danger">Delete</button></div>' : '') +
      '</div>';
    $('#pClose').onclick = function () { select(null); };
    if ($('#pFound')) $('#pFound').onclick = function () { S.toggle(it.id); };
    if ($('#pFoundNext')) $('#pFoundNext').onclick = function () { foundAndNext(); };
    if ($('#pNext')) $('#pNext').onclick = function () { jumpNext(); };
    $('#pCoords').onclick = function () { U.copy(it.world.x + ', ' + it.world.y, 'Copied coordinates'); };
    $('#pLink').onclick = function () { U.copy(itemLink(it.id), 'Copied link'); };
    var nt = $('#pNote'), ntTimer = null;
    nt.addEventListener('input', function () { clearTimeout(ntTimer); ntTimer = setTimeout(function () { setNote(it.id, nt.value); }, 400); });
    nt.addEventListener('blur', function () { clearTimeout(ntTimer); setNote(it.id, nt.value); });
    if (keepNote) { nt.focus(); nt.setSelectionRange(keepNote[0], keepNote[1]); }
    App.Gallery.mount($('#pGal'), it);
    if ($('#pEdit')) $('#pEdit').onclick = function () { openEditor(it); };
    if ($('#pDelete')) $('#pDelete').onclick = function () {
      if (confirm('Delete "' + it.name + '" from your markers? This cannot be undone (export first if you want a copy).')) { select(null); D.removeUser(it.id); }
    };
  }

  function select(id, fly) {
    selected = id;
    renderPanel();
    if (view === 'map' && history.replaceState) history.replaceState(null, '', id ? '#map/' + encodeURIComponent(id) : '#map');
    var wide = window.innerWidth >= 820;
    M.setPadding({ right: id && wide ? $('#panel').offsetWidth + 12 : 0, bottom: id && !wide ? $('#panel').offsetHeight + 8 : 0 });
    M.select(id, fly);
  }

  /* Bring an item into view from anywhere (search, checklist, dashboard). */
  function reveal(id) {
    var it = D.get(id); if (!it) return;
    if (view !== 'map') { location.hash = '#map/' + encodeURIComponent(id); return; }   // route() reveals it once the map tab is shown
    if (!F.subs.has(it.subcategory)) F.subs.add(it.subcategory);
    if (!passStatus(it)) F.status = 'all';
    saveF(); renderStatus(); renderTree(); renderMap();
    if (view !== 'map') location.hash = '#map/' + encodeURIComponent(id);
    setTimeout(function () { M.invalidate(); select(id, true); }, 30);
  }
  function frameSub(subId) {
    F.subs.add(subId); saveF(); renderTree(); renderMap();
    if (view !== 'map') location.hash = '#map';
    setTimeout(function () { M.invalidate(); frameBy(function (i) { return i.subcategory === subId; }, D.sub(subId).name); }, 30);
  }

  /* ---------------- next unfound (J) / back (K) / found & next (Shift+F) ---------------- */
  var backStack = [];
  function currentSub() {
    var it = selected && D.get(selected); if (it) return it.subcategory;
    var f = App.Focus.get(); return f && f.kind === 'sub' ? f.id : null;
  }
  function nearestUnfound(subId, from, skip, skipPassed) {
    var best = null, bd = Infinity;
    D.items().forEach(function (i) {
      if (i.subcategory !== subId || i.id === skip || S.isFound(i.id) || !D.shown(i.subcategory) || (skipPassed && backStack.indexOf(i.id) >= 0)) return;
      var dx = i.world.x - from.x, dy = i.world.y - from.y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }
  function jumpNext() {
    var sub = currentSub();
    if (!sub) { U.toast('Select a marker (or pin a type as current task) first'); return; }
    var cur = selected && D.get(selected), from = cur ? cur.world : M.fromLL(M.leaflet().getCenter());
    /* markers you already passed with J are skipped, so J keeps moving forward instead of bouncing back */
    var nx = nearestUnfound(sub, from, selected, true) || nearestUnfound(sub, from, selected, false);
    if (!nx) { U.toast('No unfound ' + D.sub(sub).name + ' left 🎉'); return; }
    if (selected) { backStack.push(selected); if (backStack.length > 50) backStack.shift(); }
    reveal(nx.id);
  }
  function jumpBack() {
    while (backStack.length) { var id = backStack.pop(); if (D.get(id)) { reveal(id); return; } }
    U.toast('Nothing to go back to');
  }
  function foundAndNext() {
    if (!selected) return;
    if (!S.isFound(selected)) S.setFound(selected, true);
    jumpNext();
  }

  /* ---------------- undo history (Ctrl+Z) for found / not found ---------------- */
  var undoStack = [], undoing = false;
  S.subscribe(function (ch) {
    if ((ch.type !== 'found' && ch.type !== 'foundMany') || undoing) return;
    undoStack.push(ch.type === 'found' ? { id: ch.id, value: ch.value } : { ids: ch.ids, value: ch.value }); if (undoStack.length > 50) undoStack.shift();
  });
  function undoLast() {
    var u = undoStack.pop();
    if (!u) { U.toast('Nothing to undo'); return null; }
    undoing = true;
    if (u.ids) S.setFoundMany(u.ids, !u.value); else S.setFound(u.id, !u.value);
    undoing = false;
    if (u.ids) { U.toast('Undone: ' + u.ids.length + ' markers marked ' + (u.value ? 'found' : 'not found') + (undoStack.length ? ' (' + undoStack.length + ' more)' : '')); return u; }
    var it = D.get(u.id);
    U.toast('Undone: ' + (u.value ? 'found' : 'not found') + (it ? ' – ' + it.name : '') + (undoStack.length ? ' (' + undoStack.length + ' more)' : ''));
    return u;
  }

  /* ---------------- Shift + drag: mark every visible marker in a box ---------------- */
  var boxPop = null;
  function closeBoxPop() { if (boxPop) { boxPop.remove(); boxPop = null; } }
  function boxSelect(b, pt) {
    closeBoxPop();
    var list = visible().filter(function (i) {
      return D.tracked(i.subcategory) && i.world.x >= b.minX && i.world.x <= b.maxX && i.world.y >= b.minY && i.world.y <= b.maxY;
    });
    if (!list.length) { U.toast('No tracked markers in that box'); return; }
    var nFound = list.filter(function (i) { return S.isFound(i.id); }).length, ids = list.map(function (i) { return i.id; });
    var types = {}; list.forEach(function (i) { var n = D.sub(i.subcategory).name; types[n] = (types[n] || 0) + 1; });
    boxPop = document.createElement('div');
    boxPop.className = 'box-pop';
    boxPop.innerHTML = '<b>' + list.length + ' marker' + (list.length === 1 ? '' : 's') + ' in the box</b>' +
      '<small>' + Object.keys(types).sort(function (a, c) { return types[c] - types[a]; }).slice(0, 4).map(function (n) { return types[n] + '× ' + U.esc(n); }).join(' · ') +
        (Object.keys(types).length > 4 ? ' …' : '') + '<br>' + nFound + ' found · ' + (list.length - nFound) + ' not found</small>' +
      '<div class="box-btns">' + (nFound < list.length ? '<button data-box="1" class="primary">Mark all found</button>' : '') +
        (nFound ? '<button data-box="0">Mark all not found</button>' : '') + '<button data-box="x">Cancel</button></div>';
    var wrap = $('.map-wrap'); wrap.appendChild(boxPop);
    var r = wrap.getBoundingClientRect();
    boxPop.style.left = Math.max(8, Math.min(pt.x - r.left, r.width - boxPop.offsetWidth - 8)) + 'px';
    boxPop.style.top = Math.max(8, Math.min(pt.y - r.top + 10, r.height - boxPop.offsetHeight - 8)) + 'px';
    boxPop.onclick = function (e) {
      var bt = e.target.closest('[data-box]'); if (!bt) return;
      closeBoxPop(); if (bt.dataset.box === 'x') return;
      var v = bt.dataset.box === '1', changed = S.setFoundMany(ids, v);
      U.toast(changed.length + ' marked ' + (v ? 'found' : 'not found'), { label: 'Undo', fn: function () { undoLast(); } }, 7000);
    };
    var b0 = boxPop.querySelector('button'); if (b0) b0.focus();
  }
  document.addEventListener('keydown', function (e) { if (boxPop && e.key === 'Escape') { e.stopPropagation(); closeBoxPop(); } }, true);
  document.addEventListener('mousedown', function (e) { if (boxPop && !boxPop.contains(e.target)) closeBoxPop(); });

  /* ---------------- search ---------------- */
  var sInput = $('#search'), sRes = $('#searchResults');
  /* Search: every word must match (name, place, area, type, your note …). One typo per word is forgiven.
     "flamingo: ocean" limits the search to types whose name contains "flamingo". */
  function sNorm(t) { return String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, ''); }
  function near1(a, b) {                       // edit distance <= 1 (incl. one swap)
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0, j = 0, diff = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++diff > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++;
      else if (a[i + 1] === b[j] && a[i] === b[j + 1]) { i += 2; j += 2; } else { i++; j++; }
    }
    return diff + (a.length - i) + (b.length - j) <= 1;
  }
  function search(raw) {
    var q = sNorm(raw).trim(), typeQ = null, m = q.match(/^([^:]{2,}):\s*(.*)$/);
    if (m) { typeQ = m[1].trim(); q = m[2].trim(); }
    var terms = q ? q.split(/\s+/) : [], nts = notes(), out = [];
    if (!terms.length && !typeQ) return out;
    D.items().forEach(function (i) {
      if (!D.shown(i.subcategory)) return;
      var s = D.sub(i.subcategory);
      if (typeQ && sNorm(s.name + ' ' + s.id).indexOf(typeQ) < 0) return;
      var area = App.AreaView ? App.AreaView.areaOf(i) : '', name = sNorm(i.name);
      var hay = sNorm(i.name + ' ' + i.location + ' ' + area + ' ' + i.description + ' ' + s.name + ' ' + i.id + ' ' + (nts[i.id] || ''));
      var score = 0, words = null;
      for (var k = 0; k < terms.length; k++) {
        var t = terms[k];
        if (hay.indexOf(t) >= 0) { if (name.indexOf(t) < 0) score += 2; continue; }
        if (t.length < 4) return;
        words = words || hay.split(/[^a-z0-9]+/);
        if (!words.some(function (w) { return w.length >= 3 && (near1(t, w) || (w.length > t.length && near1(t, w.slice(0, t.length)))); })) return;
        score += 5;
      }
      if (terms.length && name.indexOf(terms[0]) === 0) score -= 1;
      out.push({ i: i, score: score + (S.isFound(i.id) ? 3 : 0), area: area });
    });
    return out.sort(function (a, b) { return a.score - b.score || a.i.name.localeCompare(b.i.name, undefined, { numeric: true }); });
  }
  sInput.addEventListener('input', function () {
    if (!sInput.value.trim()) { sRes.hidden = true; return; }
    var all = search(sInput.value), hits = all.slice(0, 40);
    sRes.hidden = false;
    sRes.innerHTML = hits.length ? hits.map(function (h) {
      var i = h.i, s = D.sub(i.subcategory), f = S.isFound(i.id);
      return '<button data-id="' + U.esc(i.id) + '"' + (f ? ' class="is-found"' : '') + '>' + App.Icons.tile(App.Icons.look(s, i)) + '<span>' + U.esc(i.name) +
        '<small>' + U.esc(s.name) + (h.area ? ' · ' + U.esc(h.area) : '') + (noteOf(i.id) ? ' · 📝' : '') + '</small></span>' + (f ? '<em title="Found">✓</em>' : '') + '</button>';
    }).join('') + (all.length > hits.length ? '<p class="muted small pad">' + all.length + ' matches – type more to narrow it down</p>' : '')
      : '<p class="muted small pad">No matches · tip: <code>flamingo: ocean</code> searches one type</p>';
  });
  sRes.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-id]'); if (!b) return;
    sRes.hidden = true; reveal(b.dataset.id); closeSidebarMobile();
  });
  sInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { var b = sRes.querySelector('button[data-id]'); if (b) b.click(); }
    if (e.key === 'Escape') { sInput.value = ''; sRes.hidden = true; }
  });

  /* ---------------- editor ---------------- */
  var dlg = $('#editor'), form = $('#editorForm'), editing = null;
  function fillSubs(catId, subId) {
    var c = D.cat(catId);
    form.subcategory.innerHTML = c.subs.map(function (s) { return '<option value="' + s.id + '">' + U.esc(s.name) + '</option>'; }).join('');
    if (subId) form.subcategory.value = subId;
  }
  form.category.innerHTML = D.categories().map(function (c) { return '<option value="' + c.id + '">' + U.esc(c.name) + '</option>'; }).join('');
  form.category.onchange = function () { fillSubs(form.category.value); };

  function openEditor(item, coords) {
    editing = item || null;
    $('#editorTitle').textContent = item ? 'Edit marker' : 'New marker';
    $('#editorError').textContent = '';
    form.reset();
    var firstSub = Array.from(F.subs)[0] || 'cocaine-flamingos';
    var catId = item ? item.category : D.sub(firstSub).category;
    form.category.value = catId; fillSubs(catId, item ? item.subcategory : (D.sub(firstSub).category === catId ? firstSub : null));
    form.name.value = item ? item.name : '';
    form.id.value = item ? item.id : ''; form.id.readOnly = !!item;
    var c = item ? item.world : coords;
    form.x.value = c.x; form.y.value = c.y;
    form.location.value = item ? item.location : '';
    form.description.value = item ? item.description : '';
    form.hints.value = item ? item.hints.join('\n') : '';
    form.image.value = item ? item.image : '';
    form.verification.value = item && item.verification !== 'demo' ? item.verification : 'unverified';
    form.sourceLabel.value = item && item.source ? item.source.label : '';
    form.sourceUrl.value = item && item.source ? item.source.url : '';
    dlg.showModal();
    form.name.focus();
  }
  $('#editorCancel').onclick = function () { dlg.close(); };
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var id = form.id.value.trim();
    if (!editing && !id) {
      var base = form.subcategory.value + '-' + (U.slug(form.name.value) || 'item'), n = 1;
      id = base; while (D.get(id)) id = base + '-' + (++n);
    }
    if (!editing && D.get(id) && D.get(id).origin !== 'user' &&
        !confirm('ID "' + id + '" already exists in the base dataset. Override it with your version?')) return;
    var img = form.image.value.trim();
    if (img && !U.safeUrl(img)) { $('#editorError').textContent = 'Image must be a relative path or an https URL.'; return; }
    var raw = {
      id: id, name: form.name.value, subcategory: form.subcategory.value,
      world: { x: parseFloat(form.x.value), y: parseFloat(form.y.value) },
      location: form.location.value, description: form.description.value,
      hints: form.hints.value.split('\n'), image: img, verification: form.verification.value,
      source: { label: form.sourceLabel.value.trim(), url: form.sourceUrl.value.trim() }
    };
    var r = D.upsertUser(raw);
    if (r.error) { $('#editorError').textContent = r.error; return; }
    dlg.close();
    U.toast(editing ? 'Marker updated' : 'Marker added');
    reveal(id);
  });

  /* ---------------- tools ---------------- */
  $('#addMode').onclick = function () { M.setAddMode(!M.isAddMode()); closeSidebarMobile(); };
  $('#importBtn').onclick = function () { $('#fileImport').click(); };
  $('#fileImport').onchange = function (e) {
    var file = e.target.files[0]; e.target.value = ''; if (!file) return;
    U.readFile(file).then(function (text) {
      var list;
      if (/\.csv$/i.test(file.name)) list = D.parseCSV(text);
      else { var j = JSON.parse(text); list = Array.isArray(j) ? j : (j && Array.isArray(j.markers) ? j.markers : null); }
      if (!list) throw new Error('Expected a JSON array of markers or { "markers": [...] }');
      var r = D.importUser(list);
      U.toast('Imported: ' + r.added + ' added, ' + r.updated + ' updated' + (r.errors.length ? ', ' + r.errors.length + ' rejected' : ''));
      if (r.errors.length) alert('Rejected entries:\n\n' + r.errors.slice(0, 20).join('\n') + (r.errors.length > 20 ? '\n…' : ''));
    }).catch(function (err) { alert('Import failed: ' + err.message); });
  };
  $('#exportBtn').onclick = function () {
    var l = D.userMarkers();
    if (!l.length) { U.toast('You have no markers of your own to export yet'); return; }
    U.download('gta6-markers.json', JSON.stringify(l, null, 2));
  };
  $('#mapImgBtn').onclick = function () { $('#fileMap').click(); };
  $('#fileMap').onchange = function (e) {
    var file = e.target.files[0]; e.target.value = ''; if (!file) return;
    U.toast('Loading map image…');
    M.loadImageFile(file).then(function () { U.toast('Map layer replaced'); })
      .catch(function (err) { alert('Could not load that image: ' + (err && err.message || err)); });
  };
  $('#layerSwitch').addEventListener('click', function (e) { var b = e.target.closest('button[data-layer]'); if (b) M.setBase(b.dataset.layer); });
  $('#mapImgReset').onclick = function () { M.resetImage().then(function () { U.toast('Map layer reset'); }); };
  $('#progressExport').onclick = function () { U.download('gta6-progress-backup.json', S.exportJSON()); };
  $('#progressImport').onclick = function () { $('#fileProgress').click(); };
  $('#fileProgress').onchange = function (e) {
    var file = e.target.files[0]; e.target.value = ''; if (!file) return;
    if (!confirm('Restoring replaces your current progress with the backup. Continue?')) return;
    U.readFile(file).then(function (t) { S.importJSON(t); U.toast('Progress restored'); })
      .catch(function (err) { alert('Restore failed: ' + err.message); });
  };
  $('#sheetToggle').checked = App.Icons.usingSheet();
  $('#sheetToggle').onchange = function (e) { App.Icons.setSheet(e.target.checked); };

  /* ---------------- header / routing ---------------- */
  function renderPill() {
    var sh = D.shownPct(), pc = sh.pct, tr = D.trophies();
    var trDone = tr.filter(function (t) { return D.trophyProgress(t).done; }).length;
    $('#overallPill').innerHTML =
      '<a class="ov-item" href="#checklist" title="' + (sh.psn ? 'In-game 100% from PlayStation · site estimate ' + sh.est.toFixed(1) + '%' : 'In-game 100% estimate') + '"><span class="ring-sm" style="--p:' + pc.toFixed(1) + '"></span><b>' + pc.toFixed(sh.psn ? 0 : 1) + '%</b><small>' + (sh.psn ? 'In-game' : '100%') + '</small></a>' +
      '<a class="ov-item" href="#platinum" title="Trophies unlocked"><span class="medal m-platinum ov-medal"></span><b>' + trDone + '/' + tr.length + '</b><small>Trophies</small></a>';
  }
  function renderDataErrors() {
    var errs = D.errors();
    $('#dataErrors').textContent = errs.length ? errs.length + ' invalid entr' + (errs.length === 1 ? 'y was' : 'ies were') + ' skipped (see browser console).' : '';
  }

  var VIEWS = ['map', 'dashboard', 'checklist', 'platinum', 'missing', 'overlay', 'play'];
  function route() {
    var h = location.hash.slice(1) || 'map', slash = h.indexOf('/');
    var v = slash >= 0 ? h.slice(0, slash) : h, link = null;
    if (slash >= 0) { try { link = decodeURIComponent(h.slice(slash + 1)); } catch (e) { link = null; } }
    view = VIEWS.indexOf(v) >= 0 ? v : 'map';
    if (view === 'map' && link && link !== selected && D.get(link)) setTimeout(function () { reveal(link); }, 0);
    VIEWS.forEach(function (n) { $('#view-' + n).hidden = n !== view; });
    document.querySelectorAll('#tabs a').forEach(function (a) { a.classList.toggle('on', a.dataset.view === view); });
    document.body.dataset.view = view;
    if (view === 'map') setTimeout(M.invalidate, 0); else renderPage();
  }
  function renderPage() {
    if (view === 'map') return;
    V[view]($('#view-' + view), { reveal: reveal, frameSub: frameSub });
  }
  window.addEventListener('hashchange', route);

  function closeSidebarMobile() { if (window.innerWidth < 820) setPanel(false); }

  document.addEventListener('keydown', function (e) {
    if (e.target.matches('input, textarea, select') || dlg.open || e.defaultPrevented) return;
    /* Alt+1…6: switch tab (from any tab) */
    if (e.altKey && !e.ctrlKey && !e.metaKey && /^Digit[1-7]$/.test(e.code)) { e.preventDefault(); var to = VIEWS[+e.code.slice(5) - 1]; location.hash = '#' + to + (to === 'map' && selected ? '/' + encodeURIComponent(selected) : ''); return; }
    if (e.altKey) return;
    var quick = document.body.classList.contains('quick-on');
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'Z') && !quick) { e.preventDefault(); undoLast(); return; }
    if (e.key === 'Escape') { if (M.isAddMode()) M.setAddMode(false); else select(null); }
    if (e.key === '/' && (view === 'checklist' || view === 'platinum')) {
      var pq = document.querySelector(view === 'checklist' ? '.clf-q' : '.plf-q'); if (pq) { e.preventDefault(); pq.focus(); pq.select(); } return;
    }
    if (view !== 'map' || e.ctrlKey || e.metaKey) return;
    if (e.key === 'F' && e.shiftKey && selected) { foundAndNext(); return; }
    if ((e.key === 'f' || e.key === 'F') && selected) S.toggle(selected);
    if (e.key === 'j' || e.key === 'J') jumpNext();
    if (e.key === 'k' || e.key === 'K') jumpBack();
    if (e.key === 'h' || e.key === 'H') setStatus(F.status === 'todo' ? 'all' : 'todo');
    if ((e.key === 'n' || e.key === 'N') && !e.ctrlKey && !e.metaKey) setStatus(F.status === 'need' ? 'all' : 'need');
    if (e.key === '/') { e.preventDefault(); sInput.focus(); }
  });

  /* ---------------- sync: one DB drives every view ---------------- */
  function renderAll() {
    if (selected && !D.get(selected)) selected = null;
    renderTree(); renderMap(); renderPanel(); renderPill(); renderStatus(); renderDataErrors(); renderPage();
  }
  App.Images.subscribe(function (id) { if (id === selected || id == null) renderPanel(); });
  if (App.Activity) App.Activity.subscribe(function () { if (view === 'dashboard') renderPage(); });

  /* current task (OBS overlay) – indicator under the title + re-render pins */
  function renderFocusBar() {
    var el = $('#focusBar'), d = App.Focus.describe(); if (!el) return;
    if (!d) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    el.innerHTML = '<span class="fb-pin">' + App.Focus.PIN + '</span><div class="fb-t"><small>Current task</small><b>' + U.esc(d.title) + '</b>' +
      (d.next ? '<small class="fb-next">Next: ' + U.esc(d.next) + '</small>' : '') + '</div>' +
      '<span class="fb-n' + (d.done ? ' done' : '') + '">' + U.esc(d.curText) + (d.maxText ? ' / ' + U.esc(d.maxText) : '') + '</span>' +
      (App.Focus.get() && App.Focus.get().kind === 'sub' && !d.done ? '<button class="fb-route" data-route-sub="' + U.esc(App.Focus.get().id) + '" title="Route through the nearest unfound" aria-label="Plan a route"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="19" r="2.2"/><circle cx="18" cy="5" r="2.2"/><path d="M8.2 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.8"/></svg></button>' : '') +
      '<button class="fb-x" title="Clear current task" aria-label="Clear current task">✕</button>';
    el.querySelector('.fb-x').onclick = function () { App.Focus.clear(); };
    var go = el.querySelector('.fb-t'); go.onclick = function () {
      var f = App.Focus.get(); if (!f) return;
      if (f.kind === 'sub') { if (f.itemId && D.get(f.itemId)) reveal(f.itemId); else frameSub(f.id); }
      else if (f.kind === 'trophy') location.hash = '#platinum';
      else location.hash = '#checklist';
    };
  }
  App.Focus.subscribe(function () { renderFocusBar(); renderPanel(); renderPage(); });
  if (App.PSN) App.PSN.subscribe(function () { renderTree(); renderPill(); renderPage(); renderFocusBar(); });
  renderFocusBar();
  /* "Found: X – Undo" after marking a map marker (one click to fix a mis-click) */
  S.subscribe(function (ch) {
    if (ch.type !== 'found' || undoing) return;
    var it = D.get(ch.id); if (!it) return;
    U.toast((ch.value ? 'Found: ' : 'Not found: ') + it.name + '  (Ctrl+Z)', { label: 'Undo', fn: function () {
      var last = undoStack[undoStack.length - 1];
      if (last && last.id === ch.id && last.value === ch.value) undoStack.pop();
      undoing = true; S.setFound(ch.id, !ch.value); undoing = false;
    } }, 6000);
  });
  S.subscribe(function (ch) {
    renderTree(); renderPill(); renderStatus(); renderPanel(); renderPage();
    if (ch.type === 'found' && F.status === 'all') M.refresh(ch.id); else renderMap();
  });
  D.subscribe(renderAll);

  M.init($('#map'), {
    onSelect: function (id) { select(id, false); },
    onPick: function (c) { openEditor(null, c); },
    onBox: function (b, pt) { boxSelect(b, pt); },
    onContext: function (c) { if (!M.isAddMode()) U.copy(c.x + ', ' + c.y, 'Copied coordinates'); },
    onCursor: function (c, z) { $('#cursorCoords').textContent = 'X ' + c.x + ' m  Y ' + c.y + ' m  ·  Z' + z.toFixed(2); },
    onLayer: function (name) { document.querySelectorAll('#layerSwitch button').forEach(function (b) { b.classList.toggle('on', b.dataset.layer === name); }); },
    onAddMode: function (on) { $('#mapHint').hidden = !on; $('#addMode').classList.toggle('on', on); },
    onMove: function (id, c) {
      var raw = D.userMarkers().filter(function (m) { return m.id === id; })[0];
      if (!raw) {                       // approximate community marker -> make your own exact copy
        var it = D.get(id); if (!it) return;
        raw = JSON.parse(JSON.stringify(it)); delete raw.origin;
        raw.description = 'Position corrected in-game.';
      }
      delete raw.coords; raw.world = c; raw.approx = false; var r = D.upsertUser(raw);
      U.toast(r.error ? r.error : 'Moved ' + raw.name);
    }
  });

  /* Small API for add-ons (quick map mode) */
  App.UI = {
    view: function () { return view; },
    showSub: function (subId) { if (!F.subs.has(subId)) { F.subs.add(subId); saveF(); renderTree(); renderMap(); } },
    status: function () { return F.status; },
    select: select, reveal: reveal, openEditor: openEditor, next: jumpNext, note: noteOf, undo: undoLast
  };

  renderAll();
  route();
  setPanel(window.innerWidth >= 820);
})();
