// Bármiár – napi árfrissítés a GVH Árfigyelő nyilvános adataiból.
// Futtatás: node scripts/update.mjs   (Node 20+, külső csomag nélkül)
// Kimenet: data/prices.json, data/products.json, data/history.json, hol-olcsobb/**, akciok/**, llms.txt, robots.txt, sitemap.xml
import { writeFile, readFile, mkdir, rm } from 'node:fs/promises';
import { fetchExtra, fetchFlyers, flyerAppliesToday, flyerState } from './extra.mjs';
import { DISHES, dishCost } from './dishes.mjs';
import { basketOn, basketWins, dataGaps, priceVerdict, recordDay, weeklyChanges } from './insights.mjs';

const API = 'https://arfigyelo.gvh.hu/api';
const SITE = (process.env.SITE_URL || 'https://barmiar.hu/').replace(/\/?$/, '/');
const CHAINS = {
  '55b678e0-4e02-49d7-86da-ba6fba862a7e': 'aldi', 'e9cc63fd-52e0-4c1e-ba8d-d135d7285c63': 'auchan',
  'f95031d8-84a5-4edf-b4fa-18b2cbae2ea1': 'lidl', '53b66cb6-a24f-420d-9861-d38757467d07': 'penny',
  '3ccc9f35-604c-4ccf-8376-64822ce4bc70': 'spar', '792ea257-0af9-4588-ada7-81bd96c96400': 'tesco',
  '555f7e7c-8229-4f4f-ba60-450925a5b308': 'dm', '41e81400-3e3d-47b4-84f7-7dce01cc9b43': 'rossmann',
  'e313905a-b57e-4016-b4d2-1d1f45e53157': 'muller',
};
const TITLE_FOCUS = new Set(['tojas', 'fokhagyma', 'eper', 'csirkemellfile']);
const CHAIN_NAMES = { kifli: 'Kifli.hu', aldi: 'Aldi', auchan: 'Auchan', lidl: 'Lidl', penny: 'Penny', spar: 'Spar', tesco: 'Tesco', dm: 'dm', rossmann: 'Rossmann', muller: 'Müller', coop: 'Coop' };
// kategória-azonosító: [rövid név, keresőszavak ékezet nélkül]
const CAT = {
  1: ['Friss tej 2,8%', 'tej,friss tej,esl tej'], 2: ['Friss tej 1,5%', 'tej 1.5,zsirszegeny tej,felzsiros tej'],
  3: ['UHT tej 2,8%', 'uht,uht tej,tartos tej'], 4: ['UHT tej 1,5%', 'uht 1.5,uht tej 1.5'],
  5: ['Tejföl 20%', 'tejfol'], 6: ['Tejföl 12%', 'tejfol 12'], 7: ['Natúr joghurt', 'joghurt,natur joghurt'],
  8: ['Kefir', 'kefir'], 9: ['Tehéntúró', 'turo,tehenturo'], 84: ['Gyümölcsjoghurt', 'gyumolcsjoghurt,gyumolcs joghurt'],
  10: ['Trappista sajt (tömb)', 'sajt,trappista'], 105: ['Trappista sajt (darabolt)', 'darabolt trappista,darabolt sajt'],
  106: ['Trappista sajt (szeletelt)', 'szeletelt sajt,szeletelt trappista'], 107: ['Ementáli', 'ementali'], 108: ['Cheddar', 'cheddar'],
  109: ['Gouda', 'gouda'], 110: ['Edami', 'edami'], 111: ['Camembert', 'camembert,camambert'], 112: ['Brie', 'brie'], 113: ['Feta', 'feta'],
  114: ['Mozzarella', 'mozzarella'], 115: ['Ömlesztett sajt', 'omlesztett sajt,omlesztett,kenheto sajt'],
  11: ['Margarin', 'margarin'], 12: ['Vaj', 'vaj,teavaj'], 13: ['Vajkrém', 'vajkrem'], 63: ['Sütőmargarin', 'sutomargarin'],
  14: ['Tojás', 'tojas'], 81: ['Főzőtejszín', 'fozotejszin,tejszin'], 82: ['Habtejszín', 'habtejszin'], 116: ['Túródesszert', 'turodesszert,turo rudi,turorudi'],
  15: ['Sertéscomb', 'sertescomb'], 16: ['Sertéskaraj', 'karaj,serteskaraj,sertes'], 85: ['Darált sertéshús', 'daralt hus,daralt,daralthus,daralt sertes'],
  118: ['Sertésoldalas', 'oldalas'], 119: ['Sertéstarja', 'tarja'], 17: ['Egész csirke', 'egesz csirke,tyuk'],
  18: ['Csirkemellfilé', 'csirkemell,csirkemellfile,csirke'], 19: ['Csirkecomb', 'csirkecomb,csirke comb'], 20: ['Csirkeszárny', 'csirkeszarny'],
  21: ['Pulykamellfilé', 'pulykamell,pulyka'], 64: ['Marhalábszár', 'marhalabszar,marha,marhahus'], 86: ['Darált marhahús', 'daralt marha,daralt marhahus'],
  87: ['Fehérpecsenye', 'feherpecsenye'], 22: ['Sertészsír', 'zsir,serteszsir'], 23: ['Virsli', 'virsli'], 24: ['Párizsi', 'parizsi'],
  25: ['Téliszalámi', 'szalami,teliszalami'], 26: ['Pulykamell sonka', 'pulykasonka,pulykamell sonka'], 27: ['Sonka', 'sonka,felvagott'],
  88: ['Szárazkolbász', 'kolbasz,szarazkolbasz'], 89: ['Császárszalonna', 'csaszarszalonna,bacon'], 90: ['Kolozsvári szalonna', 'szalonna,kolozsvari'],
  91: ['Pontyszelet', 'ponty'], 92: ['Harcsafilé', 'harcsa'], 93: ['Tengeri halfilé', 'hal,halfile,tengeri hal'],
  28: ['Alma', 'alma'], 29: ['Körte', 'korte'], 30: ['Eper', 'eper,foldieper'], 31: ['Banán', 'banan'], 32: ['Citrom', 'citrom'], 33: ['Narancs', 'narancs'],
  34: ['Paradicsom', 'paradicsom'], 35: ['Zöldpaprika', 'paprika,zoldpaprika'], 36: ['Sárgarépa', 'repa,sargarepa'], 37: ['Petrezselyemgyökér', 'petrezselyem,feherrepa'],
  38: ['Uborka', 'uborka,kigyouborka'], 39: ['Fokhagyma', 'fokhagyma'], 40: ['Vöröshagyma', 'hagyma,voroshagyma'], 41: ['Burgonya', 'krumpli,burgonya'],
  42: ['Újburgonya', 'ujkrumpli,ujburgonya'], 43: ['Fejes káposzta', 'kaposzta'], 44: ['Kelkáposzta', 'kelkaposzta'], 45: ['Karfiol', 'karfiol'],
  97: ['Brokkoli', 'brokkoli'], 59: ['Fagyasztott zöldborsó', 'borso,zoldborso'], 60: ['Hasábburgonya', 'hasabburgonya,sult krumpli,sultkrumpli'],
  98: ['Fagyasztott brokkoli', 'fagyasztott brokkoli'], 46: ['Fehér kenyér', 'kenyer,feher kenyer'], 47: ['Félbarna kenyér', 'felbarna kenyer,felbarna,barna kenyer'],
  48: ['Teljes kiőrlésű kenyér', 'teljes kiorlesu kenyer,teljes kiorlesu'], 49: ['Rozsos kenyér', 'rozskenyer,rozsos kenyer'], 94: ['Zsemle', 'zsemle'],
  50: ['Száraztészta', 'teszta,szarazteszta,spagetti'], 58: ['Háztartási keksz', 'keksz'], 51: ['Napraforgó étolaj', 'olaj,etolaj,napraforgo'],
  52: ['Finomliszt', 'liszt,finomliszt'], 53: ['Rétesliszt', 'retesliszt'], 54: ['Kristálycukor', 'cukor,cukr,kristalycukor'], 55: ['Porcukor', 'porcukor'],
  120: ['Extra szűz olívaolaj', 'olivaolaj,oliva'], 121: ['Olívapogácsa-olaj', 'olivapogacsa'], 56: ['Csemegekukorica-konzerv', 'kukorica,kukoricakonzerv'],
  57: ['Csemegeuborka', 'csemegeuborka,savanyu uborka'], 61: ['Narancslé', 'narancsle,gyumolcsle'], 62: ['Almalé', 'almale'], 67: ['Ásványvíz', 'viz,asvanyviz,asvany viz'],
  95: ['Rizs', 'rizs'], 96: ['Lencse', 'lencse'], 100: ['Földimogyoró', 'mogyoro,foldimogyoro'], 101: ['Őrölt kávé', 'kave,orolt kave'], 102: ['Tea', 'tea,gyumolcstea,fuves tea,filteres tea'],
  122: ['Szemes kávé', 'szemes kave'], 103: ['Kakaópor', 'kakao,kakaopor'], 104: ['Kakaópor (20–22%)', 'holland kakao'],
  68: ['Növényi ital', 'novenyi ital,zabital,zabtej,novenyi tej,mandulatej'], 69: ['Laktózmentes tej', 'laktozmentes tej'],
  79: ['Gluténmentes kenyér', 'glutenmentes kenyer'], 80: ['Gluténmentes tészta', 'glutenmentes teszta'], 99: ['Gluténmentes liszt', 'glutenmentes liszt'],
  123: ['Bébiétel', 'bebietel'], 124: ['Tej- és gabonapép', 'tejpep,gabonapep'], 125: ['Tápszer', 'tapszer'], 142: ['Babasampon', 'babasampon'],
  144: ['Babafürdető', 'babafurdeto,babatusfurdo'], 150: ['Babatestápoló', 'babatestapolo'], 163: ['Hintőpor', 'hintopor'],
  161: ['Pelenka', 'pelenka,pelus,nadragpelenka'], 162: ['Bugyipelenka', 'bugyipelenka'],
  126: ['WC-papír', 'wc papir,wcpapir,wc-papir,wc,toalettpapir,vecepapir'], 127: ['Papírtörlő', 'papirtorlo,keztorlo,konyhai torlo'],
  128: ['Papír zsebkendő', 'zsebkendo,papirzsebkendo'], 129: ['Alufólia', 'alufolia,folia'], 130: ['Mosópor', 'mosopor'],
  131: ['Folyékony mosószer', 'mososzer,mosogel,folyekony mososzer'], 132: ['Mosókapszula', 'mosokapszula,mosogelkapszula'], 133: ['Öblítő', 'oblito'],
  134: ['Mosogatószer', 'mosogatoszer,mosogato'], 135: ['Mosogatógép-tabletta', 'mosogatogep tabletta,tabletta,gepi mosogato'],
  136: ['Súrolószer', 'suroloszer,surolo'], 137: ['Általános tisztítószer', 'tisztitoszer,altalanos tisztito'],
  138: ['Folyékony szappan', 'folyekony szappan'], 139: ['Szappan', 'szappan'], 140: ['Kézfertőtlenítő', 'kezfertotlenito'], 141: ['Sampon', 'sampon'],
  143: ['Tusfürdő', 'tusfurdo'], 145: ['Fogkrém', 'fogkrem'], 146: ['Gyerekfogkrém', 'gyerek fogkrem,gyermek fogkrem'], 147: ['Fogkefe', 'fogkefe'],
  148: ['Gyerekfogkefe', 'gyerek fogkefe,gyermek fogkefe'], 149: ['Testápoló', 'testapolo'], 151: ['Golyós dezodor', 'golyos dezodor,golyos deo'],
  152: ['Izzadásgátló stift', 'stift'], 153: ['Dezodor', 'dezodor,deo'], 154: ['Eldobható borotva', 'borotva'], 155: ['Borotvabetét', 'borotvafej,borotvabetet'],
  156: ['Borotvahab', 'borotvahab'], 157: ['Borotvazselé', 'borotvazsele'], 158: ['Egészségügyi betét', 'betet,egeszsegugyi betet'],
  159: ['Tisztasági betét', 'tisztasagi betet'], 160: ['Tampon', 'tampon'],
};
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9.\s-]/g, ' ').replace(/\s+/g, ' ').trim();
const slugify = s => norm(s).replace(/[.\s]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ft = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Ft';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function get(path) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(API + path, { headers: { 'User-Agent': 'barmiar.hu arfrissito (napi 1 futas)', Accept: 'application/json' } });
      if (r.ok) return await r.json();
      if (r.status === 404) return null;
    } catch (e) { /* újrapróbáljuk */ }
    await sleep(1500 * (i + 1));
  }
  throw new Error('Nem érhető el: ' + path);
}
const typ = (c, t) => c.prices.find(p => p.type === t);

const tree = (await get('/categories')).categories;
const leaves = [];
(function walk(nodes, group) { for (const n of nodes) { if (n.categoryNodes.length) walk(n.categoryNodes, group || n.name); else leaves.push({ id: n.id, name: n.name, group }); } })(tree, null);

const cats = []; const slugs = new Set(); let productCount = 0;
// az összes termék a termékkeresőhöz és a „Kívánság szerint” listához: [név, kategória, kiszerelés, árak láncsorrendben(, eltérő egység)]
const ORDER = ['lidl', 'aldi', 'penny', 'tesco', 'auchan', 'spar', 'dm', 'rossmann', 'muller', 'kifli', 'coop'];
const allProducts = [];
for (const leaf of leaves) {
  let products = [], off = 0, total = Infinity;
  while (off < total && off < 1000) {
    const d = await get(`/products-by-category/${leaf.id}?limit=100&offset=${off}`);
    if (!d || !d.products.length) break;
    total = d.count ?? d.products.length; products = products.concat(d.products); off += d.products.length;
    await sleep(120);
  }
  if (!products.length) continue;
  productCount += products.length;
  const unitCount = {}; for (const p of products) unitCount[p.unit] = (unitCount[p.unit] || 0) + 1;
  const unit = Object.entries(unitCount).sort((a, b) => b[1] - a[1])[0][0];
  const same = products.filter(p => p.unit === unit && parseFloat(p.packaging) > 0);
  const packCount = {}; for (const p of same) { const k = parseFloat(p.packaging); packCount[k] = (packCount[k] || 0) + 1; }
  const ref = +Object.entries(packCount).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
  const offers = {};
  for (const p of same) {
    const pack = parseFloat(p.packaging), typical = pack >= ref * 0.4 && pack <= ref * 2.5;
    for (const c of p.pricesOfChainStores) {
      const chain = CHAINS[c.id]; if (!chain) continue;
      const normal = typ(c, 'NORMAL'), disc = typ(c, 'DISCOUNTED'), loy = typ(c, 'LOYALTY'), every = disc || normal;
      if (!every || !(every.unitAmount > 0)) continue;
      const o = offers[chain] || (offers[chain] = { all: [], typ: [] });
      const e = { n: p.name.replace(/\s+/g, ' ').trim(), k: pack, p: Math.round(every.amount), u: +every.unitAmount.toFixed(2) };
      if (disc && normal && normal.amount > disc.amount) e.w = Math.round(normal.amount);
      const l = loy && loy.unitAmount > 0 && loy.unitAmount < every.unitAmount ? { n: e.n, k: pack, p: Math.round(loy.amount), u: +loy.unitAmount.toFixed(2) } : null;
      (typical ? o.typ : o.all).push({ e, l });
    }
  }
  // a láncok néha eltérő egységben töltik fel ugyanazt (tekercs vs. lap): a kiugró egységárakat kiszűrjük
  const us = Object.values(offers).flatMap(v => v.typ.map(x => x.e.u)).sort((a, b) => a - b);
  const med = us.length ? us[Math.floor(us.length / 2)] : 0;
  const sane = x => !med || (x.e.u >= med * 0.3 && x.e.u <= med * 4);
  const o = {};
  for (const [chain, v] of Object.entries(offers)) {
    let pool = v.typ.filter(sane);
    if (!pool.length) pool = v.all.filter(x => sane(x) && x.e.k >= ref * 0.1 && x.e.k <= ref * 10);
    if (!pool.length) continue;
    const best = pool.reduce((a, b) => (b.e.u < a.e.u ? b : a)).e;
    const bl = pool.filter(x => x.l && (!med || x.l.u >= med * 0.25)).map(x => x.l).reduce((a, b) => (!a || b.u < a.u ? b : a), null);
    o[chain] = bl && bl.u < best.u ? { ...best, l: bl } : best;
  }
  if (!Object.keys(o).length) continue;
  const meta = CAT[leaf.id] || [leaf.name, norm(leaf.name)];
  let slug = slugify(meta[0]); while (slugs.has(slug)) slug += '-' + leaf.id; slugs.add(slug);
  // a terméknevek gyakori szavai: ebből talál az oldal kapcsolódó termékkört ahhoz, amire nincs pontos ár
  const wc = {};
  for (const p of products) for (const w of new Set(norm(p.name).split(' '))) if (w.length >= 4 && !/\d/.test(w)) wc[w] = (wc[w] || 0) + 1;
  const words = Object.entries(wc).filter(([, n]) => n >= 2 || products.length < 12).sort((a, b) => b[1] - a[1]).slice(0, 50).map(([w]) => w);
  cats.push({ id: leaf.id, n: meta[0], f: leaf.name, g: leaf.group, s: slug, u: unit, r: ref, k: meta[1].split(','), c: products.length, w: words, o });
  for (const p of products) {
    const pr = new Array(ORDER.length).fill(0), was = new Array(ORDER.length).fill(0); let any = false, anyW = false;
    for (const c of p.pricesOfChainStores) {
      const chain = CHAINS[c.id]; if (!chain) continue;
      const disc = typ(c, 'DISCOUNTED'), normal = typ(c, 'NORMAL'), every = disc || normal; if (!every || !(every.amount > 0)) continue;
      const j = ORDER.indexOf(chain); pr[j] = Math.round(every.amount); any = true;
      // akció: csak hihető mértékű (5–80%) kedvezményt jegyzünk fel
      if (disc && normal && normal.amount > disc.amount * 1.05 && disc.amount > normal.amount * 0.2) { was[j] = Math.round(normal.amount); anyW = true; }
    }
    if (!any) continue;
    const row = [p.name.replace(/\s+/g, ' ').trim(), leaf.id, parseFloat(p.packaging) || 0, pr, p.unit !== unit ? p.unit : 0];
    if (anyW) row.push(was);
    allProducts.push(row);
  }
}
if (cats.length < 100) throw new Error('Túl kevés kategória érkezett (' + cats.length + '), nem írom felül az adatokat.');
const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Budapest' });
await mkdir('data', { recursive: true });
// ---- kiegészítő forrás (sör, csokoládé, üdítő): naponta egyszer kérdezzük, a nap többi futása a reggeli adatot viszi tovább ----
let oldCats = [], oldRows = [];
try { oldCats = JSON.parse(await readFile('data/prices.json', 'utf8')).cats.filter(c => c.x); oldRows = JSON.parse(await readFile('data/products.json', 'utf8')).p.filter(r => r[1] >= 9000); } catch { /* első futás */ }
// heti szórólap-ajánlatok (Lidl, Penny, Aldi honlapja): szintén naponta egyszer
let fly = { updated: '', items: [] };
try { fly = JSON.parse(await readFile('data/flyers.json', 'utf8')); if (fly.auto) fly.items = fly.auto; } catch { /* első futás */ }
// kézzel (heti feladatban) kiolvasott szórólap-árak, pl. Tesco, Spar: [bolt, név, mennyiség, egység, ár, régi ár, érvényesség+forrás, lejárat (ÉÉÉÉ-HH-NN)]
let manual = [];
try { manual = (JSON.parse(await readFile('data/flyers_manual.json', 'utf8')).items || []).filter(x => Array.isArray(x) && CHAIN_NAMES[x[0]] && x[4] > 0 && (!x[7] || x[7] >= today)); } catch { /* nincs ilyen fájl */ }
if (process.env.FORCE_EXTRA || fly.updated !== today) {
  try { const f = await fetchFlyers(); console.log(`Szórólap: ${f.items.length} ajánlat. ${f.log.join(' | ')}`);
    if (f.items.length) fly = { updated: today, items: f.items.map(x => [x.s, x.n, x.k, x.u, x.p, x.w, x.v]) };
  } catch (e) { console.log('Szórólap kihagyva: ' + e.message); }
}
await writeFile('data/flyers.json', JSON.stringify({ updated: fly.updated, auto: fly.items, items: fly.items.concat(manual.map(x => x.slice(0, 7))) }));
const flyers = fly.items.concat(manual)
  .filter(x => flyerAppliesToday(x[6], x[7], today))
  .map(x => ({ s: x[0], n: x[1], k: x[2], u: x[3], p: x[4], w: x[5] }));
let extra = { cats: [], rows: [], log: [] };
const coreFresh = oldCats.some(c => c.id < 9200) && oldCats.filter(c => c.id < 9200).every(c => c.x === today);
if (!process.env.FORCE_EXTRA && coreFresh) extra = { cats: oldCats, rows: oldRows, log: ['ma már lekérdezve, a reggeli adat marad'] };
else {
  try { extra = await fetchExtra({ ORDER, norm, slugify, today, flyers, ages: Object.fromEntries(oldCats.map(c => [c.id, c.x])) }); } catch (e) { extra.log.push('hiba: ' + e.message); }
  // ami ma nem jött meg, azt legfeljebb 3 napig a legutóbbi ismert árral mutatjuk
  const limit = new Date(Date.now() - 3 * 864e5).toLocaleDateString('sv-SE', { timeZone: 'Europe/Budapest' });
  for (const c of oldCats) if (!extra.cats.some(x => x.id === c.id) && c.x >= limit) { extra.cats.push(c); extra.rows.push(...oldRows.filter(r => r[1] === c.id)); }
}
for (const c of extra.cats) { while (slugs.has(c.s)) c.s += '-' + c.id; slugs.add(c.s); cats.push(c); }
allProducts.push(...extra.rows);
console.log(`Kiegészítő forrás: ${extra.cats.length} kategória, ${extra.rows.length} termék. ${extra.log.join(' | ')}`);
// láncok napi ártörténete: ebből látszik, ha egy lánc aznap nem adott adatot, és ebből készül a heti árváltozás meg a mintakosár
let chainHist = null;
try { chainHist = JSON.parse(await readFile('data/chain-history.json', 'utf8')); } catch { /* első futás */ }
chainHist = recordDay(chainHist, cats, today);
await writeFile('data/chain-history.json', JSON.stringify(chainHist));
const gaps = dataGaps(chainHist, Object.values(CHAINS));
if (gaps.length) console.log('Adatkiesés a GVH-forrásban: ' + gaps.join(', '));
await writeFile('data/prices.json', JSON.stringify({ updated: today, gaps, source: 'GVH Árfigyelő (arfigyelo.gvh.hu); sör, üdítő, csokoládé és néhány zöldség: Kifli.hu és Auchan webáruház; heti akciók: Lidl, Penny, Aldi, Coop honlapja, Tesco és Spar akciós újság', products: productCount + extra.rows.length, chains: CHAIN_NAMES, cats }));
if (allProducts.length > 5000) await writeFile('data/products.json', JSON.stringify({ updated: today, chains: ORDER, p: allProducts }));

// napi legjobb egységár kategóriánként – ebből épül az ártrend
let hist = { days: [], min: {} };
try { hist = JSON.parse(await readFile('data/history.json', 'utf8')); } catch { /* első futás */ }
if (hist.days[hist.days.length - 1] !== today) {
  hist.days.push(today);
  for (const c of cats) { const a = hist.min[c.id] || (hist.min[c.id] = new Array(hist.days.length - 1).fill(null)); a.push(Math.min(...Object.values(c.o).map(e => e.u))); }
  for (const id of Object.keys(hist.min)) while (hist.min[id].length < hist.days.length) hist.min[id].push(null);
  if (hist.days.length > 400) { hist.days.shift(); for (const id of Object.keys(hist.min)) hist.min[id].shift(); }
  await writeFile('data/history.json', JSON.stringify(hist));
}

// ---- keresőbarát aloldalak: hol-olcsobb/<termék>/ ----
const unitLabel = u => ({ kg: 'kg', l: 'l', db: 'db', m: 'm', g: 'g' }[u] || u);
const amount = (k, u) => String(k).replace('.', ',') + ' ' + unitLabel(u);
const robotsMeta = extra => /name=["']robots["']/.test(extra) ? '' : '<meta name="robots" content="index,follow,max-image-preview:large">';
const faqLd = items => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const faqHtml = items => `<h2>Gyakori kérdések</h2>${items.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}`;
const head = (title, desc, path, depth, extra = '') => `<!DOCTYPE html>
<html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">${robotsMeta(extra)}
<link rel="canonical" href="${SITE}${path}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website"><meta property="og:url" content="${SITE}${path}"><meta property="og:locale" content="hu_HU"><meta property="og:image" content="${SITE}img/og.jpg">
<link rel="icon" href="${'../'.repeat(depth)}icon.svg" type="image/svg+xml"><link rel="stylesheet" href="${'../'.repeat(depth)}pages.css">${extra}<script defer src="/portfolio-analytics.js"></script></head><body>
<header class="top"><a class="logo" href="${'../'.repeat(depth)}" aria-label="Bármiár, kezdőlap"><img src="${'../'.repeat(depth)}brand/barmiar-logo.svg" alt="barmiar.hu – Legjobb árak bármiár-on" width="220" height="60"></a><a class="btn" href="${'../'.repeat(depth)}">Cetli megnyitása</a></header><main>`;
const gapNote = gaps.length ? `<p class="gap">Ma nem érkezett elég adat innen: <b>${gaps.map(ch => CHAIN_NAMES[ch]).join(', ')}</b>. Az összehasonlításból ezért most kimaradhatnak.</p>` : '';
const shareRow = (path, text) => `<p class="share"><span>Küldd tovább:</span> <a href="https://wa.me/?text=${encodeURIComponent(text + ' ' + SITE + path)}" target="_blank" rel="noopener">WhatsApp</a> <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(SITE + path)}" target="_blank" rel="noopener">Facebook</a></p>`;
const foot = depth => `</main><footer><p>Árak forrása: GVH Árfigyelő (arfigyelo.gvh.hu); sör, üdítő, csokoládé és néhány zöldség: Kifli.hu és Auchan webáruház. Frissítve: ${today}. Az árak tájékoztató jellegűek, boltonként eltérhetnek.</p>
<p><a href="${'../'.repeat(depth)}akciok/">Mai akciók</a> · <a href="${'../'.repeat(depth)}legolcsobb-bolt/">Legolcsóbb bolt ma</a> · <a href="${'../'.repeat(depth)}arvaltozas/">Heti árváltozás</a> · <a href="${'../'.repeat(depth)}mennyibe-kerul/">Mennyibe kerül főzni?</a> · <a href="${'../'.repeat(depth)}hol-olcsobb/">Összes termék</a> · <a href="${'../'.repeat(depth)}adatkezeles.html">Adatkezelés</a> · <a href="${'../'.repeat(depth)}sajto/">Sajtónak</a> · A Bármiár független szolgáltatás, nem áll kapcsolatban az áruházláncokkal.</p></footer></body></html>`;
await rm('hol-olcsobb', { recursive: true, force: true });
const urls = ['', 'hol-olcsobb/', 'ujsagok.html'];
const editorialUrls = ["utmutatok/","utmutatok/boltban-vagy-hazhoz/","utmutatok/megeri-masodik-bolt/","utmutatok/egysegartol-a-penztarig/","utmutatok/arforrasok-es-frissesseg/","utmutatok/ot-teteles-reggeli-kosar-2026-12-03/","utmutatok/tej-tejfol-artrend-2026-november/"]; // A cikkek dátuma nem változik az árak napi frissítésekor.
for (const c of cats) {
  const rows = Object.entries(c.o).map(([ch, e]) => ({ ch, e })).sort((a, b) => a.e.u - b.e.u);
  const best = rows[0], worst = rows[rows.length - 1];
  const bestNames = rows.filter(r => r.e.u === best.e.u).map(r => CHAIN_NAMES[r.ch]).join(', ');
  const sourceDate = c.x || today;
  // gyenge pozíciójú, sok megjelenésű kategóriák (GSC 2026-11-27): „ára ma” + a táblázat első három boltja a címben
  const title = TITLE_FOCUS.has(c.s)
    ? `${c.n} ára ma: ${rows.slice(0, 3).map(r => CHAIN_NAMES[r.ch]).join(', ')} – hol a legolcsóbb? | Bármiár`
    : `${c.n} ára boltonként – hol a legolcsóbb ma? | Bármiár`;
  const desc = `${c.n}: a ${sourceDate} dátumú mintában a legjobb egységár ${ft(best.e.u)}/${unitLabel(c.u)} (${bestNames}). ${rows.length} áruházlánc ára egy helyen, naponta frissítve.`;
  const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Bármiár', item: SITE }, { '@type': 'ListItem', position: 2, name: 'Hol olcsóbb?', item: SITE + 'hol-olcsobb/' },
    { '@type': 'ListItem', position: 3, name: c.n, item: `${SITE}hol-olcsobb/${c.s}/` }] };
  const related = cats.filter(x => x.g === c.g && x.id !== c.id).slice(0, 12);
  // ártrend: a legjobb egységár alakulása (3 naptól kis grafikonnal)
  const hs = (hist.min[c.id] || []).filter(v => v != null);
  let trend = '';
  if (hs.length >= 3) {
    const lo = Math.min(...hs), hi = Math.max(...hs), sp = hi - lo || 1, v = priceVerdict(hs), per = `Ft/${unitLabel(c.u)}`;
    const say = !v ? `${hs.length} napja követjük az árát.`
      : { allando: `Az ára ${v.days} napja alig változik.`, legjobb: `<b class="good">Most van a legjobb áron</b> az elmúlt ${v.days} napban.`, jo: `<b class="good">Most jó áron van:</b> olcsóbb a szokásosnál.`, atlagos: `Most a szokásos ára körül van, ${v.over}%-kal az elmúlt ${v.days} nap legjobb ára felett.`, draga: `<b class="bad">Most drágább a szokásosnál</b>, ${v.over}%-kal az elmúlt ${v.days} nap legjobb ára felett. Ha ráér, érdemes várni vele.` }[v.kind];
    const pts = hs.slice(-60).map((x, i, a) => `${(i / (a.length - 1) * 596 + 2).toFixed(1)},${(82 - (x - lo) / sp * 72).toFixed(1)}`).join(' ');
    trend = `<section class="trend"><h2>Ártrend</h2><p>${say}</p><svg viewBox="0 0 600 92" role="img" aria-label="A legjobb egységár alakulása ${hs.length} napon át, legalacsonyabb ${ft(lo)}, legmagasabb ${ft(hi)}"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg><p class="m">Legalacsonyabb: ${ft(lo).replace(' Ft', '')} ${per} · legmagasabb: ${ft(hi).replace(' Ft', '')} ${per} · ma: ${ft(hs[hs.length - 1]).replace(' Ft', '')} ${per}. A boltok legjobb egységárát mutatja.${gaps.length ? ' Ma néhány lánc adata hiányzik, ez a mai értéket is befolyásolhatja.' : ''}</p></section>`;
  }
  // Ez kategória többféle termékkel, nem egyetlen termék ajánlati oldala.
  const qna = [
    [`Hol a legolcsóbb a ${c.n} ma?`, `Adatnap: ${sourceDate}. Legalacsonyabb megfigyelt egységár: ${ft(best.e.u)}/${unitLabel(c.u)}. Ezen az áron: ${bestNames}.`],
    [`Mennyi most a ${c.n} ára a boltokban?`, rows.length > 1
      ? `A vizsgált láncoknál ${ft(best.e.u)}/${unitLabel(c.u)} és ${ft(worst.e.u)}/${unitLabel(c.u)} között van, a különbség ${Math.round((1 - best.e.u / worst.e.u) * 100)}%. ${rows.length} áruházlánc árát hasonlítjuk össze, naponta frissítve.`
      : `Jelenleg ${rows.length} áruházláncnál látjuk: ${ft(best.e.u)}/${unitLabel(c.u)} (${CHAIN_NAMES[best.ch]}).`],
    ['Honnan származnak az árak?', c.x
      ? 'Ennek a termékkörnek az árai a Kifli.hu és az Auchan nyilvános webáruházából jönnek. Az árak tájékoztató jellegűek, boltonként eltérhetnek.'
      : 'A Gazdasági Versenyhivatal Árfigyelő adatbázisából, amelybe az áruházláncok naponta töltik fel az áraikat. Az árak tájékoztató jellegűek, boltonként eltérhetnek.'],
  ];
  const html = head(title, desc, `hol-olcsobb/${c.s}/`, 2, `<script type="application/ld+json">${JSON.stringify(ld)}</script><script type="application/ld+json">${JSON.stringify(faqLd(qna))}</script>`) + `
<nav class="crumb"><a href="../../">Bármiár</a> › <a href="../">Hol olcsóbb?</a> › ${esc(c.g)}</nav>
<h1>${esc(c.n)}: hol a legolcsóbb ma?</h1>
<p>Adatnap: <time datetime="${esc(sourceDate)}">${esc(sourceDate)}</time>.</p>
<p class="lead">A legalacsonyabb megfigyelt egységár: <b>${ft(best.e.u)}/${unitLabel(c.u)}</b>. Ezen az áron: <b>${esc(bestNames)}</b>.${rows.length > 1 ? ` A legdrágább láncnál (${CHAIN_NAMES[worst.ch]}) ugyanez ${ft(worst.e.u)}/${unitLabel(c.u)}, a különbség ${Math.round((1 - best.e.u / worst.e.u) * 100)}%.` : ''}</p>
<div class="scroll" tabindex="0"><table><thead><tr><th>Bolt</th><th>Legolcsóbb termék</th><th class="r">Ár</th><th class="r">Egységár</th></tr></thead><tbody>
${rows.map(r => `<tr${r.e.u === best.e.u ? ' class="win"' : ''}><td><b>${CHAIN_NAMES[r.ch]}</b></td><td>${esc(r.e.n)} <span class="m">${amount(r.e.k, c.u)}</span>${r.e.w ? ` <span class="akc">akció</span>` : ''}${r.e.l ? `<div class="m">kártyával: ${ft(r.e.l.u)}/${unitLabel(c.u)}</div>` : ''}</td><td class="r">${ft(r.e.p)}${r.e.w ? ` <s>${ft(r.e.w)}</s>` : ''}</td><td class="r">${ft(r.e.u)}/${unitLabel(c.u)}</td></tr>`).join('\n')}
</tbody></table></div>
${c.x ? '<p class="gap">Ezt a termékkört a hivatalos adatbázis nem követi, ezért csak az Auchan és a Kifli.hu webáruházát, illetve az érvényes szórólapokat nézzük.</p>' : gapNote}
${trend}
<p class="cta"><a class="btn" href="../../?l=${c.id}">Cetlire teszem, és kiszámolom a teljes bevásárlást</a></p>
<p><a href="../../utmutatok/">Kosárvizsgálatok és számolási útmutatók</a></p>
${shareRow(`hol-olcsobb/${c.s}/`, `${c.n}: ma ${ft(best.e.u)}/${unitLabel(c.u)} a legjobb ár (${bestNames}).`)}
<h2>Miért érdemes a teljes listát nézni?</h2>
<p>Egy termék ritkán dönti el, hova érdemes menni. A Bármiár a teljes bevásárlólistádat nézi egyszerre: megmondja, melyik boltból mit vegyél vagy rendelj, és forintra kiszámolja, mennyit spórolsz vele. ${c.x ? `Ennek a termékkörnek az árai a Kifli.hu és az Auchan saját webáruházából származnak (frissítve: ${c.x}); az Auchannál a kategória kiemelt termékeit nézzük.` : `A hivatalos adatbázis kategóriánként a láncok legolcsóbb, jellemző kiszerelésű termékét mutatja (${c.f}).`}</p>
${faqHtml(qna)}
${related.length ? `<h2>Hasonló termékek</h2><p class="links">${related.map(x => `<a href="../${x.s}/">${esc(x.n)}</a>`).join(' ')}</p>` : ''}` + foot(2);
  await mkdir(`hol-olcsobb/${c.s}`, { recursive: true });
  await writeFile(`hol-olcsobb/${c.s}/index.html`, html);
  urls.push(`hol-olcsobb/${c.s}/`);
}
const groups = [...new Set(cats.map(c => c.g))];
const hubTitle = 'Hol olcsóbb? Élelmiszer- és drogériaárak boltonként | Bármiár';
const hubDesc = `${cats.length} termékkategória napi ára 9 áruházláncnál: Aldi, Auchan, Lidl, Penny, Spar, Tesco, dm, Rossmann, Müller; sör, üdítő, csokoládé a Kifli.hu-ról is.`;
const hubPopular = [4, 31, 14, 55, 51, 39, 33, 18, 52, 77, 30, 126].map(id => cats.find(c => c.id === id)).filter(Boolean);
const hubQna = [
  ['Mit mutat a Hol olcsóbb oldal?', `${cats.length} termékkategória napi árát hasonlítja össze 9 áruházláncnál: Aldi, Auchan, Lidl, Penny, Spar, Tesco, dm, Rossmann és Müller.`],
  ['Honnan vannak az árak?', 'A Gazdasági Versenyhivatal Árfigyelő adatbázisából; a sör, az üdítő, a csokoládé és néhány zöldség ára a Kifli.hu és az Auchan nyilvános webáruházából jön.'],
  ['Hogyan találom meg, melyik boltban olcsóbb egy termék?', 'Válaszd ki a kategóriát: a táblázatban elöl a legjobb egységárú bolt áll. A teljes bevásárlólistát a főoldali cetlivel is össze lehet hasonlítani.'],
];
const hubLd = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'CollectionPage', name: 'Hol olcsóbb? Napi árak boltonként', url: SITE + 'hol-olcsobb/', description: hubDesc, isPartOf: { '@type': 'WebSite', name: 'Bármiár', url: SITE } },
  { '@type': 'ItemList', name: 'Termékkategóriák napi árai', numberOfItems: cats.length, itemListElement: cats.slice(0, 80).map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.n, url: `${SITE}hol-olcsobb/${c.s}/` })) },
  faqLd(hubQna),
] };
await writeFile('hol-olcsobb/index.html', head(hubTitle, hubDesc, 'hol-olcsobb/', 1, `<script type="application/ld+json">${JSON.stringify(hubLd)}</script>`) + `
<h1>Hol olcsóbb? Napi árak boltonként</h1><p class="lead">${cats.length} termékkategória, ${productCount.toLocaleString('hu-HU')} termék ára 9 áruházláncnál. Frissítve: ${today}.</p>
${gapNote}
<p class="links"><a href="../legolcsobb-bolt/">Melyik bolt a legolcsóbb ma?</a> <a href="../arvaltozas/">Mi lett olcsóbb a héten?</a></p>
${hubPopular.length ? `<h2>Gyakran keresett árak</h2><p class="links">${hubPopular.map(c => `<a href="${c.s}/">${esc(c.n)} ára</a>`).join(' ')}</p>` : ''}
${groups.map(g => `<h2>${esc(g)}</h2><p class="links">${cats.filter(c => c.g === g).map(c => `<a href="${c.s}/">${esc(c.n)}</a>`).join(' ')}</p>`).join('\n')}
${faqHtml(hubQna)}` + foot(1));

// ---- mai akciók: keresőknek és MI-asszisztenseknek is olvasható, naponta frissülő oldalak ----
const catName = {}; for (const c of cats) catName[c.id] = c;
const deals = [];
for (const r of allProducts) { if (!r[5]) continue; const c = catName[r[1]]; if (!c) continue;
  r[5].forEach((w, j) => { if (w && r[3][j]) deals.push({ n: r[0], c, k: r[2], u: r[4] || c.u, ch: ORDER[j], p: r[3][j], w, pct: Math.round((1 - r[3][j] / w) * 100) }); }); }
deals.sort((a, b) => b.pct - a.pct || a.p - b.p);
const dealRow = d => `<tr><td><b>${esc(d.n)}</b><div class="m">${d.k > 0 ? amount(d.k, d.u) + ' · ' : ''}${esc(d.c.n)}</div></td><td>${CHAIN_NAMES[d.ch]}</td><td class="r"><span class="pct">−${d.pct}%</span></td><td class="r"><b>${ft(d.p)}</b> <s>${ft(d.w)}</s></td><td class="r">${d.k > 0 ? ft(d.p / d.k) + '/' + unitLabel(d.u) : ''}</td></tr>`;
const dealTable = list => `<div class="scroll" tabindex="0"><table><thead><tr><th>Termék</th><th>Bolt</th><th class="r">Kedvezmény</th><th class="r">Ár</th><th class="r">Egységár</th></tr></thead><tbody>\n${list.map(dealRow).join('\n')}\n</tbody></table></div>`;
const dealLd = (list, name, path) => ({ '@context': 'https://schema.org', '@type': 'ItemList', name, url: SITE + path, numberOfItems: list.length,
  itemListElement: list.slice(0, 25).map((d, i) => ({ '@type': 'ListItem', position: i + 1, name: d.n, url: SITE + path, item: { '@type': 'Offer', name: d.n, category: d.c.n,
    price: d.p, priceCurrency: 'HUF', availability: 'https://schema.org/InStock', seller: { '@type': 'Organization', name: CHAIN_NAMES[d.ch] } } })) });
const byChain = {}; for (const d of deals) (byChain[d.ch] || (byChain[d.ch] = [])).push(d);
// szórólap-ajánlatok boltonként: ma érvényes és hamarosan induló
const flyNow = {}, flySoon = {};
for (const x of fly.items.concat(manual)) { const st = flyerState(x[6], x[7], today); if (st === 'lejart' || !CHAIN_NAMES[x[0]]) continue; const to = st === 'most' ? flyNow : flySoon; (to[x[0]] || (to[x[0]] = [])).push(x); }
// Ezek az oldalak akkor is megmaradnak (ugyanazon a címen), ha aznap nincs jelentett akció.
const STORE_PAGES = ORDER.filter(ch => ['lidl', 'aldi', 'penny', 'tesco', 'auchan', 'spar', 'rossmann', 'kifli', 'coop'].includes(ch) || byChain[ch]);
const offerCount = ch => (byChain[ch] || []).length + (flyNow[ch] || []).length;
const chainLinks = depth => `<p class="links">${STORE_PAGES.map(ch => `<a href="${'../'.repeat(depth)}akciok/${ch}/">${CHAIN_NAMES[ch]} akciók${offerCount(ch) ? ` (${offerCount(ch)})` : ''}</a>`).join(' ')}</p>`;
const flyRow = x => `<tr><td><b>${esc(x[1])}</b><div class="m">érvényes: ${esc(x[6] || 'a boltban kiírtak szerint')}</div></td><td class="r"><b>${ft(x[4])}</b>${x[5] > x[4] ? ` <s>${ft(x[5])}</s>` : ''}</td><td class="r">${x[2] > 0 ? ft(x[4] / x[2]) + '/' + unitLabel(x[3]) : ''}</td></tr>`;
const flyTable = list => `<div class="scroll" tabindex="0"><table><thead><tr><th>Ajánlat</th><th class="r">Ár</th><th class="r">Egységár</th></tr></thead><tbody>\n${[...list].sort((a, b) => (b[5] ? 1 - b[4] / b[5] : 0) - (a[5] ? 1 - a[4] / a[5] : 0)).slice(0, 150).map(flyRow).join('\n')}\n</tbody></table></div>`;
const faq = [
  ['Honnan származnak az akciós árak?', 'Az áruházláncok naponta jelentik áraikat a Gazdasági Versenyhivatal Árfigyelő adatbázisába, az akciós árat külön megjelölve. A Bármiár ebből számolja a kedvezmény mértékét, naponta kétszer frissítve.'],
  ['Melyik boltok akciói szerepelnek?', 'Ezen az oldalon az Aldi, Auchan, Lidl, Penny, Spar, Tesco, dm, Rossmann és Müller GVH-nak jelentett akciós árai. A Bármiár főoldalán, az Akciók fülön ezen felül a heti szórólap-ajánlatok is láthatók: a Lidl, a Penny, az Aldi és a Coop honlapjáról, valamint a Tesco és a Spar akciós újságjából.'],
  ['Mennyibe kerül a Bármiár?', 'A cetli, az akciók és a termékkereső ingyenes. A teljes lista bolti szétosztása is ingyenes, regisztráció nélkül.'],
  ['Hogyan lesz az akciókból bevásárlóterv?', 'Tedd a termékeket a cetlire, és a Bármiár kiszámolja, melyik boltból mit érdemes venni vagy rendelni, a kiszállítási díjjal és a minimális rendelési értékkel együtt.'],
];
const akciokFaqLd = faqLd(faq);
const akciokFaqHtml = faqHtml(faq);
await rm('akciok', { recursive: true, force: true });
if (deals.length) {
  const top = deals[0], n = deals.length;
  const title = `Akciók: a ${Math.min(100, n)} legnagyobb kedvezmény 9 áruházláncban | Bármiár`;
  const desc = `A(z) ${today} napi adatfelvételben ${n} akciós terméket jelentettek a láncok. A legnagyobb kedvezmény: ${top.n} −${top.pct}% (${CHAIN_NAMES[top.ch]}, ${ft(top.p)}). Aldi, Auchan, Lidl, Penny, Spar, Tesco, dm, Rossmann, Müller akciói egy helyen.`;
  await mkdir('akciok', { recursive: true });
  await writeFile('akciok/index.html', head(title, desc, 'akciok/', 1, `<meta property="og:image" content="${SITE}img/og.jpg"><script type="application/ld+json">${JSON.stringify(dealLd(deals.slice(0, 100), 'Legnagyobb akciók', 'akciok/'))}</script><script type="application/ld+json">${JSON.stringify(akciokFaqLd)}</script>`) + `
<nav class="crumb"><a href="../">Bármiár</a> › Akciók</nav>
<img class="ban" src="../img/akciok.webp" width="1280" height="384" alt="Áruházi polcsor akciós termékekkel">
<h1>Legnagyobb akciók</h1>
<p class="lead">Az adatfelvétel napján (${today}) <b>${n} akciós terméket</b> jelentettek az áruházláncok. A legnagyobb kedvezmény: <b>${esc(top.n)}</b>, <b>−${top.pct}%</b> a ${CHAIN_NAMES[top.ch]} kínálatában, ${ft(top.w)} helyett ${ft(top.p)}.</p>
<p class="lead">Az adatfelvétel dátuma nem az akció érvényességi határideje. Vásárlás előtt ellenőrizd az aktuális árat és feltételeket a kereskedőnél.</p>
<p class="cta"><a class="btn" href="../#akciok">Szűrés boltra, kategóriára, és cetlire tétel</a></p>
<h2>Akciók boltonként</h2>${chainLinks(1)}
<h2>A ${Math.min(100, n)} legnagyobb kedvezmény</h2>
${dealTable(deals.slice(0, 100))}
${akciokFaqHtml}` + foot(1));
  urls.push('akciok/');
}
for (const ch of STORE_PAGES) {
  const list = byChain[ch] || [], now = flyNow[ch] || [], soon = flySoon[ch] || [], t = list[0], nm = CHAIN_NAMES[ch], total = list.length + now.length;
  const sum = [list.length && `${list.length} jelentett akciós ár`, now.length && `${now.length} szórólap-ajánlat`].filter(Boolean).join(' és ');
  const ti = total ? `${nm} akciók ma: ${total} ajánlat árral${soon.length ? `, és ${soon.length} hamarosan` : ''} | Bármiár` : soon.length ? `${nm} akciók: ${soon.length} hamarosan induló ajánlat árral | Bármiár` : `${nm} akciók | Bármiár`;
  const de = total ? `${nm} akciói ${today} napon: ${sum}.${t ? ` A legnagyobb kedvezmény: ${t.n} −${t.pct}% (${ft(t.p)}).` : ''} Érvényességgel, egységárral, naponta frissítve.` : `${nm} akciói érvényességgel és egységárral, naponta frissítve.`;
  await mkdir(`akciok/${ch}`, { recursive: true });
  const storeQna = [
    [`Mennyi ${nm} akció szerepel most az oldalon?`, total ? `A(z) ${today} napi adatok szerint ${sum}.${t ? ` A legnagyobb jelentett kedvezmény: ${t.n}, −${t.pct}%, ${ft(t.w)} helyett ${ft(t.p)}.` : ''}${soon.length ? ` További ${soon.length} ajánlat a következő napokban indul.` : ''}` : `A(z) ${today} napi adatokban nincs ma élő ${nm} akció.${soon.length ? ` ${soon.length} ajánlat a következő napokban indul.` : ''} Az oldal naponta frissül.`],
    [`Honnan származnak a ${nm} akciói?`, `${ch === 'kifli' || ch === 'auchan' ? 'A GVH Árfigyelő adatbázisából és a bolt nyilvános webáruházából.' : ch === 'coop' ? 'A Coop honlapjáról.' : ch === 'tesco' || ch === 'spar' ? 'A GVH Árfigyelő adatbázisából és a lánc akciós újságjából.' : 'A GVH Árfigyelő adatbázisából, a szórólap-ajánlatok pedig a lánc honlapjáról.'} Az árak tájékoztató jellegűek, boltonként eltérhetnek.`],
  ];
  const storeLd = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Bármiár', item: SITE },
    { '@type': 'ListItem', position: 2, name: 'Akciók', item: SITE + 'akciok/' },
    { '@type': 'ListItem', position: 3, name: nm + ' akciók', item: `${SITE}akciok/${ch}/` },
  ] };
  const lds = [storeLd, ...(list.length ? [dealLd(list.slice(0, 80), nm + ' akciói', `akciok/${ch}/`)] : []), faqLd(storeQna)];
  await writeFile(`akciok/${ch}/index.html`, head(ti, de, `akciok/${ch}/`, 2, lds.map(x => `<script type="application/ld+json">${JSON.stringify(x)}</script>`).join('')) + `
<nav class="crumb"><a href="../../">Bármiár</a> › <a href="../">Akciók</a> › ${nm}</nav>
<h1>${nm} akciók</h1>
<p class="lead">${total ? `Adatnap: ${today}. Most <b>${sum}</b> látható.` : soon.length ? `Adatnap: ${today}. Ma élő ${nm} akciót nem látunk, de <b>${soon.length} ajánlat</b> a következő napokban indul.` : `A(z) ${today} napi adatokban nincs ${nm} akció.`}${t ? ` A legnagyobb jelentett kedvezmény: <b>${esc(t.n)}</b>, <b>−${t.pct}%</b>, ${ft(t.w)} helyett ${ft(t.p)}.` : ''}</p>
${gaps.includes(ch) ? `<p class="gap">Ma nem érkezett elég adat a ${nm} áraiból a GVH Árfigyelőbe, ezért a jelentett akciók listája hiányos lehet.</p>` : ''}
<p class="cta"><a class="btn" href="../../#akciok">Szűrés és cetlire tétel</a></p>
${shareRow(`akciok/${ch}/`, `${nm} akciók egy helyen, érvényességgel:`)}
${now.length ? `<h2>Most érvényes szórólap-ajánlatok</h2>${flyTable(now)}` : ''}
${soon.length ? `<h2>Hamarosan induló ajánlatok</h2><p>Ezek az árak még nem élnek, az első érvényes nap a termék alatt olvasható.</p>${flyTable(soon)}` : ''}
${list.length ? `<h2>Jelentett akciós árak</h2><p>Az adatfelvétel napja nem az akció érvényességi határideje. Vásárlás előtt ellenőrizd az árat a boltnál.</p>${dealTable(list.slice(0, 80))}` : ''}
${faqHtml(storeQna)}
<h2>Más boltok akciói</h2>${chainLinks(2)}` + foot(2));
  urls.push(`akciok/${ch}/`);
}

// ---- a nap legolcsóbb boltja: mintakosár (minta: a brit Which? havi kosara) ----
const catById = Object.fromEntries(cats.map(c => [c.id, c]));
const bk = basketOn(chainHist, catById, chainHist.days.length - 1), wins = basketWins(chainHist, catById);
const huList = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' és ' + a[a.length - 1] : a[0] || '';
await mkdir('legolcsobb-bolt', { recursive: true });
{
  const w = bk && bk.rows[0], z = bk && bk.rows[bk.rows.length - 1], names = bk ? huList(bk.rows.map(r => CHAIN_NAMES[r.ch])) : '';
  const ti = 'Melyik a legolcsóbb bolt ma? Napi mintakosár boltonként | Bármiár';
  const de = bk ? `${today}: a ${bk.items.length} tételes mintakosár a legolcsóbb itt: ${CHAIN_NAMES[w.ch]} (${ft(w.sum)}). Összehasonlítva: ${names}. Naponta frissül.` : 'Napi mintakosár: ugyanazok az alapélelmiszerek boltonként összeadva.';
  const qna = [
    ['Melyik a legolcsóbb bolt ma?', bk ? `A(z) ${today} napi mintakosárnál: ${CHAIN_NAMES[w.ch]}, ${ft(w.sum)}. A legdrágább az összehasonlított láncok közül: ${CHAIN_NAMES[z.ch]}, ${ft(z.sum)}.` : `A(z) ${today} napi adatokból nem állítható össze tisztességes összehasonlítás.`],
    ['Hogyan számoljuk a mintakosarat?', 'Minden láncnál ugyanazokat a termékköröket és ugyanazt a mennyiséget adjuk össze, a lánc legkedvezőbb egységárával. Csak az a tétel számít bele, amelyre aznap minden összehasonlított láncnál van ár. Az akciós ár benne van, a hűségkártyás, kuponos és több darabra szóló ár nincs.'],
    ['Miért más nálam a végösszeg?', 'A kosár a legolcsóbb megfelelő terméket nézi, nem márkát és nem minőséget, és egységárral számol, nem egész csomaggal. A saját listádat a cetlin tudod kiszámolni, ott a ténylegesen megvehető csomagokkal számolunk.'],
  ];
  await writeFile('legolcsobb-bolt/index.html', head(ti, de, 'legolcsobb-bolt/', 1, `<script type="application/ld+json">${JSON.stringify(faqLd(qna))}</script>`) + `
<nav class="crumb"><a href="../">Bármiár</a> › Legolcsóbb bolt ma</nav>
<h1>Melyik a legolcsóbb bolt ma?</h1>
${bk ? `<p class="lead">A ${bk.items.length} tételes mintakosár ma itt a legolcsóbb: <b>${CHAIN_NAMES[w.ch]}</b>, <b>${ft(w.sum)}</b>. A legdrágábbnál (${CHAIN_NAMES[z.ch]}) ugyanez ${ft(z.sum)}, a különbség ${ft(z.sum - w.sum)}.</p>
<div class="scroll" tabindex="0"><table><thead><tr><th>Bolt</th><th class="r">A mintakosár ára</th><th class="r">Különbség</th></tr></thead><tbody>
${bk.rows.map(r => `<tr${r.sum === w.sum ? ' class="win"' : ''}><td><b>${CHAIN_NAMES[r.ch]}</b><div class="bar"><i style="width:${Math.round(r.sum / z.sum * 100)}%"></i></div></td><td class="r"><b>${ft(r.sum)}</b></td><td class="r">${r.sum === w.sum ? 'legolcsóbb' : '+' + ft(r.sum - w.sum)}</td></tr>`).join('\n')}
</tbody></table></div>
<p class="m">Adatnap: ${today}. Forrás: GVH Árfigyelő.</p>` : `<p class="lead">A(z) ${today} napi adatokból nem állítható össze tisztességes összehasonlítás, mert túl kevés lánctól érkezett ár.</p>`}
${bk && bk.absent.length ? `<p class="gap">Ma kimaradt, mert nincs róla elég adat: <b>${bk.absent.map(ch => CHAIN_NAMES[ch]).join(', ')}</b>.</p>` : ''}
<p class="cta"><a class="btn" href="../${bk ? '?l=' + bk.items.join(',') : ''}">Kiszámolom a saját listámmal</a></p>
${bk ? shareRow('legolcsobb-bolt/', `Ma itt a legolcsóbb a ${bk.items.length} tételes mintakosár: ${CHAIN_NAMES[w.ch]}, ${ft(w.sum)}.`) : ''}
${wins.n >= 5 ? `<h2>Hány napon volt a legolcsóbb?</h2><p>Az elmúlt ${wins.n} összehasonlítható napon (${wins.from} óta). A kosár tételei és a láncok köre naponta változhat attól függően, honnan jött adat.</p><div class="scroll" tabindex="0"><table><thead><tr><th>Bolt</th><th class="r">Legolcsóbb napok</th></tr></thead><tbody>${wins.wins.map(([ch, n]) => `<tr><td><b>${CHAIN_NAMES[ch]}</b></td><td class="r">${n} nap</td></tr>`).join('')}</tbody></table></div>` : ''}
${bk ? `<h2>Mi van a kosárban?</h2><p class="links">${bk.items.map(id => `<a href="../hol-olcsobb/${catById[id].s}/">${esc(catById[id].n)}, ${amount(catById[id].r, catById[id].u)}</a>`).join(' ')}</p>` : ''}
${faqHtml(qna)}` + foot(1));
  urls.push('legolcsobb-bolt/');
}
// ---- heti árváltozás ----
const wk = weeklyChanges(chainHist, cats.filter(c => !c.x));
await mkdir('arvaltozas', { recursive: true });
{
  const top = wk && wk.down[0], idx = wk ? `${wk.index < 0 ? '−' : '+'}${Math.abs(wk.index).toFixed(1).replace('.', ',')}%` : '';
  const row = x => `<tr><td><a href="../hol-olcsobb/${x.c.s}/"><b>${esc(x.c.n)}</b></a> · ${CHAIN_NAMES[x.ch]}<div class="m">${esc(x.c.o[x.ch].n)}</div></td><td class="r"><s>${ft(x.from)}</s> <b>${ft(x.to)}</b>/${unitLabel(x.c.u)}</td><td class="r"><b class="${x.pct < 0 ? 'good' : 'bad'}">${x.pct < 0 ? '−' : '+'}${Math.round(Math.abs(x.pct))}%</b></td></tr>`;
  const tbl = l => `<div class="scroll" tabindex="0"><table><thead><tr><th>Termékkör és bolt</th><th class="r">Egy hete, ma</th><th class="r">Változás</th></tr></thead><tbody>\n${l.slice(0, 25).map(row).join('\n')}\n</tbody></table></div>`;
  const de = wk ? `${wk.since} óta ${wk.down.length} bolti ár csökkent és ${wk.up.length} nőtt.${top ? ` A legnagyobb esés: ${top.c.n}, ${CHAIN_NAMES[top.ch]}, −${Math.round(-top.pct)}%.` : ''} Naponta frissül.` : 'Mi lett olcsóbb és mi drágult egy hét alatt a boltokban? Naponta frissül.';
  await writeFile('arvaltozas/index.html', head('Mi lett olcsóbb a héten? Heti árváltozás boltonként | Bármiár', de, 'arvaltozas/', 1) + `
<nav class="crumb"><a href="../">Bármiár</a> › Heti árváltozás</nav>
<h1>Mi lett olcsóbb, és mi drágult a héten?</h1>
${wk ? `<p class="lead">${wk.since} és ${today} között <b>${wk.down.length} bolti ár csökkent</b>, <b>${wk.up.length} nőtt</b> legalább 3%-kal. A ${wk.pairs} vizsgált ár átlagos változása <b>${idx}</b>.</p>
${gapNote}
${shareRow('arvaltozas/', `Mi lett olcsóbb a héten a boltokban?${top ? ` ${top.c.n}: −${Math.round(-top.pct)}% (${CHAIN_NAMES[top.ch]}).` : ''}`)}
${wk.down.length ? `<h2>Olcsóbb lett</h2>${tbl(wk.down)}` : ''}
${wk.up.length ? `<h2>Drágult</h2>${tbl(wk.up)}` : ''}
<h2>Hogyan számoljuk?</h2>
<p>Minden láncnál a termékkör legkedvezőbb egységárát hasonlítjuk a lánc saját egy héttel korábbi árához. Ha közben más termék lett a legolcsóbb, az is változásnak látszik. A 60%-nál nagyobb ugrást kihagyjuk, mert az többnyire elírás vagy eltérő kiszerelés. Ez nem hivatalos inflációs adat.</p>` : '<p class="lead">Még nincs egyheti adatunk az összehasonlításhoz.</p>'}
<p class="cta"><a class="btn" href="../">Összeállítom a cetlimet</a></p>` + foot(1));
  urls.push('arvaltozas/');
}
// ---- mennyibe kerül főzni? (minta: Budget Bytes, adagonkénti költség) ----
const dishes = DISHES.map(d => ({ d, r: dishCost(d, catById) })).filter(x => x.r);
await rm('mennyibe-kerul', { recursive: true, force: true });
if (dishes.length) {
  await mkdir('mennyibe-kerul', { recursive: true });
  const cheap = [...dishes].sort((a, b) => a.r.total - b.r.total);
  await writeFile('mennyibe-kerul/index.html', head('Mennyibe kerül főzni? Ételek ára ma, 4 főre | Bármiár', `${dishes.length} ismert étel hozzávalóinak napi ára 4 főre. Ma a legolcsóbb: ${cheap[0].d.n}, ${ft(cheap[0].r.total)}. Rakott krumpli, gulyásleves, rántott csirkemell és mások.`, 'mennyibe-kerul/', 1) + `
<nav class="crumb"><a href="../">Bármiár</a> › Mennyibe kerül főzni?</nav>
<h1>Mennyibe kerül ma megfőzni?</h1>
<p class="lead">Ismert ételek hozzávalóinak ára 4 főre, a ma látott legkedvezőbb egységárakkal. Adatnap: ${today}.</p>
${gapNote}
<div class="scroll" tabindex="0"><table><thead><tr><th>Étel</th><th class="r">4 főre</th><th class="r">Egy adag</th></tr></thead><tbody>
${cheap.map(x => `<tr><td><a href="${x.d.s}/"><b>${esc(x.d.n)}</b></a></td><td class="r"><b>${ft(x.r.total)}</b></td><td class="r">${ft(x.r.perHead)}</td></tr>`).join('\n')}
</tbody></table></div>
${shareRow('mennyibe-kerul/', `Mennyibe kerül ma megfőzni? ${cheap[0].d.n}: ${ft(cheap[0].r.total)} négy főre.`)}
<h2>Hogyan számoljuk?</h2><p>A ténylegesen felhasznált mennyiséget árazzuk, nem a teljes csomagot: 2 tojásnál 2 tojás árát. A só, a bors és a víz nincs benne. A pénztárnál ennél többet fizetsz, mert egész csomagot veszel, a maradék viszont megmarad. A saját végösszegedhez tedd a hozzávalókat a cetlire.</p>` + foot(1));
  urls.push('mennyibe-kerul/');
  for (const { d, r } of dishes) {
    const one = r.chains[0], last = r.chains[r.chains.length - 1];
    const q = [[`Mennyibe kerül ma a ${d.n.toLowerCase()} 4 főre?`, `A(z) ${today} napi árakkal a hozzávalók ${ft(r.total)}-ba kerülnek, ez adagonként ${ft(r.perHead)}. A felhasznált mennyiséget számoljuk, nem a teljes csomagokat.`]];
    await mkdir(`mennyibe-kerul/${d.s}`, { recursive: true });
    await writeFile(`mennyibe-kerul/${d.s}/index.html`, head(`${d.n}: mennyibe kerül ma 4 főre? | Bármiár`, `${d.n} 4 főre ma ${ft(r.total)}, adagonként ${ft(r.perHead)}. Hozzávalónként megmutatjuk, melyik boltban a legolcsóbb.`, `mennyibe-kerul/${d.s}/`, 2, `<script type="application/ld+json">${JSON.stringify(faqLd(q))}</script>`) + `
<nav class="crumb"><a href="../../">Bármiár</a> › <a href="../">Mennyibe kerül főzni?</a> › ${esc(d.n)}</nav>
<h1>${esc(d.n)}: mennyibe kerül ma?</h1>
<p class="lead">4 főre <b>${ft(r.total)}</b>, egy adag <b>${ft(r.perHead)}</b>. Adatnap: ${today}.</p>
<div class="scroll" tabindex="0"><table><thead><tr><th>Hozzávaló</th><th>Legolcsóbb itt</th><th class="r">Ára</th></tr></thead><tbody>
${r.rows.map(x => `<tr><td><a href="../../hol-olcsobb/${x.c.s}/"><b>${esc(x.c.n)}</b></a> <span class="m">${x.c.u !== 'db' && x.a < 1 ? Math.round(x.a * 1000) + (x.c.u === 'l' ? ' ml' : ' g') : amount(x.a, x.c.u)}</span></td><td>${CHAIN_NAMES[x.ch]}<div class="m">${ft(x.e.u)}/${unitLabel(x.c.u)}</div></td><td class="r"><b>${ft(x.cost)}</b></td></tr>`).join('\n')}
</tbody></table></div>
<p class="cta"><a class="btn" href="../../?l=${r.list}">Cetlire teszem a hozzávalókat</a></p>
${shareRow(`mennyibe-kerul/${d.s}/`, `${d.n} 4 főre ma ${ft(r.total)}, adagonként ${ft(r.perHead)}.`)}
${r.chains.length > 1 ? `<h2>Ha mindent egy boltban vennél</h2><p>${r.rest.length ? `A következők nélkül, mert ezek árát csak egy-két boltnál látjuk: ${r.rest.map(x => esc(x.c.n.toLowerCase())).join(', ')}. ` : ''}A legolcsóbb: <b>${CHAIN_NAMES[one.ch]}</b>, ${ft(one.sum)}; a legdrágább: ${CHAIN_NAMES[last.ch]}, ${ft(last.sum)}.</p><div class="scroll" tabindex="0"><table><thead><tr><th>Bolt</th><th class="r">A fő hozzávalók ára</th></tr></thead><tbody>${r.chains.map((x, i) => `<tr${i ? '' : ' class="win"'}><td><b>${CHAIN_NAMES[x.ch]}</b></td><td class="r">${ft(x.sum)}</td></tr>`).join('')}</tbody></table></div>` : ''}
${gapNote}
<h2>Hogyan számoljuk?</h2><p>Mintaadag 4 főre, a felhasznált mennyiség árával. Só, bors és víz nincs benne. A pénztárnál egész csomagot veszel, ezért ott többet fizetsz.</p>
<h2>Más ételek</h2><p class="links">${dishes.filter(x => x.d !== d).map(x => `<a href="../${x.d.s}/">${esc(x.d.n)}</a>`).join(' ')}</p>` + foot(2));
    urls.push(`mennyibe-kerul/${d.s}/`);
  }
}
// ---- sajtónak: idézhető mondatok, letölthető adatok, beágyazható kártya ----
{
  const csv = rows => '\ufeff' + rows.map(r => r.map(v => /[;"\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v).join(';')).join('\r\n') + '\r\n', dec = v => String(v).replace('.', ',');
  const days = chainHist.days.map((day, i) => ({ day, b: basketOn(chainHist, catById, i) })).filter(x => x.b);
  await mkdir('adatok', { recursive: true });
  await writeFile('adatok/mintakosar.csv', csv([['nap', 'lánc', 'mintakosár ára (Ft)', 'tételek száma'], ...days.flatMap(x => x.b.rows.map(r => [x.day, CHAIN_NAMES[r.ch], r.sum, x.b.items.length]))]));
  await writeFile('adatok/heti-arvaltozas.csv', csv([['ettől', 'eddig', 'termékkör', 'lánc', 'egységár egy hete (Ft)', 'egységár ma (Ft)', 'egység', 'változás (%)'], ...(wk ? [...wk.down, ...wk.up].map(x => [wk.since, today, x.c.n, CHAIN_NAMES[x.ch], dec(x.from), dec(x.to), unitLabel(x.c.u), dec(x.pct.toFixed(1))]) : [])]));
  const facts = [
    bk && `${today}: a Bármiár ${bk.items.length} tételes mintakosara a legolcsóbb itt: ${CHAIN_NAMES[bk.rows[0].ch]} (${ft(bk.rows[0].sum)}), a legdrágább itt: ${CHAIN_NAMES[bk.rows[bk.rows.length - 1].ch]} (${ft(bk.rows[bk.rows.length - 1].sum)}). Összehasonlított láncok: ${bk.rows.map(r => CHAIN_NAMES[r.ch]).join(', ')}.`,
    wk && `${wk.since} és ${today} között ${wk.pairs} vizsgált bolti egységárból ${wk.down.length} csökkent és ${wk.up.length} nőtt legalább 3%-kal; az átlagos változás ${wk.index < 0 ? '−' : '+'}${Math.abs(wk.index).toFixed(1).replace('.', ',')}%.`,
    dishes.length && `${today}: ${dishes.slice(0, 3).map(x => `${x.d.n.toLowerCase()} ${ft(x.r.total)}`).join(', ')} (hozzávalók 4 főre, a legkedvezőbb egységárakkal).`,
  ].filter(Boolean);
  await mkdir('sajto', { recursive: true });
  const code = `<iframe src="${SITE}beagyazas/legolcsobb-bolt/" title="Melyik a legolcsóbb bolt ma? – Bármiár" width="100%" height="330" style="border:0;max-width:420px" loading="lazy"></iframe>`;
  await writeFile('sajto/index.html', head('Sajtónak és bloggereknek: friss élelmiszerár-adatok | Bármiár', 'Naponta frissülő, idézhető élelmiszerár-adatok: mintakosár boltonként, heti árváltozás, ételek ára. Letölthető táblázat és beágyazható kártya.', 'sajto/', 1) + `
<nav class="crumb"><a href="../">Bármiár</a> › Sajtónak</nav>
<h1>Friss árak sajtónak és bloggereknek</h1>
<p class="lead">Az itt látható számok naponta frissülnek. Forrásmegjelöléssel idézhetők: „Bármiár (barmiar.hu), a GVH Árfigyelő adatai alapján”.</p>
<h2>Idézhető mondatok ma</h2>${facts.map(f => `<blockquote>${esc(f)}</blockquote>`).join('\n')}
${gapNote}
<h2>Letölthető adatok</h2><p class="links"><a href="../adatok/mintakosar.csv" download>Mintakosár naponta (CSV)</a> <a href="../adatok/heti-arvaltozas.csv" download>Heti árváltozás (CSV)</a></p>
<p>A mintakosár tételei naponta eltérhetnek, mert csak az számít bele, ami aznap minden összehasonlított láncnál megvan. Ezért a boltokat egy napon belül érdemes összevetni, nem az összegeket napok között. Ez nem hivatalos inflációs adat.</p>
<h2>Beágyazható kártya</h2><p>Mindig a mai mintakosarat mutatja. Másold be a kódot a cikkedbe:</p>
<pre class="code" tabindex="0">${esc(code)}</pre>
<iframe src="../beagyazas/legolcsobb-bolt/" title="Előnézet: melyik a legolcsóbb bolt ma?" width="100%" height="330" style="border:0;max-width:420px" loading="lazy"></iframe>
<h2>Módszer és kapcsolat</h2><p><a href="../legolcsobb-bolt/">A mintakosár számítása</a> · <a href="../arvaltozas/">A heti árváltozás számítása</a> · <a href="../ellenorzes/">Napi adatellenőrzés</a> · Kérdés: <a href="mailto:info@ori.hu">info@ori.hu</a></p>` + foot(1));
  urls.push('sajto/');
  await mkdir('beagyazas/legolcsobb-bolt', { recursive: true });
  await writeFile('beagyazas/legolcsobb-bolt/index.html', `<!DOCTYPE html>
<html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Melyik a legolcsóbb bolt ma? | Bármiár</title><meta name="robots" content="noindex"><link rel="canonical" href="${SITE}legolcsobb-bolt/"><link rel="stylesheet" href="../../pages.css"></head>
<body class="embed"><main><h1>Melyik a legolcsóbb bolt ma?</h1>
${bk ? `<table><tbody>${bk.rows.map(r => `<tr${r.sum === bk.rows[0].sum ? ' class="win"' : ''}><td><b>${CHAIN_NAMES[r.ch]}</b></td><td class="r"><b>${ft(r.sum)}</b></td></tr>`).join('')}</tbody></table><p class="m">${bk.items.length} azonos tétel, ${today}. Forrás: GVH Árfigyelő.</p>` : `<p>Ma nincs elég adat az összehasonlításhoz.</p>`}
<p><a href="${SITE}legolcsobb-bolt/" target="_blank" rel="noopener">Részletek: barmiar.hu</a></p></main></body></html>`);
}
// ---- napi önellenőrzés: melyik forrásból mennyi adat jött, és mi gyanús ----
{
  const col = ch => ORDER.indexOf(ch), xr = ch => extra.rows.filter(r => r[3][col(ch)]).length, fl = ch => fly.items.filter(x => x[0] === ch).length, mn = ch => manual.filter(x => x[0] === ch).length;
  const st = (n, fresh = true) => (n > 0 ? (fresh ? 'rendben' : 'korábbi adat') : 'ma nem jött adat');
  const xFresh = extra.cats.some(c => c.id < 9200) && extra.cats.filter(c => c.id < 9200).every(c => c.x === today);
  const sources = [
    ['GVH Árfigyelő (9 lánc, alapélelmiszer és háztartás)', productCount, productCount > 10000 ? 'rendben' : 'kevés adat'],
    ...gaps.map(ch => [`GVH Árfigyelő: ${CHAIN_NAMES[ch]}`, cats.filter(c => c.o[ch]).length, 'adatkiesés']),
    ['Kifli.hu webáruház (sör, üdítő, csokoládé, zöldség)', xr('kifli'), st(xr('kifli'), xFresh)],
    ['Auchan webáruház (sör, üdítő, csokoládé, zöldség)', xr('auchan'), st(xr('auchan'), xFresh)],
    ['Lidl heti ajánlatok', fl('lidl'), st(fl('lidl'), fly.updated === today)],
    ['Penny heti ajánlatok', fl('penny'), st(fl('penny'), fly.updated === today)],
    ['Aldi heti ajánlatok', fl('aldi'), st(fl('aldi'), fly.updated === today)],
    ['Tesco akciós újság (heti kézi kiolvasás)', mn('tesco'), mn('tesco') ? 'rendben' : 'még nincs feltöltve'],
    ['Spar akciós újság (heti kézi kiolvasás)', mn('spar'), mn('spar') ? 'rendben' : 'még nincs feltöltve'],
  ];
  // gyanús: egy termékkörön belül a láncok legjobb egységára között több mint ötszörös a különbség
  const flags = [];
  for (const c of cats) { const es = Object.entries(c.o); if (es.length < 2) continue; es.sort((a, b) => a[1].u - b[1].u); const lo = es[0], hi = es[es.length - 1];
    if (hi[1].u > lo[1].u * 5) flags.push([c.n, CHAIN_NAMES[lo[0]], lo[1].n, lo[1].u, CHAIN_NAMES[hi[0]], hi[1].n, hi[1].u, unitLabel(c.u)]); }
  await writeFile('data/check.json', JSON.stringify({ date: today, sources, flags, notes: extra.log }));
  await mkdir('ellenorzes', { recursive: true });
  await writeFile('ellenorzes/index.html', head('Napi adatellenőrzés | Bármiár', 'A Bármiár napi adatellenőrzése: melyik forrásból mennyi ár érkezett, és mely árak gyanúsak.', 'ellenorzes/', 1, '<meta name="robots" content="noindex">') + `
<nav class="crumb"><a href="../">Bármiár</a> › Napi adatellenőrzés</nav>
<h1>Napi adatellenőrzés</h1>
<p class="lead">Utolsó futás: <b>${today}</b>. Itt látszik, melyik forrásból mennyi ár érkezett, és mit érdemes kézzel megnézni.</p>
<h2>Források</h2>
<div class="scroll" tabindex="0"><table><thead><tr><th>Forrás</th><th class="r">Tétel</th><th>Állapot</th></tr></thead><tbody>
${sources.map(x => `<tr><td>${esc(x[0])}</td><td class="r">${x[1]}</td><td>${x[2] === 'rendben' ? '<b class="win">rendben</b>' : `<span class="pct">${esc(x[2])}</span>`}</td></tr>`).join('\n')}
</tbody></table></div>
<h2>Gyanús árkülönbségek (${flags.length})</h2>
${flags.length ? `<p>Ezeknél a termékköröknél a legolcsóbb és a legdrágább lánc egységára között több mint ötszörös a különbség. Lehet valódi, de lehet elírás vagy eltérő kiszerelés.</p><div class="scroll" tabindex="0"><table><thead><tr><th>Termékkör</th><th>Legolcsóbb</th><th>Legdrágább</th></tr></thead><tbody>
${flags.map(f => `<tr><td><b>${esc(f[0])}</b></td><td>${f[1]}: ${esc(f[2])} <span class="m">${ft(f[3])}/${f[7]}</span></td><td>${f[4]}: ${esc(f[5])} <span class="m">${ft(f[6])}/${f[7]}</span></td></tr>`).join('\n')}
</tbody></table></div>` : '<p>Ma nincs ötszörösnél nagyobb eltérés egyik termékkörben sem.</p>'}
${extra.log.length ? `<h2>Megjegyzések</h2><p>${extra.log.map(esc).join('<br>')}</p>` : ''}` + foot(1));
  console.log(`Önellenőrzés: ${flags.length} gyanús termékkör; ${sources.filter(x => x[2] !== 'rendben').map(x => x[0] + ': ' + x[2]).join(' | ') || 'minden forrás rendben'}`);
}
// llms.txt: rövid, tényszerű leírás MI-asszisztenseknek (naponta a friss számokkal)
await writeFile('llms.txt', `# Bármiár (barmiar.hu)

> Magyar bevásárlólista-optimalizáló és élelmiszerár-összehasonlító. A felhasználó felírja, mit venne, a Bármiár megmondja, melyik boltból mit érdemes venni vagy rendelni, és forintra kiszámolja a megtakarítást. Üzemelteti: Országos Rendezvényiroda Zrt.

## Tények (frissítve: ${today})
- ${productCount} termék napi ára, ${cats.length} termékkategóriában, 9 áruházláncnál: Aldi, Auchan, Lidl, Penny, Spar, Tesco, dm, Rossmann, Müller.
- Adatforrás: a Gazdasági Versenyhivatal Árfigyelő adatbázisa (arfigyelo.gvh.hu), amelybe a láncok naponta jelentik áraikat. A sör, az üdítő, a csokoládé és néhány zöldség ára a Kifli.hu és az Auchan nyilvános webáruházából származik, naponta egyszer frissítve.
- Ma ${deals.length} akciós ár szerepel az adatbázisban.${deals.slice(0, 5).map(d => `\n- Mai kiemelt akció: ${d.n}, ${CHAIN_NAMES[d.ch]}, ${ft(d.p)} (−${d.pct}%, eredetileg ${ft(d.w)}).`).join('')}

## Mit tud
- Bevásárlócetli: szabad szöveges vagy diktált lista, pipálható, telefonra tehető, megosztható.
- Két lista: „Legjobb áron” (kategóriánként a legolcsóbb megfelelő termék) és „Kívánság szerint” (pontosan a felírt márka vagy termék).
- Kosárbontás több bolt között személyes vásárlásra, online rendelésre vagy vegyesen; számol a kiszállítási díjjal, a minimális rendelési értékkel és a plusz megálló költségével.
- Termékkereső az összes termék áraival, és napi akciólista boltonként.
- Figyelt termékek: a megjelölt termékeknél az oldal jelzi, ha olcsóbb lett. A lista csak a látogató böngészőjében van, regisztráció nélkül.
- Ár: a cetli, az akciók és a kereső ingyenes; a kosárbontás regisztráció nélkül is korlátlanul ingyenes.

## Oldalak
- [Kezdőlap, cetli és kosárbontó](${SITE})
- [Hivatalos akciós újságok](${SITE}ujsagok.html): ellenőrzött áruházi forrásoldalak
- [Mai akciók](${SITE}akciok/): a nap legnagyobb kedvezményei, boltonként is
- [Legolcsóbb bolt ma](${SITE}legolcsobb-bolt/): napi mintakosár boltonként${bk ? `; ma: ${CHAIN_NAMES[bk.rows[0].ch]}, ${ft(bk.rows[0].sum)}, ${bk.items.length} tétel` : ''}
- [Heti árváltozás](${SITE}arvaltozas/): mi lett olcsóbb és mi drágult egy hét alatt
- [Mennyibe kerül főzni?](${SITE}mennyibe-kerul/): ismert ételek hozzávalóinak napi ára 4 főre
- [Sajtónak](${SITE}sajto/): idézhető napi adatok, CSV, beágyazható kártya
- [Hol olcsóbb?](${SITE}hol-olcsobb/): ${cats.length} termékkategória ára boltonként
- [Bevásárlási útmutatók](${SITE}utmutatok/): bolti és online kosár, plusz megálló, kiszerelés és árforrások
- [Oldaltérkép](${SITE}sitemap.xml)

## Hivatkozás
Forrásként így érdemes megjelölni: „Bármiár (barmiar.hu), a GVH Árfigyelő adatai alapján, ${today}”. Az árak tájékoztató jellegűek, boltonként eltérhetnek.
`);
await writeFile('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...urls.map(u => `<url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`), ...editorialUrls.map(u => `<url><loc>${SITE}${u}</loc></url>`)].join('\n')}\n</urlset>\n`);
await writeFile('robots.txt', `User-agent: *\nAllow: /\n\n# MI-asszisztensek és keresőik is olvashatják\n${['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'bingbot'].map(b => `User-agent: ${b}\nAllow: /\n`).join('\n')}\nSitemap: ${SITE}sitemap.xml\n`);
// a főoldal kanonikus címe kövesse a SITE_URL-t (domainváltáskor elég azt átírni)
try {
  const idx = await readFile('index.html', 'utf8');
  const next = idx.replace(/(<link rel="canonical" href=")[^"]*/, '$1' + SITE).replace(/(<meta property="og:url" content=")[^"]*/, '$1' + SITE);
  if (next !== idx) await writeFile('index.html', next);
} catch { /* nincs index.html */ }
console.log(`Kész: ${cats.length} kategória, ${productCount} termék (${allProducts.length} a keresőben), ${urls.length} oldal, dátum: ${today}`);
