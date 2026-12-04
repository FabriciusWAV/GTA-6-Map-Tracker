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

---

### Foreslået rækkefølge
1. Fase 0 (især 0.1 og 0.2) – ca. en time.
2. Fase 1 i én omgang – det er de mest mærkbare forbedringer for mindst arbejde.
3. Fase 3.1–3.3 hvis du spiller med telefonen ved siden af; ellers Fase 2.
4. Fase 4 efter behov.
