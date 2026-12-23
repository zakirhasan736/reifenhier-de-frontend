import test from 'node:test'
import assert from 'node:assert/strict'
import { exitGateHtml, needsExitGate } from '../src/libs/analytics/exitGate.ts'

test('only a GET without the browser marker is held back', () => {
  assert.equal(needsExitGate('GET', new URLSearchParams('t=abc')), true)
  assert.equal(needsExitGate('GET', new URLSearchParams('t=abc&js=1')), false)
  assert.equal(needsExitGate('POST', new URLSearchParams('t=abc')), false)
})

test('the page escapes the query and never contains an AWIN address', () => {
  const html = exitGateHtml('/to?t=abc&vendor="><script>alert(1)</script>')
  assert.ok(!html.includes('<script>alert(1)'))
  assert.ok(html.includes('&quot;&gt;&lt;script&gt;'))
  assert.ok(!html.includes('awin1.com'))
})
