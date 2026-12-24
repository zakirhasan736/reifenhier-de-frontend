import test from 'node:test'
import assert from 'node:assert/strict'
import { chartGeometry, indexCsv, indexSvg, pressText, seasonFacts, signed } from '../src/libs/priceIndex.ts'
const W = 'Winterreifen', S = 'Sommerreifen', G = 'Ganzjahresreifen'
const days = ['2026-11-22', '2026-11-29', '2026-12-06', '2026-12-13', '2026-12-20', '2026-12-24']
const ix = (w, s = w.map(() => 100), g = w.map(() => null)) => ({ day: days.at(-1), tyres: 1234, sizes: [], weeks: days.map((day, i) => ({ day, final: i < 5, values: { [W]: w[i], [S]: s[i], [G]: g[i] }, tyres: {} })) })

test('four weeks = exactly four finished weeks; the running week does not count', () => {
  const f = seasonFacts(ix([100, 99, 98, 97, 95, 80]), W)
  assert.equal(Math.round(f.month * 10) / 10, -5); assert.equal(Math.round(f.sinceStart), -20); assert.equal(f.low.day, '2026-12-24')
  assert.equal(seasonFacts(ix([null, 99, 98, 97, 95, 80]), W).month, null)
  assert.equal(seasonFacts(ix([100, 100, 100, 100, 100, 100]), G), null)
})
test('press text is correct German and names the finished week', () => {
  assert.equal(pressText(ix([100, 99, 98, 97, 95, 80])), 'Winterreifen sind im Schnitt 5,0 Prozent günstiger als vor vier Wochen und Sommerreifen genauso teuer. Das zeigt der Reifen-Preisindex von Reifexa.de, Stand 20. Dezember 2026. Er vergleicht die günstigsten Online-Preise von 1.234 Autoreifen.')
  assert.match(pressText(ix([null, null, 100, 99, 98, 97], [null, null, 100, 99, 98, 97])), /^Der Reifen-Preisindex/)
})
test('numbers, CSV with gaps, chart labels apart', () => {
  assert.equal(signed(0.04), '0,0 %'); assert.equal(signed(-4.84), '−4,8 %'); assert.equal(signed(2), '+2,0 %')
  assert.match(indexCsv(ix([100, 99, 98, 97, 95, 80])), /2026-12-24;80,0;100,0;;nein/)
  const g = chartGeometry(ix([100, 100, 100, 100, 100, 100], undefined, [100, 100, 100, 100, 100, 100]), 900, 360, { l: 38, r: 176, t: 14, b: 30 })
  const y = g.lines.map((l) => l.labelY).sort((a, b) => a - b)
  assert.ok(y[1] - y[0] >= 17 && y[2] - y[1] >= 17 && y[2] <= 330)
  assert.ok(!/NaN|undefined/.test(indexSvg(ix([100, 99, null, 97, 95, 80]))))
})
