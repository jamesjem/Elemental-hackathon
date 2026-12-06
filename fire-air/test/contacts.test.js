import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONTACTS, contactsNear, contactProblems } from '../web/lib/contacts.js';
import { POOLING_TIP } from '../web/lib/config.js';
import { SOURCES } from '../web/lib/sources.js';
import { distanceKm } from '../web/lib/geo.js';

const valid = () => ({
  kind: 'machine', name: 'ก', crops: ['rice'], services: 'ไถกลบตอซัง', phone: '0812345678',
  area: { lat: 18.8, lon: 99, radiusKm: 20, label: 'อ.สันทราย' }, consentDate: '2026-12-01', addedBy: 'ทีม',
});

test('every listed contact passes contactProblems', () => {
  for (const c of CONTACTS) assert.deepEqual(contactProblems(c), [], c.name);
});

test('contactProblems rejects bad entries', () => {
  assert.deepEqual(contactProblems(valid()), []);
  const bad = {
    'no consentDate': ['consentDate', (c) => { delete c.consentDate; }],
    'malformed consentDate': ['consentDate', (c) => { c.consentDate = '2026/12/01'; }],
    'bad kind': ['kind', (c) => { c.kind = 'x'; }],
    'missing services': ['services', (c) => { delete c.services; }],
    'no phone or line': ['phone or line', (c) => { delete c.phone; }],
    'bad line': ['line', (c) => { c.line = 'http://evil'; }],
    'radius 0': ['area', (c) => { c.area.radiusKm = 0; }],
    'lat missing': ['area', (c) => { delete c.area.lat; }],
    'bad crop': ['crops', (c) => { c.crops = ['wheat']; }],
    'priceNote without source': ['source', (c) => { c.priceNote = '300 บาท/ไร่'; }],
    'priceNote unknown source': ['source', (c) => { c.priceNote = '300 บาท/ไร่'; c.source = 'nope'; }],
    'priceNote source toString': ['source', (c) => { c.priceNote = '300 บาท/ไร่'; c.source = 'toString'; }],
  };
  for (const [label, [key, mutate]] of Object.entries(bad)) {
    const c = valid();
    mutate(c);
    assert.ok(contactProblems(c).includes(key), label);
  }
  assert.ok(contactProblems(null).includes('entry'));
  assert.ok(contactProblems('x').includes('entry'));
});

test('contactsNear filters by radius and crop, sorts groups first then by distance', () => {
  const farm = { lat: 18.8, lon: 99 };
  const at = (id, dKm, extra = {}) => ({
    ...valid(), id, area: { lat: 18.8 + dKm / 111.19, lon: 99, radiusKm: 15, label: 'x' }, ...extra,
  });
  const list = [
    at('m5', 5), at('m2', 2), at('g10', 10, { kind: 'group' }),
    at('far', 40), at('maize', 1, { crops: ['maize'] }),
  ];
  const ids = contactsNear(farm, 'rice', list).map((c) => c.id);
  assert.deepEqual(ids, ['g10', 'm2', 'm5']);
  assert.ok(contactsNear(farm, 'rice', list).every((c) => typeof c.km === 'number'));
});

test('contact exactly on the radius edge is included', () => {
  const farm = { lat: 18.8, lon: 99 };
  const c = valid();
  c.area = { lat: 18.9, lon: 99.05, radiusKm: 0, label: 'x' };
  c.area.radiusKm = distanceKm(farm, c.area);
  assert.equal(contactsNear(farm, 'rice', [c]).length, 1);
});

test('contact whose radius is just under the distance is excluded', () => {
  const farm = { lat: 18.8, lon: 99 };
  const c = valid();
  c.area = { lat: 18.9, lon: 99.05, radiusKm: 0, label: 'x' };
  c.area.radiusKm = distanceKm(farm, c.area) - 0.01;
  assert.equal(contactsNear(farm, 'rice', [c]).length, 0);
});

test('POOLING_TIP rice extra cites a known source', () => {
  assert.ok(Object.hasOwn(SOURCES, POOLING_TIP.riceExtra.source));
});
