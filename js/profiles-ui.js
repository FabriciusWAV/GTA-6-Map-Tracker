/* ==========================================================================
   PROFILES UI – profile picker in Data & map tools + header badge
   (js/profiles.js keeps the data; switching reloads the page)
   ========================================================================== */
(function () {
  var U = App.util, P = App.Profiles;
  if (!P) return;
  var row = document.getElementById('profileRow');

  function badge() {
    var old = document.querySelector('.prof-badge'); if (old) old.remove();
    if (!P.many()) return;
    var b = document.createElement('button');
    b.className = 'prof-badge'; b.type = 'button';
    b.title = 'Active profile – click to switch';
    b.textContent = '👤 ' + P.activeName();
    b.onclick = function () {
      if (App.UI && App.UI.view() !== 'map') location.hash = '#map';
      var t = document.getElementById('tools'); if (t) t.open = true;
      if (row) row.scrollIntoView({ block: 'center' });
      var s = row && row.querySelector('select'); if (s) s.focus();
    };
    var brand = document.querySelector('header.top .brand');
    if (brand) brand.insertAdjacentElement('afterend', b);
  }

  function render() {
    if (!row) return;
    var list = P.list(), act = P.active();
    row.innerHTML = '<label class="prof-lbl">Profile <select>' +
      list.map(function (p) { return '<option value="' + U.esc(p.id) + '"' + (p.id === act ? ' selected' : '') + '>' + U.esc(p.name) + '</option>'; }).join('') +
      '</select></label>' +
      '<button type="button" data-p="new" title="New profile with empty progress">New</button>' +
      '<button type="button" data-p="ren" title="Rename the active profile">Rename</button>' +
      (list.length > 1 ? '<button type="button" data-p="del" title="Delete another profile">Delete…</button>' : '') +
      '<p class="muted small">Each profile has its own progress, current task, activity and route. Markers, notes, screenshots and the PlayStation link are shared.</p>';
    row.querySelector('select').onchange = function (e) {
      var id = e.target.value, p = list.filter(function (x) { return x.id === id; })[0];
      U.toast('Switching to ' + (p ? p.name : id) + '…');
      P.switchTo(id);
    };
  }

  if (row) row.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-p]'); if (!b) return;
    var k = b.dataset.p;
    if (k === 'new') {
      var name = prompt('Name of the new profile (e.g. "Second playthrough"):'); if (!name) return;
      var p = P.create(name); if (!p) return;
      if (confirm('Profile "' + p.name + '" created. Switch to it now?')) P.switchTo(p.id); else { render(); badge(); }
    } else if (k === 'ren') {
      var n = prompt('New name for "' + P.activeName() + '":', P.activeName()); if (!n) return;
      P.rename(P.active(), n); render(); badge();
    } else if (k === 'del') {
      var others = P.list().filter(function (x) { return x.id !== P.active(); });
      var pick = others.length === 1 ? others[0] : null;
      if (!pick) {
        var nm = prompt('Which profile should be deleted? Type its name:\n' + others.map(function (x) { return '• ' + x.name; }).join('\n'));
        if (!nm) return;
        pick = others.filter(function (x) { return x.name.toLowerCase() === nm.trim().toLowerCase(); })[0];
        if (!pick) { U.toast('No profile called "' + nm + '"'); return; }
      }
      if (!confirm('Delete profile "' + pick.name + '" and its progress in this browser?\nIts server backups in data/backups/profiles/' + pick.id + ' are kept.')) return;
      if (P.remove(pick.id)) { U.toast('Deleted ' + pick.name); render(); badge(); }
    }
  });

  render(); badge();
})();
