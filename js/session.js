/* ==========================================================================
   SESSION COUNTER
   "This session: 14 found · 2 trophies · +3%" – in the top bar and in the
   OBS overlay (summary.session, sent by js/live.js).
   A session starts when you open the tracker after 4 hours without activity,
   or when you press "New session". Stored in gta6tracker.session.v1:
     start      when the session began
     pct / psn  the 100% figure at the start (in-game % when PSN is connected)
     trophies   ids of trophies already unlocked at the start
     last       last activity (kept fresh while the tracker is open)
   ========================================================================== */
App.Session = (function () {
  var U = App.util, D = App.Data, S = App.Store;
  var LS = 'gta6tracker.session.v1', IDLE = 4 * 3600e3;
  var st = U.lsGet(LS, null), subs = new Set();

  function doneTrophies() {
    return D.trophies().filter(function (t) { return D.trophyProgress(t).done; }).map(function (t) { return t.id; });
  }
  function fresh() {
    var sh = D.shownPct();
    st = { start: Date.now(), last: Date.now(), pct: sh.pct, psn: !!sh.psn, est: sh.est, trophies: doneTrophies() };
    save();
  }
  function save() { U.lsSet(LS, st); }
  if (!st || !st.start || Date.now() - (st.last || 0) > IDLE) fresh();

  function stats() {
    var sh = D.shownPct(), found = 0, ticked = 0, names = [];
    Object.keys(S.get().found).forEach(function (id) {
      if ((S.foundAt(id) || 0) < st.start) return;
      if (D.get(id)) found++; else ticked++;                 // map markers vs missions / checklist entries
    });
    var before = new Set(st.trophies || []);
    D.trophies().forEach(function (t) {
      var p = D.trophyProgress(t);
      if (p.done && !before.has(t.id) && !(p.psnAt && p.psnAt < st.start)) names.push(t.name);   // PSN: only ones earned after the start
    });
    /* compare like with like: in-game % (PSN) with in-game %, estimate with estimate */
    var gain = sh.psn && st.psn ? sh.pct - st.pct : sh.est - (st.est != null ? st.est : st.pct);
    return { since: st.start, found: found, ticked: ticked, trophies: names.length, trophyNames: names.slice(-5),
             gain: Math.max(0, +gain.toFixed(2)), psn: !!(sh.psn && st.psn), minutes: Math.floor((Date.now() - st.start) / 60000) };
  }
  function dur(min) { return min < 60 ? min + ' min' : Math.floor(min / 60) + ' h ' + (min % 60 ? (min % 60) + ' min' : ''); }

  /* ---------- top bar: compact "Session" item, details in a popover ---------- */
  var box = document.createElement('div');
  box.className = 'sess-top'; box.id = 'sessionBox';
  var pill = document.getElementById('overallPill');
  pill.parentNode.insertBefore(box, pill);
  var openPop = false;
  function gainTxt(s) { return '+' + (s.psn ? Math.round(s.gain) : s.gain.toFixed(1)) + '%'; }
  function render() {
    var s = stats();
    box.classList.toggle('idle', !openPop && !s.found && !s.ticked && !s.trophies);   // nothing yet this session: stay out of the way
    box.innerHTML = '<button class="ov-item sess-btn" aria-expanded="' + openPop + '" title="This session – click for details">' +
        '<span class="sess-dot" aria-hidden="true"></span><b>' + s.found + '</b><small>found</small><b class="up">' + gainTxt(s) + '</b><small>' + dur(s.minutes) + '</small></button>' +
      (openPop ? '<div class="sess-pop" role="dialog" aria-label="This session">' +
        '<div class="sess-h"><small>This session</small><span>since ' + new Date(s.since).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' · ' + dur(s.minutes) + '</span></div>' +
        '<div class="sess-n"><span><b>' + s.found + '</b>found</span>' + (s.ticked ? '<span><b>' + s.ticked + '</b>missions</span>' : '') +
        '<span><b>' + s.trophies + '</b>troph' + (s.trophies === 1 ? 'y' : 'ies') + '</span>' +
        '<span title="' + (s.psn ? 'In-game % from PlayStation' : 'Site estimate') + '"><b class="up">' + gainTxt(s) + '</b>100%</span></div>' +
        (s.trophyNames.length ? '<p class="sess-tr">Trophies: ' + s.trophyNames.map(U.esc).join(', ') + '</p>' : '') +
        '<p class="sess-note">A new session starts after 4 hours away.' + (window.GTA_HOSTED ? '' : ' Also shown in OBS (Session layout).') + '</p>' +
        '<button class="sess-new">↺ Start a new session</button></div>' : '');
  }
  box.addEventListener('click', function (e) {
    e.stopPropagation();                                   // the re-render detaches the clicked button
    if (e.target.closest('.sess-btn')) { openPop = !openPop; render(); return; }
    if (e.target.closest('.sess-new')) {
      if (!confirm('Start a new session? The counters start again from 0 (your progress is not touched).')) return;
      fresh(); render(); emit();
    }
  });
  document.addEventListener('click', function (e) { if (openPop && !box.contains(e.target)) { openPop = false; render(); } });
  document.addEventListener('keydown', function (e) { if (openPop && e.key === 'Escape') { openPop = false; render(); } });
  function emit() { subs.forEach(function (f) { try { f(); } catch (e) {} }); }
  function touch() { st.last = Date.now(); save(); }
  var t = null;
  function changed() { touch(); clearTimeout(t); t = setTimeout(function () { render(); emit(); }, 120); }
  S.subscribe(changed);
  if (App.PSN) App.PSN.subscribe(changed);
  setInterval(function () { if (!document.hidden) { touch(); render(); } }, 60000);
  render();

  return { stats: stats, reset: function () { fresh(); render(); emit(); }, subscribe: function (f) { subs.add(f); } };
})();
