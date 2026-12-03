# Coop-próba: egy bolt, ellenőrizhető árak

**Állapot, 2026. december 3.: előkészítés.** Nincs adathozzáférési vagy újraközlési engedély igazolva, nincs éles bekötés. Az ajánlatoldalra mutató külső link nem engedély árak átvételére.

## Kijelölt próbaüzlet

- [Coop Szuper, Zugló](https://www.coop.hu/uzlet/1041823), 1148 Budapest, Nagy Lajos király útja 100., üzletazonosító: **1041823**. Üzemeltető CO-OP STAR KERESKEDELMI ZRT., áruszállító TISZA-COOP ZRT. / CO-OP STAR. A bolt adatlapja Coop Klubot, mobilkupon-beváltást és REpontot is jelöl. Ezek nem igazolják egy adott termék vagy akció részvételét.
- [Coop Mini, Budaörs](https://www.coop.hu/uzlet/1035836), Napsugár sétány 1., **1035836**: eltérő üzlettípus, üzemeltető és raktár. A megvizsgált adatlapon nincs elérhető újság; nem használható a zuglói ár helyettesítésére.
- A [Coop hivatalos ajánlatkereső](https://www.coop.hu/ajanlatkereso2/) külön kezel országos, régiós, Mini és Szuper Plusz ajánlatokat. A [központi termékoldalon](https://www.coop.hu/akcios-termekek/) a 2,25 l-es Coca-Cola nem egyezés a mintacetli 1,75 l-es eredeti Coca-Colájával, a feltüntetett visszaváltási díj pedig külön tétel. Ezek ellenőrző esetek, nem importálandó árak. Országos címke alapján sem feltételezünk üzletszintű érvényességet.

## Mit kell igazolni az indulás előtt?

1. Az illetékes adatgazda által jóváhagyott CSV/JSON vagy más adatátadás az adott üzletre (írásos engedély: mezők, látható felületek, frissítés és megszüntetés). Addig minden ár csak a kereskedő oldalán látható.
2. Mezők: üzletazonosító, forrásURL és változat, lekérés időbélyege, aktív időszak kezdete/vége (Europe/Budapest), csatorna, cikkszám/GTIN, pontos termékváltozat és nettó csomagméret, egység, csomagonkénti bruttó ár, külön betétdíj vagy kifejezett nulla, minimum darabszám és teljes kötelező ár, klub/kupon/balansz feltétele, készletjelzés vagy „ismeretlen”.
3. Üzletben ellenőrzött kontrollminták ugyanazon a napon, legalább két egymást követő ajánlati ciklusban. Legyen külön normál, klubos, kuponos és többdarabos eset; ha az üzlet már küld hivatalos árlistát, abból csak engedélyezett tételek szerepelhetnek. Két ellenőrzés között 24 órát meghaladó forráscsend vagy visszavonás esetén az adott ár nem rangsorolható, akkor sem, ha a katalógus még aktív.
4. A mintacetli hat sora: tej, kenyér, tejföl, párizsi, zsemle, eredeti Coca-Cola 1,75 l. Hiányzó sor látszik, nem számít nullának. Teljes kosár csak 6/6 megfelelő tételnél; készlet nélkül az ár nem készletígéret. A próba bolti, nem házhozszállítási.

## Kötelező átvételi esetek

| Eset | Elfogadási feltétel |
| --- | --- |
| 1041823 igazolt forrás, helyes időszak, teljes adatsor | Ezen az üzleten, bolti csatornán megjelenhet |
| 1035836 vagy nincs üzlethez kötött igazolás | Nem kerül a zuglói kosárba |
| Holnapi, lejárt vagy 24 órán túl nem ellenőrzött forrás | Nem kerül a mai rangsorba |
| „Szuper Plusz” vagy csak másik raktárkörzetre érvényes sor | Nem kerül a Coop Szuper kosarába |
| Coca-Cola Zero, 2,25 l vagy 2×1,75 l egyetlen 1,75 l rendeléséhez | Nem helyettesíti a pontos tételt |
| Minimum két darab, klubkártya vagy mobilkupon | Csak teljesíthető feltétellel; a teljes fizetendőt mutatjuk |
| Visszaváltási díj nem igazolt | Nem jelenhet meg pontos összegként; külön jelzés és nincs teljes kosár-összevetés |
| 5/6 tétel | Csak részösszeg, nincs megtakarítási vagy rendelési rangsor |

**Döntési pont:** a zuglói bolt adatait csak megfelelő forrásengedéllyel és a fenti teszt teljesülésekor vezetjük be. Enélkül kizárólag külső ajánlati link.
