# VI Map Tracker – faseplan (QoL først)

> **Designmål:** siden skal være ultra clean, nærmest Apple-agtig – simpel men smart. Nye funktioner gemmes væk, indtil man skal bruge dem (hover, Ctrl+K, højreklik), i stedet for at blive flere knapper.

Udgangspunkt (4. dec 2026): trackeren har allerede kort, 100%-checkliste, Platinum, "What's missing", ruteplanlægger, session-tæller, område-oversigt, OBS-overlay, PSN-sync og auto-backup. Planen bygger derfor mest videre på det, der findes, og fjerner små irritationer i det daglige brug.

Størrelse: **S** = under en time · **M** = et par timer · **L** = en dag eller mere.

---

## Fase 0 – Oprydning og sikkerhedsnet ✅ færdig 4. dec 2026

| # | Ændring | Hvorfor | Str. |
|---|---|---|---|
| 0.1 | `.env.txt` er nu i `.gitignore` (serveren afviser allerede dotfiler). Filen findes stadig – slet den selv, hvis du ikke bruger den | Kan indeholde PSN-tokenet | S |
| 0.2 | `git init` + første commit (med den nuværende `.gitignore`) | Ingen historik i dag – én dårlig ændring kan ikke rulles tilbage | S |
| 0.3 | Hent Leaflet, MarkerCluster og fonte lokalt (`vendor/`) i stedet for CDN, og lad `sw.js` cache dem | Kortet virker så også offline / uden net på LAN | S |
| 0.4 | Uploadede billeder (IndexedDB) med i backup – fx som separat `data/backups/images/`-mappe | I dag går de tabt ved ryddet browserdata | M |

## Fase 1 – Hurtige QoL-gevinster på kortet ✅ færdig 4. dec 2026

| # | Ændring | Hvorfor | Str. |
|---|---|---|---|
| 1.1 | **Husk kortposition** (centrum + zoom) mellem besøg | Man starter altid forfra på hele Leonida | S |
| 1.2 | **Dybe links**: `#map/<marker-id>` åbner markøren; knap "Kopiér link" i panelet | Del/gem et bestemt sted, også til telefonen | S |
| 1.3 | **Næste/forrige ufundne af samme type**: `J` / `K` flyver dertil og åbner panelet | Hurtigere end at finde den næste i ruteplanen eller listen | S |
| 1.4 | `Shift+F` / *Found & next* markerer fundet og hopper videre til næste nærmeste | Én tast pr. flamingo i stedet for tre klik | S |
| 1.5 | **Fortryd-historik**: `Ctrl+Z` på kortet fortryder sidste "found/not found" (flere trin), ikke kun den korte toast | Fejlklik opdages ofte for sent | S |
| 1.6 | **Personlig note pr. markør** (fritekst, gemt + backet op) | Fx "kræver båd", "kom tilbage om natten" | S |
| 1.7 | Fanegenveje: `Alt+1…6` til Map / Dashboard / Checklist / Platinum / Missing / OBS. Tilføj dem i `?`-listen | Hurtig navigation uden mus | S |
| 1.8 | Kopiér koordinater (X/Y): højreklik på kortet, eller klik på X/Y i panelet | Nyttigt til egne markører og fejlrapporter | S |

## Fase 2 – Lister, søgning og overblik ✅ færdig 4. dec 2026

| # | Ændring | Hvorfor | Str. |
|---|---|---|---|
| 2.1 | **Søg + "skjul færdige"** på 100% Checklist og Platinum-siden | Lange lister (91 + 68 missioner, 78 challenges, 61 våben) | M |
| 2.2 | Bedre kortsøgning: tolerant over for stavefejl, filtrér på type (`flamingo: ocean`), viser område og om den er fundet | Hurtigere at finde én bestemt markør | M |
| 2.3 | **Aktivitetslog**: sidste 50 handlinger (fundet, mission, trofæ) med tid og "fortryd"; data findes allerede (`Store.recent`) | Overblik over hvad der skete i går | M |
| 2.4 | **Masse-markering**: Shift+træk et rektangel på kortet → markér alle synlige i området som fundet/ikke fundet | Når man importerer gammel fremgang fra spillet | M |
| 2.5 | Dashboard: graf over fremgang pr. dag (fra fundet-tidsstempler) og "estimeret tid til 100%" | Motivation og planlægning | M |
| 2.6 | Husk filtre/sortering på "What's missing" | Små ting, man ellers sætter hver gang | S |

## Fase 3 – Second screen / spil-tilstand ✅ færdig 4. dec 2026

Trackeren bruges mens man spiller, så telefonen eller en anden skærm skal være let at betjene.

| # | Ændring | Hvorfor | Str. |
|---|---|---|---|
| 3.1 | **Kompakt "companion"-visning** (`#play`): kun nuværende opgave, store knapper (Fundet / Næste / Fortryd), mini-kort | Én hånd på controlleren, én på telefonen | M |
| 3.2 | Hold skærmen tændt (Wake Lock API) i companion-visning | Telefonen slukker ikke midt i en rute | S |
| 3.3 | QR-kode i værktøjsmenuen med LAN-adressen (når serveren kører med `--lan`) | Slip for at taste IP'en på telefonen | S |
| 3.4 | PWA-manifest + ikon, så den kan "installeres" på telefon/pc | Åbner som app uden adresselinje | S |
| 3.5 | Live-sync mellem enheder via serverens SSE (som overlayet allerede bruger) i stedet for kun backup-merge | Fundet på telefonen vises straks på pc'en | M |
| 3.6 | Browser-notifikation/lyd når et PSN-trofæ låses op (genbrug overlay-alerts) | Ser det uden OBS | S |

## Fase 4 – Større tilføjelser (valgfrit) ✅ færdig 4. dec 2026

Note: "undgå vand" i 4.1 er ikke lavet – der findes ingen land/vand-data for kortet, så ruten bruger stadig luftlinje.

| # | Ændring | Str. |
|---|---|---|
| 4.1 | Ruteplan over **flere typer** på én gang (fx alle ufundne i et område) og med "undgå vand" som simpel heuristik | L |
| 4.2 | Globale genvejstaster mens spillet har fokus (via launcheren `tools/launcher/Start.cs`): fx F9 = "fundet" på nuværende opgave | L |
| 4.3 | Profiler (flere gennemspilninger / spillere) med hver sin fremgang | M |
| 4.4 | Opdeling af `js/app.js` og `js/views.js` (≈ 485 linjer hver) i mindre moduler før de vokser mere | M |
| 4.5 | Simple tests af `Store.merge`, ruteplanen og 100%-vægtningen (node, ingen framework) | M |

## Fase 5 – Mere QoL på kortet ✅ færdig 4. dec 2026

Allerede rettet: helt færdige klynger var en grøn klat uden tal – nu er de nedtonede som fundne markører, med tal og et lille ✓.

| # | Ændring | Hvorfor | Str. |
|---|---|---|---|
| 5.1 | **Klynge-tooltip**: hold musen over en klynge → "2 flamingoer, 1 hoop · 2 mangler" | Ved hvad der gemmer sig uden at zoome ind | S |
| 5.2 | Klynger med kun én type viser typens ikon i stedet for en neutral skive | Kortet kan læses på afstand | S |
| 5.3 | **Billede ved hover**: musen over en markør viser navn + lille screenshot | Slip for at klikke hver markør op | S |
| 5.4 | **"Tæt på mig"**: højreklik → "Jeg er her" → liste over de nærmeste ting du mangler (alle typer, sorteret efter afstand) | Hurtigste svar på "hvad tager jeg nu?" | M |
| 5.5 | **Pil i skærmkanten** mod næste rutestop / nuværende opgave når den er uden for billedet | Mister aldrig retningen | M |
| 5.6 | **Fortryd-knap i beskeden** efter hvert "fundet" (i stedet for kun Ctrl+Z) | Fejlklik rettes med ét tryk, også på telefon | S |
| 5.7 | Dagens fund fremhæves på kortet (svag glorie på de sidste 10–20) | Se hvor du allerede har været i dag | S |
| 5.8 | **Gemte filtre** (fx "Kun samleobjekter", "Trofæ-jagt") som ét-kliks knapper | Skifter fokus uden at klikke 10 typer til/fra | M |
| 5.9 | Dagligt mål på dashboardet (fx 25 fund/dag) med ring og streak | Motivation og tempo mod 100% | S |
| 5.10 | Kopiér "hvad mangler"-listen som tekst (til Discord/noter) | Del eller planlæg uden for appen | S |
| 5.11 | **Eget ord pr. type**: Completed (løb, drone trials, missioner, aktiviteter, stunts), Robbed (røverier), Unlocked (fences), Bought (garager), Collected (kort, magasiner, playlists), Found (resten) | "Fundet" giver ikke mening for et løb | S |

## Fase 6 – Hurtigere at styre (QoL) ✅ færdig 4. dec 2026

| # | Ændring | Hvorfor | Str. |
|---|---|---|---|
| 6.1 | **Kommandopalet** (Ctrl+K): skriv og hop til en visning, en type (vis på kort / rute / gør til opgave), et område eller en markør | Alt er to tastetryk væk | M |
| 6.2 | **Gentag** (Ctrl+Y / Ctrl+Shift+Z) efter fortryd | Fortrød du for meget, får du det tilbage | S |
| 6.3 | **"Også tæt på"** i markørpanelet: andre ting du mangler inden for ~400 m | Tag dem med, mens du alligevel er der | S |
| 6.4 | **Område-procenter på kortet** (knap ved Detailed/Poster, tast A): hvert område viser hvor meget der er klaret, farvet rød → grøn | Se hvor på kortet der er mest tilbage | M |
| 6.5 | **Statusprik i toppen**: grøn = backup gemt, gul = gemmer, rød = server nede | Ved med det samme, om fremgangen er sikret | S |
| 6.6 | **Solo-type**: Alt+klik (eller dobbeltklik) på en type i filteret viser kun den; igen for at få det hele tilbage | Hurtigt fokus uden "Hide all" + klik | S |

## Fase 7 – Ro på designet ✅

Fase 1–6 har tilføjet mange knapper, chips og bokse. Denne fase fjerner og samler i stedet for at tilføje.

**Lavet:** ⋯-menu i topbjælken (OBS/Play/palette/quick/genveje/indstillinger) · Settings-ark med grupper erstatter *Data & map tools* · én lag-knap på kortet · markørpanel med én hovedknap + ikonrække og voksende note · roligere sidebar (sætningscase, stille områdeboks, Settings-link i bunden) · `css/calm.css` (glas, én accent, færre kanter/versaler) · emojis fjernet fra beskeder og knapper · kortere tekster · backup-prikken vises kun ved problemer · dashboard-kortene fik titel over undertekst.

| # | Ændring | Hvorfor | Str. |
|---|---|---|---|
| 7.1 | **Topbjælken**: kun Map · Dashboard · Checklist · Platinum · Missing; OBS Overlay og Play flyttes ind i en "⋯"-menu; tal-pillerne samles til én diskret statusknap | Fem faner og ét tal er nok at se på | M |
| 7.2 | **Sidebaren**: søgning øverst, derefter kun typelisten; områdeboks, Quick mode, gemte visninger og status-knapperne foldes sammen til én linje hver eller flyttes til Ctrl+K | Kortet skal være hovedpersonen | M |
| 7.3 | **Markørpanelet**: én tydelig hovedknap (Completed/Found); resten (næste, rute, kopiér link/koordinater, note) i en rolig række ikoner eller en "⋯"-menu | Ét valg ad gangen | M |
| 7.4 | **Kortkontroller**: Detailed / Poster / Areas % samles i én lille lag-knap med menu | Mindre støj i hjørnet | S |
| 7.5 | **Typografi og farver**: færre STORE BOGSTAVER, færre kanter, én accentfarve, ens afrunding og mere luft; emojis (📱 📍 🔥 🎉 👤) erstattes af enkle linje-ikoner | Det rolige, ensartede udtryk | M |
| 7.6 | **Data & map tools** bliver et samlet "Indstillinger"-ark med grupper (Backup · Profiler · Telefon · Notifikationer · Markører) | Lang knapliste → overskuelige sektioner | M |
| 7.7 | Kortere tekster overalt (beskeder, tooltips, knapper) | Simpelt sprog virker hurtigere | S |

## Gennemgang 6. dec 2026

Alle sider (Map, Dashboard, 100% Checklist, Platinum, What's missing, Play, OBS-overlay) er åbnet på pc og telefon (375 px). Ingen JavaScript-fejl, ingen "undefined"/NaN i teksten, alle 45 tests grønne, og den nye nøgleværdi-/pengeskabskode-boks i markørpanelet virker.

**Rettet samme dag:**
- Telefon: topbjælken viste kun "Map" og "Das…" – resten af siderne lå gemt i en skjult vandret rulning. Nu får alle fem sider plads (korte navne: Stats · 100% · Missing; logo og de to tal skjules – de står på Dashboard, og Play beholder dem).
- Telefon: Dashboard-grafen og de tre tal under den gik ud over skærmkanten.
- 100%-ringen på Dashboard blev klemt til en oval, når kortet var smalt.
- Dashboard-kortene på telefon fylder nu hele bredden og står venstrestillet.

**Fundet (data):** antal på kortet passede ikke med spillets antal for 7 typer – rettet i 8.2.

---

# Vejen til 1.0

1.0 = alt, hvad der findes, virker pålideligt på pc og telefon, data er rigtige, og man kan stole på backuppen. **Ingen nye store funktioner** – kun det, der gør den færdig.

## Fase 8 – Stabil kerne (RC-klar) ✅ færdig 6. dec 2026

| # | Ændring | Hvorfor | Str. |
|---|---|---|---|
| 8.1 | ✅ **Commit det åbne arbejde** (nøgleværdier, pengeskabskoder, "markøren bliver stående efter fundet", mobilrettelserne) | Lige nu ligger 11 ændrede/nye filer uden historik | S |
| 8.2 | ✅ **Ret tal-afvigelser** mellem kort og spil (tjekket mod guides 6. dec): Races 40 og Smash 'n' Grabs 35 (config var uenig med 100%-listen) · Unique Playlists tæller hele playlister · 12 gamle egne flamingo-markører skjult (`GTA_RETIRED_MARKERS`) · Illegal Operations: *Illegal Goods Store* er Ultimate Edition-bonus og tæller ikke (39) · WAiNK: 108 findes, 100 skal scannes · Bank Jobs 22 = 14 banker + 8 vaults (begge typer tæller nu) · Magazines: 34 = 27 titler + 7 book swaps, hver titel tæller én gang uanset kopi – kortet har 19 titler i 39 kopier · Meditation: 10 steder × to personer = 18, tutorial-stedet står ét af to steder (ingen mangler) | Forkerte tal ødelægger tilliden til 100% | M |
| 8.3 | ✅ **Data-test** (`tests/data.test.mjs`): unikke id'er, kendt type, position, antal pr. type ≤ spillets antal, 100%-listen og kortet enige, sæt går op. De åbne sager fra 8.2 står som navngivne undtagelser med begrundelse | 8.2 sker ikke igen ved næste IGN-import | S |
| 8.4 | ✅ **Telefon-gennemgang** (360 px): Checklist-chips på én vandret linje i stedet for tre der dækkede listen · PlayStation-kortet klemte teksten (knapper nu under) · Platinums tre små tal side om side · filtre og markørpanel lå oven i hinanden – filtrene lukker nu, når en markør åbnes · sidebaren blinkede åben ved start · tastaturhints skjult i Ctrl+K og ⋯-menuen på touch. Settings og paletten var i orden | Halvdelen af brugen er på telefonen | M |
| 8.5 | ✅ **Tydelige fejlbeskeder**: fuldt browserlager siger hvad der skete og hvad man gør (højst én besked pr. 20 s) · et fuldt billedlager fik "Tilføj screenshot" til at hænge for evigt – giver nu en besked · besked når backup-serveren forsvinder og når den er tilbage · "Ikke en gyldig JSON-fil" i stedet for browserens tekniske fejl ved import/gendannelse | I dag sker det stille | S |
| 8.6 | ✅ Slet `.env.txt` (fra Fase 0.1) | Kan indeholde PSN-tokenet | S |

## Fase 9 – Komplet indhold

| # | Ændring | Hvorfor | Str. |
|---|---|---|---|
| 9.1 | ✅ Manglende markører (`data/guide-markers.js`, fra gta6guides.cc): de 8 magasin-titler og 7 book swaps. 5 titler + Capri-swappen ligger i en navngivet butik/bar og har dens position fra IGN; 4 står "≈ Near …" et navngivet sted, 5 kun på område – trækkes på plads i Quick mode, når du finder dem. Alle 34 er nu på kortet, og panelet tæller titler (0/34) i stedet for kopier | Kan i dag kun tælles med tælleren | M |
| 9.2 | 335 af 1.745 markører har intet billede – udfyld de vigtigste (dem der tæller til 100%) | Billedet er ofte den hurtigste måde at finde stedet | M |
| 9.3 | ✅ De 12 "Unverified" var de 12 flamingo-markører, som allerede er trukket tilbage (8.1). Ingen usikre markører tilbage | Usikre data hører ikke til i 1.0 | S |
| 9.4 | ◐ Tjekket mod gta6heists.com og VGC: Carter Mining Boathouse fik kode (8440, evt. 1686), Brooks Office Safe 6823 (kun VGC), Vespucci-armory-safes står nu som "Break open". 20 af 40 safes har stadig ingen kode i nogen guide, og 4 operationer har ingen safe i IGN-data – tjek igen når guides opdateres | Gør nøgleværdi-boksen komplet | S |

## Fase 10 – Udgivelse 1.0 ✅ (tag `v1.0.0`)

| # | Ændring | Hvorfor | Str. |
|---|---|---|---|
| 10.1 | ✅ `1.0.0` i `package.json` og `data/config.js` (en test holder dem ens), diskret nederst i Settings, og skrevet ind i server-backups og backup-filer | Ved hvilken version backups og fejl kommer fra | S |
| 10.2 | ✅ `CHANGELOG.md` + git-tag `v1.0.0` | Et fast punkt at rulle tilbage til | S |
| 10.3 | ◐ Frisk browser (127.0.0.1 = tomt lager): progress, egne markører og tællere gendannes automatisk fra server-backup; billeder kommer tilbage (testet med et testbillede, der er fjernet igen). Fundet og rettet: "Needed" talte Illegal Goods Store med. **Tilbage til dig:** Start-exe, LAN + QR på telefonen og Stream Deck – kræver din PC/telefon | Det er dér, fejl gemmer sig | M |
| 10.4 | ✅ Backup-filen var kun progress – nu er den en fuld backup (alle profiler, noter, egne markører, visninger). Testet: eksportér → slet alt → importér → alt er der. Gamle filer kan stadig læses | Backup er kun noget værd, hvis gendannelse virker | S |
| 10.5 | ✅ README: "Getting started" øverst (6 trin + backup-fil), resten som opslag | README er vokset til 30 KB | S |

### Rækkefølge mod 1.0
1. **8.1** nu (5 min).
2. **8.2 + 8.3** sammen – det er de eneste egentlige fejl i dag.
3. **8.4–8.6**, derefter Fase 9 i takt med at data bliver tilgængelige.
4. **Fase 10** når 8 og 9 er færdige → tag `v1.0.0`.
