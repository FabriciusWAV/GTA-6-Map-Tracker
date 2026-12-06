/* ==========================================================================
   MARKER REGISTRY
   Merges: data/markers.js (verified base) + demo set (if on) + user markers
   (added on the map or imported; stored in the browser). User entries with
   the same id override base entries. Validates every record.
   ========================================================================== */
App.Data = (function () {
  var VERB_OF = {};
  [['Completed', 'story-missions optional-missions stranger-missions illegal-operations races race-challenges drone-trials shooting-ranges golf-courses pool-tables basketball-hoops arcades meditation-spots stunts'],
   ['Robbed', 'bank-jobs payday-loans smash-n-grabs vaults stick-ups'],
   ['Unlocked', 'fences'],
   ['Bought', 'garages'],
   ['Collected', 'collectible-cards magazines unique-playlists']].forEach(function (v) {
    v[1].split(' ').forEach(function (id) { VERB_OF[id] = v[0]; });
  });
  var U = App.util, S = App.Store, cfg = window.GTA_CONFIG;
  var LS_USER = 'gta6tracker.userMarkers.v1', LS_DEMO = 'gta6tracker.demo';
  var VERIF = ['verified', 'community', 'unverified', 'demo'];

  var catById = {}, subById = {};
  cfg.categories.forEach(function (c) {
    catById[c.id] = c;
    c.subs.forEach(function (s) { s.category = c.id; subById[s.id] = s; });
  });

  var items = [], byId = new Map(), subs = new Set(), lastErrors = [], external = {};

  /* -> game coordinates in metres. world{} wins; legacy poster-normalized coords{} are converted. */
  var LIMIT = 16384;
  function num(v) { return v !== '' && v != null && isFinite(v); }
  function toWorld(m) {
    if (m.world && num(m.world.x) && num(m.world.y)) return { x: +m.world.x, y: +m.world.y };
    var p = cfg.map.poster.world;
    if (m.coords && num(m.coords.x) && num(m.coords.y))
      return { x: p.minX + m.coords.x * (p.maxX - p.minX), y: p.maxY - m.coords.y * (p.maxY - p.minY) };
    return null;
  }

  function normalize(raw, origin) {
    if (!raw || typeof raw !== 'object') return { error: 'Entry is not an object' };
    var id = String(raw.id || '').trim();
    if (!id) return { error: 'Entry without id ("' + (raw.name || '?') + '")' };
    var sub = subById[raw.subcategory];
    if (!sub) return { error: id + ': unknown subcategory "' + raw.subcategory + '"' };
    if (raw.category && raw.category !== sub.category)
      return { error: id + ': subcategory "' + sub.id + '" is not in category "' + raw.category + '"' };
    var name = String(raw.name || '').trim();
    if (!name) return { error: id + ': missing name' };
    var c = toWorld(raw);
    if (!c) return { error: id + ': missing position – world {x,y} in metres (or poster coords {x,y} 0–1)' };
    if (Math.abs(c.x) > LIMIT || Math.abs(c.y) > LIMIT) return { error: id + ': position outside the map (±16384 m)' };

    var hints = Array.isArray(raw.hints) ? raw.hints : (raw.hints ? String(raw.hints).split('|') : []);
    var source = raw.source;
    if (typeof source === 'string') source = source ? { label: source, url: /^https?:\/\//i.test(source) ? source : '' } : null;
    if (source && typeof source === 'object') source = { label: String(source.label || source.url || ''), url: String(source.url || '') };

    return {
      item: {
        id: id, name: name, category: sub.category, subcategory: sub.id,
        world: { x: Math.round(c.x), y: Math.round(c.y) },
        description: String(raw.description || ''),
        location: String(raw.location || ''),
        hints: hints.map(function (h) { return String(h).trim(); }).filter(Boolean),
        image: String(raw.image || ''),
        verification: VERIF.indexOf(raw.verification) >= 0 ? raw.verification : 'unverified',
        source: source && (source.label || source.url) ? source : null,
        approx: !!raw.approx,
        near: typeof raw.near === 'string' ? raw.near : '',
        set: typeof raw.set === 'string' ? raw.set : '',
        images: (Array.isArray(raw.images) ? raw.images : []).map(function (r) {
          var url = r && U.safeUrl(r.url || r.imageUrl); if (!url) return null;
          return { url: url, thumbnailUrl: U.safeUrl(r.thumbnailUrl) || url, imageSource: String(r.imageSource || ''), imageAttribution: String(r.imageAttribution || ''),
                   caption: String(r.caption || ''), verificationStatus: String(r.verificationStatus || 'unverified'), spoiler: !!r.spoiler };
        }).filter(Boolean),
        wiki: typeof raw.wiki === 'string' && /^https:\/\/www\.ign\.com\//.test(raw.wiki) ? raw.wiki : '',
        blip: typeof raw.blip === 'string' ? raw.blip : '',
        /* on the map but not part of 100% (e.g. an Ultimate Edition bonus): left out of every count */
        extra: typeof raw.extra === 'string' ? raw.extra : '',
        /* gang operations: IGN's named safes inside ({ id, name: 'Office Safe' }) – codes in data/safe-codes.js */
        safes: (Array.isArray(raw.safes) ? raw.safes : []).filter(function (s) { return s && s.id; })
          .map(function (s) { return { id: String(s.id), name: String(s.name || 'Safe') }; }),
        origin: origin
      }
    };
  }

  function strip(item) {
    var o = {}; Object.keys(item).forEach(function (k) { if (k !== 'origin') o[k] = item[k]; }); return o;
  }

  function isDemo() { return !!U.lsGet(LS_DEMO, false); }
  function userList() { var l = U.lsGet(LS_USER, []); return Array.isArray(l) ? l : []; }

  function rebuild() {
    var map = new Map(), errors = [], retired = window.GTA_RETIRED_MARKERS || {};
    function add(list, origin) {
      (list || []).forEach(function (r) {
        if (r && retired[r.id]) return;          // data/config.js: left out on purpose
        var n = normalize(r, origin);
        if (n.error) errors.push(n.error); else map.set(n.item.id, n.item);
      });
    }
    add(window.GTA_MARKERS, 'base');
    Object.keys(external).forEach(function (k) { add(external[k], 'base'); });
    add(userList(), 'user');
    byId = map; items = Array.from(map.values()); lastErrors = errors;
    if (errors.length) console.warn('[markers] skipped invalid entries:', errors);
    subs.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
  }

  function saveUser(list) { if (U.lsSet(LS_USER, list)) rebuild(); }

  function upsertMany(raws) {
    var list = userList(), idx = {}, res = { added: 0, updated: 0, errors: [] };
    list.forEach(function (m, i) { idx[m.id] = i; });
    raws.forEach(function (r) {
      var n = normalize(r, 'user');
      if (n.error) { res.errors.push(n.error); return; }
      var clean = strip(n.item);
      if (idx[clean.id] != null) { list[idx[clean.id]] = clean; res.updated++; }
      else { idx[clean.id] = list.length; list.push(clean); if (byId.has(clean.id)) res.updated++; else res.added++; }
    });
    if (res.added || res.updated) saveUser(list);
    return res;
  }

  function parseCSV(text) {
    var rows = [], row = [], f = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(f); f = ''; }
      else if (ch === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
      else if (ch !== '\r') f += ch;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    if (!rows.length) return [];
    var keys = rows[0].map(function (s) { return s.trim().toLowerCase(); });
    return rows.slice(1).filter(function (r) { return r.some(function (v) { return v.trim(); }); }).map(function (r) {
      var o = {}; keys.forEach(function (k, i) { o[k] = (r[i] == null ? '' : r[i]).trim(); });
      return {
        id: o.id, name: o.name, category: o.category, subcategory: o.subcategory,
        coords: o.x !== '' && o.x != null && o.y !== '' && o.y != null ? { x: parseFloat(o.x), y: parseFloat(o.y) } : undefined,
        world: o.world_x && o.world_y ? { x: parseFloat(o.world_x), y: parseFloat(o.world_y) } : undefined,
        description: o.description, location: o.location, hints: o.hints, image: o.image,
        verification: o.verification,
        source: o.source_url ? { label: o.source || o.source_url, url: o.source_url } : o.source
      };
    });
  }

  function progressOf(list, total) {
    var found = list.filter(function (i) { return S.isFound(i.id); }).length;
    return { found: found, mapped: list.length, total: total != null ? total : list.length };
  }

  rebuild();

  return {
    /* only groups/subcategories that count toward 100% or a trophy (hidden:true filtered out) */
    categories: function () {
      return cfg.categories.filter(function (c) { return !c.hidden; }).map(function (c) {
        var o = {}; for (var k in c) o[k] = c[k];
        o.subs = c.subs.filter(function (s) { return !s.hidden; }); return o;
      }).filter(function (c) { return c.subs.length; });
    },
    /* what "done" is called for a type: races are Completed, banks Robbed, flamingos Found …
       verb(subId) -> { done, not, mark, lower } */
    verb: function (subId) {
      var w = VERB_OF[subId] || 'Found';
      return { done: w, not: 'Not ' + w.toLowerCase(), mark: 'Mark as ' + w, lower: w.toLowerCase() };
    },
    shown: function (subId) { var s = subById[subId]; return !!s && !s.hidden && !catById[s.category].hidden; },
    cat: function (id) { return catById[id]; },
    sub: function (id) { return subById[id]; },
    items: function () { return items; },
    get: function (id) { return byId.get(id); },
    errors: function () { return lastErrors; },
    verifLabel: function (v) { return { verified: 'Verified', community: 'Community', unverified: 'Unverified', demo: 'DEMO – fake' }[v] || v; },

    isDemo: isDemo,
    setDemo: function (on) { U.lsSet(LS_DEMO, !!on); rebuild(); },

    upsertUser: function (raw) { var r = upsertMany([raw]); return r.errors.length ? { error: r.errors[0] } : { ok: true }; },
    importUser: upsertMany,
    removeUser: function (id) { saveUser(userList().filter(function (m) { return m.id !== id; })); },
    userMarkers: function () { return userList(); },
    parseCSV: parseCSV,

    setExternal: function (key, list) { external[key] = list; rebuild(); },
    tracked: function (subId) { return subById[subId] && subById[subId].track !== false; },

    subProgress: function (subId) {
      var s = subById[subId];
      var list = items.filter(function (i) { return i.subcategory === subId && !i.extra; });
      var p = progressOf(list, null);
      if (s.total != null) p.total = Math.max(s.total, p.mapped);
      return p;
    },
    catProgress: function (catId) {
      var self = this, acc = { found: 0, mapped: 0, total: 0 };
      catById[catId].subs.forEach(function (s) {
        if (s.track === false) return;
        var p = self.subProgress(s.id); acc.found += p.found; acc.mapped += p.mapped; acc.total += p.total;
      });
      return acc;
    },
    overall: function () {
      var self = this, acc = { found: 0, mapped: 0, total: 0 };
      cfg.categories.forEach(function (c) {
        var p = self.catProgress(c.id); acc.found += p.found; acc.mapped += p.mapped; acc.total += p.total;
      });
      return acc;
    },

    /* ---------- 100% completion (data/completion.js) ---------- */
    completion: function () { return window.GTA_COMPLETION || { groups: [] }; },
    reqById: function (id) {
      var r = null; this.completion().groups.forEach(function (g) { g.items.forEach(function (it) { if (it.id === id) r = it; }); });
      return r;
    },
    /* progress of one requirement: max(found markers in its subcategory, manual counter) */
    reqProgress: function (req) {
      var mapped = 0, found = 0;
      if (req.sub) {                    // req.also: more types that count for it (bank jobs = banks + vaults)
        var subsOf = [req.sub].concat(req.also || []);
        var list = items.filter(function (i) { return subsOf.indexOf(i.subcategory) >= 0 && !i.extra; });
        mapped = list.length; found = list.filter(function (i) { return S.isFound(i.id); }).length;
      }
      if (req.setsOf) {                 // count complete sets (every item of the set found)
        var sets = {};
        items.forEach(function (i) { if (i.subcategory === req.setsOf && i.set && !i.extra) { var g = sets[i.set] = sets[i.set] || [0, 0]; g[0]++; if (S.isFound(i.id)) g[1]++; } });
        /* setAny: copies of one title – a set counts once any of them is found */
        found = Object.keys(sets).filter(function (k) { return req.setAny ? sets[k][1] > 0 : sets[k][1] === sets[k][0]; }).length; mapped = Object.keys(sets).length;
      }
      if (req.list) {                          // mission list or other checklist
        var CL = window.GTA_CHECKLISTS && window.GTA_CHECKLISTS.lists[req.list];
        var ids = CL ? CL.items.filter(function (x) { return x.counts !== false; }).map(function (x) { return x.id; })
                     : (window.GTA_MISSIONS ? window.GTA_MISSIONS.ids(req.list) : []);
        mapped = ids.length; found = ids.filter(function (id) { return S.isFound(id); }).length;
      }
      var manual = S.count(req.id);
      var psn = App.PSN && App.PSN.reqValue ? App.PSN.reqValue(req.id) : null;   // the game's own count, via PlayStation trophies
      var listPct = req.list && mapped ? Math.round(found / mapped * 1000) / 10 : 0;
      var cur = req.unit === 'percent' ? Math.max(manual, listPct, psn || 0) : Math.max(found, manual, psn || 0);
      return { cur: cur, found: found, mapped: mapped, manual: manual, psn: psn, target: req.target,
               frac: Math.min(1, req.target ? cur / req.target : 0), done: cur >= req.target };
    },
    completionScore: function () {
      var self = this, score = 0, weight = 0, done = 0, n = 0;
      this.completion().groups.forEach(function (g) { g.items.forEach(function (r) {
        var p = self.reqProgress(r); score += r.weight * p.frac; weight += r.weight; n++; if (p.done) done++;
      }); });
      return { pct: weight ? score / weight * 100 : 0, done: done, total: n };
    },

    /* the % to show: the game's own 100% from PlayStation (A Long Road) when connected, else our estimate */
    shownPct: function () {
      var est = this.completionScore().pct, g = App.PSN && App.PSN.inGamePct ? App.PSN.inGamePct() : null;
      return g != null ? { pct: +g, psn: true, est: est } : { pct: est, psn: false, est: est };
    },
    trophies: function () {
      return window.GTA_TROPHIES || [];
    },
    trophyProgress: function (t, _depth) {
      var self = this, r = t.requirement || { type: 'manual' }, ids;
      if (r.type === 'manual') {
        var d = S.isTrophyManual(t.id); return { cur: d ? 1 : 0, max: 1, done: d, manual: true };
      }
      if (r.type === 'strands') {      // completed Strangers & Freaks questlines (optional mission list)
        var strands = window.GTA_MISSIONS ? window.GTA_MISSIONS.optional.filter(function (g) { return g.strand; }) : [];
        var sd = strands.filter(function (g) { return g.missions.every(function (m) { return S.isFound(m.id); }); }).length;
        var smax = r.count || strands.length;
        return { cur: Math.min(sd, smax), max: smax, done: sd >= smax };
      }
      if (r.type === 'allTrophies') {
        if (_depth) return { cur: 0, max: 1, done: false };
        var others = self.trophies().filter(function (x) { return x.id !== t.id && (x.requirement || {}).type !== 'allTrophies'; });
        var c = others.filter(function (x) { return self.trophyProgress(x, 1).done; }).length;
        return { cur: c, max: others.length, done: others.length > 0 && c === others.length };
      }
      if (r.type === 'completion') {
        var sc = self.completionScore(); return { cur: Math.floor(sc.pct), max: 100, done: sc.pct >= 99.999 };
      }
      if (r.type === 'goal') {
        var req = self.reqById(r.id); if (!req) return { cur: 0, max: r.count || 1, done: false };
        var gp = self.reqProgress(req), gm = r.count || req.target;
        return { cur: Math.min(gp.cur, gm), max: gm, done: gp.cur >= gm, goal: req.id };
      }
      var keys = [].concat(r.ids || r.id || []);
      if (r.type === 'subcategory') ids = items.filter(function (i) { return keys.indexOf(i.subcategory) >= 0; }).map(function (i) { return i.id; });
      else if (r.type === 'category') ids = items.filter(function (i) { return keys.indexOf(i.category) >= 0; }).map(function (i) { return i.id; });
      else ids = keys;
      var cur = ids.filter(function (id) { return S.isFound(id); }).length;
      var max = r.count || ids.length;
      return { cur: Math.min(cur, max), max: max, done: max > 0 && cur >= max };
    },

    subscribe: function (f) { subs.add(f); return function () { subs.delete(f); }; },
    reload: rebuild
  };
})();
