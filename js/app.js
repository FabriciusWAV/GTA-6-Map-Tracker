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
    collapsed: saved.collapsed || {},
    hidKinds: saved.hidKinds && typeof saved.hidKinds === 'object' ? saved.hidKinds : {}   // { stunts: ['Knife Flight'] }
  };
  function kindHidden(i) { var h = F.hidKinds[i.subcategory]; return !!(h && h.length && h.indexOf(App.Icons.kindOf(i)) >= 0); }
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
  function saveF() { U.lsSet(LS_F, { subs: Array.from(F.subs), known: allSubIds(), status: F.status, collapsed: F.collapsed, hidKinds: F.hidKinds }); if (presets) renderPresets(); }
  saveF();

  var selected = null, view = 'map';

  var notes = App.Notes.all, noteOf = App.Notes.get, setNote = App.Notes.set;
  /* thin line icons for the marker panel's action row */
  function ln(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  /* stunt requirements ("Challenge: …" / "Par Time: …" in the description) as a short list */
  var RQ = {
    vehicle: '<path d="M5 16.5h14M6.5 16.5V19M17.5 16.5V19M4.5 16.5v-3.2l1.8-4.4A2 2 0 0 1 8.2 7.6h7.6a2 2 0 0 1 1.9 1.3l1.8 4.4v3.2"/><path d="M5 13h14"/><circle cx="8" cy="14.8" r=".6"/><circle cx="16" cy="14.8" r=".6"/>',
    speed: '<path d="M4.5 16a8 8 0 1 1 15 0"/><path d="m12 15 4-5"/>',
    distance: '<path d="M3 15h18M3 12v6M21 12v6"/><path d="M7 15v-2M11 15v-2M15 15v-2"/>',
    trick: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4.5v4h-4"/>',
    where: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>',
    wanted: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9Z"/>',
    partner: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2a4.5 4.5 0 0 1 5 4.8"/>',
    radio: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="m7 8 9-4.5"/><circle cx="15.5" cy="14" r="2.5"/><path d="M6.5 12.5h3M6.5 15.5h3"/>',
    chain: '<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/>',
    time: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/>',
    extra: '<path d="m5 12.5 4.2 4.2L19 7"/>', other: '<path d="m5 12.5 4.2 4.2L19 7"/>'
  };
  function reqList(ch) {
    if (!ch.line || !App.Challenge) return '';
    var rows = App.Challenge.parse(ch.line, ch.kind); if (!rows.length) return '';
    return '<section class="pn-req" aria-label="What it takes"><h3>To complete</h3><ul>' + rows.map(function (r) {
      return '<li class="rq-' + r.k + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (RQ[r.k] || RQ.other) + '</svg>' +
        '<span class="rq-k">' + App.Challenge.NAMES[r.k] + '</span><span class="rq-v">' + U.esc(r.label.replace(/^Radio: /, '')) + '</span></li>';
    }).join('') + '</ul>' + (ch.kind === 'challenge' ? '<p class="rq-src" title="As written in the IGN guide">“' + U.esc(ch.line) + '”</p>' : '') + '</section>';
  }

  /* gang operations: security level + key valuables, each safe named with its code when a guide lists one */
  var VI = {
    safe: '<rect x="3.5" y="4" width="17" height="15" rx="2"/><circle cx="12" cy="11.5" r="3.5"/><path d="M12 8v1.2M12 13.8V15M8.5 11.5h1.2M14.3 11.5h1.2M6.5 19v1.5M17.5 19v1.5"/>',
    weapon: '<path d="M3 8.5h16.5v3.5H13l-1 3H9l-1.5 5h-3l1.7-5H3z"/><path d="M19.5 8.5V7"/>',
    vehicle: RQ.vehicle,
    watch: '<circle cx="12" cy="12" r="5.5"/><path d="M9 6.8 9.6 3h4.8l.6 3.8M9 17.2l.6 3.8h4.8l.6-3.8M12 9.8V12l1.5 1"/>',
    other: '<path d="M12 3.5 20 8v8l-8 4.5L4 16V8z"/>'
  };
  function valuablesList(vl) {
    if (!vl.rows.length) return '';
    return '<section class="pn-req pn-val" aria-label="Key valuables"><h3>Key valuables' + (vl.security ? '<span class="vl-sec vl-sec-' + U.esc(vl.security.toLowerCase()) + '">' + U.esc(vl.security) + ' security</span>' : '') + '</h3><ul>' +
      vl.rows.map(function (r) {
        var right = r.k !== 'safe' ? '' : r.code
          ? '<button class="vl-code" data-copy-code="' + U.esc(r.code) + '" title="Safe code' + (r.by < 2 ? ' – from one guide only' : ' – two guides agree') + ' · click to copy">' + U.esc(r.code) + '</button>' + (r.by < 2 ? '<small class="vl-one">1 guide</small>' : '')
          : r.open === 'break' ? '<small class="vl-none" title="Guides agree this safe has no code – use Break Open">Break open</small>'
          : '<small class="vl-none" title="No guide lists a code for this safe – blow it open (e.g. a sticky bomb)">No code</small>';
        return '<li class="vl-' + r.k + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (VI[r.k] || VI.other) + '</svg>' +
          '<span class="rq-v">' + U.esc(r.name) + '</span><span class="vl-r">' + right + '</span>' +
          (r.clue ? '<p class="vl-clue">Clue: ' + U.esc(r.clue) + '</p>' : '') + '</li>';
      }).join('') + '</ul></section>';
  }

  var PI = {
    doneNext: ln('<path d="m4 12 4 4 7-8"/><path d="M15 16h5m-2-2 2 2-2 2"/>'),
    next: ln('<circle cx="12" cy="12" r="8.5"/><path d="M10 8.5 13.5 12 10 15.5"/>'),
    route: ln('<circle cx="6" cy="19" r="2.2"/><circle cx="18" cy="5" r="2.2"/><path d="M8.2 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.8"/>'),
    link: ln('<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/>'),
    pin: ln('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>')
  };
  /* other things you still need within ~400 m of this marker */
  function alsoNear(it) {
    if (!App.Guide) return '';
    var near = App.Guide.nearest(it.world, 7).filter(function (r) { return r.i.id !== it.id && r.d <= 400; }).slice(0, 5);
    if (!near.length) return '';
    return '<div class="pn-near"><h3>Also near <small>within 400 m</small></h3>' + near.map(function (r) {
      var s = D.sub(r.i.subcategory);
      return '<button data-near-go="' + U.esc(r.i.id) + '" title="' + U.esc(s.name) + '">' + App.Icons.tile(App.Icons.look(s, r.i), 'sm') +
        '<span>' + U.esc(r.i.name) + '</span><em>' + Math.round(r.d / 10) * 10 + ' m</em></button>';
    }).join('') + '</div>';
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
  function needed(i) { return !i.extra && !S.isFound(i.id) && !metSubs().has(i.subcategory); }   // extra = not part of 100%
  function passStatus(i) {
    if (i.id === selected) return true;     // the open marker stays (greyed, with its check) after you mark it; it hides once you move on
    if (F.status === 'need') return needed(i);
    return F.status === 'all' || (F.status === 'done') === S.isFound(i.id);
  }
  function visible() { return D.items().filter(function (i) { return F.subs.has(i.subcategory) && D.shown(i.subcategory) && passStatus(i) && !kindHidden(i); }); }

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
            ' title="' + (x.m ? 'Done for 100%' + (p.found < p.mapped ? ' – ' + (p.mapped - p.found) + ' more on the map, not needed' : '') + ' · ' : '') + (on ? 'Hide' : 'Show') + (p.mapped ? ' · Right-click: find on map' : '') + '">' +
            I.tile(subLook(s)) +
            '<span class="mi-name">' + U.esc(s.name) + '</span>' +
            countHtml(s, p) +
            (p.mapped ? '<button class="mi-loc" data-act="locate" title="Show ' + U.esc(s.name) + ' on the map">' + I.svg('locate') + '</button>' : '<span class="mi-loc-sp"></span>') +
            '<span class="mi-eye' + (on ? '' : ' off') + '" aria-hidden="true">' + I.svg(on ? 'eye' : 'eyeoff') + '</span>' +
          '</li>' + (on && s.pickSets ? setChips(s) : on && s.kinds ? kindChips(s) : '');
        }).join('') + '</ul></section>';
    }).join('');
  }

  /* one small toggle per kind of a type (Stunts: jumps, bridges, knife flights, base jumps) */
  function kindChips(s) {
    var hid = F.hidKinds[s.id] || [], n = {};
    D.items().forEach(function (i) {
      if (i.subcategory !== s.id) return;
      var k = I.kindOf(i), c = n[k] || (n[k] = { found: 0, all: 0, item: i }); c.all++; if (S.isFound(i.id)) c.found++;
    });
    return '<li class="mi-kinds">' + Object.keys(s.kinds).filter(function (k) { return n[k]; }).map(function (k) {
      var off = hid.indexOf(k) >= 0;
      return '<button class="mi-kind' + (off ? ' off' : '') + '" data-act="kind" data-kind="' + U.esc(k) + '" data-sub="' + s.id + '" aria-pressed="' + !off + '" title="' + (off ? 'Show ' : 'Hide ') + U.esc(/[s$]$/.test(k) ? k : k + 's') + ' · Alt+click: only these">' +
        I.tile(I.look(s, n[k].item), 'xs') + '<span>' + U.esc(k) + '</span><small>' + n[k].found + '/' + n[k].all + '</small></button>';
    }).join('') + '</li>';
  }

  /* types where only some sets count (Collectible Cards: 15 of 18): one chip per set, shortest route first,
     and one button that keeps just enough of the shortest sets */
  var setLen = {};          // set -> { key, len }: the route only changes when a card of the set is found
  function setInfo(s) {
    var g = {};
    D.items().forEach(function (i) {
      if (i.subcategory !== s.id || i.extra) return;
      var k = I.kindOf(i), x = g[k] || (g[k] = { name: k, all: 0, left: [] });
      x.all++; if (!S.isFound(i.id)) x.left.push(i);
    });
    return Object.keys(g).map(function (k) {
      var x = g[k], key = x.left.map(function (i) { return i.id; }).join(',');
      x.done = !x.left.length;
      if (!setLen[k] || setLen[k].key !== key) setLen[k] = { key: key, len: App.Route.pathLen(x.left) };
      x.len = setLen[k].len;
      return x;
    }).sort(function (a, b) { return (a.done - b.done) || (a.len - b.len) || (a.name < b.name ? -1 : 1); });
  }
  function setsNeeded(s) {
    var n = null;
    D.completion().groups.forEach(function (g) { g.items.forEach(function (r) { if (r.setsOf === s.id && r.target) n = r.target; }); });
    return n;
  }
  function setChips(s) {
    var hid = F.hidKinds[s.id] || [], sets = setInfo(s), need = setsNeeded(s);
    var act = hid.length ? '<button class="mi-kind mi-pick" data-act="kind-all" data-sub="' + s.id + '">Show all sets</button>'
      : need && need < sets.length ? '<button class="mi-kind mi-pick" data-act="kind-pick" data-sub="' + s.id + '" title="Keeps the sets you have finished and the shortest of the rest – ' + need + ' sets are enough for 100%">Keep the ' + need + ' shortest</button>' : '';
    return '<li class="mi-kinds mi-sets">' + act + sets.map(function (x) {
      var off = hid.indexOf(x.name) >= 0, km = App.Route.fmt(x.len);
      return '<button class="mi-kind' + (off ? ' off' : '') + (x.done ? ' done' : '') + '" data-act="kind" data-kind="' + U.esc(x.name) + '" data-sub="' + s.id + '" aria-pressed="' + !off + '" title="' +
        U.esc(x.name) + (x.done ? ' – complete' : ': ' + x.left.length + ' of ' + x.all + ' cards left, about ' + km + ' route through them') + ' · Alt+click: only this set">' +
        '<span>' + U.esc(x.name) + '</span><small>' + (x.done ? '✓' : x.left.length + ' left · ' + km) + '</small></button>';
    }).join('') + '</li>';
  }
  function kindKeys(s) { return s.pickSets ? setInfo(s).map(function (x) { return x.name; }) : Object.keys(s.kinds || {}); }

  var soloPrev = null;      // the types shown before Alt+click picked one
  function treeAct(t) {
    var cat = D.cat(t.closest('[data-cat]').dataset.cat), act = t.dataset.act, row = t.closest('[data-sub]');
    if (act === 'kind') {
      var ks = D.sub(t.dataset.sub), kk = t.dataset.kind, h = (F.hidKinds[ks.id] || []).slice();
      if (t._solo) { var others = kindKeys(ks).filter(function (x) { return x !== kk; }); h = h.length === others.length && h.indexOf(kk) < 0 ? [] : others; }
      else if (h.indexOf(kk) >= 0) h.splice(h.indexOf(kk), 1); else h.push(kk);
      if (h.length) F.hidKinds[ks.id] = h; else delete F.hidKinds[ks.id];
      saveF(); renderTree(); renderMap(); return;
    }
    if (act === 'kind-all' || act === 'kind-pick') {
      var ps = D.sub(t.dataset.sub);
      if (act === 'kind-all') delete F.hidKinds[ps.id];
      else {
        var all = setInfo(ps), keep = App.Route.pickShortest(all, setsNeeded(ps));
        F.hidKinds[ps.id] = all.map(function (x) { return x.name; }).filter(function (n) { return keep.indexOf(n) < 0; });
        U.toast('Showing the ' + keep.length + ' shortest sets', { label: 'Undo', fn: function () { delete F.hidKinds[ps.id]; saveF(); renderTree(); renderMap(); } });
      }
      saveF(); renderTree(); renderMap(); return;
    }
    if (act === 'collapse') { F.collapsed[cat.id] = !F.collapsed[cat.id]; saveF(); renderTree(); return; }
    if (act === 'cat-eye') {
      var anyOn = cat.subs.some(function (s) { return F.subs.has(s.id); });
      cat.subs.forEach(function (s) { if (anyOn) F.subs.delete(s.id); else if (!s.defaultOff) F.subs.add(s.id); });
    }
    if (act === 'sub' && t._solo) {
      var sid0 = row.dataset.sub;
      if (soloPrev && F.subs.size === 1 && F.subs.has(sid0)) { F.subs = new Set(soloPrev); soloPrev = null; U.toast('Showing all your types again'); }
      else { if (!soloPrev) soloPrev = Array.from(F.subs); F.subs = new Set([sid0]); U.toast('Only ' + D.sub(sid0).name + ' · Alt+click again to show the rest'); }
    } else if (act === 'sub') { var id = row.dataset.sub; if (F.subs.has(id)) F.subs.delete(id); else F.subs.add(id); }
    if (act === 'locate') {
      var sid = row.dataset.sub; F.subs.add(sid);
      frameBy(function (i) { return i.subcategory === sid; }, D.sub(sid).name);
      closeSidebarMobile();
    }
    saveF(); renderTree(); renderMap();
  }
  $('#catTree').addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]'); if (t) { e.stopPropagation(); t._solo = e.altKey; treeAct(t); t._solo = false; }
  });
  /* right-click or long-press a type: find it on the map */
  $('#catTree').addEventListener('contextmenu', function (e) {
    var r = e.target.closest('.mi-row'), loc = r && r.querySelector('.mi-loc'); if (!loc) return;
    e.preventDefault(); treeAct(loc);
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

  /* ---------------- saved filter views: one click switches types + status ---------------- */
  var LS_P = 'gta6tracker.presets.v1', presets = U.lsGet(LS_P, []);
  if (!Array.isArray(presets)) presets = [];
  function curSubs() { return Array.from(F.subs).filter(function (id) { return D.sub(id); }); }   // ids of types that still exist
  function samePreset(p) {
    var cur = curSubs(), want = p.subs.filter(function (id) { return D.sub(id); });
    return p.status === F.status && cur.length === want.length && want.every(function (id) { return F.subs.has(id); });
  }
  function renderPresets() {
    var row = $('#presetRow'); if (!row) return;
    row.innerHTML = presets.map(function (p, k) {
      return '<span class="pre-chip' + (samePreset(p) ? ' on' : '') + '"><button data-pre="' + k + '" title="Show: ' + U.esc(p.subs.length + ' types · ' + p.status) + '">' + U.esc(p.name) + '</button>' +
        '<button class="pre-x" data-pre-del="' + k + '" title="Delete this view" aria-label="Delete ' + U.esc(p.name) + '">×</button></span>';
    }).join('');
    row.hidden = !presets.length;
  }
  function saveView() {
    var name = prompt('Name for this view (e.g. "Collectibles", "Trophy hunt"):'); if (!name || !name.trim()) return;
    presets = presets.filter(function (p) { return p.name !== name.trim(); });
    presets.push({ name: name.trim().slice(0, 30), subs: curSubs(), status: F.status });
    U.lsSet(LS_P, presets); renderPresets(); U.toast('Saved view: ' + name.trim());
  }
  $('#saveView').onclick = saveView;
  $('#presetRow').addEventListener('click', function (e) {
    var b = e.target.closest('[data-pre], [data-pre-del]'); if (!b) return;
    if (b.dataset.preDel != null) {
      var d = presets[+b.dataset.preDel];
      if (d && confirm('Delete the view "' + d.name + '"?')) { presets.splice(+b.dataset.preDel, 1); U.lsSet(LS_P, presets); renderPresets(); }
      return;
    }
    var p = presets[+b.dataset.pre]; if (!p) return;
    F.subs = new Set(p.subs.filter(function (id) { return D.sub(id); })); F.status = p.status || 'all';
    saveF(); renderTree(); renderStatus(); renderMap(); renderPresets();
  });
  window.addEventListener('storage', function (e) { if (e.key === LS_P) { presets = U.lsGet(LS_P, []) || []; renderPresets(); } });
  renderPresets();

  /* panel collapse */
  function setPanel(open) {
    $('#sidebar').classList.add('sb-ready');      // css/calm.css keeps it hidden on phones until here, so it doesn't flash open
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
    var tracked = D.tracked(it.subcategory), sp = D.subProgress(sub.id), req = reqForSub(sub.id), vb = D.verb(sub.id);
    if (req && req.setsOf === sub.id && req.setAny) { var rpv = D.reqProgress(req); sp = { found: rpv.found, mapped: rpv.mapped, total: rpv.mapped }; }   // magazines: titles, not copies
    var ch = App.Challenge ? App.Challenge.split(it.description) : { text: it.description || '', line: '' };
    var vl = App.Valuables && it.subcategory === 'illegal-operations' ? App.Valuables.list(it) : { rows: [] };
    if (vl.rows.length) ch.text = vl.text;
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
          (tracked && f ? '<span class="badge is-found">' + U.esc(U.timeAgo(S.foundAt(it.id))) + '</span>' : '') +
        '</div>' +
        (tracked ? '<button class="btn-found' + (f ? ' is-found' : '') + '" id="pFound">' + App.Icons.svg('check') + '<span>' + (f ? vb.done : vb.mark) + '</span>' + (f ? '<small>Undo</small>' : '<kbd>F</kbd>') + '</button>' +
          '<div class="pn-acts">' +
            (!f ? '<button id="pFoundNext" title="' + vb.done + ' and go to the next one (Shift+F)">' + PI.doneNext + '<span>+ Next</span></button>' : '') +
            (sp.found < sp.mapped ? '<button id="pNext" title="Nearest ' + U.esc(sub.name) + ' still left (J)">' + PI.next + '<span>Next</span></button>' : '') +
            (sp.found < sp.mapped ? '<button class="pn-route" data-route-sub="' + U.esc(sub.id) + '" data-route-from="' + U.esc(it.id) + '" title="Route through the nearest ones left">' + PI.route + '<span>Route</span></button>' : '') +
            '<button id="pLink" title="Copy a link to this marker">' + PI.link + '<span>Link</span></button>' +
            '<button id="pCoords" title="Copy coordinates (X ' + it.world.x + ' · Y ' + it.world.y + ')">' + PI.pin + '<span>Coords</span></button>' +
          '</div>' +
          '<div class="pn-prog"><span>' + U.esc(sub.name) + '</span><b>' + sp.found + ' / ' + (sp.total || sp.mapped) + '</b>' + (req ? '<small>' + req.target + ' needed for 100%</small>' : '') +
          '<div class="bar"><i style="width:' + U.pct(sp.found, sp.total || sp.mapped) + '%"></i></div></div>' +
          reqList(ch) + valuablesList(vl) + alsoNear(it) : reqList(ch) + valuablesList(vl)) +
        (it.extra ? '<p class="approx-note">' + U.esc(it.extra) + '.</p>' : '') +
        (it.approx ? '<p class="approx-note">' + (it.near ? U.esc(it.description) : 'Area only – use the hint below.') + ' Drag the marker in Quick map mode (Q) to pin the exact spot.</p>' : '') +
        (it.location ? '<h3>Location</h3><p>' + U.esc(it.location) + '</p>' : '') +
        (ch.text && !it.approx ? '<h3>Description</h3><div class="rich">' + U.richText(ch.text) + '</div>' : '') +
        (it.hints.length ? '<h3>Hints</h3><ul class="hints">' + it.hints.map(function (h) { return '<li>' + U.esc(h) + '</li>'; }).join('') + '</ul>' : '') +
        '<textarea class="pn-note" id="pNote" rows="1" maxlength="2000" placeholder="Add a note…" aria-label="Your note">' + U.esc(noteOf(it.id)) + '</textarea>' +
        (it.wiki ? '<p class="meta"><a href="' + U.esc(it.wiki) + '" target="_blank" rel="noopener noreferrer">IGN guide for this location ↗</a></p>' : '') +
        (it.origin === 'user' ? '<div class="panel-actions"><button id="pEdit">Edit</button><button id="pDelete" class="danger">Delete</button></div>' : '') +
      '</div>';
    $('#pClose').onclick = function () { select(null); };
    p.querySelectorAll('[data-copy-code]').forEach(function (b) { b.onclick = function () { U.copy(b.dataset.copyCode, 'Copied safe code'); }; });
    p.querySelectorAll('[data-near-go]').forEach(function (b) { b.onclick = function () { reveal(b.dataset.nearGo); }; });
    if ($('#pFound')) $('#pFound').onclick = function () { S.toggle(it.id); };
    if ($('#pFoundNext')) $('#pFoundNext').onclick = function () { foundAndNext(); };
    if ($('#pNext')) $('#pNext').onclick = function () { jumpNext(); };
    if ($('#pCoords')) $('#pCoords').onclick = function () { U.copy(it.world.x + ', ' + it.world.y, 'Copied coordinates'); };
    if ($('#pLink')) $('#pLink').onclick = function () {
      var url = itemLink(it.id);
      if (navigator.share && window.matchMedia && matchMedia('(pointer: coarse)').matches) navigator.share({ title: it.name + ' – VI Map Tracker', url: url }).catch(function () {});   // phones: the share sheet
      else U.copy(url, 'Copied link');
    };
    var nt0 = $('#pNote'); if (nt0) { var grow = function () { nt0.style.height = 'auto'; nt0.style.height = nt0.scrollHeight + 'px'; }; nt0.addEventListener('input', grow); setTimeout(grow, 0); }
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
    var prev = selected;
    selected = id;
    renderPanel();
    if (prev && prev !== id && F.status !== 'all') renderMap();   // let a marker kept only because it was open hide now
    if (view === 'map' && history.replaceState) history.replaceState(null, '', id ? '#map/' + encodeURIComponent(id) : '#map');
    if (id) closeSidebarMobile();                 // phones: the marker panel and the filters never stack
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
      if (i.subcategory !== subId || i.id === skip || S.isFound(i.id) || !D.shown(i.subcategory) || kindHidden(i) || (skipPassed && backStack.indexOf(i.id) >= 0)) return;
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
    if (!nx) { U.toast('No unfound ' + D.sub(sub).name + ' left'); return; }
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
  var redoStack = [], redoing = false;
  S.subscribe(function (ch) {
    if ((ch.type !== 'found' && ch.type !== 'foundMany') || undoing) return;
    undoStack.push(ch.type === 'found' ? { id: ch.id, value: ch.value } : { ids: ch.ids, value: ch.value }); if (undoStack.length > 50) undoStack.shift();
    if (!redoing) redoStack = [];                // a new change makes the undone ones history
  });
  function undoLast() {
    var u = undoStack.pop();
    if (!u) { U.toast('Nothing to undo'); return null; }
    undoing = true;
    if (u.ids) S.setFoundMany(u.ids, !u.value); else S.setFound(u.id, !u.value);
    undoing = false;
    redoStack.push(u); if (redoStack.length > 50) redoStack.shift();
    if (u.ids) { U.toast('Undone: ' + u.ids.length + ' markers marked ' + (u.value ? 'found' : 'not found') + (undoStack.length ? ' (' + undoStack.length + ' more)' : '')); return u; }
    var it = D.get(u.id);
    var uv = it ? D.verb(it.subcategory) : { lower: 'found', not: 'not found' };
    U.toast('Undone: ' + (u.value ? uv.lower : uv.not.toLowerCase()) + (it ? ' – ' + it.name : '') + (undoStack.length ? ' (' + undoStack.length + ' more)' : ''));
    return u;
  }

  /* Ctrl+Y / Ctrl+Shift+Z: do again what Ctrl+Z took back */
  function redoLast() {
    var u = redoStack.pop();
    if (!u) { U.toast('Nothing to redo'); return null; }
    redoing = true;
    if (u.ids) S.setFoundMany(u.ids, u.value); else S.setFound(u.id, u.value);
    redoing = false;
    var it = u.id && D.get(u.id);
    U.toast('Redone: ' + (u.ids ? u.ids.length + ' markers' : it ? it.name : '') + (redoStack.length ? ' (' + redoStack.length + ' more)' : ''));
    return u;
  }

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
    }).catch(function (err) { alert('Import failed: ' + U.fileError(err)); });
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
  $('#progressExport').onclick = function () {
    U.download('vi-map-backup-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(U.backupDump(localStorage)));
  };
  $('#progressImport').onclick = function () { $('#fileProgress').click(); };
  /* frosted search bar once the sidebar is scrolled (css/calm.css .sb-scrolled) */
  (function () {
    var sb = $('#sidebar'); if (!sb) return;
    function upd() { sb.classList.toggle('sb-scrolled', sb.scrollTop > 4); }
    sb.addEventListener('scroll', upd, { passive: true }); upd();
  })();
  $('#fileProgress').onchange = function (e) {
    var file = e.target.files[0]; e.target.value = ''; if (!file) return;
    U.readFile(file).then(function (t) {
      var o = JSON.parse(t);
      if (U.isFullBackup(o)) {
        if (!confirm('Restore everything from this backup (' + new Date(o.savedAt).toLocaleDateString() + ')? It replaces the progress, profiles, notes and markers in this browser.')) return;
        U.backupLoad(localStorage, o);
        try { sessionStorage.setItem('gta6tracker.restored', '1'); } catch (e) {}
        U.toast('Backup restored'); setTimeout(function () { location.reload(); }, 700);
        return;
      }
      /* older files: progress only */
      if (!confirm('Restoring replaces your current progress with the backup. Continue?')) return;
      S.importJSON(t); U.toast('Progress restored');
    })
      .catch(function (err) { alert('Restore failed: ' + U.fileError(err)); });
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
    document.title = (pc > 0 ? pc.toFixed(sh.psn ? 0 : 1) + '% · ' : '') + 'VI Map Tracker';     // progress shows in the browser tab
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
    if ((e.ctrlKey || e.metaKey) && ((e.shiftKey && (e.key === 'z' || e.key === 'Z')) || e.key === 'y' || e.key === 'Y') && !quick) { e.preventDefault(); redoLast(); return; }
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
    if ((e.key === 'a' || e.key === 'A') && App.AreaView && App.AreaView.togglePct) App.AreaView.togglePct();
    if (e.key === '/') { e.preventDefault(); $('#search').focus(); }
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
    var cv = D.verb(it.subcategory);
    U.toast((ch.value ? '✓ ' + cv.done + ': ' : cv.not + ': ') + it.name + '  (Ctrl+Z)', { label: 'Undo', fn: function () {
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
    onBox: function (b, pt) { if (App.BoxSelect) App.BoxSelect(b, pt); },
    onContext: function (c) { if (M.isAddMode()) return; if (App.Guide) App.Guide.context(c); else U.copy(c.x + ', ' + c.y, 'Copied coordinates'); },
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
    frameSub: frameSub, setStatus: setStatus, redo: redoLast, saveView: function () { saveView(); }, filters: function () { return { subs: Array.from(F.subs), status: F.status }; },
    view: function () { return view; },
    showSub: function (subId) { if (!F.subs.has(subId)) { F.subs.add(subId); saveF(); renderTree(); renderMap(); } },
    status: function () { return F.status; },
    select: select, selected: function () { return selected; }, reveal: reveal, kindHidden: kindHidden, openEditor: openEditor, next: jumpNext, note: noteOf, undo: undoLast, needed: needed,
    visible: visible, closeSidebar: closeSidebarMobile
  };

  renderAll();
  route();
  setPanel(window.innerWidth >= 820);
})();
