# VI Map Tracker

An interactive GTA VI completion map: a detailed tile map of Leonida, clickable markers, a weighted 100% checklist, and a 55-trophy Platinum tracker. The map, dashboard, checklist and Platinum tracker all share one progress database.

Version **1.0.0** – see [CHANGELOG.md](CHANGELOG.md).

## Use it online

**https://fabriciuswav.github.io/GTA-6-Map-Tracker/** – nothing to install. Try it without an account (progress stays in that browser), or make a free account and your progress, notes and pictures follow you to every device. See [About](about.html), [Privacy](privacy.html) and [Terms](terms.html). Bugs and ideas: [GitHub Issues](https://github.com/FabriciusWAV/GTA-6-Map-Tracker/issues).

Fan-made and unofficial – not affiliated with Rockstar Games, Take-Two Interactive or Sony.

## Getting started (the PC version)

1. Install [Node.js](https://nodejs.org) once.
2. Double-click **`Start VI Map Tracker.exe`**. The map opens in your browser.
3. Click a marker and press **Found** (or **F9** while the exe runs). Everything is saved by itself, also to `data/backups/`.
4. **What's missing** lists what is left for 100% and the Platinum; **N** on the map shows only what still counts.
5. **Ctrl K** finds anything: a place, a type, a setting.
6. On your phone: *Settings ▸ Open on your phone…* and scan the QR code.

Before you clear the browser or move to another PC: *Settings ▸ Backup ▸ Download backup file*. It holds everything except pictures, which the server backup keeps.

Everything below is reference.

## Run

Double-click **`Start VI Map Tracker.exe`** in this folder. It starts the server and opens http://localhost:5173 in your browser. Close its window to stop the server. If the server is already running, it just opens the map. It needs Node.js installed.

Or from a terminal:

```
node scripts/serve.mjs          # http://localhost:5173
```

The exe is built from `tools/launcher/Start.cs` with `tools/launcher/build.cmd` (uses the C# compiler that comes with Windows).

### Global hotkeys

While the Start exe runs, two keys work in every program, also while a game or OBS has focus:

| Key | Does |
|---|---|
| **F9** | Marks the current task found: the pinned marker, or the nearest unfound of the pinned type; a pinned mission or checklist entry is ticked off |
| **F10** | Undoes the latest change (from the shared activity log) |

A tracker tab must be open. The keys call `POST http://127.0.0.1:5173/api/hotkey?action=found` (or `action=undo`). Only this PC is allowed, and requests from other web pages are refused. If another program already uses F9 or F10, the server window says so.

### Stream Deck

**Plugin (recommended):** `node scripts/install-streamdeck.mjs` copies `tools/streamdeck/com.vimap.tracker.sdPlugin` into the Stream Deck app and restarts it (`--remove` uninstalls). Then, in the Stream Deck app, the category *VI Map Tracker* has three keys:

| Key | Shows | Press |
|---|---|---|
| **Tracker action** | the action, plus the current task's icon and count for found / found + next / next / route | the chosen action (list below) |
| **Type counter** | one type's icon, name and found / needed, live, with a progress bar | makes it the current task and shows it on the map |
| **Next target** | name, distance and direction of what to go for next | flies there |
| **Completion** | the 100% ring and trophies (a new trophy for 12 s) | opens the Dashboard (or another page) |

**Ready-made layouts:** `node scripts/install-streamdeck.mjs --profiles` opens two profiles in the Stream Deck app's import dialog: *VI Map Tracker* for 15-key decks (Completion, Next target, five type counters, Found + next, Next, Undo, Route, Hide found, Map, Missing) and one for Stream Deck + (8 keys). Change any key afterwards.

**Next target** shows what to go for next: the next route stop (with *Stop 3 / 10*), the pinned marker, or the nearest one left of your current task, with its distance and a compass arrow (north up) from *I'm here* (right-click the map), the previous route stop, or the last marker you ticked off. Press it to fly there (hotkey action `target`).

**Trophy flash:** when PlayStation reports a new trophy, every key pulses a ring in the trophy's colour and Completion keys show the trophy for 12 seconds (press to dismiss). The *Test trophy* button on the OBS overlay page triggers it too.

Pick the action or type in the key's settings. Keys update live while a tracker tab is open; they dim when the tracker isn't running. The server port (5173) can be changed in any key's settings. The plugin has no dependencies and runs on the Stream Deck app's own Node.js; it writes a small `plugin.log` in its folder. `tests/streamdeck.test.mjs` runs it against a fake Stream Deck app.

**Without the plugin:** every Stream Deck key can call the same endpoint, with more actions than F9/F10. A tracker tab must be open (it can be in the background).

1. In the Stream Deck app, install a free plugin that can send an HTTP **POST** from the Marketplace, for example *API Ninja* or *Web Requests*. The built-in *Website* action only opens a browser tab, so it won't work.
2. Drag the plugin's request action onto a key. Method **POST**, URL `http://127.0.0.1:5173/api/hotkey?action=…` with one of the actions below. No body or headers are needed.
3. Pin a type, mission or checklist entry as your current task in the tracker. Most keys act on it.

| Action | Does |
|---|---|
| `found` | Marks the current task done: the marker open in the panel, the pinned marker, or the nearest one left of the pinned type; a pinned mission or checklist entry is ticked off |
| `foundnext` | `found`, then flies to the nearest one left of that type |
| `next` | Flies to the nearest one left of the current type (like **J**) |
| `undo` | Undoes the latest change |
| `route` | Starts a route through the nearest ones left of the current type; press again to stop it |
| `hide` | Hides / shows found markers (like **H**) |
| `areas` | Area completion % on the map, on / off (like **A**) |
| `target` | Flies to the next target (next route stop, pinned marker or nearest one left of the current task) |
| `task&sub=<type id>` | Makes that type the current task and shows it on the map (e.g. `task&sub=stunts`) |
| `page-map`, `page-dashboard`, `page-checklist`, `page-platinum`, `page-missing`, `page-overlay`, `page-play` | Switches page |

A good first layout: `foundnext`, `next`, `undo`, `route`, `hide`, `page-map`, `page-missing`. Use the port your server runs on (5173 unless you started it with another). The server answers `{"ok":true,"tabs":1}`; `tabs` is how many tracker tabs are listening, so 0 means none is open. An unknown action gives `{"error":"action"}`.

By default the server only answers **this computer** (it listens on 127.0.0.1 / ::1 and refuses other host names). To use the tracker from a phone or tablet on your Wi-Fi, start it with `node scripts/serve.mjs --lan`, or write `TRACKER_LAN=1` in `.env` (then the Start exe uses LAN mode too). It prints the addresses to open, and *Settings ▸ Open on your phone* shows them as a QR code. Even in LAN mode, the PlayStation token can only be changed from this computer.

## Play view (phone)

The **Play** tab (`#play`, Alt+7) is made for a phone next to the controller: pick what you are collecting, and it shows the nearest marker you still need with a small map, the description, your note and a screenshot, plus three big buttons: **Found** (marks it and moves to the next nearest), **Skip** and **Undo**. *Keep screen on* uses the browser's wake lock; phones only allow that on `https://` or `localhost`, so over a Wi-Fi address set a longer screen timeout instead.

Changes sync live between every open tab and device: after any device saves (about a second after a change), the others pull and merge it (`GET /api/events`). New PlayStation trophies show a message in the tracker too, with an optional sound and desktop notification (*Settings ▸ Phone & alerts*).

The tracker can be installed as an app (Chrome/Edge: *Install app* in the address bar; on a phone: *Add to Home screen*). `manifest.webmanifest` and `assets/icons/` hold the app details.

The page must be served over http(s), not opened as `file://`. The service worker (tile caching) and the landmark layer only work that way.

## Profiles

*Settings ▸ Profiles* keeps separate progress for a second playthrough or another player. Each profile has its own progress, current task, activity log, session and route; your markers, notes, screenshots, filters, overlays and the PlayStation link are shared. Switching reloads the page. With more than one profile, the header shows the active one. Server backups of other profiles go to `data/backups/profiles/<id>/` (the first profile, *Main*, stays in `data/backups/`). Deleting a profile removes its progress from the browser but keeps its server backups.

## Automatic backup

When the site is served by `scripts/serve.mjs`, every change is backed up to `data/backups/latest.json` 1.5 seconds later. The server also keeps one snapshot per day, and the last 30 are kept.

The backup includes your progress, your own markers, your personal marker notes, your screenshot notes, and your Quick mode and filter settings. Uploaded screenshot files are copied to `data/backups/images/` and come back automatically in a new browser.

**Backup file.** *Settings ▸ Backup ▸ Download backup file* saves everything this browser knows: progress of every profile, your markers, notes, views, overlays and settings (not the PlayStation cache, and not the pictures). *Restore from file…* puts it all back and reloads; it also reads the older progress-only files. Each file records the app version it was made with.

If the map opens with empty progress (for example after clearing browser data, or in a new browser), it restores the latest backup automatically. Under *Settings ▸ Backup ▸ Restore a daily server backup…* you can pick an older daily snapshot to restore.

## Layout

The top bar shows five pages (Map, Dashboard, 100% Checklist, Platinum, What's missing) and a few quiet numbers. Everything else is one click or key away:

- **⋯ menu** (top right): OBS overlay, Play view, command palette, quick map mode, keyboard shortcuts and Settings.
- **Settings** (⋯ menu, the link at the bottom of the sidebar, or Ctrl+K → Settings): backup and restore, profiles, phone & alerts, marker import/export and icon sheet, poster image.
- **Layer button** (top right of the map): Detailed or Poster map, and area completion %.
- **Marker panel**: one main button (*Mark as Found / Completed / Robbed …*) and a row of small actions: done + next, next one left, route, copy link, copy coordinates. Notes are a single line that grows as you type.
- The backup dot in the top bar only shows up when something needs attention.

## Map filters and shortcuts

**Command palette:** press **Ctrl+K** and type: a page, a type (show it, plan a route, make it your current task), an area, an action (hide done, only needed, area %, near the map centre, undo/redo …) or a marker name. ↑ ↓ and Enter.

**Area completion:** *Areas %* next to Detailed/Poster (or **A**) puts every area's done-percentage on the map, red → green; click a label to open that area.

**Marker panel:** *Also near* lists the other things you still need within 400 m. **Ctrl+Y** (or Ctrl+Shift+Z) redoes what Ctrl+Z undid. **Alt+click** a type in the map index to show only that type; Alt+click it again for the rest.

**What a stunt takes:** the marker panel of a Stunt Jump lists its challenge as requirements – vehicle, speed, distance, trick, where to land, wanted level, partner, radio station, chained jumps – and a Base Jump its par time (`js/challenge.js`, read from the IGN description).

**Gang operations:** each gang's emblem from the icon sheet, with show/hide chips per gang in the map index. The marker panel lists the key valuables (security level, safes by name, weapons, vehicles, watches). Each safe shows its code when a guide lists one; click the code to copy it. Codes are in `data/safe-codes.js`, taken from Dexerto and games.gg, and a code from only one of them is marked *1 guide*. `scripts/import-ign.mjs` links IGN's safe markers to the nearest operation.

**Marking with "Hide found" on:** the open marker stays on the map, greyed with its check, until you close it or move to another marker.

**Kinds of stunts:** under *Stunts* in the map index, small toggles show or hide Stunt Jumps, Under the Bridge, Knife Flights and Base Jumps one by one (Alt+click: only that kind). Routes, **J** and the Stream Deck *next* skip hidden kinds. Other types can get the same toggles with a `kinds` entry in `data/config.js`.

**Card sets:** only 15 of the 18 Collectible Card sets count for 100%. Under *Collectible Cards* in the map index, each set shows the cards left and the length of a route through them, shortest first. Click a set to hide it; **Keep the 15 shortest** keeps the sets you have finished plus the shortest of the rest. Hidden sets are left out of the map, routes, **J** and the Play view.

**Backup dot:** the dot in the top right is green when the last backup was saved, amber while saving and red when the server is not reachable (click it for the backup options).

**Saved views:** under *Map index*, *＋ Save view* stores the types and status you see now as a one-click chip (e.g. "Collectibles", "Trophy hunt"). The chip that matches the current filters is highlighted; × deletes it.

**Hover (mouse):** a marker shows its name, type, whether it is done and its first screenshot. A cluster lists what is inside it (e.g. "2 × Collectible Cards · 2 left"). A cluster with only one type shows that type's icon with the count; a cluster where everything is done is faded with a small ✓. Markers you ticked off today glow softly.

**Right-click** (long-press on a phone) on the map: *I'm here – what's near?* drops a blue pin and lists the 12 closest things you still need, across every type, with direction and distance (*Route through these* plans a route). *Copy coordinates* is in the same menu.

**Edge arrow:** when the next route stop or the pinned marker of your current task is off-screen, an arrow at the edge of the map points to it with the distance; click it to fly there.

**Words per type:** races, drone trials, missions and activities are *Completed*, robberies *Robbed*, fences *Unlocked*, garages *Bought*, cards, magazines and playlists *Collected*, everything else *Found*.

Above the map index: **All**, **To do** (not found), **Found** and **Needed**. *Needed* shows only what still counts: it hides found markers and every type you have already finished for 100%, unless a trophy still needs more of it (e.g. a trophy that wants all 125 flamingos). Points of interest and landmarks, which count for nothing, are hidden too. In the map index, finished types are greyed out and moved to the bottom of their group.

After you mark a marker found (or not found), a message with **Undo** shows for a few seconds.

Press **?** (or the ? button in the top bar) for all keyboard shortcuts: `/` search, `F` found, `Shift+F` found & next, `J` next unfound of the same type, `K` back, `Ctrl+Z` undo (several steps), `H` to do, `N` needed, `Q` quick map mode, `Alt+1…6` switch tab and more.

The map reopens where you left it. Every marker has its own link (`#map/<marker-id>`, *Copy link* in the panel) and a **My note** field; notes are searchable and backed up. Right-click the map to copy the coordinates under the cursor.

**Search** forgives one typo per word and also matches the area and your notes. Start with a type to narrow it down: `flamingo: ocean`. **Shift + drag** a box on the map to mark every visible marker in it found (or not found) at once; Ctrl+Z undoes the whole box.

The **Dashboard** has a daily goal (*Today*, 25 by default – *Change goal*) with a 🔥 streak of days in a row that reached it, and shows a bar per day for the last 30 days, your pace (map markers per play day) and roughly how many play days the remaining 100% markers take. Below it, the **Activity** list shows your last 200 changes (markers, area boxes, trophies, counters), each with its own Undo. The 100% Checklist and Platinum pages have a search bar (`/`), and the checklist can hide everything completed. *What's missing* remembers its filter and sort.

Leaflet and the fonts are stored in `vendor/`, and the service worker keeps a copy of the app, so the tracker opens without internet.

## What's missing

*Copy as text* copies the list (with what is left and the 100% gain per line) for Discord or your notes.

The **What's missing** tab lists everything between you and 100% and the Platinum in one place: every unfinished 100% requirement and every trophy you don't have yet. It shows how much is left ("6 left", "$50,000 left") and how much each line adds to the 100% score. Sort by *Closest to done* or *Biggest 100% gain*, or show only 100% or only Platinum. Each line has a button to its markers, checklist or counter. A trophy that comes from the same counter as a 100% line (e.g. *You WAiNKer!* and WAiNK Locations) is shown as a tag on that line instead of twice; the tag says if the trophy needs more than 100% does.

## Session counter

The top bar shows **this session** (click it for details): how long you have played, how many markers you found, missions ticked, trophies unlocked and how much your 100% went up (the in-game % when PlayStation is connected). A new session starts when you open the tracker after more than 4 hours away, or when you press *Start a new session*. The OBS overlay can show it too: the *Session* layout, or *Show this session* on the Card layout (`session=1`).

## Area overview

The **Area** box in the sidebar shows what is still unfound in the area at the map centre (Little Cuba, Ocean Beach, Grassrivers …), across all tracked types. It follows the map as you move. *All areas* lists every area by how much is left; pick one to fly there and outline it on the map. Per type, *Show* frames those markers and *Route* plans a route through them starting in that area. An area is the nearest named place, so the borders are approximate.

## Route planner

Select a marker you have not found and click **Route to the nearest unfound** (or the route button next to your current task in the sidebar). In the area overview, **Route through all of it** plans one route through every unfound type in that area. The tracker picks the nearest 5–30 unfound markers of that type and orders them into a short path (nearest neighbour plus 2-opt). The route is drawn on the map with numbered stops, and the box in the top-left lists the stops with straight-line distances. Found stops tick off by themselves; *Go to next* flies to the next one and *Re-plan* starts again from your last found stop. Distances are straight lines, not roads.

## Missions (Story 50% + Optional Tasks 6%)

`data/missions.js` has 91 story missions in 5 chapters and 68 optional missions. On the 100% Checklist page you tick them off by chapter or by questline.

- **Story** is a percentage of the 91 story missions. **Optional Tasks** needs any 100 optional tasks (well over 100 exist, so none is required): every ticked optional mission counts, and you add the rest with the counter.
- Every counter on the 100% Checklist shows the real progress: whatever is found on the map or ticked in a list, or a higher number you type in. It can't go below what the map or list already counts.
- The story trophies unlock automatically: Just Like Paradise, the chapter trophies, Trust, Break the Bank, Family Matters, DWNFALL, Hi-Jacked, Snow Storm and You Gotta Know When to Get Off.
- Nothing on the 100% list, and no trophy, is missable. Some optional missions disappear during the story; they have a grey "time-limited" tag but are not needed, since any 100 optional tasks count.

The story list is solid: GTABites and KeenGamer agree on all 91 names. The optional list is compiled from fan guides that disagree.

## Other 100% checklists

`data/checklists.js` holds four of IGN's guide checklists. Tick them off on the 100% Checklist page. Each entry links to its IGN guide section, and the ticks count toward the matching requirement.

| Checklist | Entries | Counts toward |
|---|---|---|
| Challenges | 78 (3 IGN typos/duplicates removed) | 70 of 80 |
| Weapons | 61 | 50 |
| Pool | 7 opponents and 10 solo tables | 5 of the 7 opponents; solo tables are marked "not counted" |
| Snapmatic animals | 10 | Use the counter for the rest of the 100 needed (IGN's list is incomplete) |

## OBS overlay

`overlay.html` shows your 100% percentage, Platinum progress and chosen categories live in OBS.

1. Start the server with `node scripts/serve.mjs` and open the map in your normal browser.
2. Open the **OBS Overlay** tab in the top bar. Pick a layout (Card, Bar, Ring, Tracker, Session, Trophy alerts), set the content and style, and watch the live preview. It shows exactly what OBS will render.
3. Click **Copy URL**. In OBS, add a **Browser** source with that URL and the width and height the maker shows under the URL. The background is transparent.

You can save overlays you use often under *Saved overlays*. They are included in the auto-backup. *Test popup* shows a sample "Found" popup in the preview.

**Trophy alerts.** When PlayStation sync reports a newly earned trophy, every open overlay shows a popup with the trophy's picture, name, grade and rarity (about 7 seconds, 10 for the Platinum; several trophies are queued). Use the *Trophy alerts* layout for a separate source that is invisible until then, or keep the popup on any other layout (turn it off with *Trophy popup* under Style, or `alerts=0`). *Test trophy* shows a sample in the preview, and *Test in OBS* sends your latest trophy to every open overlay. Trophies only arrive when the server checks PSN, so set `PSN_POLL_MINUTES=2` in `.env` for the fastest alerts. Only trophies earned in the last 30 minutes pop up.

The map sends a small progress summary to the server (`POST /api/progress`) on every change. The overlay receives it instantly via `GET /api/progress/stream` (Server-Sent Events). The last summary is kept in `data/progress-live.json`, so the overlay shows the right numbers even if OBS starts before the map.

URL options:

| Option | Values | Effect |
|---|---|---|
| `layout` | `card`, `bar`, `ring`, `task` | Layout of the overlay (`task` = only your current task) |
| `task` | `0` | Card layout: hides the "Now" block |
| `track` | e.g. `sub:cocaine-flamingos`, `req:c-story`, `trophy:t-cunning-stunts` | With `layout=task`: always shows this one thing (pick it in the builder under *Single tracker*) |
| `detail` | `1` | Task layout: bigger card with category label, screenshot and hint (default is a minimal one-line tracker) |
| `cats` | e.g. `cocaine-flamingos,stunts`, or `none` | Which categories are listed |
| `trophies` | `0` | Hides the Platinum line |
| `popup` | `0` | Turns off the "Found: …" popup |
| `title` | free text | Title above the percentage |
| `accent` | hex colour, e.g. `d0577f` | Accent colour |
| `scale` | e.g. `1.5` | Overall size |
| `bg` | `0` | Removes the panel background, leaving text with a shadow |
| `opacity` | `0`–`100` | Panel background opacity in % (default 82) |

### Current task

Click the pin button on whatever you are working on to make it your current task: a marker panel, a 100% requirement, a mission, a checklist entry or a trophy. It shows in the sidebar, and `overlay.html?layout=task` shows only that task. The card layout also shows it as a "Now" block.

- The counter counts up live when you tick something (for example a flamingo).
- If you pinned a specific marker, "Next" jumps to the nearest marker of the same type you still haven't found.
- Picking a type in Quick map mode makes that type the current task.
- The task is stored in `gta6tracker.focus.v1` and is backed up with the rest.

## PlayStation trophy sync

When the site is served by `scripts/serve.mjs`, the server can read your PSN trophy list and mark earned GTA VI trophies as unlocked: on the Platinum page, on the dashboard, in the top bar and in the OBS overlay.

Setup, on the Platinum page:

1. Sign in at playstation.com in your normal browser.
2. In the same browser, open https://ca.account.sony.com/api/v1/ssocookie and copy the 64-character `npsso` value.
3. Paste it into the field on the Platinum page and click **Connect**. The server saves it to `.env` (you can also write `PSN_NPSSO=<value>` there yourself). **Disconnect** deletes the token and the saved login again.

Optional settings in `.env`: `PSN_POLL_MINUTES=5` sets how often PSN is checked (minimum 2). `PSN_TITLE_ID=NPWR…_00` forces a specific game; otherwise the first title named "Grand Theft Auto VI" or "GTA VI" is used.

How it works:

- `scripts/psn.mjs` swaps the NPSSO token for access and refresh tokens. The refresh token is kept in `data/psn-tokens.json` and lasts about two months; after that, paste a new NPSSO token. The last result is cached in `data/psn-trophies.json`.
- `js/psn.js` matches the PSN trophies to `data/trophies.js` by name. Trophies that don't match can be paired by hand on the Platinum page. PSN only adds unlocks and never removes your own ticks.
- The server never serves dotfiles or `psn-tokens.json`. `.env` and the token file are in `.gitignore`. Treat the NPSSO token like your password.
- This uses the **unofficial** API of the PlayStation app (read-only, your own trophies, endpoints as in [psn-api](https://github.com/achievements-app/psn-api)). Sony doesn't support it, and it can stop working without warning.

## Map tiles (self-hosted)

The detailed base map uses the **GTADB "day" tiles**: zoom levels Z0–Z6 (31,022 tiles of 256 px, about 86 MB), stored in `tiles/day/{z}/{z},{y},{x}.jpg`.

- **Source:** https://github.com/rolux/gtadb.org (code MIT, data and tiles **CC BY 4.0**).
- **Attribution** (required, and shown on the map): "GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org". The full licence notice is in `tiles/LICENSE-DATA.txt`.
- GTADB asks that nobody hotlinks gtadb.org. To update, run `node scripts/sync-tiles.mjs`, which does a sparse `git` checkout and copies the tiles plus `data/gtadb-landmarks.json`. After a sync, bump `TILE_CACHE` in `sw.js`.
- The tiles render Rockstar's official Leonida map. Rockstar keeps its rights to the map artwork; GTADB's CC BY licence covers their tile processing and data.
- I discovered this tile system through https://github.com/NoManPlay/gta6-map (MIT). This project uses its own code and pulls the tiles straight from GTADB.

**Caching:** tiles are lazy-loaded per view (Leaflet GridLayer with `keepBuffer`). There are no requests for tiles outside the map; the Z0–Z6 tile ranges are known in advance. `sw.js` caches tiles cache-first (up to 6,000). `scripts/serve.mjs` sends `immutable` cache headers for `tiles/**` and `no-cache` for code and data. Use the same rules on your real host.

**Zoom:** the map zooms in 0.25 steps from −1 (all of Leonida) to 6 (native, 2 px per metre), and up to 7 with smooth enlargement.

## IGN locations (private use)

All 100%/Platinum locations come from IGN's GTA 6 interactive map (Map Genie data). They are used privately, with permission from IGN according to the site owner. The data is **not** for publishing.

How the data got here:

1. The data was exported from the IGN map page in the browser to `data/ign/ign-markers.json`. That gave 1,797 locations; 1,733 were kept, since safes, drug labs and non-purchasable garages don't count toward 100%.
2. `node scripts/import-ign.mjs` converts IGN's lat/lng to game metres. It fits an affine transform on 34 GTADB landmarks with the same name (median error 7 m, 90% within 18 m).
3. The script writes `data/ign-markers.js` plus `data/ign-migration.js`, which moves "found" progress from the old approximate markers to the IGN markers.

`data/community-markers.js` (the old approximate positions) is only used as a fallback if the IGN file is missing.

**Screenshots:** `data/ign/ign-media.json` holds the IGN/Map Genie location descriptions and screenshots: 1,648 descriptions and 2,427 images across 1,410 markers. `scripts/import-ign.mjs` merges them into each marker as `description` plus `images[]`. Each image has these fields: `url`, `thumbnailUrl`, `imageSource`, `imageAttribution`, `caption`, `verificationStatus` and `spoiler`. The images are loaded from media.mapgenie.io and cached by the browser.

You can add your own screenshots to any marker in the panel, either as a URL or uploaded from your computer:

- Your own images are shown first.
- Uploads are stored only in this browser (IndexedDB): the full image is scaled down to 2560 px, plus a 480 px thumbnail.
- Image details (caption, source and so on) are stored in `localStorage` under `gta6tracker.images.v1`.

If a marker has no images, or an image fails to load, the panel shows "Screenshot not available yet".

**Icon sheet:** `assets/blips/sheet.webp` is Rockstar artwork the site owner supplied for private use. You can switch to the recreated icons under *Settings ▸ Markers*.

## Icons (blips)

**None of the map icons are original Rockstar game assets.** I checked these sources for real GTA VI blip artwork:

| Source | Result |
|---|---|
| negentropy.studio/map-icons | HTTP 410 Gone (removed); not usable |
| gtafieldguide.com/handbook/map-icons | No licence or reuse terms. It says some pins are "the game's own map icons", which would make them Rockstar assets. **I didn't use any files from it**; only its descriptions of the in-game conventions (shape and colour) |
| NoManPlay/gta6-map | Hand-drawn SVG recreations, **MIT**. Reused (marked `NMP` in `js/icons.js`, MIT notice included) |

`js/icons.js` contains:

- 28 glyphs adapted from NoManPlay (MIT).
- My own recreations (marked `OWN`), e.g. flamingo, balaclava, bank, vault, map-index symbols.
- NoManPlay's tag→icon table (MIT), used to give the GTADB landmarks a fitting icon.

Each category in `data/config.js` has `documented: true/false`:

- `true` means the colour/shape convention is described by gtafieldguide. For example: turquoise safehouse/garage, green bank/payday, yellow balaclava for illegal operations, pale green fence, pink Ammu-Nation/mod shop/Pay 'n' Spray, dark WAiNK pin, pink story / dark-pink optional.
- `false` means it's my own interpretation, because I found no description of it.

The Map Index groups (Personal, Story, Robberies, Activities, Exploration, Vehicles, Weapons, Style, Food & Drink) follow the in-game map index.

## Coordinates

All positions are **GTA VI game coordinates in metres**, the same system as gtadb.org. The origin is the centre, x points east, y points **north**, and the range is ±16384.

```json
{ "id": "my-spot", "name": "…", "subcategory": "cocaine-flamingos", "world": { "x": 1409, "y": 2803 } }
```

Older entries with poster coordinates (`"coords": {"x": 0..1, "y": 0..1}`) are still accepted. They are converted through `GTA_CONFIG.map.poster.world`, which I calibrated with `tools/calibrate.html` by matching land shapes between the poster and the tiles (F1 = 92.7%, 10.5 m per poster pixel). The **Poster** layer in the top-right corner uses the same calibration, so both layers line up.

The cursor readout in the bottom-right corner shows X/Y in metres. Markers you place in ⚡ Quick map mode are saved in metres.

## Tests

```
npm test
```

Runs the tests in `tests/` with Node's built-in test runner (no packages to install): backup merging and the backup file, the route planner, the 100% weighting, profiles, the QR encoder, data health (counts against the game's totals), safe codes, error messages and the version number.

## Data

| File | Contents |
|---|---|
| `data/config.js` | Map layers and categories (following the in-game 100% structure) |
| `data/completion.js` | The 35 requirements for 100%, with targets and weights. Re-checked on 3 Dec 2026: GTABites, ConquestCapped, NerdSnack, TimeSaver and games.gg agree on every target; weights from GTABites |
| `data/trophies.js` | All 55 trophies (Leonipedia and KeenGamer), linked to progress |
| `data/guide-markers.js` | Hand-kept places IGN has not mapped: the 8 missing magazine titles and the 7 book swaps (gta6guides.cc). In a named shop at that shop's position, otherwise marked *≈ Near …* or *Area only* with the exact spot in the hint |
| `data/community-markers.js` | 125 flamingos, banks, payday loans, Smash 'n' Grabs, vaults and Kenton wrecks: **approximate (area-level)** positions with hints and sources |
| `data/areas.js` | Area anchors on the poster (used for the approximate markers) |
| `data/gtadb-landmarks.json` | 5,134 GTADB landmarks with exact coordinates (CC BY 4.0), shown under *Landmarks (GTADB)*. Off by default and searchable |
| `data/markers.js` | Your own verified dataset |

Approximate markers have a dashed border. In ⚡ Quick map mode you can drag one to the exact spot; your corrected copy replaces the approximate one and keeps your progress.
