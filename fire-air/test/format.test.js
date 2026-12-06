import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseNumber, bahtText, netText, thaiTime, clockText, hoursSince, ageText } from '../web/lib/format.js';

test('parseNumber accepts messy interview input', () => {
  assert.equal(parseNumber(''), 0);
  assert.equal(parseNumber('   '), 0);
  assert.equal(parseNumber('abc'), 0);
  assert.equal(parseNumber('1,500'), 1500);
  assert.equal(parseNumber(' 300 '), 300);
  assert.equal(parseNumber('๓๕๐'), 350);
  assert.equal(parseNumber('12.5'), 12.5);
  assert.equal(parseNumber('-200'), 0);
  assert.equal(parseNumber(undefined), 0);
});

test('bahtText and netText speak plain Thai', () => {
  assert.equal(bahtText(3500), '3,500 บาท');
  assert.equal(bahtText(299.6), '300 บาท');
  assert.equal(bahtText(-3000), '3,000 บาท');
  assert.equal(netText(500), 'ได้ 500 บาท');
  assert.equal(netText(-3000), 'จ่าย 3,000 บาท');
  assert.equal(netText(0), '0 บาท');
  assert.equal(netText(-0.4), '0 บาท');
});

test('thaiTime shows Bangkok time and the Thai year on any device', () => {
  const s = thaiTime('2026-12-05T06:54:00Z');
  assert.ok(s.includes('13:54'), s);
  assert.ok(s.includes('2569'), s);
  assert.ok(s.endsWith('\u00a0น.'), s);
  assert.equal(thaiTime('not a date'), '');
});

test('clockText reads Open-Meteo local times', () => {
  assert.equal(clockText('2026-12-05T18:30'), '18:30\u00a0น.');
  assert.equal(clockText('bad'), '');
  assert.equal(clockText(undefined), '');
});

test('hoursSince and ageText', () => {
  const now = new Date('2026-12-05T12:00:00Z');
  assert.equal(hoursSince('2026-12-05T09:00:00Z', now), 3);
  assert.equal(hoursSince('not a date', now), Infinity);
  assert.equal(hoursSince(null, now), Infinity);
  assert.equal(ageText('not a date', now), 'ไม่ทราบเวลา');
  assert.equal(ageText(null, now), 'ไม่ทราบเวลา');
  assert.equal(ageText('2026-12-05T11:59:40Z', now), 'เมื่อสักครู่');
  assert.equal(ageText('2026-12-05T12:30:00Z', now), 'เมื่อสักครู่');
  assert.equal(ageText('2026-12-05T11:15:00Z', now), '45 นาทีที่แล้ว');
  assert.equal(ageText('2026-12-05T09:00:00Z', now), '3 ชม.ที่แล้ว');
  assert.equal(ageText('2026-12-02T12:00:00Z', now), '3 วันที่แล้ว');
});
