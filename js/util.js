window.App = window.App || {};

App.util = (function () {
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  var toastTimer = null, lsWarned = 0;
  var BACKUP_SKIP = /^gta6tracker\.(psn|layer|view)\.v1$/;

  return {
    /* marker descriptions (plain text with a little markdown): paragraphs, "- " lists, _italic_, **bold**.
       Escaped first, so nothing in the text can become HTML. */
    richText: function (s) {
      var esc = this.esc, out = [], list = null, para = [];
      function inline(t) {
        return esc(t).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
          .replace(/(^|[\s(])_([^_\s][^_]*?)_(?=$|[\s.,!?:;)])/g, '$1<em>$2</em>');
      }
      function flush() {
        if (para.length) { out.push('<p>' + para.map(inline).join('<br>') + '</p>'); para = []; }
        if (list) { out.push('<ul>' + list.map(function (l) { return '<li>' + inline(l) + '</li>'; }).join('') + '</ul>'); list = null; }
      }
      String(s == null ? '' : s).replace(/\r/g, '').split('\n').forEach(function (line) {
        var t = line.trim(), m = t.match(/^[-*•]\s+(.*)$/);
        if (!t) { flush(); return; }
        if (m) { if (para.length) { var l = list; list = null; flush(); list = l; } (list = list || []).push(m[1]); return; }
        if (list) flush();
        para.push(t);
      });
      flush();
      return out.join('');
    },
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); },

    /* Only allow http(s), relative paths, and (optionally) inline images. */
    safeUrl: function (u, allowData) {
      if (!u) return '';
      u = String(u).trim();
      if (/^https?:\/\//i.test(u)) return u;
      if (allowData && /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(u)) return u;
      if (!/^\/\//.test(u) && /^[\w\-./%]+$/.test(u)) return u;
      return '';
    },

    lsGet: function (k, def) {
      try { var v = localStorage.getItem(k); return v == null ? def : JSON.parse(v); } catch (e) { return def; }
    },
    lsSet: function (k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); return true; }
      catch (e) {
        var now = Date.now();                       // one message per 20 s, not one per click
        if (now - lsWarned > 20000) { lsWarned = now; App.util.toast(App.util.storageError(e), null, 9000); }
        return false;
      }
    },
    /* browser storage full (localStorage or IndexedDB) → a message that says what happened and what to do */
    isQuota: function (e) {
      return !!e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014);
    },
    storageError: function (e) {
      return App.util.isQuota(e)
        ? 'Browser storage is full – this change was not saved. Download a backup (Settings ▸ Backup), then delete screenshots you no longer need.'
        : 'The browser would not save this change (private window or storage turned off?).';
    },
    /* a readable reason for a file that could not be read */
    fileError: function (e) {
      if (e && e.name === 'SyntaxError') return 'This is not a valid JSON file.';
      return (e && e.message) || String(e);
    },

    slug: function (s) {
      return String(s || '').toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 60);
    },

    pct: function (a, b) { return b > 0 ? Math.round((a / b) * 100) : 0; },

    download: function (name, text, type) {
      var blob = new Blob([text], { type: type || 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    },

    /* backup file: every tracker key in this browser – all profiles, notes, your markers, views, overlays …
       Caches (PSN, map layer and position) are left out; pictures live in the server backup, not in the file. */
    backupDump: function (st) {
      var o = { kind: 'vi-map-backup', app: window.GTA_APP_VERSION, savedAt: Date.now(), data: {} };
      for (var i = 0; i < st.length; i++) { var k = st.key(i); if (k && k.indexOf('gta6tracker.') === 0 && !BACKUP_SKIP.test(k)) o.data[k] = st.getItem(k); }
      return o;
    },
    /* two devices, one account: each saved key carries the time it was last changed (stamps).
       Per key the newer side wins – also a delete (stamp, but no value). Keys without stamps
       (older saves) keep this browser's value. Progress (found items) is merged separately
       (Store.mergeIn) before this, so the local value of 'progress' always goes out.
       Returns the save to send and the keys this browser must change (null = remove). */
    syncMerge: function (local, cloud, keep) {
      var L = local.data || {}, C = (cloud && cloud.data) || {}, ls = local.stamps || {}, cs = (cloud && cloud.stamps) || {};
      var out = {}, st = {}, toLocal = {}, seen = {};
      [L, C, ls, cs].forEach(function (o) { Object.keys(o).forEach(function (k) { seen[k] = 1; }); });
      Object.keys(seen).forEach(function (k) {
        if (k.indexOf('gta6tracker.') !== 0 || BACKUP_SKIP.test(k)) return;
        var lt = +ls[k] || 0, ct = +cs[k] || 0, cloudWins = ct > lt && k !== keep;
        var v = cloudWins ? C[k] : L[k];
        if (typeof v === 'string') out[k] = v;
        if (cloudWins || lt) st[k] = cloudWins ? ct : lt;
        if (cloudWins && (typeof v === 'string' ? v : null) !== (typeof L[k] === 'string' ? L[k] : null)) toLocal[k] = typeof v === 'string' ? v : null;
      });
      return { data: out, stamps: st, toLocal: toLocal };
    },
    isFullBackup: function (o) { return !!(o && o.kind === 'vi-map-backup' && o.data && typeof o.data === 'object'); },
    /* replaces this browser's tracker keys with the file's; returns how many were written.
       Writes first and removes the leftovers after, so a full storage never leaves you with less than before. */
    backupLoad: function (st, o) {
      var keep = {}, old = [], n = 0;
      Object.keys(o.data).forEach(function (k) { if (k.indexOf('gta6tracker.') === 0 && typeof o.data[k] === 'string') { st.setItem(k, o.data[k]); keep[k] = 1; n++; } });
      for (var i = 0; i < st.length; i++) { var k = st.key(i); if (k && k.indexOf('gta6tracker.') === 0 && !BACKUP_SKIP.test(k) && !keep[k]) old.push(k); }
      old.forEach(function (k) { st.removeItem(k); });
      return n;
    },

    readFile: function (file, asDataUrl) {
      return new Promise(function (res, rej) {
        var r = new FileReader();
        r.onload = function () { res(r.result); };
        r.onerror = function () { rej(r.error); };
        if (asDataUrl) r.readAsDataURL(file); else r.readAsText(file);
      });
    },

    /* toast(msg) or toast(msg, { label: 'Undo', fn: function () {…} }, ms) */
    toast: function (msg, action, ms) {
      var el = document.getElementById('toast');
      if (!el) return;
      el.textContent = msg;
      el.classList.toggle('has-act', !!action);
      if (action) {
        var b = document.createElement('button'); b.className = 'toast-act'; b.textContent = action.label;
        b.onclick = function () { el.classList.remove('show'); clearTimeout(toastTimer); action.fn(); };
        el.appendChild(b);
      }
      el.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { el.classList.remove('show'); }, ms || (action ? 6000 : 2600));
    },

    /* copy text to the clipboard (falls back to execCommand on plain-http LAN addresses) */
    copy: function (text, msg) {
      function old() {
        var t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
        document.body.appendChild(t); t.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
        t.remove(); return ok;
      }
      var shown = text.length > 80 || text.indexOf('\n') >= 0 ? text.split('\n').length + ' lines' : text;   // long texts: just say how much
      var done = function (ok) { App.util.toast(ok ? (msg || 'Copied') + ': ' + shown : 'Could not copy – ' + shown, null, 3200); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(old()); });
      else done(old());
    },

    timeAgo: function (ts) {
      var s = Math.round((Date.now() - ts) / 1000);
      if (s < 60) return 'just now';
      if (s < 3600) return Math.round(s / 60) + ' min ago';
      if (s < 86400) return Math.round(s / 3600) + ' h ago';
      return Math.round(s / 86400) + ' d ago';
    }
  };
})();
