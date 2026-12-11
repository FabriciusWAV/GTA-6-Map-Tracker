/* App version – keep in step with package.json (tests/version.test.mjs checks). Shown in Settings, written into backups. */
window.GTA_APP_VERSION = '1.1.0';

/* Hosted (GitHub Pages): no local server, so backup / PSN / overlay / phone sync are off and
   the login + cloud save (js/cloud.js) takes over. localStorage 'vimap.hosted' = '1' fakes it for testing. */
window.GTA_HOSTED = /\.github\.io$/i.test(location.hostname) || (function () { try { return localStorage.getItem('vimap.hosted') === '1'; } catch (e) { return false; } })();
if (window.GTA_HOSTED) document.documentElement.classList.add('hosted');

/* ==========================================================================
   MAP + TAXONOMY CONFIG
   --------------------------------------------------------------------------
   Coordinates: GTA VI game coordinates in METRES (same as gtadb.org),
     origin at map centre, x east, y NORTH, range -16384 … +16384.
   Markers use  "world": { "x": -3120, "y": 1875 }   (preferred)
   or legacy    "coords": { "x": 0..1, "y": 0..1 }   (normalized on the poster
                image – converted through map.poster.world).

   categories  The filter panel is generated from this list.
               blip  = icon glyph (js/icons.js), color/fg = tile colours
               total = how many exist in-game (null -> mapped count)
   The categories follow the in-game 100% Completion structure
   (see data/completion.js for the targets and weights).
   ========================================================================== */
window.GTA_CONFIG = {
  /* Login + cloud save for the hosted version (js/cloud.js). Supabase project URL + publishable key:
     the key is meant to be public, Row Level Security keeps every account to its own save. */
  /* Shown on privacy.html and terms.html: who runs the site and how to reach them (GDPR). */
  legal: {
    owner: '',          // your name (empty: "the developer of VI Map Tracker")
    contact: '',        // an e-mail for questions (empty: GitHub Issues)
    country: 'Denmark',
    updated: '11 December 2026'
  },
  cloud: {
    url: 'https://groekwgdjbrichfvbgth.supabase.co',
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdyb2Vrd2dkamJyaWNoZnZiZ3RoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5NDEzNDksImV4cCI6MjExMjUxNzM0OX0.djYP3usAO1zwQdzrDEEWYlp3uytMe8irhHUaaykkEpA'
  },
  map: {
    /* Detailed base map: GTADB "day" tiles, self-hosted (run: node scripts/sync-tiles.mjs).
       Z0–Z6, 256 px, game coordinates. Licence: CC BY 4.0 – attribution is shown on the map. */
    tiles: {
      url: 'tiles/day/{z}/{z},{y},{x}.jpg',
      attribution: 'Map tiles &copy; <a href="https://map.gtadb.org" target="_blank" rel="noopener">gtadb.org</a> & contributors, ' +
                   '<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>'
    },
    /* Official Leonida poster (alternative layer). `world` = the game-coordinate extent of the
       whole image (metres), calibrated with tools/calibrate.html (land-shape F1 = 92.7 %).
       Markers given as normalized poster coords {x:0..1, y:0..1} are converted with it. */
    poster: {
      image: 'assets/leonida-map.jpg',
      world: { minX: -11276, maxX: 4071, minY: -9702, maxY: 11307 },
      attribution: 'Official Leonida map &copy; Rockstar Games'
    }
  },
  /* Map Index – only what counts toward 100% completion or a trophy.
     hidden:true = kept for data compatibility (old saved markers) but not shown:
     shops, services, safehouses and reference landmarks are not part of 100%/Platinum.
     Subcategory ids are stable keys (markers + saved filters use them).
     blip   = glyph name in js/icons.js (recreated SVG, NOT an original game asset)
     sheet  = [row, col] in assets/blips/sheet.webp (user-supplied icon sheet, 1-based);
              used instead of `blip` when the icon set is "sheet" (default)
     color  = tile colour, fg = glyph colour
     documented:true = the in-game colour/shape convention is documented
     (gtafieldguide.com handbook); false = our own interpretation.            */
  categories: [
    {
      id: 'personal', name: 'Properties', blip: 'arrowhead', color: '#2fa39b',
      subs: [
        { id: 'safehouses', sheet: [9, 12], hidden: true, name: 'Safehouses', blip: 'safehouse', color: '#2fa39b', documented: true, total: null },
        { id: 'garages', sheet: [5, 7],    name: 'Purchasable Garages',    blip: 'garage',    color: '#2fa39b', documented: true, total: 17}
      ]
    },
    {
      id: 'missions', name: 'Story', blip: 'book', color: '#d4568c',
      subs: [
        { id: 'story-missions', sheet: [7, 2],    name: 'Story Missions',    blip: 'book',     color: '#d4568c', documented: true, total: null },
        { id: 'optional-missions', name: 'Optional Missions', blip: 'exclaim',  color: '#24272e', fg: '#ec7aa8', documented: true, total: null },
        { id: 'stranger-missions', name: 'Stranger Missions', blip: 'question', color: '#24272e', fg: '#ec7aa8', documented: false, total: null }
      ]
    },
    {
      id: 'robberies', name: 'Robberies', blip: 'moneybag', color: '#4c9a5b',
      subs: [
        { id: 'illegal-operations', sheet: [4, 12], name: 'Illegal Operations', blip: 'balaclava',
          /* each gang's own emblem from the icon sheet (IGN type = gang); Criminals keep the balaclava */
          kinds: { 'Kingfishers': { sheet: [5, 1] }, 'Kolt & Associates': { sheet: [5, 2] }, 'M7': { sheet: [5, 3] }, 'La Polilla Negra': { sheet: [5, 4] },
                   'PTT Youngin$': { sheet: [5, 5] }, 'San4San': { sheet: [5, 6] }, 'Final Chapter': { sheet: [4, 13] }, 'The Guardia Brothers': { sheet: [4, 14] },
                   'Criminals': { sheet: [4, 12] } },
          color: '#d8b23a', fg: '#1d1b16', documented: true, total: 39 },
        { id: 'bank-jobs', sheet: [1, 10],          name: 'Banks',              blip: 'bank',      color: '#4c9a5b', documented: true, total: 14 },
        { id: 'payday-loans', sheet: [9, 4],       name: 'Payday Loans',       blip: 'payday',    color: '#4c9a5b', documented: true, total: 7 },
        { id: 'smash-n-grabs', sheet: [5, 12],      name: "Smash 'n' Grabs",    blip: 'gem',       color: '#4c9a5b', documented: false, total: 35 },
        { id: 'vaults', sheet: [2, 2],             name: 'Vaults',             blip: 'vault',     color: '#3b7d4a', documented: false, total: 8 },
        { id: 'stick-ups', sheet: [3, 11],          name: 'Stick Ups',          blip: 'moneybag',  color: '#4c9a5b', documented: false, total: null },
        { id: 'fences',             name: 'Fences & Contacts',             blip: 'lockup',    color: '#a7cc9e', fg: '#1b231b', documented: true, total: 10}
      ]
    },
    {
      id: 'activities', name: 'Activities', blip: 'gym', color: '#3d74ad',
      subs: [
        { id: 'races', sheet: [1, 1],            name: 'Unique Races',              blip: 'racetrack',  color: '#3d74ad', documented: false, total: 40 },
        { id: 'race-challenges', sheet: [8, 13], name: 'Race Challenges', blip: 'racetrack', color: '#3d74ad', documented: false, total: 13 },
        { id: 'drone-trials',     name: 'Top Fun Drone Trials', blip: 'drone',    color: '#3d74ad', documented: false, total: 42 },
        { id: 'shooting-ranges',  name: 'Shooting Ranges',    blip: 'target',     color: '#3d74ad', documented: true, total: 15},
        { id: 'golf-courses', sheet: [5, 9],     name: 'Golf & Mini-Golf',               blip: 'golf',       color: '#3d74ad', documented: true, total: 5},
        { id: 'pool-tables', sheet: [9, 7],      name: 'Pool',               blip: 'eightball',  color: '#3d74ad', documented: true, total: 17 },
        { id: 'basketball-hoops', sheet: [1, 14], name: 'Basketball Hoops',   blip: 'basketball', color: '#3d74ad', documented: false, total: 100 },
        { id: 'arcades', sheet: [1, 7],          name: 'Arcade Machines',            blip: 'joystick',   color: '#3d74ad', documented: false, total: 31},
        { id: 'meditation-spots', sheet: [7, 8], name: 'Meditation Spots',   blip: 'lotus',      color: '#3d74ad', documented: false, total: 18 }
      ]
    },
    {
      id: 'collectibles', name: 'Exploration', blip: 'magnifier', color: '#2b3038',
      subs: [
        { id: 'cocaine-flamingos',      name: 'Cocaine Flamingos',      blip: 'flamingo',  color: '#24272e', fg: '#f07fae', documented: false, total: 125 },
        { id: 'collectible-cards', sheet: [3, 6],      name: 'Collectible Cards',      blip: 'cards',     color: '#24272e', fg: '#e8edf4', documented: false, total: 480,
          pickSets: true },   // only 15 of the 18 sets count: the Map index lets you pick them (js/app.js setChips)
        { id: 'waink-locations', sheet: [11, 7],         name: 'WAiNK Locations',        blip: 'magnifier', color: '#24272e', fg: '#e8edf4', documented: true, total: 108 },
        { id: 'magazines', sheet: [11, 3],              name: 'Magazines, Books & Comics',              blip: 'magazine',  color: '#24272e', fg: '#e8edf4', documented: false, total: 34 },
        { id: 'unique-playlists', sheet: [9, 6], name: 'Unique Playlists', blip: 'nightclub', color: '#24272e', fg: '#e8edf4', documented: false, total: 7 },
        { id: 'kenton-shipwrecks', sheet: [9, 11],      name: 'Shipwrecks',      blip: 'anchor',    color: '#24272e', fg: '#86c8ea', documented: false, total: 8},
        { id: 'kenton-treasures', sheet: [3, 8], name: "Kenton's Treasures", blip: 'chest', color: '#24272e', fg: '#efb54d', documented: false, total: 45 },
        { id: 'underwater-discoveries', sheet: [6, 10], name: 'Underwater Discoveries', blip: 'chest',     color: '#24272e', fg: '#86c8ea', documented: false, total: 33 },
        { id: 'stunts', sheet: [10, 3],                 name: 'Stunts',                 blip: 'ramp',
          /* own icon per kind of stunt (IGN type) – stunt jumps keep the ramp */
          kinds: { 'Stunt Jump': {}, 'Under the Bridge': { sheet: [11, 1], blip: 'underbridge' }, 'Knife Flight': { sheet: [6, 12], blip: 'knifeflight' }, 'Base Jump': { sheet: [1, 13], blip: 'parachute' } },      color: '#24272e', fg: '#efb54d', documented: false, total: 397 },
        { id: 'points-of-interest', hidden: true,     name: 'Points of Interest',     blip: 'building',  color: '#24272e', fg: '#cfd6e0', documented: false, total: null },
        /* reference only: GTADB landmark data – hidden by default, not counted as progress */
        { id: 'landmarks', hidden: true, name: 'Landmarks (GTADB)', blip: 'landmark', color: '#3a404b', fg: '#dfe5ee', documented: false, total: null, track: false, defaultOff: true }
      ]
    },
    {
      id: 'vehicles', hidden: true, name: 'Vehicles', blip: 'carfront', color: '#c4517f',
      subs: [
        { id: 'mod-shops', sheet: [7, 10],    name: 'Mod Shops',     blip: 'modshop',  color: '#c4517f', documented: true, total: null },
        { id: 'pay-n-spray', sheet: [9, 3],  name: "Pay 'n' Spray", blip: 'spraygun', color: '#c4517f', documented: true, total: null },
        { id: 'gas-stations', sheet: [5, 8], name: 'Gas Stations',  blip: 'gas',      color: '#c4517f', documented: false, total: null }
      ]
    },
    {
      id: 'weapons', hidden: true, name: 'Weapons', blip: 'gun', color: '#c4517f',
      subs: [
        { id: 'ammu-nation', sheet: [1, 5], name: 'Ammu-Nation', blip: 'gun', color: '#c4517f', documented: true, total: null }
      ]
    },
    {
      id: 'style', hidden: true, name: 'Style', blip: 'clothes', color: '#c4517f',
      subs: [
        { id: 'clothing', sheet: [3, 2], name: 'Clothing', blip: 'clothes', color: '#c4517f', documented: false, total: null },
        { id: 'barbers', sheet: [5, 11],  name: 'Barbers',  blip: 'hair',    color: '#c4517f', documented: false, total: null }
      ]
    },
    {
      id: 'food', hidden: true, name: 'Food & Drink', blip: 'food', color: '#b98a3e',
      subs: [
        { id: 'food-drink', sheet: [2, 6], name: 'Food & Drink', blip: 'food', color: '#b98a3e', documented: false, total: null }
      ]
    }
  ]
};

/* Markers the tracker leaves out everywhere (map, counts, routes, Stream Deck), also when a backup or
   another browser still has them. Progress is kept, so deleting a line here brings a marker back. */
window.GTA_RETIRED_MARKERS = {
  /* own flamingo markers from before the IGN import – the 125 IGN flamingos cover them (6 Dec 2026) */
  'cocaine-flamingos-126': 1, 'cocaine-flamingos-127': 1, 'cocaine-flamingos-128': 1, 'cocaine-flamingos-129': 1,
  'cocaine-flamingos-130': 1, 'cocaine-flamingos-131': 1, 'cocaine-flamingos-132': 1, 'cocaine-flamingos-133': 1,
  'cocaine-flamingos-134': 1, 'cocaine-flamingos-135': 1, 'cocaine-flamingos-136': 1, 'cocaine-flamingos-137': 1
};
