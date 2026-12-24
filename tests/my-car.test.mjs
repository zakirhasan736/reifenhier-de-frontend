import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
registerHooks({ resolve: (s, c, next) => (s.startsWith('@/') ? next(new URL(`../src/${s.slice(2)}.ts`, import.meta.url).href, c) : next(s, c)) })
const { changes, remember, seasonCalendar } = await import('../src/libs/myCar.ts')
const { normSize, tyreSizesForRim } = await import('../src/libs/rimTyres.ts')
const { ageAdvice, tyreAge } = await import('../src/libs/tyreAge.ts')

test('last visit: earlier day is the base, same day keeps it, other size starts new', () => {
  const a = remember(null, 'k', '2026-12-10', { x: 50, y: 60 }); assert.deepEqual(changes(a), {})
  const b = remember(a, 'k', '2026-12-24', { x: 47.5, y: 60.05, z: 40 })
  assert.equal(b.base.day, '2026-12-10'); assert.deepEqual(changes(b), { x: -2.5 })
  const c = remember(b, 'k', '2026-12-24', { x: 52, y: 60 })
  assert.equal(c.base.day, '2026-12-10'); assert.deepEqual(changes(c), { x: 2 })
  assert.equal(remember(c, 'other', '2026-12-24', { x: 1 }).base, undefined)
  assert.equal(remember({ key: 'k', day: 'x', now: null }, 'k', '2026-12-24', {}).base, undefined)
})
test('calendar: next October and next Easter, lines not too long', () => {
  const t = seasonCalendar({ make: 'VW', model: 'Golf, Variant', size: '205/55 R16' }, { winter: 'https://www.reifexa.de/w', summer: 'https://www.reifexa.de/s' }, new Date(2026, 11, 24))
  assert.match(t, /DTSTART;VALUE=DATE:20271001/); assert.match(t, /DTSTART;VALUE=DATE:20270328/); assert.match(t, /DTEND;VALUE=DATE:20270329/)
  assert.match(t.replace(/\r\n /g, ''), /Winterreifen für VW Golf\\, Variant/)
  assert.ok(t.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75))
})
test('tyre sizes for a rim', () => {
  assert.deepEqual(tyreSizesForRim(7, 16), ['195/55 R16', '205/55 R16', '205/60 R16', '215/60 R16', '215/65 R16'])
  assert.deepEqual(tyreSizesForRim(8, 17), ['225/45 R17', '225/50 R17']); assert.deepEqual(tyreSizesForRim(8, 19), [])
  assert.equal(normSize('205/55R16 91V'), '205/55 R16'); assert.equal(normSize(''), '')
})
test('tyre age from the DOT number', () => {
  const today = new Date('2026-12-24T12:00:00Z')
  const a = tyreAge('2324', today); assert.deepEqual([a.week, a.year, a.made.toISOString().slice(0, 10)], [23, 2024, '2024-06-03']); assert.ok(a.years > 2.5 && a.years < 2.6)
  for (const bad of ['', '12', '5424', '0024', '1099', '248']) assert.ok('error' in tyreAge(bad, today), bad)
  assert.equal(ageAdvice(7, 'Winterreifen').level, 'check'); assert.equal(ageAdvice(7, 'Sommerreifen').level, 'ok'); assert.equal(ageAdvice(8, 'Ganzjahresreifen').level, 'replace'); assert.equal(ageAdvice(10, 'Sommerreifen').level, 'replace')
})
