import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { basketOn, basketWins, dataGaps, priceVerdict, recordDay, weeklyChanges } from './insights.mjs';
import { flyerState } from './extra.mjs';

const ids = Array.from({ length: 20 }, (_, i) => i + 1);
const cat = (id, o) => ({ id, n: 'T' + id, r: 1, u: 'kg', o: Object.fromEntries(Object.entries(o).map(([k, u]) => [k, { u }])) });
const day = o => ids.map(id => cat(id, o));

test('a same-day rerun replaces the last column and does not add a day', () => {
  let h = recordDay(null, day({ lidl: 100, spar: 120 }), '2026-12-24');
  h = recordDay(h, day({ lidl: 90 }), '2026-12-24');
  assert.deepEqual(h.days, ['2026-12-24']); assert.deepEqual(h.u[1].lidl, [90]); assert.deepEqual(h.u[1].spar, [null]);
});
test('a chain that stops reporting is a gap, a chain that never reported is not', () => {
  let h = recordDay(null, day({ lidl: 100, spar: 120 }), '2026-12-24');
  h = recordDay(h, day({ lidl: 100 }), '2026-12-25');
  assert.deepEqual(dataGaps(h, ['lidl', 'spar', 'penny']), ['spar']);
});
test('the basket only sums items every compared chain has, and names absent chains', () => {
  const cats = day({ lidl: 100, aldi: 110 }); delete cats[0].o.aldi;
  const h = recordDay(null, cats, '2026-12-25'), b = basketOn(h, Object.fromEntries(cats.map(c => [c.id, c])), 0, ids);
  assert.equal(b.items.length, 19); assert.equal(b.items.includes(1), false);
  assert.deepEqual(b.rows, [{ ch: 'lidl', sum: 1900 }, { ch: 'aldi', sum: 2090 }]);
  assert.ok(b.absent.includes('spar'));
});
test('one reporting chain is not a comparison', () => {
  const cats = day({ lidl: 100 }), h = recordDay(null, cats, '2026-12-25');
  assert.equal(basketOn(h, Object.fromEntries(cats.map(c => [c.id, c])), 0, ids), null);
  assert.equal(basketWins(h, {}).n, 0);
});
test('weekly change compares a chain with itself, so a missing chain does not look like a price rise', () => {
  let h = recordDay(null, day({ lidl: 100, spar: 50 }), '2026-12-18');
  const now = day({ lidl: 90 }); h = recordDay(h, now, '2026-12-25');
  const w = weeklyChanges(h, now);
  assert.equal(w.up.length, 0); assert.equal(w.down.length, 20); assert.equal(Math.round(w.index), -10); assert.equal(w.since, '2026-12-18');
});
test('price verdict needs two weeks and ignores flat prices', () => {
  assert.equal(priceVerdict([1, 2, 3]), null);
  assert.equal(priceVerdict(Array(20).fill(100)).kind, 'allando');
  assert.equal(priceVerdict([...Array(20).fill(130), 100]).kind, 'legjobb');
  assert.equal(priceVerdict([80, ...Array(20).fill(100), 120]).kind, 'draga');
});
test('the app and the generator agree on which flyer offers are current', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const src = html.slice(html.indexOf('function flyState('), html.indexOf('function budapestDay('));
  const app = vm.runInNewContext(src + ';flyState');
  for (const today of ['2026-12-25', '2026-12-27', '2026-12-31', '2027-01-01', '2027-01-04'])
    for (const v of ['12.27.–12.31. · forrás: Tesco akciós újság', '12.27. - 01.03.', '12.27.-ig', '12.28.-től', '12.14.-től', '', 'készlet erejéig'])
      assert.equal(app(v, today), flyerState(v, null, today), today + ' ' + v);
  assert.equal(flyerState('12.27.–12.31.', null, '2026-12-25'), 'hamarosan');
  assert.equal(flyerState('12.17.–12.24.', null, '2026-12-25'), 'lejart');
});
