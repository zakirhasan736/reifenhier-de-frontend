import test from 'node:test'
import assert from 'node:assert/strict'
import { bestTotalOffer, shippingCost, shippingForSort, shippingLabel } from '../src/libs/money.ts'

test('missing shipping cost is unknown, never free', () => {
  for (const v of ['', null, undefined, 'siehe Shop']) {
    assert.equal(shippingCost(v), null)
    assert.equal(shippingLabel(v), 'zzgl. Versand laut Shop')
  }
})
test('free and paid shipping', () => {
  for (const v of ['0', '0.00', 0, 'kostenlos']) assert.equal(shippingLabel(v), 'Versand kostenlos')
  assert.equal(shippingLabel('5.90'), '+ 5,90 € Versand')
  assert.equal(shippingLabel('4,95 EUR'), '+ 4,95 € Versand')
})

test('"free from 2 tyres" keeps its condition and is not read as 2 euro', () => {
  const v = 'Kostenlose Lieferung (ab 2 Reifen)'
  assert.equal(shippingCost(v), null)
  assert.equal(shippingLabel(v), 'Ab 2 Reifen versandfrei')
  assert.equal(shippingForSort(v), 0)
  assert.equal(shippingForSort(''), null)
})
test('best total: only another shop, only with fixed shipping costs everywhere', () => {
  const o = (vendor, price, delivery_cost, in_stock = true) => ({ vendor, price, delivery_cost, in_stock })
  assert.equal(bestTotalOffer([o('A', 80, '5.95'), o('B', 82, '0')]).vendor, 'B')
  assert.equal(bestTotalOffer([o('A', 80, '0'), o('B', 82, '0')]), null)
  assert.equal(bestTotalOffer([o('A', 80, '5.95'), o('B', 82, '0'), o('C', 90, '')]), null)
  assert.equal(bestTotalOffer([o('A', 80, '5.95'), o('B', 70, '0', false)]), null)
})
