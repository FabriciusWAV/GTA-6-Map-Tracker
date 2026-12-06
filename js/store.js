/* ==========================================================================
   SHARED PROGRESS DATABASE
   One store for map, dashboard, 100% checklist and Platinum tracker.
   Every view subscribes to it, so marking an item found anywhere updates
   every progress indicator everywhere (also across open browser tabs).
   Keyed by marker id -> found timestamp.
   ========================================================================== */
App.Store = (function () {
  var U = App.util;
  var KEY = 'gta6tracker.progress.v1';
  var subs = new Set();
  var state = load();
  /* old approximate marker ids -> IGN ids (data/ign-migration.js): moves 'found' once */
  (function migrate() {
    var M = window.GTA_ID_MIGRATION || {}, n = 0;
    Object.keys(state.found).forEach(function (old) {
      var nu = M[old]; if (!nu) return;
      if (!state.found[nu]) state.found[nu] = state.found[old];
      delete state.found[old]; n++;
    });
    if (n) { U.lsSet(KEY, state); console.info('[progress] migrated ' + n + ' found markers to IGN ids'); }
  })();

  function clean(obj) {
    var out = {};
    if (obj && typeof obj === 'object') {
      Object.keys(obj).forEach(function (k) { var v = +obj[k]; if (v > 0) out[String(k)] = v; });
    }
    return out;
  }
  /* removed: 'f:<id>' / 't:<id>' -> when it was unticked; countersAt: counter id -> when it was set.
     These timestamps let two browsers (or ports) merge their progress without undoing each other. */
  function norm(s) {
    s = s || {};
    return { version: 1, found: clean(s.found), trophies: clean(s.trophies), counters: clean(s.counters),
             removed: clean(s.removed), countersAt: clean(s.countersAt) };
  }
  function load() { return norm(U.lsGet(KEY, null)); }
  function save() { U.lsSet(KEY, state); }
  function emit(change) {
    subs.forEach(function (f) { try { f(change); } catch (e) { console.error(e); } });
  }

  window.addEventListener('storage', function (e) {
    if (e.key === KEY) { state = load(); emit({ type: 'sync' }); }
  });

  /* newest action wins per item: found-at vs unticked-at; counters by when they were set */
  function merge(a, b) {
    a = norm(a); b = norm(b);
    var o = norm({});
    Object.keys(a.removed).concat(Object.keys(b.removed)).forEach(function (k) { o.removed[k] = Math.max(a.removed[k] || 0, b.removed[k] || 0); });
    [['found', 'f:'], ['trophies', 't:']].forEach(function (x) {
      var key = x[0], pre = x[1];
      Object.keys(a[key]).concat(Object.keys(b[key])).forEach(function (id) {
        var ts = Math.max(a[key][id] || 0, b[key][id] || 0);
        if (ts > (o.removed[pre + id] || 0)) { o[key][id] = ts; delete o.removed[pre + id]; }
      });
    });
    Object.keys(a.counters).concat(Object.keys(b.counters), Object.keys(a.countersAt), Object.keys(b.countersAt)).forEach(function (id) {
      var ta = a.countersAt[id] || 0, tb = b.countersAt[id] || 0;
      var v = ta === tb ? Math.max(a.counters[id] || 0, b.counters[id] || 0) : (ta > tb ? a.counters[id] : b.counters[id]) || 0;
      if (v) o.counters[id] = v;
      if (ta || tb) o.countersAt[id] = Math.max(ta, tb);
    });
    return o;
  }

  return {
    merge: merge,
    isFound: function (id) { return !!state.found[id]; },
    foundAt: function (id) { return state.found[id] || null; },
    setFound: function (id, v) {
      if (v) { state.found[id] = Date.now(); delete state.removed['f:' + id]; }
      else { delete state.found[id]; state.removed['f:' + id] = Date.now(); }
      save(); emit({ type: 'found', id: id, value: !!v });
    },
    toggle: function (id) { this.setFound(id, !this.isFound(id)); },
    /* many at once (area selection): one save, one change event { type: 'foundMany', ids, value } */
    setFoundMany: function (ids, v) {
      var now = Date.now(), changed = [];
      ids.forEach(function (id) {
        if (!!state.found[id] === !!v) return;
        if (v) { state.found[id] = now; delete state.removed['f:' + id]; }
        else { delete state.found[id]; state.removed['f:' + id] = now; }
        changed.push(id);
      });
      if (!changed.length) return changed;
      save(); emit({ type: 'foundMany', ids: changed, value: !!v });
      return changed;
    },
    recent: function (n) {
      return Object.keys(state.found).map(function (k) { return [k, state.found[k]]; })
        .sort(function (a, b) { return b[1] - a[1]; }).slice(0, n);
    },

    isTrophyManual: function (id) { return !!state.trophies[id]; },
    setTrophyManual: function (id, v) {
      if (v) { state.trophies[id] = Date.now(); delete state.removed['t:' + id]; }
      else { delete state.trophies[id]; state.removed['t:' + id] = Date.now(); }
      save(); emit({ type: 'trophy', id: id, value: !!v });
    },

    count: function (id) { return state.counters[id] || 0; },
    setCount: function (id, n) {
      n = Math.max(0, Math.round(+n || 0));
      if (n) state.counters[id] = n; else delete state.counters[id];
      state.countersAt[id] = Date.now();
      save(); emit({ type: 'counter', id: id, value: n });
    },

    exportJSON: function () { return JSON.stringify(Object.assign({ app: window.GTA_APP_VERSION }, state), null, 2); },
    importJSON: function (text) {
      var o = JSON.parse(text);
      if (!o || typeof o.found !== 'object') throw new Error('Not a progress backup file');
      state = norm(o);
      save(); emit({ type: 'bulk' });
    },
    /* merge progress from another browser / the server backup; returns true if anything changed */
    get: function () { return JSON.parse(JSON.stringify(state)); },
    mergeIn: function (other) {
      var m = App.Store.merge(state, norm(other));
      if (JSON.stringify(m) === JSON.stringify(state)) return false;
      state = m; save(); emit({ type: 'bulk' }); return true;
    },

    subscribe: function (f) { subs.add(f); return function () { subs.delete(f); }; }
  };
})();
