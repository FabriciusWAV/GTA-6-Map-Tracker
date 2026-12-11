/* ==========================================================================
   PLAY VIEW (#play) – the phone / second-screen companion
   One current type, the next marker to get, a small map and three big
   buttons: Found · Skip · Undo. Keeps the screen on where the browser allows.
   ========================================================================== */
(function () {
  var U = App.util, D = App.Data, S = App.Store, F = App.Focus;
  var LS = 'gta6tracker.play.v1';
  var st = Object.assign({ wake: true }, U.lsGet(LS, {}));
  var cur = null, skipped = [], last = null, mini = null, built = null, active = false;
  function save() { U.lsSet(LS, { wake: st.wake }); }

  /* ---------- keep the screen on (Screen Wake Lock API) ---------- */
  var lock = null, wakeErr = '';
  function wakeSupported() { return 'wakeLock' in navigator; }
  function wakeOn() {
    if (!st.wake || !active || !wakeSupported() || document.hidden || lock) return;
    navigator.wakeLock.request('screen').then(function (l) {
      lock = l; wakeErr = ''; l.addEventListener('release', function () { lock = null; renderWake(); });
      renderWake();
    }).catch(function () { lock = null; wakeErr = 'tap the page once to turn it on'; renderWake(); });
  }
  function wakeOff() { if (lock) { lock.release().catch(function () {}); lock = null; } }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) wakeOn(); });
  function renderWake() {
    var el = built && built.querySelector('.pv-wake small'); if (!el) return;
    el.textContent = !wakeSupported() ? (window.isSecureContext ? 'not supported by this browser' :
      'needs https or localhost – on a Wi-Fi address, set a longer screen timeout on your phone') : lock ? 'on' : !st.wake ? 'off' : wakeErr || 'waiting…';
  }

  /* ---------- which marker is next ---------- */
  function reqForSub(subId) {
    var r = null; D.completion().groups.forEach(function (g) { g.items.forEach(function (x) { if (x.sub === subId && x.unit !== 'percent') r = x; }); });
    return r;
  }
  function nearest(subId, from) {
    var best = null, bd = Infinity;
    D.items().forEach(function (i) {
      if (i.subcategory !== subId || S.isFound(i.id) || !D.shown(i.subcategory) || skipped.indexOf(i.id) >= 0 || (App.UI && App.UI.kindHidden && App.UI.kindHidden(i))) return;   // sets or kinds switched off in the Map index
      var d = from ? Math.hypot(i.world.x - from.x, i.world.y - from.y) : 0;
      if (d < bd) { bd = d; best = i; }
    });
    if (!best && skipped.length) { skipped = []; return nearest(subId, from); }   // every one skipped: start over
    return best;
  }
  function target(f) {
    var c = cur && D.get(cur);
    if (c && c.subcategory === f.id && !S.isFound(c.id)) return c;
    var it = f.itemId && D.get(f.itemId);
    if (it && it.subcategory === f.id && !S.isFound(it.id) && skipped.indexOf(it.id) < 0) { cur = it.id; return it; }
    var from = last && D.get(last) ? D.get(last).world : (App.Map.leaflet() ? App.Map.fromLL(App.Map.leaflet().getCenter()) : null);
    it = nearest(f.id, from); cur = it ? it.id : null; return it;
  }

  /* ---------- markup ---------- */
  function skeleton(el) {
    el.innerHTML = '<div class="pv">' +
      '<div class="pv-task"></div>' +
      '<div class="pv-card"><div class="pv-mini"></div><div class="pv-info"></div></div>' +
      '<div class="pv-btns">' +
        '<button class="pv-found" data-pv="found"><span>✓</span><em class="pv-verb">Found</em></button>' +
        '<button class="pv-skip" data-pv="skip"><span>›</span>Skip</button>' +
        '<button class="pv-undo" data-pv="undo"><span>↺</span>Undo</button>' +
      '</div>' +
      '<div class="pv-pick" hidden></div>' +
      '<div class="pv-foot"><label class="switch pv-wake"><input type="checkbox" data-pv="wake"> Keep screen on <small></small></label>' +
        '<button class="link" data-pv="change">Change type</button><a class="link pv-full" href="#map">Open the full map ›</a></div>' +
    '</div>';
    built = el.querySelector('.pv');
    built.querySelector('[data-pv="wake"]').checked = st.wake;
    mini = App.Map.mini(built.querySelector('.pv-mini'));
    el.addEventListener('click', onClick);
    el.addEventListener('change', function (e) {
      if (e.target.dataset.pv === 'wake') { st.wake = e.target.checked; save(); if (st.wake) wakeOn(); else wakeOff(); renderWake(); }
    });
  }

  function pickerHtml() {
    var rows = [];
    D.categories().forEach(function (c) { c.subs.forEach(function (s) {
      if (s.track === false) return;
      var p = D.subProgress(s.id); if (!p.mapped || p.found >= p.mapped) return;
      var req = reqForSub(s.id), need = req ? Math.max(0, req.target - Math.round(D.reqProgress(req).cur)) : p.total - p.found;
      rows.push({ s: s, p: p, need: need });
    }); });
    rows.sort(function (a, b) { return (b.need > 0) - (a.need > 0) || b.need - a.need; });
    return '<h2>What are you collecting?</h2><ul>' + rows.map(function (r) {
      return '<li><button data-pv-sub="' + U.esc(r.s.id) + '">' + App.Icons.tile(App.Icons.look(r.s)) + '<span>' + U.esc(r.s.name) +
        '<small>' + (r.need ? r.need + ' still needed for 100%' : 'done for 100% · ' + (r.p.mapped - r.p.found) + ' more on the map') + '</small></span>' +
        '<b>' + r.p.found + '/' + r.p.mapped + '</b></button></li>';
    }).join('') + '</ul>';
  }

  var picking = false;
  function render(el, ctx) {
    active = true;
    if (!built || !el.contains(built)) skeleton(el);
    var f = F.get(), sub = f && f.kind === 'sub' ? D.sub(f.id) : null;
    var pick = built.querySelector('.pv-pick'), showPick = picking || !sub;
    pick.hidden = !showPick;
    built.classList.toggle('picking', showPick);
    renderWake(); wakeOn();
    if (showPick) {
      pick.innerHTML = (sub ? '<button class="link pv-back" data-pv="back">‹ Back to ' + U.esc(sub.name) + '</button>' : '') + pickerHtml();
      return;
    }
    var d = F.describe(), it = target(f), req = reqForSub(sub.id);
    built.querySelector('.pv-task').innerHTML = App.Icons.tile(App.Icons.look(sub), 'lg') +
      '<div><small>' + U.esc(D.cat(sub.category).name) + '</small><b>' + U.esc(sub.name) + '</b></div>' +
      '<div class="pv-num' + (d && d.done ? ' done' : '') + '"><b>' + (d ? U.esc(d.curText) : '') + '</b>/' + (d ? U.esc(d.maxText) : '') +
        (req ? '<small>for 100%</small>' : '') + '</div>' +
      '<div class="bar"><i style="width:' + (d && d.max ? Math.min(100, d.cur / d.max * 100) : 0) + '%"></i></div>';
    var info = built.querySelector('.pv-info');
    built.querySelector('.pv-found').disabled = !it;
    built.querySelector('.pv-verb').textContent = D.verb(sub.id).done;
    built.querySelector('.pv-skip').disabled = !it;
    if (!it) {
      info.innerHTML = '<p class="pv-none">Every ' + U.esc(sub.name) + ' on the map is ' + D.verb(sub.id).lower + '<br><button class="link" data-pv="change">Pick another type ›</button></p>';
      mini.show(null);
      return;
    }
    var area = App.AreaView ? App.AreaView.areaOf(it) : '', prev = last && D.get(last);
    var dist = prev ? Math.round(Math.hypot(it.world.x - prev.world.x, it.world.y - prev.world.y)) : null;
    var note = App.UI && App.UI.note ? App.UI.note(it.id) : '';
    info.innerHTML = '<div class="pv-thumb" hidden></div>' +
      '<h2>' + U.esc(it.name) + '</h2>' +
      '<small class="pv-where">' + U.esc(area) + (dist != null ? ' · ' + (dist >= 1000 ? (dist / 1000).toFixed(1) + ' km' : dist + ' m') + ' from the last one' : '') + '</small>' +
      (note ? '<p class="pv-note">' + U.esc(note) + '</p>' : '') +
      (it.description ? '<div class="rich">' + U.richText(it.description) + '</div>' : '') +
      (it.hints && it.hints.length ? '<ul class="hints">' + it.hints.slice(0, 3).map(function (h) { return '<li>' + U.esc(h) + '</li>'; }).join('') + '</ul>' : '');
    built.querySelector('.pv-full').href = '#map/' + encodeURIComponent(it.id);
    setTimeout(function () { mini.invalidate(); mini.show(it, 4.75); }, 0);
    App.Images.forItem(it).then(function (imgs) {
      var box = info.querySelector('.pv-thumb'); if (!box || cur !== it.id || !imgs.length) return;
      var im = imgs[0];
      box.hidden = false;
      box.innerHTML = '<img src="' + U.esc(im.thumbnailUrl || im.url) + '" alt="" loading="lazy">' + (imgs.length > 1 ? '<span>1/' + imgs.length + '</span>' : '');
      box.querySelector('img').onerror = function () { box.hidden = true; };
      box.onclick = function () { location.hash = '#map/' + encodeURIComponent(it.id); };
    });
  }

  function onClick(e) {
    wakeOn();                                                   // a tap counts as user activation for the wake lock
    var b = e.target.closest('[data-pv], [data-pv-sub]'); if (!b) return;
    var el = document.getElementById('view-play'), f = F.get();
    if (b.dataset.pvSub) { picking = false; cur = null; skipped = []; F.set({ kind: 'sub', id: b.dataset.pvSub, itemId: '' }); return; }
    var a = b.dataset.pv;
    if (a === 'change') { picking = true; render(el); return; }
    if (a === 'back') { picking = false; render(el); return; }
    if (a === 'found' && cur) {
      last = cur; var done = cur; cur = null;
      S.setFound(done, true);
      if (navigator.vibrate) navigator.vibrate(30);
      return;                                                   // the store change re-renders the view
    }
    if (a === 'skip' && cur) { skipped.push(cur); last = cur; cur = null; render(el); return; }
    if (a === 'undo' && App.UI && App.UI.undo) {
      var u = App.UI.undo();
      if (u && u.id && f && D.get(u.id) && D.get(u.id).subcategory === f.id && !S.isFound(u.id)) { cur = u.id; render(el); }
    }
  }

  /* leaving the view: let the screen sleep again */
  window.addEventListener('hashchange', function () {
    if (!/^#play/.test(location.hash)) { active = false; wakeOff(); }
  });

  App.Views.play = render;
})();
