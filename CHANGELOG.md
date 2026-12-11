# Changelog

## Unreleased

- Phones: the marker panel is a real bottom sheet – drag it up for everything, down to make it small or close it; tap the handle to switch.
- Phones: keyboard hints (F, /) are hidden on touch screens.
- Place names on the map: the big regions when zoomed out, the neighbourhoods as you zoom in, none up close.
- Mac and iPhone use Apple's own system font.
- Calmer map when zoomed out: clusters are small quiet dots; numbers, rings and ticks come back as you zoom in.
- Map index: types are chips instead of rows. Click to show or hide; right-click (or long-press) to find one on the map.
- Fewer lines everywhere: cards, buttons and fields are separated by tone and space instead of borders.
- Map search: ↑ ↓ move through the results, Enter opens one, Esc goes back to the search box.
- Marker panel: no screenshot is now one slim row instead of a big empty frame, so Found, the description and your note sit higher.
- Screen readers: map markers and clusters say what they are ("Brian's Lockup – Fences & Contacts, done", "12 Stunts, 3 done").
- One name everywhere: the header says VI Map Tracker (was Leonida Map); new share picture.
- Sign-in: "Show" lets you see the password you type.
- Your account: Change e-mail (confirm from both the old and the new inbox).
- Marker descriptions keep their paragraphs, lists and italics (about a third of them ran together on one line).
- Ctrl + S (Cmd + S) saves to your account at once instead of opening the browser's "Save page".
- The OBS overlay asks less often when nothing changes (2.5 s → 6 s after a quiet minute, 15 s while the tracker is closed).
- A friendly "off the map" page for old or mistyped links.
- Server: size limits on saves and the overlay, so one account cannot fill the database.
- Several tabs open: they share one sign-in safely (only one renews it at a time), and signing out in one tab signs out the others.
- Your 100% shows in the browser tab title.
- Escape closes the welcome card.
- Install app: in the ⋯ menu on Chrome, Edge and Android (on iPhone it shows how: Share ▸ Add to Home Screen).
- Offline: keep going – changes are kept and saved the moment you are back online.
- Phones: "Copy link" on a marker opens the share sheet.
- Lighter saves: each save asks only when the account last changed and reads the whole save only if another device saved in between.
- "Reduce motion" in your system settings: the map jumps instead of flying, no animations.
- Faster first contact with the account (preconnect).

## 1.1.0 – 2026-12-11

The website version: open it anywhere, no PC server needed.

### Online
- Runs on GitHub Pages: https://fabriciuswav.github.io/GTA-6-Map-Tracker/
- Sign in with e-mail and password; progress, notes, own markers, settings and pictures are saved to your account a second after every change.
- Try it first without an account – progress stays in that browser, and signing up later keeps it.
- Two devices on one account merge per item: the newest change wins, deletes included, nothing older overwrites it.
- New versions load by themselves (and F5 always gets the newest).
- Welcome card with three steps for new visitors.
- PlayStation trophy sync (beta) and the OBS overlay work from the website, with a private overlay link you can renew.

### Account and privacy
- Forgot password, change password, download my data, delete account.
- Privacy Policy, Terms and an About page; no ads, no tracking, no cookies.
- PlayStation tokens encrypted; at most 100 pictures per account.

### Phones
- No zoom when tapping text fields on iPhone; touch wording; legal pages fit a phone.

### Also
- Collectible Cards: pick the sets you go for. Each set shows the cards left and its route length, shortest first; "Keep the 15 shortest" picks them for you.
- The Play view skips stunt kinds and card sets you have switched off.
- The search bar turns solid when the Map index is scrolled, so the list no longer shows through it.

## 1.0.0 – 2026-12-06

The first finished version. Everything below is in it.

### Map
- Over 1,700 markers: IGN's locations, community sets and a few hand-kept guide markers, all on self-hosted tiles that work offline.
- Search, filters, saved views, "Only what still counts", box marking and shortcuts (Ctrl K for everything).
- Area overview with the percentage per area, plus routes across several types.
- Finished clusters fade to a disc with a check mark.
- Each type has its own word for done: Completed, Robbed, Found …
- Stunts have their own icons and requirement list, and you can show or hide each kind.
- Gang operations show their key valuables and safe codes. Armory safes with no code say "Break open".
- All 34 magazine titles and the 7 book swaps are on the map. A title counts once, whichever copy you read.

### Progress
- 100% checklist, Platinum trophies, "What's missing", session counter and progress chart.
- PlayStation trophy sync, with trophy alerts.
- Profiles with separate progress.
- "Needed" no longer counts the bonus Illegal Goods Store, which is not part of 100%.
- The counts are checked against the community guides, and a data test keeps them honest.

### Play and stream
- Play view for phones, with live sync between devices, a QR code to open it, and install as an app (PWA).
- OBS overlay with the current task.
- Global F9/F10 hotkeys, and a Stream Deck plugin with live keys and ready-made profiles.

### Safety
- Automatic backup to the local server, plus screenshot backup.
- Clear messages when browser storage is full, the backup server goes away or a file is broken.
- The backup file holds everything: progress of every profile, your markers, notes, views and settings. Restoring it gives the same browser back, and older progress-only files still work.
- Backups and backup files carry the app version they were made with.

### Design
- A calm, Apple-clean design: one menu, a settings sheet and a quiet panel.
- The phone layout has been checked page by page.
