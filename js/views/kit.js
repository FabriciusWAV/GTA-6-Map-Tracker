/* ==========================================================================
   VIEW KIT – helpers shared by the Dashboard, 100% Checklist, Platinum and
   What's missing pages (js/views/*.js). All read from App.Data + App.Store,
   the same database as the map.
   ========================================================================== */
App.Views = App.Views || {};
App.ViewKit = (function () {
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
                (sub && r.unit !== 'percent' ? '<small class="req-map">From the map: ' + p.found + (r.setsOf ? ' of ' + p.mapped + ' complete' : ' found of ' + p.mapped + ' mapped') +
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

  var LS_SPOIL = 'gta6tracker.hideSpoilers.v1';
  function norm(t) { return String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, ''); }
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


  return { GRADE: GRADE, bar: bar, fmt: fmt, fmtGoal: fmtGoal, platGoals: platGoals, platExtras: platExtras, missionsHtml: missionsHtml, bindMissions: bindMissions, biggestWins: biggestWins, completionHtml: completionHtml, bindCompletion: bindCompletion, setCounter: setCounter, platHtml: platHtml, emptyNote: emptyNote, norm: norm, tracking: tracking, LS_SPOIL: LS_SPOIL };
})();
