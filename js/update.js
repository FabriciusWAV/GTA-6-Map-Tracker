/* ==========================================================================
   NEW VERSION, BY ITSELF (the GitHub Pages version)
   GitHub Pages gives every file the time of the last publish as Last-Modified.
   The page remembers that time when it opens and asks again (a tiny HEAD
   request, no cache) when you come back to the tab and every 5 minutes.
   A newer publish:
     - tab in the background, or you just came back -> save, then reload at once
     - you are using it right now -> a toast with "Update"; it also updates the
       next time you leave the tab
   F5 always gets the newest files too (sw.js asks the server first).
   ========================================================================== */
(function () {
  if (!window.GTA_HOSTED || location.protocol.indexOf('http') !== 0) return;
  var U = App.util, base = Date.parse(document.lastModified) || Date.now(), ready = false, offered = false, busy = false;
  var EVERY = 5 * 60000, NEWER = 30000;

  function stamp() {
    return fetch(location.pathname, { method: 'HEAD', cache: 'no-store' })
      .then(function (r) { return r.ok ? Date.parse(r.headers.get('Last-Modified')) || 0 : 0; }, function () { return 0; });
  }
  function apply() {
    if (busy) return; busy = true;
    try { sessionStorage.setItem('vimap.updated', '1'); } catch (e) {}
    var save = App.Cloud && App.Cloud.saveNow ? App.Cloud.saveNow() : null;
    Promise.resolve(save).catch(function () {}).then(function () { location.reload(); });
  }
  function check(cameBack) {
    if (ready) { if (document.hidden || cameBack) apply(); return; }
    stamp().then(function (t) {
      if (!t || t - base < NEWER) return;
      ready = true;
      if (document.hidden || cameBack) { apply(); return; }
      if (!offered) { offered = true; U.toast('A new version of the tracker is ready', { label: 'Update', fn: apply }, 15000); }
    });
  }

  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (ready) apply(); } else check(true); });
  window.addEventListener('online', function () { check(false); });
  setInterval(function () { if (!document.hidden) check(false); }, EVERY);

  try {
    if (sessionStorage.getItem('vimap.updated')) {
      sessionStorage.removeItem('vimap.updated');
      window.addEventListener('load', function () { setTimeout(function () { U.toast('Updated to the newest version'); }, 1200); });
    }
  } catch (e) {}
})();
