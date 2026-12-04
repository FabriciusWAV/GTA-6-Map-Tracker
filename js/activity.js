/* ==========================================================================
   ACTIVITY LOG – the last 200 things you changed (found / not found, area
   selections, trophies ticked by hand, counters), each with its own Undo.
   Shown on the Dashboard. Stored in gta6tracker.activity.v1 (backed up).
   ========================================================================== */
App.Activity = (function () {
  var U = App.util, D = App.Data, S = App.Store;
  var LS = 'gta6tracker.activity.v1', MAX = 200;
  var log = U.lsGet(LS, []); if (!Array.isArray(log)) log = [];
  var counts = JSON.parse(JSON.stringify(S.get().counters || {}));
  var undoing = false, subs = new Set();

  /* names of missions and checklist entries (they are not map markers) */
  var listNames = {};
  (function () {
    var MS = window.GTA_MISSIONS;
    if (MS) [].concat(MS.story || [], MS.optional || []).forEach(function (g) {
      (g.missions || []).forEach(function (m) { listNames[m.id] = { name: m.name, kind: 'Mission' }; });
    });
    var CL = window.GTA_CHECKLISTS;
    if (CL) Object.keys(CL.lists).forEach(function (k) {
      CL.lists[k].items.forEach(function (m) { listNames[m.id] = { name: m.name, kind: CL.lists[k].title }; });
    });
  })();

  function save() { U.lsSet(LS, log); subs.forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); if (App.Backup) App.Backup.schedule(); }
  function add(e) {
    e.t = Date.now(); if (undoing) e.u = 1;
    log.unshift(e); if (log.length > MAX) log.length = MAX;
    save();
  }

  S.subscribe(function (ch) {
    if (ch.type === 'found') add({ k: 'found', id: ch.id, v: ch.value ? 1 : 0 });
    else if (ch.type === 'foundMany') add({ k: 'many', ids: ch.ids, v: ch.value ? 1 : 0 });
    else if (ch.type === 'trophy') add({ k: 'trophy', id: ch.id, v: ch.value ? 1 : 0 });
    else if (ch.type === 'counter') {
      var prev = counts[ch.id] || 0; counts[ch.id] = ch.value;
      if (prev === ch.value) return;
      /* +/- clicks in a row on the same counter become one entry */
      var last = log[0];
      if (last && last.k === 'counter' && last.id === ch.id && !last.undone && !undoing && Date.now() - last.t < 60000) {
        last.v = ch.value; last.t = Date.now();
        if (last.v === last.p) log.shift();
        save(); return;
      }
      add({ k: 'counter', id: ch.id, v: ch.value, p: prev });
    } else if (ch.type === 'bulk' || ch.type === 'sync') counts = JSON.parse(JSON.stringify(S.get().counters || {}));
  });

  function describe(e) {
    var it, n;
    if (e.k === 'found') {
      it = D.get(e.id);
      if (it) return { what: it.name, kind: D.sub(it.subcategory).name, verb: e.v ? D.verb(it.subcategory).done : D.verb(it.subcategory).not, reveal: it.id };
      n = listNames[e.id] || { name: e.id, kind: 'Entry' };
      return { what: n.name, kind: n.kind, verb: e.v ? 'Ticked' : 'Unticked' };
    }
    if (e.k === 'many') {
      var subsSeen = {};
      e.ids.forEach(function (id) { var x = D.get(id); if (x) subsSeen[D.sub(x.subcategory).name] = 1; });
      return { what: e.ids.length + ' markers', kind: Object.keys(subsSeen).slice(0, 3).join(', ') + (Object.keys(subsSeen).length > 3 ? '…' : ''),
               verb: e.v ? 'Area: done' : 'Area: not done' };
    }
    if (e.k === 'trophy') {
      var t = D.trophies().filter(function (x) { return x.id === e.id; })[0];
      return { what: t ? t.name : e.id, kind: 'Trophy', verb: e.v ? 'Unlocked' : 'Locked' };
    }
    var r = D.reqById(e.id);
    return { what: r ? r.name : e.id, kind: 'Counter', verb: e.p + ' → ' + e.v };
  }

  function undo(i) {
    var e = log[i]; if (!e || e.undone) return;
    undoing = true;
    try {
      if (e.k === 'found') S.setFound(e.id, !e.v);
      else if (e.k === 'many') S.setFoundMany(e.ids, !e.v);
      else if (e.k === 'trophy') S.setTrophyManual(e.id, !e.v);
      else if (e.k === 'counter') S.setCount(e.id, e.p);
    } finally { undoing = false; }
    e.undone = 1; save();
    U.toast('Undone: ' + describe(e).what);
  }

  function html(n) {
    var list = log.slice(0, n || 50);
    if (!list.length) return '<p class="muted">Nothing yet — your changes show up here, each with an Undo.</p>';
    var day = '';
    return '<ul class="act-list">' + list.map(function (e, i) {
      var d = describe(e), dk = new Date(e.t).toDateString(), head = '';
      if (dk !== day) { day = dk; head = '<li class="act-day">' + new Date(e.t).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' }) + '</li>'; }
      return head + '<li class="act' + (e.undone ? ' undone' : '') + '">' +
        '<span class="act-time">' + new Date(e.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '</span>' +
        '<span class="act-verb' + (e.v ? ' on' : '') + '">' + (e.u ? '↺ ' : '') + U.esc(d.verb) + '</span>' +
        '<span class="act-what">' + (d.reveal ? '<button class="link" data-reveal="' + U.esc(d.reveal) + '">' + U.esc(d.what) + '</button>' : '<b>' + U.esc(d.what) + '</b>') +
          (d.kind ? '<small>' + U.esc(d.kind) + '</small>' : '') + '</span>' +
        (e.undone ? '<span class="act-undo muted small">undone</span>' : '<button class="act-undo" data-act-undo="' + i + '">Undo</button>') +
        '</li>';
    }).join('') + '</ul>';
  }

  window.addEventListener('storage', function (e) { if (e.key === LS) { log = U.lsGet(LS, []) || []; subs.forEach(function (f) { f(); }); } });

  return { html: html, undo: undo, list: function () { return log.slice(); }, subscribe: function (f) { subs.add(f); } };
})();
