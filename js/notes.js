/* ==========================================================================
   PERSONAL NOTES per marker (gta6tracker.notes.v1, backed up with the rest)
   Used by the marker panel, map search and the Play view.
   ========================================================================== */
App.Notes = (function () {
  var U = App.util;
  var LS_NOTES = 'gta6tracker.notes.v1';
  function notes() { var o = U.lsGet(LS_NOTES, {}); return o && typeof o === 'object' ? o : {}; }
  function noteOf(id) { return notes()[id] || ''; }
  function setNote(id, text) {
    var o = notes(); text = String(text || '').slice(0, 2000);
    if (text.trim()) o[id] = text; else delete o[id];
    U.lsSet(LS_NOTES, o); if (App.Backup) App.Backup.schedule();
  }
  return { all: notes, get: noteOf, set: setNote };
})();
