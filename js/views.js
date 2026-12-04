/* ==========================================================================
   DASHBOARD · 100% CHECKLIST · PLATINUM TRACKER
   All read from App.Data + App.Store — the same database as the map.
   ========================================================================== */
App.Views = (function () {
  var U = App.util, D = App.Data, S = App.Store;
  var GRADE = { bronze: 1, silver: 1, gold: 1, platinum: 1 };

  function bar(found, total) {
    return '<div class="bar"><i style="width:' + U.pct(found, total) + '%"></i></div>';
  }
  function fmt(req, v) {
    if (req.unit === 'money') return '$' + Math.round(v).toLocaleString('en-US');
    if (req.unit === 'percent') return Math.round(v) + '%';
    return String(Math.round(v));
  }
  function fmtGoal(n) { return n >= 10000 ? '$' + n.toLocaleString('en-US') : String(n); }

  /* ---------------- 100% / Platinum planning helpers ---------------- */
  /* trophies whose goal is HIGHER than the 100% target (100% alone won't unlock them) */
  function platGoals() {
    var out = {};
    D.trophies().forEach(function (t) {
      var r = t.requirement || {};
      if (r.type !== 'goal') return;
      var req = D.reqById(r.id); if (!req || !(r.count > req.target)) return;
      if (!out[r.id] || out[r.id].count < r.count) out[r.id] = { count: r.count, trophy: t };
    });
    return out;
  }
  /* trophies 100% completion does NOT cover: everything except story trophies + goals within 100% targets */
  function platExtras() {
    var pg = platGoals();
    return D.trophies().filter(function (t) {
      var r = t.requirement || { type: 'manual' };
      if (r.type === 'allTrophies' || r.type === 'completion') return false;
      if (r.type === 'goal') { var req = D.reqById(r.id); return !req || r.count > req.target; }
      return !(t.hidden && /^(Complete (Chapter|the opening|Breakfast|The Cartel|Child|Headliners|VCIA|Operation)|Finish the final story)/.test(t.description));
    }).map(function (t) { return { t: t, p: D.trophyProgress(t), goal: pg[(t.requirement || {}).id] }; });
  }
  /* ---------------- mission checklists (Story + Optional) ---------------- */
  var openGroups = {};
  function missionsHtml() {
    var MS = window.GTA_MISSIONS; if (!MS) return '';
    var CH = { J: 'Jason', L: 'Lucia', B: 'Both' };
    function block(title, groups, key, note) {
      var all = 0, done = 0;
      groups.forEach(function (g) { g.missions.forEach(function (m) { all++; if (S.isFound(m.id)) done++; }); });
      return '<section class="cmp-group ms-block" id="' + key + '"><h2>' + title + '<span>' + done + ' / ' + all + '</span></h2>' + (note || '') +
        groups.map(function (g, gi) {
          var gid = key + '-' + gi, n = g.missions.filter(function (m) { return S.isFound(m.id); }).length, full = n === g.missions.length;
          var open = openGroups[gid] != null ? openGroups[gid] : (!full && (key === 'missions' ? (n > 0 || gi === 0) : false));
          return '<details class="ms-group' + (full ? ' done' : '') + '" data-g="' + gid + '"' + (open ? ' open' : '') + '><summary>' +
            '<b>' + (g.chapter ? 'Chapter ' + g.chapter + ' – ' : '') + U.esc(g.title || g.group) + '</b>' +
            (g.strand ? '<span class="tag" title="Counts as a Strangers & Freaks strand (per gta6walk)">S&amp;F</span>' : '') +
            '<span class="num' + (full ? ' done' : '') + '">' + n + ' / ' + g.missions.length + '</span></summary><ul>' +
            g.missions.map(function (m) {
              var f = S.isFound(m.id);
              return '<li class="' + (f ? 'is-found' : '') + '"><label><input type="checkbox" data-mission="' + m.id + '"' + (f ? ' checked' : '') + '>' +
                '<span>' + U.esc(m.name) + '</span></label>' +
                (m.char && CH[m.char] ? '<span class="tag ch-' + m.char + '">' + CH[m.char] + '</span>' : '') +
                (m.chapter && key !== 'missions' ? '<span class="tag">Ch ' + m.chapter + '</span>' : '') +
                (m.missable ? '<span class="tag" title="Disappears: ' + U.esc(m.missable) + '. Not needed for 100% – any 100 optional tasks count.">time-limited</span>' : '') +
                (m.counts === false ? '<span class="tag" title="Does not count toward 100%">not counted</span>' : '') +
                (m.url ? '<a class="link ms-guide" href="' + U.esc(m.url) + '" target="_blank" rel="noopener noreferrer" title="IGN guide">IGN ›</a>' : '') +
                App.Focus.pin(m.id.indexOf('cl-') === 0 ? 'clitem' : 'mission', m.id) + '</li>';
            }).join('') + '</ul></details>';
        }).join('') + '</section>';
    }
    var CLS = window.GTA_CHECKLISTS, extra = '';
    if (CLS) extra = Object.keys(CLS.lists).map(function (k) {
      var L = CLS.lists[k];
      return block(L.title, [{ group: L.title, missions: L.items }], 'cl-' + k, '<p class="muted small">' + U.esc(L.note) + '</p>');
    }).join('') + '<p class="muted small">Checklists: <a href="' + U.esc(CLS.source.url) + '" target="_blank" rel="noopener noreferrer">' + U.esc(CLS.source.label) + '</a></p>';
    return block('Story missions', MS.story, 'missions') +
      block('Optional missions', MS.optional, 'optional-missions',
        '<p class="muted small">100% needs any <b>100 optional tasks</b> – well over 100 exist, so none of them is required. Every ticked mission here counts toward the 100; add the rest with the Optional Tasks counter above. List compiled from fan guides.</p>') +
      '<p class="muted small">Mission lists: ' + MS.sources.map(function (x) { return '<a href="' + U.esc(x.url) + '" target="_blank" rel="noopener noreferrer">' + U.esc(x.label) + '</a>'; }).join(' · ') + '</p>' + extra;
  }
  function bindMissions(box) {
    box.addEventListener('change', function (e) { if (e.target.matches('input[data-mission]')) S.setFound(e.target.dataset.mission, e.target.checked); });
    box.addEventListener('toggle', function (e) { var d = e.target; if (d.dataset && d.dataset.g) openGroups[d.dataset.g] = d.open; }, true);
  }
  function biggestWins(n) {
    var list = [];
    D.completion().groups.forEach(function (g) { g.items.forEach(function (r) {
      var p = D.reqProgress(r); if (!p.done) list.push({ r: r, p: p, gain: r.weight * (1 - p.frac) });
    }); });
    return list.sort(function (a, b) { return b.gain - a.gain; }).slice(0, n);
  }

  /* ---------------- weighted 100% completion block ---------------- */
  function completionHtml(ctx) {
    var C = D.completion(), sc = D.completionScore(), pg = platGoals();
    return '<div class="cmp-head"><div class="ring" style="--p:' + sc.pct.toFixed(1) + '"><span>' + sc.pct.toFixed(1) + '%</span></div>' +
      '<div><b>In-game 100% estimate</b><small>' + sc.done + ' of ' + sc.total + ' requirements met · weighted like the in-game checklist</small>' +
      (App.PSN && App.PSN.inGamePct() != null ? '<small class="req-psn">PlayStation reports <b>' + App.PSN.inGamePct() + '%</b> in-game (A Long Road). The estimate rises as more lines are counted.</small>' : '') +
      '<small>Targets &amp; weights: <a href="' + U.esc(C.source.url) + '" target="_blank" rel="noopener noreferrer">' + U.esc(C.source.label) + ' ↗</a></small></div></div>' +
      C.groups.map(function (g) {
        var gw = 0, ge = 0;
        g.items.forEach(function (r) { gw += r.weight; ge += r.weight * D.reqProgress(r).frac; });
        return '<section class="cmp-group"><h2>' + U.esc(g.name) + '<span>' + ge.toFixed(1) + ' / ' + gw + '%</span></h2><ul>' +
          g.items.map(function (r) {
            var p = D.reqProgress(r), step = r.step || (r.unit === 'money' ? 5000 : 1);
            var sub = r.sub && D.sub(r.sub);
            return '<li class="req' + (p.done ? ' done' : '') + '" data-req="' + r.id + '">' +
              '<div class="req-main"><b>' + U.esc(r.name) + '</b>' +
                (sub && r.unit !== 'percent' ? App.Focus.pin('sub', sub.id) : App.Focus.pin('req', r.id)) +
                '<span class="req-w" title="Share of the 100% score">' + r.weight + '%</span>' +
                (pg[r.id] ? '<span class="req-plat' + (p.cur >= pg[r.id].count ? ' ok' : '') + '" title="Trophy ' + U.esc(pg[r.id].trophy.name) + ' needs ' + pg[r.id].count + '">Platinum: ' + fmt(r, pg[r.id].count) + '</span>' : '') +
                (r.note ? '<small>' + U.esc(r.note) + '</small>' : '') +
                (r.list ? '<small class="req-map">From the checklist: ' + p.found + ' of ' + p.mapped + ' ticked · <a href="#checklist" data-jump="' + (r.list === 'story' ? 'missions' : r.list === 'optional' ? 'optional-missions' : 'cl-' + r.list) + '">tick them off below ›</a></small>' : '') +
                (p.psn != null ? '<small class="req-psn">From PlayStation: ' + fmt(r, p.psn) + (p.psn >= r.target ? ' ✓' : '') + ' – updates automatically</small>' : '') +
                (sub && r.unit !== 'percent' ? '<small class="req-map">From the map: ' + p.found + ' found of ' + p.mapped + ' mapped' +
                  ' · <button class="link" data-frame="' + sub.id + '">Show on map ›</button></small>' : '') +
              '</div>' +
              '<div class="req-ctl">' +
                '<span class="req-num">' + fmt(r, p.cur) + ' / ' + fmt(r, r.target) + (r.total && r.total !== r.target ? ' <small>(of ' + r.total + ')</small>' : '') + '</span>' +
                '<span class="req-step"><button data-dec="' + step + '" aria-label="Decrease">−</button>' +
                '<input type="number" min="0" step="' + step + '" value="' + Math.round(p.cur) + '" aria-label="' + U.esc(r.name) + ' count"' +
                  (p.found ? ' title="' + (r.unit === 'percent' ? Math.round(p.cur) + '% from ticked missions' : p.found + ' from ' + (r.list ? 'ticked entries' : 'found map markers')) + ' – type a higher number if the game shows more"' : '') + '>' +
                '<button data-inc="' + step + '" aria-label="Increase">+</button></span>' +
              '</div>' + bar(p.cur, r.target) + '</li>';
          }).join('') + '</ul></section>';
      }).join('');
  }
  function bindCompletion(box, ctx) {
    box.addEventListener('click', function (e) {
      var li = e.target.closest('[data-req]'), f = e.target.closest('[data-frame]');
      if (f) { ctx.frameSub(f.dataset.frame); return; }
      if (!li) return;
      var b = e.target.closest('[data-inc],[data-dec]'); if (!b) return;
      var id = li.dataset.req, req = D.reqById(id), cur = Math.round(D.reqProgress(req).cur);
      setCounter(req, b.dataset.inc ? cur + +b.dataset.inc : cur - +b.dataset.dec);
    });
    box.addEventListener('change', function (e) {
      var li = e.target.closest('[data-req]');
      if (li && e.target.matches('input')) setCounter(D.reqById(li.dataset.req), +e.target.value);
    });
  }
  /* the counter shows the real progress = max(found on map / ticked, your number).
     It can't go below what the map or checklist already counts. */
  function setCounter(req, v) {
    var p = D.reqProgress(req), auto = Math.max(req.unit === 'percent' ? (p.mapped ? Math.round(p.found / p.mapped * 1000) / 10 : 0) : p.found, p.psn || 0);
    v = Math.max(0, Math.round(+v || 0)); if (req.unit === 'percent') v = Math.min(100, v);
    if (v < auto) U.toast(fmt(req, auto) + ' already counted from ' + (p.psn != null && p.psn >= auto ? 'PlayStation' : req.list ? 'the checklist' : 'the map') + (p.psn != null && p.psn >= auto ? '' : ' – untick there to lower it'));
    S.setCount(req.id, v <= auto ? 0 : v);
  }


  function platHtml() {
    var ex = platExtras(), left = ex.filter(function (x) { return !x.p.done; });
    return '<section class="cmp-group"><h2>Platinum – needed on top of 100%<span>' + (ex.length - left.length) + ' / ' + ex.length + '</span></h2>' +
      '<p class="muted small">100% completion unlocks A Long Road, but these trophies need more than the 100% checklist. Tick them off on the Platinum page.</p>' +
      '<ul class="plat-list">' + ex.map(function (x) {
        var t = x.t, p = x.p;
        return '<li class="' + (p.done ? 'done' : '') + '"><span class="medal m-' + t.grade + '"></span><span><b>' + U.esc(t.name) + '</b>' +
          (t.missable ? ' <span class="tag bad">missable?</span>' : '') + (t.unconfirmed ? ' <span class="tag warn">unconfirmed</span>' : '') +
          '<small>' + U.esc(t.description) + '</small></span><span class="num' + (p.done ? ' done' : '') + '">' +
          (p.manual ? (p.done ? '✓' : '—') : fmtGoal(p.cur) + ' / ' + fmtGoal(p.max)) + '</span></li>';
      }).join('') + '</ul></section>';
  }

  function emptyNote() {
    return D.items().length ? '' :
      '<div class="note">No verified locations are loaded yet, so every counter is 0. Add data in <code>data/markers.js</code>, ' +
      'import a JSON/CSV file on the Map tab, or enable the demo dataset to see the trackers in action.</div>';
  }

  /* ---------------- progress per day + pace (dashboard) ---------------- */
  function dayKey(ts) { var d = new Date(ts); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function progressHtml() {
    var found = S.get().found, perDay = {}, mapDay = {};
    Object.keys(found).forEach(function (id) {
      var k = dayKey(found[id]); perDay[k] = (perDay[k] || 0) + 1;
      if (D.get(id)) mapDay[k] = (mapDay[k] || 0) + 1;
    });
    var days = [], today = new Date(); today.setHours(12, 0, 0, 0);
    for (var i = 29; i >= 0; i--) { var d = new Date(today.getTime() - i * 864e5); days.push({ d: d, n: perDay[dayKey(d)] || 0, m: mapDay[dayKey(d)] || 0 }); }
    var max = Math.max.apply(null, days.map(function (x) { return x.n; })) || 1;
    /* pace: markers per day on the days you actually played (last 14 days) */
    var recent = days.slice(-14).filter(function (x) { return x.m > 0; });
    var pace = recent.length ? recent.reduce(function (a, x) { return a + x.m; }, 0) / recent.length : 0;
    var left = 0;
    D.completion().groups.forEach(function (g) { g.items.forEach(function (r) {
      if (!r.sub || r.unit === 'percent') return;
      var p = D.reqProgress(r); if (p.mapped) left += Math.max(0, Math.min(r.target, p.mapped) - Math.min(p.cur, r.target));
    }); });
    var eta = pace && left ? Math.ceil(left / pace) : 0;
    var total30 = days.reduce(function (a, x) { return a + x.n; }, 0);
    return '<h2 class="sec">Progress per day<span class="muted small"> · last 30 days · ' + total30 + ' ticked</span></h2>' +
      '<div class="pg-wrap"><div class="pg-chart" role="img" aria-label="Markers and entries ticked per day, last 30 days">' +
        days.map(function (x, i) {
          var lbl = x.d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }) + ': ' + x.n + ' ticked' + (x.m && x.m !== x.n ? ' (' + x.m + ' on the map)' : '');
          return '<div class="pg-col" data-tip="' + U.esc(lbl) + '" tabindex="0">' +
            (x.n ? '<i style="height:' + Math.max(4, x.n / max * 100) + '%"></i>' : '<i class="zero"></i>') +
            (i % 7 === 2 || i === 29 ? '<span class="pg-x">' + (i === 29 ? 'today' : x.d.toLocaleDateString([], { day: 'numeric', month: 'short' })) + '</span>' : '') + '</div>';
        }).join('') +
      '<span class="pg-max">' + max + '</span></div>' +
      '<div class="pg-side">' +
        '<div class="stat"><b>' + (pace ? pace.toFixed(pace < 10 ? 1 : 0) : '–') + '</b><small>map markers per play day (last 14 days)</small></div>' +
        '<div class="stat"><b>' + left + '</b><small>map markers still needed for 100%</small></div>' +
        '<div class="stat"><b>' + (eta ? '≈ ' + eta : left ? '–' : '✓') + '</b><small>' + (eta ? 'play days at this pace' : left ? 'play a few days to get an estimate' : 'all map markers needed are found') + '</small></div>' +
      '</div></div>';
  }

  /* ---------------- dashboard ---------------- */
  function dashboard(el, ctx) {
    var o = D.overall(), pc = U.pct(o.found, o.total), sc = D.completionScore(), sh = D.shownPct();
    var tr = D.trophies(), trDone = tr.filter(function (t) { return D.trophyProgress(t).done; }).length;

    el.innerHTML = '<div class="page-inner">' +
      '<h1>Dashboard</h1>' +
      '<div class="stat-row">' +
        '<div class="stat big"><div class="ring" style="--p:' + sh.pct.toFixed(1) + '"><span>' + sh.pct.toFixed(sh.psn ? 0 : 1) + '%</span></div>' +
          '<div><b>100% completion</b><small>' + (sh.psn ? 'in-game, from PlayStation · site estimate ' + sh.est.toFixed(1) + '%' : 'in-game estimate') + ' · ' + sc.done + ' / ' + sc.total + ' requirements met</small></div></div>' +
        '<div class="stat big"><div class="ring plat" style="--p:' + U.pct(trDone, tr.length) + '"><span>' + trDone + '</span></div>' +
          '<div><b>Platinum</b><small>' + trDone + ' / ' + tr.length + ' trophies</small></div></div>' +
        '<div class="stat"><b>' + o.found + '</b><small>map locations found</small></div>' +
      '</div>' +
      progressHtml() +
      '<h2 class="sec">Biggest remaining wins</h2>' +
      '<ul class="wins">' + biggestWins(8).map(function (w) {
        var sub = w.r.sub && D.sub(w.r.sub);
        return '<li><span class="wins-gain">+' + w.gain.toFixed(w.gain < 1 ? 2 : 1) + '%</span><b>' + U.esc(w.r.name) + '</b>' +
          '<span class="muted small">' + fmt(w.r, w.p.cur) + ' / ' + fmt(w.r, w.r.target) + '</span>' +
          (sub && w.p.mapped ? '<button class="link" data-frame="' + sub.id + '">Map ›</button>' : '<a class="link" href="#checklist">Checklist ›</a>') + '</li>';
      }).join('') + '</ul>' +
      platHtml() +
      '<h2 class="sec">On the map</h2>' +
      '<div class="cards">' + D.categories().map(function (c) {
        var cp = D.catProgress(c.id);
        return '<div class="card" style="--c:' + c.color + '">' +
          '<div class="card-head"><h2>' + U.esc(c.name) + '</h2><span>' + cp.found + ' / ' + cp.total + '</span></div>' + bar(cp.found, cp.total) +
          '<ul class="sub-list">' + c.subs.filter(function (s) { return s.track !== false; }).map(function (s) {
            var p = D.subProgress(s.id);
            return '<li><button class="link" data-frame="' + s.id + '">' + App.Icons.tile(App.Icons.look(s)) + '' + U.esc(s.name) + '</button>' +
              '<span class="num' + (p.total && p.found === p.total ? ' done' : '') + '">' + p.found + ' / ' + p.total + '</span>' + bar(p.found, p.total) + '</li>';
          }).join('') + '</ul></div>';
      }).join('') + '</div>' +
      '<h2 class="sec" id="activity">Activity<span class="muted small"> · your last changes, each can be undone</span></h2>' +
      '<div class="act-box">' + (App.Activity ? App.Activity.html(60) : '') + '</div>' +
      '</div>';

    el.onclick = function (e) {
      var f = e.target.closest('[data-frame]'), r = e.target.closest('[data-reveal]'), u = e.target.closest('[data-act-undo]');
      if (u) { App.Activity.undo(+u.dataset.actUndo); return; }
      if (f) ctx.frameSub(f.dataset.frame);
      if (r) ctx.reveal(r.dataset.reveal);
    };
  }

  /* ---------------- 100% checklist ---------------- */
  var CL = { q: '', status: 'all' }, openSubs = {};
  var LS_CLF = 'gta6tracker.clFilter.v1', CLF = Object.assign({ q: '', hide: false }, U.lsGet(LS_CLF, {}), { q: '' });
  function norm(t) { return String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, ''); }
  /* search + "hide completed" across requirements, missions and the checklists (works on the rendered DOM) */
  function applyClFilter(el) {
    var q = norm(CLF.q).trim(), hide = CLF.hide, terms = q ? q.split(/\s+/) : [];
    function hit(text) { var t = norm(text); return terms.every(function (w) { return t.indexOf(w) >= 0; }); }
    var shown = 0;
    el.querySelectorAll('.cmp .req').forEach(function (li) {
      var ok = !(hide && li.classList.contains('done')) && (!q || hit(li.querySelector('.req-main b').textContent));
      li.hidden = !ok; if (ok) shown++;
    });
    el.querySelectorAll('.cmp .cmp-group').forEach(function (g) { g.hidden = !g.querySelector('.req:not([hidden])'); });
    el.querySelectorAll('.cl-missions .ms-group').forEach(function (d) {
      var groupHit = q && hit(d.querySelector('summary b').textContent), any = false;
      d.querySelectorAll('li').forEach(function (li) {
        var ok = !(hide && li.classList.contains('is-found')) && (!q || groupHit || hit(li.textContent));
        li.hidden = !ok; if (ok) { any = true; shown++; }
      });
      d.hidden = !any;
      if (q && any && !d.dataset.qOpen) { d.dataset.qOpen = d.open ? 'was' : 'auto'; d.open = true; }
      if (!q && d.dataset.qOpen) { if (d.dataset.qOpen === 'auto') d.open = false; delete d.dataset.qOpen; }
    });
    el.querySelectorAll('.cl-missions .ms-block').forEach(function (b) { b.hidden = !b.querySelector('.ms-group:not([hidden])'); });
    el.querySelectorAll('.cl-plat .plat-list li').forEach(function (li) {
      var ok = !(hide && li.classList.contains('done')) && (!q || hit(li.textContent));
      li.hidden = !ok; if (ok) shown++;
    });
    var pl = el.querySelector('.cl-plat .cmp-group'); if (pl) pl.hidden = !pl.querySelector('li:not([hidden])');
    var info = el.querySelector('.clf-info');
    if (info) info.textContent = q || hide ? shown + ' shown' : '';
  }
  function checklist(el, ctx) {
    if (!el.querySelector('.cl-list')) {
      el.innerHTML = '<div class="page-inner">' +
        '<h1>100% Completion Checklist</h1>' +
        '<div class="clf-bar"><input type="search" class="clf-q" placeholder="Search requirements, missions, challenges, weapons…  ( / )" aria-label="Search the checklist">' +
          '<label class="switch"><input type="checkbox" class="clf-hide"> Hide completed</label><span class="clf-info muted small"></span></div>' +
        '<nav class="jump" aria-label="Sections"><a href="#" data-jump="cmp-top">Requirements</a><a href="#" data-jump="missions">Story</a>' +
          '<a href="#" data-jump="optional-missions">Optional</a>' +
          (window.GTA_CHECKLISTS ? Object.keys(window.GTA_CHECKLISTS.lists).map(function (k) { return '<a href="#" data-jump="cl-' + k + '">' + U.esc(window.GTA_CHECKLISTS.lists[k].title) + '</a>'; }).join('') : '') +
          '<a href="#" data-jump="plat-extra">Platinum extras</a><a href="#" data-jump="cl-locations">Locations</a></nav>' +
        '<div class="cmp" id="cmp-top"></div>' +
        '<div class="cl-missions"></div>' +
        '<div class="cl-plat" id="plat-extra"></div>' +
        '<h2 class="sec" id="cl-locations">Locations checklist</h2><div class="cl-note"></div>' +
        '<div class="cl-controls"><input type="search" class="cl-search" placeholder="Filter checklist…">' +
        '<div class="seg cl-seg"><button data-s="all">All</button><button data-s="todo">Unfinished</button><button data-s="done">Completed</button></div></div>' +
        '<div class="cl-list"></div></div>';
      bindCompletion(el.querySelector('.cmp'), ctx);
      bindMissions(el.querySelector('.cl-missions'));
      el.querySelector('.page-inner').addEventListener('click', function (e) {
        var j = e.target.closest('[data-jump]'); if (!j) return;
        e.preventDefault(); var t = document.getElementById(j.dataset.jump); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      var fq = el.querySelector('.clf-q'), fh = el.querySelector('.clf-hide');
      fq.value = CLF.q; fh.checked = CLF.hide;
      fq.oninput = function () {
        CLF.q = fq.value;
        /* the same words also filter the Locations checklist below */
        CL.q = fq.value.trim().toLowerCase(); var ls = el.querySelector('.cl-search'); if (ls) ls.value = fq.value;
        applyClFilter(el); list(el);
      };
      fq.onkeydown = function (e) { if (e.key === 'Escape') { fq.value = ''; fq.oninput(); } };
      fh.onchange = function () { CLF.hide = fh.checked; U.lsSet(LS_CLF, { hide: CLF.hide }); applyClFilter(el); };
      var inp = el.querySelector('.cl-search');
      inp.value = CL.q;
      inp.oninput = function () { CL.q = inp.value.trim().toLowerCase(); list(el); };
      el.querySelector('.cl-seg').onclick = function (e) { var b = e.target.closest('button'); if (b) { CL.status = b.dataset.s; list(el); } };
      el.querySelector('.cl-list').addEventListener('change', function (e) {
        if (e.target.matches('input[data-id]')) S.setFound(e.target.dataset.id, e.target.checked);
      });
      el.querySelector('.cl-list').addEventListener('click', function (e) {
        var b = e.target.closest('[data-reveal]'); if (b) ctx.reveal(b.dataset.reveal);
        var t = e.target.closest('.cl-sub-head');
        if (t) { var sid = t.parentElement.dataset.sub; openSubs[sid] = !openSubs[sid]; list(el); }
      });
    }
    el.querySelector('.cmp').innerHTML = completionHtml(ctx);
    el.querySelector('.cl-missions').innerHTML = missionsHtml();
    el.querySelector('.cl-plat').innerHTML = platHtml();
    el.querySelector('.cl-note').innerHTML = emptyNote();
    list(el);
    applyClFilter(el);
  }
  function list(el) {
    el.querySelectorAll('.cl-seg button').forEach(function (b) { b.classList.toggle('on', b.dataset.s === CL.status); });
    var html = D.categories().map(function (c) {
      var cp = D.catProgress(c.id);
      var subsHtml = c.subs.filter(function (s) { return s.track !== false; }).map(function (s) {
        var p = D.subProgress(s.id);
        var its = D.items().filter(function (i) {
          if (i.subcategory !== s.id) return false;
          var f = S.isFound(i.id);
          if (CL.status === 'todo' && f) return false;
          if (CL.status === 'done' && !f) return false;
          return !CL.q || (i.name + ' ' + i.location + ' ' + i.id).toLowerCase().indexOf(CL.q) >= 0;
        });
        if (CL.q && !its.length) return '';
        var open = !!CL.q || openSubs[s.id];        // closed by default: only open lists are drawn
        return '<div class="cl-sub' + (open ? '' : ' collapsed') + '" data-sub="' + s.id + '">' +
          '<button class="cl-sub-head" aria-expanded="' + open + '">' + App.Icons.tile(App.Icons.look(s)) + '' + U.esc(s.name) +
          '<span class="num' + (p.total && p.found === p.total ? ' done' : '') + '">' + p.found + ' / ' + p.total + '</span></button>' + bar(p.found, p.total) +
          (!open ? '' : '<ul>' + (its.length ? its.map(function (i) {
            var f = S.isFound(i.id);
            return '<li class="' + (f ? 'is-found' : '') + '"><label title="' + U.esc(i.hints[0] || '') + '"><input type="checkbox" data-id="' + U.esc(i.id) + '"' + (f ? ' checked' : '') + '>' +
              '<span>' + U.esc(i.name) + (i.location ? '<small>' + U.esc(i.location) + '</small>' : '') + '</span></label>' +
              (i.approx ? '<span class="badge v-approx" title="Area only – use the hint">≈ area</span>' : '<span class="badge v-' + i.verification + '">' + U.esc(D.verifLabel(i.verification)) + '</span>') +
              '<button class="link" data-reveal="' + U.esc(i.id) + '">Map ›</button></li>';
          }).join('') : '<li class="muted small">' + (p.mapped ? 'Nothing matches this filter.' : 'No mapped items yet.') + '</li>') + '</ul>') + '</div>';
      }).join('');
      if (!subsHtml) return '';
      return '<section class="cl-cat" style="--c:' + c.color + '"><h2>' + U.esc(c.name) + '<span>' + cp.found + ' / ' + cp.total + '</span></h2>' + subsHtml + '</section>';
    }).join('');
    el.querySelector('.cl-list').innerHTML = html || '<p class="muted">Nothing matches.</p>';
  }

  /* ---------------- platinum tracker (roadmap) ---------------- */
  var LS_SPOIL = 'gta6tracker.hideSpoilers.v1', showDone = false, PLQ = '';
  /* how a trophy is tracked + where to work on it */
  function tracking(t) {
    var r = t.requirement || { type: 'manual' }, req, sub;
    switch (r.type) {
      case 'items':
        return { text: t.autoNote || 'Unlocks automatically from the mission list.', jump: 'missions', label: 'Mission list ›' };
      case 'strands':
        return { text: t.autoNote, jump: 'optional-missions', label: 'Optional missions ›' };
      case 'goal':
        req = D.reqById(r.id); sub = req && req.sub && D.sub(req.sub);
        if (req && req.list) return { text: 'Tracked from: ' + req.name + ' (checklist).', jump: req.list === 'story' ? 'missions' : req.list === 'optional' ? 'optional-missions' : 'cl-' + req.list, label: 'Checklist ›' };
        if (sub && D.reqProgress(req).mapped) return { text: 'Tracked from: ' + req.name + ' (map markers or counter).', frame: sub.id, label: 'Show on map ›' };
        return { text: 'Tracked from: ' + (req ? req.name : r.id) + ' (counter on the 100% Checklist).', jump: 'cmp', label: 'Counter ›' };
      case 'subcategory':
        sub = D.sub([].concat(r.ids || r.id)[0]);
        return { text: 'Tracked from the map: ' + (sub ? sub.name : '') + '.', frame: sub && sub.id, label: 'Show on map ›' };
      case 'completion': return { text: 'Tracks your in-game 100% estimate.', jump: 'cmp', label: '100% checklist ›' };
      case 'allTrophies': return { text: 'Unlocks when every other trophy is done.' };
      default: return { text: 'Tick it when it pops in-game.', manual: true };
    }
  }

  function platFilter(el) {
    var terms = norm(PLQ).trim().split(/\s+/).filter(Boolean), n = 0;
    el.querySelectorAll('li.trophy').forEach(function (li) {
      var t = norm(li.textContent), ok = terms.every(function (w) { return t.indexOf(w) >= 0; });
      li.hidden = !ok; if (ok) n++;
    });
    el.querySelectorAll('.pl-sec, .pl-done').forEach(function (s) { s.hidden = !!terms.length && !s.querySelector('li.trophy:not([hidden])'); });
    var dd = el.querySelector('.pl-done'); if (dd && terms.length && !dd.hidden) dd.open = true;
    var info = el.querySelector('.plf-info'); if (info) info.textContent = terms.length ? n + ' match' + (n === 1 ? '' : 'es') : '';
  }
  function platinum(el, ctx) {
    var hide = U.lsGet(LS_SPOIL, false);
    var ae = document.activeElement, hadFocus = ae && ae.classList && ae.classList.contains('plf-q'), caret = hadFocus ? ae.selectionStart : 0;
    var all = D.trophies().map(function (t) { return { t: t, p: D.trophyProgress(t), k: tracking(t) }; });
    var plat = all.filter(function (x) { return (x.t.requirement || {}).type === 'allTrophies'; })[0];
    var rest = all.filter(function (x) { return x !== plat; });
    var done = all.filter(function (x) { return x.p.done; }).length;
    var grades = ['gold', 'silver', 'bronze'].map(function (g) {
      var l = all.filter(function (x) { return x.t.grade === g; });
      return '<span class="pl-grade"><span class="medal m-' + g + '"></span>' + l.filter(function (x) { return x.p.done; }).length + ' / ' + l.length + '</span>';
    }).join('');
    var auto = rest.filter(function (x) { return !x.k.manual; }).length;

    var missable = rest.filter(function (x) { return x.t.missable && !x.p.done; });
    var tracked = rest.filter(function (x) { return !x.p.done && !x.k.manual && !x.t.missable; })
      .sort(function (a, b) { return (b.p.max ? b.p.cur / b.p.max : 0) - (a.p.max ? a.p.cur / a.p.max : 0); });
    var manual = rest.filter(function (x) { return !x.p.done && x.k.manual && !x.t.missable; })
      .sort(function (a, b) { return ['gold', 'silver', 'bronze'].indexOf(a.t.grade) - ['gold', 'silver', 'bronze'].indexOf(b.t.grade); });
    var unlocked = rest.filter(function (x) { return x.p.done; });
    var spoilerCount = 0;

    function card(x) {
      var t = x.t, p = x.p, k = x.k;
      var masked = hide && t.hidden && !p.done;
      if (masked) spoilerCount++;
      var pct = p.max ? Math.round(p.cur / p.max * 100) : 0;
      return '<li class="trophy g-' + U.esc(t.grade || 'bronze') + (p.done ? ' done' : '') + (masked ? ' masked' : '') + '" data-tid="' + U.esc(t.id) + '">' +
        '<span class="medal m-' + (GRADE[t.grade] ? t.grade : 'bronze') + '" title="' + U.esc(t.grade || 'bronze') + '"></span>' +
        '<div class="tb"><b>' + (masked ? 'Hidden story trophy' : U.esc(t.name)) +
          (t.hidden ? ' <span class="tag">hidden</span>' : '') + (t.unconfirmed ? ' <span class="tag warn">unconfirmed</span>' : '') +
          (t.missable ? ' <span class="tag bad">missable</span>' : '') + (p.psn ? ' <span class="tag psn" title="Unlocked on PlayStation' + (p.psnAt ? ' ' + U.esc(U.timeAgo(p.psnAt)) : '') + '">PSN ✓</span>' : '') +
          (masked ? '' : ' ' + App.Focus.pin('trophy', t.id)) + '</b>' +
          '<small>' + (masked ? 'Story spoiler – <button class="link" data-reveal-t="' + U.esc(t.id) + '">show</button>' : U.esc(t.description || '')) + '</small>' +
          (t.missable && !p.done ? '<small class="pl-miss">⚠ ' + U.esc(t.missable) + '</small>' : '') +
          (masked ? '' : '<small class="pl-how">' + U.esc(k.text || '') +
            (k.frame ? ' <button class="link" data-frame="' + k.frame + '">' + k.label + '</button>' : '') +
            (k.jump ? ' <button class="link" data-jump="' + k.jump + '">' + k.label + '</button>' : '') + '</small>') +
          (!k.manual && !masked ? bar(p.cur, p.max) : '') + '</div>' +
        (k.manual ? '<label class="tm"' + (p.psn ? ' title="Unlocked on PlayStation"' : '') + '><input type="checkbox" data-trophy="' + U.esc(t.id) + '"' + (p.done ? ' checked' : '') + (p.psn ? ' disabled' : '') + '> Unlocked</label>'
                  : '<span class="num' + (p.done ? ' done' : '') + '">' + (p.done ? '✓' : (t.requirement && t.requirement.type === 'completion' ? p.cur + '%' : fmtGoal(p.cur) + ' / ' + fmtGoal(p.max)) +
                    '<small>' + pct + '%</small>') + '</span>') +
        '</li>';
    }
    function section(title, list, hint, cls) {
      if (!list.length) return '';
      return '<section class="pl-sec ' + (cls || '') + '"><h2 class="sec">' + title + '<span>' + list.length + '</span></h2>' +
        (hint ? '<p class="muted small">' + hint + '</p>' : '') + '<ul class="trophies">' + list.map(card).join('') + '</ul></section>';
    }

    el.innerHTML = '<div class="page-inner"><h1>Platinum Roadmap</h1>' +
      '<div class="stat-row">' +
        '<div class="stat big"><div class="ring plat" style="--p:' + U.pct(done, all.length) + '"><span>' + U.pct(done, all.length) + '%</span></div>' +
          '<div><b>' + done + ' / ' + all.length + ' trophies</b><small>' + (plat ? U.esc(plat.t.name) + ' – ' + (plat.p.done ? 'unlocked!' : (rest.length - unlocked.length) + ' to go') : '') + '</small>' +
          '<div class="pl-grades">' + grades + '</div></div></div>' +
        '<div class="stat"><b>' + auto + '</b><small>tracked automatically</small></div>' +
        '<div class="stat"><b>' + (rest.length - auto) + '</b><small>tick by hand</small></div>' +
        '<div class="stat"><b>' + D.completionScore().pct.toFixed(1) + '%</b><small>100% estimate (A Long Road)</small></div>' +
      '</div>' +
      (App.PSN ? App.PSN.cardHtml() : '') +
      '<div class="clf-bar"><input type="search" class="plf-q" placeholder="Search trophies…  ( / )" aria-label="Search trophies" value="' + U.esc(PLQ) + '"><span class="plf-info muted small"></span></div>' +
      '<label class="switch pl-spoil"><input type="checkbox" id="plSpoil"' + (hide ? ' checked' : '') + '> Hide names of hidden story trophies (spoilers)</label>' +
      section('Missable – do these first', missable, 'Only trophies that can be locked out. Missable optional missions are listed on the 100% Checklist.', 'pl-missable') +
      section('In progress – tracked automatically', tracked, 'Updates from the map, the mission lists and the 100% checklist. Closest to done first.') +
      section('Tick when unlocked', manual, 'These cannot be tracked from map data – tick them when the trophy pops.') +
      (unlocked.length ? '<details class="pl-done"' + (showDone ? ' open' : '') + '><summary><h2 class="sec">Unlocked<span>' + unlocked.length + '</span></h2></summary><ul class="trophies">' +
        unlocked.map(card).join('') + '</ul></details>' : '') +
      (plat ? '<section class="pl-sec"><h2 class="sec">Platinum</h2><ul class="trophies">' + card(plat) + '</ul></section>' : '') +
      ((window.GTA_TROPHY_SOURCES || []).length ? '<p class="muted small">Trophy list sources: ' + window.GTA_TROPHY_SOURCES.map(function (x) {
        return '<a href="' + U.esc(x.url) + '" target="_blank" rel="noopener noreferrer">' + U.esc(x.label) + '</a>'; }).join(' · ') + '</p>' : '') +
      '</div>';

    el.onchange = function (e) {
      if (e.target.matches('[data-trophy]')) S.setTrophyManual(e.target.dataset.trophy, e.target.checked);
      if (e.target.id === 'plSpoil') { U.lsSet(LS_SPOIL, e.target.checked); platinum(el, ctx); }
    };
    el.onclick = function (e) {
      var f = e.target.closest('[data-frame]'), j = e.target.closest('[data-jump]'), r = e.target.closest('[data-reveal-t]');
      if (f && ctx) ctx.frameSub(f.dataset.frame);
      if (j) {
        var id = j.dataset.jump; location.hash = '#checklist';
        setTimeout(function () { var t = document.getElementById(id) || document.querySelector('.' + id); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);
      }
      if (r) { var li = r.closest('li'); li.classList.remove('masked'); var x = all.filter(function (y) { return y.t.id === r.dataset.revealT; })[0];
        if (x) { li.outerHTML = card({ t: Object.assign({}, x.t, { hidden: false }), p: x.p, k: x.k }); } }
    };
    var dd = el.querySelector('.pl-done'); if (dd) dd.addEventListener('toggle', function () { if (!PLQ.trim()) showDone = dd.open; });
    var pq = el.querySelector('.plf-q');
    pq.oninput = function () { PLQ = pq.value; platFilter(el); };
    pq.onkeydown = function (e) { if (e.key === 'Escape') { pq.value = ''; pq.oninput(); } };
    if (hadFocus) { pq.focus(); pq.setSelectionRange(caret, caret); }
    platFilter(el);
  }

  /* ---------------- what's missing (everything between you and 100% + Platinum) ---------------- */
  var LS_MS = 'gta6tracker.missing.v1';
  var MS_UI = Object.assign({ show: 'all', sort: 'close' }, U.lsGet(LS_MS, {}));
  function missing(el, ctx) {
    var sh = D.shownPct(), hide = U.lsGet(LS_SPOIL, false), rows = [], byReq = {}, bySub = {}, nPlat = 0;
    D.completion().groups.forEach(function (g) { g.items.forEach(function (r) {
      var p = D.reqProgress(r); if (p.done) return;
      var sub = r.sub && D.sub(r.sub), left = Math.max(0, r.target - p.cur), act;
      if (sub && r.unit !== 'percent' && p.mapped) act = { frame: sub.id, label: 'Map ›' };
      else if (r.list) act = { jump: r.list === 'story' ? 'missions' : r.list === 'optional' ? 'optional-missions' : 'cl-' + r.list, label: 'Checklist ›' };
      else act = { req: r.id, label: 'Counter ›' };
      var row = { kind: '100', name: r.name, group: g.name, frac: p.frac, gain: r.weight * (1 - p.frac), tr: [], req: r,
        icon: sub ? App.Icons.tile(App.Icons.look(sub)) : '<span class="ms-ic">%</span>',
        num: fmt(r, p.cur) + ' / ' + fmt(r, r.target), left: fmt(r, left) + ' left', act: act, cur: p.cur, max: r.target };
      rows.push(row); byReq[r.id] = row; if (r.sub && r.unit !== 'percent') bySub[r.sub] = row;
    }); });
    D.trophies().forEach(function (t) {
      var r = t.requirement || { type: 'manual' }; if (r.type === 'allTrophies') return;
      var p = D.trophyProgress(t); if (p.done) return;
      nPlat++;
      /* a trophy that comes from the same counter as a 100% line is shown on that line, not twice */
      var same = r.type === 'goal' ? byReq[r.id] : r.type === 'subcategory' ? bySub[[].concat(r.ids || r.id || [])[0]] : null;
      if (same && !(hide && t.hidden)) { same.tr.push({ t: t, count: r.type === 'goal' ? (r.count || same.req.target) : p.max }); return; }
      var k = tracking(t), masked = hide && t.hidden;
      var frac = p.manual ? 0 : (p.max ? p.cur / p.max : 0);
      rows.push({ kind: 'plat', name: masked ? 'Hidden story trophy' : t.name, group: (t.grade || 'bronze') + ' trophy', frac: frac, gain: -1, manual: !!p.manual,
        icon: '<span class="medal m-' + (GRADE[t.grade] ? t.grade : 'bronze') + '"></span>', desc: masked ? '' : t.description,
        num: p.manual ? '' : (r.type === 'completion' ? p.cur + '%' : fmtGoal(p.cur) + ' / ' + fmtGoal(p.max)),
        left: p.manual ? 'Tick when it pops' : (r.type === 'completion' ? (100 - p.cur) + '% left' : fmtGoal(p.max - p.cur) + ' left'),
        act: k.frame ? { frame: k.frame, label: k.label } : k.jump ? { jump: k.jump === 'cmp' ? 'cmp-top' : k.jump, label: k.label } : { plat: 1, label: 'Platinum ›' },
        cur: p.cur, max: p.max });
    });
    var n100 = rows.filter(function (x) { return x.kind === '100'; }).length;
    var list = rows.filter(function (x) { return MS_UI.show === 'all' || x.kind === MS_UI.show; });
    list.sort(function (a, b) {
      if (!!a.manual !== !!b.manual) return a.manual ? 1 : -1;         // tick-by-hand trophies last
      if (MS_UI.sort === 'gain' && a.gain !== b.gain) return b.gain - a.gain;
      return b.frac - a.frac;
    });
    function seg(key, opts) {
      return '<div class="seg ms-seg" data-ms="' + key + '">' + opts.map(function (o) {
        return '<button data-v="' + o[0] + '" class="' + (MS_UI[key] === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>';
    }
    el.innerHTML = '<div class="page-inner"><h1>What\u2019s missing</h1>' +
      '<div class="stat-row">' +
        '<div class="stat big"><div class="ring" style="--p:' + sh.pct.toFixed(1) + '"><span>' + sh.pct.toFixed(sh.psn ? 0 : 1) + '%</span></div>' +
          '<div><b>' + n100 + ' requirement' + (n100 === 1 ? '' : 's') + ' left</b><small>' + (100 - sh.pct).toFixed(sh.psn ? 0 : 1) + '% to go' + (sh.psn ? ' (in-game, PlayStation)' : ' (estimate)') + '</small></div></div>' +
        '<div class="stat big"><div class="ring plat" style="--p:' + U.pct(D.trophies().length - 1 - nPlat, D.trophies().length - 1) + '"><span>' + nPlat + '</span></div>' +
          '<div><b>' + nPlat + ' trophies left</b><small>to the Platinum</small></div></div>' +
      '</div>' +
      '<div class="ms-bar">' + seg('show', [['all', 'Everything'], ['100', '100%'], ['plat', 'Platinum']]) +
        seg('sort', [['close', 'Closest to done'], ['gain', 'Biggest 100% gain']]) + '</div>' +
      (list.length ? '<ul class="ms-list">' + list.map(function (x) {
        var a = x.act;
        return '<li class="ms-row k-' + x.kind + '">' + x.icon +
          '<div class="ms-main"><b>' + U.esc(x.name) + '</b><small>' + U.esc(x.group) + (x.desc ? ' · ' + U.esc(x.desc) : '') + '</small>' +
            (x.tr && x.tr.length ? '<span class="ms-trs">' + x.tr.map(function (o) {
              var more = o.count > x.req.target;
              return '<span class="ms-tr' + (more ? ' more' : '') + '" title="' + U.esc(o.t.description || '') + '"><span class="medal m-' + (GRADE[o.t.grade] ? o.t.grade : 'bronze') + '"></span>' +
                U.esc(o.t.name) + (more ? ' · needs ' + fmt(x.req, o.count) + ' (more than 100%)' : ' · same goal') + '</span>';
            }).join('') + '</span>' : '') +
            (x.max && !x.manual ? bar(x.cur, x.max) : '') + '</div>' +
          '<div class="ms-num">' + (x.num ? '<span>' + U.esc(x.num) + '</span>' : '') + '<b>' + U.esc(x.left) + '</b>' +
            (x.gain > 0 ? '<small title="Adds this much to the 100% score">+' + x.gain.toFixed(x.gain < 1 ? 2 : 1) + '%</small>' : '') + '</div>' +
          '<button class="link ms-go"' + (a.frame ? ' data-frame="' + U.esc(a.frame) + '"' : a.jump ? ' data-jump="' + U.esc(a.jump) + '"' : a.req ? ' data-req-go="' + U.esc(a.req) + '"' : ' data-plat="1"') + '>' + U.esc(a.label) + '</button></li>';
      }).join('') + '</ul>' : '<p class="note">Nothing left here – well done! 🏆</p>') +
      '</div>';
    el.onclick = function (e) {
      var s = e.target.closest('[data-ms] button');
      if (s) { MS_UI[s.parentNode.dataset.ms] = s.dataset.v; U.lsSet(LS_MS, MS_UI); missing(el, ctx); return; }
      var f = e.target.closest('[data-frame]'), j = e.target.closest('[data-jump]'), q = e.target.closest('[data-req-go]');
      if (f) ctx.frameSub(f.dataset.frame);
      else if (e.target.closest('[data-plat]')) location.hash = '#platinum';
      else if (j || q) {
        location.hash = '#checklist';
        setTimeout(function () {
          var t = j ? document.getElementById(j.dataset.jump) : document.querySelector('[data-req="' + q.dataset.reqGo + '"]');
          if (t) { t.scrollIntoView({ behavior: 'smooth', block: j ? 'start' : 'center' }); if (q) { t.classList.add('flash-row'); setTimeout(function () { t.classList.remove('flash-row'); }, 1600); } }
        }, 150);
      }
    };
  }

  return { dashboard: dashboard, checklist: checklist, platinum: platinum, missing: missing };
})();
