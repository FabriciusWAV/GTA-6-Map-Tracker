/* ==========================================================================
   KEYBOARD SHORTCUTS  –  press ? (or the ? button in the top bar)
   ========================================================================== */
(function () {
  var GROUPS = [
    ['Map', [
      ['/', 'Search markers · e.g. flamingo: ocean'],
      ['F', 'Mark the selected marker found / not found'],
      ['Shift + F', 'Mark found and fly to the nearest unfound of the same type'],
      ['J', 'Fly to the nearest unfound of the same type (or your current task)'],
      ['K', 'Back to the marker you came from'],
      ['Ctrl + Z', 'Undo the last done / not done (several steps)'],
      ['Ctrl + Y', 'Redo (also Ctrl + Shift + Z)'],
      ['A', 'Area completion on the map'],
      ['Alt + click', 'A type in the map index: show only that type (again: all)'],
      ['H', 'Hide found markers (To do) / show all'],
      ['N', 'Needed: only what still counts for 100% and the Platinum'],
      ['Esc', 'Close the marker panel'],
      ['Shift + drag', 'Draw a box: mark every visible marker in it found / not found'],
      ['Right-click', 'I’m here – what’s near? · copy coordinates']
    ]],
    ['Everywhere', [
      ['Ctrl + K', 'Command palette: pages, types, areas, actions, markers'],
      ['/', 'Search (map, checklist and Platinum pages)'],
      window.GTA_HOSTED ? ['Alt + 1 – 5, 7', 'Map · Dashboard · Checklist · Platinum · What’s missing · Play'] : ['Alt + 1 – 7', 'Map · Dashboard · Checklist · Platinum · What’s missing · OBS · Play'],
      ['?', 'This list']
    ]],
    window.GTA_HOSTED ? null : ['In any program (Start exe running)', [
      ['F9', 'Mark the current task found'],
      ['F10', 'Undo the latest change']
    ]],
    ['Quick map mode', [
      ['Q', 'Turn quick map mode on / off'],
      ['1 – 9', 'Pick the type to place'],
      ['Ctrl + Z', 'Undo the last placed marker'],
      ['Esc', 'Leave quick map mode']
    ]],
    ['Screenshots', [
      ['← →', 'Previous / next picture'],
      ['Esc', 'Close the picture']
    ]]
  ];
  var dlg = document.createElement('dialog');
  dlg.className = 'editor keys-dlg'; dlg.id = 'keysDialog';
  dlg.innerHTML = '<div class="keys-in"><h2>Keyboard shortcuts</h2>' + GROUPS.filter(Boolean).map(function (g) {
    return '<h3>' + g[0] + '</h3><dl>' + g[1].map(function (k) {
      return '<dt>' + k[0].split(' ').map(function (p) { return /^[+–·]$/.test(p) ? p : '<kbd>' + p + '</kbd>'; }).join(' ') + '</dt><dd>' + k[1] + '</dd>';
    }).join('') + '</dl>';
  }).join('') + '<p class="muted small">Map shortcuts work on the Map tab; none work while you type in a field. Links like <code>#map/&lt;marker-id&gt;</code> open that marker.</p>' +
    '<div class="keys-btns"><button class="ob-btn" data-close>Close</button></div></div>';
  document.body.appendChild(dlg);
  dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });

  var btn = document.createElement('button');
  btn.className = 'keys-btn'; btn.title = 'Keyboard shortcuts (?)'; btn.setAttribute('aria-label', 'Keyboard shortcuts');
  btn.textContent = '?';
  btn.onclick = function () { dlg.showModal(); };
  document.querySelector('header.top').appendChild(btn);

  document.addEventListener('keydown', function (e) {
    if (e.key !== '?' || e.target.matches('input, textarea, select') || document.querySelector('dialog[open]')) return;
    e.preventDefault(); dlg.showModal();
  });
})();
