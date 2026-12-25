// Az index.html értelmezőjének és kosárszámolásának tesztje kis, kitalált adaton.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const m = { exports: {} };
vm.runInNewContext(html.split('<script>').find(x => x.startsWith('\n(function(){')).split('</script>')[0], { module: m });
const E = m.exports, V = 'Zöldség, gyümölcs', T = 'Tartós élelmiszerek, italok', M = 'Tejtermék, sajt, tojás';
const cat = (id, n, g, u, r, k, x) => ({ id, n, g, u, r, k, w: [], x, o: { lidl: { n, k: r, p: 100, u: 100 / r } } });
E.setData({ cats: [cat(31, 'Banán', V, 'kg', 1, ['banan']), cat(41, 'Burgonya', V, 'kg', 1, ['krumpli', 'burgonya']), cat(34, 'Paradicsom', V, 'kg', 1, ['paradicsom']), cat(9101, 'Koktélparadicsom', V, 'kg', .25, ['koktelparadicsom', 'koktel paradicsom'], '2026-12-25'),
  cat(52, 'Finomliszt', T, 'kg', 1, ['liszt']), cat(12, 'Vaj', M, 'kg', .25, ['vaj']), cat(14, 'Tojás', M, 'db', 10, ['tojas']), cat(94, 'Zsemle', 'Pékáru', 'kg', .055, ['zsemle']), cat(1, 'Friss tej 2,8%', M, 'l', 1, ['tej'])] });
const row = (n, c, k, lidl, aldi = 0) => [n, c, k, [lidl, aldi], 0];
E.setProducts({ chains: ['lidl', 'aldi'], p: [row('Banán lédig', 31, 1, 400), row('Burgonya 2kg hálós', 41, 2, 500), row('Burgonya lédig', 41, 1, 300), row('Paradicsom 1kg', 34, 1, 500), row('Cherry paradicsom 250 g', 9101, .25, 450), row('Finomliszt 1 kg', 52, 1, 200), row('Vaj 250 g', 12, .25, 700), row('Tojás M 10 db', 14, 10, 600), row('Zsemle 55 g', 94, .055, 60), row('Olcsó tej 1 l', 1, 1, 280), row('Mizo tej 1 l', 1, 1, 390)] });
const one = t => { const r = E.parseText(t); assert.equal(r.items.length, 1, t); return r.items[0]; };
const sum = (t, wish = false) => { const i = one(t); return E.quote('lidl', { pid: i.pid, q: i.q, w: i.w, d: i.d }, false, wish); };

test('cocktail tomatoes, in one word or two, are not priced as plain tomatoes', () => {
  for (const t of ['koktélparadicsom', 'Koktél paradicsom', 'koktélparadicsomot']) assert.equal(one(t).pid, 9101, t);
  assert.equal(sum('koktélparadicsom').sum, 450);
});
test('pieces of weighed goods are estimated by weight, not read as kilos', () => {
  const i = one('3 banán'); assert.equal(i.d, 3); assert.ok(Math.abs(i.q - .54) < .001); assert.equal(sum('3 banán').sum, 216);
  assert.equal(sum('5 zsemle').e.packs, 5);
});
test('half and quarter kilos are understood', () => {
  assert.equal(one('fél kiló krumpli').q, .5); assert.equal(one('fél kg krumpli').w, ''); assert.equal(one('negyed kiló krumpli').q, .25); assert.equal(one('20 dkg krumpli').q, .2);
});
test('only weighed goods are divisible, packs are bought whole', () => {
  assert.equal(sum('fél kiló krumpli').sum, 150); assert.equal(sum('fél kiló liszt').sum, 200); assert.equal(sum('10 tojás').sum, 600);
});
test('a different product hidden in a compound word gets no price instead of a wrong one', () => {
  const r = E.parseText('édesburgonya'); const i = r.items[0];
  if (i) { assert.equal(E.otherThing(i), true); assert.equal(E.quote('lidl', i, false, false), null); } else assert.equal(r.custom.length, 1);
});
test('a written brand is priced as that brand in the wish list', () => {
  assert.equal(sum('Mizo tej', true).sum, 390); assert.equal(sum('Mizo tej').sum, 280);
});
test('several items separated by commas or new lines are all added', () => {
  const r = E.parseText('tej, 3 banán\nvaj'); assert.deepEqual(Array.from(r.items, i => i.pid), [1, 31, 12]);
});
test('the add field has a visible button and handles line-break-only keyboards', () => {
  assert.match(html, /<button class="np-plus" type="submit" id="add-btn">Hozzáad<\/button>/); assert.match(html, /enterkeyhint="done"/); assert.ok(html.includes("t.value.indexOf('\\n')>=0"));
});
test('look-alike words stay on the list without a wrong price', () => {
  for (const w of ['sóska', 'rukkola', 'vaníliás cukor', 'csirke zúza']) { const r = E.parseText(w); assert.equal(r.items.length, 0, w); assert.equal(r.custom[0], w); }
  assert.deepEqual(Array.from(E.parseText('vaníliás cukor, tej').items, i => i.pid), [1]);
});
