// Hand-kept list of machine owners, buyers and neighbour groups. No server: add entries here.
// Every entry needs the person's consentDate (YYYY-MM-DD). A priceNote needs a source id from SOURCES.
// Fields: kind (machine|buyer|group), name, crops (keys of CROPS), services, phone and/or line
// (https://line.me/...), area {lat, lon, radiusKm, label}, consentDate, addedBy, priceNote?, source?
//
// {
//   kind: 'machine', name: 'ลุงสมชาย', crops: ['rice'], services: 'ไถกลบตอซัง',
//   phone: '0812345678', line: 'https://line.me/ti/p/xxxx',
//   area: { lat: 18.8, lon: 99, radiusKm: 20, label: 'อ.สันทราย' },
//   consentDate: '2026-12-01', addedBy: 'ทีม',
// },
import { CROPS } from './config.js';
import { SOURCES } from './sources.js';
import { distanceKm } from './geo.js';

export const CONTACTS = [];

const KINDS = ['machine', 'buyer', 'group'];

// Returns a list of problems; empty means the entry is valid.
export function contactProblems(c) {
  if (!c || typeof c !== 'object') return ['entry'];
  const p = [];
  if (!KINDS.includes(c.kind)) p.push('kind');
  if (!c.name) p.push('name');
  if (typeof c.services !== 'string' || !c.services.trim()) p.push('services');
  if (!Array.isArray(c.crops) || !c.crops.length || !c.crops.every((k) => Object.keys(CROPS).includes(k))) p.push('crops');
  if (!c.phone && !c.line) p.push('phone or line');
  if (c.line && !String(c.line).startsWith('https://line.me/')) p.push('line');
  const a = c.area;
  if (!a || !Number.isFinite(a.lat) || !Number.isFinite(a.lon) || !(a.radiusKm > 0) || !a.label) p.push('area');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.consentDate ?? '')) p.push('consentDate');
  if (c.priceNote && !Object.hasOwn(SOURCES, c.source)) p.push('source');
  return p;
}

// Contacts that cover the place for this crop: groups first, then nearest first.
export function contactsNear(place, crop, list = CONTACTS) {
  return list
    .map((c) => ({ ...c, km: distanceKm(place, c.area) }))
    .filter((c) => c.km <= c.area.radiusKm && c.crops.includes(crop))
    .sort((x, y) => (y.kind === 'group') - (x.kind === 'group') || x.km - y.km);
}
