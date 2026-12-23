import assert from 'node:assert/strict'
import { test } from 'node:test'
import { modelName } from '../src/libs/priceDrops.ts'
test('model name without size, index and extras', () => {
  assert.equal(modelName({ product_name: 'Triangle 205/55 R16 94V TW401 XL', brand_name: 'Triangle' }), 'Triangle TW401')
  assert.equal(modelName({ product_name: '185/65 R14 86T Snow Lion TR 777', brand_name: 'Triangle' }), 'Triangle Snow Lion TR 777')
  assert.equal(modelName({ product_name: 'WinterContact TS 870 205/55R16 91H', brand_name: 'Continental' }), 'Continental WinterContact TS 870')
})
