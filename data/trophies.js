/* ==========================================================================
   TROPHY / ACHIEVEMENT LIST (Platinum tracker) – 55 trophies
   Names and grades cross-checked between Leonipedia and KeenGamer trophy
   guides (Dec 2026). Requirements are short paraphrases. Trophies marked
   unconfirmed:true have an unlock method the guides could not confirm.

   requirement.type:
     "subcategory" ids:[sub ids]  – found map markers (optional count)
     "goal"        id: completion item id (data/completion.js), count
     "completion"  – reach 100% weighted completion
     "manual"      – tick it yourself on the Platinum page
     "allTrophies" – every other trophy (the Platinum)
   ========================================================================== */
window.GTA_TROPHY_SOURCES = [
  { label: 'Leonipedia – GTA 6 Trophy List', url: 'https://leonipedia.com/guides/trophy-list/' },
  { label: 'KeenGamer – GTA 6 Trophy Guide', url: 'https://www.keengamer.com/articles/guides/gta-6-trophy-guide-platinum-roadmap-all-55-trophies/' }
];
(function () {
  var M = { type: 'manual' };
  var MS = window.GTA_MISSIONS;
  /* trophy unlocked by finishing these missions (ticked on the 100% Checklist page) */
  function miss(names) { var ids = (MS ? names.map(MS.find) : []).filter(Boolean); return ids.length ? { type: 'items', ids: ids } : M; }
  function chapter(n) { var ids = MS ? MS.ids('story', n) : []; return ids.length ? { type: 'items', ids: ids } : M; }
  function t(id, name, grade, description, requirement, extra) {
    var o = { id: 't-' + id, name: name, grade: grade, description: description, requirement: requirement || M };
    for (var k in extra) o[k] = extra[k];
    return o;
  }
  window.GTA_TROPHIES = [
    t('platinum', 'Vice Got a Price!', 'platinum', 'Earn every other trophy.', { type: 'allTrophies' }),

    /* Story */
    t('just-like-paradise', 'Just Like Paradise', 'bronze', 'Complete the opening mission Gone Fishing.', miss(['Gone Fishing']), { hidden: true }),
    t('paradise-lost', 'Paradise Lost', 'bronze', 'Complete Chapter 1.', chapter(1), { hidden: true }),
    t('drug-money', 'T**s Ass Drug Money', 'bronze', 'Complete Chapter 2.', chapter(2), { hidden: true }),
    t('vice-city-baby', 'Vice City, Baby!', 'bronze', 'Complete Chapter 3.', chapter(3), { hidden: true }),
    t('top-of-the-world', 'Top of the World, Ma', 'bronze', 'Complete Chapter 4.', chapter(4), { hidden: true }),
    t('know-when-to-get-off', 'You Gotta Know When to Get Off', 'gold', 'Finish the final story mission.', miss(['The End of the Road']), { hidden: true }),
    t('trust', 'Trust', 'bronze', 'Complete Breakfast Run.', miss(['Breakfast Run']), { hidden: true }),
    t('break-the-bank', 'Break the Bank', 'bronze', 'Complete The Cartel Heist.', miss(['The Cartel Heist']), { hidden: true }),
    t('family-matters', 'Family Matters', 'bronze', "Complete Child's Play.", miss(["Child's Play"]), { hidden: true }),
    t('dwnfall', 'DWNFALL', 'bronze', 'Complete Headliners.', miss(['Headliners']), { hidden: true }),
    t('hi-jacked', 'Hi-Jacked', 'bronze', 'Complete VCIA Takedown.', miss(['VCIA Takedown']), { hidden: true }),
    t('snow-storm', 'Snow Storm', 'bronze', 'Complete Operation Savage Glory.', miss(['Operation Savage Glory']), { hidden: true }),

    /* Completion & collectibles */
    t('a-long-road', 'A Long Road', 'gold', 'Reach 100% completion.', { type: 'completion' }),
    t('cunning-stunts', 'Cunning Stunts', 'silver', 'Complete 250 unique stunts.', { type: 'goal', id: 'c-stunts', count: 250 }),
    t('the-shootist', 'The Shootist', 'silver', 'Earn all 42 Shooting Range gold medals.', { type: 'goal', id: 'c-shooting', count: 42 }),
    t('dont-touch-my-deck', "Don't Touch My Deck", 'silver', 'Complete three full card sets.', { type: 'goal', id: 'c-cards', count: 3 }),
    t('you-wainker', 'You WAiNKer!', 'silver', 'Use the WAiNK app at 100 locations.', { type: 'goal', id: 'c-waink', count: 100 }),
    t('positive-mental-attitude', 'Positive Mental Attitude', 'bronze', 'Meditate at all 18 spots.', { type: 'goal', id: 'c-meditation', count: 18 }),
    t('whip-it-good', 'Whip It Good', 'bronze', 'Discover 100 vehicles.', { type: 'goal', id: 'c-vehicles', count: 100 }),
    t('one-last-thing', 'One Last Thing', 'bronze', 'Complete 50 challenges.', { type: 'goal', id: 'c-challenges', count: 50 }),
    t('maximum-withdrawal', 'Maximum Withdrawal', 'silver', 'Rob 5 bank vaults and escape.', { type: 'goal', id: 'c-vaults', count: 5 }),
    t('little-boxes', 'Little Boxes', 'bronze', 'Buy all eight garage properties.', { type: 'subcategory', ids: ['garages'], count: 8 }),
    t('goodtime-state', 'The Goodtime State', 'bronze', 'Uncover the whole map of Leonida.'),

    /* Activities */
    t('master-of-none', 'Master of None', 'bronze', 'Try each of the nine activity types once.'),
    t('top-fun', 'Top Fun', 'bronze', 'Win a Top Fun drone race at all 14 locations.'),
    t('earn-cash', 'Earn Cash, Not Kudos', 'bronze', 'Win 20 different races.', { type: 'goal', id: 'c-races', count: 20 }),
    t('baited-my-tackle', 'Baited My Tackle', 'bronze', 'Beat Cal in a fishing challenge.'),
    t('stick-fiddler', 'Stick Fiddler', 'bronze', 'Complete any arcade game.', { type: 'goal', id: 'c-arcade', count: 1 }),
    t('fair-game', 'Fair Game', 'bronze', 'Hunt a unique animal for Bret.', M, { hidden: true }),
    t('personal-best', 'Personal Best', 'bronze', 'Max the Strength stat for Jason and Lucia.', M, { hidden: true }),

    /* Side stories */
    t('road-to-rehab', 'Road to Rehabilitation', 'bronze', "Complete Andy's final mission.", miss(['Puff Puff Pass']), { autoNote: 'Tracked from the optional mission list: unlocks with the last mission of the questline (order per fan guides – verify in-game).', hidden: true }),
    t('no-boat-accident', 'This Was No Boat Accident', 'bronze', "Complete Kenton's final mission.", M, { hidden: true }),
    t('lone-rider', 'The Lone Rider', 'bronze', "Complete Billy's final mission.", miss(['Hometown Heroes']), { autoNote: 'Tracked from the optional mission list: unlocks with the last mission of the questline (order per fan guides – verify in-game).', hidden: true }),
    t('strangers-freaks', 'Strangers & Freaks', 'silver', 'Complete 8 Stranger mission strands.', { type: 'strands', count: 8 },
      { autoNote: 'Counts questlines marked S&F in the optional mission list where every mission is ticked. Guides name only 7 strands so far – check the trophy counter in-game.' }),
    t('supply-demand', 'Supply & Demand', 'bronze', "Complete Randy's final mission.", miss(['Delivery Day']), { autoNote: 'Tracked from the optional mission list: unlocks with the last mission of the questline (order per fan guides – verify in-game).', hidden: true }),
    t('spin-on-this', 'Spin On This!', 'bronze', "Complete Tyrone's final mission.", miss(['Spin On This']), { hidden: true }),

    /* Crime & mayhem */
    t('hot-together', 'Hot Together', 'bronze', 'Escape a 4-star wanted level with your partner.'),
    t('retail-therapy', 'Retail Therapy', 'bronze', 'Rob 3 shops in a row with your partner without losing the wanted level.'),
    t('gunslinger', 'Gunslinger', 'bronze', 'Take down 5 enemies in one Combat Focus activation.'),
    t('catch-me', 'Catch Me If You Can', 'bronze', 'Steal a departing passenger plane at VCIA.', M, { hidden: true }),
    t('challenging-tank', 'Challenging Tank', 'bronze', 'Steal a Rhino tank and use it in combat.', M, { hidden: true }),
    t('sneakthief', 'Sneakthief', 'bronze', 'Rob a jewelry store without being detected.'),
    t('classic-blitz', 'A Classic Blitz Play', 'bronze', 'Rob an armored truck and escape.'),
    t('pest-control', 'Pest Control', 'bronze', 'Rob one Illegal Operation for each of the nine gangs.'),
    t('lets-go-bowling', "Let's Go Bowling", 'bronze', 'Steal 3 key valuables at the Kolt & Associates bowling alley and escape.', M, { hidden: true }),
    t('actions-louder', 'Actions Speak Louder', 'bronze', 'Perform 500 actions that affect your Criminal Profile.', M, { hidden: true }),
    t('dime-on-the-dollar', 'Dime on the Dollar', 'bronze', 'Launder $250,000 in Marked Bills.', { type: 'goal', id: 'c-marked', count: 250000 }),
    t('treat-yo-self', 'Treat Yo Self', 'bronze', 'Spend $100,000 in shops.'),
    t('on-the-spot', 'On the Spot', 'bronze', 'Register 10 vehicles via the Scooter Bros app.'),

    /* Hidden / unconfirmed */
    t('in-the-beginning', 'In The Beginning…', 'bronze', 'Have a cocktail overlooking Ocean Beach.', M, { hidden: true, unconfirmed: true }),
    t('capital-offense', 'Capital Offense', 'bronze', 'Escape from a vehicle showroom.', M, { hidden: true, unconfirmed: true }),
    t('bad-luck', 'Bad Luck, I Guess', 'bronze', 'Unlock method not confirmed yet.', M, { hidden: true, unconfirmed: true }),
    t('truth-out-there', 'The Truth Is Out There', 'bronze', 'Unlock method not confirmed yet.', M, { hidden: true, unconfirmed: true }),
    t('ten-pin', 'Ten Pin', 'bronze', 'Melee drive-by elimination.', M, { hidden: true, unconfirmed: true })
  ];
})();
