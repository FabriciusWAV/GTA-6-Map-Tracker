/* ==========================================================================
   GUIDE MARKERS – hand-kept places IGN's map does not have yet.
   Source: gta6guides.cc – "GTA 6 magazines, books, and comics" (checked 2026-12-06).
   Positions:
     - in a named shop or bar: that place's position from the IGN data
       (Jacob's Tavern agrees with GTADB within 7 m)
     - otherwise next to the named place or street (approx: true) – the hint
       says where exactly. Drag it to the right spot in Quick map mode (Q);
       your corrected copy keeps your progress.
   Each magazine marker's `set` is its title: a title counts once, whichever
   copy you read (data/completion.js, c-magazines).
   ========================================================================== */
(function () {
  var SRC = { label: 'gta6guides.cc – Magazines, Books and Comics', url: 'https://gta6guides.cc/guides/gta-6-magazines-books-and-comics/' };
  function mag(id, name, where, pos, hint, near) {
    var m = { id: 'guide-mag-' + id, name: name, subcategory: 'magazines', set: name, location: where,
      hints: [hint], verification: 'community', source: SRC };
    if (Math.abs(pos.x) > 1 || Math.abs(pos.y) > 1) m.world = pos; else m.coords = pos;     // metres, or 0–1 map position from GTA_AREA
    /* near: [landmark, sentence] – within ~50 m of a named place; 'area': only the area is known */
    if (near) { m.approx = true; if (near !== 'area') { m.near = near[0]; m.description = near[1]; } }
    return m;
  }
  function swap(id, title, where, pos, hint, near) {
    var m = mag('swap-' + id, 'Book Swap: ' + title, where, pos, hint, near);
    m.set = 'Book Swap: ' + title;
    return m;
  }
  var A = window.GTA_AREA;

  window.GTA_MARKERS = (window.GTA_MARKERS || []).concat([
    /* 8 titles IGN has not mapped – 5 in a named shop or bar */
    mag('ratface', 'Ratface', 'Little Cuba', { x: -1047, y: 214 }, "Magazine rack in RON Stop'N'Snack."),
    mag('rx-men', 'RX Men', 'Key Lento', { x: -1998, y: -5338 }, 'Magazine rack in the 247 store.'),
    mag('special-friends-force', 'Special Friends Force', 'Hamlet', { x: -2226, y: -3179 }, 'Magazine rack in the 247 store.'),
    mag('the-johnsons', 'The Johnsons', 'Port Gellhorn', { x: -5277, y: 3586 }, 'Magazine rack in Alpha Convenience Store.'),
    mag('cowboys-prayer', "The Cowboy's Prayer is to Die Young", 'Millport', { x: -1100, y: 6493 }, "On a table inside Jacob's Tavern."),
    /* 3 near a named place */
    mag('lights-camera', 'Lights, Camera, Affirmative Action', 'Stockyard', { x: -265, y: 1930 },
      'On a table in the central office of the building between the Lot6 bar and Stockyard Speedshop Rentals.', ['Stockyard Speedshop', 'Next to Stockyard Speedshop Rentals.']),
    mag('remote-strike', 'Remote Strike', 'Southwind', { x: -6290, y: -6512 },
      "On a table on the lower deck of the building on the dock north-east of Chicky's Tiki Bar.", ["Chicky's Tiki Bar", "On the dock north-east of Chicky's Tiki Bar."]),
    mag('law-and-litigation', 'Law and Litigation in Leonida', 'Hamlet', { x: -2640, y: -3180 },
      "Middle apartment block west of Mariana's Cafeteria (Cicada Ave): break into the left flat on the second floor; on the table just left of the door.",
      ["Mariana's Cafeteria", "In the apartment block west of Mariana's Cafeteria."]),

    /* the 7 book swaps (little street-side book boxes) */
    swap('vespucci', 'Goodnight, Dollface, Goodnight', 'Vespucci Island', A('Rialto Islands'),
      'Lighthouse-shaped box at Neptune Cir and Rialto Causeway.', 'area'),
    swap('southside', 'Thighlander: A Tale of True Scotsmen', 'Southside', { x: -1930, y: -2040 },
      'Red house at SW 3rd Ave and SW 12th Ave.', ['SW 3rd Ave', 'On SW 3rd Ave, Southside – the corner with SW 12th Ave.']),
    swap('watson-bay', "The Wizard's Ruin: Loud Clap of the Night", 'Watson Bay', A('Watson Bay'),
      'White house with a flag at Beaumont Ave and Longship Dr.', 'area'),
    swap('key-lento', 'Killer Prom', 'Key Lento', { x: -1985, y: -5205 },
      'Turtle-shaped box at a blue house on Dolphin Dr.', ['Dolphin Dr', 'On Dolphin Dr, Key Lento – look for the blue house.']),
    swap('capri', 'Badlands Revenge: Ride Like Hell', 'Capri', { x: -6640, y: 52 },
      'Coffin-shaped box at the Halloween House (Fortuna St and Viola St).'),
    swap('ambrosia', 'Humanity vs Space', 'Ambrosia', A('Ambrosia'),
      'Boat-shaped box on Reservoir St, on the Lake Leonida shore.', 'area'),
    swap('waning-sands', 'Outback Gas Junkie', 'Waning Sands', A('Waning Sands'),
      'Mushroom-shaped box on Mamey Cir.', 'area')
  ]);
})();
