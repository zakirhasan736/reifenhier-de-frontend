import test from 'node:test'
import assert from 'node:assert/strict'
import { cardProps } from '../src/libs/cardProps.ts'

test('cards get only what they render; 3 cheapest offers; count kept', () => {
  const offers = [5, 2, 9, 1, 7].map((p, i) => ({ vendor: 'V' + i, vendor_id: String(i), price: p, affiliate_product_cloak_url: 't' + i, merchant_deep_link: 'https://shop/x', original_affiliate_url: 'https://www.awin1.com/x', payment_icons: ['a', 'b'] }))
  offers[3].in_stock = false
  const p = { _id: '1', slug: 's', product_name: 'P', description: 'long text', related_cheaper: [1, 2], offers, price_trend: { points: Array.from({ length: 90 }, (_, i) => ['d' + i, i]) } }
  const c = cardProps(p)
  assert.equal(c.description, undefined)
  assert.equal(c.related_cheaper, undefined)
  assert.deepEqual(c.offers.map(o => o.price), [2, 5, 7], 'cheapest in stock first, out of stock last')
  assert.deepEqual(Object.keys(c.offers[0]).sort(), ['affiliate_product_cloak_url', 'price', 'vendor', 'vendor_id'])
  assert.equal(c.total_offers, 5)
  assert.equal(c.price_trend.points.length, 31)
  assert.ok(!JSON.stringify(c).includes('awin1.com'))
})

test('three cheapest in price order, then the extra shop, with labels and shipping', () => {
  const offers = [
    { vendor: 'A', price: 80, spot: 'best_price', delivery_cost: '5.90', delivery_time: '2-5 Werktage' },
    { vendor: 'E', price: 90, spot: 'fastest', extra: true, delivery_time: '1-3 Werktage' },
    { vendor: 'D', price: 83, spot: 'third_price' },
    { vendor: 'C', price: 82, spot: 'best_total', delivery_cost: '0' },
  ]
  const c = cardProps({ _id: '1', offers })
  assert.deepEqual(c.offers.map(o => [o.vendor, o.spot]), [['A', 'best_price'], ['C', 'best_total'], ['D', 'third_price'], ['E', 'fastest']])
  assert.equal(c.offers[0].delivery_cost, '5.90')
  assert.equal(c.offers[0].delivery_time, undefined)
  assert.equal(c.offers[3].delivery_time, '1-3 Werktage')
  assert.deepEqual(cardProps(c).offers, c.offers, 'running it twice changes nothing')
})
