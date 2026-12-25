import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DISHES, dishCost } from './dishes.mjs';
const C = { 1: { r: 1, o: { lidl: { u: 100 }, aldi: { u: 200 } } }, 2: { r: .5, o: { lidl: { u: 1000 }, aldi: { u: 400 } } }, 9: { r: 1, x: '2026-12-25', o: { auchan: { u: 50 } } } };
test('dish cost uses the amount eaten, the cheapest chain per ingredient, and a like-for-like one-shop total', () => {
  const r = dishCost({ i: [[1, 2], [2, .5], [9, 1]] }, C);
  assert.equal(r.total, 200 + 200 + 50); assert.equal(r.perHead, 112.5);
  assert.deepEqual(r.chains, [{ ch: 'aldi', sum: 600 }, { ch: 'lidl', sum: 700 }]);
  assert.equal(r.list, '1x2,2x1,9x1');
});
test('a dish with an unpriced ingredient is not published', () => assert.equal(dishCost({ i: [[1, 1], [77, 1]] }, C), null));
test('dish addresses are unique', () => assert.equal(new Set(DISHES.map(d => d.s)).size, DISHES.length));
