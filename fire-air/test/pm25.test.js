import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PM25_BANDS, pm25Band, mean24h } from '../web/lib/pm25.js';

const hours = Array.from({ length: 48 }, (_, i) => new Date(Date.UTC(2026, 11, 4, i)).toISOString().slice(0, 16));

test('pm25Band follows the PCD 2023 thresholds', () => {
  const key = (v) => pm25Band(v)?.key ?? null;
  assert.equal(key(0), 'blue');
  assert.equal(key(15.0), 'blue');
  assert.equal(key(15.04), 'blue');
  assert.equal(key(15.06), 'green');
  assert.equal(key(25.0), 'green');
  assert.equal(key(25.1), 'yellow');
  assert.equal(key(37.5), 'yellow');
  assert.equal(key(37.6), 'orange');
  assert.equal(key(75.0), 'orange');
  assert.equal(key(75.1), 'red');
  assert.equal(key(500), 'red');
});

test('pm25Band rejects values that are not measurements', () => {
  for (const v of [null, undefined, NaN, -1]) assert.equal(pm25Band(v), null);
});

test('bands carry Thai labels and advice', () => {
  assert.deepEqual(PM25_BANDS.map((b) => b.label), ['ดีมาก', 'ดี', 'ปานกลาง', 'เริ่มมีผลกระทบต่อสุขภาพ', 'มีผลกระทบต่อสุขภาพ']);
  for (const b of PM25_BANDS) assert.ok(b.advice.length > 0);
});

test('mean24h averages the 24 hours ending now', () => {
  const values = hours.map((_, i) => i);
  assert.equal(mean24h(hours, values, '2026-12-05T18:00'), 30.5);
  assert.equal(mean24h(hours, values, '2026-12-05T18:30'), 30.5);
});

test('mean24h needs at least 18 real hours', () => {
  const values = hours.map(() => 10);
  for (let i = 19; i < 26; i++) values[i] = null;
  assert.equal(mean24h(hours, values, '2026-12-05T18:00'), null);
  values[19] = 10;
  assert.equal(mean24h(hours, values, '2026-12-05T18:00'), 10);
});

test('mean24h handles empty or mismatched input', () => {
  assert.equal(mean24h([], [], '2026-12-05T18:00'), null);
  assert.equal(mean24h(hours, [1, 2], '2026-12-05T18:00'), null);
});
