import test from 'node:test'
import assert from 'node:assert/strict'
import { wheelGeometry, compareWheels, rimWidthRange, alternativeSizes, sizeChangeEffects } from '../src/libs/wheelFitment.ts'

const A = { width: 205, height: 55, diameter: 16, rimWidth: 6.5, et: 45, spacer: 0 }
const B = { width: 225, height: 45, diameter: 17, rimWidth: 7.5, et: 40, spacer: 0 }
const near = (x, y, tol = 0.6) => assert.ok(Math.abs(x - y) <= tol, `${x} ≉ ${y}`)

// Reference values from a public wheel calculator for the same pair.
test('geometry matches reference: diameter, backspace, sidewall', () => {
  const a = wheelGeometry(A), b = wheelGeometry(B)
  near(a.outer, 632); near(b.outer, 634)
  near(a.sidewall, 113, 0.5); near(b.sidewall, 101, 0.5)
  near(a.backspace, 140.25, 0.01); near(b.backspace, 147.95, 0.01)
  near(a.circumference, 1985, 1); near(b.circumference, 1993, 1)
})

test('clearance deltas match reference (suspension +5/+8, fender +15/+18, scrub +5)', () => {
  const c = compareWheels(A, B)
  near(c.tyreInner, 5); near(Math.round(c.rimInner), 8, 0)
  near(c.tyreOuter, 15); near(Math.round(c.rimOuter), 18, 0)
  near(c.scrubChange, 5)
  near(c.speedAt(60), 60.2, 0.06)
  assert.equal(c.status.brakes, 'ok')
  assert.equal(c.status.wheelWell, 'ok')
  assert.equal(c.status.fender, 'ok')
})

test('spacer reduces effective ET and pushes the wheel out', () => {
  const c = compareWheels(A, { ...B, spacer: 15 })
  assert.equal(c.b.etEff, 25)
  near(c.tyreOuter, 30)
  near(c.tyreInner, -10)
})

test('tight fender clearance is flagged', () => {
  const c = compareWheels(A, { ...B, spacer: 30 }, { fender: 20, wheelWell: 30, suspension: 50, scrub: 0 })
  assert.equal(c.status.fender, 'bad')
})

test('rim width guide', () => {
  assert.deepEqual(rimWidthRange(205, 55), { rec: 6.5, min: 5.5, max: 7.5 })
  assert.equal(rimWidthRange(225, 45).rec, 7.5)
  assert.equal(rimWidthRange(225, 40).rec, 8)
})

test('alternative sizes include OE and well-known plus sizes', () => {
  const rows = alternativeSizes(A)
  const all = rows.flatMap(r => r.cells)
  const find = (w, h, d) => all.find(c => c.width === w && c.height === h && c.diameter === d)
  assert.equal(find(205, 55, 16).kind, 'oe')
  assert.equal(find(225, 45, 17).kind, 'recommended')
  assert.ok(find(225, 40, 18))
  assert.ok(find(195, 65, 15))
  assert.ok(all.every(c => Math.abs(c.deltaPct) <= 3))
})

test('effects for a plus-one size', () => {
  const keys = sizeChangeEffects(A, B).map(e => `${e.key}:${e.dir}`)
  assert.ok(keys.includes('dry:better'))
  assert.ok(keys.includes('comfort:worse'))
  assert.ok(keys.includes('brake:better'))
  assert.deepEqual(sizeChangeEffects(A, A), [])
})
