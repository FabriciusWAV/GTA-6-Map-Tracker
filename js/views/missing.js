/* ==========================================================================
   WHAT'S MISSING – everything between you and 100% + the Platinum
   ========================================================================== */
(function () {
  var U = App.util, D = App.Data, S = App.Store, K = App.ViewKit;
  var GRADE = K.GRADE, bar = K.bar, fmt = K.fmt, fmtGoal = K.fmtGoal, platGoals = K.platGoals, platExtras = K.platExtras, missionsHtml = K.missionsHtml, bindMissions = K.bindMissions, biggestWins = K.biggestWins, completionHtml = K.completionHtml, bindCompletion = K.bindCompletion, setCounter = K.setCounter, platHtml = K.platHtml, emptyNote = K.emptyNote, norm = K.norm, tracking = K.tracking, LS_SPOIL = K.LS_SPOIL;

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
        seg('sort', [['close', 'Closest to done'], ['gain', 'Biggest 100% gain']]) +
        '<button class="ob-btn ms-copy" data-ms-copy title="Copy this list as plain text (Discord, notes …)">Copy as text</button></div>' +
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
    function asText() {
      var out = ['GTA VI – what’s missing · ' + new Date().toLocaleDateString(),
                 sh.pct.toFixed(sh.psn ? 0 : 1) + '% complete · ' + n100 + ' requirements and ' + nPlat + ' trophies left', ''];
      [['100', '100% completion'], ['plat', 'Platinum']].forEach(function (k) {
        var part = list.filter(function (x) { return x.kind === k[0]; }); if (!part.length) return;
        out.push(k[1] + ':');
        part.forEach(function (x) {
          out.push('- ' + x.name + (x.num ? ' – ' + x.num : '') + ' (' + x.left + ')' + (x.gain > 0 ? ' +' + x.gain.toFixed(x.gain < 1 ? 2 : 1) + '%' : ''));
        });
        out.push('');
      });
      return out.join('\n').trim();
    }
    el.onclick = function (e) {
      if (e.target.closest('[data-ms-copy]')) { U.copy(asText(), 'Copied the list'); return; }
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

  App.Views.missing = missing;
})();
