import assert from 'node:assert/strict'
import { test } from 'node:test'
import { TITLE_HARD_MAX, titleDistinctFromH1 } from '../src/libs/seo/title.ts'
test('article titles are never cut inside a bracket', () => {
  assert.equal(titleDistinctFromH1('Reifendruck im Winter 2026: Wie viel bar bei Kälte? (mit Rechner)'), 'Reifendruck im Winter 2026: Wie viel bar bei Kälte? | Reifexa')
  for (const t of ['Bremsweg auf Schnee & Eis 2026: Winter- vs. Sommerreifen (mit Rechner)', 'Reifencheck 2026: Reifen in 5 Minuten selbst prüfen (Checkliste)', 'Felgen kaufen: Passen sie ans Auto? (mit Felgenrechner)', 'Reifencheck vor Winterurlaub und Rückreise (mit Rechnern)']) {
    const r = titleDistinctFromH1(t)
    console.log(r.length, r)
    assert.ok(r.length <= TITLE_HARD_MAX)
    assert.equal((r.match(/\(/g) || []).length, (r.match(/\)/g) || []).length, r)
  }
})
