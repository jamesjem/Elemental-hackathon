import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distanceKm, bearingDeg, angleDiffDeg, destinationPoint, sectorPolygon, compassTh } from '../web/lib/geo.js';

const near = (actual, expected, tol) =>
  assert.ok(Math.abs(actual - expected) <= tol, `${actual} is not within ${tol} of ${expected}`);

test('distanceKm: one degree of latitude is 111.195 km', () => {
  near(distanceKm({ lat: 0, lon: 0 }, { lat: 1, lon: 0 }), 111.195, 0.001);
  assert.equal(distanceKm({ lat: 18.79, lon: 98.99 }, { lat: 18.79, lon: 98.99 }), 0);
});

test('distanceKm: Bangkok to Chiang Mai is about 582.46 km', () => {
  near(distanceKm({ lat: 13.7563, lon: 100.5018 }, { lat: 18.7883, lon: 98.9853 }), 582.46, 0.05);
});

test('bearingDeg: cardinal directions in [0, 360)', () => {
  const o = { lat: 0, lon: 0 };
  near(bearingDeg(o, { lat: 1, lon: 0 }), 0, 1e-9);
  near(bearingDeg(o, { lat: 0, lon: 1 }), 90, 1e-9);
  near(bearingDeg(o, { lat: -1, lon: 0 }), 180, 1e-9);
  near(bearingDeg(o, { lat: 0, lon: -1 }), 270, 1e-9);
});

test('angleDiffDeg wraps around north', () => {
  assert.equal(angleDiffDeg(350, 10), 20);
  assert.equal(angleDiffDeg(10, 350), 20);
  assert.equal(angleDiffDeg(0, 180), 180);
  assert.equal(angleDiffDeg(90, 90), 0);
  assert.equal(angleDiffDeg(0, 360), 0);
});

test('destinationPoint travels the given distance and direction', () => {
  const p = destinationPoint({ lat: 0, lon: 0 }, 90, 111.19492664455873);
  near(p.lat, 0, 1e-9);
  near(p.lon, 1, 1e-9);
  const school = { lat: 18.79, lon: 98.99 };
  near(distanceKm(school, destinationPoint(school, 225, 30)), 30, 1e-6);
});

test('sectorPolygon: center, then an arc of steps + 1 points', () => {
  const c = { lat: 18.79, lon: 98.99 };
  const poly = sectorPolygon(c, 0, 45, 30, 12);
  assert.equal(poly.length, 14);
  assert.deepEqual(poly[0], c);
  for (const p of poly.slice(1)) near(distanceKm(c, p), 30, 1e-6);
  near(bearingDeg(c, poly[1]), 315, 1e-6);
  near(bearingDeg(c, poly[13]), 45, 1e-6);
});

test('compassTh names 8 directions in Thai', () => {
  assert.equal(compassTh(0), 'เหนือ');
  assert.equal(compassTh(22), 'เหนือ');
  assert.equal(compassTh(23), 'ตะวันออกเฉียงเหนือ');
  assert.equal(compassTh(90), 'ตะวันออก');
  assert.equal(compassTh(180), 'ใต้');
  assert.equal(compassTh(225), 'ตะวันตกเฉียงใต้');
  assert.equal(compassTh(270), 'ตะวันตก');
  assert.equal(compassTh(359), 'เหนือ');
  assert.equal(compassTh(-90), 'ตะวันตก');
  assert.equal(compassTh(495), 'ตะวันออกเฉียงใต้');
});
