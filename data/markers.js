/* ==========================================================================
   VERIFIED MARKER DATASET
   --------------------------------------------------------------------------
   Intentionally EMPTY: no locations are invented. Add verified entries here
   (or import a JSON/CSV file from the sidebar and use "Export my markers"
   to get JSON you can paste in).

   Schema (one object per map item):
   {
     "id": "flamingo-01",                 // unique, stable – progress is keyed on it
     "name": "Cocaine Flamingo #1",
     "category": "collectibles",          // optional, must match subcategory's parent
     "subcategory": "cocaine-flamingos",  // must exist in data/config.js
     "coords": { "x": 0.4321, "y": 0.6123 },  // normalized 0..1 on the map image
     // or "world": { "x": 123.4, "y": -567.8 } when GTA_CONFIG.map.world is set
     "description": "On the roof of the pink motel.",
     "location": "Vice City Beach",
     "hints": ["Climb the ladder at the back", "Visible from the pier"],
     "image": "images/flamingo-01.jpg",   // relative path or https URL, optional
     "verification": "verified",          // verified | community | unverified
     "source": { "label": "Guide name", "url": "https://..." }
   }
   ========================================================================== */
window.GTA_MARKERS = [];
