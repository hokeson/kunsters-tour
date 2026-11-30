# KUNSTERS Project Status

Tento soubor je trvalý source of truth pro práci na repozitáři `hokeson/kunsters-tour`. Změny projektu musí respektovat tento dokument společně s historickými zdroji a potvrzenými auditními důkazy.

## 1. Povinný pracovní postup

- Před každou změnou udělat čerstvý read cílové větve a dotčených souborů a před zápisem ověřit aktuální blob SHA.
- Volit nejmenší nutný rozsah změny; u datových auditů zachovat existující datový model a neprovádět zbytečné hromadné přeformátování JSON.
- Po změně ověřit skutečný commit, diff, syntaxi/datovou validaci, nové blob SHA a relevantní GitHub Actions/checks. Zápis hlásit jako úspěšný pouze po potvrzení výsledného obsahu.
- Před merge znovu ověřit base/head, mergeability, kompletní changed-files diff a check runs. Pokud se HEAD nebo rozsah od auditu změnil, je nutná nová kontrola.
- Po merge fresh-readnout `main` a ověřit skutečný výsledný obsah.
- Nové datové opravy provádět na pracovní větvi. Běžné opravy, testovací commity a vytvoření či aktualizace PR jsou povolené, pokud je Honza zadáním autorizoval.
- `main` neměnit ani nemergovat finální datový PR bez výslovného souhlasu Honzy pro daný merge.
- Hromadný write-mode reimport nespouštět bez výslovného schválení a předchozího dry-run.
- Pokud lze změnu bezpečně provést modulem, nepřepisovat kvůli ní velký `docs/app.js`.

## 2. Navigace a sezony

- Zachovat wrapper chain: `docs/js/seasons.js` -> `docs/js/seasons-headcovers.js` -> `docs/js/seasons-navigation.js` -> `docs/app.js`.
- Globální Previous/Next odvozovat ze skutečných `almanac.tournaments`, nikoli prostým `no-1` / `no+1`.
- Sezona 2024 má turnaje #1, #2, #3, #4, #5, #7, #8; turnaj #6 neexistuje.
- Výsledek turnaje identifikovat explicitně přes `result.no === tournament.no`, nikdy přes poziční index.

## 3. Historická data a zdroje

- `data/almanac.json` je historický přepis zdrojových Excelů. Pokud detailní ČGF scorecard později ukáže rozpor, almanach kvůli tomu nepřepisovat.
- Rozpor evidovat v per-turnajovém auditu: původní Excel/almanach hodnotu, scorecardou doloženou hodnotu, konkrétní důkaz a hodnotu použitou v auditovaných season datech.
- Rozpor s almanachem sám o sobě není důvod přepočítat historické KUNSTERS body, místa nebo standings.
- Autoritativní KUNSTERS Stableford je netto STB z validní detailní scorecardy (`stbTotal` nebo ekvivalent). `officialScore`, pořadí ani obecné pole Skóre automaticky nepovažovat za netto STB. Brutto ČGF výsledek držet odděleně.
- Jeden ČGF turnaj může mít více kategorií relevantních pro KUNSTERS; auditovat všechny relevantní `categoryId`. Rozdíl mezi top-level `categoryId` a hráčovým `categoryId` není sám o sobě chyba.
- Členství určovat pouze přes `data/members.json`, včetně `golferId`, `historicalGolferIds`, členských/registračních ID, `aliases` a `ignoredGolferIds`.
- Nečleny lze zachovat v oficiální ČGF výsledkovce, ale nezahrnovat je do členských scorecard/jamkových statistik.
- Přítomnost hráče ve startovní listině nebo importované scorecard položce sama o sobě nedokládá účast v KUNSTERS turnaji. Pokud je doloženo, že hráč nenastoupil, zachovat season `played:false`; audit nesmí vynucovat použití importního nebo startovního záznamu jako odehraného výsledku.
- Nevytvářet prázdné jamky z chybějící nebo poškozené scorecardy.
- Při pickupu musí být season `strokes:null` a podle schématu `strokesNote:"x"`. Bez pickupu a při 18 validních numeric strokes musí `strokes` odpovídat jejich součtu. Číslo nikdy nedopočítávat z nekompletní scorecardy.
- Historicky doložené `total`, `place`, `totalAll`, `best`, `bestPicked`, `bestRank`, `rank` a `deductions` neměnit bez samostatného důkazu a nedopočítávat současnými pravidly.
- HCP dokumentovat s časovým a zdrojovým pokrytím; statické season `hcp` nezaměňovat za `hcpBefore` / `hcpAfter`.
- Není-li podklad dostupný, zachovat nejistotu a jasně odlišit potvrzená fakta, odvozené závěry a otevřené otázky.

## 4. Povinný per-turnajový audit

Pro každý auditovaný turnaj evidovat minimálně:

- season/year a `tournament.no`,
- ČGF `tournamentId`,
- všechny relevantní `categoryId`,
- dostupnost importu,
- počet season hráčů,
- počet nalezených validních členských scorecard,
- hosty a nečleny,
- member mapping včetně historical/ignored IDs,
- STB shody a neshody,
- pickup/strokes shody a neshody,
- PAR/BIRDIE/EAGLE/HIO,
- konflikt s almanachem,
- konkrétní důkaz,
- provedenou opravu,
- otevřené položky.

Regresní test nebo zelené CI samo o sobě není kompletní datový audit. Test dokládá pouze invarianty, které skutečně kontroluje, na konkrétním commitu. Pokud nebyly importy a scorecardy projity po hráčích, audit musí být označen jako částečný/neověřený.

## 5. Známé historické případy

- 2019 Běřovice 24. 5. 2019: po ručním hledání Honzou nebyly nalezeny v ČGF. Bez nového důkazu nebo explicitního požadavku znovu nehledat.
- 2019 MAJKL CUP Loreta 8. 6. 2019: ČGF `tournamentId 1300102507`, `categoryId 116991`.
- 2025 Mstětice #1: potvrzené ČGF `tournamentId 1300139612`; výsledkovka/scorecardy nejsou dostupné. Nic nevymýšlet.
- 2025 Arnošt Wagner: `golferId 2051`, registrační číslo `05100928`; Barbora #3 historický host. Současné členství jej nesmí zpětně zahrnout do standings 2025 ani členských jamkových statistik. Wagnerovo členství v roce 2026 neanuluje jeho historické hostování v roce 2025.
- 2025 `golferId 168119` není KUNSTERS Jan Šíp a musí být ignorován; KUNSTERS Jan Šíp je `165216`.
- Tomáš Kliment historical `golferId 181073` mapuje na `175098`.
- Petr Garský s KUNSTERS nehrál.
- 2025 Marek Kracík, Konopiště Radecký #5: `tournamentId 1300142404`, `categoryId 10948`, `golferId 67223`, `memberId 09805544`. Ručně potvrzeny pickup jamky 2 a 4; `strokes:null`, `strokesNote:"x"`, `stb:34`, `total:12`, `place:6`. Bez nového důkazu neměnit.
- 2025 Tomáš Opatrný, finále #9 `1300145197`: ČGF brutto `officialScore:22`, netto `stbTotal:35`; season STB 35. Jamka 12: par 4, 2 rány, `relativeToPar:-2`, `type:EAGLE`; `eagles:1` je potvrzeno.
- 2025 #9 má minimálně známé relevantní ČGF kategorie `3253` a `3252`.
- 2026 #5 Bítozeves `1300148961`: Tomáš Polák (`golferId 39830`, reg `18001262`) byl na startovní listině, ale turnaje se nezúčastnil. `played:false` je správně a importní/startovní záznam se nesmí považovat za odehranou KUNSTERS scorecardu ani měnit na `played:true` jen kvůli CI.
- Sezonu 2026 lze použít jako modernější baseline s explicitnějšími bodovými komponentami/bonusy, ale její strukturu automaticky nezpětně nepřenášet do 2025 a starších sezon.

## 6. Headcovery

- Putovní headcovery evidujeme od sezony 2023.
- Tygříka získává vítěz KUNSTERS turnaje.
- Prasátko získává hráč s nejnižším Stablefordem.
- Při shodě použít tie-break platný v dané sezoně, nikoli automaticky dnešní pravidlo.
- Headcovery vycházejí z pořadí konkrétního turnaje, ne z celkových sezonních KUNSTERS bodů.

## 7. Testy, Actions a browser smoke

- U výsledku regresního testu uvést, zda byl test skutečně spuštěn, na jakém commitu a co přesně pokrývá.
- Browser smoke musí pokrývat všech 10 sezon 2017-2026 a všech 74 existujících turnajů: season+tournament routes, globální Previous/Next včetně cross-season hranic, 2024 #5 <-> #7 bez #6, HCP před/po sezoně, KUNSTERS body, headcovery od 2023, runtime/page/console/request/HTTP chyby a mobilní overflow.
- Při selhání GitHub Actions samostatně otevřít konkrétní workflow run a job, přečíst celý dostupný log a určit první skutečnou chybu včetně názvu kroku a relevantního výpisu. Samotný stav `failure` nestačí.
- Pro získání logu využít dostupné GitHub Actions/check API, detail jobu, log endpoint nebo browser nástroj. Diagnostiku neuzavírat po prvním neúspěšném způsobu přístupu.
- Log označit jako nedostupný až tehdy, když technicky selžou všechny dostupné přímé i alternativní cesty. V reportu přesně uvést vyzkoušené cesty a vrácené chyby.
- Nežádat automaticky Honzu o screenshot nebo zkopírování logu. Ruční zásah požadovat až jako poslední možnost po vyčerpání dostupných nástrojů.
- Nerozmělňovat rozdíl mezi selháním GitHubu a omezením prostředí. HTTP odpověď GitHubu, `url_policy_denied`, chybějící autentizace a chybějící nástroj jsou odlišné příčiny a musí být v reportu přesně pojmenovány.

## 8. Aktuální směr projektu: Historic statistics v2

- automatický výpočet KUNSTERS bodů ze scorecard,
- oddělení ČGF a KUNSTERS pořadí,
- přesné rozlišení PAR / BIRDIE / EAGLE / ALBATROS / HIO,
- člen / host / ostatní účastník,
- audit dokončených vs. škrtnutých jamek,
- historické headcovery napříč turnaji, sezonami, hráči, profily a rekordy,
- respektování dobových tie-breaků,
- responsive tabulky a stabilní navigace sezon/turnajů.

## 9. Kontrolní výstup

- Před zápisem interně určit rozsah, soulad, rizika a rozhodnutí. Nezdržovat Honzu dotazem, pokud jsou dostupné potřebné údaje a oprávnění.
- Po zápisu reportovat pouze skutečně potvrzený commit/SHA, změněné soubory, validace/testy/checky a jeden konkrétní další krok.
- Auditní report vracet per-turnaj, nikoli pouze jako obecné "audit prošel".
- Nikdy nevymýšlet chybějící HCP, scorecardy, pořadí ani historická pravidla.
