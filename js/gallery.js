/* ==========================================================================
   SCREENSHOTS — per-marker image gallery
   --------------------------------------------------------------------------
   Image record (dataset `images: [...]` or added by you):
     { url, thumbnailUrl, imageSource, imageAttribution, caption,
       verificationStatus: 'verified' | 'community' | 'unverified', spoiler }
   Order shown: your own screenshots first (your gameplay), then the
   dataset's images (IGN/Map Genie), then a legacy single `image`.
   Your images: metadata in localStorage (gta6tracker.images.v1),
   uploaded files as Blobs in IndexedDB, with a copy on the local server
   (data/backups/images) or, on the website, in your account (Supabase Storage).
   Missing/broken images fall back to a clean "not available yet" state.
   ========================================================================== */
App.Images = (function () {
  var U = App.util, LS = 'gta6tracker.images.v1', urlCache = {}, subs = new Set();

  function idb() {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error('IndexedDB not available'));
      var r = indexedDB.open('gta6tracker', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    });
  }
  function kv(mode, fn) {
    return idb().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction('kv', mode), req = fn(tx.objectStore('kv'));
        tx.oncomplete = function () { res(req && req.result); }; tx.onerror = tx.onabort = function () { rej(tx.error || new Error('Storage aborted')); };   // a full store aborts
      });
    });
  }
  function all() { var o = U.lsGet(LS, {}); return o && typeof o === 'object' ? o : {}; }
  function emit(id) { subs.forEach(function (f) { try { f(id); } catch (e) { console.error(e); } }); }

  /* downscale a File to a JPEG Blob (max side px) */
  function shrink(file, max, q) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? res(b) : rej(new Error('Could not encode image')); }, 'image/jpeg', q);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('Not a readable image')); };
      img.src = url;
    });
  }

  function blobUrl(key) {
    if (urlCache[key]) return Promise.resolve(urlCache[key]);
    return kv('readonly', function (s) { return s.get(key); }).then(function (b) {
      if (!b) return ''; urlCache[key] = URL.createObjectURL(b); return urlCache[key];
    }).catch(function () { return ''; });
  }

  /* resolve your images (blob keys -> object URLs) */
  function userImages(markerId) {
    var list = all()[markerId] || [];
    return Promise.all(list.map(function (r) {
      if (!r.blob) return Promise.resolve(Object.assign({}, r, { mine: true }));
      return Promise.all([blobUrl('img:' + r.id), blobUrl('thumb:' + r.id)]).then(function (u) {
        return Object.assign({}, r, { url: u[0], thumbnailUrl: u[1] || u[0], mine: true });
      });
    })).then(function (l) { return l.filter(function (r) { return r.url; }); });
  }

  /* ---- copy of uploaded files: your account on the website (js/cloud.js), else the local server ---- */
  var cloud = App.Cloud && App.Cloud.on;
  var srv = cloud || (location.protocol.indexOf('http') === 0 && !window.GTA_HOSTED);
  function ok(r) { if (!r.ok) throw new Error('image copy ' + r.status); return r; }
  var remote = cloud ? App.Cloud.files : {
    list: function () { return fetch('api/backup/images', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }); },
    put: function (name, blob) { return fetch('api/backup/image/' + name, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: blob }).then(ok); },
    get: function (name) { return fetch('data/backups/images/' + name).then(function (r) { return r.ok ? r.blob() : null; }); },
    del: function (name) { return fetch('api/backup/image/' + name, { method: 'DELETE' }); }
  };
  function fname(key) { return key.replace(':', '_') + '.jpg'; }
  function upload(key, blob) {
    if (!srv || !blob || (cloud && !App.Cloud.signedIn())) return Promise.resolve();
    return remote.put(fname(key), blob);
  }
  /* both directions: files only this browser has go up, files only the server has come down */
  function syncFiles() {
    if (!srv || (cloud && !App.Cloud.signedIn())) return Promise.resolve();
    var keys = [];
    Object.keys(all()).forEach(function (m) { (all()[m] || []).forEach(function (r) { if (r.blob) keys.push('img:' + r.id, 'thumb:' + r.id); }); });
    if (!keys.length) return Promise.resolve();
    return remote.list().then(function (have) {
      if (!have) return;
      var onSrv = new Set(have), up = 0, down = 0;
      return keys.reduce(function (p, key) {
        return p.then(function () {
          return kv('readonly', function (s) { return s.get(key); }).then(function (b) {
            if (b && !onSrv.has(fname(key))) { up++; return upload(key, b); }
            if (!b && onSrv.has(fname(key))) {
              return remote.get(fname(key)).catch(function () { return null; }).then(function (nb) {
                if (nb) { down++; return kv('readwrite', function (s) { return s.put(nb, key); }); }
              });
            }
          });
        });
      }, Promise.resolve()).then(function () {
        if (down) { urlCache = {}; emit(null); }
        if (up || down) console.info('[images] backup sync: ' + up + ' up, ' + down + ' down');
      });
    }).catch(function (e) { console.warn('[images] backup sync failed', e); });
  }
  if (srv && !cloud) setTimeout(syncFiles, 2500);          // the website syncs once you are signed in (js/cloud.js)

  return {
    syncFiles: syncFiles,
    /* all images for a marker, in display order */
    forItem: function (item) {
      var base = (item.images || []).slice();
      if (!base.length && item.image) base.push({ url: item.image, thumbnailUrl: item.image, imageSource: item.source ? item.source.label : '', caption: '' });
      return userImages(item.id).then(function (mine) { return mine.concat(base); });
    },
    count: function (item) { return (all()[item.id] || []).length + (item.images || []).length + (item.image && !(item.images || []).length ? 1 : 0); },

    addUrl: function (markerId, rec) {
      var url = U.safeUrl(rec.url);
      if (!url) return Promise.reject(new Error('Use an https:// URL or a relative path'));
      var o = all(); (o[markerId] = o[markerId] || []).unshift({ id: Date.now().toString(36), url: url, thumbnailUrl: U.safeUrl(rec.thumbnailUrl) || url,
        caption: rec.caption || '', imageSource: rec.imageSource || '', imageAttribution: rec.imageAttribution || '', verificationStatus: rec.verificationStatus || 'unverified' });
      U.lsSet(LS, o); emit(markerId); return Promise.resolve();
    },
    addFile: function (markerId, file, rec) {
      if (!file || !/^image\//.test(file.type)) return Promise.reject(new Error('Choose an image file'));
      var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      var blobs;
      return Promise.all([shrink(file, 2560, 0.88), shrink(file, 480, 0.8)]).then(function (b) {
        blobs = b;
        return kv('readwrite', function (s) { s.put(b[0], 'img:' + id); return s.put(b[1], 'thumb:' + id); });
      }).then(function () {
        Promise.all([upload('img:' + id, blobs[0]), upload('thumb:' + id, blobs[1])]).catch(function () {});
        var o = all(); (o[markerId] = o[markerId] || []).unshift({ id: id, blob: true, caption: rec.caption || '',
          imageSource: rec.imageSource || 'Own screenshot', imageAttribution: rec.imageAttribution || '', verificationStatus: rec.verificationStatus || 'verified' });
        U.lsSet(LS, o); emit(markerId);
      });
    },
    remove: function (markerId, imgId) {
      var o = all(), l = o[markerId] || [], r = l.filter(function (x) { return x.id === imgId; })[0];
      o[markerId] = l.filter(function (x) { return x.id !== imgId; }); if (!o[markerId].length) delete o[markerId];
      U.lsSet(LS, o);
      if (r && r.blob) {
        kv('readwrite', function (s) { s.delete('img:' + imgId); return s.delete('thumb:' + imgId); }).catch(function () {});
        if (srv && !(cloud && !App.Cloud.signedIn())) ['img_', 'thumb_'].forEach(function (p) { remote.del(p + imgId + '.jpg').catch(function () {}); });
      }
      emit(markerId);
    },
    subscribe: function (f) { subs.add(f); return function () { subs.delete(f); }; }
  };
})();

App.Gallery = (function () {
  var U = App.util, I = App.Images, $ = function (s) { return document.querySelector(s); };
  var state = { item: null, list: [], i: 0 }, token = 0;
  var CAM = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 3 7.2 5H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3H9Zm3 4.5a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"/></svg>';
  var L_ARR = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15.4 5 8.4 12l7 7-1.4 1.4L5.6 12l8.4-8.4z"/></svg>';
  var R_ARR = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="m8.6 5 7 7-7 7 1.4 1.4 8.4-8.4L10 3.6z"/></svg>';
  var TRASH = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-3 6h12l-1 12H7L6 9Z"/></svg>';

  function credit(r) {
    var a = [r.imageSource, r.imageAttribution].filter(Boolean);
    if (r.imageAttribution && r.imageSource && r.imageAttribution.indexOf(r.imageSource) >= 0) a = [r.imageAttribution];
    return a.map(U.esc).join(' · ');
  }
  function placeholder(el) {
    el.innerHTML = '<div class="gal-empty">' + CAM + '<b>Screenshot not available yet</b><button class="gal-add" data-g="add">+ Add screenshot</button></div>';
  }

  function draw(el) {
    var l = state.list, r = l[state.i];
    if (!r) { placeholder(el); return; }
    el.innerHTML =
      '<div class="gal-main' + (r.spoiler && !r._shown ? ' spoiler' : '') + '">' +
        '<img src="' + U.esc(r.thumbnailUrl || r.url) + '" data-full="' + U.esc(r.url) + '" alt="' + U.esc(r.caption || state.item.name) + '" data-g="open" decoding="async">' +
        (r.spoiler && !r._shown ? '<button class="gal-spoiler" data-g="spoil">Spoiler – show</button>' : '') +
        (l.length > 1 ? '<button class="gal-nav prev" data-g="prev" aria-label="Previous">' + L_ARR + '</button><button class="gal-nav next" data-g="next" aria-label="Next">' + R_ARR + '</button>' +
          '<span class="gal-count">' + (state.i + 1) + ' / ' + l.length + '</span>' : '') +
        (r.caption ? '<span class="gal-cap">' + U.esc(r.caption) + '</span>' : '') +
      '</div>' +
      '<div class="gal-meta"><span>' + (credit(r) || '&nbsp;') + '</span>' +
        (r.mine ? '<button class="gal-del" data-g="del" title="Remove this screenshot">' + TRASH + '</button>' : '') +
        '<button class="gal-add sm" data-g="add" title="Add screenshot">+</button></div>' +
      (l.length > 1 ? '<div class="gal-strip">' + l.map(function (x, k) {
        return '<button class="' + (k === state.i ? 'on' : '') + '" data-g="pick" data-k="' + k + '"><img src="' + U.esc(x.thumbnailUrl || x.url) + '" alt="" loading="lazy"></button>';
      }).join('') + '</div>' : '');
    var img = el.querySelector('.gal-main img');
    img.onerror = function () {                    // broken image: drop it, show the next or the placeholder
      state.list.splice(state.i, 1); state.i = Math.min(state.i, Math.max(0, state.list.length - 1)); draw(el);
    };
    el.querySelectorAll('.gal-strip img').forEach(function (t) { t.onerror = function () { t.parentNode.classList.add('broken'); }; });
  }

  function mount(el, item) {
    var my = ++token;
    state = { item: item, list: [], i: 0 };
    el.innerHTML = I.count(item) ? '<div class="gal-main loading"></div>' : '';
    if (!I.count(item)) { placeholder(el); }
    I.forItem(item).then(function (list) {
      if (my !== token) return;                     // panel switched meanwhile
      state.list = list; draw(el);
    });
    el.onclick = function (e) {
      var b = e.target.closest('[data-g]'); if (!b) return;
      var g = b.dataset.g;
      if (g === 'prev') { state.i = (state.i - 1 + state.list.length) % state.list.length; draw(el); }
      if (g === 'next') { state.i = (state.i + 1) % state.list.length; draw(el); }
      if (g === 'pick') { state.i = +b.dataset.k; draw(el); }
      if (g === 'spoil') { state.list[state.i]._shown = true; draw(el); }
      if (g === 'open') { if (state.list[state.i].spoiler && !state.list[state.i]._shown) return; lightbox(state.i); }
      if (g === 'add') openAdd(state.item);
      if (g === 'del' && confirm('Remove this screenshot? It is deleted everywhere it is saved and cannot be restored.')) I.remove(state.item.id, state.list[state.i].id);
    };
  }

  /* ---------- lightbox ---------- */
  var lb = null;
  function lightbox(i) {
    if (!lb) {
      lb = document.createElement('div'); lb.className = 'lightbox'; lb.hidden = true;
      lb.innerHTML = '<button class="lb-close" data-l="close" aria-label="Close">×</button>' +
        '<button class="lb-nav prev" data-l="prev" aria-label="Previous">' + L_ARR + '</button>' +
        '<figure><img alt=""><figcaption></figcaption></figure>' +
        '<button class="lb-nav next" data-l="next" aria-label="Next">' + R_ARR + '</button>';
      document.body.appendChild(lb);
      lb.addEventListener('click', function (e) {
        var b = e.target.closest('[data-l]');
        if (b) step(b.dataset.l); else if (e.target === lb) step('close');
      });
      document.addEventListener('keydown', function (e) {
        if (lb.hidden) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); step('close'); }
        if (e.key === 'ArrowLeft') step('prev');
        if (e.key === 'ArrowRight') step('next');
      }, true);
    }
    state.lb = i; show(); lb.hidden = false;
  }
  function show() {
    var r = state.list[state.lb]; if (!r) return;
    lb.querySelector('img').src = r.url;
    lb.querySelector('img').alt = r.caption || state.item.name;
    lb.querySelector('figcaption').innerHTML = '<b>' + U.esc(state.item.name) + (r.caption ? ' – ' + U.esc(r.caption) : '') + '</b>' +
      '<span>' + (state.lb + 1) + ' / ' + state.list.length + (credit(r) ? ' · ' + credit(r) : '') + '</span>';
    lb.querySelectorAll('.lb-nav').forEach(function (n) { n.hidden = state.list.length < 2; });
  }
  function step(a) {
    if (a === 'close') { lb.hidden = true; lb.querySelector('img').removeAttribute('src'); return; }
    var n = state.list.length; state.lb = (state.lb + (a === 'next' ? 1 : -1) + n) % n; show();
  }

  /* ---------- add-screenshot dialog ---------- */
  var dlg = null, target = null;
  function openAdd(item) {
    target = item;
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.className = 'editor img-dlg';
      dlg.innerHTML = '<form method="dialog"><h2>Add screenshot</h2><p class="muted small" id="imgFor"></p>' +
        '<label>Upload a picture<input type="file" name="file" accept="image/*"></label>' +
        '<label>…or image URL<input name="url" placeholder="https://…  or  images/my-shot.jpg"></label>' +
        '<label>Caption<input name="caption" maxlength="120" placeholder="e.g. Location overview / Close-up"></label>' +
        '<div class="grid2"><label>Source<input name="imageSource" placeholder="Own screenshot"></label>' +
        '<label>Attribution<input name="imageAttribution" placeholder="e.g. captured by me"></label></div>' +
        '<label>Verification<select name="verificationStatus"><option value="verified">Verified (my own gameplay)</option><option value="community">Community</option><option value="unverified">Unverified</option></select></label>' +
        '<p class="form-error" id="imgErr"></p>' +
        '<div class="dlg-actions"><button type="button" data-a="cancel">Cancel</button><button type="submit" class="primary">Add screenshot</button></div></form>';
      document.body.appendChild(dlg);
      dlg.querySelector('[data-a=cancel]').onclick = function () { dlg.close(); };
      dlg.querySelector('form').addEventListener('submit', function (e) {
        e.preventDefault();
        var f = e.target, file = f.file.files[0], rec = {
          url: f.url.value.trim(), caption: f.caption.value.trim(), imageSource: f.imageSource.value.trim(),
          imageAttribution: f.imageAttribution.value.trim(), verificationStatus: f.verificationStatus.value };
        if (!file && !rec.url) { $('#imgErr').textContent = 'Choose a file or enter a URL.'; return; }
        (file ? I.addFile(target.id, file, rec) : I.addUrl(target.id, rec))
          .then(function () { dlg.close(); U.toast('Screenshot added'); })
          .catch(function (err) { $('#imgErr').textContent = U.isQuota(err) ? U.storageError(err) : err.message; });
      });
    }
    dlg.querySelector('form').reset();
    $('#imgErr').textContent = '';
    $('#imgFor').textContent = 'For: ' + item.name;
    dlg.showModal();
  }

  return { mount: mount, add: openAdd };
})();
