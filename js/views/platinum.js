/* ==========================================================================
   PLATINUM ROADMAP
   ========================================================================== */
(function () {
  var U = App.util, D = App.Data, S = App.Store, K = App.ViewKit;
  var GRADE = K.GRADE, bar = K.bar, fmt = K.fmt, fmtGoal = K.fmtGoal, platGoals = K.platGoals, platExtras = K.platExtras, missionsHtml = K.missionsHtml, bindMissions = K.bindMissions, biggestWins = K.biggestWins, completionHtml = K.completionHtml, bindCompletion = K.bindCompletion, setCounter = K.setCounter, platHtml = K.platHtml, emptyNote = K.emptyNote, norm = K.norm, tracking = K.tracking, LS_SPOIL = K.LS_SPOIL;

  /* ---------------- platinum tracker (roadmap) ---------------- */
  var showDone = false, PLQ = '';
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
          (t.missable && !p.done ? '<small class="pl-miss">Missable: ' + U.esc(t.missable) + '</small>' : '') +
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

  App.Views.platinum = platinum;
})();
