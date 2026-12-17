import test from 'node:test'
import assert from 'node:assert/strict'
import { offerDeliveryText } from '../src/libs/offerDelivery.ts'

test('offer delivery text: feed value, cleanup, vendor default, unknown', () => {
  assert.equal(offerDeliveryText({ vendor: 'reifen DE', delivery_time: 'sofort versandfertig, Lieferfrist 1-3 Werktage' }), 'sofort versandfertig · 1–3 Werktage')
  assert.equal(offerDeliveryText({ vendor: 'Reifen.com', delivery_time: '1 - 3 Werktage' }), '1–3 Werktage')
  assert.equal(offerDeliveryText({ vendor: 'Reifentiefpreis DE', delivery_time: '' }), '2–5 Werktage')
  assert.equal(offerDeliveryText({ vendor: 'Unknown Shop', delivery_time: '0' }), '')
  assert.equal(offerDeliveryText(null), '')
})
