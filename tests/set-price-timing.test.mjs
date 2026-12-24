import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
registerHooks({ resolve: (s, c, next) => (s.startsWith('@/') ? next(new URL(`../src/${s.slice(2)}.ts`, import.meta.url).href, c) : next(s, c)) })
const { bestSet, setShippingLabel, setTotal } = await import('../src/libs/setPrice.ts')
const { buyTiming } = await import('../src/libs/buyTiming.ts')

const T = { vendor: 'Reifentiefpreis DE', price: 42.76, delivery_cost: '0' }
const G = { vendor: 'Goodwheel DE', price: 47.15, delivery_cost: '5.95' }
const R = { vendor: 'ReifenDirekt.de', price: '44,60', delivery_cost: 'Kostenlose Lieferung (ab 2 Reifen)' }
const X = { vendor: 'Neuer Shop', price: 40, delivery_cost: '5.95' }

test('set totals follow the rules of each shop', () => {
  assert.equal(setTotal(T, 4), 171.04)
  assert.equal(setTotal(G, 1), 53.1); assert.equal(setTotal(G, 2), 94.3); assert.equal(setTotal(G, 4), 188.6)
  assert.equal(setTotal({ ...G, vendor: 'Reifen24 DE' }, 2), 94.3)
  assert.equal(setTotal(R, 1), null); assert.equal(setTotal(R, 4), 178.4)
})
test('unknown shipping for several tyres gives no total and never wins', () => {
  assert.equal(setTotal(X, 4), null)
  assert.equal(setShippingLabel(X, 4), 'zzgl. Versand laut Shop')
  assert.equal(setTotal({ vendor: 'A', price: 50 }, 4), null)
  assert.equal(bestSet([X, G, T], 4).offer, T); assert.equal(bestSet([X], 4), null)
  assert.equal(bestSet([{ ...T, in_stock: false }, G], 4).offer, G); assert.equal(bestSet(undefined, 4), null)
})
test('buying time: average is weighted by days', () => {
  const today = '2026-12-24'
  // 50 EUR for 30 days, 40 EUR for 10 days: average 47.50
  const r = buyTiming([['2026-11-14', 50], ['2026-12-14', 40]], 40, today)
  assert.equal(r.days, 40); assert.equal(r.average, 47.5); assert.equal(r.level, 'low'); assert.equal(r.lowest, 40)
  assert.equal(buyTiming([['2026-11-14', 50]], 50.5, today).level, 'normal')
  assert.equal(buyTiming([['2026-11-14', 50]], 55, today).level, 'high')
})
test('buying time stays silent without enough data', () => {
  assert.equal(buyTiming([['2026-12-01', 50], ['2026-12-14', 40]], 40, '2026-12-24'), null)
  for (const p of [null, [], 'x']) assert.equal(buyTiming(p, 40, '2026-12-24'), null)
  assert.equal(buyTiming([['2026-11-01', 50]], 0, '2026-12-24'), null)
  assert.equal(buyTiming([['2026-01-01', 90], ['2026-11-01', 50]], 45, '2026-12-24').days, 90)
})
