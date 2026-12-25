# Nemzetközi minták és mi lett belőlük (2026. december 25.)

| Minta | Mit csinál | Nálunk |
|---|---|---|
| [Which? (UK)](https://www.which.co.uk/reviews/supermarkets/article/supermarket-price-comparison-aPpYp9j1MFin) | Havonta közli, melyik lánc a legolcsóbb azonos termékek kosarával; csak az összehasonlítható tételek számítanak | `legolcsobb-bolt/`, naponta |
| [Trolley (UK)](https://www.trolley.co.uk/app/) | Ártörténet, árriasztás, menthető listák, vonalkód | Ártrend-ítélet, „N nap legjobb ára”, mentett cetlik; figyelés már volt |
| [Matpris (NO)](https://apps.apple.com/no/app/matpris/id6450923842) | Megmondja, tényleg jó-e az ár | „N nap legjobb ára”, „Most drágább a szokásosnál” |
| [eTilbudsavis (DK)](https://apps.apple.com/dk/app/etilbudsavis/id387585769) | Szórólapok egy helyen, kedvenc boltok, értesítés | Boltonkénti akcióoldalak érvényességgel, „Hamarosan indul” |
| [Bring! (CH/DE)](https://getbring.com/blog-posts/looking-for-an-smhaggle-alternative) | Közös, élőben frissülő lista | Link- és QR-megosztás van, élő közös lista nincs |
| [Heisse Preise (AT)](https://github.com/badlogic/heissepreise) | Nyílt árfigyelő, letölthető adat; a sajtó és a versenyhatóság is használta | `sajto/` naponta frissülő idézhető mondatokkal, `adatok/*.csv`, beágyazható kártya |
| [Checkjebon (NL)](https://github.com/supermarkt/checkjebon) | Kosár-összehasonlítás, a lista a böngészőben marad, blokkolvasás | A lista nálunk is a böngészőben él; saját betűk és QR-kód külső szolgáltató nélkül. Blokkolvasás nincs |
| [Kassalapp (NO)](https://play.google.com/store/apps/details?id=no.kassal.app) | Vonalkód, kedvencek, bolttérkép | Kimaradt (lásd lent) |
| [Osztrák versenyhatóság (BWB) tanulmánya](https://www.bwb.gv.at/fileadmin/user_upload/Focus_paper_on_secort_inquiry_into_food_industy_-_Price_comparison_platforms.pdf) | Az ár-összehasonlítók fő gondjai: termékpárosítás, akciós és listaár, a webes gyűjtés jogi bizonytalansága | Félrepárosítás elleni szabályok és teszt; forrás minden oldalon |
| Budget Bytes (US) – csak keresési találatból ismerjük, az oldalt nem olvastuk el | Étel ára adagonként | `mennyibe-kerul/`: 12 étel ára 4 főre |

## Ami most kimaradt, és miért
- **Vonalkód-olvasás**: a GVH-adatból átvett termékeknél nincs vonalkódunk, így nem lenne mihez párosítani.
- **E-mailes vagy push értesítés**: szerveroldali küldés, feliratkozás-kezelés és adatkezelési döntés kell hozzá.
- **Élőben közös lista**: szerveroldali tárolás és hozzáférés-kezelés kell hozzá.
