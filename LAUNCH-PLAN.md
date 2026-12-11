# VI Map Tracker – faseplan før offentlig lancering

> Siden ligger allerede offentligt på https://fabriciuswav.github.io/GTA-6-Map-Tracker/ (repoet er public), men den er bygget til én person. "Offentliggøre" betyder her: at andre må finde, bruge og oprette konto på den, og at du roligt kan dele linket på Reddit/Discord.

Størrelse: **S** = under en time · **M** = et par timer · **L** = en dag eller mere.
Status 11. dec 2026: login, cloud-gem, billeder på kontoen, PSN-sync og OBS-overlay virker på hjemmesiden for din egen konto.

---

## Fase A – Rettigheder (blokerer alt andet)

Det meste af indholdet må i dag kun bruges privat. Det skal løses først, ellers kan siden blive taget ned (DMCA til GitHub), uanset hvor god den er.

| # | Opgave | Hvorfor | Str. |
|---|---|---|---|
| A.1 | **IGN/Map Genie-data:** få skriftlig tilladelse til offentlig brug – eller erstat de 1.733 markører, 1.648 beskrivelser og 2.427 billeder med egne/åbne data (GTADB er CC BY 4.0, egne screenshots, community-positioner) | Tilladelsen gælder privat brug. Uden data er siden næsten tom, så det er den største opgave | L |
| A.2 | **Rockstar-grafik:** fjern ikon-arket (`assets/blips/sheet.webp`) og Leonida-plakaten fra den offentlige version; brug de genskabte ikoner som standard | Rockstar-artwork, kun givet til privat brug | S |
| A.3 | **Git-historikken:** dataene ligger i alle tidligere commits. Efter A.1/A.2: omskriv historikken (`git filter-repo`) eller start et nyt, rent repo | Ellers kan alle stadig hente de gamle filer | M |
| A.4 | **Navn og varemærke:** tydelig tekst "Fan-made, not affiliated with Rockstar Games or Take-Two"; intet Rockstar-logo; overvej et navn uden "GTA" i domænet | Varemærkerisiko | S |
| A.5 | **Kreditering:** GTADB-kildeangivelse (CC BY 4.0) også på en About-side og i README, inkl. "ændret af VI Map Tracker" | Licenskrav | S |
| A.6 | **Indtil A er løst:** overvej at gøre repoet privat nu (GitHub Pages fra et privat repo kræver GitHub Pro, ca. 4 $/md.) eller flytte siden til Cloudflare Pages | Dataene er offentligt tilgængelige lige nu | S |

## Fase B – Sikkerhed og privatliv (GDPR – du er i DK/EU)

> **Status 11-12-2026:** B.1, B.2, B.3, B.6, B.7, B.8 og B.9 er bygget og live (privacy.html, terms.html, konto-boks i Data & map tools, edge-funktionen `account`, krypterede PSN-tokens, 60 s sync-grænse, CORS kun til dit domæne, kvote 100 billeder/konto).
> Tilbage, som kun du kan gøre: B.4 egen mailudbyder · B.5 Turnstile-captcha · slet `smart-endpoint` i dashboardet.

| # | Opgave | Hvorfor | Str. |
|---|---|---|---|
| B.1 | **Privatlivspolitik + vilkår:** hvad der gemmes (e-mail, fremskridt, billeder, PSN-login), hvor (Supabase i Frankfurt, GitHub Pages), hvor længe, kontakt | Lovkrav, når andre opretter konto | M |
| B.2 | **Slet min konto** + **eksportér mine data** som knapper i Data & map tools (sletning fjerner alt via cascade + billeder) | GDPR art. 17 og 20 | M |
| B.3 | **Glemt kodeord** og **skift kodeord** – findes ikke i dag | Folk glemmer kodeord; ellers mister de deres data | M |
| B.4 | **Egen mailudbyder** (fx Resend eller Postmark) i Supabase Auth | Supabases indbyggede mail sender kun få mails i timen og er ikke til produktion | S |
| B.5 | **Bot-beskyttelse** ved oprettelse: Cloudflare Turnstile/hCaptcha i Supabase Auth + rate limits | Ellers kan bots fylde databasen og mail-kvoten | S |
| B.6 | **PSN for andre:** kryptér Sony-tokens (Supabase Vault), tydelig advarsel, mærk det "beta"; begræns sync-frekvens pr. bruger | Du opbevarer adgang til andres PlayStation-konti; uofficielt API (Sony kan lukke det / ToS-risiko) | M |
| B.7 | **Nyt overlay-link**-knap (roterer nøglen) | Et lækket OBS-link skal kunne lukkes | S |
| B.8 | **Billedkvote** pr. konto (fx 50 billeder / 100 MB) | Supabase Free har 1 GB lager i alt | S |
| B.9 | **Oprydning i Supabase:** slet `smart-endpoint`, kør sikkerhedstjekket, gennemgå alle RLS-regler; PSN-funktionens CORS kun til dit domæne | Mindre angrebsflade | S |

## Fase C – Klar til mange brugere

> **Status 11-12-2026:** Siden forbliver en GitHub Pages-side (intet eget domæne, ingen tredjeparts-statistik, intet build-trin). Bygget: C.1 velkomst i 3 trin, C.2 "Try it first" uden konto (+ én påmindelse efter 3 fund), C.3 PC-ting er skjult på hjemmesiden. D.1 udgår. D.2 søgemaskiner + delingsbillede (assets/og.jpg), D.3 about.html, D.4 README, E.2 "Send feedback" → GitHub Issues.
> Udskudt med vilje: C.5 Realtime (polling er fint ved få streamere), C.7 bundling (kræver build-trin), C.8 Sentry/statistik (privatlivspolitikken lover ingen tracking).
> Kun dig: C.4/C.6 Supabase Pro (ingen pause + daglig backup) · D.4 vælg licens til koden · E.1/E.4 hvornår du deler linket.

| # | Opgave | Hvorfor | Str. |
|---|---|---|---|
| C.1 | **Onboarding** for nye: kort 3-trins velkomst i stedet for "Restore the backup file from your PC tracker" | Den besked giver kun mening for dig | M |
| C.2 | **Prøv uden konto:** kortet virker med det samme, fremskridt gemmes i browseren, "Opret konto for at gemme" som tilbud | Færre forlader siden ved login-skærmen | M |
| C.3 | **Skjul PC-ting på web:** Start-exe, Stream Deck, `serve.mjs`, "Open on your phone" i tekster og hjælp | Forvirrer andre | S |
| C.4 | **Kapacitet og pris:** Supabase Free = 500 MB database, 1 GB filer, 5 GB trafik/md., og projektet **pauses efter 7 dages inaktivitet**. Gå på Pro (ca. 25 $/md.) ved lancering | Ellers går siden ned for alle | S |
| C.5 | **Overlay via Realtime** i stedet for at spørge hvert 2,5 s | Mange streamere × polling = meget trafik | M |
| C.6 | **Database-backup:** Pro har daglige backups; ellers et ugentligt dump | Free har ingen backup, du kan gendanne | S |
| C.7 | **Hastighed:** samle/minificere de ~50 scripts (esbuild), dele `ign-markers.js` (1,8 MB) op, hente billeddata først når de skal bruges | Hurtigere første besøg, især på mobil | M |
| C.8 | **Fejlovervågning** (fx Sentry, gratis niveau) + **cookiefri statistik** (Plausible/GoatCounter) | Du opdager fejl, før folk skriver om dem | S |

## Fase D – Udadtil

| # | Opgave | Hvorfor | Str. |
|---|---|---|---|
| D.1 | **Eget domæne** (fx `vimaptracker.com`) på GitHub Pages med HTTPS; opdater Supabase "Site URL" | Pænere og flytbart, hvis du skifter host | S |
| D.2 | **Fjern `noindex`**, tilføj Open Graph-billede + beskrivelse | Søgemaskiner og pæne link-kort på Discord/Reddit | S |
| D.3 | **About-side:** hvad siden kan, screenshots, kilder, ansvarsfraskrivelse, kontakt | Tillid og krediteringskrav | M |
| D.4 | **README for offentligheden** + licens for koden (fx MIT), adskilt fra data-licenserne | Andre ved, hvad de må | S |
| D.5 | **Test på flere enheder:** Safari/iPhone, Android, Firefox; tastatur og kontrast | Du har mest testet Chrome på PC | M |

## Fase E – Lancering

> **Status 11-12-2026:** C.7 målt: et første besøg henter 456 KB (GitHub komprimerer; markørfilen 1,8 MB → 203 KB) – intet build-trin nødvendigt. D.5 telefon gennemgået (375 px) og rettet. E.2 feedback via GitHub Issues. E.3 udgivet som **v1.1.0** (CHANGELOG.md, git-tag).
> Tilbage, kun dig: E.1 lukket beta (Supabase ▸ Auth ▸ "Allow new users to sign up" fra, hvis du vil invitere først) og E.4 del linket.

| # | Opgave | Hvorfor | Str. |
|---|---|---|---|
| E.1 | **Lukket beta** med 5–10 venner/streamere (tilmelding slået fra, du inviterer) | Finder fejl i lille skala | M |
| E.2 | **Feedback-knap** (GitHub Issues eller en formular) | Ét sted at samle fejl og ønsker | S |
| E.3 | Ret det, betaen viser; tag `v1.1.0` | Stabil udgave at dele | M |
| E.4 | **Åbn tilmelding** og del på r/GTA6, Discord-servere, egen stream | Selve lanceringen | S |

---

### Rækkefølge

1. **A** først – især A.1 afgør, om projektet kan lanceres med det indhold, det har i dag.
2. **B.1–B.5** og **C.4** før andre må oprette konto.
3. **C.1–C.3** og **D** gør det rart for nye.
4. **E** når resten er på plads.

Kan du kun nå én ting denne uge: **A.6** (stop den offentlige adgang til de private data), derefter **A.1** (skriv til IGN om tilladelse).
