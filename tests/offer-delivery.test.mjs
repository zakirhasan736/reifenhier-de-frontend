import test from 'node:test'
import assert from 'node:assert/strict'
import { fastestDeliveryDays, maxDeliveryDays, offerDeliveryText } from '../src/libs/offerDelivery.ts'

test('offer delivery text: feed value, cleanup, vendor default, unknown', () => {
  assert.equal(offerDeliveryText({ vendor: 'reifen DE', delivery_time: 'sofort versandfertig, Lieferfrist 1-3 Werktage' }), 'sofort versandfertig · 1–3 Werktage')
  assert.equal(offerDeliveryText({ vendor: 'Reifen.com', delivery_time: '1 - 3 Werktage' }), '1–3 Werktage')
  assert.equal(offerDeliveryText({ vendor: 'Reifentiefpreis DE', delivery_time: '' }), '2–5 Werktage')
  assert.equal(offerDeliveryText({ vendor: 'Unknown Shop', delivery_time: '0' }), '')
  assert.equal(offerDeliveryText(null), '')
})

test('fastest delivery only when every shop in stock states it and they differ', () => {
  const o = (vendor, delivery_time, in_stock = true) => ({ vendor, delivery_time, in_stock })
  assert.equal(maxDeliveryDays(o('Reifen24 DE', 'sofort versandfertig, Lieferfrist 1-3 Werktage')), 3)
  assert.equal(fastestDeliveryDays([o('Reifentiefpreis DE', ''), o('Reifen24 DE', '1-3 Werktage')]), 3)
  assert.equal(fastestDeliveryDays([o('A', '1-3 Werktage'), o('B', '1 - 3 Werktage')]), null)
  assert.equal(fastestDeliveryDays([o('A', ''), o('B', '1-3 Werktage')]), null)
  assert.equal(fastestDeliveryDays([o('A', '2-5 Werktage'), o('B', '1-3 Werktage', false)]), null)
})
