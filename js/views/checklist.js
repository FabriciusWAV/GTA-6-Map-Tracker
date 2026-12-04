/* ==========================================================================
   100% CHECKLIST – requirements, missions, checklists, locations
   ========================================================================== */
(function () {
  var U = App.util, D = App.Data, S = App.Store, K = App.ViewKit;
  var GRADE = K.GRADE, bar = K.bar, fmt = K.fmt, fmtGoal = K.fmtGoal, platGoals = K.platGoals, platExtras = K.platExtras, missionsHtml = K.missionsHtml, bindMissions = K.bindMissions, biggestWins = K.biggestWins, completionHtml = K.completionHtml, bindCompletion = K.bindCompletion, setCounter = K.setCounter, platHtml = K.platHtml, emptyNote = K.emptyNote, norm = K.norm, tracking = K.tracking, LS_SPOIL = K.LS_SPOIL;

  /* ---------------- 100% checklist ---------------- */
  var CL = { q: '', status: 'all' }, openSubs = {};
  var LS_CLF = 'gta6tracker.clFilter.v1', CLF = Object.assign({ q: '', hide: false }, U.lsGet(LS_CLF, {}), { q: '' });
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

  App.Views.checklist = checklist;
})();
