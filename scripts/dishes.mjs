// „Mennyibe kerül?” – ismert ételek hozzávalóinak napi ára. A mennyiségek saját, 4 főre szóló mintaadagok, nem egy konkrét recept másolatai.
// Hozzávaló: [termékkör-azonosító, mennyiség a termékkör egységében (kg, l, db)]
export const DISHES = [
  { s: 'szilveszteri-virslivacsora', n: 'Szilveszteri virslivacsora', i: [[23, .8], [9203, .1], [46, .5]] },
  { s: 'lencsefozelek-virslivel', n: 'Lencsefőzelék virslivel', i: [[96, .4], [23, .4], [40, .1], [5, .15], [52, .03], [51, .03], [9203, .03]] },
  { s: 'rakott-krumpli', n: 'Rakott krumpli', i: [[41, 1], [14, 6], [88, .2], [5, .45], [12, .03]] },
  { s: 'gulyasleves', n: 'Gulyásleves', i: [[64, .5], [41, .5], [40, .2], [36, .2], [37, .1], [35, .1], [34, .1], [22, .03], [9209, .015]] },
  { s: 'husleves', n: 'Húsleves', i: [[17, 1.2], [36, .4], [37, .2], [9278, .15], [40, .1], [50, .2]] },
  { s: 'rantott-csirkemell-burgonyaval', n: 'Rántott csirkemell burgonyával', i: [[18, .6], [14, 2], [52, .1], [9210, .15], [51, .3], [41, .8]] },
  { s: 'paprikas-csirke', n: 'Paprikás csirke tésztával', i: [[19, 1], [40, .2], [35, .1], [34, .1], [5, .2], [52, .03], [50, .4], [51, .04], [9209, .015]] },
  { s: 'paprikas-krumpli', n: 'Paprikás krumpli kolbásszal', i: [[41, 1], [88, .2], [40, .15], [35, .1], [22, .03], [9209, .01]] },
  { s: 'lecso', n: 'Lecsó kolbásszal és tojással', i: [[35, 1], [34, .5], [40, .2], [88, .15], [14, 4], [51, .04], [46, .25], [9209, .01]] },
  { s: 'turos-csusza', n: 'Túrós csusza', i: [[50, .5], [9, .5], [5, .33], [90, .15]] },
  { s: 'bolognai-teszta', n: 'Bolognai tészta', i: [[50, .4], [85, .4], [9221, .4], [40, .1], [36, .1], [9242, .05], [51, .03]] },
  { s: 'palacsinta', n: 'Palacsinta lekvárral', i: [[52, .3], [4, .5], [14, 2], [51, .08], [9205, .25]] },
];
const SERVES = 4;
// A felhasznált mennyiség ára (nem a teljes csomagé), hozzávalónként a legolcsóbb láncnál; és egy boltban összeszedve azoknál a láncoknál, ahol a napi áras hozzávalók mind megvannak.
export function dishCost(d, catById) {
  const rows = [], missing = [];
  for (const [id, a] of d.i) {
    const c = catById[id]; if (!c) { missing.push(id); continue; }
    const [ch, e] = Object.entries(c.o).sort((x, y) => x[1].u - y[1].u)[0];
    rows.push({ id, c, a, ch, e, cost: e.u * a });
  }
  if (missing.length) return null;
  const total = rows.reduce((s, r) => s + r.cost, 0), daily = rows.filter(r => !r.c.x), rest = rows.filter(r => r.c.x);
  const chains = [...new Set(daily.flatMap(r => Object.keys(r.c.o)))].filter(ch => daily.every(r => r.c.o[ch]))
    .map(ch => ({ ch, sum: daily.reduce((s, r) => s + r.c.o[ch].u * r.a, 0) })).sort((x, y) => x.sum - y.sum);
  return { rows, total, perHead: total / SERVES, chains, rest, serves: SERVES, list: rows.map(r => r.id + 'x' + +(r.a / r.c.r).toFixed(3)).join(',') };
}
