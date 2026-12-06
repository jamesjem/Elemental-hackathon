import { test } from 'node:test';
import assert from 'node:assert/strict';
import { smokeVerdict, smokeMessage, schoolAdvice } from '../web/lib/smoke.js';
import { destinationPoint } from '../web/lib/geo.js';
import { pm25Band } from '../web/lib/pm25.js';
import { SMOKE_SETTINGS as S } from '../web/lib/config.js';

const school = { lat: 18.79, lon: 98.99 };
const now = new Date('2026-12-05T12:00:00Z');
const fireAt = (bearing, km) => ({ ...destinationPoint(school, bearing, km), t: '2026-12-05T06:00:00Z', c: 'nominal' });
const verdict = (fires, wind, fetchedAt = '2026-12-05T10:00:00Z') =>
  smokeVerdict({ place: school, fires, fetchedAt, wind, now, settings: S });

test('settings are the spec defaults', () => {
  assert.deepEqual(S, { radiusKm: 30, sectorDeg: 45, calmKmh: 5, maxFireAgeHours: 12, hotspotMaxAgeHours: 18 });
});

test('an old hotspot upwind is ignored: the fire may be out', () => {
  const old = { ...fireAt(10, 12), t: '2026-12-04T12:00:00Z' }; // 24 h before now
  const v = verdict([old], { speedKmh: 8, fromDeg: 0 });
  assert.deepEqual([v.level, v.inRadius], ['clear', 0]);
});

test('fire upwind within radius → likely', () => {
  const v = verdict([fireAt(10, 12)], { speedKmh: 8, fromDeg: 0 });
  assert.equal(v.level, 'likely');
  assert.equal(v.reason, 'upwind');
  assert.equal(v.upwind, 1);
  assert.equal(v.inRadius, 1);
  assert.equal(Math.round(v.nearest.distanceKm), 12);
});

test('upwind sector wraps around north', () => {
  assert.equal(verdict([fireAt(340, 12)], { speedKmh: 8, fromDeg: 20 }).level, 'likely');
});

test('fire downwind → watch', () => {
  const v = verdict([fireAt(180, 12)], { speedKmh: 8, fromDeg: 0 });
  assert.deepEqual([v.level, v.reason], ['watch', 'not-upwind']);
});

test('calm wind with a nearby fire → watch (calm)', () => {
  const v = verdict([fireAt(180, 12)], { speedKmh: 3, fromDeg: 0 });
  assert.deepEqual([v.level, v.reason], ['watch', 'calm']);
});

test('nearby fire without wind data → watch (no-wind)', () => {
  const v = verdict([fireAt(10, 12)], null);
  assert.deepEqual([v.level, v.reason], ['watch', 'no-wind']);
});

test('only far fires → clear, nearest still reported', () => {
  const v = verdict([fireAt(10, 85)], { speedKmh: 8, fromDeg: 0 });
  assert.equal(v.level, 'clear');
  assert.equal(v.inRadius, 0);
  assert.equal(Math.round(v.nearest.distanceKm), 85);
});

test('no fires at all → clear with no nearest', () => {
  const v = verdict([], { speedKmh: 8, fromDeg: 0 });
  assert.equal(v.level, 'clear');
  assert.equal(v.nearest, null);
});

test('stale hotspot data is never reported as clear', () => {
  const v = verdict([], { speedKmh: 8, fromDeg: 0 }, '2026-12-04T20:00:00Z');
  assert.deepEqual([v.level, v.reason], ['unknown', 'stale']);
  assert.equal(verdict([], { speedKmh: 8, fromDeg: 0 }, null).reason, 'stale');
});

test('missing hotspot data → unknown (no-data)', () => {
  assert.deepEqual([verdict(null, null).level, verdict(null, null).reason], ['unknown', 'no-data']);
});

test('messages never sound certain', () => {
  const cases = [
    verdict([fireAt(10, 12)], { speedKmh: 8, fromDeg: 0 }),
    verdict([fireAt(180, 12)], { speedKmh: 8, fromDeg: 0 }),
    verdict([fireAt(180, 12)], { speedKmh: 3, fromDeg: 0 }),
    verdict([fireAt(10, 12)], null),
    verdict([fireAt(10, 85)], { speedKmh: 8, fromDeg: 0 }),
    verdict([], { speedKmh: 8, fromDeg: 0 }),
    verdict([], null, null),
    verdict(null, null),
  ];
  for (const v of cases) {
    const m = smokeMessage(v, S);
    assert.ok(m.title && m.detail, v.reason);
    assert.ok(!/แน่นอน|แน่ๆ/.test(m.title + m.detail), m.title);
  }
  assert.match(smokeMessage(cases[0], S).title, /มีโอกาส/);
  assert.match(smokeMessage(cases[0], S).detail, /ทิศเหนือ/);
  assert.match(smokeMessage(cases[4], S, now).detail, /ใกล้สุดห่าง 85 กม\. · ทางทิศเหนือ · ดาวเทียมเห็น 6 ชม\.ที่แล้ว/);
});

test('schoolAdvice follows the PM2.5 band and adds a smoke heads-up', () => {
  assert.equal(schoolAdvice(pm25Band(50), 'clear'), pm25Band(50).advice);
  assert.match(schoolAdvice(pm25Band(10), 'likely'), /มีโอกาสที่ควันจะมา/);
  assert.equal(schoolAdvice(pm25Band(80), 'likely'), pm25Band(80).advice);
  assert.match(schoolAdvice(null, 'likely'), /เตรียมหน้ากาก/);
  assert.match(schoolAdvice(null, 'unknown'), /Air4Thai/);
});

const fireSeen = (bearing, km, t) => ({ ...fireAt(bearing, km), t });

test('upwind detail names the nearest UPWIND fire, not the nearest overall', () => {
  const v = verdict([fireAt(180, 5), fireAt(200, 15), fireAt(10, 25)], { speedKmh: 8, fromDeg: 0 });
  assert.deepEqual([v.inRadius, v.upwind], [3, 1]);
  const d = smokeMessage(v, S, now).detail;
  assert.match(d, /1 จุดทางนั้น/);
  assert.match(d, /\(ใกล้สุดห่าง 25 กม\. · ทางทิศเหนือ · ดาวเทียมเห็น 6 ชม\.ที่แล้ว\)$/);
  assert.ok(!d.includes('ทางทิศใต้'), d);
});

test('calm, not-upwind and no-wind details carry the count and the nearest fire', () => {
  const fires = [fireAt(180, 12), fireAt(170, 20)];
  const tail = /\(ใกล้สุดห่าง 12 กม\. · ทางทิศใต้ · ดาวเทียมเห็น 6 ชม\.ที่แล้ว\)/;
  for (const wind of [{ speedKmh: 3, fromDeg: 0 }, { speedKmh: 8, fromDeg: 0 }, null]) {
    const d = smokeMessage(verdict(fires, wind), S, now).detail;
    assert.match(d, /2 จุด/);
    assert.match(d, tail);
  }
});

test('a fire under 1 km away is not rounded to 0', () => {
  const d = smokeMessage(verdict([fireAt(180, 0.3)], { speedKmh: 8, fromDeg: 0 }), S, now).detail;
  assert.match(d, /ใกล้สุดห่างไม่ถึง 1 กม\./);
});

test('the satellite time of the nearest fire is shown as an age', () => {
  const d = smokeMessage(verdict([fireSeen(180, 12, '2026-12-05T09:00:00Z')], { speedKmh: 8, fromDeg: 0 }), S, now).detail;
  assert.match(d, /ดาวเทียมเห็น 3 ชม\.ที่แล้ว/);
});

test('stale and no-data details have no nearest text', () => {
  assert.ok(!/ใกล้สุด/.test(smokeMessage(verdict([], null, null), S, now).detail));
  assert.ok(!/ใกล้สุด/.test(smokeMessage(verdict(null, null), S, now).detail));
});
