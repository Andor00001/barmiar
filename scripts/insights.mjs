// Bármiár – kimutatások a napi bolti árakból: láncok ártörténete, adatkiesés, heti árváltozás, napi mintakosár.
// Csak számol, hálózatot és fájlt nem használ. Teszt: scripts/insights.test.mjs
export const GROCERS = ['aldi', 'auchan', 'lidl', 'penny', 'spar', 'tesco'];
// A mintakosár: gyakori alaptételek GVH-termékkör szerint. Csak az számít bele, ami az összes összehasonlított láncnál megvan aznap.
export const BASKET = [1, 5, 7, 10, 11, 12, 14, 16, 18, 85, 24, 23, 28, 31, 34, 35, 36, 40, 41, 46, 50, 51, 52, 54, 95, 61, 67, 101, 126, 131, 134, 143];
const MAX_DAYS = 60, MIN_ITEMS = 12;

// A mai egységárak beírása: u[termékkör][lánc][nap]. Ugyanaznap újra futtatva a mai oszlopot írja felül.
export function recordDay(h, cats, today) {
  if (!h || !Array.isArray(h.days) || !h.u) h = { days: [], u: {} };
  if (h.days[h.days.length - 1] !== today) h.days.push(today);
  const i = h.days.length - 1;
  for (const id in h.u) for (const ch in h.u[id]) { const a = h.u[id][ch]; while (a.length <= i) a.push(null); a[i] = null; }
  for (const c of cats) for (const ch in c.o) {
    const byChain = h.u[c.id] || (h.u[c.id] = {}), a = byChain[ch] || (byChain[ch] = new Array(i + 1).fill(null));
    a[i] = c.o[ch].u;
  }
  while (h.days.length > MAX_DAYS) { h.days.shift(); for (const id in h.u) for (const ch in h.u[id]) h.u[id][ch].shift(); }
  return h;
}

const coverage = (h, ch, i) => { let n = 0; for (const id in h.u) if (h.u[id][ch] && h.u[id][ch][i] > 0) n++; return n; };
// Mely láncoktól hiányzik ma az adat zöme? (a korábbi hét legjobb napjának felét sem éri el)
export function dataGaps(h, chains) {
  const last = h.days.length - 1;
  return chains.filter(ch => { let best = 0; for (let i = Math.max(0, last - 7); i < last; i++) best = Math.max(best, coverage(h, ch, i)); return best >= 20 && coverage(h, ch, last) < best / 2; });
}

// Egy nap mintakosara: azonos tételek, azonos mennyiség, láncanként a legkedvezőbb egységárral.
export function basketOn(h, catById, i, ids = BASKET) {
  const at = (id, ch) => { const a = h.u[id] && h.u[id][ch]; return a && a[i] > 0 ? a[i] : 0; };
  const known = ids.filter(id => catById[id]);
  const chains = GROCERS.filter(ch => known.filter(id => at(id, ch)).length >= known.length * 0.7);
  if (chains.length < 2) return null;
  const items = known.filter(id => chains.every(ch => at(id, ch)));
  if (items.length < MIN_ITEMS) return null;
  const rows = chains.map(ch => ({ ch, sum: Math.round(items.reduce((s, id) => s + at(id, ch) * catById[id].r, 0)) })).sort((a, b) => a.sum - b.sum);
  return { items, rows, absent: GROCERS.filter(ch => !chains.includes(ch)) };
}
export function basketWins(h, catById, days = 30) {
  const wins = {}; let n = 0, from = '';
  for (let i = Math.max(0, h.days.length - days); i < h.days.length; i++) {
    const b = basketOn(h, catById, i); if (!b) continue;
    if (!n) from = h.days[i]; n++;
    for (const r of b.rows) if (r.sum === b.rows[0].sum) wins[r.ch] = (wins[r.ch] || 0) + 1;
  }
  return { n, from, wins: Object.entries(wins).sort((a, b) => b[1] - a[1]) };
}

// Heti változás láncon belül: ugyanannak a láncnak a legolcsóbb ilyen terméke ma és egy hete.
// A 60%-nál nagyobb ugrás jellemzően más termék vagy elírás, ezért kimarad.
export function weeklyChanges(h, cats, span = 7) {
  const last = h.days.length - 1;
  if (last < 1) return null;
  const target = new Date(Date.parse(h.days[last] + 'T00:00:00Z') - span * 864e5).toISOString().slice(0, 10);
  let from = -1; for (let i = 0; i < last; i++) if (h.days[i] <= target) from = i;
  if (from < 0) return null;
  const all = [];
  for (const c of cats) for (const ch in c.o) {
    const a = h.u[c.id] && h.u[c.id][ch]; if (!a || !(a[from] > 0) || !(a[last] > 0)) continue;
    const pct = (a[last] / a[from] - 1) * 100;
    if (Math.abs(pct) <= 60) all.push({ c, ch, from: a[from], to: a[last], pct });
  }
  if (!all.length) return null;
  const index = (Math.exp(all.reduce((s, x) => s + Math.log(x.to / x.from), 0) / all.length) - 1) * 100;
  return { since: h.days[from], pairs: all.length, index, down: all.filter(x => x.pct <= -3).sort((a, b) => a.pct - b.pct), up: all.filter(x => x.pct >= 3).sort((a, b) => b.pct - a.pct) };
}

// Mennyire jó a mai ár a követett időszakhoz képest?
export function priceVerdict(values) {
  const v = values.filter(x => x > 0); if (v.length < 14) return null;
  const now = v[v.length - 1], lo = Math.min(...v), hi = Math.max(...v), mid = [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
  const steady = hi <= lo * 1.03;
  return { now, lo, hi, mid, days: v.length, kind: steady ? 'allando' : now <= lo * 1.005 ? 'legjobb' : now <= mid * 0.92 ? 'jo' : now >= mid * 1.1 ? 'draga' : 'atlagos', over: Math.round((now / lo - 1) * 100) };
}
