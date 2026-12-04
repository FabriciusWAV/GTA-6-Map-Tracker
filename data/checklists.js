/* ==========================================================================
   OTHER 100% CHECKLISTS (non-map requirements)
   From IGN's GTA 6 guide checklists (Dec 2026), used privately with permission.
   Ticking an entry uses the same progress store (ids "cl-…"), so it counts
   toward the matching 100% requirement and is backed up like everything else.
     req     = requirement id in data/completion.js
     counts  = false for entries that do NOT count toward that requirement
   IGN typos/duplicates removed from Challenges: "03. Explosive Combat",
   "olf Rookie", "Waning Snads Run" (kept "Waning Sands Run").
   ========================================================================== */
(function () {
  var IGN = 'https://www.ign.com';
  function slug(s) { return String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function items(prefix, rows, page) {
    return rows.map(function (r) {
      var name = typeof r === 'string' ? r : r[0];
      var o = { id: prefix + slug(name), name: name, url: IGN + '/wikis/gta-6/' + (r[1] || page) + '#' + slug(name) };
      if (r[2] === false) o.counts = false;
      return o;
    });
  }
  var challenges = items('cl-ch-', ['Pool Streak', 'Triple Bank', '8-Ball Break', 'Golf Rookie', 'Golf Pro', 'Double Hole in One', 'Marksman',
    'Pro Marksman', 'Speed Kills', 'Melee Combat', 'Explosive Combat', 'Headshots', 'Drive-Bys', 'Stealth Sniping', 'Incendiary',
    'Revolver Headshots', 'Long-Range Sniping', 'High Explosive', 'Mugging', 'Stick Ups', 'Car Jacking', 'Mugging Spree', 'Cop Car Theft',
    'Cop Weapon Theft', 'Stick Up Spree', 'Cop Tow', 'Carjacking Spree', 'Carjacking Pro', 'Skyscrapers', 'Encyclopedia',
    'Underwater Discoveries', 'Rail Tour', 'Underwater Treasures', 'Black Hole Wrecks', 'Road Trip', 'Helipad Flyovers', 'Gym Member',
    'Foot Travel', 'Pro Cyclist', 'Pro Swimmer', 'Balanced Workout', 'Muscle Regime', 'Cardio Regime', 'Waning Sands Run', 'Tequesta Swim',
    'Southwind Cycle', 'Vehicle Modder', 'Grocery Shopper', 'Well Armed', 'Well Groomed', 'Stylishly Armed', 'Well Dressed', 'Custom Ride',
    'Heavily Armed', 'Serious Modder', 'Nest Egg', ['Basketball Rookie', 'Basketball_Hoop_Locations'], ['Basketball Streak', 'Basketball_Hoop_Locations'],
    'Basketball Tour', ['Basketball Pro', 'Basketball_Hoop_Locations'], 'Alligator Kills', 'Big Fish', 'Catch of the Day', 'Zoologist', 'Angler',
    'Hunting Spree', 'Pro Angler', 'Legendary Hunter', 'Vehicle Discovery', 'Wheelie', 'Winning Streak', 'Throttled', 'Drawbridge Jump',
    'Top Speed', 'Train Landing', 'Oceanarium Jump', 'Rally Winner', 'Train Jump'], 'Challenges');

  var weapons = items('cl-wp-', ['AdB FRA', 'Hillinger Heathen', 'Kozlov Hind', 'Hauners H-AT', 'Hillinger Boomer', 'Baton', 'Brass Knuckles',
    'Bushcraft Knife', 'Combat Knife', 'Cursed Knife', 'Diving Knife', "Donnie's Knife", 'EDC Knife', 'Hunting Knife', 'Klose K17 MCD',
    'Schlamm DRX', 'Hawk & Little Morgan', 'Scorpio Akulus', 'Girardi Verro', 'Mason & Keen Longshot', 'Mason & Keen Shortstraw',
    'Shrewsbury Drifter', 'Shrewsbury Hobo', 'Fairview FF-SR', 'BZI Vatra', 'Vom Feuer VF5C', 'Deever Tech DSG', 'Hawk & Little Mediator',
    'Hillinger M306 TMR', 'Duke 556', 'Kozlov KZ-59', 'Vom Feuer VF-G1', 'AdB M350', 'Goodwin LMG 6', 'Duke 1992', 'Fairview Kalinga .50',
    'Girardi ES18', 'Girardi ES9', 'Klose K17', 'Scorpio Nipper .38', 'Duke Mustang .357', 'Hawk & Little .38', 'Wortham WCR1',
    'Fortune & Son Gorse 425', 'Fortune & Son Moreland 850', 'Girardi AZ1200', 'Girardi Super400', 'Goodwin Comshot 12', 'Kozlov KVGA-12',
    'Wortham W-22', 'Fairview FF-50', 'Fortune & Son Laird 350', 'Shrewsbury SMS-01', 'Shrewsbury SM-69', 'AdB PD-90', 'Schlamm DW-9',
    'Vom Feuer VF5', 'Wortham W-10', 'Zhang Wu Type 9', 'Hillinger M306', 'Wortham W-14'], 'Guns');

  var pool = items('cl-pool-', [
    ['Opponent Pool - Rusty Anchor'], ["Opponent Pool - Skeeter's Bar"], ['Opponent Pool - Delights Cabaret Club'], ["Opponent Pool - Jacob's Tavern Bar"],
    ['Opponent Pool - Kowaachobee Cafe'], ['Opponent Pool - The Thirsty Wolf'], ["Opponent Pool - Zotico's"],
    ['Solo Pool - Isla Tropical', null, false], ['Solo Pool - Tiki Touchdown', null, false], ['Solo Pool - Riquezas Keys', null, false],
    ['Solo Pool - The White Clam', null, false], ['Solo Pool - Dalton Island', null, false], ['Solo Pool - Grand Majestic Aparthotel', null, false],
    ['Solo Pool - Sands of Time', null, false], ['Solo Pool - Sumerian Hotel', null, false], ['Solo Pool - Pegassi Residences', null, false],
    ['Solo Pool - Tisha-Wocka Flea Market', null, false]], 'Pool_Locations_and_Opponents');

  var animals = items('cl-an-', ['Snapmatic Buck', 'Snapmatic Golf Course Alligator', 'Snapmatic Wild Boar', 'Snapmatic Swamp Alligator',
    'Snapmatic Black Bear', 'Snapmatic Coyote', 'Snapmatic White Fox', 'Snapmatic Panther', 'Karkinos', 'Gang Panther'], 'All_Snapmatic_Animal_Locations');

  window.GTA_CHECKLISTS = {
    source: { label: "IGN – GTA 6 guide checklists", url: 'https://www.ign.com/wikis/gta-6/GTA_6_100_Percent_Guide' },
    lists: {
      challenges: { title: 'Challenges', req: 'c-challenges', items: challenges, note: '70 of the 80 challenges are needed for 100%. IGN lists 78 so far.' },
      weapons: { title: 'Weapons', req: 'c-weapons', items: weapons, note: '50 discovered weapons are needed for 100%.' },
      pool: { title: 'Pool opponents', req: 'c-pool', items: pool, note: 'Only the 7 opponents count (5 needed). Solo tables are listed for reference.' },
      animals: { title: 'Snapmatic animals', req: 'c-animals', items: animals,
        note: 'IGN\'s list is far from complete (10 of 255 animals) – use the counter for the rest.' }
    }
  };
})();
