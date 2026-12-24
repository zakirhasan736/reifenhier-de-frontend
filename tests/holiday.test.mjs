import test from 'node:test';
import assert from 'node:assert/strict';
import { holidayOf, deliveryNote, shopLabel, sizeLabel, HOLIDAY_GUIDES } from '../src/libs/holiday.ts';

test('Christmas, New Year, then nothing: German time', () => {
  assert.equal(holidayOf(new Date('2026-11-30T12:00:00Z')), null);
  assert.equal(holidayOf(new Date('2026-12-24T00:31:00Z')), 'christmas');
  assert.equal(holidayOf(new Date('2026-12-26T22:59:00Z')), 'christmas');
  assert.equal(holidayOf(new Date('2026-12-26T23:01:00Z')), 'newyear');
  assert.equal(holidayOf(new Date('2027-01-06T22:59:00Z')), 'newyear');
  assert.equal(holidayOf(new Date('2027-01-06T23:01:00Z')), null);
});

test('delivery note only while it is true', () => {
  assert.equal(deliveryNote(new Date('2026-12-20T12:00:00Z')), '');
  assert.match(deliveryNote(new Date('2026-12-25T12:00:00Z')), /28\. Dezember/);
  assert.match(deliveryNote(new Date('2026-12-30T12:00:00Z')), /Neujahr/);
  assert.equal(deliveryNote(new Date('2027-01-02T12:00:00Z')), '');
});

test('names', () => {
  assert.equal(shopLabel('Reifentiefpreis DE'), 'Reifentiefpreis');
  assert.equal(shopLabel('reifen DE'), 'reifen.de');
  assert.equal(sizeLabel('215/65 R16', '215/65 R16C 109R Winter LT'), '215/65 R16C');
  assert.equal(sizeLabel('205/55 R16', '205/55 R16 94V TW401 XL'), '205/55 R16');
  assert.equal(HOLIDAY_GUIDES.christmas.length, 2);
});
