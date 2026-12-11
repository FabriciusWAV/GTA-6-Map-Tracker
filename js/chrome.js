/* ==========================================================================
   QUIET CHROME (Fase 7) – fewer things on screen, same features
   - "⋯" menu in the top bar: OBS Overlay, Play view, command palette,
     quick map mode, keyboard shortcuts, settings
   - Settings sheet: the old "Data & map tools" list, grouped
     (Backup · Profiles · Phone & alerts · Markers · Poster image)
   - One layer button on the map: Detailed · Poster · Area completion
   ========================================================================== */
App.Settings = (function () {
  var $ = function (s) { return document.querySelector(s); }, U = App.util;
  function ln(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var IC = {
    more: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18.5" cy="12" r="1.7"/></svg>',
    gear: ln('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>'),
    layers: ln('<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>'),
    obs: ln('<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8"/><circle cx="12" cy="11" r="2" fill="currentColor"/>'),
    install: ln('<path d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5"/><path d="M5 17v2.5h14V17"/>'),
    phone: ln('<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>'),
    cmd: ln('<path d="M9 6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3Z"/>'),
    bolt: ln('<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>'),
    keys: ln('<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>')
  };

  /* ---------- settings sheet ---------- */
  var dlg = document.createElement('dialog');
  dlg.className = 'settings-dlg'; dlg.id = 'settingsDlg';
  dlg.innerHTML = '<div class="st"><div class="st-head"><h2>Settings</h2><button class="st-x" data-close aria-label="Close">×</button></div><div class="st-body"></div></div>';
  document.body.appendChild(dlg);
  var body = dlg.querySelector('.st-body');
  function group(id, title, ids) {
    var sec = document.createElement('section'); sec.className = 'st-sec'; sec.dataset.sec = id;
    sec.innerHTML = '<h3>' + title + '</h3><div class="st-card"></div>';
    var card = sec.querySelector('.st-card');
    ids.forEach(function (sel) { var el = $(sel); if (!el) return; card.appendChild(el.closest('label.switch') || el); });
    if (card.children.length) body.appendChild(sec);
  }
  group('backup', 'Backup', ['#backupStatus', '#backupRestore', '#progressExport', '#progressImport']);
  group('profiles', 'Profiles', ['#profileRow']);
  group('phone', 'Phone & alerts', ['#phoneBtn', '#notifySound', '#notifyDesktop']);
  group('markers', 'Markers', ['#addMode', '#importBtn', '#exportBtn', '#sheetToggle']);
  group('poster', 'Poster image', ['#mapImgBtn', '#mapImgReset']);
  var errs = $('#dataErrors'); if (errs) body.appendChild(errs);
  if (window.GTA_APP_VERSION) { var ver = document.createElement('p'); ver.className = 'st-ver'; ver.textContent = 'VI Map Tracker ' + window.GTA_APP_VERSION; body.appendChild(ver); }
  if (window.GTA_HOSTED) {
    var foot = document.createElement('p'); foot.className = 'st-links';
    foot.innerHTML = '<a href="about.html">About</a> · <a href="https://github.com/FabriciusWAV/GTA-6-Map-Tracker/issues/new" target="_blank" rel="noopener">Send feedback</a> · <a href="privacy.html">Privacy</a> · <a href="terms.html">Terms</a>';
    body.appendChild(foot);
  }
  var pb = $('#phoneBtn'); if (pb) pb.textContent = 'Open on your phone…';
  var oldTools = $('#tools'); if (oldTools) oldTools.remove();

  /* buttons that start something on the map close the sheet first */
  ['#addMode', '#mapImgBtn', '#importBtn', '#phoneBtn', '#backupRestore', '#progressImport'].forEach(function (s) {
    var b = $(s); if (b) b.addEventListener('click', function () { if (dlg.open) dlg.close(); }, true);
  });
  dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });

  function open(section) {
    if (!dlg.open) dlg.showModal();
    var s = section && dlg.querySelector('[data-sec="' + section + '"]');
    if (s) s.scrollIntoView({ block: 'start' });
  }

  /* sidebar foot: a quiet Settings link where the long list used to be */
  var sb = $('#sidebar');
  if (sb) {
    var foot = document.createElement('div'); foot.className = 'sb-foot';
    foot.innerHTML = '<button type="button" class="sb-set">' + IC.gear + '<span>Settings</span></button><span class="sb-hint"><kbd>Ctrl</kbd> <kbd>K</kbd> for everything</span>';
    foot.querySelector('.sb-set').onclick = function () { open(); };
    sb.appendChild(foot);
  }

  /* ---------- "⋯" menu in the top bar ---------- */
  var tabs = $('#tabs');
  if (tabs) ['overlay', 'play'].forEach(function (v) { var a = tabs.querySelector('[data-view="' + v + '"]'); if (a) a.classList.add('tab-more'); });
  var head = $('header.top');
  var more = document.createElement('div'); more.className = 'more';
  more.innerHTML = '<button class="more-btn" type="button" aria-haspopup="menu" aria-expanded="false" title="More">' + IC.more + '</button>' +
    '<div class="more-pop" role="menu" hidden>' +
      '<a role="menuitem" href="#overlay">' + IC.obs + '<span>OBS overlay</span><kbd>Alt 6</kbd></a>' +
      '<a role="menuitem" href="#play">' + IC.phone + '<span>Play view</span><kbd>Alt 7</kbd></a>' +
      '<hr>' +
      '<button role="menuitem" data-m="palette">' + IC.cmd + '<span>Command palette</span><kbd>Ctrl K</kbd></button>' +
      '<button role="menuitem" data-m="quick">' + IC.bolt + '<span>Quick map mode</span><kbd>Q</kbd></button>' +
      '<button role="menuitem" data-m="keys">' + IC.keys + '<span>Keyboard shortcuts</span><kbd>?</kbd></button>' +
      '<hr>' +
      '<button role="menuitem" data-m="install" hidden>' + IC.install + '<span>Install app</span></button>' +
      '<button role="menuitem" data-m="settings">' + IC.gear + '<span>Settings</span></button>' +
    '</div>';
  head.appendChild(more);
  var mb = more.querySelector('.more-btn'), mp = more.querySelector('.more-pop');
  function setMore(on) { mp.hidden = !on; mb.setAttribute('aria-expanded', on); }
  mb.onclick = function (e) { e.stopPropagation(); setMore(mp.hidden); };
  mp.addEventListener('click', function (e) {
    var b = e.target.closest('[data-m], a'); if (!b) return;
    setMore(false);
    var m = b.dataset.m;
    if (m === 'palette' && App.Palette) App.Palette.open();
    else if (m === 'quick') { if (App.UI.view() !== 'map') location.hash = '#map'; var q = $('#quickBtn'); if (q) q.click(); }
    else if (m === 'keys') { var k = $('.keys-btn'); if (k) k.click(); }
    else if (m === 'settings') open();
    else if (m === 'install') install();
  });
  /* "Install app": the browser's own install (Chrome, Edge, Android); on iPhone/iPad it says how.
     Hidden when it already runs as an installed app, or the browser cannot install it. */
  var ib = mp.querySelector('[data-m="install"]');
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
  var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function canInstall() { ib.hidden = !!standalone || !(window.__install || ios); }
  function install() {
    if (window.__install) {
      var ev = window.__install; window.__install = null;
      ev.prompt(); (ev.userChoice || Promise.resolve()).then(canInstall);
    } else if (ios) U.toast('Tap the Share button, then "Add to Home Screen"', null, 8000);
  }
  document.addEventListener('vimap:install', canInstall);
  window.addEventListener('appinstalled', function () { standalone = true; canInstall(); U.toast('Installed – open VI Map Tracker from your home screen or start menu'); });
  canInstall();
  document.addEventListener('click', function (e) { if (!mp.hidden && !more.contains(e.target)) setMore(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mp.hidden) setMore(false); });
  /* OBS / Play open from the menu: keep the menu button lit while on those pages */
  function lit() { var v = App.UI && App.UI.view(); mb.classList.toggle('on', v === 'overlay' || v === 'play'); }
  window.addEventListener('hashchange', function () { setTimeout(lit, 0); }); lit();

  /* ---------- one layer button on the map ---------- */
  var ls = $('#layerSwitch');
  if (ls) {
    var wrap = document.createElement('div'); wrap.className = 'ls-wrap';
    ls.parentNode.insertBefore(wrap, ls);
    var lb = document.createElement('button'); lb.type = 'button'; lb.className = 'ls-btn'; lb.title = 'Map layers'; lb.setAttribute('aria-label', 'Map layers'); lb.innerHTML = IC.layers;
    wrap.appendChild(lb); wrap.appendChild(ls);
    ls.hidden = true;
    lb.onclick = function (e) { e.stopPropagation(); ls.hidden = !ls.hidden; lb.classList.toggle('on', !ls.hidden); };
    ls.addEventListener('click', function (e) { if (e.target.closest('button[data-layer]')) setTimeout(function () { ls.hidden = true; lb.classList.remove('on'); }, 120); });
    document.addEventListener('click', function (e) { if (!ls.hidden && !wrap.contains(e.target)) { ls.hidden = true; lb.classList.remove('on'); } });
  }

  return { open: open };
})();
