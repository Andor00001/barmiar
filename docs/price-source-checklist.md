# Adatminőség és új boltok

## Mit szabad egy kosárban összevetni?

- A **GVH Árfigyelőből** származó ár bolti ár; nem igazol webáruházi árat vagy készletet. Rendelési becslésnél ezt jelezzük. A Kifli csak kiszállításos; az Auchan kiegészítő webáruházi adata (sör, üdítő, csokoládé) nem kerül a fizikai bolti kosárba.
- A „Kívánság szerint” nézet hiányzó találatnál nem tesz másik terméket a kívánság helyére. A hat tételes minta pontosan az eredeti, 1,75 literes Coca-Colát kéri, nem a Zérót vagy a multipacket.
- Részösszegből nincs teljes kosaras megtakarítás vagy bolt–rendelés ítélet. A betétdíj nincs általánosan feldolgozva; a végösszeg nem bolti árajánlat. Az elérhetőség, az akció, a díj és a végösszeg a bolt oldalán ellenőrizendő.
- A rendelési minimumot és a kiszállítást külön számoljuk, a díjmodell becslés. A [Kifli hivatalos díjoldala](https://www.kifli.hu/oldal/szallitasi-dijak) kosár-, cím- és idősávfüggő feltételeket mutat. A [termékoldal](https://www.kifli.hu/110651-coca-cola-colaizu-szensavas-ueditoital) és az árlista eltérő árfelületet mutathat. Az [Auchan termékoldala](https://auchan.hu/shop/coca-cola-colaizu-szensavas-uditoital-175-l.p-839432) külön írja ki a visszaváltási díjat és hogy az ár online rendelésnél érvényes.

## Új üzlet bekapcsolási feltételei

1. Miként használható újra az adat? Hivatalos feed, dokumentált újraközlési feltételek vagy írásos engedély kell. A nyilvános oldal önmagában nem jóváhagyott import. Tiltás/bejelentkezési követelmény esetén nincs kerülőút.
2. Egy árrekordhoz tartozzon forrás-URL, adat és csatorna (bolt/online), ellenőrzés időpontja, üzlet vagy kiszállítási terület, érvényesség, elérhetőség (vagy nincs adat). Kártyás/kuponos vagy mennyiségi feltétel ne kerüljön feltétel nélküli árként a kosárba.
3. Elsőként GTIN (ha van), egyébként ellenőrzött márka, változat és kiszerelés. A termékár, a betétdíj, az egységár és a szállítás ne összekeverve érkezzen. Pontatlan vagy elavult ajánlat ne nyerjen.
4. A [COOP dátumozott termékoldala](https://www.coop.hu/akcios-termekek/) jó első ellenőrzési jelölt, de az üzlettípusok, Coop Klub, alkalmazás és darabszám feltételei eltérnek; országos napi árként nem használható. CBA/Príma, Reál második körben, csak üzleti vagy területi bontással. Ebben a változtatásban **nincs új bolti adatimport**.

Teszt: `node --test tests/basket-accuracy.test.mjs`. A tesztek szintetikus áradatokkal, külső bolt lekérése nélkül futnak.
