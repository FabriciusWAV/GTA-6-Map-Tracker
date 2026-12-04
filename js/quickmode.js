/* ==========================================================================
   QUICK MAP MODE ("play mode")
   Map things fast while playing: pick a type (1–9), click the map, done.
   - Q toggles the mode, Esc leaves it
   - 1–9 pick a type from the quick bar; "All types" picks any other
   - Each click places a marker named "<Type> #NN" (auto-numbered)
   - Optionally marks it as Found immediately (default on)
   - Enter on the note field saves a note on the last placed marker
   - Ctrl+Z undoes the last placement; your own markers can be dragged
   ========================================================================== */
(function () {
  var U = App.util, D = App.Data, S = App.Store, M = App.Map, UI = App.UI;
  var $ = function (s) { return document.querySelector(s); };
  var LS = 'gta6tracker.quick.v1';
  var DEF_SLOTS = ['cocaine-flamingos', 'collectible-cards', 'waink-locations', 'magazines',
    'basketball-hoops', 'stunts', 'meditation-spots', 'underwater-discoveries', 'stick-ups'];

  var st = U.lsGet(LS, null) || {};
  var slots = (Array.isArray(st.slots) ? st.slots : DEF_SLOTS).filter(function (id) { return D.sub(id); }).slice(0, 9);
  var current = D.sub(st.current) ? st.current : slots[0];
  var markFound = st.markFound !== false;
  var on = false, history = [];

  function save() { U.lsSet(LS, { slots: slots, current: current, markFound: markFound }); }

  /* ---------- toolbar ---------- */
  var bar = document.createElement('div');
  bar.className = 'qbar'; bar.id = 'quickBar'; bar.hidden = true;
  document.querySelector('.view-map').appendChild(bar);

  function render() {
    var sub = D.sub(current), cat = D.cat(sub.category);
    var last = history.length ? D.get(history[history.length - 1]) : null;
    bar.innerHTML =
      '<div class="qb-top">' +
        '<b class="qb-title">⚡ Quick map</b>' +
        '<span class="qb-hint">Click the map to place <b style="color:' + (sub.color || cat.color) + '">' + U.esc(sub.name) + '</b></span>' +
        '<label class="qb-opt"><input type="checkbox" id="qbFound"' + (markFound ? ' checked' : '') + '> Mark as found</label>' +
        '<button class="qb-x" id="qbClose" title="Leave quick mode (Esc)">✕</button>' +
      '</div>' +
      '<div class="qb-slots">' + slots.map(function (id, i) {
        var s = D.sub(id), c = D.cat(s.category);
        return '<button class="qb-slot' + (id === current ? ' on' : '') + '" data-sub="' + id + '" style="--c:' + (s.color || c.color) + '">' +
          '<kbd>' + (i + 1) + '</kbd>' + App.Icons.tile(App.Icons.look(s)) + '<span class="nm">' + U.esc(s.name) + '</span></button>';
      }).join('') +
        '<select id="qbAll" aria-label="All types"><option value="">All types…</option>' + D.categories().map(function (c) {
          return '<optgroup label="' + U.esc(c.name) + '">' + c.subs.map(function (s) {
            return '<option value="' + s.id + '">' + U.esc(s.name) + '</option>';
          }).join('') + '</optgroup>';
        }).join('') + '</select>' +
      '</div>' +
      '<div class="qb-last">' + (last
        ? '<span>Last: <b>' + U.esc(last.name) + '</b></span>' +
          '<input id="qbNote" placeholder="Add a note to it… (Enter)" value="' + U.esc(last.description) + '">' +
          '<button id="qbEdit">Edit</button><button id="qbUndo" title="Ctrl+Z">Undo</button>'
        : '<span class="muted">Placed this session: 0 · Drag your own markers to fix their position · Ctrl+Z undoes</span>') +
      '</div>';
  }

  bar.addEventListener('click', function (e) {
    var b = e.target.closest('.qb-slot'); if (b) pick(b.dataset.sub);
    if (e.target.id === 'qbClose') setOn(false);
    if (e.target.id === 'qbUndo') undo();
    if (e.target.id === 'qbEdit') { var id = history[history.length - 1]; var it = D.get(id); if (it) UI.openEditor(it); }
  });
  bar.addEventListener('change', function (e) {
    if (e.target.id === 'qbFound') { markFound = e.target.checked; save(); }
    if (e.target.id === 'qbAll' && e.target.value) pick(e.target.value);
  });
  bar.addEventListener('keydown', function (e) {
    if (e.target.id === 'qbNote' && e.key === 'Enter') {
      var id = history[history.length - 1], raw = userRaw(id);
      if (raw) { raw.description = e.target.value; D.upsertUser(raw); U.toast('Note saved'); }
      e.target.blur();
    }
  });

  function userRaw(id) { return D.userMarkers().filter(function (m) { return m.id === id; })[0]; }

  function pick(id) {
    if (!D.sub(id)) return;
    current = id;
    if (slots.indexOf(id) < 0) { slots.unshift(id); slots = slots.slice(0, 9); }
    UI.showSub(id);
    var f = App.Focus && App.Focus.get();
    if (App.Focus && !(f && f.kind === 'sub' && f.id === id)) App.Focus.set({ kind: 'sub', id: id });
    save(); render();
  }

  /* ---------- placing ---------- */
  function nextName(sub) {
    var n = D.items().filter(function (i) { return i.subcategory === sub.id; }).length + 1, name, id;
    do {
      var nn = (n < 10 ? '0' : '') + n;
      name = sub.name.replace(/s$/, '') + ' #' + nn; id = sub.id + '-' + nn; n++;
    } while (D.get(id) || D.items().some(function (i) { return i.subcategory === sub.id && i.name === name; }));
    return { name: name, id: id };
  }

  function place(c) {
    var sub = D.sub(current), nm = nextName(sub);
    var r = D.upsertUser({ id: nm.id, name: nm.name, subcategory: sub.id, world: c, verification: 'unverified',
      source: { label: 'Own playthrough', url: '' } });
    if (r.error) { U.toast(r.error); return; }
    history.push(nm.id);
    UI.showSub(sub.id);
    if (markFound) S.setFound(nm.id, true);
    if (markFound && UI.status() === 'todo') U.toast('Placed ' + nm.name + ' (hidden: found markers are hidden)');
    else U.toast('Placed ' + nm.name);
    render();
    setTimeout(function () { M.flash(nm.id); }, 50);
  }

  function undo() {
    var id = history.pop(); if (!id) { U.toast('Nothing to undo'); return; }
    var it = D.get(id);
    S.setFound(id, false); D.removeUser(id);
    U.toast('Removed ' + (it ? it.name : id));
    render();
  }

  function setOn(v) {
    on = !!v;
    if (on && M.isAddMode()) M.setAddMode(false);
    bar.hidden = !on;
    document.body.classList.toggle('quick-on', on);
    $('#quickBtn').classList.toggle('on', on);
    M.setPick(on ? place : null);
    M.setDraggable(on);
    if (on) { UI.select(null); UI.showSub(current); render(); }
  }

  /* ---------- entry button + keys ---------- */
  var btn = document.createElement('button');
  btn.id = 'quickBtn'; btn.className = 'quick-btn';
  btn.innerHTML = 'Quick map mode <kbd>Q</kbd>';
  btn.onclick = function () { setOn(!on); };
  $('.sb-block').appendChild(btn);

  document.addEventListener('keydown', function (e) {
    if (e.target.matches('input, textarea, select') || $('#editor').open || UI.view() !== 'map') return;
    if ((e.key === 'q' || e.key === 'Q') && !e.ctrlKey && !e.metaKey) { e.preventDefault(); setOn(!on); return; }
    if (!on) return;
    if (e.key === 'Escape') { e.preventDefault(); setOn(false); }
    else if (/^[1-9]$/.test(e.key) && slots[+e.key - 1]) { e.preventDefault(); pick(slots[+e.key - 1]); }
    else if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); undo(); }
  });
  window.addEventListener('hashchange', function () { if (on && location.hash && location.hash !== '#map') setOn(false); });
})();
