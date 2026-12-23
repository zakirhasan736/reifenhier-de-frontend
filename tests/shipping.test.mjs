import test from 'node:test'
import assert from 'node:assert/strict'
import { shippingCost, shippingLabel } from '../src/libs/money.ts'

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
