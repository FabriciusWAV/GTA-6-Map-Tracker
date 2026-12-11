/* ==========================================================================
   CURRENT TASK ("focus") – what you are doing right now, for the OBS overlay
   Set it with any 📌 button (marker panel, 100% requirement, mission,
   checklist entry, trophy). Quick map mode sets it to its selected type.
   Stored in localStorage (gta6tracker.focus.v1) and backed up with the rest.
     { kind: 'sub' | 'req' | 'mission' | 'clitem' | 'trophy', id, itemId? }
   ========================================================================== */
App.Focus = (function () {
  var U = App.util, D = App.Data, S = App.Store, LS = 'gta6tracker.focus.v1', subs = new Set();
  var PIN = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M15 3 21 9l-2 2-1-1-4 4 1 5-2 2-4-4-5 5-1-1 5-5-4-4 2-2 5 1 4-4-1-1 2-2Z"/></svg>';

  function get() { var f = U.lsGet(LS, null); return f && f.kind && f.id ? f : null; }
  function emit() { subs.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } }); }
  function same(a, b) { return a && b && a.kind === b.kind && a.id === b.id && (a.itemId || '') === (b.itemId || ''); }

  function fmt(req, v) {
    if (req && req.unit === 'money') return '$' + Math.round(v).toLocaleString('en-US');
    if (req && req.unit === 'percent') return Math.round(v) + '%';
    return String(Math.round(v));
  }
  function reqForSub(subId) {
    var r = null; D.completion().groups.forEach(function (g) { g.items.forEach(function (x) { if (x.sub === subId && x.unit !== 'percent') r = x; }); });
    return r;
  }
  function findMission(id) {
    var M = window.GTA_MISSIONS, out = null; if (!M) return null;
    M.story.forEach(function (g) { g.missions.forEach(function (m) { if (m.id === id) out = { m: m, group: 'Chapter ' + g.chapter + ' – ' + g.title, list: g.missions }; }); });
    M.optional.forEach(function (g) { g.missions.forEach(function (m) { if (m.id === id) out = { m: m, group: g.group, list: g.missions }; }); });
    return out;
  }
  function findCl(id) {
    var C = window.GTA_CHECKLISTS, out = null; if (!C) return null;
    Object.keys(C.lists).forEach(function (k) { C.lists[k].items.forEach(function (x) { if (x.id === id) out = { x: x, list: C.lists[k] }; }); });
    return out;
  }
  function icon(sub) {
    var look = App.Icons.look(sub);
    return { color: look.bg, fg: look.fg, sheet: look.sheet || null, svg: look.sheet ? '' : App.Icons.svg(look.glyph) };
  }

  /* everything the overlay / indicator needs, already formatted */
  function describe(f) {
    f = f || get(); if (!f) return null;
    var d = null, cur, max;
    if (f.kind === 'sub') {
      var sub = D.sub(f.id); if (!sub) return null;
      var req = reqForSub(sub.id), p = D.subProgress(sub.id);
      if (req) { var rp = D.reqProgress(req); cur = Math.min(rp.cur, req.target); max = req.target; } else { cur = p.found; max = p.total || p.mapped; }
      d = { kind: 'sub', label: D.cat(sub.category).name, title: sub.name, cur: cur, max: max, curText: String(Math.round(cur)), maxText: String(max), icon: icon(sub) };
      var it = f.itemId && D.get(f.itemId);
      if (it) {
        d.next = it.name; d.nextDone = S.isFound(it.id);
        d.hint = String(it.description || it.location || '').slice(0, 140);
        d.thumb = it.images && it.images[0] ? it.images[0].thumbnailUrl : '';
      }
    } else if (f.kind === 'req') {
      var r = D.reqById(f.id); if (!r) return null;
      var q = D.reqProgress(r), s2 = r.sub && D.sub(r.sub);
      d = { kind: 'req', label: '100% requirement', title: r.name, cur: Math.min(q.cur, r.target), max: r.target, curText: fmt(r, Math.min(q.cur, r.target)), maxText: fmt(r, r.target),
            icon: s2 ? icon(s2) : { color: '#3a404b', fg: '#fff', svg: App.Icons.svg('check') } };
    } else if (f.kind === 'mission') {
      var mm = findMission(f.id); if (!mm) return null;
      var dn = mm.list.filter(function (m) { return S.isFound(m.id); }).length;
      d = { kind: 'mission', label: mm.group, title: mm.m.name, cur: dn, max: mm.list.length, curText: String(dn), maxText: String(mm.list.length),
            done: S.isFound(mm.m.id), icon: { color: '#d4568c', fg: '#fff', svg: App.Icons.svg('book') } };
      if (mm.m.missable) d.hint = 'Time-limited: ' + mm.m.missable;
    } else if (f.kind === 'clitem') {
      var cc = findCl(f.id); if (!cc) return null;
      var counted = cc.list.items.filter(function (x) { return x.counts !== false; });
      var dc = counted.filter(function (x) { return S.isFound(x.id); }).length;
      d = { kind: 'clitem', label: cc.list.title, title: cc.x.name, cur: dc, max: counted.length, curText: String(dc), maxText: String(counted.length),
            done: S.isFound(cc.x.id), icon: { color: '#3d74ad', fg: '#fff', svg: App.Icons.svg('check') } };
    } else if (f.kind === 'trophy') {
      var t = D.trophies().filter(function (x) { return x.id === f.id; })[0]; if (!t) return null;
      var tp = D.trophyProgress(t);
      d = { kind: 'trophy', label: 'Trophy · ' + (t.grade || 'bronze'), title: t.name, cur: tp.cur, max: tp.max,
            curText: tp.manual ? (tp.done ? '✓' : '—') : String(Math.round(tp.cur)).replace(/\B(?=(\d{3})+(?!\d))/g, ','),
            maxText: tp.manual ? '' : String(tp.max).replace(/\B(?=(\d{3})+(?!\d))/g, ','),
            done: tp.done, hint: t.description, medal: t.grade || 'bronze' };
    }
    if (d && d.done == null) d.done = d.max > 0 && d.cur >= d.max;
    return d;
  }

  function set(f) { if (!f) return clear(); U.lsSet(LS, f); emit(); U.toast('Current task: ' + ((describe(f) || {}).title || '')); }
  function clear() { try { localStorage.removeItem(LS); } catch (e) {} emit(); }

  /* 📌 button markup used everywhere; one delegated click handler below */
  function pin(kind, id, itemId, label) {
    var f = { kind: kind, id: id, itemId: itemId || '' }, on = same(get(), f);
    return '<button class="pin' + (on ? ' on' : '') + '" data-focus-kind="' + kind + '" data-focus-id="' + U.esc(id) + '"' +
      (itemId ? ' data-focus-item="' + U.esc(itemId) + '"' : '') + ' title="' + (on ? 'Current task (click to clear)' : (window.GTA_HOSTED ? 'Set as current task' : 'Set as current task (OBS overlay)')) + '">' +
      PIN + (label ? '<span>' + label + '</span>' : '') + '</button>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-focus-kind]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var f = { kind: b.dataset.focusKind, id: b.dataset.focusId, itemId: b.dataset.focusItem || '' };
    if (same(get(), f)) clear(); else set(f);
  }, true);

  /* progress changes can change the description (counts, done).
     When the pinned "next" marker gets found, move on to the nearest one still missing. */
  S.subscribe(function () {
    var f = get(); if (!f) return;
    if (f.kind === 'sub' && f.itemId && S.isFound(f.itemId)) {
      var from = D.get(f.itemId), best = null, bd = Infinity;
      if (from) D.items().forEach(function (i) {
        if (i.subcategory !== f.id || S.isFound(i.id)) return;
        var dd = Math.hypot(i.world.x - from.world.x, i.world.y - from.world.y); if (dd < bd) { bd = dd; best = i; }
      });
      f.itemId = best ? best.id : '';
      U.lsSet(LS, f);
    }
    emit();
  });

  return { get: get, set: set, clear: clear, describe: describe, pin: pin, PIN: PIN,
           subscribe: function (fn) { subs.add(fn); return function () { subs.delete(fn); }; } };
})();
