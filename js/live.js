/* ==========================================================================
   LIVE PROGRESS → OBS OVERLAY
   Sends a small progress summary to the local server (scripts/serve.mjs,
   POST /api/progress) whenever progress changes; overlay.html shows it live.
   On the website it goes to your account instead (App.Cloud.live, overlay.html?key=…),
   and new PlayStation trophies become overlay popups from here.
   Silently does nothing when neither is there.
   ========================================================================== */
(function () {
  var D = App.Data, S = App.Store;
  var CLOUD = !!(App.Cloud && App.Cloud.on);
  if (location.protocol.indexOf('http') !== 0 || (window.GTA_HOSTED && !CLOUD)) return;
  var timer = null, disabled = false;

  function reqFor(subId) {
    var r = null;
    D.completion().groups.forEach(function (g) { g.items.forEach(function (x) { if (x.sub === subId && x.unit !== 'percent') r = x; }); });
    return r;
  }

  /* everything a single-tracker overlay can show (overlay.html?layout=task&track=sub:cocaine-flamingos) */
  function trackables() {
    var F = App.Focus, out = {}; if (!F) return out;
    function add(k, f) { var d = F.describe(f); if (d) { delete d.next; delete d.thumb; if (d.kind !== 'trophy') delete d.hint; out[k] = d; } }
    D.completion().groups.forEach(function (g) { g.items.forEach(function (r) {
      if (r.sub && r.unit !== 'percent') add('sub:' + r.sub, { kind: 'sub', id: r.sub }); else add('req:' + r.id, { kind: 'req', id: r.id });
    }); });
    D.trophies().forEach(function (t) { add('trophy:' + t.id, { kind: 'trophy', id: t.id }); });
    return out;
  }

  function summary() {
    var sc = D.completionScore(), sh = D.shownPct(), tr = D.trophies();
    var trDone = tr.filter(function (t) { return D.trophyProgress(t).done; }).length;
    var plat = tr.filter(function (t) { return (t.requirement || {}).type === 'allTrophies'; })[0];
    var cats = [];
    D.categories().forEach(function (c) {
      c.subs.forEach(function (s) {
        if (s.track === false) return;
        var req = reqFor(s.id), p = D.subProgress(s.id), cur, max;
        if (req) { var rp = D.reqProgress(req); cur = Math.min(Math.round(rp.cur), req.target); max = req.target; }
        else if (p.total) { cur = Math.min(p.found, p.total); max = p.total; }
        else return;
        var look = App.Icons.look(s);
        cats.push({ id: s.id, name: s.name, group: c.name, cur: cur, max: max, color: look.bg, fg: look.fg, sheet: look.sheet || null,
                    svg: look.sheet ? '' : App.Icons.svg(look.glyph), glyph: App.Icons.svg(look.glyph) });   // glyph: always vector (Stream Deck keys)
      });
    });
    var groups = D.completion().groups.map(function (g) {
      var w = 0, e = 0; g.items.forEach(function (r) { w += r.weight; e += r.weight * D.reqProgress(r).frac; });
      return { name: g.name, earned: +e.toFixed(2), weight: w };
    });
    var rec = S.recent(1)[0], last = null;
    if (rec && D.get(rec[0])) { var it = D.get(rec[0]); last = { name: it.name, sub: D.sub(it.subcategory).name, at: rec[1] }; }
    return {
      pct: +sh.pct.toFixed(2), pctSource: sh.psn ? 'psn' : 'estimate', estPct: +sc.pct.toFixed(2), reqDone: sc.done, reqTotal: sc.total,
      trophies: { done: trDone, total: tr.length, platinum: plat ? D.trophyProgress(plat).done : false },
      cats: cats, groups: groups, last: last, session: App.Session ? App.Session.stats() : null, focus: App.Focus ? App.Focus.describe() : null, focusRef: App.Focus ? App.Focus.get() : null,
      target: App.Guide && App.Guide.keyTarget ? App.Guide.keyTarget() : null, track: trackables(), updatedAt: Date.now()
    };
  }

  function send() {
    if (disabled) return;
    if (CLOUD) { if (App.Cloud.signedIn()) App.Cloud.live.push(summary()).catch(function () {}); return; }
    fetch('api/progress', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(summary()) })
      .then(function (r) { if (r.status === 404 || r.status === 405) disabled = true; })   // plain static host: no live API
      .catch(function () {});
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(send, CLOUD ? 1200 : 250); }

  /* website: a trophy that PSN sync newly reports (earned in the last 30 min) -> popup in OBS */
  if (CLOUD && App.PSN) {
    var seen = null;
    App.PSN.subscribe(function () {
      var st = App.PSN.status(), list = (st && st.trophies) || []; if (!list.length) return;
      var earned = list.filter(function (t) { return t.earned; });
      if (seen) earned.filter(function (t) { return !seen[t.id] && Date.now() - t.earnedAt < 30 * 60000; })
        .sort(function (a, b) { return a.earnedAt - b.earnedAt; })
        .forEach(function (t) {
          App.Cloud.live.alert({ key: t.id + '|' + t.earnedAt, id: t.id, name: t.name, detail: t.detail, type: t.type,
            icon: String(t.icon || '').indexOf('https://') === 0 ? t.icon : '', rate: t.rate, earnedAt: t.earnedAt, game: st.title ? st.title.name : '' }).catch(function () {});
        });
      seen = {}; earned.forEach(function (t) { seen[t.id] = 1; });
    });
  }

  S.subscribe(schedule);
  D.subscribe(schedule);
  if (App.Focus) App.Focus.subscribe(schedule);
  if (App.PSN) App.PSN.subscribe(schedule);
  if (App.Session) App.Session.subscribe(schedule);
  setInterval(function () { if (!document.hidden) schedule(); }, 60000);   // keeps the session timer in OBS current
  /* route / "I'm here" changes have no event: send when the next target changes */
  var lastT = '';
  setInterval(function () {
    var t = App.Guide && App.Guide.keyTarget ? App.Guide.keyTarget() : null, k = t ? t.id + '|' + t.dist + '|' + t.stop : '';
    if (k !== lastT) { lastT = k; schedule(); }
  }, 1500);
  schedule();
  App.Live = { summary: summary, send: send,
    DEFAULT_CATS: ['cocaine-flamingos', 'basketball-hoops', 'stunts', 'waink-locations', 'illegal-operations'] };
})();
