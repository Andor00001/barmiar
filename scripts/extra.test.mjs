import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EXTRA, dueToday, flyerAppliesToday } from './extra.mjs';

test('flyer prices exclude offers that start later', () => {
  assert.equal(flyerAppliesToday('11.23.-től', null, '2026-11-21'), false);
  assert.equal(flyerAppliesToday('11.23. - 11.25.', null, '2026-11-21'), false);
  assert.equal(flyerAppliesToday('11.23.-től', null, '2026-11-23'), true);
});

test('the last day is included for both scraped and manually imported offers', () => {
  assert.equal(flyerAppliesToday('11.19. - 11.22.', null, '2026-11-22'), true);
  assert.equal(flyerAppliesToday('11.22.-ig', null, '2026-11-23'), false);
  assert.equal(flyerAppliesToday('11.19.–11.25. · forrás: Tesco', '2026-11-25', '2026-11-26'), false);
});

test('dates without a year are interpreted across New Year', () => {
  assert.equal(flyerAppliesToday('12.29. – 01.03.', null, '2027-01-01'), true);
  assert.equal(flyerAppliesToday('01.02.-től', null, '2026-12-31'), false);
});


test('soft drinks exclude vodka even when the brand name contains cola', () => {
  const softDrink = EXTRA.find(x => x.id === 9005).fk;
  assert.equal(softDrink('nicolaus vodka, 0,5 l'), false);
  assert.equal(softDrink('vodka cola koktel'), false);
  assert.equal(softDrink('coca-cola 1,5 l'), true);
  assert.equal(softDrink('marka zoldalma szensavas uditoital 2 l'), true);
  assert.equal(softDrink('szensavmentes uditoital'), false);
});

test('Coop offers keep their condition in the name and the unconditional price as the old price', async () => {
  const { parseCoop } = await import('./extra.mjs');
  const item = (type, title, inner) => `<a href="/termek?gtin=1" class="item global-product-item sale-type-${type}"><h3 class="title">${title}</h3>${inner}</a>`;
  const html = '<p>Érvényes: 2026. 12. 03. - 2026. 12. 09.</p>'
    + item('normal', 'Bonduelle csemegekukorica 340 g', '<div class="global-badge double super-price"><p><strong>599 </strong> Ft/db</p></div>')
    + item('coop_klub', 'Cоор Earl Grey tea 30 g', '<div class="price">1 399 Ft/db</div><div class="global-badge double coop-tv"><p><strong>1 299</strong> Ft/db</p></div>')
    + item('sporoljon_tobbet', 'Süsü üdítőital 1000 ml', '<div class="price">699 Ft/db</div><div class="gray">2 db termék vásárlása esetén</div><div class="global-badge double quantity"><p><strong>599</strong> Ft/db</p></div>')
    + item('ismeretlen', 'Valami 1 kg', '<div class="price">999 Ft/db</div><div class="global-badge"><strong>1</strong></div>');
  const r = parseCoop(html);
  assert.equal(r.length, 3);
  assert.deepEqual(r[0], { s: 'coop', n: 'Bonduelle csemegekukorica 340 g', k: 0.34, u: 'kg', p: 599, w: 0, v: '12.03. - 12.09.' });
  assert.equal(r[1].n, 'Coop Earl Grey tea 30 g – Coop Klub-kártyával');
  assert.equal(r[1].p, 1299); assert.equal(r[1].w, 1399);
  assert.equal(r[2].n, 'Süsü üdítőital 1000 ml – 2 db vásárlása esetén');
  assert.equal(r[2].k, 1);
  assert.equal(flyerAppliesToday(r[2].v, null, '2026-12-09'), true);
});

test('cocktail tomatoes are their own product, not plain tomatoes or tomato spreads', () => {
  const by = id => EXTRA.find(x => x.id === id).fk;
  for (const n of ['cherry paradicsom 250 g', 'paradicsom koktel', 'koktel paradicsom csomagolt 500 g', 'magyar furtos bebi-szilvaparadicsom 250 g']) assert.equal(by(9101)(n), true, n);
  for (const n of ['paradicsom ledig', 'furtos paradicsom ledig', 'noa paradicsomos bazsalikomos krem 175 g', 'auchan koktel virsli 200 g']) assert.equal(by(9101)(n), false, n);
  assert.equal(by(9102)('furtos paradicsom ledig'), true);
  assert.equal(by(9102)('lust furtos cherry paradicsom 200g'), false);
  assert.equal(by(9103)('lilahagyma 500 g'), true);
});
test('the core range is refreshed daily, the extended range in turns, oldest first', () => {
  const defs = [{ id: 1 }, { id: 2, strict: true }, { id: 3, strict: true }, { id: 4, strict: true }];
  const ages = { 2: '2026-12-25', 3: '2026-12-23', 4: '2026-12-20' };
  assert.deepEqual(dueToday(defs, ages, '2026-12-25').map(d => d.id), [1, 4, 3]);
  assert.equal(dueToday(defs, ages, '2026-12-25', true).length, 4);
});
