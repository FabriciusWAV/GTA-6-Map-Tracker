/* ==========================================================================
   100% COMPLETION REQUIREMENTS
   Targets re-checked on 3 Dec 2026: gtabites.com, conquestcapped.com,
   nerdsnack.com, timesaver.gg and games.gg agree on all 35 lines.
   Weights: gtabites.com (Story 50%, Optional 6%, Gang Ops 3%, other
   Story & Tasks lines 2%, everything else 1% = 100%).
   Nothing on this list is missable: every line can be finished in free roam.

   target  = what the in-game 100% checklist requires
   total   = how many exist (when known)
   weight  = % of the 100% score this category is worth (sums to 100)
   unit    = 'count' | 'money' | 'percent'
   sub     = linked map subcategory: found markers count toward progress
   list    = 'story' | 'optional' (data/missions.js) or a key of data/checklists.js:
             progress from the ticked entries on the 100% Checklist page
   step    = +/- step for the manual counter
   note    = short tip / known disagreement between sources
   Progress = max(found markers in `sub`, your manual counter).
   ========================================================================== */
window.GTA_COMPLETION = {
  source: { label: 'GTABites – 100% Completion (35 requirements)', url: 'https://www.gtabites.com/guides/gta-6-100-percent-completion' },
  groups: [
    {
      id: 'story', name: 'Story and Tasks',
      items: [
        { id: 'c-story', name: 'Story Completion', target: 100, unit: 'percent', weight: 50, list: 'story', step: 5,
          note: 'Prologue + all chapters. 100% progress only visible in-game after the story.' },
        { id: 'c-optional', name: 'Optional Tasks', target: 100, weight: 6, list: 'optional', step: 1,
          note: 'Any 100 optional tasks – well over 100 exist. Ticked missions count; use the counter for the rest.' },
        { id: 'c-illegal-ops', name: 'Gang Operations', target: 39, total: 39, weight: 3, sub: 'illegal-operations' },
        { id: 'c-banks', name: 'Bank Jobs', target: 22, total: 22, weight: 2, sub: 'bank-jobs', also: ['vaults'], note: '14 banks (from Chapter 3) + 8 vaults (from late Chapter 4).' },
        { id: 'c-payday', name: 'Payday Loan Jobs', target: 7, total: 7, weight: 2, sub: 'payday-loans', note: 'Unlocks in Chapter 3.' },
        { id: 'c-smash', name: "Smash 'n' Grabs", target: 34, total: 35, weight: 2, sub: 'smash-n-grabs' },
        { id: 'c-stickups', name: 'Stick Ups', target: 50, total: 91, weight: 2, sub: 'stick-ups' },
        { id: 'c-narcotics', name: 'Narcotics Fenced', target: 100000, unit: 'money', weight: 2, step: 5000,
          note: 'Sell drugs from Illegal Operations / flamingos at a fence.' },
        { id: 'c-jewelry', name: 'Jewelry Fenced', target: 100000, unit: 'money', weight: 2, step: 5000 },
        { id: 'c-marked', name: 'Marked Bills Fenced', target: 250000, unit: 'money', weight: 2, step: 5000 },
        { id: 'c-vaults', name: 'Vaults Hit', target: 8, total: 8, weight: 2, sub: 'vaults' },
        { id: 'c-vehicles-fenced', name: 'Vehicles Fenced', target: 200000, unit: 'money', weight: 2, step: 5000 }
      ]
    },
    {
      id: 'exploration', name: 'Exploration and Activities',
      items: [
        { id: 'c-kenton', name: 'Kenton Sets', target: 5, total: 7, weight: 1, sub: 'kenton-shipwrecks',
          note: 'Every found Kenton marker counts as one set – use the counter if that differs from the game.' },
        { id: 'c-cards', name: 'Collectible Card Sets', target: 15, total: 18, weight: 1, setsOf: 'collectible-cards', note: '480 cards in 18 sets. A set counts when every card in it is found on the map.' },
        { id: 'c-waink', name: 'WAiNK Locations Scanned', target: 100, total: 108, weight: 1, sub: 'waink-locations',
          note: '108 to scan: 31 landmarks, 35 curiosities, 23 sculptures, 4 Peewees billboards, 15 No Flusher tags – any 100.' },
        { id: 'c-underwater', name: 'Underwater Discoveries', target: 33, total: 33, weight: 1, sub: 'underwater-discoveries' },
        { id: 'c-magazines', name: 'Magazines, Books and Comics', target: 30, total: 34, weight: 1, sub: 'magazines', setsOf: 'magazines', setAny: true,
          note: '27 titles + 7 book swaps. Each title counts once, whichever copy you read; the map has 19 of the titles (8 more and the swaps: use the counter).' },
        { id: 'c-meditation', name: 'Meditation Spots', target: 15, total: 18, weight: 1, sub: 'meditation-spots',
          note: '10 spots, each once per character = 18 (the tutorial spot is in one of two places). Only counts after the final “zen” animation.' },
        { id: 'c-flamingos', name: 'Cocaine Flamingos Destroyed', target: 100, total: 125, weight: 1, sub: 'cocaine-flamingos',
          note: 'Only black-and-white beak flamingos count. Shoot the body.' },
        { id: 'c-playlists', name: 'Unique Playlists', target: 2, total: 2, weight: 1, sub: 'unique-playlists', setsOf: 'unique-playlists',
          note: 'A playlist counts when all its parts are found (The Vault Radio 1–3, The Sniper of La Perle 1–4).' },
        { id: 'c-styles', name: 'Discovered Styles', target: 70, total: 79, weight: 1 },
        { id: 'c-races', name: 'Unique Races Won', target: 30, total: 40, weight: 1, sub: 'races', note: 'Gold / 1st place counts. Mark a race found once you have won it.' },
        { id: 'c-race-challenges', name: 'Race Challenge Gold Medals', target: 10, total: 13, weight: 1, sub: 'race-challenges', note: 'Mark a challenge found once you have the gold medal.' },
        { id: 'c-shooting', name: 'Shooting Range Gold Medals', target: 42, total: 42, weight: 1, note: 'Rodgers Ranch + Griffin Shooting Range.' },
        { id: 'c-arcade', name: 'Video Games Played', target: 4, total: 4, weight: 1, note: 'Starting each of the 4 games is enough.' },
        { id: 'c-pool', list: 'pool', name: 'Pool Opponents Defeated', target: 5, total: 7, weight: 1 },
        { id: 'c-golf', name: 'Mini Golf Locations Played', target: 2, total: 3, weight: 1, note: 'The full-size golf courses do not count.' },
        { id: 'c-hoops', name: 'Basketball Hoops', target: 90, total: 100, weight: 1, sub: 'basketball-hoops' },
        { id: 'c-drones', name: 'Top Fun Drone Time Trials', target: 42, total: 42, weight: 1, sub: 'drone-trials' },
        { id: 'c-stunts', name: 'Stunts', target: 300, total: 397, weight: 1, sub: 'stunts', step: 5,
          note: 'Stunt Jumps, Under the Bridges, Knife Flights, Base Jumps.' },
        { id: 'c-challenges', list: 'challenges', name: 'Challenges', target: 70, total: 80, weight: 1 },
        { id: 'c-bret', name: "Bret's Target Decks", target: 15, total: 15, weight: 1 }
      ]
    },
    {
      id: 'discoveries', name: 'Discoveries',
      items: [
        { id: 'c-vehicles', name: 'Base Model Vehicles Discovered', target: 200, total: 277, weight: 1, step: 5, note: 'Scan with the WAiNK app.' },
        { id: 'c-weapons', list: 'weapons', name: 'Standard Issue Weapons Discovered', target: 50, total: 66, weight: 1 },
        { id: 'c-animals', list: 'animals', name: 'Animals Discovered', target: 100, total: 255, weight: 1, step: 5 }
      ]
    }
  ]
};
