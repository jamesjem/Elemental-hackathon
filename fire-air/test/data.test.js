import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadFires, loadWind, loadPm25 } from '../web/lib/data.js';

const ok = (body) => async () => ({ ok: true, status: 200, json: async () => body });
const fail = (code, body) => async () => ({ ok: false, status: code, json: async () => body });
const hang = (_url, { signal } = {}) => new Promise((_, reject) => signal?.addEventListener('abort', () => reject(new Error('aborted'))));
const place = { lat: 18.79, lon: 98.99 };
const hours = Array.from({ length: 48 }, (_, i) => new Date(Date.UTC(2026, 11, 4, i)).toISOString().slice(0, 16));

test('loadWind reads Open-Meteo current wind', async () => {
  const body = { current: { time: '2026-12-05T18:30', interval: 900, wind_speed_10m: 1.0, wind_direction_10m: 315 } };
  assert.deepEqual(await loadWind(place, ok(body)), { ok: true, speedKmh: 1, fromDeg: 315, time: '2026-12-05T18:30' });
});

test('loadWind sends coordinates rounded to about 1 km', async () => {
  let seen = '';
  await loadWind({ lat: 18.78834, lon: 98.98531 }, async (url) => { seen = url; return { ok: true, json: async () => ({}) }; });
  assert.match(seen, /latitude=18\.79&longitude=98\.99/);
  assert.match(seen, /wind_speed_unit=kmh/);
  assert.match(seen, /timezone=Asia%2FBangkok/);
});

test('loadWind fails soft on API errors, bad values, offline and hangs', async () => {
  assert.deepEqual(await loadWind(place, fail(400, { error: true, reason: 'x' })), { ok: false });
  assert.deepEqual(await loadWind(place, ok({ current: { time: 't', wind_speed_10m: null, wind_direction_10m: 315 } })), { ok: false });
  assert.deepEqual(await loadWind(place, async () => { throw new TypeError('offline'); }), { ok: false });
  assert.deepEqual(await loadWind(place, hang, 50), { ok: false });
});

test('loadPm25 returns the 24-hour mean', async () => {
  const body = { current: { time: '2026-12-05T18:00', pm2_5: 16.6 }, hourly: { time: hours, pm2_5: hours.map(() => 20) } };
  assert.deepEqual(await loadPm25(place, ok(body)), { ok: true, mean24h: 20, time: '2026-12-05T18:00' });
});

test('loadPm25 fails soft when the hours are missing', async () => {
  const body = { current: { time: '2026-12-05T18:00' }, hourly: { time: hours, pm2_5: hours.map(() => null) } };
  assert.deepEqual(await loadPm25(place, ok(body)), { ok: false });
  assert.deepEqual(await loadPm25(place, hang, 50), { ok: false });
});

test('loadFires keeps valid hotspots and rejects broken files', async () => {
  const good = { fetchedAt: '2026-12-05T11:50:00Z', sources: [], fires: [
    { lat: 18.9, lon: 99.0, t: '2026-12-04T18:30:00Z', c: 'nominal' },
    { lat: 18.8, lon: 98.95, t: '2026-12-05T00:54:00Z', c: 'high' },
    { lat: 'x', lon: 98.95, t: '2026-12-05T06:00:00Z', c: 'high' },
  ] };
  const r = await loadFires(ok(good));
  assert.equal(r.ok, true);
  assert.equal(r.fetchedAt, '2026-12-05T11:50:00Z');
  assert.equal(r.fires.length, 2);
  assert.equal(r.latest, '2026-12-05T00:54:00Z');
  assert.equal('sources' in r, false);
  assert.equal((await loadFires(ok({ fetchedAt: '2026-12-05T11:50:00Z', fires: [] }))).latest, null);
  assert.deepEqual(await loadFires(ok({ fires: 'nope' })), { ok: false });
  assert.deepEqual(await loadFires(fail(404, null)), { ok: false });
});
