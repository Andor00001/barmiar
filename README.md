# Bármiár

Bevásárlólista-optimalizáló: megmondja, melyik boltból mit érdemes venni vagy rendelni, és mennyit spórolsz vele.
Élő oldal: https://barmiar.hu/

## Mi hol van
- `index.html` – a teljes alkalmazás (kosárbontó, cetli, akciók, boltok, beépíthető kalkulátor).
- `scripts/update.mjs` – napi árfrissítés a GVH Árfigyelő nyilvános adataiból. Ebből készül a `data/prices.json`, a `hol-olcsobb/` keresőbarát aloldalak és a `sitemap.xml`.
- `.github/workflows/prices.yml` – naponta kétszer magától lefuttatja a frissítést.
- `manifest.webmanifest`, `sw.js`, `icon*` – ettől tehető ki a telefon kezdőképernyőjére, és ettől nyílik meg térerő nélkül.
- `adatkezeles.html` – adatkezelési tájékoztató (tervezet, kiegészítendő).

## Saját domain (barmiar.hu) rákötése
1. A repó Settings → Pages → Custom domain mezőjébe: `barmiar.hu`.
2. A domain DNS-ében a GitHub Pages címeire kell mutatni (A rekordok: 185.199.108.153, .109.153, .110.153, .111.153).
3. A `.github/workflows/prices.yml` fájlban a `SITE_URL` értékét át kell írni `https://barmiar.hu/`-ra.

## Regisztráció és átkattintás-mérés
A `signups` és `outbound_clicks` táblák a `barmiar` Supabase-projektben vannak. A böngésző csak beírni tud, olvasni nem.


## 2026. novemberi bővítés

- **Cetli a főoldal tetején**: jegyzettömb, pipálható tételek, egy gombos ár-összehasonlítás.
- **Két lista**: „Legjobb áron” és „Kívánság szerint” (a felírt márka, termék pontos ára). Ehhez a `data/products.json` tartalmazza mind a ~15 600 terméket.
- **Termékkereső** (`#termekek`, illetve `?q=keresőszó`).
- **Akciók fül**: az összes ma jelentett akció, boltra, kategóriára szűrve; keresőknek a naponta generált `akciok/` oldalak.
- **Kiszállítás**: boltonként szerkeszthető minimum, díj és ingyenes határ; Kifli.hu és Metro feltételei (áradat nélkül).
- **Teljesen ingyenes indulás**: a bevásárlólista-összehasonlítás regisztráció és kvóta nélkül használható. A meglévő regisztrációs infrastruktúra megmaradt, de az összehasonlításkor nem hívódik meg.
- **MI-asszisztenseknek**: `llms.txt` és bővített `robots.txt`. Fotók: Unsplash (szabad felhasználású).

## Kiegészítő árforrás (2026-11-12)

- `scripts/extra.mjs`: sör, csokoládé, üdítő (7 termékkör) a Kifli.hu és az Auchan nyilvános webáruházából.
- Naponta legfeljebb egyszer kérdez, névvel azonosított robotként, kb. 60 kéréssel; ha egy bolt elutasít, aznap leáll. Ami nem jön meg, legfeljebb 3 napig a legutóbbi árral látszik.
- A Tesco webáruháza robotot nem enged be, a Spar mindent tilt: ezeket nem olvassuk.
- A számítás valós kiszerelésekkel dolgozik: annyi csomag ára, amennyi a kért mennyiséghez kell.
- Egyelőre minden ingyenes, és az ár-összehasonlításhoz nem kell regisztráció.

## Akciós újságok, automatikus beszerzés – ellenőrzött megközelítés (2026-11-17)

- Új `ujsagok.html`: a Lidl, ALDI és Tesco hivatalos újságoldalaira vezető, ingyenes belépési pontok; nem tünteti fel az ottani PDF-eket saját tulajdonként vagy saját automatikus feldolgozásként.
- Hivatalos források: https://www.lidl.hu/c/szorolap/s10013623 ; https://www.aldi.hu/online-akcios-ujsag ; https://www.tesco.hu/akciok/katalogusok . Az egyes oldalakon megjelennek a kiadványok érvényességi idői. Az aktuális PDF-URL-ek változhatnak.
- A meglévő `scripts/extra.mjs` továbbra is **termékszintű** automatikus ajánlatokat olvas Lidl, Penny, ALDI forrásból; az `update.mjs` a GVH napi áraival dolgozik. **Nem készült** teljes PDF/újság OCR import vagy Tesco/Spar automatikus feldolgozás.
- További fejlesztés előtt forrásonként dokumentálandó: hivatalos feed vagy újraközlési engedély; robothozzáférés; megjelenési ütemezés; forrásdátum és érvényesség; hibás ár eszkalációja. Ne kerüljön publikálásra AI-által becsült ár.
- Javasolt REA AI feladat: adatforrások és hibajelzések elemzése, de emberi/automatikus validációs kapuval. Javasolt Artcraft feladat: eredeti arculati kiegészítők és közösségi kreatívok, nem megtévesztő ár- vagy termékfotók készítése.
- A PR közzététele előtt ellenőrizendő: a regisztráció nélküli első és második cetli; mobil navigáció; szűrés; hivatalos linksor; `node scripts/update.mjs` sikeres futása; az előálló sitemap és llms.txt; a korábban telepített PWA cache frissítése.

## Coop heti akciók és ingyenes forrásvizsgálat (2026-12-04)

- A `scripts/extra.mjs` naponta egyszer a Coop nyilvános akciós oldalát is olvassa (kb. 170 ajánlat, érvényességgel). A kártyás, kuponos és többdarabos ár feltétele a terméknév mellett látszik.
- A Coop csak az Akciók fülön szerepel, a bolti szétosztásban nem, mert teljes árlistát nem közöl.
- Az `ujsagok.html` 9 lánc hivatalos oldalára mutat (új: Coop, CBA, Príma).
- Részletek, elvetett források és versenytársak: `docs/ingyenes-arforrasok-2026-12.md`.

## Figyelt termékek (2026-12-05)

- A termékkeresőben és az akciók között a „☆ Figyelem” gombbal bármelyik termék megjelölhető (legfeljebb 40).
- A lista a böngészőben él (`S.watch`, localStorage), regisztráció, e-mail és szerver nélkül. Költsége nincs.
- A napi áradat betöltésekor a böngésző összeveti a legjobb árat az utoljára látottal. Árcsökkenésnél jelzés jelenik meg a főoldal tetején és a Termékek menüponton; a `#figyelt` link a listára visz.
- Bejegyzésenként legfeljebb 8 árváltozást őrzünk meg (dátum, legjobb ár, bolt). A szórólap-ajánlatok nem figyelhetők, mert hetente más néven jelennek meg.


## Napi kimutatások, látható érvényesség, mobil felület (2026-12-25)

- `scripts/insights.mjs` (teszt: `scripts/insights.test.mjs`): láncok napi ártörténete (`data/chain-history.json`, legfeljebb 60 nap), adatkiesés felismerése, mintakosár, heti árváltozás, ártrend-ítélet.
- Új, naponta épülő oldalak: `legolcsobb-bolt/` (azonos tételek boltonként; csak az számít, ami minden összehasonlított láncnál megvan) és `arvaltozas/` (láncon belüli heti változás; a 60%-nál nagyobb ugrás kimarad).
- `akciok/<bolt>/`: a szórólap-ajánlatok is szerepelnek, érvényességgel; a kilenc fő bolt oldala akkor sem tűnik el, ha aznap nincs jelentett akció.
- Szórólap-ajánlat csak az érvényességi idejében számít mainak. A később induló külön, „Hamarosan indul” szűrőben látszik. A szabály két helyen él (`flyerState` a `scripts/extra.mjs`-ben, `flyState` az `index.html`-ben), teszt ellenőrzi, hogy egyeznek.
- Ha egy lánc adata kiesik a GVH-forrásból, azt a `data/prices.json` `gaps` mezője jelzi, és az oldal kiírja.
- Cetli: „N nap legjobb ára” jelzés (`data/history.json`), mentett cetlik (böngészőben, legfeljebb 12), megosztható megtakarítás-kép (a cetli tartalma nem kerül rá).
- Heti kézi kiolvasásnál a `data/flyers_manual.json` még érvényes tételeit meg kell tartani, nem felülírni.
- Nemzetközi minták és a kihagyott ötletek: `docs/nemzetkozi-mintak-2026-12.md`.

## Lista, összehasonlítás, választás (2026-12-25)

- **Sorrend**: először a lista készül el (`S.ready` hamis), utána jön az összehasonlítás, végül a vásárlási mód (`S.way`: `egy`, `tobb`, `hazhoz`, `mix`), mindegyik a saját végösszegével.
- **Hozzáadás**: gépelés közben találatok árral; „Hozzáad” gomb; az androidos sortörésként érkező Enter is hozzáad. A kész listák hozzáadnak, nem cserélnek. Törlés, ürítés, lista-hozzáadás visszavonható.
- **Mennyiség**: tételenként darab, g, dkg, kg, ml, dl, l, m vagy csomag. Kilós árunál a darabot átlagsúlyból becsüljük (`PIECE`). Csak a kimérve kapható áru osztható (`weighed`), a csomagolt egész csomag.
- **Nincs félreárazás**: ha a felírt összetett szó más dolog (például mogyoróvaj, édesburgonya), és nincs rá árunk, nem a hasonló termék árát kapja.
- **Új termékkörök** (`scripts/extra.mjs`, Auchan és Kifli.hu): koktélparadicsom, fürtös paradicsom, lila hagyma, kaliforniai és kápia paprika, csiperkegomba, szőlő, cukkini, padlizsán.
- Teszt: `scripts/app.test.mjs`.

## Bővített termékkör, ételárak, sajtóanyag (2026-12-25)

- `scripts/extra-more.mjs`: kb. 50 további hétköznapi termékkör (majonéz, ketchup, só, bor, chips, macskaeledel, hipó…) az Auchan és a Kifli.hu oldaláról. Az alapkör naponta frissül, a bővített kör két naponta, futásonként legfeljebb 35 (`ROTATE`, `dueToday`). Mindent egyszerre: `FORCE_EXTRA=1`.
- `scripts/dishes.mjs`: 12 étel ára 4 főre, a felhasznált mennyiségből (`mennyibe-kerul/`). Ha egy hozzávalónak nincs ára, az étel aznap kimarad.
- `sajto/`, `adatok/mintakosar.csv`, `adatok/heti-arvaltozas.csv`, `beagyazas/legolcsobb-bolt/` (noindex): idézhető és beágyazható adatok, naponta épülnek.
- Félrepárosítás ellen: `OTHER` szólista az `index.html`-ben (egybe és két szóba írva is, pl. „vaníliás cukor”). Elütésnél az első betűnek egyeznie kell.
- „Mindegy, a legjobbat kérem”: a plusz megálló árával (`S.stop`) is számol, ezért forintban drágább lehet a „Több boltba” módnál; ezt az oldal kiírja.
- Betűtípus és QR-kód saját tárhelyről (`fonts/`, `vendor/`), nem külső szolgáltatótól. `404.html`: kereshető hibaoldal.
