import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deviceStorage, getPosition, loadPlace, savePlace } from '../web/lib/place.js';

const memoryStorage = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};
const geoOk = { getCurrentPosition: (ok) => ok({ coords: { latitude: 18.79, longitude: 98.99 } }) };
const geoErr = (code) => ({ getCurrentPosition: (_ok, err) => err({ code }) });

test('getPosition reports success and each failure kind', async () => {
  assert.deepEqual(await getPosition(geoOk), { ok: true, lat: 18.79, lon: 98.99 });
  assert.deepEqual(await getPosition(geoErr(1)), { ok: false, reason: 'denied' });
  assert.deepEqual(await getPosition(geoErr(2)), { ok: false, reason: 'unavailable' });
  assert.deepEqual(await getPosition(geoErr(3)), { ok: false, reason: 'timeout' });
  assert.deepEqual(await getPosition(undefined), { ok: false, reason: 'unsupported' });
});

test('getPosition gives up when the permission prompt is ignored', async () => {
  assert.deepEqual(await getPosition({ getCurrentPosition: () => {} }, 10), { ok: false, reason: 'timeout' });
});

test('places round-trip through storage and bad data is ignored', () => {
  const s = memoryStorage();
  assert.equal(savePlace(s, 'fireair.school', { name: 'รร.บ้านทดสอบ', lat: 18.79, lon: 98.99 }), true);
  assert.deepEqual(loadPlace(s, 'fireair.school'), { name: 'รร.บ้านทดสอบ', lat: 18.79, lon: 98.99 });
  assert.equal(loadPlace(s, 'missing'), null);
  s.setItem('bad-json', '{oops');
  assert.equal(loadPlace(s, 'bad-json'), null);
  s.setItem('bad-lat', JSON.stringify({ lat: 123, lon: 98.99 }));
  assert.equal(loadPlace(s, 'bad-lat'), null);
  s.setItem('no-name', JSON.stringify({ lat: 18.79, lon: 98.99 }));
  assert.deepEqual(loadPlace(s, 'no-name'), { name: '', lat: 18.79, lon: 98.99 });
  const full = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
  assert.equal(savePlace(full, 'k', { lat: 1, lon: 1 }), false);
});

test('deviceStorage returns null when storage access throws', () => {
  assert.equal(deviceStorage(() => { throw new Error('blocked'); }), null);
  const fake = memoryStorage();
  assert.equal(deviceStorage(() => fake), fake);
});
