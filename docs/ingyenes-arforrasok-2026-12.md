# Ingyenes árforrások és a versenytársak megoldásai (2026. december 4.)

Cél: minél több valós ár, pénzkiadás nélkül. Csak olyan forrás kerül élesbe, amelyet a bolt nyilvánosan, robotnak is engedve közöl, és amelyről naponta legfeljebb néhány kéréssel olvasunk.

## Mi került be most
- **Coop heti akciók** (`scripts/extra.mjs` → `parseCoop`): https://www.coop.hu/akcios-termekek/ , a robots.txt engedi, napi 1 kérés. Kb. 170 termék hetente, érvényességi dátummal, kiszereléssel.
  - A Coop Klub-kártyás, kuponos és „X db vásárlása esetén” ár feltétele a terméknév végén áll; a feltétel nélküli ár a „régi ár”.
  - Feltételes Coop-ár nem lehet egy termékkör legjobb ára, csak az Akciók fülön látszik.
  - A Coop teljes árlistát nem közöl, ezért a cetli bolti szétosztásában nem szerepel (`np:1`, mint a Metro).
- **Akciós újságok oldal**: + Coop, CBA, Príma hivatalos ajánlatoldala (9 lánc).

## Megvizsgált, de nem használható (ingyen, tisztességesen)
| Forrás | Miért nem |
|---|---|
| GVH Árfigyelő további láncai | Az API csak 9 láncot ad (`/api/chain-stores`), ezeket már mind olvassuk, a hűségkártyás árral együtt. |
| CBA, Príma | Csak lapozható képes újság (`/aktualis-ajanlataink/`), szöveges árlista nincs. Csak link. |
| Tesco, Metro | A szerver robotot elutasít (403). Tesco/Spar újság marad heti kézi kiolvasás. |
| Spar | robots.txt mindent tilt. |
| Open Prices (Open Food Facts) | Szabad licencű, ingyenes API, de Magyarországról összesen ~38 ár van benne (2026. december). Később oda **beküldeni** érdemes a jóváhagyott olvasói fotókat (ingyenes fiók kell), olvasni nem. |
| Kifli.hu teljes kínálat | Ingyenes és a robots engedi, de a ~170 GVH-termékkörhöz kategóriánkénti párosítás kell; rossz párosítás félrevezető ár. Következő lépésnek jó, kis lépésekben. |

## Mit csinálnak a hasonló oldalak, és mi lehet a következő ingyenes lépés
- **GVH Árfigyelő**: bevásárlólista, térképes boltszűrő, bővülő termékkörök. → Nálunk megvan a cetli; a térképes szűrő nem kell, mert a GVH szerint a láncok ára többnyire országosan egységes.
- **Trolley (UK)**: árriasztás, árváltozás-történet, vonalkód-olvasás, „olcsóbb helyettesítő”. → A napi legjobb egységár-történet (`data/history.json`) már gyűlik; **elkészült 2026-12-05-én** az ingyenes, regisztráció nélküli „figyelt termékek” lista, böngészőben tárolva, e-mailes riasztás nélkül.
- **Flipp, Marktguru, Kimbino, újsággyűjtők**: minden lánc újságja egy helyen, a bevásárlólistához kötve. → Az Akciók fül ezt adja a Lidl, Penny, Aldi, Coop, Tesco, Spar ajánlataival; a CBA/Príma képes újság csak link.
- **Olvasói ár-fotók** (`price_reports` tábla): napi automatikus ellenőrzés; blokkfotóból legfeljebb 10 egyértelmű tétel kerülhet be.

Források: https://arfigyelo.gvh.hu/api/chain-stores ; https://prices.openfoodfacts.org/api/v1/prices?location__osm_address_country_code=HU ; https://www.coop.hu/robots.txt ; https://www.cba.hu/aktualis-ajanlataink/ ; https://www.trolley.co.uk/help-guide/how-do-i-setup-price-alerts/3672 ; https://trademagazin.hu/en/itt-a-bevasarlolista-mar-elerheto-az-uj-funkcio-az-arfigyeloben
