/* ==========================================================================
   COMMUNITY LOCATION DATA (approximate positions)
   --------------------------------------------------------------------------
   Built from public guides that NAME the area + describe the spot in text.
   Positions are placed at the named area on the Leonida map, so they are
   AREA-LEVEL ONLY (flag approx:true). The hint tells you the exact spot.
   When you find one in-game, drag it to the exact spot in Quick map mode:
   your corrected copy overrides this entry and keeps your progress.

   Sources:
   - Cocaine Flamingos: numbering + areas from PowerPyx (Dec 1, 2026),
     cross-checked with GTA6BUGS and Duuro Plays. Hints are paraphrased.
     #58–#125 hints are lower confidence (see note on each).
   - Robberies / Vaults / Kenton shipwrecks: names + regions from IGN's
     GTA 6 100 Percent Guide (Nov 25, 2026).
   ========================================================================== */
(function () {
  /* superseded by the IGN import (data/ign-markers.js) when present */
  if (window.GTA_IGN_MARKERS && window.GTA_IGN_MARKERS.length) { window.GTA_MARKERS = (window.GTA_MARKERS || []).concat(window.GTA_IGN_MARKERS); return; }
  var SRC_FL = { label: 'PowerPyx – All Cocaine Flamingo Locations', url: 'https://www.powerpyx.com/gta-6-all-cocaine-flamingo-locations/' };
  var SRC_IGN = { label: 'IGN – GTA 6 100 Percent Guide', url: 'https://www.ign.com/wikis/gta-6/GTA_6_100_Percent_Guide' };
  var out = [];

  /* Place a list of [area, name, hint] entries, spreading entries that share an area. */
  function place(list, sub, prefix, source, extraHint) {
    var per = {}, seen = {};
    list.forEach(function (e) { per[e[0]] = (per[e[0]] || 0) + 1; });
    list.forEach(function (e, idx) {
      var area = e[0], i = seen[area] = (seen[area] == null ? 0 : seen[area] + 1);
      var hints = [e[2]];
      if (extraHint) hints.push(extraHint(idx));
      out.push({
        id: prefix + (e[3] || String(idx + 1).padStart(3, '0')),
        name: e[1], subcategory: sub,
        coords: window.GTA_AREA(area, i, per[area]),
        location: area,
        description: 'Approximate position (area only). Use the hint to find the exact spot.',
        hints: hints.filter(Boolean),
        verification: 'community', approx: true, source: source
      });
    });
  }

  /* ---------------- Cocaine Flamingos (125) ---------------- */
  var F = [
    ['Riquezas Keys', 'Indoors on the big island west of Mile Zero, by the round radar dome'],
    ['Permit Keys', 'Next to a small shack near a beach-party photo spot'],
    ['Mile Zero Air Station', 'Small shack southwest of the base, near the broken bridge'],
    ['Mile Zero Air Station', 'On the beach just south of the shack'],
    ['Abismo Key', 'By the shore road, mixed in with plastic flamingos (SE coast near the bridge)'],
    ['Key Lento', 'Animal-decorated house south of Wonder Whale'],
    ['Key Lento', 'Rocky shore northwest of Wonder Whale'],
    ['Key Lento', 'Front yard with a birdbath, west of Nifty Threads'],
    ['Key Lento', 'In front of the house directly south of Key Lento Kahuna'],
    ['Key Lento', 'Lying by the road east of the Rusty Anchor'],
    ['Corsair Key', 'South tip, in the swamp where real flamingos wade'],
    ['Cottonmouth Lake', 'Southwest of the lake, west of the burned-out buildings'],
    ['Grassrivers', 'Northern Gullet Marsh – lying in the water'],
    ['Grassrivers', 'Northern Gullet Marsh – standing inside a box'],
    ['Watson Bay', "Motel's southwest corner among the trash (east edge of town)"],
    ['Watson Bay', 'Pit behind a boarded-up house, southeast of the gas station'],
    ['Watson Bay', 'Small deck between two buildings by the water, west of the spray shop'],
    ['Watson Bay', 'North of the mini-mart, in front of a house with balcony flags'],
    ['Watson Bay', 'Eastern corner of a shabby house on the north side'],
    ['Watson Bay', 'Deck of a small white house on the north side'],
    ['Big Pine', 'Cave between two ponds at the Big Pine race start'],
    ['Capri', 'Halloween house front yard, north of the classic-mod shop (south of Tortoise Lake)'],
    ['Capri', 'Hotel lawn southwest of the beauty salon'],
    ['Capri', 'Front yard west of the coffee shop'],
    ['Capri', 'Row of closed shops west of the gas station'],
    ['Capri', 'Under the northeast corner of a bridge'],
    ['Capri', 'West side of the colourfully painted house'],
    ['Belpoint', 'Dock at the southeast tip'],
    ['Belpoint', 'In front of the big white house'],
    ['Belpoint', 'Corner of the small white house'],
    ['Belpoint', 'On top of the lighthouse'],
    ['Belpoint', 'Bay northwest of the houses, next to a tipped-over boat'],
    ['Belpoint', 'West beach next to the burning pile'],
    ['Belpoint', 'Inside an open container on the west beach'],
    ['Belpoint', 'On the yellow container half in the water'],
    ['Belpoint', 'North-end dock near the house standing in the water'],
    ['Belpoint', 'North-end dock near the house in the water (second one)'],
    ['South Vice-Dale', 'Gator swamp west of the power station, north tip near two islets'],
    ['Hamlet', 'West of the police department, in front of a green house'],
    ['Hamlet', 'Southeast corner of an L-shaped house in a group of three'],
    ['Hamlet', 'Empty trash-filled yard at the BMX race start'],
    ['Bluegrass', 'Shipping container near white gazebos, west of the gun shop'],
    ['Peacock Bay', 'Stone church yard north of Peacock Estates, among plastic flamingos by a pond'],
    ['Southside', 'House front northwest of the pawn shop'],
    ['Southside', 'Empty corner lot with trash, north of the soul-food restaurant'],
    ['Southside', 'House front north of the community-center robbery spot'],
    ['Peacock Bay', 'House across from the Colossus landmark, southeast of Los Bollos'],
    ['Catalan Key', 'Aquarium area, north side of the long flamingo pond by a green cart'],
    ['Catalan Key', 'Aquarium area, north side of the flamingo pond (second one)'],
    ['Gloriana Key', 'Beach in the bay south of the water treatment plant'],
    ['Tequesta', 'On a rock water feature in front of a square building, east of Fleeca'],
    ['Salton', 'In front of the yellow house west of Marbles'],
    ['Salton', 'Inside the angular riverside building – break open the back garage door'],
    ['West Vice-Dale', 'Corner of the green restroom building west of 247'],
    ['West Vice-Dale', 'Northeast corner of a construction site'],
    ['Little Cuba', 'Beige house front yard, southwest of the souvenir shop'],
    ['Downtown', 'East side of the orange tents, south of the drone shop'],
    ['Balsero', 'By the electrical box on the south fence near a food counter'],
    ['Balsero', 'Stall path next to another flamingo, west of Crown Jewels'],
    ['Balsero', 'Hallway shelf toward the outer wall, west of Crown Jewels'],
    ['Balsero', 'By a concrete barrier south of a bar'],
    ['Rockridge', 'River edge west of a salon'],
    ['Rockridge', 'Back hallway of a pawn shop'],
    ['Bayside', '5th floor of the Sumerian Hotel, south of a giant chessboard'],
    ['Crosstown', 'Empty lot behind a tattoo shop'],
    ['Crosstown', 'Corner lot with a For Sale sign, southeast of Jack of Hearts'],
    ['La Perle', "Front yard southeast of Aunt Zola's"],
    ['La Perle', "Ground level inside the C-shaped building northwest of Tyrone's apartment"],
    ['Balsero', 'Wooden walkway under the bridge west of Drip Drops'],
    ['La Perle', "North wall of a warehouse yard, northeast of Zak's Liquor"],
    ['Decor District', 'Grassy rooftop southwest of Nola – stairs east of the store'],
    ['Ocean Beach', 'Corner of a thin apartment building east of LTD Gas'],
    ['Ocean Beach', 'Balcony via the east-side stairs, west of Callus'],
    ['Ocean Beach', 'House front backing the park, south of WHS'],
    ['Rialto Islands', 'Rocks at the south end of Vespucci Island, construction area'],
    ['Washington Beach', "Behind a bush in front of a long building, southeast of Pay'n'Spray"],
    ['Buckskin Swamp', 'Wrecked campsite northeast of the cafe-bar'],
    ['Buckskin Swamp', 'By a destroyed tree among other flamingos'],
    ['Draper Island', 'Under a tipped fridge on the small garbage-dump island SW of Draper Island'],
    ['Port Gellhorn', 'Pink house northwest of Dirt Merchants'],
    ['Port Gellhorn', "Corner of a green house north of Moses' shop"],
    ['Port Gellhorn', 'Avery Inn office front, northeast of the cabaret'],
    ['Port Gellhorn', "Purple trailer west of Dunk's Trailer"],
    ['Port Gellhorn', 'Pool across from the balloon house (westernmost houses)'],
    ['Port Gellhorn', 'Small white shack by the train bridge, east of La Cascara Motel'],
    ['Port Gellhorn', 'Middle long building at the drive-in lot, north of Cash Flow'],
    ['Port Gellhorn', 'Blue house yard southwest of Wasteland Off-Road'],
    ['Port Gellhorn', 'Roof of a yellow house next to a couch, north of Wasteland Off-Road'],
    ['Manifest Canyon', 'Muddy mid-river spot at the NE tip of Port Gellhorn, near the Manifest Canyon border'],
    ['Ambrosia', 'West edge of a slab under the bridge past the train yard'],
    ['Ambrosia', 'Blue house corner east of Top Fun Drones'],
    ['Ambrosia', 'Flag-covered building west of The Thirsty Wolf'],
    ['Ambrosia', 'House next to the "Buddy Krever" flag house, southeast of the barber'],
    ['Ambrosia', "Front yard across from the arch-roof building, south of Biff's Gun Supply"],
    ['Ambrosia', "Green townhouse on the curved road, southwest of Biff's"],
    ['Belville', 'Back yard next to a pink flamingo, south of a bank'],
    ['Belville', 'Large house front lawn, north of an electronics store'],
    ['Waning Sands', 'Muddy river spot south of the neighbourhood'],
    ['Waning Sands', 'Backyard of the house southwest of the covered-pool pond'],
    ['Waning Sands', 'Same backyard as the previous one (second flamingo)'],
    ['Waning Sands', 'Top-right row of rectangular houses, southeast of Alpha Sports'],
    ['Waning Sands', 'Inside the back wall of a garage that also has a collectible card'],
    ['Waning Sands', 'Pink flower bushes behind the same pink house'],
    ['North Leonard County', 'Small round lake island next to an overturned boat'],
    ['Richard Barebone State Park', 'Rock just north of the shipwreck on the east shore'],
    ['Richard Barebone State Park', 'On the ground inside the shipwreck'],
    ['Little Hardin Island', 'Rocky hole south of the lighthouse'],
    ['Little Hardin Island', 'Rocky hole just north of the previous one'],
    ['Mount Kalaga National Park', 'NE corner of a cave – swim in from the south side of the bridge'],
    ['Grayson', 'Front yard northeast of the motorcycle workshop'],
    ['Moreau', 'Rock in the junk area northeast of the 247 gas station'],
    ['Moreau', 'By a fire pit across the train cars from the previous one'],
    ['Moreau', 'Shore east of the ranger station'],
    ['Saint Attaway Islands', 'Just inside the cave on the west side of the southern island'],
    ['Saint Attaway Islands', 'Deeper inside the same cave'],
    ['Bonanza', 'Rocks near other flamingos, across from the robbery pier'],
    ['Bonanza', 'West tip of a small island to the south'],
    ['Featherstone Islands', 'By the long metal arm on the east side of the wreck (Meerwunder)'],
    ['Featherstone Islands', 'On top of a container at the wreck'],
    ['Featherstone Islands', 'Between two containers, partly in the water'],
    ['Featherstone Islands', 'Beach west of the containers'],
    ['Featherstone Islands', 'Beach west of the containers (second one)'],
    ['Featherstone Islands', 'Beach with many flamingos northwest of the wreck'],
    ['Featherstone Islands', 'Ground in the bay north of the previous beach'],
    ['Featherstone Islands', 'Standing in the water at the NE tip of the large island']
  ];
  place(F.map(function (e, i) {
    var n = String(i + 1).padStart(3, '0');
    return [e[0], 'Cocaine Flamingo #' + n, e[1], n];
  }), 'cocaine-flamingos', 'cf-', SRC_FL, function (i) {
    return i >= 57 ? 'Note: hint from a summarised source – double-check with the guide.' : 'Only black-and-white beak flamingos count. Shoot the body.';
  });

  /* ---------------- Robberies (IGN names + regions) ---------------- */
  place([
    ['Washington Beach', 'Washington Beach Fleeca Bank', '$10k–30k take'],
    ['Ocean Beach', 'Ocean Beach Lombank', '$15k–45k take'],
    ['Ocean Beach', 'Ocean Beach Fleeca Bank', '$5k–15k take'],
    ['Ocean Beach', 'Ocean Beach Shorefront Bank', '$5k–15k take'],
    ['Bayside', 'Bayside Lombank', '$15k–45k take'],
    ['Rockridge', 'Rockridge Shorefront Bank', '$5k–20k take'],
    ['Downtown', 'Downtown Shorefront Bank', '$5k–15k take'],
    ['Peacock Bay', 'Peacock Bay Fleeca Bank', '$5k–20k take'],
    ['Peacock Bay', 'Peacock Bay Lombank', '$5k–20k take'],
    ['Key Lento', 'Key Lento Fleeca Bank', '$5k–20k take']
  ], 'bank-jobs', 'bank-', SRC_IGN, function () { return 'Unlocks in Chapter 3. One cash drawer + one safe.'; });

  place([
    ['La Perle', 'La Perle Quick Buck', '$5k–15k'],
    ['Rockridge', 'Rockridge Payday Loans Store', '$5k–15k'],
    ['Little Cuba', 'Little Cuba Payday Loans Store', '$15k–25k'],
    ['Southside', 'Southside Payday Loans Store', '$5k–15k'],
    ['South Vice-Dale', 'Payline Loans 247', '$5k–15k'],
    ['Hamlet', 'Hamlet Quick Buck', '$5k–15k'],
    ['Port Gellhorn', 'Cash Flow', '$2k–10k']
  ], 'payday-loans', 'payday-', SRC_IGN, function () { return 'Break into the ATM. Marked bills – unlocks in Chapter 3.'; });

  place([
    ['Washington Beach', "Marshal's", 'High-end jewelry'],
    ['Ocean Beach', 'Ayoka Jewelers', 'High-end jewelry'],
    ['Ocean Beach', 'Casa de Empeño', 'Pawn shop'],
    ['Ocean Beach', 'Rococo Rich', 'Low-end jewelry'],
    ['Ocean Beach', 'Legendary Custom Jewelry', 'High-end jewelry'],
    ['Decor District', 'Covgari', 'High-end jewelry'],
    ['Decor District', 'Roval Jewelry', 'High-end jewelry'],
    ['Decor District', 'Blanc & Giroux', 'High-end jewelry'],
    ['La Perle', 'Pawn Stash', 'Pawn shop'],
    ['Crosstown', 'Vice City Pawn', 'Pawn shop'],
    ['Crosstown', 'Down Town Pawn', 'Pawn shop'],
    ['Rockridge', 'White Sand Jewelry Pawn', 'Pawn shop'],
    ['Rockridge', 'Dorado Pawn Shop', 'Pawn shop'],
    ['Little Cuba', 'Fast Cash', 'Pawn shop'],
    ['Downtown', 'Peacock', 'Low-end jewelry'],
    ['Downtown', 'All That Glitters', 'Low-end jewelry'],
    ['Downtown', 'Richardson Jewelry & Diamonds', 'Low-end jewelry'],
    ['Downtown', 'Icegem Diamonds & Watches', 'Low-end jewelry'],
    ['Salton', 'Pawn City', 'Pawn shop'],
    ['Tequesta', 'Plush', 'Low-end jewelry'],
    ['Peacock Bay', 'Donovan Banks & Co', 'Low-end jewelry'],
    ['Southside', "Ernesto's Pawn", 'Pawn shop'],
    ['Southside', 'Joyeria Empeños', 'Pawn shop'],
    ['Hamlet', 'Hamlet Pawn', 'Pawn shop'],
    ['Key Lento', "The Siren's Chest", 'Low-end jewelry'],
    ['Balsero', 'The Jewelry Place', 'Low-end jewelry'],
    ['Balsero', 'Crown Jewels', 'Low-end jewelry'],
    ['Port Gellhorn', 'Avery Pawn', 'Pawn shop'],
    ['Port Gellhorn', "Buck's Jewelry & Pawn", 'Pawn shop']
  ], 'smash-n-grabs', 'sng-', SRC_IGN, function () { return 'Smash the cases – jewelry counts toward Jewelry Fenced.'; });

  place([
    ['Ocean Beach', 'Ocean Beach Shorefront Big Bank', '$95k–140k'],
    ['Ocean Beach', 'Ocean Beach Lombank Big Bank 1', '$75k–135k'],
    ['Ocean Beach', 'Ocean Beach Fleeca Big Bank', '$75k–135k'],
    ['Ocean Beach', 'Ocean Beach Lombank Big Bank 2', '$135k–205k'],
    ['Downtown', 'Downtown Fleeca Big Bank', '$100k–150k'],
    ['Downtown', 'Downtown Lombank Big Bank', '$135k–205k'],
    ['Tequesta', 'Tequesta Fleeca Big Bank', '$65k–110k'],
    ['VCIA', 'VCIA Fleeca Bank', '$100k–150k']
  ], 'vaults', 'vault-', SRC_IGN, function () { return 'Cash drawer + safe + vault. Needs the vault optional mission first.'; });

  /* ---------------- Kenton shipwrecks (all off Key Lento) ---------------- */
  place([
    ['Key Lento Waters', 'Urca de Cinco Torres', 'West of the second-lowest Key Lento sandbar'],
    ['Key Lento Waters', 'Urca de Santa Sierra', "Leonida Straits, east of Key Lento's southern sandbar"],
    ['Key Lento Waters', 'Nuestra Señora Lujuriosa', 'Southeast of Key Lento, between the two sandbars'],
    ['Key Lento Waters', 'Nuestra Señora de la Noche', 'Off Key Lento (exact spot not given by IGN)'],
    ['Key Lento Waters', 'Nuestra Señora de la Ética Laxa', 'Off the coast of Key Lento – gold relics'],
  ], 'kenton-shipwrecks', 'kenton-', SRC_IGN, function () { return 'Loot every treasure in the wreck (metal detector helps).'; });

  /* Move flamingos next to the GTADB landmark their hint names (data/flamingo-snaps.js,
     generated by scripts/snap-flamingos.mjs). Still approximate, but ~50 m instead of area-level. */
  var SN = window.GTA_FLAMINGO_SNAPS || {};
  out.forEach(function (m) {
    var s = SN[m.id]; if (!s) return;
    delete m.coords; m.world = { x: s.x, y: s.y }; m.near = s.anchor;
    m.description = 'Placed ' + (s.dir ? s.dir + ' of ' : 'next to ') + s.anchor + ' (GTADB landmark, CC BY 4.0) – within about 50 m. Use the hint for the exact spot.';
  });
  window.GTA_MARKERS = (window.GTA_MARKERS || []).concat(out);
})();
