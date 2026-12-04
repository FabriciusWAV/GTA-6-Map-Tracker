/* ==========================================================================
   MISSIONS – checklists for the Story (50 %) and Optional Missions (6 %)
   requirements. Ticking a mission uses the same progress store as the map
   (ids "ms-…" / "mo-…"), so it is backed up and synced like everything else.

   Story: 91 missions, 5 chapters (22/11/26/25/7). Names, order and counts agree
   between GTABites and KeenGamer; playable-character tags from KeenGamer/PowerPyx.
   Optional: compiled from gta6walk.com + KeenGamer. LESS CERTAIN – sources disagree
   on the total and on which missions count; the in-game percentage is what counts.
   char: J = Jason, L = Lucia, B = both/either, '' = not stated
   ========================================================================== */
(function () {
  function slug(s) { return String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function list(prefix, rows) {
    return rows.map(function (r) { var o = { id: prefix + slug(r[0]), name: r[0], char: r[1] || '' }; if (r[2]) o.chapter = r[2]; if (r[3]) o.missable = r[3]; return o; });
  }

  var story = [
    { chapter: 1, title: 'Just Like Paradise', missions: list('ms-', [
      ['Prologue', 'L'], ['Gone Fishing'], ['Gear Up'], ['Just a Scratch'], ['Lab Fees'], ['Unwanted Attention'], ['Pipework'],
      ['Hey Arnold!'], ['Island Dreams'], ['Feng Shui'], ['Coming Home'], ['Buck Me'], ['Clean Up After Donnie'], ['Down to Earth'],
      ['Clear Skies'], ['Day Release'], ['Swamped'], ['Don Gone'], ['Recalibration'], ['Tourist Trap'], ['Home Sweet Home'], ['Discharge Time']]) },
    { chapter: 2, title: 'Paradise Lost', missions: list('ms-', [
      ["What's in the Bag?"], ['Ambulance Chaser', 'L'], ['Just Moved In'], ["Girls' Trip"], ['Moses'], ['Daily Driver'], ['Slam Dunk'],
      ['Breakfast Run'], ['Coffee Break'], ['Afternoon Delight'], ['Checking Out']]) },
    { chapter: 3, title: 'Tits Ass Drug Money', missions: list('ms-', [
      ['Welcome to Vice City'], ["Dealer's Choice", 'J'], ['Meet the Heders'], ['Dubious Provenance'], ['Mami Knows Best', 'L'],
      ['South Leonida Real Estate', 'L'], ['Tyrone', 'J'], ['Here, Kitty Kitty', 'J'], ['Car Service', 'L'], ['Top Billing'], ['Boobie Time', 'J'],
      ['First Impressions'], ['Caught Slipping'], ['Crosstown Traffic', 'B'], ['Credit Check'], ['Steal the Zorrusso for Randy'],
      ['Sinfrontera National Bank'], ['Security Expert'], ['Ride or Die', 'J'], ['Company Property'], ['The Missing Link', 'L'], ['Safe Word'],
      ['Cooties'], ['Bricked Up'], ['Hidden Charges'], ['The Cartel Heist']]) },
    { chapter: 4, title: 'Vice City, Baby', missions: list('ms-', [
      ['Ocean Beach'], ['Another Life'], ['Company Cars'], ['Lawyer Up'], ['Party Hard'], ['Heavy Lifting'], ['Photo/Shoot'], ['Making Gainz', 'L'],
      ['Watch It', 'J'], ['Cash Injections', 'L'], ['Amateur Hour', 'L'], ['Dirty Work'], ['Too Much Baggage', 'J'], ['Adventures in Babysitting', 'J'],
      ['Fresh Evidence', 'J'], ['Power Play', 'L'], ["Child's Play"], ['Headliners'], ['Close Surveillance', 'J'], ['Delivery Method', 'J'],
      ['Team Building', 'L'], ['Fully Catered'], ['VCIA Takedown'], ['Sunset'], ['Starting from Zero']]) },
    { chapter: 5, title: 'Top of the World, Ma', missions: list('ms-', [
      ['Bird in the Hand'], ['Taking Liberties'], ['VC Baby'], ['Doggie Bag'], ['Operation Savage Glory'], ['Protective Custody'], ['The End of the Road']]) }
  ];

  var optional = [
    { group: 'Chapter 1 errands', missions: list('mo-', [
      ["Get Shirley's Rum", '', 1, 'Before Tourist Trap'], ['Steal the Scooter', '', 1, 'Before Tourist Trap'], ['Catch a Bigger Fish', 'J', 1],
      ["Repair Jason's House", '', 1], ['Pick Up Groceries', '', 1], ['Buy Flowers', '', 1], ['Buy Lucia a Necklace', '', 1], ['Get The Chop', '', 1],
      ["Get Lucia's Clothes", '', 1], ['Meditate with Lucia', '', 1, 'After Down to Earth, before the chapter ends'], ['Find the Lost Drugs', '', 1],
      ['Clock Out', '', 1], ['Ring the Bell!', '', 1, 'Before Swamped'], ["Donnie's Lost Drugs", '', 1]]) },
    { group: 'Kirk – Skunk Ape', strand: true, missions: list('mo-', [
      ['Search for the Skunk Ape', 'B', 1], ['Search for Tree Effigies', 'B', 1], ['Help Kirk Find Mr. Mangrove', 'L', 2]]) },
    { group: 'Dodos Rising', missions: list('mo-', [['Bring Out the Chimp', 'B', 1], ['Sisters of the Sea', 'B', 1], ['Twin Flames', 'L', 1], ['Dodo, Rise!', 'L', 1]]) },
    { group: 'Kyle McKittrick – Farm', strand: true, missions: list('mo-', [['Check Out McKittrick Farm', 'B', 2], ['Collect Chemicals for Kyle', 'B', 2], ['Buddy?', 'B', 3]]) },
    { group: 'Moses – Vehicles', missions: list('mo-', [['Steal Vehicles for Moses', 'B', 2], ["Collect Moses' Gift", 'B', 2]]) },
    { group: 'Bret Vogel – Hunting', missions: list('mo-', [['Veteran Hunted', 'J', 2]]) },
    { group: 'Billy – Thrillbillies', missions: list('mo-', [['Thrillbillies', 'B', 2], ['Twist Wrist, Smash, Grab', 'B', 2], ['Mall Rats', 'B', 3], ['The Impaler', 'B', 3], ['Hometown Heroes', 'B', 3]]) },
    { group: 'Missing Persons – Port Gellhorn', strand: true, missions: list('mo-', [["Gellhorn's Missing Tourists", 'B', 2], ['Return to the Trophy Room', '', 2]]) },
    { group: 'Alien Dreams', missions: list('mo-', [['Alien Dreams – UFO Questline', '', 2]]) },
    { group: 'Chapter 2–4 jobs', missions: list('mo-', [["Wyman's Classic Car Collection", '', 2], ['Pick Up a Gun', '', 2], ['Impounded Vehicle', '', 2],
      ['Get Your Wheels', '', 3], ["It's a Date!", '', 4], ['Bad Driver! (Find Felipe)', '', 4, 'Before its optional marker expires'], ["Collect Felipe's Gift", '', 4]]) },
    { group: 'Yago – Street Racing', strand: true, missions: list('mo-', [['Join a Street Race', 'B', 3], ['Bumper to Bumper', 'J', 3],
      ['Race Against Yago', 'J', 3, 'Time-sensitive (hourglass) – do it as soon as it appears'], ['Brother to Brother', 'J', 3]]) },
    { group: 'Andy – Cellerica', missions: list('mo-', [['Climbing the Cellerichain', 'L', 3], ['Pay the Cellerica Fee', 'L', 3], ['Peach!', 'L', 3],
      ['Read the Label', 'L', 3], ['Puff Puff Pass', 'L', 3]]) },
    { group: 'Yasmani – Robbery jobs', missions: list('mo-', [["Yasmani's ATM Jobs", '', 3], ["Yasmani's Payday Loans Jobs", '', 3], ['Tail the Security Van', '', 3]]) },
    { group: 'Randy', missions: list('mo-', [["Randy's Wish List", '', 3], ['Delivery Day', '', 3]]) },
    { group: 'Tyrone – Kitty Litter', missions: list('mo-', [['Take Out Kitty Litter', '', 3], ['Spin On This', 'J', 3]]) },
    { group: 'The Unknown Stuntman', missions: list('mo-', [['The Unknown Stuntman', '', 3]]) },
    { group: 'Eddie Acosta', missions: list('mo-', [["Attend Eddie Acosta's Party", 'B', 4]]) },
    { group: 'Pilot Pete – The Last Mile', strand: true, missions: list('mo-', [['The Last Mile: Passing the Torch', 'J', 4], ['The Last Mile: Backseat Pilot', 'J', 4],
      ["Pete's Deliveries: Southpoint Airfield", 'J', 4], ["Pete's Deliveries: Avery Allen & Co.", 'J', 4], ['Deliver Packages', 'J', 4]]) },
    { group: 'Shayna', missions: list('mo-', [['This Is a Free Call From…', 'L', 4, 'Time-sensitive – do it as soon as it appears']]) },
    { group: 'Hidden – Dr. Merle', strand: true, missions: list('mo-', [['The Final Flush', 'B']]) },
    { group: 'Hidden – Freddie', strand: true, missions: list('mo-', [["Retest Freddie's Defenses", 'B']]) }
  ];

  window.GTA_MISSIONS = {
    sources: [
      { label: 'GTABites – mission list', url: 'https://www.gtabites.com/missions' },
      { label: 'KeenGamer – story walkthrough', url: 'https://www.keengamer.com/articles/guides/gta-6-walkthrough-all-chapters-and-story-missions-in-order/' },
      { label: 'gta6walk – side missions', url: 'https://www.gta6walk.com/side-missions/' },
      { label: 'KeenGamer – side missions', url: 'https://www.keengamer.com/articles/guides/gta-6-all-side-missions-and-questlines-walkthrough/' }
    ],
    story: story, optional: optional,
    ids: function (which, chapter) {
      var groups = which === 'story' ? story : optional, out = [];
      groups.forEach(function (g) { if (chapter == null || g.chapter === chapter) g.missions.forEach(function (m) { out.push(m.id); }); });
      return out;
    },
    find: function (name) {
      var r = null; story.concat(optional).forEach(function (g) { g.missions.forEach(function (m) { if (m.name === name) r = m.id; }); }); return r;
    }
  };
})();
