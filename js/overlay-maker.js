/* ==========================================================================
   OBS OVERLAY MAKER  (#overlay tab)
   Builds an overlay.html URL with a live preview of exactly what OBS shows.
   - The preview is overlay.html in an iframe, sized to the recommended OBS
     Browser-source size (measured from the overlay's real content).
   - Settings are kept in gta6tracker.overlayMaker.v1; named overlays in
     gta6tracker.overlays.v1 (both included in the auto-backup).
   ========================================================================== */
(function () {
  var U = App.util, D = App.Data;
  /* website: the overlay reads your account with a private key (js/cloud.js App.Cloud.live) */
  var CLOUD = !!(App.Cloud && App.Cloud.on), liveKey = null;
  var LS_CFG = 'gta6tracker.overlayMaker.v1', LS_SAVED = 'gta6tracker.overlays.v1', LS_STAGE = 'gta6tracker.overlayStage.v1';
  var DEF_ACCENT = 'd0577f', DEF_OPACITY = 82, DEF_TITLE = '100% Completion';
  var SWATCHES = ['d0577f', 'c9934b', '62c28a', '4f8cff', '9b6bff', 'e8eaee'];
  var LAYOUTS = [
    { id: 'card', name: 'Card', desc: '100% ring, Platinum and your categories',
      svg: '<rect x="4" y="4" width="40" height="32" rx="4"/><circle cx="13" cy="13" r="5" class="a"/><rect x="21" y="10" width="16" height="3" rx="1.5"/><rect x="9" y="22" width="30" height="2" rx="1"/><rect x="9" y="27" width="22" height="2" rx="1"/><rect x="9" y="31" width="26" height="2" rx="1"/>' },
    { id: 'bar', name: 'Bar', desc: 'One slim line for the top or bottom of the screen',
      svg: '<rect x="2" y="15" width="44" height="10" rx="3"/><rect x="6" y="19" width="6" height="2" rx="1"/><rect x="15" y="19" width="20" height="2" rx="1" class="a"/><circle cx="40" cy="20" r="2"/>' },
    { id: 'ring', name: 'Ring', desc: 'Just the big percentage',
      svg: '<circle cx="24" cy="18" r="11" class="a ring"/><rect x="15" y="33" width="18" height="3" rx="1.5"/>' },
    { id: 'task', name: 'Tracker', desc: 'One counter: flamingos, a trophy or your pinned task',
      svg: '<rect x="4" y="12" width="40" height="16" rx="3"/><rect x="8" y="16" width="5" height="5" rx="1" class="a"/><rect x="16" y="17" width="14" height="3" rx="1.5"/><rect x="34" y="17" width="7" height="3" rx="1.5"/><rect x="8" y="24" width="33" height="1.5" rx=".75" class="a"/>' },
    { id: 'session', name: 'Session', desc: 'Found, trophies and +% since you started playing',
      svg: '<rect x="4" y="10" width="40" height="20" rx="3"/><rect x="8" y="14" width="14" height="2" rx="1" class="a"/><rect x="8" y="20" width="6" height="6" rx="1"/><rect x="18" y="20" width="6" height="6" rx="1"/><rect x="28" y="20" width="10" height="6" rx="1" class="a"/>' },
    { id: 'trophy', name: 'Trophy alerts', desc: 'Invisible until you earn a PlayStation trophy',
      svg: '<rect x="4" y="11" width="40" height="18" rx="3"/><rect x="8" y="14" width="12" height="12" rx="2" class="a"/><rect x="23" y="15" width="16" height="2" rx="1"/><rect x="23" y="20" width="12" height="3" rx="1.5"/><rect x="23" y="25" width="9" height="1.5" rx=".75"/>' }
  ];
  var STAGES = [{ id: 'checker', name: 'Transparent' }, { id: 'game', name: 'Map' }, { id: 'dark', name: 'Dark' }, { id: 'light', name: 'Light' }];

  function defaults() {
    return { layout: 'card', title: '', task: true, trophies: true, cats: (App.Live ? App.Live.DEFAULT_CATS : []).slice(),
             track: 'sub:cocaine-flamingos', detail: false, accent: DEF_ACCENT, scale: 1, bg: true, opacity: DEF_OPACITY, popup: true, alerts: true, session: false };
  }
  function load() { var c = U.lsGet(LS_CFG, null); return Object.assign(defaults(), c && typeof c === 'object' ? c : {}); }
  var cfg = null, built = false, el = null, measureTimer = null, lastSize = '', saved = [];

  /* ---------- URL ---------- */
  function sameList(a, b) { return a.length === b.length && a.every(function (x, i) { return x === b[i]; }); }
  function params(c) {
    var p = new URLSearchParams(), l = c.layout;
    if (l !== 'card') p.set('layout', l);
    if (l === 'task') { if (c.track) p.set('track', c.track); if (c.detail) p.set('detail', '1'); }
    if (l !== 'task' && l !== 'trophy' && c.title.trim() && c.title.trim() !== (l === 'session' ? 'This session' : DEF_TITLE)) p.set('title', c.title.trim());
    if (l === 'card' && !c.task) p.set('task', '0');
    if (l === 'card' && c.session) p.set('session', '1');
    if ((l === 'card' || l === 'bar') && !c.trophies) p.set('trophies', '0');
    if (l === 'card' && !sameList(c.cats, App.Live.DEFAULT_CATS)) p.set('cats', c.cats.length ? c.cats.join(',') : 'none');
    if (c.accent.toLowerCase() !== DEF_ACCENT) p.set('accent', c.accent.toLowerCase());
    if (+c.scale !== 1) p.set('scale', String(+(+c.scale).toFixed(2)));
    if (!c.bg) p.set('bg', '0');
    else if (+c.opacity !== DEF_OPACITY) p.set('opacity', String(Math.round(c.opacity)));
    if (l !== 'trophy' && !c.popup) p.set('popup', '0');
    if (l !== 'trophy' && !c.alerts) p.set('alerts', '0');
    return p.toString();
  }
  function url(c) {
    var q = params(c || cfg);
    if (CLOUD && liveKey) q = (q ? q + '&' : '') + 'key=' + liveKey;
    return new URL('overlay.html' + (q ? '?' + q : ''), location.href).href;
  }

  /* ---------- markup ---------- */
  function sec(n, title, body, extra) {
    return '<section class="ob-sec"' + (extra || '') + '><h2><span class="ob-step">' + n + '</span>' + title + '</h2>' + body + '</section>';
  }
  function toggle(key, label, hint) {
    return '<label class="ob-tg"><input type="checkbox" data-k="' + key + '"><span class="ob-sw" aria-hidden="true"></span><span>' + label +
      (hint ? '<small>' + hint + '</small>' : '') + '</span></label>';
  }
  function trackOptions() {
    var C = D.completion(), h = '<option value="">My pinned task (follows the pin button)</option>';
    C.groups.forEach(function (g) {
      h += '<optgroup label="' + U.esc(g.name) + '">' + g.items.map(function (r) {
        var k = r.sub && r.unit !== 'percent' ? 'sub:' + r.sub : 'req:' + r.id;
        return '<option value="' + k + '">' + U.esc(r.name) + '</option>';
      }).join('') + '</optgroup>';
    });
    h += '<optgroup label="Trophies">' + D.trophies().map(function (t) {
      return '<option value="trophy:' + U.esc(t.id) + '">' + U.esc(t.name) + ' (' + U.esc(t.grade || 'bronze') + ')</option>'; }).join('') + '</optgroup>';
    return h;
  }
  function catList() {
    var cats = App.Live.summary().cats, groups = [];
    cats.forEach(function (c) { var g = groups.filter(function (x) { return x.name === c.group; })[0]; if (!g) groups.push(g = { name: c.group, list: [] }); g.list.push(c); });
    return groups.map(function (g) {
      return '<div class="ob-cg" data-group="' + U.esc(g.name) + '"><div class="ob-cg-h">' + U.esc(g.name) + '</div>' + g.list.map(function (c) {
        var s = D.sub(c.id);
        return '<label class="ob-cat" data-name="' + U.esc((c.name + ' ' + g.name).toLowerCase()) + '"><input type="checkbox" data-cat="' + U.esc(c.id) + '">' +
          (s ? App.Icons.tile(App.Icons.look(s), 'sm') : '') + '<span class="ob-cn">' + U.esc(c.name) + '</span><small>' + c.cur + '/' + c.max + '</small></label>';
      }).join('') + '</div>';
    }).join('');
  }

  function build() {
    el.innerHTML = '<div class="page-inner ob">' +
      '<div class="ob-head"><div><h1>OBS Overlay Maker</h1>' +
        '<p class="muted">Pick a layout, style it, then paste the URL into a <b>Browser</b> source in OBS. It updates live while this tracker is open.</p></div>' +
        '<span class="ob-live" id="obLive"><i></i><span>Checking server…</span></span></div>' +
      '<div class="ob-grid"><div class="ob-controls">' +
        sec(1, 'Layout', '<div class="ob-layouts">' + LAYOUTS.map(function (l) {
          return '<button class="ob-lay" data-layout="' + l.id + '"><svg viewBox="0 0 48 40" aria-hidden="true">' + l.svg + '</svg><b>' + l.name + '</b><small>' + l.desc + '</small></button>';
        }).join('') + '</div>') +
        sec(2, 'Content',
          '<div data-for="trophy"><p class="ob-help">Shows a popup with the trophy’s name, grade, picture and rarity when PlayStation reports a new trophy, then disappears again. ' +
            'Put it anywhere on your scene, e.g. a corner. Needs PlayStation sync (Platinum tab).</p>' +
            '<p class="ob-help" id="obPsnNote"></p></div>' +
          '<div data-for="session"><p class="ob-help">Counts from when you open the tracker (a new session starts after 4 hours away, or with ↺ in the sidebar).</p></div>' +
          '<div data-for="card bar ring session"><label class="ob-f">Title<input data-k="title" maxlength="40" placeholder="' + DEF_TITLE + '"></label></div>' +
          '<div data-for="task"><label class="ob-f">What to track<select data-k="track">' + trackOptions() + '</select></label>' +
            '<p class="ob-help">“My pinned task” shows whatever you pin with the pin button on the map, checklist or trophies.</p>' +
            '<div class="ob-seg" role="group" aria-label="Tracker style"><button data-detail="0">Minimal</button><button data-detail="1">Detailed (hint + screenshot)</button></div></div>' +
          '<div data-for="card">' + toggle('task', 'Show current task', 'The “Now” block with your pinned task') +
            toggle('session', 'Show this session', 'Found, trophies and +% since you started') + '</div>' +
          '<div data-for="card bar">' + toggle('trophies', 'Show Platinum progress') + '</div>' +
          '<div data-for="card" class="ob-cats-wrap"><div class="ob-f-h">Categories <span class="muted" id="obCatN"></span>' +
            '<button class="ob-link" id="obCatReset">Reset</button><button class="ob-link" id="obCatNone">Clear</button></div>' +
            '<div class="ob-chips" id="obChips"></div>' +
            '<input type="search" class="ob-cat-q" id="obCatQ" placeholder="Filter categories…">' +
            '<div class="ob-catlist" id="obCatList">' + catList() + '</div></div>') +
        sec(3, 'Style',
          '<div class="ob-f-h">Accent colour</div><div class="ob-colors">' + SWATCHES.map(function (c) {
            return '<button class="ob-sw-c" data-color="' + c + '" style="--c:#' + c + '" title="#' + c + '" aria-label="Accent #' + c + '"></button>'; }).join('') +
            '<label class="ob-pick" title="Custom colour"><input type="color" data-k="accentPick"><span>Custom</span></label></div>' +
          '<label class="ob-f">Size <output id="obScaleV"></output><input type="range" min="0.5" max="3" step="0.05" data-k="scale"></label>' +
          toggle('bg', 'Panel background', 'Off = text only, with a shadow') +
          '<label class="ob-f" id="obOpWrap">Background opacity <output id="obOpV"></output><input type="range" min="0" max="100" step="1" data-k="opacity"></label>' +
          '<div data-for="card bar ring task session">' + toggle('popup', '“Found” popup', 'Slides in when you mark something found') +
            toggle('alerts', 'Trophy popup', 'When PlayStation reports a new trophy') + '</div>') +
        sec(4, 'Saved overlays',
          '<div class="ob-save"><input id="obName" maxlength="40" placeholder="Name, e.g. Flamingo counter"><button class="ob-btn" id="obSave">Save</button></div>' +
          '<ul class="ob-saved" id="obSaved"></ul>') +
      '</div>' +
      '<div class="ob-right">' +
        '<div class="ob-card ob-preview"><div class="ob-bar">' +
          '<div class="ob-seg sm" id="obStageSeg" role="group" aria-label="Preview background">' + STAGES.map(function (s) { return '<button data-stage="' + s.id + '">' + s.name + '</button>'; }).join('') + '</div>' +
          '<span class="ob-tests"><button class="ob-btn ghost" id="obTestPop">Test popup</button><button class="ob-btn ghost" id="obTestTro">Test trophy</button>' +
          '<button class="ob-btn ghost" id="obTestObs" title="Sends a sample trophy to every overlay that is open, including OBS">Test in OBS</button></span></div>' +
          '<div class="ob-stage" id="obStage"><div class="ob-frame" id="obFrame"><iframe id="obIframe" title="Overlay preview" scrolling="no"></iframe><span class="ob-dim" id="obDim"></span></div></div>' +
        '</div>' +
        '<div class="ob-card"><div class="ob-f-h">Overlay URL</div>' +
          '<div class="ob-url"><input id="obUrl" readonly><button class="ob-btn primary" id="obCopy">Copy URL</button><button class="ob-btn ghost" id="obOpen" title="Open in a new window">Open</button>' +
            (CLOUD ? '<button class="ob-btn ghost" id="obRotate" title="Makes a new private link – the old one stops working">New link</button>' : '') + '</div>' +
          '<ol class="ob-steps">' +
            '<li>In OBS: <b>Sources ＋ › Browser</b>.</li>' +
            '<li>Paste the URL. Set <b>Width <span class="ob-w">–</span></b> and <b>Height <span class="ob-h">–</span></b>.</li>' +
            '<li>Keep this tracker open in your browser — every change shows up instantly.</li>' +
          '</ol>' +
          '<p class="ob-help">The background is transparent. Change the layout later by pasting a new URL into the same source.</p></div>' +
      '</div></div></div>';
    bind();
  }

  /* ---------- state -> controls ---------- */
  function $(s) { return el.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(el.querySelectorAll(s)); }
  function sync() {
    $$('.ob-lay').forEach(function (b) { b.classList.toggle('on', b.dataset.layout === cfg.layout); b.setAttribute('aria-pressed', b.dataset.layout === cfg.layout); });
    $$('[data-for]').forEach(function (d) { d.hidden = d.dataset.for.split(' ').indexOf(cfg.layout) < 0; });
    $('[data-k=title]').value = cfg.title;
    $('[data-k=title]').placeholder = cfg.layout === 'session' ? 'This session' : DEF_TITLE;
    $('[data-k=track]').value = cfg.track;
    if ($('[data-k=track]').value !== cfg.track) $('[data-k=track]').value = '';
    $$('[data-detail]').forEach(function (b) { b.classList.toggle('on', (b.dataset.detail === '1') === !!cfg.detail); });
    $('#obTestPop').hidden = cfg.layout === 'trophy';
    var note = $('#obPsnNote');
    if (note) {
      var ps = App.PSN && App.PSN.status ? App.PSN.status() : null;
      note.innerHTML = ps && ps.ok && ps.title ? '<b class="req-psn">✓ PlayStation sync is on</b> – checks every few minutes (PSN_POLL_MINUTES in .env, min 2).'
        : '<b>PlayStation sync is off.</b> Connect it on the Platinum tab, or the popup never shows.';
    }
    ['task', 'trophies', 'bg', 'popup', 'alerts', 'session'].forEach(function (k) { $('input[data-k=' + k + ']').checked = !!cfg[k]; });
    $$('.ob-sw-c').forEach(function (b) { b.classList.toggle('on', b.dataset.color === cfg.accent.toLowerCase()); });
    $('[data-k=accentPick]').value = '#' + cfg.accent;
    $('.ob-pick').classList.toggle('on', SWATCHES.indexOf(cfg.accent.toLowerCase()) < 0);
    $('[data-k=scale]').value = cfg.scale; $('#obScaleV').textContent = Math.round(cfg.scale * 100) + '%';
    $('[data-k=opacity]').value = cfg.opacity; $('#obOpV').textContent = Math.round(cfg.opacity) + '%';
    $('#obOpWrap').hidden = !cfg.bg;
    $$('[data-cat]').forEach(function (i) { i.checked = cfg.cats.indexOf(i.dataset.cat) >= 0; });
    $('#obCatN').textContent = cfg.cats.length + ' shown';
    var all = App.Live.summary().cats;
    $('#obChips').innerHTML = cfg.cats.map(function (id, i) {
      var c = all.filter(function (x) { return x.id === id; })[0]; if (!c) return '';
      return '<span class="ob-chip">' + (i ? '<button data-up="' + i + '" title="Move up" aria-label="Move ' + U.esc(c.name) + ' up">↑</button>' : '') + U.esc(c.name) +
        '<button data-rm="' + U.esc(id) + '" title="Remove" aria-label="Remove ' + U.esc(c.name) + '">✕</button></span>';
    }).join('') || '<span class="muted small">No categories – only the totals are shown.</span>';
    $('#obUrl').value = url();
  }

  function stage() { return U.lsGet(LS_STAGE, 'checker'); }
  function syncStage() {
    var s = stage();
    $$('#obStageSeg button').forEach(function (b) { b.classList.toggle('on', b.dataset.stage === s); });
    $('#obStage').dataset.bg = s;
  }

  var reloadTimer = null, loadedUrl = '';
  function change(soft) {
    U.lsSet(LS_CFG, cfg);
    if (App.Backup) App.Backup.schedule();
    sync();
    clearTimeout(reloadTimer);
    reloadTimer = setTimeout(reload, soft ? 250 : 0);
  }
  function reload() {
    var u = url(); if (u === loadedUrl) return;
    loadedUrl = u; lastSize = '';
    $('#obIframe').src = u;
  }

  /* ---------- measure the real overlay content -> OBS size ---------- */
  function measure() {
    if (!el || el.hidden) return;
    var f = $('#obIframe'), doc; try { doc = f.contentDocument; } catch (e) { return; }
    var root = doc && doc.getElementById('root'); if (!root) return;
    if (!doc.getElementById('obMeasure')) {        // let the content take its natural width, whatever the iframe size
      var st = doc.createElement('style'); st.id = 'obMeasure'; st.textContent = '#root{width:max-content}'; doc.head.appendChild(st);
    }
    var r = root.getBoundingClientRect(), s = +cfg.scale || 1;
    var tro = cfg.layout !== 'trophy' && cfg.alerts;            // the trophy popup slides over the overlay: make room for it
    var w = Math.ceil(Math.max(r.width, tro ? 400 * s : cfg.popup ? 300 * s : 0) / 10) * 10;
    var h = Math.ceil(Math.max(r.height, tro ? 100 * s : cfg.popup ? 70 * s : 0) / 10) * 10;
    if (!w || !h) return;
    var key = w + 'x' + h; if (key === lastSize) return; lastSize = key;
    f.style.width = w + 'px'; f.style.height = h + 'px';
    $$('.ob-w').forEach(function (x) { x.textContent = w; }); $$('.ob-h').forEach(function (x) { x.textContent = h; });
    $('#obDim').textContent = w + ' × ' + h;
    fit();
  }
  function fit() {
    var st = $('#obStage'), fr = $('#obFrame'), f = $('#obIframe');
    var w = parseFloat(f.style.width) || 0, h = parseFloat(f.style.height) || 0; if (!w) return;
    var k = Math.min(1, (st.clientWidth - 48) / w, 560 / h);
    fr.style.width = w * k + 'px'; fr.style.height = h * k + 'px';
    f.style.transform = k < 1 ? 'scale(' + k + ')' : '';
    fr.classList.toggle('scaled', k < 1);
    fr.title = k < 1 ? 'Shown at ' + Math.round(k * 100) + '% to fit' : '';
  }

  /* ---------- saved overlays ---------- */
  function renderSaved() {
    saved = U.lsGet(LS_SAVED, []); if (!Array.isArray(saved)) saved = [];
    $('#obSaved').innerHTML = saved.length ? saved.map(function (o, i) {
      var l = LAYOUTS.filter(function (x) { return x.id === o.cfg.layout; })[0];
      return '<li><button class="ob-load" data-load="' + i + '" title="Load into the editor"><b>' + U.esc(o.name) + '</b><small>' + U.esc(l ? l.name : o.cfg.layout) +
        (o.cfg.layout === 'task' && o.cfg.track ? ' · ' + U.esc(o.cfg.track.replace(/^\w+:/, '').replace(/-/g, ' ')) : '') + '</small></button>' +
        '<button class="ob-btn ghost sm" data-copy="' + i + '">Copy URL</button><button class="ob-x" data-del="' + i + '" title="Delete" aria-label="Delete ' + U.esc(o.name) + '">✕</button></li>';
    }).join('') : '<li class="ob-empty">Save overlays you use often – e.g. a card for gameplay and a single counter for collectible runs.</li>';
  }
  function copy(text) {
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { U.toast('Overlay URL copied'); })
      .catch(function () { var i = $('#obUrl'); i.value = text; i.select(); document.execCommand('copy'); U.toast('Overlay URL copied'); sync(); });
  }

  /* ---------- server status ---------- */
  function checkLive() {
    var b = $('#obLive');
    if (CLOUD) {
      App.Cloud.live.key().then(function (k) {
        var fresh = liveKey !== k; liveKey = k;
        if (fresh) { sync(); reload(); }
        b.className = 'ob-live ok'; b.querySelector('span').textContent = 'Live – updates from your account while the tracker is open';
      }).catch(function () { b.className = 'ob-live bad'; b.querySelector('span').textContent = App.Cloud.signedIn() ? 'Not live – could not reach your account' : 'Sign in to get your private overlay link'; });
      return;
    }
    fetch('api/progress', { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw 0;
      b.className = 'ob-live ok'; b.querySelector('span').textContent = 'Live – overlay is receiving updates';
    }).catch(function () {
      b.className = 'ob-live bad'; b.querySelector('span').textContent = 'Not live – start the tracker with node scripts/serve.mjs';
    });
  }

  function testTrophy() {
    if (cfg.layout !== 'trophy' && !cfg.alerts) { U.toast('Turn on the trophy popup under Style first'); return; }
    var f = $('#obIframe'); if (f.contentWindow) f.contentWindow.postMessage({ type: 'vi-overlay-test-trophy', grade: 'gold' }, location.origin);
  }

  /* ---------- events ---------- */
  function bind() {
    el.addEventListener('click', function (e) {
      var t;
      if ((t = e.target.closest('[data-layout]'))) { cfg.layout = t.dataset.layout; change(); }
      else if ((t = e.target.closest('[data-detail]'))) { cfg.detail = t.dataset.detail === '1'; change(); }
      else if ((t = e.target.closest('[data-color]'))) { cfg.accent = t.dataset.color; change(); }
      else if ((t = e.target.closest('[data-rm]'))) { cfg.cats = cfg.cats.filter(function (x) { return x !== t.dataset.rm; }); change(); }
      else if ((t = e.target.closest('[data-up]'))) { var i = +t.dataset.up, c = cfg.cats; c.splice(i - 1, 2, c[i], c[i - 1]); change(); }
      else if ((t = e.target.closest('[data-stage]'))) { U.lsSet(LS_STAGE, t.dataset.stage); syncStage(); }
      else if ((t = e.target.closest('[data-load]'))) {
        var o = saved[+t.dataset.load]; if (!o) return;
        cfg = Object.assign(defaults(), o.cfg); $('#obName').value = o.name; change(); U.toast('Loaded “' + o.name + '”');
      }
      else if ((t = e.target.closest('[data-copy]'))) { var s = saved[+t.dataset.copy]; if (s) copy(url(Object.assign(defaults(), s.cfg))); }
      else if ((t = e.target.closest('[data-del]'))) {
        var d = saved[+t.dataset.del]; if (!d || !confirm('Delete the saved overlay “' + d.name + '”?')) return;
        saved.splice(+t.dataset.del, 1); U.lsSet(LS_SAVED, saved); renderSaved(); if (App.Backup) App.Backup.schedule();
      }
    });
    el.addEventListener('input', function (e) {
      var k = e.target.dataset.k; if (!k) return;
      if (k === 'title') cfg.title = e.target.value;
      else if (k === 'scale') cfg.scale = +e.target.value;
      else if (k === 'opacity') cfg.opacity = +e.target.value;
      else if (k === 'accentPick') cfg.accent = e.target.value.replace('#', '');
      else return;
      change(true);
    });
    el.addEventListener('change', function (e) {
      var t = e.target, k = t.dataset.k;
      if (t.dataset.cat) {
        var id = t.dataset.cat;
        cfg.cats = cfg.cats.filter(function (x) { return x !== id; }); if (t.checked) cfg.cats.push(id);
        change(); return;
      }
      if (k === 'track') { cfg.track = t.value; change(); }
      else if (k === 'task' || k === 'trophies' || k === 'bg' || k === 'popup' || k === 'alerts' || k === 'session') { cfg[k] = t.checked; change(); }
    });
    $('#obCatQ').addEventListener('input', function () {
      var q = this.value.trim().toLowerCase();
      $$('.ob-cat').forEach(function (l) { l.hidden = !!q && l.dataset.name.indexOf(q) < 0; });
      $$('.ob-cg').forEach(function (g) { g.hidden = !g.querySelector('.ob-cat:not([hidden])'); });
    });
    $('#obCatReset').onclick = function () { cfg.cats = App.Live.DEFAULT_CATS.slice(); change(); };
    $('#obCatNone').onclick = function () { cfg.cats = []; change(); };
    $('#obCopy').onclick = function () { copy(url()); };
    if ($('#obRotate')) $('#obRotate').onclick = function () {
      if (!confirm('Make a new overlay link? The old link stops working – paste the new one into OBS afterwards.')) return;
      App.Cloud.live.rotate().then(function (k) { liveKey = k; sync(); reload(); U.toast('New overlay link made – copy it into OBS'); },
        function () { U.toast('Could not reach your account – try again'); });
    };
    $('#obOpen').onclick = function () {
      var f = $('#obIframe');
      window.open(url(), 'vi-overlay', 'width=' + ((parseInt(f.style.width, 10) || 400) + 20) + ',height=' + ((parseInt(f.style.height, 10) || 400) + 60));
    };
    $('#obTestPop').onclick = function () {
      if (!cfg.popup) { U.toast('Turn on the “Found” popup under Style first'); return; }
      var f = $('#obIframe'); if (f.contentWindow) f.contentWindow.postMessage({ type: 'vi-overlay-test-popup', name: 'Cocaine Flamingo #12' }, location.origin);
    };
    $('#obTestTro').onclick = function () { testTrophy(); };
    $('#obTestObs').onclick = function () {
      if (CLOUD) {
        App.Cloud.live.alert({ key: 'test', name: 'Sample Trophy', detail: 'This is how a new trophy will look on stream', type: 'gold', rate: 12.3, test: true })
          .then(function () { U.toast('Sent a test trophy to your overlay in OBS'); }, function () { U.toast('Could not reach your account – try again'); });
        return;
      }
      fetch('api/trophy/test', { method: 'POST' }).then(function (r) {
        if (!r.ok) throw 0; U.toast('Sent a test trophy to every open overlay');
      }).catch(function () { U.toast('Could not reach the server – restart it with the start exe'); });
    };
    $('#obSave').onclick = function () {
      var name = $('#obName').value.trim() || (LAYOUTS.filter(function (x) { return x.id === cfg.layout; })[0].name + ' overlay');
      var i = saved.map(function (o) { return o.name.toLowerCase(); }).indexOf(name.toLowerCase());
      var entry = { name: name, cfg: JSON.parse(JSON.stringify(cfg)) };
      if (i >= 0) saved[i] = entry; else saved.push(entry);
      U.lsSet(LS_SAVED, saved); renderSaved(); if (App.Backup) App.Backup.schedule();
      U.toast(i >= 0 ? 'Updated “' + name + '”' : 'Saved “' + name + '”');
    };
    $('#obName').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('#obSave').click(); });
    $('#obIframe').addEventListener('load', function () { lastSize = ''; measure(); if (cfg.layout === 'trophy') setTimeout(testTrophy, 600); });
    window.addEventListener('resize', fit);
  }

  function view(container) {
    el = container;
    if (!App.Live) { setTimeout(function () { view(container); }, 30); return; }   // live.js loads after the router runs
    if (!built) {
      cfg = load(); build(); built = true;
      renderSaved(); syncStage(); sync(); reload();
      measureTimer = setInterval(measure, 400);
    } else fit();
    if (Date.now() - (view.checked || 0) > 10000) { view.checked = Date.now(); checkLive(); }
  }
  App.Views.overlay = view;
})();
