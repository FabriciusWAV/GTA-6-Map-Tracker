/* ==========================================================================
   DASHBOARD – progress per day, biggest wins, map cards, activity
   ========================================================================== */
(function () {
  var U = App.util, D = App.Data, S = App.Store, K = App.ViewKit;
  var GRADE = K.GRADE, bar = K.bar, fmt = K.fmt, fmtGoal = K.fmtGoal, platGoals = K.platGoals, platExtras = K.platExtras, missionsHtml = K.missionsHtml, bindMissions = K.bindMissions, biggestWins = K.biggestWins, completionHtml = K.completionHtml, bindCompletion = K.bindCompletion, setCounter = K.setCounter, platHtml = K.platHtml, emptyNote = K.emptyNote, norm = K.norm, tracking = K.tracking, LS_SPOIL = K.LS_SPOIL;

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

  /* ---------------- daily goal + streak (gta6tracker.goal.v1) ---------------- */
  var LS_GOAL = 'gta6tracker.goal.v1';
  function goalOf() { var g = U.lsGet(LS_GOAL, null); return g && g.perDay > 0 ? g.perDay : 25; }
  function goalHtml() {
    var goal = goalOf(), found = S.get().found, perDay = {};
    Object.keys(found).forEach(function (id) { var k = dayKey(found[id]); perDay[k] = (perDay[k] || 0) + 1; });
    var now = new Date(), today = perDay[dayKey(now)] || 0, streak = 0;
    /* days in a row that reached the goal; today counts once it is reached */
    for (var i = today >= goal ? 0 : 1; i < 400; i++) {
      var d = new Date(now.getTime() - i * 864e5);
      if ((perDay[dayKey(d)] || 0) >= goal) streak++; else break;
    }
    var pct = Math.min(100, today / goal * 100);
    return '<div class="stat big goal-stat"><div class="ring goal' + (today >= goal ? ' met' : '') + '" style="--p:' + pct.toFixed(1) + '"><span>' + today + '</span></div>' +
      '<div><b>Today</b><small>' + (today >= goal ? 'Goal of ' + goal + ' reached 🎉' : (goal - today) + ' more to reach today’s goal of ' + goal) +
      ' · ' + (streak ? '🔥 ' + streak + ' day' + (streak > 1 ? 's' : '') + ' in a row' : 'no streak yet') + '</small>' +
      '<button class="link" data-goal>Change goal</button></div></div>';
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
        goalHtml() +
        '<div class="stat"><b>' + o.found + '</b><small>map locations done</small></div>' +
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
      if (e.target.closest('[data-goal]')) {
        var n = parseInt(prompt('How many things do you want to tick off per day?', goalOf()), 10);
        if (n > 0 && n < 10000) { U.lsSet(LS_GOAL, { perDay: n }); if (App.Backup) App.Backup.schedule(); dashboard(el, ctx); }
        return;
      }
      if (f) ctx.frameSub(f.dataset.frame);
      if (r) ctx.reveal(r.dataset.reveal);
    };
  }

  App.Views.dashboard = dashboard;
})();
